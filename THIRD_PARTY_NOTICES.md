# Third-Party Notices

Lyra (天琴) is licensed under the **MIT License** (see `LICENSE`).  
It builds upon the following open-source libraries and public open-data services:

1. **Flask** — <https://github.com/pallets/flask>  
   - License: BSD-3-Clause  
   - Usage: Local desktop HTTP server (`lyra/server.py`).

2. **Requests** — <https://github.com/psf/requests>  
   - License: Apache-2.0  
   - Usage: Personal cloud (WebDAV / Subsonic) client, cloud sync client, and SSRF-protected plugin HTTP relay.

3. **TinyTag** — <https://github.com/tinytag/tinytag>  
   - License: MIT  
   - Usage: Local FLAC/MP3/WAV/M4A metadata & embedded album artwork extraction.

4. **Capacitor** — <https://github.com/ionic-team/capacitor>  
   - License: MIT  
   - Usage: Native Android & iOS mobile app container (`mobile/`).

5. **Radio Browser Public API** — <https://www.radio-browser.info/>  
   - Open community internet radio directory used for built-in legal open radio stations and the example plugin (`plugins/open-radio-browser.js`).

6. **LRCLIB** — <https://lrclib.net/>  
   - Open-source community synced lyrics API used as an optional fallback for local tracks without sidecar `.lrc` files.
