#!/usr/bin/env python3
"""Offline check of Attune's actual foreground service with Android's MediaController.

After the signed APK smoke check on the disposable Android 15 AVD, run
    python3 scripts/check_android_media.py --emulator
Omit --emulator to compile only. No Gradle, release key or player APK is used.
"""
import argparse
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile

SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS.parent / "mobile"))
from prepare_android import A, ANDROID, NAME, prepare

NAMESPACE = "io.github.fueryang0624.attune"
APP = NAMESPACE + ".mediasmoke"


def run(*cmd):
    return subprocess.run(cmd, check=True, timeout=90, stdout=subprocess.PIPE, text=True).stdout.strip()


def build(work):
    home = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
    if not home:
        raise RuntimeError("Set ANDROID_HOME to a local SDK with Android 34+ and build-tools")
    sdk = Path(home)
    android = min((jar for jar in sdk.glob("platforms/android-*/android.jar")
                   if jar.parent.name[8:].isdigit() and int(jar.parent.name[8:]) >= 34),
                  key=lambda jar: int(jar.parent.name[8:]))
    tools = max((p for p in (sdk / "build-tools").iterdir() if p.name.replace(".", "").isdigit()),
                key=lambda p: tuple(map(int, p.name.split("."))))
    manifest = work / "AndroidManifest.xml"
    manifest.write_text(f'''<manifest xmlns:android="{ANDROID}" package="{NAMESPACE}">
      <uses-sdk android:minSdkVersion="28" android:targetSdkVersion="34"/>
      <application android:label="Attune Media Probe">
        <activity android:name=".MainActivity" android:exported="true"/>
      </application>
      <instrumentation android:name="{NAMESPACE}.MediaProbe" android:targetPackage="{APP}"/>
    </manifest>''', encoding="utf-8")
    prepare(work)
    # Keep only the production playback declarations, omit launcher aliases and unrelated permissions.
    tree = ET.parse(manifest)
    root = tree.getroot()
    for permission in root.findall("uses-permission"):
        if permission.get(NAME).split(".")[-1] not in {
            "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_MEDIA_PLAYBACK", "POST_NOTIFICATIONS", "WAKE_LOCK"
        }:
            root.remove(permission)
    app = root.find("application")
    for alias in app.findall("activity-alias"):
        app.remove(alias)
    for attr in ("icon", "roundIcon"):
        app.attrib.pop(A + attr, None)
    tree.write(manifest, encoding="utf-8", xml_declaration=True)

    resources, apk = work / "resources", work / "probe.apk"
    resources.mkdir()
    run(tools / "aapt2", "compile", work / "res/drawable/ic_attune_status.xml", "-o", resources)
    run(tools / "aapt2", "link", "-I", android, "--manifest", manifest, "--rename-manifest-package", APP,
        "--java", work, "-o", apk, *resources.glob("*.flat"))
    classes = work / "classes"
    classes.mkdir()
    run("javac", "-encoding", "UTF-8", "--release", "8", "-cp", android, "-d", classes,
        *work.rglob("R.java"), *work.rglob("AttuneBackgroundService.java"), *(SCRIPTS / "android_media").glob("*.java"))
    run(tools / "d8", "--min-api", "28", "--lib", android, "--output", work, *classes.rglob("*.class"))
    with ZipFile(apk, "a") as bundle:
        bundle.write(work / "classes.dex", "classes.dex")
    aligned = work / "aligned.apk"
    run(tools / "zipalign", "-f", "4", apk, aligned)
    key = work / "throwaway.jks"
    run("keytool", "-genkeypair", "-keyalg", "RSA", "-alias", "probe", "-keystore", key,
        "-storepass", "fixture", "-keypass", "fixture", "-dname", "CN=Offline Media Probe", "-validity", "2")
    run(tools / "apksigner", "sign", "--ks", key, "--ks-pass", "pass:fixture", aligned)
    run(tools / "apksigner", "verify", aligned)
    print("PASS built isolated Android media probe with the production service")
    return aligned


def exercise(apk):
    def adb(*cmd):
        return run("adb", "-e", *cmd)
    emulator = any(adb("shell", "getprop", prop) == "1" for prop in ("ro.kernel.qemu", "ro.boot.qemu"))
    if not emulator or adb("shell", "getprop", "ro.build.version.sdk") != "35":
        raise RuntimeError("Expected a disposable Android 15 emulator")
    if adb("shell", "pm", "list", "packages", APP):
        raise RuntimeError("Refusing to replace a pre-existing probe")
    adb("install", apk)
    try:
        out = adb("shell", "am", "instrument", "-w", "-r", f"{APP}/{NAMESPACE}.MediaProbe")
        if "INSTRUMENTATION_RESULT: media=PASS" not in out or "INSTRUMENTATION_CODE: -1" not in out:
            raise RuntimeError(out)
        print("PASS Android MediaStyle, session metadata, controls, state transitions and cleanup")
    finally:
        adb("uninstall", APP)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--emulator", action="store_true")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        apk = build(Path(folder))
        if args.emulator:
            exercise(apk)
