#!/usr/bin/env python3
"""Launch the local Attune server in a native window or the default browser."""

from http.client import HTTPException
import json
import multiprocessing
import os
from pathlib import Path
import socket
import sys
import threading
import time
import traceback
import urllib.request
import webbrowser


# Source checkout only. Frozen builds must resolve imports from their own archive.
if not getattr(sys, "frozen", False):
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

WINDOWS_APP = sys.platform == "win32" and getattr(sys, "frozen", False)


def _configure_frozen_env():
    if not getattr(sys, "frozen", False):
        return
    # In windowed mode Python starts with no stdout/stderr. Some backend
    # dependencies query their encoding or call flush() at import time.
    for name in ("stdout", "stderr"):
        if getattr(sys, name) is None:
            setattr(sys, name, open(os.devnull, "w", encoding="utf-8"))

    if WINDOWS_APP:
        # Use Windows certificate validation (including enterprise roots)
        # before importing the server or its pooled requests adapters.
        import truststore
        truststore.inject_into_ssl()
    import certifi

    ca = certifi.where()
    if os.path.isfile(ca):
        # Relaunches must refer to the new one-file extraction directory. Preserve
        # user/system CA overrides, but never inherit a previous _MEI... path.
        for key in ("SSL_CERT_FILE", "REQUESTS_CA_BUNDLE"):
            current = os.environ.get(key, "")
            old_bundle = any(part.startswith("_MEI") for part in Path(current).parts)
            if not os.path.exists(current) or old_bundle:
                os.environ[key] = ca


def _startup_log():
    data_dir = Path(os.environ.get("ATTUNE_DATA_DIR") or "~/.attune").expanduser()
    try:
        data_dir.mkdir(parents=True, exist_ok=True)
        log = data_dir / "desktop-startup.log"
        with log.open("a", encoding="utf-8") as output:
            print(time.strftime("%Y-%m-%d %H:%M:%S"), file=output)
            traceback.print_exc(file=output)
        return f"\n\n日志文件\n{log}"
    except OSError:
        return ""


def _message(text, error=False):
    from ctypes import windll

    windll.user32.MessageBoxW(0, text, "Attune · 知音", 0x10 if error else 0x40)


