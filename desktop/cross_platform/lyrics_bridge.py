"""Bridge between the packaged player and the Windows/Linux lyric window."""

import json
import multiprocessing
import threading
from urllib.parse import urlsplit


def _serve(pipe):
    # A separate GUI loop keeps the Qt widget independent of both WinForms
    # (Windows WebView2) and the Linux player. Never fork a WebView process.
    from lyrics_window import run

    run(pipe)


def register_lyrics(window, home_url):
    home = urlsplit(home_url)
    if home.scheme != "http" or home.hostname != "127.0.0.1" or not home.port:
        return
    lock = threading.Lock()
    conn = child = None
    closed = False

    def local():
        page = urlsplit(window.get_current_url() or "")
        return (page.scheme, page.netloc, page.path) == (home.scheme, home.netloc, home.path)

    def receive(pipe):
        try:
            while True:
                action, state = pipe.recv()
                if not closed and local():
                    data = json.dumps([action, state], ensure_ascii=True)
                    window.run_js(f"window.__attuneNativeAction?.(...{data})")
                    if action == "openDesktopLyricsPrefs":
                        window.restore()
                        window.show()
        except (OSError, EOFError):
            pass
        finally:
            pipe.close()

    def attune_lyrics(message):
        nonlocal conn, child
        if not local() or not isinstance(message, dict):
            raise PermissionError("桌面歌词仅供本机播放器使用")
        with lock:
            if closed:
                return
            if not child or not child.is_alive():
                ctx = multiprocessing.get_context("spawn")
                conn, other = ctx.Pipe()
                child = ctx.Process(target=_serve, args=(other,), daemon=True)
                child.start()
                other.close()
                threading.Thread(target=receive, args=(conn,), daemon=True).start()
            conn.send(message)

    def close():
        nonlocal closed
        with lock:
            closed = True
            if child and child.is_alive():
                try:
                    conn.send(None)
                except (EOFError, OSError):
                    pass
                child.join(timeout=1)

    window.expose(attune_lyrics)
    window.events.closed += close
