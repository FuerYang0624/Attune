"""Stage the same small WebView resources for all three desktop packages."""
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "attune/web"
# Published and immutable, including the previous gallery used by older preferences.
# Keep originals in the repository for attribution, source checkouts and this manifest.
REVISION = "50fc31205a847333023c7e55e2cd505e706890b2"


def stage(parent):
    parent.mkdir(parents=True, exist_ok=True)
    dest = Path(tempfile.mkdtemp(prefix="desktop-web-", dir=parent))
    originals = {}
    for folder in ("photos", "assets/wallpapers"):
        for image in sorted((WEB / folder).glob("*.jpg")):
            body = image.read_bytes()
            if not body.startswith(b"\xff\xd8") or len(body) > 12 * 1024 * 1024:
                raise ValueError(image.name)
            originals[image.relative_to(WEB).as_posix()] = {
                "size": len(body), "sha256": hashlib.sha256(body).hexdigest()
            }
    if not originals:
        raise ValueError("Missing wallpaper originals")
    for src in WEB.rglob("*"):
        rel = src.relative_to(WEB)
        if src.is_file() and not src.name.startswith(".") and rel.as_posix() not in originals:
            target = dest / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, target)
    (dest / "photos/originals.json").write_text(
        json.dumps({"revision": REVISION, "files": originals}, separators=(",", ":")), encoding="utf-8")
    return dest


if __name__ == "__main__":
    print(stage(ROOT / "build"))
