<div align="center">
  <img src="lyra/web/assets/icons/mac_classic.png" width="96" height="96" alt="Lyra">
  <h1>Lyra</h1>
  <p>Cross-platform music player for macOS, Windows, Linux &amp; Android</p>
  <p>
    <a href="https://github.com/FuerYang0624/Lyra/releases/latest">Download Latest (v2.2.0)</a> ·
    <a href="./README.md">中文说明</a>
  </p>
</div>

---

## Overview

**Lyra** is a personal cross-platform music player with a native desktop/mobile UI, built on top of open-source `musicdl`.

## Features

- **Multi-Source Search & Live Quality Switching**: Instant search with live 4-tier playback quality switching (Standard / High / Lossless / Hi-Res).
- **Top 100 Charts & Personalized Picks**: Aggregated cross-platform Top 100 across hot, new, classic, and genre charts tailored to listening history.
- **Multi-Platform Playlist Plaza & Import**: Browse curated playlists by platform and 20+ genres, or import shared playlist URLs.
- **Borderless Desktop Lyrics & Immersive Mode**: Click-through floating lyrics, vinyl turntable view, and smooth floating hot-comment bubbles.
- **Offline Library & Cross-Device Sync**: Batch downloads with deduplication, 10-band EQ, and LAN / WebDAV / GitHub Gist sync.

## Installation

Download packages from [GitHub Releases](https://github.com/FuerYang0624/Lyra/releases/latest):

| Platform | Package | Notes |
| :--- | :--- | :--- |
| **macOS** | `Lyra-macOS-arm64.dmg` | Drag to Applications; if Gatekeeper warns, run `xattr -cr /Applications/Lyra.app` |
| **Windows** | `Lyra-Windows-x64.zip` | Unzip and launch `Lyra.exe` |
| **Linux** | `Lyra-Linux-x86_64.tar.gz` | Extract and launch `./Lyra` |
| **Android** | `Lyra-Android.apk` | Install APK directly; supports in-app updates and floating lyrics |

### Run from Source

```bash
git clone https://github.com/FuerYang0624/Lyra.git
cd Lyra
pip install -r requirements.txt
python run.py
```

## License & Disclaimer

For personal and educational use only. All music content belongs to its respective copyright owners. Licensed under [MIT](./LICENSE); uses [musicdl](https://github.com/CharlesPikachu/musicdl) (Apache-2.0). See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
