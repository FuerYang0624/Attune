<div align="center">
  <img src="lyra/web/assets/icons/attune_ink.png" width="104" height="104" alt="Attune">
  <h1>Attune · 知音</h1>
  <p><strong>Attune: music that understands you.</strong></p>
  <p><em>Inspired by the ancient tale of Boya &amp; Ziqi — High Mountains, Flowing Waters, and music that resonates with the soul.</em></p>
  <p>
    <a href="https://github.com/FuerYang0624/Lyra/releases/latest">Download Latest (v2.4.0)</a> ·
    <a href="./README.md">中文说明</a>
  </p>
</div>

---

## About Attune

In classical Chinese lore, when master musician Yu Boya played of towering mountains and flowing waters, his confidant Zhong Ziqi heard every nuance — that timeless bond is called **知音 (Zhiyin)**.

**Attune** is a cross-platform music player for macOS, Windows, Linux, and Android crafted around serene minimalist aesthetics and native-grade fluidity, powered by open-source `musicdl`.

## Highlights

- **Attune Inspiration Hub**: Hourly curated & live bilingual quotes (philosophy, literature, cinema, music with exact attribution), a **Sonic Blind Box**, a pure Web Audio **Ambient Soundscape Mixer** (rain, ocean, fireplace, mountain breeze playable alongside music), interactive **Lyric Trivia**, and a **Hot Comment Spotlight**.
- **Multi-Source Search & Live Quality**: Instant search with live 4-tier playback quality switching (Standard / High / Lossless / Hi-Res).
- **Open-Web Playlist Plaza**: Curated & public playlists across NetEase HighQuality, QQ, Migu, Kugou, Kuwo, Qishui/Douyin, and global Deezer / Audius with infinite pagination and 1-click link import.
- **Minimalist Craft**: 9 switchable *"High Mountains & Flowing Stream"* minimalist icons, 20 curated HD wallpapers, universal Light/Dark polarity, and 15 audio-reactive visual effects.
- **Desktop Lyrics & Immersion**: Click-through 4-direction borderless lyrics, vinyl immersion with floating comment bubbles, 10-band EQ, deduplicated downloads, and LAN / WebDAV / Gist sync.

## Installation

Download packages from [GitHub Releases](https://github.com/FuerYang0624/Lyra/releases/latest):

| Platform | Package | Notes |
| :--- | :--- | :--- |
| **macOS** | `Lyra-macOS-arm64.dmg` | Drag `Attune.app` to Applications; if Gatekeeper warns, run `xattr -cr /Applications/Attune.app` |
| **Windows** | `Lyra-Windows-x64.zip` | Unzip and launch the executable |
| **Linux** | `Lyra-Linux-x86_64.tar.gz` | Extract and run |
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
