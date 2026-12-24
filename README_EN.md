<div align="center">
  <img src="attune/web/assets/icons/attune_zen_ink.png" width="104" height="104" alt="Attune">
  <h1>Attune · 知音</h1>
  <p><strong>Attune: music that understands you.</strong></p>
  <p><em>Inspired by the ancient tale of Boya &amp; Ziqi — High Mountains, Flowing Waters, and music that resonates with the soul.</em></p>
  <p>
    <a href="https://github.com/FuerYang0624/Attune/releases/latest">Download Latest (v3.2.0)</a> ·
    <a href="./README.md">中文说明</a>
  </p>
</div>

---

## About Attune

In classical Chinese lore, when master musician Yu Boya played of towering mountains and flowing waters, his confidant Zhong Ziqi heard every nuance — that timeless bond is called **知音 (Zhiyin)**.

**Attune** is a cross-platform music player for macOS, Windows, Linux, and Android (Phone, Tablet Split-Screen & Car Infotainment Cockpit in one universal APK) crafted around serene single-line minimalist aesthetics and native macOS Liquid Glass fluidity, powered by open-source `musicdl`.

## Highlights

- **Attune Inspiration Hub**: Hourly bilingual quotes with exact attribution, **Sonic Blind Box**, **Instant Trending 6**, **Music Time Machine** (6 golden eras), an **8-Channel Web Audio Ambient Mixer** with 1-click presets, **Lyric Trivia**, and **Hot Comment Spotlight**.
- **Phone · Tablet · Car 3-in-1 Universal APK**: One single Android package adapts smoothly between Phone view, **Tablet split-screen sidebar + dual-pane Now Playing**, and a **Car Driving Cockpit** with oversized touch-safe buttons, high-contrast Simplified-Chinese-first live lyrics, and swipe-to-skip.
- **5-Platform Studio-Original-First Engine & Two-Step Select-Then-Download**: Exact-ID audio resolution across QQ Music, NetEase, Kugou, Kuwo, and Qishui eliminates wrong-edition / cover impostors (with Migu strictly last-resort backup). Features a 1-click **Switch Source** pill right on the playback bar, full source transparency on every track row, and an explicit **two-step quality & platform/version picker** (`Standard 128k` / `High 320k` / `Lossless FLAC` / `Hi-Res Master`).
- **Full 300–1,000 Track Playlist Import & Multi-Platform Comments**: Complete paginated playlist import across QQ Music, NetEase, Qishui, Kuwo, Kugou, and Migu preserving track durations; concurrent NetEase + QQ Music + Kugou hot comments aggregator ranked by likes with platform switching, simulated likes, and persistent personal notes.
- **Adjustable Apple Liquid Glass & Flagship Mountain-Stream Icons**: Brand-new sculpted *"High Mountains & Flowing Soundwaves"* icon suite (9 colorways across macOS Dock, Desktop, and Mobile), real-time Liquid Glass tuning sliders (translucency, frost blur, specular sheen), 30 curated HD wallpapers, 18 audio-reactive visual effects, and cross-platform self-updaters.

## Installation

Download packages from [GitHub Releases](https://github.com/FuerYang0624/Attune/releases/latest):

| Platform | Package | Notes |
| :--- | :--- | :--- |
| **macOS (Apple Silicon)** | [Attune-macOS-arm64.dmg](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-macOS-arm64.dmg) | Drag `Attune.app` to Applications; includes 1-click in-app self-updater & auto-relaunch |
| **Windows (x64)** | [Attune-Windows-x64.zip](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-Windows-x64.zip) | Unzip and launch `Attune.exe` with in-app self-updater |
| **Linux (x86_64)** | [Attune-Linux-x86_64.tar.gz](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-Linux-x86_64.tar.gz) | Extract and run `Attune` |
| **Android (Phone / Tablet / Car)** | [Attune-Android.apk](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-Android.apk) | Universal 3-in-1 APK with adaptive Phone, Tablet split-screen, Car Cockpit & in-app updater |
| **iOS (iPhone / iPad)** | Capacitor / PWA | Build locally via `mobile/` in Xcode or add the Desktop LAN web view to Home Screen |

### Run from Source

```bash
git clone https://github.com/FuerYang0624/Attune.git
cd Attune
pip install -r requirements.txt
python run.py
```

## License & Disclaimer

For personal and educational use only. All music content belongs to its respective copyright owners. Licensed under [MIT](./LICENSE); uses [musicdl](https://github.com/CharlesPikachu/musicdl) (Apache-2.0). See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
