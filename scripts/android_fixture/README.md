# Android standalone playback regression

Use a disposable Android 15 emulator with a debug WebView and a fresh data directory. Keep external traffic blocked. Use the emulator's own loopback for audio. Do not use a personal device, account or media library.

1. From the project root run `python scripts/android_fixture/playlist.py` in the Attune environment. It creates an isolated desktop playlist with outdated identifiers and preview durations, prints an emulator address, accepts one real sync request, checks the returned titles and exits. The optional `--field` mode requires a read-only sync from the separate FieldTest app and verifies that a fourth track with a matching file on disk is omitted.
2. Compile the signal generator and start it in the emulator with an Android SDK, JDK and the appropriate `adb` device selected. Add `--no-store` after `AudioOrigin` for a cold streaming test.

```sh
work=$(mktemp -d)
mkdir "$work/classes" "$work/dex"
javac -source 8 -target 8 -d "$work/classes" scripts/android_fixture/AudioOrigin.java
d8 --min-api 26 --lib "$ANDROID_HOME/platforms/android-34/android.jar" --output "$work/dex" "$work/classes/"*.class
adb push "$work/dex/classes.dex" /data/local/tmp/attune-fixture.dex
adb shell chmod 444 /data/local/tmp/attune-fixture.dex
adb shell CLASSPATH=/data/local/tmp/attune-fixture.dex app_process /system/bin AudioOrigin
```

3. Open the standard debug app with an empty queue and no downloads. Evaluate `standalone.js` in that app's debug WebView, then call `await runStandalone('http://10.0.2.2:PORT')` with the address from step 1. Omit the parameter to use a simulated sync response. Both paths substitute local fixtures for catalogue and address lookups. The Android media probe, HTTP range requests, playback, decoder and cache run normally.
4. In the cacheable run, check all three entries with `await Promise.all([currentStream,...nextAddresses.map(s=>s.stream)].map(s=>diskSnapshot(s)))`. After each reports `complete` and the exact total bytes, stop just this emulator's AudioOrigin process and disconnect its network. In the no-store run leave the origin up.
5. Inspect `window.standaloneMetrics`. Expect three natural ends at 47, 48 and 49 seconds, IDs 101 through 103, no local files, no desktop routes, and no errors. Inspect waits and transition delays separately. Destroy the disposable emulator after testing.

All three test streams are generated non-musical PCM, each over 8 MiB. This checks the player and sync transport. It cannot establish the availability of a particular recording or carrier. The standalone field build requires an actual cellular connection and refuses to certify an emulator.
