"""Short-lived audio handles for files in the desktop's indexed downloads."""
from __future__ import annotations

from collections import defaultdict
from pathlib import Path
from secrets import token_hex
from threading import Lock
from time import monotonic

from attune.audio_quality import preference
from attune.sync import library_id


def _verified_file(root, row):
    # The relative name comes exclusively from the last successful scan.
    # Recheck both containment and identity when serving a later Range.
    try:
        folder = Path(root).resolve(strict=True)
        path = (folder / row['local_path']).resolve(strict=True)
        if not path.is_relative_to(folder) or not path.is_file():
            return None
        stat = path.stat()
        if stat.st_size == row['size_bytes'] and int(stat.st_mtime) == row['mtime']:
            return path
    except (OSError, RuntimeError, ValueError):
        pass
    return None


class LocalRelay:
    """A scan does not open a share. Only an explicit handoff may issue a handle."""

    def __init__(self):
        self.lock = Lock()
        self.root = None
        self.catalogue = {}
        self.handles = {}

    def index(self, root, files):
        by_id = defaultdict(list)
        for row in files:
            if not row['duration_sec'] or row['quality_basis'] != 'local' or row['ext'] == 'ape':
                continue
            local = {k: row[k] for k in (
                'local_path', 'size_bytes', 'mtime', 'song_name', 'singers', 'album', 'duration_sec',
                'duration', 'ext', 'sample_rate', 'bit_depth', 'channels', 'stream_duration',
                'bitrate_kbps', 'verified_lossless', 'quality_tier')}
            by_id[library_id(row['track_id'])].append(local)
            if row['dl_key'] and not row['dl_key'].endswith('::'):
                by_id[row['dl_key']].append(local)
        with self.lock:
            if root != self.root:
                self.handles.clear()
            self.root, self.catalogue = root, by_id

    def issue(self, root, tid, key, seconds, quality):
        with self.lock:
            if not self.root or root != self.root:
                return None
            candidates = self.catalogue.get(key, ())
        if quality not in ('standard', 'high', 'lossless', 'hires'):
            quality = 'high'
        for row in sorted(candidates, key=lambda r: preference(r, quality), reverse=True):
            if seconds and abs(row['duration_sec'] - seconds) > 6:
                continue
            if not _verified_file(root, row):
                continue
            now = monotonic()
            token = token_hex(8)
            with self.lock:
                if self.root != root:
                    return None
                self.handles = {k: v for k, v in self.handles.items() if v[0] > now}
                if len(self.handles) >= 128:
                    self.handles.pop(next(iter(self.handles)))
                self.handles[token] = (now + 3600, row)

            meta = {k: v for k, v in row.items() if k not in ('local_path', 'size_bytes', 'mtime')}
            return dict(meta, token=token, track_id=tid, source_id='LocalLibrary',
                        source='电脑曲库', source_label='电脑曲库',
                        stream_duration=row['stream_duration'] or row['duration_sec'])
        return None

    def resolve(self, root, token):
        with self.lock:
            expires, row = self.handles.get(token, (0, None))
            if root != self.root or not row or expires <= monotonic():
                return None
        path = _verified_file(root, row)
        return (path, row['ext']) if path else None