def _pick_port(host, start):
    # Hyper-V/WSL can reserve a whole port range. If none of the usual ports
    # can bind, let the OS choose one; the LAN QR uses the resulting PORT.
    candidates = range(start, min(start + 30, 65536)) if 0 < start <= 65535 else ()
    for port in (*candidates, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
            try:
                if sys.platform == "linux":
                    # Match Werkzeug so closed connections in TIME_WAIT don't move the WebView origin.
                    probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                probe.bind((host, port))
                return probe.getsockname()[1]
            except OSError:
                pass
    raise RuntimeError(f"无法绑定本地地址 {host}，请检查 HOST 设置。")


def _wait_for_health(port, timeout_sec):
    from attune import APP_NAME, __version__

    # Do not send loopback requests to a system-wide HTTP proxy.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    deadline = time.monotonic() + timeout_sec
    while time.monotonic() < deadline:
        try:
            with opener.open(f"http://127.0.0.1:{port}/api/health", timeout=0.8) as response:
                data = json.loads(response.read(8192))
                return (data.get("ok") and data.get("name") == APP_NAME
                        and data.get("version") == __version__ and isinstance(data.get("sources"), int)
                        and data["sources"] > 0)
        except (HTTPException, OSError, ValueError, AttributeError):
            time.sleep(0.15)
    return False


_owns_backend = False


def _start_backend():
    global _owns_backend
    from attune.server import run_server

    if sys.platform == "linux":
        # The updater checks that this process survives startup before exiting.
        # Wait for that exact parent to release PORT and the persistent WebView profile.
        parent = os.environ.pop("ATTUNE_LINUX_UPDATE_PARENT", None)
        if parent:
            deadline = time.monotonic() + 10
            while str(os.getppid()) == parent and time.monotonic() < deadline:
                time.sleep(0.1)

    host = os.environ.get("HOST") or "0.0.0.0"
    try:
        port = int(os.environ.get("PORT", 5050))
    except ValueError:
        port = 5050
    # A fresh installation normally has no listener. Avoid making a
    # connection that must time out before starting our own server.
    available = _pick_port(host, port)
    if available == port or not 0 < port <= 65535 or not _wait_for_health(port, 0.5):
        port = available
        os.environ.update(HOST=host, PORT=str(port))
        worker = threading.Thread(target=run_server, kwargs={"host": host, "port": port}, daemon=True)
        worker.start()
        _owns_backend = True
        if not _wait_for_health(port, 25.0):
            raise RuntimeError(f"本地服务启动失败，请检查端口 {port} 是否可用。")
    return f"http://127.0.0.1:{port}/"


def _configure_media():
    """Match the Mac player's async starts and queue transitions in this process."""
    if sys.platform != "linux":
        return
    name = "QTWEBENGINE_CHROMIUM_FLAGS"
    flags = os.environ.get(name, "")
    if "--autoplay-policy=" not in flags:
        os.environ[name] = (flags + " --autoplay-policy=no-user-gesture-required").strip()


def _open_window(url):
    try:
        import webview

        if WINDOWS_APP:
            from webview.platforms import winforms

            if winforms.renderer == "mshtml":
                # Legacy Internet Explorer cannot run Attune's JavaScript.
                raise RuntimeError("WebView2 unavailable")

        window = webview.create_window("Attune · 知音", url + "?desktop=1", width=1240, height=790,
                                       min_size=(960, 640), text_select=True)
        if sys.platform in ("win32", "linux"):
            from lyrics_bridge import register_lyrics
            from preferences_bridge import register_preferences

            configure_frame = None
            if sys.platform == "win32":
                from windows_frame import register_frame
                from windows_media import register_player_media
                from windows_wallpaper import register_wallpaper

                configure_frame = register_frame
                register_player_media(window, url)
                configure_frame(window, url)
                register_wallpaper(window, url)
            register_lyrics(window, url)
            register_preferences(window, url, configure_frame)
        # Keep theme and volume choices across restarts, in an Attune-only profile.
        if WINDOWS_APP:
            profile = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "Attune" / "WebView"
            webview.start(private_mode=False, storage_path=str(profile))
        elif sys.platform == "linux":
            profile = Path(os.environ.get("XDG_DATA_HOME") or Path.home()/".local/share") / "Attune" / "WebView"
            webview.start(gui="qt", private_mode=False, storage_path=str(profile))
        else:
            webview.start()
    except Exception:
        if WINDOWS_APP:
            _startup_log()
            _open_browser_player(url)
            return
        webbrowser.open(url)
        print(f"Attune is running at {url} (Press Ctrl+C to quit)")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass


def _open_browser_player(url):
    """A modal acknowledgement must never terminate a working player."""
    from attune.browser_session import session

    if not _owns_backend:
        webbrowser.open(url)
        return
    address = url + "#attune-window=" + session.begin()
    if not webbrowser.open(address):
        _message(f"请在浏览器中打开知音\n{address}")
    if not session.wait():
        _message("未能连接本地播放器。请确认系统默认浏览器可用，再重新打开知音。", error=True)


def main():
    _configure_frozen_env()
    _configure_media()
    if "--smoke-catalogue" in sys.argv:
        from desktop_smoke import check_catalogue

        check_catalogue()
        return
    if "--smoke-player" in sys.argv:
        from desktop_smoke import check_player

        check_player()
        return
    if "--smoke-test" in sys.argv:
        from desktop_smoke import check_package

        check_package(_wait_for_health)
        return

    installed = False
    if WINDOWS_APP:
        try:
            import windows_install

            if windows_install.launch_installed_copy():
                return
            installed = True
        except Exception:
            # A read-only profile or a locked older installation should not
            # prevent a downloaded copy from working.
            _startup_log()

    url = _start_backend()
    if installed:
        try:
            windows_install.create_desktop_shortcut()
        except Exception:
            _startup_log()
    _open_window(url)


if __name__ == "__main__":
    multiprocessing.freeze_support()
    try:
        main()
    except Exception as exc:
        if set(sys.argv) & {"--smoke-test", "--smoke-player", "--smoke-catalogue"}:
            log = os.environ.get("ATTUNE_SMOKE_LOG")
            if log:
                Path(log).write_text(traceback.format_exc(), encoding="utf-8")
            traceback.print_exc()
        elif WINDOWS_APP:
            _message(f"知音启动失败\n{exc}" + _startup_log(), error=True)
        else:
            raise
        raise SystemExit(1)
