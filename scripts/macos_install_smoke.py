"""Cold launch of a shipped Apple Silicon DMG. Never touch the installed player."""
import argparse
from contextlib import ExitStack
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import plistlib
import re
import signal
import subprocess as sp
import tempfile
import threading
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


class OtherService(BaseHTTPRequestHandler):
    def do_GET(self):
        self.server.requests.append(True)
        data = b'{"ok":true,"name":"Something else"}'
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def validate_app(app, version):
    sp.run(["codesign", "--verify", "--strict", "--deep", app], check=True)
    info = plistlib.loads((app / "Contents/Info.plist").read_bytes())
    assert info["CFBundleShortVersionString"] == version and "NSMicrophoneUsageDescription" not in info
    web = app / "Contents/Resources/backend/_internal/attune/web"
    index = json.loads((web / "photos/originals.json").read_bytes())
    assert index["files"] and not list((web / "photos").glob("*.jpg"))
    assert not list((web / "assets/wallpapers").glob("*.jpg"))
    for f in (ROOT / "attune/web").rglob("*"):
        if not f.is_file() or f.name.startswith("."):
            continue
        rel = f.relative_to(ROOT / "attune/web")
        if rel.as_posix() in index["files"]:
            assert not (web / rel).exists()
        else:
            assert f.read_bytes() == (web / rel).read_bytes(), rel
    print("PASS sealed Mac app", version, "minimum", info["LSMinimumSystemVersion"],
          len(index["files"]), "on-demand originals", flush=True)
    return web


def related_engine(pid):
    rows = sp.check_output(["ps", "-axo", "pid=,ppid=,comm="], text=True).splitlines()
    children = [int(p) for p, parent, name in (row.split(None, 2) for row in rows)
                if int(parent) == pid and Path(name).name == "attune-backend"]
    assert len(children) == 1, children
    return children[0]


