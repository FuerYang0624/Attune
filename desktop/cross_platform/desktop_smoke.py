"""Offline release check run by the packaged executable, outside the checkout."""

import os
from pathlib import Path
import re
import sys
import tempfile
import threading


def _offline(event, args):
    if event == "socket.getaddrinfo" and args[0] == "127.0.0.1":
        return
    if event == "socket.connect" and args[1][0] == "127.0.0.1":
        return
    if event in {"socket.connect", "socket.getaddrinfo", "socket.sendto"}:
        raise RuntimeError("Network access disabled during the package smoke test")


def _check_assets(wait_for_health):
    from attune import APP_NAME, __version__
    from attune.server import app, ICON_CATALOG, MANAGER, DATA_DIR, SOURCE_ORDER
    from werkzeug.serving import make_server

    for source in ("QQ", "Netease", "Kuwo", "Kugou", "Migu", "Soda"):
        client = MANAGER.client(source + "MusicClient")
        directory = Path(client.work_dir)
        if not (directory.is_dir() and directory.resolve().is_relative_to(Path(DATA_DIR).resolve())):
            raise RuntimeError(f"{source} needs a writable user directory")

    # Exercise real socket I/O and the launcher's health probe too. A random
    # loopback port avoids any installed instance and the normal LAN beacon.
    with make_server("127.0.0.1", 0, app, threaded=True) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            if not wait_for_health(server.server_port, 5):
                raise RuntimeError("Desktop launcher could not reach the packaged backend")
        finally:
            server.shutdown()
            worker.join(timeout=3)

    with app.test_client() as client:
        health = client.get("/api/health").get_json()
        if not (health["ok"] and health["name"] == APP_NAME and health["version"] == __version__
                and health["sources"] == len(SOURCE_ORDER) == 57):
            raise RuntimeError(f"Unexpected application health response: {health}")
        with client.get("/") as home:
            html = home.get_data(as_text=True)
        assets = set(re.findall(r'(?:src|href)="(/static/[^"?]+)', html))
        required = {"/static/app.js", "/static/fx.js", "/static/space.js", "/static/weather.js", "/static/style.css",
                    "/static/windows-frame.js", "/static/windows-frame.css", "/static/browser-session.js",
                    "/static/voyage.js", "/static/years.js", "/static/landing.css", "/static/vendor/qrcode.js",
                    "/static/timeline.css", "/static/timeline.js", "/static/transport.css",
                    "/static/search-flow.js", "/static/search-flow.css",
                    "/static/photo_keywords.js", "/static/gallery.js", "/static/gallery.css", "/static/discovery.css"}
        if home.status_code != 200 or not required.issubset(assets):
            raise RuntimeError(f"Missing desktop resources: {sorted(required - assets)}")
        for dep, consumer in (("space", "fx"), ("voyage", "fx"), ("weather", "fx"), ("fx", "app"), ("years", "app"),
                              ("timeline", "app"), ("search-flow", "app"), ("photo_keywords", "gallery")):
            if html.index(f"/static/{dep}.js") > html.index(f"/static/{consumer}.js"):
                raise RuntimeError(f"{dep}.js must be loaded before {consumer}.js")
        if "/static/preferences-window.js" not in assets:
            raise RuntimeError("Missing settings window bridge")
        with client.get("/static/preferences.html") as settings:
            page = settings.get_data(as_text=True)
            if settings.status_code != 200 or "data-settings-window" not in page or "app.js" in page:
                raise RuntimeError("Invalid standalone preferences page")
            assets.update("/static/" + item for item in re.findall(r'(?:src|href)="[.]/([^"?]+)', page))
        assets.update(icon["preview"] for icon in ICON_CATALOG)
        with client.get("/static/photos/catalog.json") as catalog:
            photos = catalog.get_json()
            if not photos:
                raise RuntimeError("No built-in wallpapers")
            for photo in photos:
                for folder in ("photos", "photos/thumbs"):
                    assets.add(f"/static/{folder}/{photo['id']}.jpg")
        assets.add("/static/photos/online.json")
        for asset in assets:
            with client.get(asset) as response:
                if response.status_code != 200 or not response.get_data():
                    raise RuntimeError(f"Missing or empty asset: {asset}")


