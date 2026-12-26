"""A resizable companion window for the managed, local desktop player only."""

import json
import threading
from urllib.parse import urlsplit


def register_preferences(player, home_url, configure_frame=None):
    import webview

    home = urlsplit(home_url)
    if home.scheme != "http" or home.hostname != "127.0.0.1" or not home.port:
        return
    settings_url = home_url + "static/preferences.html"
    lock = threading.RLock()
    panel = None
    quitting = False
    size = [984, 770]

    def local(window, expected):
        if window is None:
            return False
        url = urlsplit(window.get_current_url() or "")
        return (url.scheme, url.netloc, url.path) == (home.scheme, home.netloc, expected)

    def deliver(target, message, expected):
        # Check again inside the page in case it navigated between the calls.
        if not local(target, expected):
            return
        address = json.dumps(f"{home.scheme}://{home.netloc}{expected}")
        body = json.dumps(message, ensure_ascii=True, separators=(",", ":"))
        target.run_js(
            "if (location.origin+location.pathname===" + address +
            ") window.AttuneSettings?.receive(" + body + ");"
        )

    class Endpoint:
        def attune_panel(self, message):
            if (not isinstance(message, dict) or message.get("kind") not in
                    {"ready", "peek", "dismiss", "control", "wallpaper", "import"}):
                return
            with lock:
                if quitting or self is not endpoint or not local(panel, "/static/preferences.html"):
                    return
                deliver(player, message, "/")

    endpoint = None

    def open_panel():
        nonlocal panel, endpoint
        if panel is not None:
            panel.restore()
            panel.show()
            return
        endpoint = Endpoint()
        child = webview.create_window(
            "偏好设置 · 知音", settings_url, js_api=endpoint, width=size[0], height=size[1],
            min_size=(670, 485), resizable=True, text_select=True
        )
        if child is None:
            raise RuntimeError("设置窗口未能打开")
        panel = child
        if configure_frame:
            configure_frame(child, settings_url)

        def resized(width, height):
            if width >= 670 and height >= 485:
                size[:] = width, height

        def closed():
            nonlocal panel, endpoint
            with lock:
                if panel is child:
                    panel = endpoint = None
                    if not quitting:
                        deliver(player, {"kind": "closed"}, "/")

        child.events.resized += resized
        child.events.closed += closed

    def close_panel():
        nonlocal panel, endpoint
        child, panel, endpoint = panel, None, None
        if child is not None:
            child.destroy()

    def attune_preferences(message):
        if not isinstance(message, dict) or not local(player, "/"):
            return
        with lock:
            if quitting:
                return
            kind = message.get("kind")
            if kind == "show":
                open_panel()
            elif kind == "close":
                close_panel()
            elif kind == "hide" and panel is not None:
                panel.hide()
                player.show()
            elif kind in ("view", "note"):
                deliver(panel, message, "/static/preferences.html")

    def stop():
        nonlocal quitting
        with lock:
            quitting = True
            close_panel()

    player.expose(attune_preferences)
    player.events.closed += stop
