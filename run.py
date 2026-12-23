#!/usr/bin/env python3
"""
Lyra (天琴) — Unified CLI & Local Server Entry Point.

Usage:
    python run.py              # Start on 127.0.0.1:5050
    python run.py --lan        # Start on 0.0.0.0:5050 for mobile phone sync on same Wi-Fi
    python run.py --port 5080  # Custom port
"""

import os
import argparse


def main():
    parser = argparse.ArgumentParser(description="Lyra (天琴) — Pure Hi-Fi Local, Personal Cloud & Plugin Music Player")
    parser.add_argument("--host", default=None, help="Bind host (default: 127.0.0.1, or 0.0.0.0 with --lan)")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 5050)), help="HTTP port (default: 5050)")
    parser.add_argument("--lan", action="store_true", help="Bind 0.0.0.0 so phones/tablets on the same Wi-Fi can connect")
    args = parser.parse_args()

    host = args.host or ("0.0.0.0" if args.lan else os.environ.get("HOST", "127.0.0.1"))
    os.environ["HOST"] = host
    os.environ["PORT"] = str(args.port)

    from lyra.server import run_server
    run_server(host=host, port=args.port)


if __name__ == "__main__":
    main()
