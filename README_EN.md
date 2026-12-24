<div align="center">
  <img src="attune/web/assets/icons/attune_zen_ink.png" width="108" height="108" alt="Attune">
  <h1>Attune · 知音</h1>
  <p><strong>Attune: music that understands you.</strong></p>
  <p><em>Inspired by the classical Chinese tale of Boya &amp; Ziqi — High Mountains, Flowing Waters, and music that resonates with the soul.</em></p>
  <p>
    <a href="https://github.com/FuerYang0624/Attune/releases/latest"><strong>Download Latest Release (v3.4.0)</strong></a> ·
    <a href="#installation-guide">Installation</a> ·
    <a href="#legal--copyright-disclaimer">Legal Disclaimer</a> ·
    <a href="./README.md">中文文档</a>
  </p>
</div>

---

> **Compliance Notice**: **Attune** is a free, open-source, ad-free, non-commercial **local audio library manager and cross-platform media protocol research client**. Neither this repository nor the developer hosts, stores, or distributes any copyrighted audio, lyrics, or artwork. Please read the [Legal & Copyright Disclaimer](#legal--copyright-disclaimer) carefully before use and always support official music platforms.

---

## Overview

In ancient Chinese lore, when master musician Yu Boya played melodies of towering mountains and flowing rivers on his guqin, his confidant Zhong Ziqi immediately understood every unspoken feeling — a bond immortalized as **知音 (Zhiyin)**.

**Attune** blends Eastern *"High Mountains & Flowing Waters"* minimalist aesthetics with native **macOS Liquid Glass** craftsmanship into a unified cross-platform personal audio workspace across **macOS, Windows, Linux, and Android (Phone, Tablet Split-Screen & Car Cockpit 3-in-1)**.

---

## Key Capabilities (v3.4.0)

1. **Custom Local & NAS Library Storage with Live Visual Progress**
   - Point your offline audio library to any local folder, external SSD, or mounted SMB/NFS **NAS volume** (`/Volumes/...`), featuring a live floating download progress capsule, byte-verified migration progress bar, automatic macOS `._*` AppleDouble cleanup on NAS drives, garbage ID3 tag cleanup, lossless-first deduplication, and unmounted-volume protection.
2. **Non-Distracting Sci-Fi Rhythmic FX & Full-Screen Visual Stage (28 Modes)**
   - Powered by a 512-FFT + live time-domain oscilloscope + spring-damped beat physics engine. Includes 4 non-intrusive precision sci-fi visualizers (*Quantum Pulse*, *Starship Halo HUD*, *VisionOS Edge Aurora*, *Deep-Space Matrix Wave*) alongside 6 full-screen concert modes, adjustable Apple Liquid Glass sliders, 30 HD wallpapers, and 9 minimalist app icons.
3. **Multi-Signal True-Affinity Recommendations & Sticky Hot Charts**
   - Synthesizes favorites, local offline tracks, custom playlists, completion/skip signals, and personal listening notes across a 10-cluster Artist Affinity Graph (*Balanced / Familiar Deep-Cuts / Soulmate Explore*) with a *Rediscover Library Gems* shelf.
   - **Top 100 Charts** feature a 3-card *Chart Wind-Vane Spotlight*, **25-Second Chorus Climax Fast-Sampler**, *Unheard Only* filter, and *Multi-Platform Consensus* filter.
4. **Independent Personal Listening Journal ("My Comments")**
   - Strictly separated from daily online netizens' hot comments. Records both exact **comment time** and **listening moment** (time of day, playback timestamp, and total listens), supports 1-click **Quote Current Lyric**, and jumps straight back to play that song on click.
5. **Zero-Config Phone ↔ Computer LAN Sync & Continuity Handoff**
   - Instant Wi-Fi auto-discovery or 2-digit short code (`1.8`) merges Favorites, Custom Playlists, History, **My Comments**, and Taste Profile non-destructively in 0.2s, with real-time **Phone ↔ Mac playback handoff** plus background cloud auto-sync via GitHub Gist, WebDAV (NAS / Nextcloud), or Supabase.
6. **Studio-Original-First Resolution, Two-Step Download & Borderless Desktop Lyrics**
   - Prioritizes official studio releases with a 1-click **Switch Source** pill, explicit two-step quality/version selection (`128k` / `320k` / `Lossless FLAC` / `Hi-Res`), and native 4-orientation macOS borderless karaoke desktop lyrics.

---

## Installation Guide

Download prebuilt packages from [**GitHub Releases**](https://github.com/FuerYang0624/Attune/releases/latest) (all desktop and Android builds include an in-app self-updater):

- **macOS (Apple Silicon M1/M2/M3/M4)**: Download `Attune-macOS-arm64.dmg` and drag `Attune.app` to `Applications`. Because this open-source project is ad-hoc signed rather than commercially notarized, allow first launch via Terminal:
  ```bash
  xattr -cr /Applications/Attune.app && open /Applications/Attune.app
  ```
  *(Or Control-click `Attune.app` in Finder → click **Open**.)*
- **Windows 10 / 11 (x64)**: Download `Attune-Windows-x64.zip`, extract all files to a folder, and run `Attune.exe` (if SmartScreen appears, click *More info → Run anyway*).
- **Linux (x86_64)**: Download `Attune-Linux-x86_64.tar.gz`, then run `tar -xzf Attune-Linux-x86_64.tar.gz && ./Attune/Attune`.
- **Android (Phone / Tablet / Car 3-in-1)**: Install `Attune-Android.apk` directly. Switch layout modes anytime under *Settings → Layout Mode*.
- **iOS (iPhone / iPad)**: Scan the QR code in Desktop *Preferences → Sync* on the same Wi-Fi in Safari and tap *Share → Add to Home Screen*, or build natively via Xcode (`cd mobile && npm install && npx cap add ios && npx cap open ios`).
- **Run from Source** (`Python 3.10+`):
  ```bash
  git clone https://github.com/FuerYang0624/Attune.git
  cd Attune && python3 -m venv .venv && source .venv/bin/activate
  pip install -r requirements.txt && python run.py
  ```

---

## Legal & Copyright Disclaimer

By downloading, compiling, installing, or using this software, you acknowledge and agree to the following terms:

1. **Non-Commercial Educational & Research Purpose**: **Attune** is a free, open-source, ad-free personal software engineering and audio visualization research project. No paid memberships, commercial services, or monetization exist in any form.
2. **Zero Content Hosting**: Neither this repository, its binary releases, nor the developer hosts, stores, caches, or distributes any copyrighted audio files, lyrics, or album artwork on any server. Any online streams or metadata displayed are requested directly in real time by the end user's client device from third-party public web endpoints; all copyrights and trademarks remain the exclusive property of their respective platforms, record labels, and artists.
3. **24-Hour Personal Evaluation Rule & Support for Official Music**: Local caching/storage utilities are intended for managing your own legally acquired local audio files or brief technical audio testing. **Any copyrighted media cached from public endpoints must be permanently deleted within 24 hours** and must never be used for commercial purposes, public performance, or redistribution. Please support artists by purchasing legitimate subscriptions and albums on official music platforms.
4. **Limitation of Liability**: Users assume sole and complete legal responsibility for ensuring their use complies with applicable local laws and terms of service. The author and contributors disclaim all liability for any misuse, unauthorized retention, or infringement committed by end users.
5. **Rights-Holder Takedown Channel**: We respect intellectual property rights. Any copyright holder who believes a protocol adapter or link handling in this repository infringes upon their rights may open an issue at [GitHub Issues](https://github.com/FuerYang0624/Attune/issues) for prompt removal.

---

## License

Released under the [MIT License](./LICENSE). Upstream multi-source extraction relies on [CharlesPikachu/musicdl](https://github.com/CharlesPikachu/musicdl) (Apache-2.0). See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
