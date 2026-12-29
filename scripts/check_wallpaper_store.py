"""Check the installed photo manifest and the no-network and failed CDN paths."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from attune.wallpaper_store import WallpaperStore
from desktop.stage_web import stage, WEB


class Reply:
    def __init__(self, body, code=200):
        self.body, self.status_code = body, code

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def iter_content(self, size):
        for i in range(0, len(self.body), size):
            yield self.body[i:i + size]


def check():
    with tempfile.TemporaryDirectory() as scratch:
        root = Path(scratch)
        web = stage(root / "build")
        pics = WallpaperStore(web, root)
        assert not list((web / "photos").glob("*.jpg"))
        assert not list((web / "assets/wallpapers").glob("*.jpg"))
        originals = [key for key in pics.files if key.startswith("photos/")]
        old = [key for key in pics.files if key.startswith("assets/wallpapers/")]
        assert originals and old
        for key in originals:
            assert (web / "photos/thumbs" / Path(key).name).is_file()
        with patch("attune.wallpaper_store.requests.get", side_effect=AssertionError("external request")):
            for key in ("photos/../other.jpg", "https://bad.example/file.jpg", "photos/unknown.jpg"):
                assert pics.open(key) is None

        item = originals[0]
        data = (WEB / item).read_bytes()
        with patch("attune.wallpaper_store.requests.get", side_effect=[Reply(b"z" * len(data)), Reply(data)]) as get:
            with ThreadPoolExecutor(6) as pool:
                paths = list(pool.map(pics.open, [item] * 6))
            assert len(set(paths)) == 1 and paths[0].read_bytes() == data
            assert get.call_count == 2 and "cdn.jsdelivr.net" in get.call_args[0][0]
            assert all(not c.kwargs["allow_redirects"] and c.kwargs["stream"] for c in get.call_args_list)
        with patch("attune.wallpaper_store.requests.get", side_effect=AssertionError("not cached")):
            assert WallpaperStore(web, root).open(item).read_bytes() == data
        paths[0].write_bytes(b"0" * len(data))
        with patch("attune.wallpaper_store.requests.get", side_effect=[Reply(data+b"!"), Reply(b"", 503)]):
            assert pics.open(item) is None
        with patch("attune.wallpaper_store.requests.get", return_value=Reply(data)):
            assert pics.open(item).read_bytes() == data
        with patch("attune.wallpaper_store.requests.get", return_value=Reply((WEB / old[0]).read_bytes())):
            assert pics.open(old[0]).is_file()
        assert len(list(pics.cache.iterdir())) == 2
        print("PASS no bundled originals, thumbnails, legacy photos, integrity, concurrent fallback and offline cache")


if __name__ == "__main__":
    check()
