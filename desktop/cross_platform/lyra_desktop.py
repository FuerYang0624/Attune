#!/usr/bin/env python3
"""
Lyra (天琴) — Cross-Platform Desktop Client Launcher (Windows / Linux / macOS fallback)
======================================================================================
Starts the embedded local Lyra Flask backend on 127.0.0.1:5050 and opens a sleek
native desktop window using `pywebview` (Edge WebView2 on Windows, GTK/WebKit on Linux),
gracefully falling back to the system browser if pywebview is unavailable.
"""

import os
import sys
import time
import threading
import webbrowser
import urllib.request

# Ensure package root is importable when frozen via PyInstaller or run directly
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

PORT = int(os.environ.get("PORT", 5050))
HOST = os.environ.get("HOST", "0.0.0.0")
URL = f"http://127.0.0.1:{PORT}/"


def _wait_for_health(timeout_sec: float = 15.0) -> bool:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health", timeout=0.8) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.15)
    return False


def main():
    from lyra.server import run_server

    server_thread = threading.Thread(target=run_server, kwargs={"host": HOST, "port": PORT}, daemon=True)
    server_thread.start()
    _wait_for_health()

    try:
        import webview  # type: ignore

        webview.create_window(
            "Lyra · 天琴",
            URL,
            width=1240,
            height=790,
            min_size=(960, 640),
            text_select=True,
        )
        webview.start()
    except Exception:
        webbrowser.open(URL)
        print(f"Lyra is running at {URL} (Press Ctrl+C to quit)")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
