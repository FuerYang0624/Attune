"""Sync shared UI modules, the gallery and offline photos before packaging the standalone mobile app."""
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
web = root / 'attune' / 'web'
mobile = root / 'mobile' / 'www'
for name in ('quality-compare.js', 'quality-compare.css', 'source-icons.js', 'surfaces.css', 'surfaces.js', 'gallery.css', 'photo_keywords.js', 'gallery.js', 'years.js', 'timeline.js', 'timeline.css', 'search-flow.js', 'updates.js', 'update.css', 'review-like.js', 'review-like.css', 'support.css', 'launch.js', 'like-store.js', 'liked-comments.js', 'liked-comments.css'):
    shutil.copyfile(web / name, mobile / name)
shutil.copytree(web / 'photos', mobile / 'photos', dirs_exist_ok=True)
