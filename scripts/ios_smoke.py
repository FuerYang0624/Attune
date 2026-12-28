"""Verify the shipping IPA, then run a separate copy of its Xcode project offline."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import io
import threading
import json
import os
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import sys
import time
import wave

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
APP_ID = "io.github.fueryang0624.attune"


def verify(app):
    info = plistlib.loads((app / "Info.plist").read_bytes())
    manifest = json.loads((ROOT / "version.json").read_text())
    if (set(info["UIDeviceFamily"]) != {1, 2} or info["CFBundleIdentifier"] != APP_ID
            or info["CFBundleShortVersionString"] != manifest["version"]
            or info["CFBundleVersion"] != str(sum(int(s)*100**i for i, s in enumerate(reversed(manifest["version"].split(".")))))
            or "audio" not in info["UIBackgroundModes"] or not info["UIFileSharingEnabled"]):
        raise ValueError("IPA target or version mismatch")
    variants = {p.stem for p in (ROOT / "mobile/www/icons").glob("attune_moon_*.png")}
    variants.remove(info["AttunePrimaryIcon"])
    for key in ["CFBundleIcons", "CFBundleIcons~ipad"]:
        if set(info.get(key, {}).get("CFBundleAlternateIcons", {})) != variants:
            raise ValueError("Missing launcher icons in " + key)
    if "AttuneLyrics" not in json.loads((app / "capacitor.config.json").read_text())["packageClassList"]:
        raise ValueError("Missing plugin")
    for framework in ["Capacitor", "Cordova"]:
        if not (app / "Frameworks" / (framework+".framework") / framework).is_file():
            raise ValueError("Missing framework " + framework)
    for src in (ROOT / "mobile/www").rglob("*"):
        if src.is_file() and src.name != ".DS_Store":
            target = app / "public" / src.relative_to(ROOT / "mobile/www")
            if hashlib.sha256(src.read_bytes()).digest() != hashlib.sha256(target.read_bytes()).digest():
                raise ValueError("Stale or changed mobile asset: " + src.name)
    if (app / "public/ios_smoke.js").exists():
        raise ValueError("Simulator resources in release")
    print("iPhone + iPad device binary, embedded frameworks, version and bundled pages verified")


def instrument(project):
    delegate = project / "App/AppDelegate.swift"
    marker = "// Override point for customization after application launch."
    if delegate.read_text().count(marker) != 1:
        raise ValueError("Unrecognized Xcode app delegate")
    delegate.write_text(delegate.read_text().replace(marker, "reportSmoke()") + "\n" + (SCRIPTS / "ios_smoke.swift").read_text())
    index = project / "App/public/index.html"
    shutil.copyfile(SCRIPTS / "ios_smoke.js", index.parent / "ios_smoke.js")
    index.write_text(index.read_text().replace("<head>", """<head>
  <meta http-equiv="Content-Security-Policy" content="connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:">
  <script src="./ios_smoke.js"></script>""", 1))


def sim(*args, timeout=180):
    return subprocess.check_output(["xcrun", "simctl", *map(str, args)], text=True, timeout=timeout).strip()


def simulator_models():
    devices = json.loads(sim("list", "devices", "available", "-j"))["devices"]
    version = lambda key: tuple(int(v) for v in re.findall(r"\d+", key))
    runtimes = [system for system in devices if ".iOS-" in system]
    # Prefer the newest runtime of this Xcode's SDK generation. The image may
    # also ship much newer devices supported only by an alternate Xcode.
    sdk = subprocess.check_output(["xcrun","--sdk","iphonesimulator","--show-sdk-version"], text=True)
    systems = sorted(runtimes, key=lambda s: (version(s)[:1] == version(sdk)[:1], version(s)), reverse=True)
    # On an Intel host prefer the last pre-26 runtime when both are
    # installed. The device build still uses the runner's current SDK.
    if os.uname().machine == "x86_64":
        systems.sort(key=lambda s: version(s)[:1] != (18,))
    print("Installed iOS runtimes", systems, "SDK", sdk.strip())
    for family in ["iPhone", "iPad"]:
        for system in systems:
            available = [d for d in devices[system] if d["name"].startswith(family) and d["isAvailable"] and d["state"] == "Shutdown"]
            if available:
                # The smaller devices also catch touch targets that only fit
                # on a Pro Max or the largest iPad in landscape.
                device = next((d for d in available if any(x in d["name"] for x in
                               ("mini", "SE (3rd", "16e", "17e"))), available[0])
                yield family, system, device
                break
        else:
            raise RuntimeError("No unused " + family + " simulator runtime on the build machine")


class Fixture(BaseHTTPRequestHandler):
    """One authorized synthetic file per operation. Never serve a second read."""
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = self.path
        if path not in ("/probe.wav", "/save.wav", "/queue.wav") or path in self.server.seen:
            self.server.extra = True
            self.send_error(410)
            return
        self.server.seen.add(path)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as audio:
            audio.setparams((2, 2, 96000, 0, "NONE", ""))
            # 9,216,044 bytes in the upcoming file exceed the old 8 MiB limit.
            audio.writeframes(bytes(4 * 96000 * (24 if path == "/queue.wav" else 3)))
        data = buf.getvalue()
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The 4 KB probe cancels without waiting for the entire body.


def run(app, output):
    with ThreadingHTTPServer(("127.0.0.1", 0), Fixture) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            os.environ["SIMCTL_CHILD_ATTUNE_QA_PORT"] = str(server.server_port)
            run_devices(app, output, server)
        finally:
            server.shutdown()


def run_devices(app, output, server):
    output.mkdir(exist_ok=True, parents=True)
    for family, runtime, device in simulator_models():
        print("Testing", device["name"], flush=True)
        hosted = os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted" and os.environ.get("GITHUB_ACTIONS") == "true"
        # Only CI machines are disposable. Leave existing developer simulators alone.
        udid = device["udid"] if hosted else sim("create", "Attune QA " + family, device["deviceTypeIdentifier"], runtime)
        try:
            sim("boot", udid)
            try:
                sim("bootstatus", udid, "-b", timeout=750)
            except subprocess.TimeoutExpired as exc:
                print("Boot progress", str(exc.output)[-700:])
                raise
            print("Booted", family, runtime)
            # Hosted simulator services can take a few minutes to finish
            # provisioning applications after SpringBoard reports readiness.
            sim("install", udid, app, timeout=360)
            print("Installed on", family, flush=True)
            data = Path(sim("get_app_container", udid, APP_ID, "data"))
            folder = data / "Documents/Music"
            folder.mkdir(exist_ok=True, parents=True)
            for name in ["01 清晨 #1", "02 月光 & 海"]:
                with wave.open(str(folder / (name+".wav")), "wb") as audio:
                    audio.setparams((1, 2, 22050, 0, "NONE", ""))
                    audio.writeframes(bytes(22050 * 2 * 3))  # 3s of silence
            (folder / "empty.wav").touch()
            (folder / "not-a-track.txt").write_text("ignored")
            (folder / "link.wav").symlink_to(folder / "01 清晨 #1.wav")
            server.seen, server.extra = set(), False
            print("Launched", sim("launch", udid, APP_ID, timeout=300), flush=True)
            path = data / "tmp/attune-ci.json"
            last = ""
            start = time.monotonic()
            while time.monotonic()-start < 360:
                if path.exists():
                    result = json.loads(path.read_text())
                    step = result["step"]
                    if last != step:
                        print(family, result, flush=True)
                        last = step
                        if step in ("library", "advance", "cached"):
                            sim("io", udid, "screenshot", output / (family+"-"+step+".png"))
                    if step == "failed":
                        (output / (family+"-error.json")).write_text(json.dumps(result, ensure_ascii=False))
                        raise RuntimeError(f"iOS playback test failed: {result}")
                    if step == "passed" and result["standalone"] and len(result["ended"]) == 3:
                        if (result.get("bytes") != 9216044 or server.extra or
                                server.seen != {"/save.wav", "/probe.wav", "/queue.wav"}):
                            raise RuntimeError("Missing, repeated or incomplete iOS transfer")
                        (output / (family+".json")).write_text(json.dumps(result, ensure_ascii=False))
                        break
                time.sleep(0.2)
            else:
                print(sim("spawn", udid, "log", "show", "--last", "2m", "--style", "compact",
                          "--predicate", 'process == "App" AND messageType == error')[-2000:])
                raise TimeoutError("Last iOS test step: " + last)
        finally:
            try:
                sim("io", udid, "screenshot", output / (family+"-end.png"))
            finally:
                try:
                    sim("shutdown", udid)
                finally:
                    if not hosted: sim("delete", udid)


if __name__ == "__main__":
    {"instrument": instrument, "verify": verify, "run": run}[sys.argv[1]](*map(Path, sys.argv[2:]))
