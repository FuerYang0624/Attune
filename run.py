#!/usr/bin/env python3
"""
Attune (知音) — Unified CLI & Server Entry Point.

Usage:
    python run.py              # Start on 127.0.0.1:5050
    python run.py --lan        # Start on 0.0.0.0:5050 for mobile phone access on same Wi-Fi
    python run.py --port 5080  # Custom port
"""

import os
import sys
import argparse
import multiprocessing


def _watch_mac_host():
    # Foundation starts Process in its own process group. A force-quit can
    # otherwise leave a second server listening long after its owner is gone.
    parent = os.environ.get("ATTUNE_MAC_UPDATE_HOST", "")
    if (sys.platform != "darwin" or not os.environ.get("ATTUNE_DESKTOP_INSTANCE")
            or not parent.isdecimal() or int(parent) <= 1):
        return
    import signal
    import threading
    import time

    def watch():
        while os.getppid() == int(parent):
            time.sleep(1)
        os.kill(os.getpid(), signal.SIGTERM)

    threading.Thread(target=watch, daemon=True, name="attune-owner").start()


def _configure_frozen_env():
    # Ensure TLS certificates work inside PyInstaller-bundled apps on clean machines
    if getattr(sys, "frozen", False):
        try:
            import certifi
            ca = certifi.where()
            if ca and os.path.isfile(ca):
                os.environ.setdefault("SSL_CERT_FILE", ca)
                os.environ.setdefault("REQUESTS_CA_BUNDLE", ca)
        except Exception:
            pass


def main():
    multiprocessing.freeze_support()
    _watch_mac_host()
    _configure_frozen_env()
    parser = argparse.ArgumentParser(description="Attune (知音) — Multi-source Hi-Fi Music Workspace")
    parser.add_argument("--host", default=None, help="Bind host (default: 127.0.0.1, or 0.0.0.0 with --lan)")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 5050)), help="HTTP port (default: 5050)")
    parser.add_argument("--lan", action="store_true", help="Bind 0.0.0.0 so phones/tablets on the same Wi-Fi can connect")
    args = parser.parse_args()

    host = args.host or ("0.0.0.0" if args.lan else os.environ.get("HOST", "127.0.0.1"))
    os.environ["HOST"] = host
    os.environ["PORT"] = str(args.port)

    from attune.server import run_server
    run_server(host=host, port=args.port)


if __name__ == "__main__":
    main()
