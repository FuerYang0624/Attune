"""Sync the shared effects, desktop gallery and offline photos before packaging the standalone mobile app."""
from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
web = root / 'attune' / 'web'
mobile = root / 'mobile' / 'www'
for name in ('source-icons.js', 'surfaces.css', 'surfaces.js', 'gallery.css', 'photo_keywords.js', 'gallery.js', 'space.js', 'voyage.js', 'years.js', 'timeline.js', 'timeline.css', 'search-flow.js', 'weather.js', 'fx.js', 'updates.js', 'update.css', 'review-like.js', 'review-like.css', 'support.css', 'moments.js', 'moments.css', 'launch.js', 'like-store.js', 'liked-comments.js', 'liked-comments.css'):
    shutil.copyfile(web / name, mobile / name)
shutil.copytree(web / 'photos', mobile / 'photos', dirs_exist_ok=True)
shutil.copytree(web / 'assets/moments', mobile / 'assets/moments', dirs_exist_ok=True)
