#!/usr/bin/env python3
"""
Attune (知音) — Cross-Platform Desktop Client Launcher (Windows / Linux / macOS fallback)
=========================================================================================
Starts the embedded local Attune Flask backend on 127.0.0.1:5050 and opens a sleek
native desktop window using `pywebview` (Edge WebView2 on Windows, GTK/WebKit on Linux),
gracefully falling back to the system browser if pywebview is unavailable.
"""

import os
import sys
import time
import socket
import threading
import webbrowser
import urllib.request
import multiprocessing

# Ensure package root is importable when frozen via PyInstaller or run directly
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

DEFAULT_PORT = int(os.environ.get("PORT", 5050))
HOST = os.environ.get("HOST", "0.0.0.0")


def _configure_frozen_env():
    if getattr(sys, "frozen", False):
        try:
            import certifi
            ca = certifi.where()
            if ca and os.path.isfile(ca):
                os.environ.setdefault("SSL_CERT_FILE", ca)
                os.environ.setdefault("REQUESTS_CA_BUNDLE", ca)
        except Exception:
            pass


def _is_port_free(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(("127.0.0.1", port))
            return True
        except OSError:
            return False


def _pick_port(start: int = DEFAULT_PORT) -> int:
    for p in range(start, start + 30):
        if _is_port_free(p):
            return p
    return start


def _wait_for_health(port: int, timeout_sec: float = 25.0) -> bool:
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=0.8) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.15)
    return False


def main():
    multiprocessing.freeze_support()
    _configure_frozen_env()
    from attune.server import run_server

    port = DEFAULT_PORT
    if not _wait_for_health(port, timeout_sec=0.5):
        if not _is_port_free(port):
            port = _pick_port(DEFAULT_PORT + 1)
        os.environ["PORT"] = str(port)
        server_thread = threading.Thread(target=run_server, kwargs={"host": HOST, "port": port}, daemon=True)
        server_thread.start()
        _wait_for_health(port, timeout_sec=25.0)

    url = f"http://127.0.0.1:{port}/"
    try:
        import webview  # type: ignore

        webview.create_window(
            "Attune · 知音",
            url,
            width=1240,
            height=790,
            min_size=(960, 640),
            text_select=True,
        )
        webview.start()
    except Exception:
        webbrowser.open(url)
        print(f"Attune is running at {url} (Press Ctrl+C to quit)")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
