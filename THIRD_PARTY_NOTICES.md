# Third-Party Open-Source Notices / 第三方开源组件致谢

Attune (知音) is built as an independent cross-platform desktop/mobile workspace and gratefully builds upon the following open-source libraries:

1. **musicdl** — <https://github.com/CharlesPikachu/musicdl>  
   - License: [PolyForm Noncommercial 1.0.0](attune/web/vendor/musicdl.LICENSE.txt), copyright 2018–2026 CharlesPikachu.
   - Usage: Installed as a Python dependency (`musicdl==2.14.2`) providing multi-platform search and audio stream extraction clients. The web player interface structure originally drew inspiration from musicdl's modern web player example and has been extensively rewritten into the independent `Attune` architecture.

2. **Flask** — <https://github.com/pallets/flask> (BSD-3-Clause License)
3. **Requests** — <https://github.com/psf/requests> (Apache License 2.0)
4. **TinyTag** — <https://github.com/tinytag/tinytag> (MIT License)
5. **Capacitor** — <https://github.com/ionic-team/capacitor> (MIT License, optional mobile packaging)
6. **pywebview** — <https://github.com/r0x0r/pywebview> (BSD-3-Clause License, optional Windows/Linux native window shell)
7. **qrcode-generator 2.0.4** — [Kazuhiko Arase](https://github.com/kazuhikoarase/qrcode-generator), [MIT License](attune/web/vendor/qrcode.LICENSE.txt). Encodes the local pairing address on the desktop.
8. **jsQR 1.4.0** — [cozmo](https://github.com/cozmo/jsQR), [Apache License 2.0](mobile/www/vendor/jsQR-LICENSE.txt). Offline QR recognition for mobile WebViews.
9. **PySide6 and Qt 6** — [Qt for Python](https://www.qt.io/qt-for-python). Windows and Linux use PySide6 for the floating lyric window. Linux also uses Qt WebEngine for the player. See the licenses distributed with the corresponding Qt modules and PySide6 packages.


## Music service identifiers

Service names and trademarks belong to their respective owners. Attune uses its own illustrated symbols to distinguish sources. These labels and drawings do not imply affiliation or endorsement.

## Wallpaper gallery

The [photo catalog](attune/web/photos/catalog.json) identifies all 18 offline images and their Wikimedia Commons thumbnails. The catalog records the creator, original source, license marker and pixel dimensions. Originals are distributed unchanged. Wikimedia Commons marked 17 images as [CC0](https://creativecommons.org/publicdomain/zero/1.0/) when selected.

The remaining image, [Mystic Mountain in the Carina Nebula](https://commons.wikimedia.org/wiki/File:Mystic_mountaindddd.jpg), is marked public domain on Wikimedia Commons. Image credit goes to NASA, ESA, M. Livio and the Hubble 20th Anniversary Team (STScI).

The [online fallback list](attune/web/photos/online.json) contains metadata and links only. Open-license search uses Wikimedia Commons and Openverse. Queries with Chinese names may use Wikidata to find English labels. The metadata label comes from the respective source. The preview links to the source record so users can verify details before reuse.

The online wallpaper search uses the [Wallhaven API](https://wallhaven.cc/help/api) to find public, safe-for-work entries. Wallhaven artwork is retrieved on demand and is not distributed with Attune. Check the original work, creator permissions and [site terms](https://wallhaven.cc/terms) before using a result, including for personal wallpaper. A search result does not grant a license.

The timeline includes title and artist metadata selected from [Hit FM annual singles charts](https://www.hitoradio.com/newweb/chart_2.php?ch_year=2004). No recordings are included.

### Online wallpaper collections

The default online view combines specialized wallpaper collections. Wikimedia Commons and Openverse are available separately under 开放图库. Search terms are matched on the device for the following three collections. Their images remain on the original services. Attune requests thumbnails as they come into view, then loads full resolution after selection. Where GitHub's raw file endpoint is unavailable, the app may request the same public asset via jsDelivr.

- [Bing Wallpaper Archive](https://github.com/npanuhin/Bing-Wallpaper-Archive) supplies the [Chinese daily metadata feed](https://bing.npanuhin.me/CN-zh.min.json). Microsoft Bing serves the originals, with an archive fallback. Credits and rights belong to the individual creators and agencies.
- [Core Builds](https://github.com/brevityA/CoreBuildsApps/blob/main/Wallpapers/README.md) provides a [live collection manifest](https://raw.githubusercontent.com/brevityA/CoreBuildsApps/main/Wallpapers/manifest.json). The app filters for 4K artwork. Check the source for applicable terms.
- [KDE Plasma wallpapers](https://github.com/KDE/plasma-workspace-wallpapers/tree/v6.6.5) supplies the names, artists, screen sizes and individual license markers used in the desktop and portrait index. Each linked wallpaper's metadata specifies its own license.

Check the source and artist's permission before downloading or reusing an image. Search and preview availability do not imply permission to redistribute artwork.
