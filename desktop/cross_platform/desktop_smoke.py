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
    from attune.server import app, ICON_CATALOG, MANAGER, DATA_DIR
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
                and health["sources"] > 0):
            raise RuntimeError(f"Unexpected application health response: {health}")
        with client.get("/") as home:
            html = home.get_data(as_text=True)
        assets = set(re.findall(r'(?:src|href)="(/static/[^"?]+)', html))
        required = {"/static/app.js", "/static/fx.js", "/static/space.js", "/static/weather.js", "/static/style.css",
                    "/static/windows-frame.js", "/static/windows-frame.css",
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


def _open_test_player(url, profile, finished):
    import webview
    window = webview.create_window("Attune playback check", url, width=1140, height=720)

    permissions = None
    if sys.platform == "win32":
        from windows_media import register_player_media
        permissions = register_player_media(window, url)

    def close():
        finished.wait(45)
        window.destroy()

    webview.start(close, gui="qt" if sys.platform == "linux" else "edgechromium",
                  private_mode=False, storage_path=str(profile))
    return permissions


def check_player(opener=_open_test_player):
    """Exercise the packaged app in its real WebView, using silent local audio only."""
    import io
    import wave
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
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as media:
            media.setparams((2, 2, 44100, 0, "NONE", ""))
            media.writeframes(bytes(44100 * 4 * 4))
        content = buffer.getvalue()
        # Only this test process serves the fixture. No test endpoint exists
        # on the installed server, and all test state uses an isolated profile.
        @app.before_request
        def fixtures():
            path = request.path
            if path == "/":
                html = (Path(backend.STATIC_DIR) / "index.html").read_text(encoding="utf-8")
                test = """<script>
                addEventListener('load', () => {
                  let sent=false, started=false, first=0;
                  const done = (ok,detail) => {
                    if (sent) return;
                    sent=true;
                    fetch('/result',{method:'POST',headers:{'Content-Type':'application/json'},
                      body:JSON.stringify({ok,detail})});
                  };
                  const fail=()=>done(false,[document.getElementById('audio')?.error?.code,document.getElementById('toast')?.textContent,first]);
                  setTimeout(fail,26000);
                  try {
                    playQuality='lossless';
                    const tracks=['901','902'].map(identifier=>({identifier, source_id:'NeteaseMusicClient',
                      track_id:'NeteaseMusicClient:'+identifier,singers:'Fixture',song_name:'Test '+identifier,
                      duration_sec:4,needs_resolve:true}));
                    startQueueFromList(tracks,0,'fixture');
                    const timer=setInterval(()=>{
                      if (sent) {clearInterval(timer);return;}
                      const el=document.getElementById('audio');
                      if (el.paused || el.readyState<2 || el.currentTime<.2 || !el.currentSrc.includes('/api/stream/')) return;
                      if (!started && queueIndex===0) {
                        started=true;first=el.currentTime;
                        playAtIndex(1);
                      } else if (queueIndex===1 && started && currentTrack()?.identifier==='902' &&
                          el.currentSrc.endsWith('/'+currentTrack().token)) {
                        done(true,[first,el.currentTime,el.canPlayType('audio/mpeg'),el.canPlayType('audio/flac')]);
                      }
                    },60);
                  } catch(e){done(false,String(e));}
                });
                </script>"""
                return Response(html.replace("</body>", test + "</body>"), mimetype="text/html",
                                headers={"Content-Security-Policy": "default-src 'self' data: blob: 'unsafe-inline'"})
            if path == "/result":
                report.update(request.get_json())
                finished.set()
                return Response(status=204)
            if path in ("/test/901", "/test/902"):
                if request.headers.get("Range") != "bytes=0-4095":
                    streamed.add(path.rsplit("/", 1)[1])
                return Response(content, mimetype="audio/wav").make_conditional(
                    request, accept_ranges=True, complete_length=len(content))
            if path.startswith("/api/") and path != "/api/resolve" and not path.startswith("/api/stream/"):
                return jsonify({})
            return None

        with make_server("127.0.0.1", 0, app, threaded=True) as server:
            base = f"http://127.0.0.1:{server.server_port}"

            def local_source(ident, quality):
                if ident not in ("901", "902"):
                    raise ValueError("Unexpected recording")
                url = base + "/test/" + ident
                ok, length = backend._probe_audio_info(url)
                if not ok or length != len(content):
                    raise RuntimeError("Could not verify local WAV header")
                resolved.add(ident)
                return dict(url=url, ext="wav", lossless=True, file_size="689 KB", size_bytes=length,
                            quality_tier="lossless", headers={})

            backend._direct_netease_id_url = local_source
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                permissions = opener(base + "/?desktop=1", root / "WebView", finished)
            finally:
                server.shutdown()
                worker.join(timeout=3)
        if permissions is not None:
            report["permissions"] = permissions
        if not report.get("ok") or resolved != {"901", "902"} or streamed != resolved:
            raise RuntimeError(f"Decoder check failed: {report}, sources={resolved}, streams={streamed}")
        result = f"Attune WebView playback passed: {report['detail']}"
        if permissions is not None:
            result += f" {permissions}"
        if os.environ.get("ATTUNE_SMOKE_LOG"):
            Path(os.environ["ATTUNE_SMOKE_LOG"]).write_text(result, encoding="utf-8")
        print(result)
