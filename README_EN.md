# Lyra · 天琴 (v2.1.0)

<p align="center">
  <img src="lyra/web/assets/icons/mac_classic.png" width="108" height="108" alt="Lyra App Icon">
</p>

<p align="center">
  <strong>Pure Cross-Platform Hi-Fi Local, Personal Cloud & Plugin-Extensible Music Player</strong><br>
  macOS · Windows · Linux · Android · iOS
</p>

<p align="center">
  <a href="README.md">简体中文</a> ·
  <a href="docs/PLUGIN_SPEC.md">Plugin Specification</a> ·
  <a href="https://github.com/FuerYang0624/Lyra/releases/latest">Downloads</a>
</p>

---

## Highlights

- **Ready Out of the Box (100% Legal Built-in Sources)**:
  - **Multi-Folder Local Hi-Fi Library**: Scans `FLAC / WAV / ALAC / MP3 / M4A / AAC / OGG`, extracts embedded ID3/FLAC artwork and sidecar `.lrc` lyrics, supports adding custom folders (e.g. `~/Music`), batch management, and lossless-first deduplication.
  - **Personal Cloud Streaming**: Native **WebDAV** (Alist, Nextcloud, Synology NAS) and **Navidrome / OpenSubsonic** clients built directly into the player.
  - **Open Internet Radio**: Built-in public community radio directory (Radio Browser Public API) with 6 curated mood channels (Lo-Fi, Classical, Jazz, Ambient, Electronic, Pop).
- **Universal Pure-JS Sandboxed Plugin Runtime (Zero Node.js Needed)**:
  - Runs standard **MusicFree-compatible `.js` plugins** and **`.json` subscription feeds** identically across macOS, Windows, Linux, Android, and iOS.
  - Desktop outbound HTTP relay enforces strict **SSRF protection** (blocks loopback/RFC1918/link-local targets on every redirect hop).
  - **Configure Once, Sync Everywhere**: Tri-engine sync (LAN Direct, WebDAV, GitHub Private Gist) merges playlists, history, and **plugin subscription URLs** across desktop and mobile.
- **Live Playback Quality & Full Immersive Craft**:
  - **4-Tier Live Playback Quality Switcher**: Switch between `Standard 128k / High 320k / Lossless FLAC / Hi-Res` right from the desktop player bar or mobile Now Playing sheet with seamless timestamp resume, plus per-track download quality selection and deduplication.
  - **Daily Picks, Smart Roam FM & Time-Aware Curated Plaza**: Personalized Daily Picks, continuous Smart Roam FM, Taste Customizer, and 4-hour rotating mood playlists blended across your local library, personal cloud, and enabled plugins.
  - **4-in-1 Official Open Legal Plugin Pack**: One-click installation of Audius Open Music, Open Radio Browser, Public Podcasts RSS, and Internet Archive Audio, plus per-plugin speed testing and automatic cross-plugin fallback.
  - Borderless macOS CoreGraphics desktop lyrics (horizontal/vertical single & double-line layouts, 0–64pt spacing, karaoke sweep, click-through lock) + Android native lockable overlay lyrics.
  - Spinning vinyl turntable mode with tonearm animation, swipe/arrow track switching, 10-band Web Audio equalizer, 16 glass themes, 6 poetic overlay FX, and 11 app icon editions.

---

## Installation

Grab the latest binary from [GitHub Releases](https://github.com/FuerYang0624/Lyra/releases/latest):

- **macOS**: Open `Lyra-macOS-arm64.dmg` and drag `Lyra.app` to `/Applications`. If Gatekeeper prompts on an unsigned ad-hoc build, run `xattr -cr /Applications/Lyra.app`.
- **Windows**: Extract `Lyra-Windows-x64.zip` and launch `Lyra.exe`.
- **Linux**: Extract `Lyra-Linux-x86_64.tar.gz` and run `./Lyra`.
- **Android**: Install `Lyra-Android.apk` (supports in-app update checks and direct updates).
- **iOS**: Sideload `Lyra-iOS-Unsigned.ipa` via AltStore/SideStore, or open the desktop `--lan` URL in Safari and add to Home Screen.

### Run from Source

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python run.py          # Localhost http://127.0.0.1:5050
python run.py --lan    # Expose on LAN for phone sync
```

---

## Compliance & License

- Licensed under the **MIT License**.
- **Lyra ships with zero built-in commercial music scrapers, decryption keys, or copyrighted media streams.** All external plugins are imported and executed locally at the user's sole discretion and responsibility. Please use only legal, authorized sources in compliance with applicable copyright laws.
- See [`docs/PLUGIN_SPEC.md`](docs/PLUGIN_SPEC.md) and [`plugins/open-radio-browser.js`](plugins/open-radio-browser.js) to author or inspect plugins.
