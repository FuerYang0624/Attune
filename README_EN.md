<div align="center">
  <img src="desktop/macos/icons/attune_moon_ru.png" width="96" height="96" alt="Attune mountain, river and moon icon">
  <h1>Attune · 知音</h1>
  <p><strong>Your music library, synchronized lyrics and audio visualizations in one player.</strong></p>
  <p>
    <a href="https://github.com/FuerYang0624/Attune/releases/latest"><strong>Download a release</strong></a> ·
    <a href="#installation">Installation</a> ·
    <a href="#visual-effects">Visual effects</a> ·
    <a href="#troubleshooting">Troubleshooting</a> ·
    <a href="#terms-of-use">Terms of use</a> ·
    <a href="README.md">中文</a>
  </p>
</div>

![Attune in full-screen playback](docs/attune-stage.png)

**Fuer Yang** designed and built Attune, a personal music player with no fees or ads. Organize music on a local drive or mounted NAS, follow the lyrics on a full screen, then continue listening on your phone. The project is for personal library management and noncommercial research. Please read the [terms of use](#terms-of-use).

> **v3.6.3** · Android playback recovery, editable floating lyrics, automatic chart refresh and update prompts. [Release packages](https://github.com/FuerYang0624/Attune/releases/tag/v3.6.3) · [Mobile guide in Chinese](mobile/MOBILE_GUIDE.md)

## Installation

Expand **Assets** on the [release page](https://github.com/FuerYang0624/Attune/releases/latest) and choose the file for your device. Prebuilt packages run without a separate Python installation. Quit Attune before upgrading.

| Platform | v3.6.3 package | First launch |
| --- | --- | --- |
| macOS 13 or later · Apple silicon | `Attune-macOS-arm64.dmg` | Open the disk image, drag `Attune.app` to Applications, then launch it from there. |
| Windows 10 / 11 · x64 | `Attune-Windows-x64.exe` | Double-click and allow time for extraction. Attune installs for the current user and creates a desktop shortcut. |
| Linux · x86_64 | `Attune-Linux-x86_64.tar.gz` | Run the commands below in the download directory. Keep the extracted folder intact. |
| Android · phone, tablet or car display | `Attune-Android.apk` | Get the APK from the project release page and follow the installer prompts. The app runs independently of your computer. |

```sh
tar -xzf Attune-Linux-x86_64.tar.gz
./Attune/Attune
```

**Windows** installs to `%LOCALAPPDATA%\Programs\Attune\Attune.exe` and normally runs without administrator privileges. The v3.6.3 updater uses `Attune-Windows-x64.zip`, which contains the same standalone executable. For a manual installation, download only the EXE.

**iPhone and iPad** can use the web player. On the desktop, open Preferences → Sync (偏好设置 → 跨端同步). On the same network, open the displayed address in Safari and choose Share → Add to Home Screen. Keep Attune running on the computer. Standard releases omit signed iOS packages.

## Start with your music

1. Open Downloads → Storage (已下载 → 存储位置) on your computer and select a music folder. Mount any NAS share in your operating system first.
2. Choose **仅切换目录** to use the target folder without moving files. Click **应用并执行** to apply. To bring your existing library along, select Copy to keep the originals or Move to free space after verification. Both options include accompanying `.lrc` lyrics.
3. Play a track and press <kbd>L</kbd> for the lyrics sidebar. Hover over the panel to adjust font size and timing. Press <kbd>F</kbd> to toggle full-screen playback. On a Mac, the native app’s **词** button opens a separate floating lyrics window.

| Desktop key | Action | Phone gesture | Action |
| --- | --- | --- | --- |
| <kbd>/</kbd> | Focus search | Swipe right | Choose a listening mode |
| <kbd>Space</kbd> | Play or pause | Swipe left | Open lyrics |
| <kbd>H</kbd> | Toggle favorite | Swipe up | Next track |
| <kbd>?</kbd> | Show shortcuts | Swipe down | Previous track |

The standalone phone app has Previous, Play/Pause and Next buttons at the bottom of the player. In Discover or My Library, tap the song title at the bottom to return to the player without interrupting playback. Swipe with one finger on the cover or an empty area, away from buttons and the seek bar. On Android, tap **词** and grant overlay permission to display lyrics above other apps. The car layout is available under My → Settings (我的 → 设置).

On Android, run 我的 → 设置 → 播放自检 to test the local decoder and playback clock with a silent sample. Tap floating lyrics to edit spacing, color and sync. Locking passes taps through to the app below. Use the small lock at the edge to unlock.

When a stable update is available, you can install it, defer it or skip just that version. Browser users update the computer running the Attune server.

## Visual effects

The three icons at the top right on desktop open the wallpaper gallery, themes and visual effects, in that order. The sparkle icon also works in full-screen playback. On mobile, open **播放特效** from the player or full-screen lyrics.

![Attune scene and foreground controls](docs/attune-effects.png)

- Choose from **20 background scenes**. Watch a whale swim through clouds in 云海鲸歌, follow the flowing fins of 流金锦鲤 or drift underwater with 珠光水母. For space scenes, try 曲速星门 (Warp Gate), 棱镜航道 (Prism Passage) or 霜蓝星环 (Frost Rings).
- Choose from **6 foreground weather effects** including rain, snow, petals, fireflies, embers and meteors. Use one on its own or layer it over a scene. The overlay fades near the lyrics and lets taps and clicks through.
- For **easier reading**, select the lowest weather intensity while keeping the background at its current intensity. Adjust each layer separately or switch both off at once.

On phones, selecting a scene shrinks the cover. Tap the expand button in the lower right of the artwork area to restore it. Full-screen lyrics pause the background scene and keep the foreground. With Reduce Motion enabled, effects display a still frame.

<p align="center">
  <img src="docs/attune-player-android.png" width="32%" alt="Updated Android player with sample artwork and metadata">
  <img src="docs/attune-phone.png" width="32%" alt="Golden Eclipse with compact cover art">
  <img src="docs/attune-phone-weather.png" width="32%" alt="Choosing snow over the Warp Gate scene">
</p>

### Themes, wallpapers and icons

Desktop Preferences → Appearance (主题与外观) offers **20 color options**, including Follow System, and **6 glass presets** with adjustable opacity and blur. On your phone, open My → Settings → 主题与壁纸 for **12 color schemes** and **3 glass presets** (轻透, 柔雾 and 静读).

![Offline wallpaper selection](docs/attune-gallery.png)

The gallery includes [18 offline photos](attune/web/photos/catalog.json) and an [index of 78 online images](attune/web/photos/online.json). Search in Chinese or English. Choose Wallhaven, Bing daily wallpapers, Core Builds or KDE Plasma, or switch to the separate open collection. Scroll near the end to load more or use the button. Filter by source, orientation or 4K+, save favorites and preview or download JPEG and PNG originals. Online favorites store metadata and need a connection to open the full image.

- **设为应用壁纸** changes the app background. The native macOS and Windows apps also offer **设为电脑桌面**, which asks for confirmation before changing your system wallpaper. On a phone, save the original and set it as wallpaper from your photo app.
- **Online search** sends your query to the selected providers, which can include Wallhaven, Wikimedia Commons and Openverse. Some Chinese names are looked up on Wikidata to find the English name. Originals must measure at least 1920 × 1080 in either orientation, up to 40 megapixels and 12 MiB. The 4K+ filter requires at least 3840 × 2160.
- **Image rights** remain with their respective owners. The open collection includes images marked public domain, CC0, CC BY or CC BY-SA. Check the source record for permission before downloading, setting a personal wallpaper or sharing an image.

The name 知音 comes from the story of Boya, whose friend Ziqi heard mountains and flowing water in his music. The [江上明月 icon collection](design/icons/README.md) includes the default 雨过天青 design and 19 alternatives. Change icons under Appearance → 应用图标. The Mac app updates the Dock icon. On mobile, 应用内图标 changes the in-app symbol only.

## Search, discovery and handoff

![Search and music timeline](docs/attune-search.png)

The screenshot uses sample images. The app matches covers by title and artist and uses a text cover when no match is available.

### Music Time Machine

音乐时光机 covers the [Hit FM annual singles survey](https://www.hitoradio.com/newweb/chart_2.php?ch_year=2004) from 1998 through 2025. Each chart year has 100 entries, for 2,800 listings in total. The catalog stores track metadata and looks for an available audio source when you press Play. New editions appear after Attune checks the chart year and all 100 ranks. Previously loaded lists remain available offline. Hearts on featured comments stay on this device.

1. Scroll over the ruler to change years or over the album covers to browse songs. On mobile, swipe horizontally over either area. 换一批 advances the cover strip while preserving playback order.
2. Open 年榜 100 to choose a chart year and search by title, artist or rank. Tap a song to start there, or use 播放全年 to play the year from the beginning.
3. Choose 原榜 for the listener vote, 综合 to space out repeated artists, or 我的偏好 to prioritize local favorites and recently played artists. The numbers always show the original chart ranks.

### Search and handoff

- The discovery view refreshes genre selections and listener comments every half hour while visible. Browsing leaves your queue intact.
- Switch between songs (歌曲) and playlists (歌单) without retyping your query. Scroll near the end to load the next page. Use the plus button to import multiple public playlist links and retry individual failures. Merged song results favor NetEase Cloud Music and QQ Music. Choose a source and quality from the player. Playlist results open in 歌单馆, where you can filter by platform or category, select featured playlists, or import a public link.
- Choose balanced, familiar or exploratory recommendations under 为你推荐. Filter the charts for unheard tracks or entries appearing on multiple charts, or try 25-second previews. Availability and quality depend on the provider and your access rights.
- Write a listening note in the comments panel. **摘词** inserts the current line. **我的评论** keeps your notes and playback timestamps separate from public comments.
- For playback handoff, open Preferences → Sync on desktop and join the same trusted Wi-Fi network on your phone. Scan the code under 我的 → 扫一扫 or enter the displayed address. You can merge favorites, playlists, history and notes. The desktop app also supports optional sync through WebDAV, a secret GitHub Gist or Supabase.

> Desktop builds allow local network access by default. The QR code contains the connection address. Use a trusted network and keep the port off the public internet. For local-only access, set the environment variable `ATTUNE_LOCAL_ONLY=1` on macOS or `HOST=127.0.0.1` on Windows and Linux before launch. Running from source defaults to local-only access.

## Troubleshooting

**Why does a large lossless file sound the same?**

Open the quality control in the player to compare the **active stream** with your **online preference**. If the provider returns the same stream or cannot supply the requested tier, Attune displays a message and keeps the current audio. Changing the online preference leaves local files untouched.

Attune checks the audio header for lossless encoding, bit depth and sample rate. A verified lossless stream earns the Hi-Res label at **24 bits and 48 kHz** or higher. 待确认 indicates insufficient evidence. Desktop details identify provider claims (来源标注) and transcoding (转码). Estimated bitrates carry the prefix 约. File size and FLAC or APE extensions alone cannot establish the quality of the original recording.

**Windows reports `No module named 'attune.server'`.**

Check the package version. If an older ZIP contains an `_internal` folder, extract the entire archive and keep that folder next to the EXE. If the error persists, the build may lack a required module. Installing Python separately cannot repair a frozen package. For v3.6.3, use the standalone EXE.

**Windows opened a browser or skipped the shortcut.**

If the embedded window fails, Attune tries the default browser. Keep the message box open. Clicking OK stops the local server. Check whether WebView2 is available. The downloaded EXE can still run if the installation directory is read-only. See `%USERPROFILE%\.attune\desktop-startup.log` for launch and shortcut errors.

**macOS cannot open the app or verify its developer.**

The current build uses an ad hoc signature and has no Apple notarization. Check your chip architecture and download source, then review any message about Attune in System Settings → Privacy & Security. If the system reports a damaged file, download it again from the release page. For startup issues, see `~/.attune/attune_native.log`.

**The library looks empty.**

Check the selected folder under 已下载 → 存储位置 and make sure external drives and NAS shares are mounted. A missing external volume on macOS can temporarily switch the library back to its default directory. Desktop data defaults to `.attune` in your home folder, with music under `downloads`. Include any custom music folder in backups.

**The phone cannot find the computer.**

Check that Attune is running and both devices are on the same network. Try the full address and port displayed on the sync page. When running from source, add `--lan`. Guest networks may isolate devices.

For further help, [open an issue](https://github.com/FuerYang0624/Attune/issues) with your OS, app version, steps to reproduce and a short log excerpt. Remove account details, private paths, addresses, cookies and tokens first.

## Run from source

Use Python 3.10 or later. Desktop builds use Python 3.12. Download and extract the [source](https://github.com/FuerYang0624/Attune), then run the following commands in the folder containing `run.py`.

**macOS or Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python run.py
```

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe run.py
```

Open [http://127.0.0.1:5050](http://127.0.0.1:5050) in your browser. If the port is in use, append `--port 5080` to the launch command. Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to stop the server.

Desktop combines a [Python server](attune/server.py) with a [web interface](attune/web/). The [standalone mobile app](mobile/) uses Capacitor. After editing the desktop gallery or effects, run `python3 scripts/sync_gallery.py` to update the mobile assets. The [build workflow](.github/workflows/release.yml) documents packaging for each platform.

With Chrome and `playwright-core` installed, run `node scripts/check_effects.cjs` to test both layers, previews, preference migration and the off state without a network connection.

For offline checks of the timeline, lyrics after source changes and gallery pagination, run `node scripts/check_timeline.cjs`, `node scripts/check_lyrics.cjs` and `node scripts/check_gallery_ui.cjs`.

## Terms of use

1. This project supports noncommercial study, audio visualization and personal library management. Access only content you have permission to use. Follow applicable laws and platform terms.
2. The repository, packages and developer provide no music hosting or distribution service. The client requests online audio, lyrics, cover art and metadata from third parties. Copyright and trademarks remain with their respective owners.
3. Under the project’s trial policy, delete temporary audio and caches obtained from third-party services for technical tests **within 24 hours**. Do not use them commercially, perform them in public, resell or redistribute them. Please support artists through authorized platforms.
4. Users assume responsibility for misuse, unauthorized retention and infringement. The author and contributors disclaim liability for users’ violations.
5. Rights holders can [open an issue](https://github.com/FuerYang0624/Attune/issues) about a service adapter or external link. The maintainer will remove affected material promptly after verification.

## License and credits

**Fuer Yang** created Attune and releases its own code under the [MIT License](LICENSE). Thanks to **CharlesPikachu** for [musicdl](https://github.com/CharlesPikachu/musicdl), which supplies search clients and inspired the early player interface. That dependency carries its own [PolyForm Noncommercial 1.0.0 license](attune/web/vendor/musicdl.LICENSE.txt).

Thanks to the developers of Flask, Requests, TinyTag, Capacitor, pywebview, qrcode-generator and jsQR, and to the photographers on Wikimedia Commons. See the [third-party notices](THIRD_PARTY_NOTICES.md) for component licenses and photo credits.
