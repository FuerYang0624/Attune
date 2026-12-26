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
    from attune.server import app, ICON_CATALOG
    from werkzeug.serving import make_server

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