def check_package(wait_for_health=None):
    if wait_for_health is None:
        from desktop.cross_platform.attune_desktop import _wait_for_health as wait_for_health
    sys.addaudithook(_offline)
    with tempfile.TemporaryDirectory(prefix="attune-test-", ignore_cleanup_errors=True) as temp:
        root = Path(temp)
        os.environ.update(ATTUNE_DATA_DIR=str(root / "profile"),
                          ATTUNE_DOWNLOAD_DIR=str(root / "downloads"),
                          MUSICDL_ACCESS_KEY="")
        previous = Path.cwd()
        os.chdir(root)
        try:
            _check_assets(wait_for_health)
            if sys.platform in ("win32", "linux") and getattr(sys, "frozen", False):
                # Verify the shipped Qt plugins and lyric painter without a display.
                os.environ["QT_QPA_PLATFORM"] = "offscreen"
                from lyrics_window import smoke_test
                smoke_test(root)
            if sys.platform == "win32" and getattr(sys, "frozen", False):
                # Import WebView2 directly so the legacy MSHTML fallback cannot
                # hide a missing DLL or update the test user's registry.
                from base64 import b64encode
                from attune.server import STATIC_DIR
                from webview.platforms import edgechromium
                import windows_frame
                import windows_install
                import windows_wallpaper

                windows_frame.smoke_test()
                if "--installed-check" not in sys.argv:
                    windows_install.smoke_test(root)
                if edgechromium.renderer != "edgechromium":
                    raise RuntimeError("Missing Windows WebView2 bindings")
                # Exercise the actual Windows JPEG decoder without displaying a
                # dialog or changing the runner's desktop wallpaper.
                photos = Path(STATIC_DIR) / "photos"
                original = min(photos.glob("*.jpg"), key=lambda p: p.stat().st_size).read_bytes()
                if windows_wallpaper._jpeg_bytes(b64encode(original).decode("ascii")) != original:
                    raise RuntimeError("Windows wallpaper bridge changed JPEG bytes")
        finally:
            os.chdir(previous)
    result = "Attune desktop package smoke test passed"
    log = os.environ.get("ATTUNE_SMOKE_LOG")
    if log:
        Path(log).write_text(result, encoding="utf-8")
    print(result)


def check_catalogue():
    """Explicit release test. Query public metadata only, without library data."""
    import time
    from concurrent.futures import ThreadPoolExecutor
    from urllib.parse import urlsplit
    import requests

    with tempfile.TemporaryDirectory(prefix="attune-catalog-", ignore_cleanup_errors=True) as tmp:
        os.environ.update(ATTUNE_DATA_DIR=str(Path(tmp)/"profile"), ATTUNE_DOWNLOAD_DIR=str(Path(tmp)/"downloads"),
                          MUSICDL_ACCESS_KEY="")
        from attune import server as backend

        allowed = {
            ("music.163.com", "/api/cloudsearch/pc"),
            ("itunes.apple.com", "/search"),
            ("c.musicapp.migu.cn", "/v1.0/content/search_all.do"),
            ("pd.musicapp.migu.cn", "/MIGUM3.0/v1.0/content/search_all.do"),
        }
        send = requests.adapters.HTTPAdapter.send
        codes = []

        def metadata_only(adapter, req, **options):
            url = urlsplit(req.url)
            if url.scheme != "https" or (url.hostname, url.path) not in allowed or options.get("verify") is False:
                raise requests.ConnectionError("Not a public metadata endpoint")
            try:
                response = send(adapter, req, **options)
            except requests.RequestException as exc:
                codes.append((url.hostname, type(exc).__name__))
                raise
            codes.append((url.hostname, response.status_code))
            if 'audio/' in response.headers.get("Content-Type", ""):
                response.close()
                raise requests.ConnectionError("Unexpected media response")
            return response

        def catalogue(source):
            start = time.monotonic()
            rows = backend._CATALOG_PROVIDERS[source+"MusicClient"]("Spring", limit=5, catalog_page=1)
            if any(not r.get("song_name") or r.get("download_url") or r.get("token") for r in rows):
                raise RuntimeError("Unexpected catalogue payload")
            return source, (len(rows), round(time.monotonic()-start, 2))

        requests.adapters.HTTPAdapter.send = metadata_only
        try:
            with ThreadPoolExecutor(3) as pool:
                results = dict(pool.map(catalogue, ("Netease", "Migu", "Apple")))
        finally:
            requests.adapters.HTTPAdapter.send = send
    summary = f"Attune public catalogues (count, seconds) {results} transport {codes}"
    if not any(count for count, _ in results.values()):
        raise RuntimeError(summary)
    if os.environ.get("ATTUNE_SMOKE_LOG"):
        Path(os.environ["ATTUNE_SMOKE_LOG"]).write_text(summary, encoding="utf-8")
    print(summary)