def launch(app, folder, version, restart, occupied):
    profile = folder / "全新用户"
    profile.mkdir()
    log = folder / "native-start.log"
    server_log = profile / "attune_native.log"
    env = dict(HOME=str(profile), CFFIXED_USER_HOME=str(profile), ATTUNE_DATA_DIR=str(profile),
               ATTUNE_DOWNLOAD_DIR=str(profile / "音乐"), ATTUNE_LOCAL_ONLY="1", PATH="/usr/bin:/bin:/usr/sbin:/sbin",
               LANG="en_US.UTF-8", TMPDIR=str(folder) + "/", NSUnbufferedIO="YES")
    # Do not wrap the native window in sandbox-exec: WebKit cannot issue
    # extensions to its own renderer in that environment. Make external HTTP
    # providers unreachable for this test child only. Never change system proxies.
    env.update(ATTUNE_TEST_PORT=str(occupied), HTTP_PROXY="http://127.0.0.1:1", HTTPS_PROXY="http://127.0.0.1:1",
               ALL_PROXY="http://127.0.0.1:1", NO_PROXY="127.0.0.1,localhost")
    started = time.monotonic()
    with log.open("wb") as output:
        proc = sp.Popen([app / "Contents/MacOS/Attune", "--no-autoplay"],
                        cwd=folder, stdout=output, stderr=output, env=env, start_new_session=True)

    def wait_ready(expected):
        deadline = time.monotonic() + 54
        while time.monotonic() < deadline:
            text = log.read_text(errors="replace")
            ready = re.findall(r"Attune player ready on port (\d+)", text)
            if proc.poll() is not None or "Attune launch failed:" in text:
                break
            if len(ready) >= expected:
                return int(ready[-1])
            time.sleep(.15)
        print(log.read_text(errors="replace")[-1300:])
        if server_log.exists():
            print(server_log.read_text(errors="replace")[-1100:])
        raise AssertionError(f"Native app did not present a ready player (exit={proc.poll()})")

    try:
        port = wait_ready(1)
        assert port != occupied and port != 5050 and port > 0
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(f"http://127.0.0.1:{port}/api/health", timeout=3) as response:
            instance = response.headers["X-Attune-Instance"]
            assert instance and json.load(response)["version"] == version
        backend = server_log.read_text(errors="replace")
        assert "/api/bootstrap" in backend and "/static/app.js" in backend
        assert not re.search(r"/static/(?:photos|assets/wallpapers)/[^/ ]+\.jpg", backend)
        print(f"PASS Mac cold WebKit ready with HTTP providers unavailable, port {port}, first open {time.monotonic()-started:.2f}s", flush=True)
        if restart:
            assert proc.poll() is None
            child = related_engine(proc.pid)
            os.kill(child, signal.SIGTERM)
            restored = wait_ready(2)
            with opener.open(f"http://127.0.0.1:{restored}/api/health", timeout=3) as r:
                assert r.headers["X-Attune-Instance"] != instance and json.load(r)["version"] == version
            print("PASS own backend replaced, player reloaded on", restored, flush=True)
    finally:
        # The owned backend is a separate process group on macOS.
        engine = None
        if proc.poll() is None:
            try:
                engine = related_engine(proc.pid)
            except AssertionError:
                pass
        # The only members of this group are the freshly spawned test app and its own helpers.
        try:
            os.killpg(proc.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        proc.wait(timeout=8)
        if engine:
            for _ in range(40):
                try:
                    os.kill(engine, 0)
                except ProcessLookupError:
                    print("PASS test backend exited with owner", flush=True)
                    break
                time.sleep(.1)
            else:
                cmd = sp.run(["ps", "-p", str(engine), "-o", "comm="], capture_output=True, text=True)
                if cmd.stdout.strip() == str(app / "Contents/Resources/backend/attune-backend"):
                    os.kill(engine, signal.SIGTERM)
                    raise AssertionError("Backend orphaned by owner exit")


def check(dmg, restart):
    manifest = json.loads((ROOT / "version.json").read_bytes())
    with tempfile.TemporaryDirectory(prefix="attune-cold-") as scratch, ExitStack() as stack:
        folder = Path(scratch)
        mount = folder / "Mounted"
        mount.mkdir()
        sp.run(["hdiutil", "attach", "-readonly", "-nobrowse", "-noautoopen",
                "-mountpoint", mount, dmg], check=True, stdout=sp.DEVNULL)
        stack.callback(sp.run, ["hdiutil", "detach", mount], check=True)
        assert (mount / "Applications").is_symlink()
        target = folder / "其他 Mac" / "Attune.app"
        target.parent.mkdir()
        sp.run(["ditto", mount / "Attune.app", target], check=True)
        validate_app(target, manifest["version"])
        # An unrelated ok:true endpoint must never be mistaken for the player.
        # A real app that already owns this port must be left alone too.
        # A random occupied port prevents old Safari tabs from being
        # redirected to a test server on their usual 5050/5051 origin.
        while True:
            server = ThreadingHTTPServer(("127.0.0.1", 0), OtherService)
            if server.server_port <= 65505:
                break
            server.server_close()
        stack.callback(server.server_close)
        stack.callback(server.shutdown)
        server.requests = []
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            launch(target, folder, manifest["version"], restart, server.server_port)
        except AssertionError:
            if any("com.apple.quarantine" in os.listxattr(p) for p in (dmg, target)):
                print("Image or app has a download quarantine marker. Check macOS launch policy "
                      "and test a freshly built DMG on this host.")
            raise
        assert not server.requests, "app accessed a foreign service"
        print("PASS occupied port skipped without requests")
        checksum = hashlib.sha256()
        with dmg.open("rb") as source:
            for block in iter(lambda: source.read(1024 * 1024), b""):
                checksum.update(block)
        print(f"Tested image SHA-256 {checksum.hexdigest()}  {dmg.name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("dmg", type=Path)
    parser.add_argument("--restart", action="store_true")
    args = parser.parse_args()
    check(args.dmg, args.restart)
