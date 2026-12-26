"""Sync the shared effects, desktop gallery and offline photos before packaging the standalone mobile app."""
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
web = root / 'attune' / 'web'
mobile = root / 'mobile' / 'www'
for name in ('gallery.css', 'photo_keywords.js', 'gallery.js', 'space.js', 'voyage.js', 'years.js', 'timeline.js', 'timeline.css', 'search-flow.js', 'weather.js', 'fx.js', 'updates.js', 'update.css', 'review-like.js', 'review-like.css', 'support.css'):
    shutil.copyfile(web / name, mobile / name)
shutil.copytree(web / 'photos', mobile / 'photos', dirs_exist_ok=True)
