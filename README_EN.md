<div align="center">
  <img src="desktop/macos/icons/attune_moon_ru.png" width="84" height="84" alt="A celadon note and a small golden moon">
  <h1>Attune · 知音</h1>
  <p><em>Somewhere in the space between two notes, a friend heard a river.</em></p>
  <p>A free personal music player for the recordings on your drives, the playlists you keep across services and the things you write while listening.</p>
  <p><a href="https://github.com/FuerYang0624/Attune/releases/latest"><strong>Download</strong></a> · <a href="#installation">Installation</a> · <a href="docs/GUIDE_EN.md">User guide</a> · <a href="#terms-of-use">Terms of use</a> · <a href="README.md">中文</a></p>
</div>

![A lone boat on the river, with mountains reflected in the water](attune/web/assets/moments/jadewater.svg)

## What the listener heard

In an [old Chinese story](https://zh.wikisource.org/zh-hans/呂氏春秋/卷十四), Bo Ya played the qin with a mountain in mind. Zhong Ziqi listened and heard how high that mountain rose. A little later Bo Ya thought of flowing water, and his friend heard the river. The name 知音 (*zhīyīn*) recalls someone who knows you well enough to hear what you leave unsaid.

I think of that story when a friend sends me a song late at night, without a word. Halfway through, I know why they chose it.

Years later, the link may be dead. Perhaps all I remember is the applause before the first note, the rain against a train window, or a stranger writing about home in the comments. I started Attune to put my scattered music collection in order. As the collection grew, I wanted to keep a little of that evening with the song.

### The mark

In his [*First Ode to the Red Cliff*](https://zh.wikisource.org/zh-hans/前赤壁賦), Su Shi writes of the breeze on the river and the moon between the mountains. The ear receives them as sound, the eye as color. In the icon, a celadon note rises to a peak and flows down into water. Two fine lines beneath the moon are there for the breeze.

## Listening with Attune

**Find the recording you remember.** Search for songs and playlists across sources. Compare the artist, album and running time before choosing a version. The source selector is on the right of the desktop player. The quality menu on the left distinguishes the requested tier from the stream Attune actually receives. It shows the format, bit depth and sample rate when available, with system output information on Mac. Select 只在当前版本内切换 to stay on the same provider and track ID. Open 本曲切换记录 to review the file formats and any failed switches.

**Keep a collection in place.** Point Attune at a music folder on a local drive or mounted NAS. Import public playlist links together and retry individual imports. These links bring in track listings, so playback still depends on access to each recording. When you start a song from a playlist, you can jump back to its place in the list.

**Remember a line.** Keep one, two or three lines of lyrics on your desktop. Adjust alignment, spacing, text size and timing. Write a note at a particular moment or save a comment with the song, author and date. Open 我的评论 on desktop or 我的 → 评论 on mobile to review your notes or remove a like under 赞过的. Search your saved comments and return to the same second when a playback position is available. **Likes are local to Attune. They never post to another service.**

**Take a different route home.** Choose a familiar artist or leave room for new voices in a 15, 30 or 45 minute mix. Browse the combined chart or hear a single service’s chart in its own order. On desktop, the Music Time Machine takes you through annual Hit FM selections going back to 1998.

**Move between devices.** Pair a phone and computer by QR code on a trusted network. Merge playlists, favorites, listening history and notes, or hand off playback. For remote sync, use your own WebDAV server or secret GitHub Gist. The desktop app also supports Supabase. The receiving device still needs access to the audio.

There are no ads and no Attune account to create. See the [user guide](docs/GUIDE_EN.md) for gestures, shortcuts and troubleshooting.

## Installation

Expand **Assets** on the [latest release](https://github.com/FuerYang0624/Attune/releases/latest). Choose the package for your device. It includes the runtime. GitHub’s source archives are for development. Quit the old desktop app before upgrading.

| Device | Download |
| --- | --- |
| Mac with Apple silicon | `Attune-macOS-arm64.dmg` |
| Windows 10 or 11, x64 | `Attune-Windows-x64.exe` |
| Linux desktop, x86_64 | `Attune-Linux-x86_64.tar.gz` |
| Android phone or tablet | `Attune-Android.apk` |

### macOS

Open the DMG, drag Attune to Applications, eject the disk image and launch from Applications. Community builds are not notarized by Apple. If macOS cannot verify the developer, confirm the origin of the download and consult [Apple’s guidance](https://support.apple.com/en-us/102445). Stop if the system reports damage or malware. For an external drive or NAS, check the mount point and grant access to the music folder when prompted.

### Windows

Run the EXE from a writable folder. Allow time for the first extraction and shortcut creation. The updater uses the ZIP. If the app opens in your browser, keep the local service running and check the [WebView2 runtime](https://developer.microsoft.com/microsoft-edge/webview2/). For startup problems, see `%USERPROFILE%\.attune\desktop-startup.log`. If you have an older build with an `_internal` folder, keep that entire folder with the executable.

### Linux

In a writable directory on an x86_64 desktop, run the following commands.

```sh
tar -xzf Attune-Linux-x86_64.tar.gz
./Attune/Attune
```

Keep the extracted directory together. If the executable lost its permissions, run `chmod +x ./Attune/Attune`. Launch from a terminal to identify missing libraries. On Ubuntu 24.04, the packages for `libEGL.so.1`, `libxcb-cursor.so.0` and `libpulse.so.0` are `libegl1`, `libxcb-cursor0` and `libpulse0` respectively. Install any missing packages with your distribution’s package manager.

### Phones and tablets

**Android** runs independently. Verify the source before allowing the APK installer. You can revoke its permission after installation. The overlay permission is needed only for floating lyrics. If the signing key differs from your installed version, back up your data and check the source before considering removal.

**iPhone and iPad** can use Safari on the same trusted network as the desktop app. Open **设置 → 同步** on the computer, visit the displayed LAN address in Safari and leave the computer running. If the address is unreachable, check local network access and guest network isolation.

### First launch and updates

- Open **已下载 → 存储位置** to select a music folder, or click **＋** next to **我的歌单** to import a playlist.
- Installed apps try to resume playback. Change this under **设置 → 播放** on desktop or **我的 → 设置 → 播放与下载** on mobile. A browser may require a tap to begin.
- Check for updates under **设置 → 关于** on desktop. If an update fails, use the release page. Back up the `.attune` folder in your home directory and any separate music folders before migrating or reinstalling.

[Mobile guide in Chinese](mobile/MOBILE_GUIDE.md) · [Troubleshooting](docs/GUIDE_EN.md#troubleshooting) · [Run from source](docs/GUIDE_EN.md#run-from-source) · [Release notes](docs/RELEASE.md)

## Terms of use

**Content and rights.** Attune is an independent project with no affiliation with the listed music services. It does not host a music catalog or ship commercial recordings. Names and symbols identify sources. Rights to music, lyrics, artwork, comments and trademarks remain with their respective owners. The software license grants no rights to third-party content.

**Permitted use.** Use only material you are authorized to access. Observe applicable law and each service’s terms, including regional, subscription and account restrictions. Do not circumvent access controls or collect, distribute, resell, broadcast or commercially exploit material without permission. Third-party integrations are for personal, noncommercial study and testing. This project asks users to delete test audio and temporary caches within 24 hours. This condition grants no copyright permission.

**Privacy.** Online searches, playback, image browsing and update checks contact external services. Optional cloud sync sends selected data to the provider you configure. Use LAN access only on trusted networks and keep the service off the public internet. Protect pairing details, credentials, cookies, tokens and backups.

**Availability and reports.** Results, matches, quality and availability depend on the source, permissions and network. Back up your data before moving files or merging libraries. The software is provided under the [MIT License](LICENSE). For rights concerns, [open an issue](https://github.com/FuerYang0624/Attune/issues) with the relevant page, material identifier, basis of your claim and a way to reach you. Keep private documents and credentials out of public reports.

Designed and maintained by **Fuer Yang**. Attune’s own code uses the [MIT License](LICENSE). The [musicdl](https://github.com/CharlesPikachu/musicdl) dependency is separately licensed under [PolyForm Noncommercial 1.0.0](attune/web/vendor/musicdl.LICENSE.txt). See [third-party notices](THIRD_PARTY_NOTICES.md) for additional terms.