def _open_test_player(url, profile, finished):
    import webview
    window = webview.create_window("Attune playback check", url, width=1140, height=720)

    permissions = None
    if sys.platform == "win32":
        from windows_media import register_player_media
        permissions = register_player_media(window, url)

    def close():
        finished.wait(116)
        window.destroy()

    webview.start(close, gui="qt" if sys.platform == "linux" else "edgechromium",
                  private_mode=False, storage_path=str(profile))
    return permissions


def check_player(opener=_open_test_player):
    """Exercise the packaged app in its real WebView, using silent local audio only."""
    from urllib.parse import parse_qs, urlsplit
    import requests
    from flask import request, Response, jsonify
    from werkzeug.serving import make_server

    sys.addaudithook(_offline)
    with tempfile.TemporaryDirectory(prefix="attune-media-", ignore_cleanup_errors=True) as tmp:
        root = Path(tmp)
        os.environ.update(ATTUNE_DATA_DIR=str(root / "profile"), ATTUNE_DOWNLOAD_DIR=str(root / "downloads"),
                          MUSICDL_ACCESS_KEY="", NO_PROXY="127.0.0.1", no_proxy="127.0.0.1")
        from attune import server as backend
        app = backend.app
        finished = threading.Event()
        report, resolved, streamed = {}, set(), set()
        # Locally constructed MPEG-1 Layer III silent frames (no program
        # material). At 48 kHz each 320 kb/s frame is 960 bytes or 24 ms.
        frame = bytes.fromhex("ff fb e4 00") + bytes(956)
        contents = {"901": frame * 1650, "902": frame * 1700}
        looked_up = threading.Event()
        # Only this test process serves the fixture. No test endpoint exists
        # on the installed server, and all test state uses an isolated profile.
        @app.before_request
        def fixtures():
            path = request.path
            if path == "/":
                html = (Path(backend.STATIC_DIR) / "index.html").read_text(encoding="utf-8")
                test = """<script>
                addEventListener('load', () => {
                  let sent=false;
                  const tracks=[], started=[], ended=[];
                  const done = (ok,detail) => {
                    if (sent) return;
                    sent=true;
                    fetch('/result',{method:'POST',headers:{'Content-Type':'application/json'},
                      body:JSON.stringify({ok,detail})});
                  };
                  const fail=()=>done(false,{error:audio?.error?.code,notice:document.getElementById('toast')?.textContent,
                    found:tracks.length,started,ended,time:audio?.currentTime});
                  setTimeout(fail,109000);
                  try {
                    repeatMode='off';
                    shuffleOn=false;
                    playQuality='high';
                    const source=new EventSource('/api/search?q=Fixture&sources=NeteaseMusicClient&limit=3');
                    source.addEventListener('result',event=>tracks.push(JSON.parse(event.data)));
                    source.onerror=()=>{source.close();fail();};
                    source.addEventListener('done',()=>{
                      source.close();
                      tracks.sort((a,b)=>Number(a.identifier)-Number(b.identifier));
                      if (tracks.length!==2 || tracks.some(t=>!t.needs_resolve || t.token)) return fail();
                      document.addEventListener('playing',event=>{
                        if (event.target!==audio) return;
                        const cur=currentTrack();
                        if (!cur?.token || !audio.currentSrc.endsWith('/api/stream/'+cur.token) ||
                            queueIndex!==started.length || audio.currentTime>1) return fail();
                        started.push([cur.identifier,performance.now()]);
                      },true);
                      document.addEventListener('ended',event=>{
                        if (event.target!==audio) return;
                        const id=currentTrack()?.identifier, expected=39.6+ended.length*1.2;
                        if (id!==String(901+ended.length) || !started[ended.length] ||
                            Math.abs(audio.currentTime-expected)>.25 ||
                            performance.now()-started[ended.length][1]<(expected-1)*1000) return fail();
                        ended.push([id,audio.currentTime,performance.now()]);
                        if (ended.length===2) done(true,{started,ended,switchMs:started[1][1]-ended[0][2],
                          mp3:audio.canPlayType('audio/mpeg'),flac:audio.canPlayType('audio/flac')});
                      },true);
                      startQueueFromList(tracks,0,'fixture');
                    });
                  } catch(e){done(false,String(e));}
                });
                </script>"""
                return Response(html.replace("</body>", test + "</body>"), mimetype="text/html",
                                headers={"Content-Security-Policy": "default-src 'self' data: blob: 'unsafe-inline'"})
            if path == "/result":
                report.update(request.get_json())
                finished.set()
                return Response(status=204)
            if path == "/catalogue" and request.form.get("s") == "Fixture":
                looked_up.set()
                return jsonify(result={"songs": [
                    {"id": int(key), "name": "Fixture " + key, "ar": [{"name": "Fixture"}],
                     "dt": 39600 + i*1200, "al": {"name": "Silence"}}
                    for i, key in enumerate(contents)
                ]})
            if path in ("/test/901", "/test/902"):
                ident = path.rsplit("/", 1)[1]
                content = contents[ident]
                if request.headers.get("Range") == "bytes=0-4095":
                    resolved.add(ident)
                else:
                    streamed.add(ident)
                return Response(content, mimetype="audio/mpeg").make_conditional(
                    request, accept_ranges=True, complete_length=len(content))
            if path.startswith("/api/") and path not in ("/api/resolve", "/api/search") and not path.startswith("/api/stream/"):
                return jsonify({})
            return None

        with make_server("127.0.0.1", 0, app, threaded=True) as server:
            base = f"http://127.0.0.1:{server.server_port}"

            # Route only the two external HTTPS paths to our fixture.
            # Leave provider parsing, quality checks, SSE, registry, Range
            # transport and the real decoder/queue in the installed binary.
            send = requests.adapters.HTTPAdapter.send

            def fixture_send(adapter, req, **options):
                url = urlsplit(req.url)
                if url.hostname == "music.163.com" and url.path == "/api/cloudsearch/pc":
                    req.url = base + "/catalogue"
                elif url.hostname == "music.163.com" and url.path == "/song/media/outer/url":
                    ident = parse_qs(url.query).get("id", [""])[0].split(".")[0]
                    if ident not in contents:
                        raise requests.ConnectionError("Unexpected recording")
                    req.url = base + "/test/" + ident
                elif url.hostname != "127.0.0.1":
                    raise requests.ConnectionError("No external network in package test")
                options["proxies"] = {}
                return send(adapter, req, **options)

            requests.adapters.HTTPAdapter.send = fixture_send
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                permissions = opener(base + "/?desktop=1", root / "WebView", finished)
            finally:
                requests.adapters.HTTPAdapter.send = send
                server.shutdown()
                worker.join(timeout=3)
        if permissions is not None:
            report["permissions"] = permissions
        if not looked_up.is_set() or not report.get("ok") or resolved != {"901", "902"} or streamed != resolved:
            raise RuntimeError(f"Decoder check failed: {report}, sources={resolved}, streams={streamed}")
        result = f"Attune WebView playback passed: {report['detail']}"
        if permissions is not None:
            result += f" {permissions}"
        if os.environ.get("ATTUNE_SMOKE_LOG"):
            Path(os.environ["ATTUNE_SMOKE_LOG"]).write_text(result, encoding="utf-8")
        print(result)
