"""Incremental desktop search for native bridges that buffer entire responses."""
from __future__ import annotations

import json
import re
from concurrent.futures import ThreadPoolExecutor
from threading import Condition, Lock
from time import monotonic
from uuid import uuid4

from attune.sync import portable_track


class Search:
    def __init__(self, query, sources):
        self.query = query
        self.sources = tuple(sources)
        self.key = uuid4().hex
        self.changed = Condition()
        self.rows = []
        self.complete = False
        self.expires = monotonic() + 25

    def run(self, search_stream):
        counts = dict.fromkeys(self.sources, 0)
        limit = 16 if len(counts) == 1 else 6
        try:
            for msg in search_stream(self.query, list(self.sources), search_size=limit):
                if not msg.startswith('event: result\n'):
                    continue
                item = json.loads(msg.split('data: ', 1)[1])
                source = item.get('source_id')
                if source not in counts or counts[source] >= limit or not item.get('song_name'):
                    continue
                entry = portable_track(item)
                for flag in ('is_preview', 'catalog_only'):
                    if item.get(flag):
                        entry[flag] = True
                token = item.get('token')
                if isinstance(token, str) and re.fullmatch(r'[a-f0-9]{16}', token):
                    entry['ref'] = token
                counts[source] += 1
                with self.changed:
                    self.rows.append(entry)
                    self.changed.notify_all()
        finally:
            with self.changed:
                self.complete = True
                self.changed.notify_all()

    def poll(self, offset):
        with self.changed:
            if not 0 <= offset <= len(self.rows):
                return None
            # Return the first batch promptly. Group rapid updates so that a
            # long results list doesn't require one bridge call per row.
            self.changed.wait_for(lambda: self.complete or len(self.rows) > offset, timeout=1.25)
            if not self.complete and len(self.rows) > offset:
                self.changed.wait_for(lambda: self.complete, timeout=.070)
            return dict(ok=True, rows=self.rows[offset:], sources=self.sources,
                        done=self.complete, cursor=len(self.rows), session=self.key)


class MobileCatalogue:
    def __init__(self):
        self.pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix='attune-phone')
        self.jobs = {}
        self.lock = Lock()

    def open(self, query, sources, run):
        with self.lock:
            now = monotonic()
            self.jobs = {k: job for k, job in self.jobs.items() if job.expires > now}
            active = [job for job in self.jobs.values() if not job.complete]
            for job in active:
                if job.query == query and job.sources == tuple(sources):
                    return job
            if len(active) >= 4:
                return None
            if len(self.jobs) >= 24:
                oldest = next(k for k, job in self.jobs.items() if job.complete)
                del self.jobs[oldest]
            job = Search(query, sources)
            self.jobs[job.key] = job
            self.pool.submit(job.run, run)
            return job

    def resume(self, key):
        with self.lock:
            job = self.jobs.get(key)
            return job if job and job.expires > monotonic() else None
