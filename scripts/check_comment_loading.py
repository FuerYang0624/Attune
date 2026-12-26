"""Offline tests for shared in-flight reviews, deadlines and version keys."""
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from unittest.mock import patch
import time
from attune.comments import CommentsService


def check():
    service = CommentsService()
    gate = Event()
    calls = []

    def slow(*args):
        calls.append("slow")
        if not gate.wait(3):
            raise TimeoutError
        return {"total": 3, "latest_comments": [{"content": "late"}]}

    def fast(*args):
        calls.append("fast")
        return {"total": 7, "hot_comments": [{"content": args[0]}]}

    def offline(*args):
        raise TimeoutError

    try:
        with patch.object(service, "_fetch_netease_platform", fast), \
             patch.object(service, "_fetch_kugou_platform", slow), \
             patch.object(service, "_fetch_qq_platform", offline):
            start = time.monotonic()
            first = service.fetch_comments("Track", "Artist", quick=True)
            assert first["pending"] and first["total"] == 7
            assert time.monotonic() - start < 1
            gate.set()
            final = service.fetch_comments("Track", "Artist")
            assert final["total"] == 10 and not final.get("pending")
            assert sorted(calls) == ["fast", "slow"]
            assert service.fetch_comments("Track", "Artist") == final
            assert service.fetch_comments("Track (Live)", "Artist")["hot_comments"][0]["content"] == "Track (Live)"
            service.fetch_comments("Track", "Artist", identifier="2")
            service.fetch_comments("Track", "Artist", refresh=True)
            assert calls.count("fast") == calls.count("slow") == 4
        # Several providers concurrently submit child jobs. No socket or real
        # user history is involved, and one exact ID needs no search.
        with patch.object(service, "_fetch_netease_by_id", lambda nid, limit: {
            "total": 1, "id": nid, "hot_comments": [{"content": nid}], "latest_comments": []}), \
             patch.object(service, "_fetch_qq_platform", offline), \
             patch.object(service, "_fetch_kugou_platform", offline), \
             patch("attune.comments.requests.post", side_effect=AssertionError) as search, \
             ThreadPoolExecutor(max_workers=16) as pool:
            def read(n):
                return service.fetch_comments("Song", "Artist", "NeteaseMusicClient", str(n))["netease_id"]
            assert list(pool.map(read, range(16))) == list(map(str, range(16)))
            search.assert_not_called()
    finally:
        gate.set()
        service._pool.shutdown()
        service._details.shutdown()
    print("PASS quick reviews, shared tasks, partial failures, exact IDs and concurrent detail workers")


if __name__ == "__main__":
    check()
