"""On-demand originals for packaged players. Thumbnails always work offline."""
from concurrent.futures import ThreadPoolExecutor, TimeoutError, as_completed
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import threading

import requests


class WallpaperStore:
    def __init__(self, web, data):
        manifest = Path(web) / "photos/originals.json"
        index = json.loads(manifest.read_text(encoding="utf-8")) if manifest.is_file() else {}
        self.files = index.get("files", {})
        self.revision = index.get("revision", "")
        self.cache = Path(data) / "wallpapers"
        self._locks = {key: threading.Lock() for key in self.files}
        self._downloads = ThreadPoolExecutor(max_workers=4, thread_name_prefix="attune-picture")

    def _download(self, url, size, digest, stop):
        if stop.is_set():
            return None
        try:
            with requests.get(url, stream=True, timeout=(3, 6), allow_redirects=False) as response:
                if response.status_code != 200:
                    return None
                data = bytearray()
                for chunk in response.iter_content(65536):
                    if stop.is_set() or len(data) + len(chunk) > size:
                        return None
                    data.extend(chunk)
                if len(data) == size and hashlib.sha256(data).hexdigest() == digest:
                    return data
        except (OSError, requests.RequestException):
            pass
        return None

    def _fetch(self, name, size, digest):
        # Only a local, build-time allowlist determines the address and the
        # exact bytes. Do not send user secrets or follow arbitrary redirects.
        repo = "FuerYang0624/Attune"
        raw = f"https://raw.githubusercontent.com/{repo}/{self.revision}/attune/web/{name}"
        cdn = f"https://cdn.jsdelivr.net/gh/{repo}@{self.revision}/attune/web/{name}"
        stop = threading.Event()
        jobs = [self._downloads.submit(self._download, raw, size, digest, stop)]
        try:
            try:
                data = jobs[0].result(timeout=0.65)
                if data:
                    return data
            except TimeoutError:
                pass
            jobs.append(self._downloads.submit(self._download, cdn, size, digest, stop))
            for job in as_completed(jobs, timeout=10):
                if job.result():
                    return job.result()
        except TimeoutError:
            pass
        finally:
            stop.set()
            for job in jobs:
                job.cancel()
        return None

    def open(self, name):
        item = self.files.get(name)
        if not item or not re.fullmatch(r"(?:photos|assets/wallpapers)/[a-z0-9_-]+\.jpg", name):
            return None
        size, digest = item["size"], item["sha256"]
        if not (0 < size <= 12 * 1024 * 1024 and re.fullmatch("[0-9a-f]{64}", digest)
                and re.fullmatch("[0-9a-f]{40}", self.revision)):
            return None
        with self._locks[name]:
            path = self.cache / (digest + ".jpg")
            if path.is_file() and path.stat().st_size == size and hashlib.sha256(path.read_bytes()).hexdigest() == digest:
                return path
            data = self._fetch(name, size, digest)
            if not data:
                return None
            self.cache.mkdir(parents=True, exist_ok=True)
            output = tempfile.NamedTemporaryFile(dir=self.cache, delete=False)
            tmp = Path(output.name)
            try:
                with output:
                    output.write(data)
                os.replace(tmp, path)
            finally:
                tmp.unlink(missing_ok=True)
            return path
