"""
Lyra (天琴) v2.0.0 — Pure Local Hi-Fi, Personal Cloud & Plugin-Extensible Backend Server
========================================================================================
Zero built-in commercial music scrapers, zero hardcoded keys, zero monetization.
Provides:
  1. Multi-folder Local Hi-Fi Library scanner (FLAC/WAV/MP3/M4A/ALAC, embedded art, sidecar LRC, dedup)
  2. Personal Cloud Audio Engine (WebDAV + Subsonic/Navidrome)
  3. 100% Legal Open Radio Browser & Open LRCLIB Synced Lyrics
  4. SSRF-Protected Outbound HTTP & Audio Relay for user-imported MusicFree-compatible JS plugins
  5. Persistent Local Playlists, History, Listening Stats & Tri-Engine Cross-Device Sync (incl. plugin subscriptions)

Author: Fuer Yang (https://github.com/FuerYang0624)
License: MIT
"""

import os
import re
import sys
import json
import time
import uuid
import queue
import base64
import socket
import hashlib
import ipaddress
import threading
import subprocess
from datetime import datetime
from urllib.parse import urlparse, quote, urljoin
import requests
from tinytag import TinyTag
from flask import Flask, request, Response, jsonify, send_from_directory, stream_with_context

from lyra import APP_NAME, APP_ZH_NAME, __version__
from lyra.cloud_library import CloudLibraryManager, AUDIO_EXTS, fetch_open_lrclib_lyric
from lyra.sync import SyncManager, detect_lan_ip

# ---------------------------------------------------------------------------
# Configuration & Persistent User Data Directory (~/.lyra)
# ---------------------------------------------------------------------------
HERE = os.path.dirname(os.path.abspath(__file__))
_FROZEN_BASE = getattr(sys, '_MEIPASS', None)
REPO_ROOT = _FROZEN_BASE if _FROZEN_BASE else os.path.abspath(os.path.join(HERE, '..'))
STATIC_DIR = os.path.join(_FROZEN_BASE, 'lyra', 'web') if _FROZEN_BASE else os.path.join(HERE, 'web')
PLUGINS_EXAMPLES_DIR = os.path.join(REPO_ROOT, 'plugins')

DATA_DIR = os.path.expanduser(os.environ.get('LYRA_DATA_DIR', '~/.lyra'))
DOWNLOAD_DIR = os.path.expanduser(os.environ.get('LYRA_DOWNLOAD_DIR', os.path.join(DATA_DIR, 'downloads')))
PLAYLISTS_FILE = os.path.join(DATA_DIR, 'playlists.json')
HISTORY_FILE = os.path.join(DATA_DIR, 'history.json')
TASTE_FILE = os.path.join(DATA_DIR, 'taste.json')
SYNC_FILE = os.path.join(DATA_DIR, 'sync.json')
CLOUD_FILE = os.path.join(DATA_DIR, 'cloud.json')
FOLDERS_FILE = os.path.join(DATA_DIR, 'folders.json')
PLUGINS_DIR = os.path.join(DATA_DIR, 'plugins')
PLUGINS_SCRIPTS_DIR = os.path.join(PLUGINS_DIR, 'scripts')
PLUGINS_REGISTRY_FILE = os.path.join(PLUGINS_DIR, 'registry.json')
COVER_CACHE_DIR = os.path.join(DATA_DIR, 'covers')
WALLPAPER_FILE = os.path.join(DATA_DIR, 'wallpaper.img')
WALLPAPER_META_FILE = os.path.join(DATA_DIR, 'wallpaper.json')

for _d in (DATA_DIR, DOWNLOAD_DIR, COVER_CACHE_DIR, PLUGINS_DIR, PLUGINS_SCRIPTS_DIR):
    os.makedirs(_d, exist_ok=True)

RESULT_EXT_TO_MIME = {
    'mp3': 'audio/mpeg', 'flac': 'audio/flac', 'wav': 'audio/wav',
    'm4a': 'audio/mp4', 'mp4': 'audio/mp4', 'aac': 'audio/aac',
    'ape': 'audio/x-ape', 'ogg': 'audio/ogg', 'opus': 'audio/opus',
    'webm': 'audio/webm', 'alac': 'audio/mp4',
}

ICON_CATALOG = [
    {'id': 'mac_classic',         'name': '星波琉璃', 'desc': '曜石极简 · 虹彩流动声波',   'tier': 'classic',  'preview': '/static/assets/icons/mac_classic.png'},
    {'id': 'porcelain_luxe',      'name': '白瓷虹波', 'desc': '温润瓷白 · 棱镜彩色声波',   'tier': 'classic',  'preview': '/static/assets/icons/porcelain_luxe.png'},
    {'id': 'minimal_porcelain',   'name': '留白墨弦', 'desc': '苹果极简 · 纯白雕塑徽标',   'tier': 'classic',  'preview': '/static/assets/icons/minimal_porcelain.png'},
    {'id': 'liquid_glass',        'name': '液态玻璃', 'desc': '棱镜折射 · 极光晶透',       'tier': 'classic',  'preview': '/static/assets/icons/liquid_glass.png'},
    {'id': 'midnight_indigo',     'name': '黛青星夜', 'desc': '浮世黛青 · 银月徽标',       'tier': 'classic',  'preview': '/static/assets/icons/midnight_indigo.png'},
    {'id': 'horology_gold',       'name': '曜石金波', 'desc': '暗黑磨砂 · 18K 鎏金声波',   'tier': 'prestige', 'preview': '/static/assets/icons/horology_gold.png'},
    {'id': 'luxury_gold',         'name': '鎏金天琴', 'desc': '钢琴烤漆 · 24K 金弦',       'tier': 'prestige', 'preview': '/static/assets/icons/luxury_gold.png'},
    {'id': 'imperial_black_gold', 'name': '尊享黑金', 'desc': '太阳纹表盘 · 皇冠玫瑰金',   'tier': 'prestige', 'preview': '/static/assets/icons/imperial_black_gold.png'},
    {'id': 'platinum_diamond',    'name': '铂金钻耀', 'desc': '瑞士铂银 · 蓝宝石星钻',     'tier': 'prestige', 'preview': '/static/assets/icons/platinum_diamond.png'},
    {'id': 'emerald_velvet',      'name': '翡翠绒金', 'desc': '祖母绿釉 · 滚花香槟金',     'tier': 'prestige', 'preview': '/static/assets/icons/emerald_velvet.png'},
    {'id': 'crimson_royal',       'name': '绯红殿堂', 'desc': '勃艮第绒 · 歌剧院徽章',     'tier': 'prestige', 'preview': '/static/assets/icons/crimson_royal.png'},
]


# ---------------------------------------------------------------------------
# Strict SSRF Outbound URL Validator (for user plugin HTTP & audio relays)
# ---------------------------------------------------------------------------
_BLOCKED_NETS = (
    ipaddress.ip_network('0.0.0.0/8'),
    ipaddress.ip_network('10.0.0.0/8'),
    ipaddress.ip_network('100.64.0.0/10'),
    ipaddress.ip_network('127.0.0.0/8'),
    ipaddress.ip_network('169.254.0.0/16'),
    ipaddress.ip_network('172.16.0.0/12'),
    ipaddress.ip_network('192.168.0.0/16'),
    ipaddress.ip_network('224.0.0.0/4'),
    ipaddress.ip_network('240.0.0.0/4'),
    ipaddress.ip_network('::1/128'),
    ipaddress.ip_network('fc00::/7'),
    ipaddress.ip_network('fe80::/10'),
    ipaddress.ip_network('ff00::/8'),
)
_FAKE_IP_NET = ipaddress.ip_network('198.18.0.0/15')


def _validate_outbound_url(url: str) -> str:
    """Reject non-http(s) URLs and any hostname resolving to loopback/private/link-local/LAN IPs."""
    raw = str(url or '').strip()
    parsed = urlparse(raw)
    if parsed.scheme not in ('http', 'https') or not parsed.hostname:
        raise ValueError('仅允许 http/https 外部地址')
    host = parsed.hostname.strip().lower()
    if host in ('localhost', 'localhost.localdomain') or host.endswith('.local'):
        raise ValueError('安全策略禁止插件访问本机地址')
    is_literal_ip = False
    try:
        ipaddress.ip_address(host)
        is_literal_ip = True
    except ValueError:
        is_literal_ip = False
    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == 'https' else 80), proto=socket.IPPROTO_TCP)
    except Exception as err:
        raise ValueError(f'无法解析域名: {host} ({err})')
    if not infos:
        raise ValueError(f'无法解析域名: {host}')
    for info in infos:
        ip_str = info[4][0]
        ip = ipaddress.ip_address(ip_str)
        # Allow TUN/Clash Fake-IP (198.18.0.0/15) ONLY for real domain hostnames, never literal IP URLs
        if ip.version == 4 and ip in _FAKE_IP_NET:
            if is_literal_ip or '.' not in host:
                raise ValueError(f'安全策略禁止插件直接访问保留 IP ({ip_str})')
            continue
        if any(ip in net for net in _BLOCKED_NETS) or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_unspecified:
            raise ValueError(f'安全策略禁止插件访问内网/本机 IP ({ip_str})')
    return raw


def _ssrf_safe_request(method: str, url: str, headers=None, data=None, timeout=12, stream=False, max_redirects=5):
    """Execute an HTTP request validating every redirect hop against SSRF rules."""
    cur_url = _validate_outbound_url(url)
    req_headers = dict(headers or {})
    if not any(k.lower() == 'user-agent' for k in req_headers):
        req_headers['User-Agent'] = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

    cur_method = method.upper()
    cur_data = data
    for _ in range(max_redirects + 1):
        resp = requests.request(
            cur_method,
            cur_url,
            headers=req_headers,
            data=cur_data,
            timeout=timeout,
            allow_redirects=False,
            stream=stream,
        )
        if resp.status_code in (301, 302, 303, 307, 308):
            loc = resp.headers.get('Location')
            if not loc:
                return resp
            next_url = urljoin(cur_url, loc)
            cur_url = _validate_outbound_url(next_url)
            resp.close()
            if resp.status_code == 303:
                cur_method = 'GET'
                cur_data = None
            continue
        return resp
    raise ValueError('重定向次数过多')


# ---------------------------------------------------------------------------
# Persistent Stores (Playlists, History, Taste/Stats, Local Folders, Plugins)
# ---------------------------------------------------------------------------
class PlaylistStore:
    FAV_ID = 'favorites'

    def __init__(self, path):
        self._path = path
        self._lock = threading.Lock()
        self._data = self._load()

    def _default_data(self):
        return {
            'playlists': [
                {
                    'id': self.FAV_ID,
                    'name': '我喜欢的音乐',
                    'system': True,
                    'created_at': int(time.time()),
                    'tracks': [],
                }
            ]
        }

    def _load(self):
        if os.path.exists(self._path):
            try:
                with open(self._path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                if isinstance(data, dict) and isinstance(data.get('playlists'), list):
                    if not any(p.get('id') == self.FAV_ID for p in data['playlists']):
                        data['playlists'].insert(0, self._default_data()['playlists'][0])
                    return data
            except Exception:
                pass
        data = self._default_data()
        self._save_unlocked(data)
        return data

    def _save_unlocked(self, data=None):
        tmp = self._path + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(data if data is not None else self._data, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self._path)

    def _public_track(self, rec):
        t = dict(rec)
        for k in ('cookies',):
            t.pop(k, None)
        return t

    def list_playlists(self, include_tracks=False):
        with self._lock:
            out = []
            for p in self._data['playlists']:
                item = {
                    'id': p['id'],
                    'name': p['name'],
                    'system': bool(p.get('system', False)),
                    'created_at': p.get('created_at', 0),
                    'count': len(p.get('tracks', [])),
                }
                if include_tracks:
                    item['tracks'] = [self._public_track(r) for r in p.get('tracks', [])]
                out.append(item)
            return out

    def get_playlist(self, pid):
        with self._lock:
            for p in self._data['playlists']:
                if p['id'] == pid:
                    return {
                        'id': p['id'],
                        'name': p['name'],
                        'system': bool(p.get('system', False)),
                        'created_at': p.get('created_at', 0),
                        'count': len(p.get('tracks', [])),
                        'covers': [r.get('cover_url') for r in p.get('tracks', []) if r.get('cover_url')][:4],
                        'tracks': [self._public_track(r) for r in p.get('tracks', [])],
                    }
        return None

    def export_all(self):
        with self._lock:
            return json.loads(json.dumps(self._data, ensure_ascii=False))

    def replace_all(self, playlists_list):
        if not isinstance(playlists_list, list):
            return
        with self._lock:
            pls = list(playlists_list)
            if not any(p.get('id') == self.FAV_ID for p in pls):
                pls.insert(0, self._default_data()['playlists'][0])
            self._data = {'playlists': pls}
            self._save_unlocked()

    def import_backup(self, payload):
        pls = payload.get('playlists') if isinstance(payload, dict) else None
        if not isinstance(pls, list):
            raise ValueError('无效的歌单备份文件格式')
        imported_playlists = 0
        imported_tracks = 0
        with self._lock:
            by_id = {p['id']: p for p in self._data['playlists']}
            by_name = {p['name']: p for p in self._data['playlists']}
            for src_pl in pls:
                if not isinstance(src_pl, dict):
                    continue
                name = (src_pl.get('name') or '').strip()
                tracks = [t for t in (src_pl.get('tracks') or []) if isinstance(t, dict) and t.get('track_id') and t.get('song_name')]
                if not name:
                    continue
                target = by_id.get(self.FAV_ID) if src_pl.get('id') == self.FAV_ID else by_name.get(name)
                if target is None:
                    new_pl = {
                        'id': 'pl_' + uuid.uuid4().hex[:10],
                        'name': name[:60],
                        'system': False,
                        'created_at': int(time.time()),
                        'tracks': [],
                    }
                    self._data['playlists'].append(new_pl)
                    by_name[new_pl['name']] = new_pl
                    target = new_pl
                    imported_playlists += 1
                existing = {r.get('track_id') for r in target['tracks']}
                for r in tracks:
                    if r['track_id'] not in existing:
                        target['tracks'].append(r)
                        existing.add(r['track_id'])
                        imported_tracks += 1
            self._save_unlocked()
        return imported_playlists, imported_tracks

    def get_favorite_ids(self):
        with self._lock:
            for p in self._data['playlists']:
                if p['id'] == self.FAV_ID:
                    return [r.get('track_id') for r in p.get('tracks', []) if r.get('track_id')]
        return []

    def get_favorite_tracks(self):
        with self._lock:
            for p in self._data['playlists']:
                if p['id'] == self.FAV_ID:
                    return [dict(r) for r in p.get('tracks', [])]
        return []

    def create_playlist(self, name, tracks=None):
        name = (name or '').strip()
        if not name:
            raise ValueError('歌单名称不能为空')
        pid = 'pl_' + uuid.uuid4().hex[:10]
        deduped = []
        seen = set()
        for r in (tracks or []):
            if not isinstance(r, dict):
                continue
            tid = r.get('track_id')
            if tid and tid not in seen:
                seen.add(tid)
                deduped.append(r)
        pl = {
            'id': pid,
            'name': name[:60],
            'system': False,
            'created_at': int(time.time()),
            'tracks': deduped,
        }
        with self._lock:
            self._data['playlists'].append(pl)
            self._save_unlocked()
        return self.get_playlist(pid)

    def rename_playlist(self, pid, name):
        name = (name or '').strip()
        if not name:
            raise ValueError('歌单名称不能为空')
        with self._lock:
            for p in self._data['playlists']:
                if p['id'] == pid:
                    if p.get('system'):
                        raise ValueError('系统歌单不能重命名')
                    p['name'] = name[:60]
                    self._save_unlocked()
                    return True
        return False

    def delete_playlist(self, pid):
        with self._lock:
            for i, p in enumerate(self._data['playlists']):
                if p['id'] == pid:
                    if p.get('system'):
                        raise ValueError('系统歌单不能删除')
                    self._data['playlists'].pop(i)
                    self._save_unlocked()
                    return True
        return False

    def add_tracks(self, pid, records):
        added = 0
        with self._lock:
            for p in self._data['playlists']:
                if p['id'] == pid:
                    existing = {r.get('track_id') for r in p['tracks']}
                    for rec in records:
                        if not isinstance(rec, dict):
                            continue
                        tid = rec.get('track_id')
                        if not tid or tid in existing:
                            continue
                        p['tracks'].append(rec)
                        existing.add(tid)
                        added += 1
                    if added:
                        self._save_unlocked()
                    return added, len(p['tracks'])
        return None, 0

    def remove_track(self, pid, track_id):
        with self._lock:
            for p in self._data['playlists']:
                if p['id'] == pid:
                    before = len(p['tracks'])
                    p['tracks'] = [r for r in p['tracks'] if r.get('track_id') != track_id]
                    if len(p['tracks']) != before:
                        self._save_unlocked()
                        return True, len(p['tracks'])
                    return False, len(p['tracks'])
        return None, 0

    def toggle_favorite(self, record=None, track_id=None):
        tid = track_id or (record.get('track_id') if isinstance(record, dict) else None)
        if not tid:
            raise ValueError('缺少曲目信息')
        with self._lock:
            fav = next((p for p in self._data['playlists'] if p['id'] == self.FAV_ID), None)
            if fav is None:
                return False, 0
            idx = next((i for i, r in enumerate(fav['tracks']) if r.get('track_id') == tid), -1)
            if idx >= 0:
                fav['tracks'].pop(idx)
                self._save_unlocked()
                return False, len(fav['tracks'])
            if not isinstance(record, dict):
                raise ValueError('缺少曲目详情，无法收藏')
            fav['tracks'].insert(0, record)
            self._save_unlocked()
            return True, len(fav['tracks'])


class HistoryStore:
    def __init__(self, path, max_items=150):
        self._path = path
        self._max = max_items
        self._lock = threading.Lock()
        self._items = self._load()

    def _load(self):
        if os.path.exists(self._path):
            try:
                with open(self._path, 'r', encoding='utf-8') as f:
                    d = json.load(f)
                if isinstance(d, list):
                    return d
            except Exception:
                pass
        return []

    def _save_unlocked(self):
        tmp = self._path + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(self._items, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self._path)

    def list(self):
        with self._lock:
            return [dict(r) for r in self._items]

    def record(self, rec):
        if not isinstance(rec, dict) or not rec.get('track_id'):
            return
        entry = dict(rec)
        entry['played_at'] = int(time.time())
        tid = entry['track_id']
        with self._lock:
            self._items = [x for x in self._items if x.get('track_id') != tid]
            self._items.insert(0, entry)
            self._items = self._items[:self._max]
            self._save_unlocked()

    def clear(self):
        with self._lock:
            self._items = []
            self._save_unlocked()

    def replace_all(self, items):
        if not isinstance(items, list):
            return
        with self._lock:
            self._items = list(items)[:self._max]
            self._save_unlocked()


class TasteStore:
    """Tracks local play events for the monthly & all-time listening report."""

    def __init__(self, path):
        self._path = path
        self._lock = threading.Lock()
        self._data = self._load()

    def _default(self):
        return {
            'onboarded': True,
            'preferred_artists': [],
            'preferred_styles': [],
            'disliked_keys': [],
            'disliked_artists': {},
            'artist_weights': {},
            'play_events': [],
        }

    def _load(self):
        if os.path.exists(self._path):
            try:
                with open(self._path, 'r', encoding='utf-8') as f:
                    d = json.load(f)
                if isinstance(d, dict):
                    base = self._default()
                    base.update(d)
                    return base
            except Exception:
                pass
        return self._default()

    def _save_unlocked(self):
        tmp = self._path + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(self._data, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self._path)

    def snapshot(self):
        with self._lock:
            return json.loads(json.dumps(self._data, ensure_ascii=False))

    def replace_all(self, data):
        if not isinstance(data, dict):
            return
        with self._lock:
            base = self._default()
            base.update(data)
            self._data = base
            self._save_unlocked()

    def update_profile(self, preferred_artists=None, preferred_styles=None, onboarded=True):
        with self._lock:
            if isinstance(preferred_artists, list):
                self._data['preferred_artists'] = [str(x).strip() for x in preferred_artists if str(x).strip()][:20]
            if isinstance(preferred_styles, list):
                self._data['preferred_styles'] = [str(x).strip() for x in preferred_styles if str(x).strip()][:12]
            self._data['onboarded'] = bool(onboarded)
            self._save_unlocked()
            return json.loads(json.dumps(self._data, ensure_ascii=False))

    def record_signal(self, signal_type: str, track: dict):
        if not isinstance(track, dict):
            return
        now = datetime.now()
        with self._lock:
            if signal_type in ('complete', 'play', 'repeat', 'favorite'):
                ev = {
                    'ts': int(time.time()),
                    'month': now.strftime('%Y-%m'),
                    'hour': now.hour,
                    'song_name': str(track.get('song_name') or ''),
                    'singers': str(track.get('singers') or ''),
                    'album': str(track.get('album') or ''),
                    'duration_sec': int(track.get('duration_sec') or 210),
                    'lossless': bool(track.get('lossless')),
                }
                self._data.setdefault('play_events', []).insert(0, ev)
                self._data['play_events'] = self._data['play_events'][:600]
            self._save_unlocked()


class PluginStore:
    """Stores user-imported `.js` plugins and `.json` subscription URLs in `~/.lyra/plugins/`."""

    def __init__(self, reg_file: str, scripts_dir: str):
        self._reg_file = reg_file
        self._scripts_dir = scripts_dir
        self._lock = threading.Lock()
        self._data = self._load()

    def _load(self):
        if os.path.exists(self._reg_file):
            try:
                with open(self._reg_file, 'r', encoding='utf-8') as f:
                    d = json.load(f)
                if isinstance(d, dict):
                    return {
                        'plugins': d.get('plugins') if isinstance(d.get('plugins'), list) else [],
                        'subscriptions': d.get('subscriptions') if isinstance(d.get('subscriptions'), list) else [],
                    }
            except Exception:
                pass
        return {'plugins': [], 'subscriptions': []}

    def _save_unlocked(self):
        tmp = self._reg_file + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(self._data, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self._reg_file)

    def _safe_id(self, pid: str) -> str:
        clean = re.sub(r'[^a-zA-Z0-9_\-\u4e00-\u9fa5]+', '_', str(pid or '').strip())
        return clean[:64] or ('plg_' + uuid.uuid4().hex[:8])

    def list_all(self, include_code=True):
        with self._lock:
            out = []
            for p in self._data['plugins']:
                item = dict(p)
                if include_code:
                    spath = os.path.join(self._scripts_dir, f"{item['id']}.js")
                    if os.path.isfile(spath):
                        try:
                            with open(spath, 'r', encoding='utf-8') as fp:
                                item['code'] = fp.read()
                        except Exception:
                            item['code'] = ''
                    else:
                        item['code'] = ''
                out.append(item)
            return out, list(self._data['subscriptions'])

    def upsert_plugin(self, payload: dict):
        pid = self._safe_id(payload.get('id') or payload.get('platform'))
        code = str(payload.get('code') or '')
        if not code.strip():
            raise ValueError('插件脚本代码不能为空')
        if len(code.encode('utf-8')) > 2 * 1024 * 1024:
            raise ValueError('单个插件脚本不能超过 2 MB')
        meta = {
            'id': pid,
            'platform': str(payload.get('platform') or pid)[:80],
            'version': str(payload.get('version') or '1.0.0')[:32],
            'author': str(payload.get('author') or '')[:80],
            'description': str(payload.get('description') or '')[:240],
            'srcUrl': str(payload.get('srcUrl') or '')[:500],
            'enabled': payload.get('enabled', True) is not False,
            'updatedAt': int(time.time()),
        }
        spath = os.path.join(self._scripts_dir, f'{pid}.js')
        with self._lock:
            with open(spath, 'w', encoding='utf-8') as fp:
                fp.write(code)
            self._data['plugins'] = [p for p in self._data['plugins'] if p.get('id') != pid]
            self._data['plugins'].append(meta)
            self._save_unlocked()
        return meta

    def delete_plugin(self, pid: str):
        safe = self._safe_id(pid)
        spath = os.path.join(self._scripts_dir, f'{safe}.js')
        with self._lock:
            self._data['plugins'] = [p for p in self._data['plugins'] if p.get('id') != safe]
            if os.path.isfile(spath):
                try:
                    os.remove(spath)
                except Exception:
                    pass
            self._save_unlocked()
        return True

    def get_subscriptions(self):
        with self._lock:
            return list(self._data['subscriptions'])

    def set_subscriptions(self, subs: list):
        clean = []
        seen = set()
        for s in (subs or []):
            if not isinstance(s, dict):
                continue
            u = str(s.get('url') or '').strip()
            if not u.startswith(('http://', 'https://')) or u in seen:
                continue
            seen.add(u)
            clean.append({
                'url': u,
                'name': str(s.get('name') or '插件订阅源')[:100],
                'updatedAt': int(s.get('updatedAt') or time.time()),
                'count': int(s.get('count') or 0),
            })
        with self._lock:
            self._data['subscriptions'] = clean
            self._save_unlocked()
        return clean


class LocalFolderStore:
    """Manages extra user-added local music folders (e.g. ~/Music) alongside ~/.lyra/downloads."""

    def __init__(self, path: str):
        self._path = path
        self._lock = threading.Lock()
        self._folders = self._load()

    def _load(self):
        if os.path.exists(self._path):
            try:
                with open(self._path, 'r', encoding='utf-8') as f:
                    d = json.load(f)
                if isinstance(d, list):
                    return [os.path.realpath(os.path.expanduser(p)) for p in d if isinstance(p, str)]
            except Exception:
                pass
        return []

    def _save_unlocked(self):
        tmp = self._path + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(self._folders, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self._path)

    def list_folders(self):
        with self._lock:
            return [p for p in self._folders if os.path.isdir(p)]

    def add_folder(self, folder_path: str):
        p = os.path.realpath(os.path.expanduser(str(folder_path or '').strip()))
        if not p or not os.path.isdir(p):
            raise ValueError('文件夹路径不存在')
        if p == os.path.realpath(DOWNLOAD_DIR):
            return self.list_folders()
        with self._lock:
            if p not in self._folders:
                self._folders.append(p)
                self._save_unlocked()
            return list(self._folders)

    def remove_folder(self, folder_path: str):
        p = os.path.realpath(os.path.expanduser(str(folder_path or '').strip()))
        with self._lock:
            self._folders = [x for x in self._folders if x != p]
            self._save_unlocked()
            return list(self._folders)


PLAYLISTS = PlaylistStore(PLAYLISTS_FILE)
HISTORY = HistoryStore(HISTORY_FILE)
TASTE = TasteStore(TASTE_FILE)
SYNC = SyncManager(SYNC_FILE)
CLOUD = CloudLibraryManager(CLOUD_FILE)
PLUGINS = PluginStore(PLUGINS_REGISTRY_FILE, PLUGINS_SCRIPTS_DIR)
FOLDERS = LocalFolderStore(FOLDERS_FILE)

# In-memory safe lookup map: file_key -> absolute audio file path
_LOCAL_INDEX_LOCK = threading.Lock()
_LOCAL_INDEX = {}

# Download job queues
_DL_JOBS = {}
_DL_LOCK = threading.Lock()


# ---------------------------------------------------------------------------
# Local Hi-Fi Library Scanner & Embedded Artwork Extractor
# ---------------------------------------------------------------------------
def _clean_tag_str(val: str) -> str:
    s = str(val or '').strip()
    s = re.sub(r'\s*\[(?:https?://)?[a-z0-9.-]+\.[a-z]{2,}\]\s*', '', s, flags=re.I)
    return s.strip()


def _dl_dedup_key(song_name: str, singers: str) -> str:
    s = _clean_tag_str(song_name).lower()
    a = _clean_tag_str(singers).lower()
    a_first = re.split(r'[/,&、，]+', a)[0].strip() if a else ''
    s_norm = re.sub(r'[^\w\u4e00-\u9fff]+', '', s)
    a_norm = re.sub(r'[^\w\u4e00-\u9fff]+', '', a_first)
    if not s_norm:
        return ''
    return f'{s_norm}::{a_norm}'


def _scan_local_library():
    """Scan ~/.lyra/downloads PLUS all user-added local folders cleanly."""
    roots = [(os.path.realpath(DOWNLOAD_DIR), 'downloads', True)]
    for extra in FOLDERS.list_folders():
        label = os.path.basename(extra) or '本地文件夹'
        roots.append((extra, label, False))

    items = []
    index_map = {}
    seen_real = set()

    for root_real, root_label, is_writable in roots:
        if not os.path.isdir(root_real):
            continue
        for dirpath, _, filenames in os.walk(root_real):
            for fn in filenames:
                ext = os.path.splitext(fn)[1].lower()
                if ext not in AUDIO_EXTS:
                    continue
                full = os.path.realpath(os.path.join(dirpath, fn))
                if full in seen_real:
                    continue
                seen_real.add(full)
                try:
                    st = os.stat(full)
                    size_bytes = int(st.st_size)
                    mtime = int(st.st_mtime)
                except Exception:
                    continue
                rel = os.path.relpath(full, root_real).replace(os.sep, '/')
                file_key = hashlib.md5(full.encode('utf-8')).hexdigest()[:16]
                index_map[file_key] = full

                stem = os.path.splitext(fn)[0]
                parts = stem.split(' - ', 1)
                song_name = parts[0].strip() if len(parts) == 2 else stem
                singers = parts[1].strip() if len(parts) == 2 else '本地音乐'
                album = ''
                dur_sec = 0
                dur_str = ''
                has_embedded_art = False
                try:
                    tag = TinyTag.get(full, image=False)
                    if tag.title:
                        song_name = str(tag.title).strip()
                    if tag.artist:
                        singers = str(tag.artist).strip()
                    if tag.album:
                        album = str(tag.album).strip()
                    if tag.duration:
                        dur_sec = int(tag.duration)
                        m, s = divmod(dur_sec, 60)
                        dur_str = f'{m}:{s:02d}'
                    has_embedded_art = True
                except Exception:
                    pass

                song_name = _clean_tag_str(song_name) or stem
                singers = _clean_tag_str(singers) or '本地音乐'
                album = _clean_tag_str(album)
                clean_ext = ext.lstrip('.')
                lrc_exists = os.path.isfile(os.path.splitext(full)[0] + '.lrc')
                folder_tag = (rel.split('/')[0] if '/' in rel else '缓存曲库') if is_writable else root_label

                items.append({
                    'track_id': f'local:{rel}' if is_writable else f'folder:{file_key}',
                    'file_key': file_key,
                    'local_path': rel if is_writable else '',
                    'abs_folder': root_label,
                    'writable': is_writable,
                    'source': 'local',
                    'source_label': f'本地 Hi-Fi · {folder_tag}',
                    'song_name': song_name,
                    'singers': singers,
                    'album': album,
                    'duration': dur_str,
                    'duration_sec': dur_sec,
                    'file_size': f'{size_bytes / 1048576:.2f} MB',
                    'size_bytes': size_bytes,
                    'ext': clean_ext,
                    'lossless': clean_ext in {'flac', 'wav', 'ape', 'alac'},
                    'cover_url': f'/api/local/cover/{file_key}' if has_embedded_art else '',
                    'stream_url': f'/api/local/stream/{file_key}',
                    'dl_key': _dl_dedup_key(song_name, singers),
                    'has_lyric': lrc_exists,
                    'is_local': True,
                    'mtime': mtime,
                })

    with _LOCAL_INDEX_LOCK:
        _LOCAL_INDEX.clear()
        _LOCAL_INDEX.update(index_map)

    items.sort(key=lambda x: -x['mtime'])
    return items


def _find_existing_download(song_name: str, singers: str):
    target_key = _dl_dedup_key(song_name, singers)
    if not target_key:
        return None
    for item in _scan_local_library():
        if item.get('writable') and item.get('dl_key') == target_key and item.get('size_bytes', 0) >= 50000:
            return item
    return None


def _stream_local_file(full: str):
    if not full or not os.path.isfile(full):
        return 'not found', 404
    ext = os.path.splitext(full)[1].lower().lstrip('.')
    mime = RESULT_EXT_TO_MIME.get(ext, 'application/octet-stream')
    total = os.path.getsize(full)
    range_header = request.headers.get('Range')
    if range_header and range_header.startswith('bytes='):
        parts = range_header[6:].split(',')[0].split('-')
        start = int(parts[0]) if parts[0] else 0
        end = int(parts[1]) if len(parts) > 1 and parts[1] else total - 1
        start = max(0, min(start, total - 1))
        end = max(start, min(end, total - 1))
        length = end - start + 1

        def gen():
            with open(full, 'rb') as fp:
                fp.seek(start)
                left = length
                while left > 0:
                    buf = fp.read(min(64 * 1024, left))
                    if not buf:
                        break
                    left -= len(buf)
                    yield buf

        return Response(stream_with_context(gen()), status=206, headers={
            'Content-Type': mime,
            'Accept-Ranges': 'bytes',
            'Content-Range': f'bytes {start}-{end}/{total}',
            'Content-Length': str(length),
            'Cache-Control': 'no-cache',
        })
    return send_from_directory(os.path.dirname(full), os.path.basename(full), mimetype=mime)


# ---------------------------------------------------------------------------
# Flask App & Routes
# ---------------------------------------------------------------------------
app = Flask(__name__, static_folder=None)


@app.after_request
def _add_cors(resp):
    resp.headers.setdefault('Access-Control-Allow-Origin', '*')
    resp.headers.setdefault('Access-Control-Allow-Headers', 'Content-Type, Authorization, Range')
    resp.headers.setdefault('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
    return resp


@app.route('/favicon.ico')
def favicon():
    return send_from_directory(os.path.join(STATIC_DIR, 'assets', 'icons'), 'mac_classic.png')


@app.route('/')
def index():
    return send_from_directory(STATIC_DIR, 'index.html')


@app.route('/manifest.json')
def manifest():
    return send_from_directory(STATIC_DIR, 'manifest.json')


@app.route('/sw.js')
def service_worker():
    return send_from_directory(STATIC_DIR, 'sw.js')


@app.route('/static/<path:fname>')
def static_files(fname):
    return send_from_directory(STATIC_DIR, fname)


@app.route('/api/health')
def api_health():
    plugins, subs = PLUGINS.list_all(include_code=False)
    return jsonify({
        'ok': True,
        'name': APP_NAME,
        'zh_name': APP_ZH_NAME,
        'version': __version__,
        'mode': 'clean-shell-plugin',
        'plugins_count': len(plugins),
        'subscriptions_count': len(subs),
    })


@app.route('/api/icons')
def api_icons():
    return jsonify(ICON_CATALOG)


def _parse_ver_tuple(v):
    nums = re.findall(r'\d+', str(v or ''))
    return tuple(int(x) for x in (nums[:3] + ['0', '0', '0'])[:3])


@app.route('/api/check-update')
def api_check_update():
    cur = __version__
    latest = ''
    notes = ''
    release_url = 'https://github.com/FuerYang0624/Lyra/releases/latest'
    manifest_dl = ''
    plat = sys.platform
    for v_url in (
        f'https://cdn.jsdelivr.net/gh/FuerYang0624/Lyra@main/version.json?t={int(time.time())}',
        f'https://fastly.jsdelivr.net/gh/FuerYang0624/Lyra@main/version.json?t={int(time.time())}',
    ):
        try:
            r = requests.get(v_url, headers={'User-Agent': 'Lyra-App'}, timeout=5)
            if r.status_code == 200:
                vj = r.json()
                latest = str(vj.get('version') or '').lstrip('vV').strip()
                if latest:
                    notes = str(vj.get('notes') or '')[:420]
                    release_url = vj.get('release_url') or f'https://github.com/FuerYang0624/Lyra/releases/tag/v{latest}'
                    plat_key = 'macos_urls' if plat == 'darwin' else ('windows_urls' if plat.startswith('win') else 'linux_urls')
                    cand = vj.get(plat_key) or []
                    if isinstance(cand, list) and cand:
                        manifest_dl = str(cand[0])
                    break
        except Exception:
            pass
    if not latest:
        try:
            r = requests.get(
                'https://api.github.com/repos/FuerYang0624/Lyra/releases/latest',
                headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'Lyra-App'},
                timeout=6,
            )
            if r.status_code == 200:
                d = r.json()
                latest = str(d.get('tag_name') or '').lstrip('vV')
                notes = str(d.get('body') or '')[:420]
                release_url = d.get('html_url') or release_url
        except Exception:
            pass
    if not latest:
        return jsonify({'ok': False, 'current_version': cur, 'has_update': False, 'message': '检查更新超时，请稍后再试'})
    fname = 'Lyra-macOS-arm64.dmg' if plat == 'darwin' else ('Lyra-Windows-x64.zip' if plat.startswith('win') else 'Lyra-Linux-x86_64.tar.gz')
    dl_url = manifest_dl or f'https://github.com/FuerYang0624/Lyra/releases/download/v{latest}/{fname}'
    return jsonify({
        'ok': True,
        'current_version': cur,
        'latest_version': latest,
        'has_update': _parse_ver_tuple(latest) > _parse_ver_tuple(cur),
        'release_url': release_url,
        'download_url': dl_url,
        'notes': notes,
    })


@app.route('/api/bootstrap')
def api_bootstrap():
    """Instant first-paint bootstrap returning local stats, open radios, playlists, icons, cloud & plugins summary."""
    pls = PLAYLISTS.list_playlists(include_tracks=False)
    favs = PLAYLISTS.get_favorite_tracks()
    hist = HISTORY.list()
    local_items = _scan_local_library()
    plugins, subs = PLUGINS.list_all(include_code=False)

    local_key_counts = {}
    for it in local_items:
        if it.get('writable'):
            k = it.get('dl_key') or ''
            if k:
                local_key_counts[k] = local_key_counts.get(k, 0) + 1
    dup_extra = sum(c - 1 for c in local_key_counts.values() if c > 1)

    return jsonify({
        'version': __version__,
        'playlists': pls,
        'favorite_ids': PLAYLISTS.get_favorite_ids(),
        'radios': CLOUD.list_radio_presets(),
        'icons': ICON_CATALOG,
        'has_wallpaper': os.path.exists(WALLPAPER_FILE),
        'local_keys': list(local_key_counts.keys()),
        'local_duplicate_count': dup_extra,
        'local_folders': FOLDERS.list_folders(),
        'cloud_config': CLOUD.get_public_config(),
        'plugins_count': len([p for p in plugins if p.get('enabled', True)]),
        'subscriptions_count': len(subs),
        'recent_local': local_items[:30],
        'taste': TASTE.snapshot(),
        'stats': {
            'favorites_count': len(favs),
            'playlists_count': len(pls),
            'history_count': len(hist),
            'local_count': len(local_items),
            'plugins_count': len(plugins),
        },
    })


# ---------------------------------------------------------------------------
# Wallpaper API
# ---------------------------------------------------------------------------
@app.route('/api/theme/wallpaper', methods=['GET', 'POST', 'DELETE'])
def api_theme_wallpaper():
    if request.method == 'DELETE':
        for p in (WALLPAPER_FILE, WALLPAPER_META_FILE):
            if os.path.exists(p):
                try:
                    os.remove(p)
                except Exception:
                    pass
        return jsonify({'ok': True, 'has_wallpaper': False})
    if request.method == 'POST':
        f = request.files.get('file')
        if not f:
            return jsonify({'error': '未选择图片文件'}), 400
        raw = f.read(14 * 1024 * 1024)
        if not raw or len(raw) > 12 * 1024 * 1024:
            return jsonify({'error': '图片体积不能超过 12 MB'}), 400
        ctype = f.mimetype or 'image/jpeg'
        if not ctype.startswith('image/'):
            return jsonify({'error': '仅支持图片文件'}), 400
        with open(WALLPAPER_FILE, 'wb') as fp:
            fp.write(raw)
        with open(WALLPAPER_META_FILE, 'w', encoding='utf-8') as fp:
            json.dump({'mime': ctype, 'updated_at': int(time.time())}, fp)
        return jsonify({'ok': True, 'has_wallpaper': True, 'url': f'/api/theme/wallpaper?t={int(time.time())}'})
    if not os.path.exists(WALLPAPER_FILE):
        return '', 404
    mime = 'image/jpeg'
    if os.path.exists(WALLPAPER_META_FILE):
        try:
            mime = json.load(open(WALLPAPER_META_FILE, 'r', encoding='utf-8')).get('mime', mime)
        except Exception:
            pass
    with open(WALLPAPER_FILE, 'rb') as fp:
        data = fp.read()
    return Response(data, status=200, headers={'Content-Type': mime, 'Cache-Control': 'no-cache'})


# ---------------------------------------------------------------------------
# User Plugin Management & SSRF-Guarded Outbound Relay
# ---------------------------------------------------------------------------
@app.route('/api/plugins', methods=['GET', 'POST'])
def api_plugins():
    if request.method == 'GET':
        plugins, subs = PLUGINS.list_all(include_code=True)
        return jsonify({'ok': True, 'plugins': plugins, 'subscriptions': subs})
    data = request.get_json(force=True, silent=True) or {}
    try:
        meta = PLUGINS.upsert_plugin(data)
        return jsonify({'ok': True, 'plugin': meta})
    except Exception as err:
        return jsonify({'ok': False, 'error': str(err)}), 400


@app.route('/api/plugins/subscriptions', methods=['GET', 'POST'])
def api_plugin_subscriptions():
    if request.method == 'GET':
        return jsonify({'ok': True, 'subscriptions': PLUGINS.get_subscriptions()})
    data = request.get_json(force=True, silent=True) or {}
    subs = PLUGINS.set_subscriptions(data.get('subscriptions') or [])
    return jsonify({'ok': True, 'subscriptions': subs})


@app.route('/api/plugins/example-open-radio')
def api_plugin_example_open_radio():
    """Return the official 100% legal Open Radio Browser example plugin code."""
    ex_path = os.path.join(PLUGINS_EXAMPLES_DIR, 'open-radio-browser.js')
    if os.path.isfile(ex_path):
        with open(ex_path, 'r', encoding='utf-8') as fp:
            return jsonify({'ok': True, 'name': 'Open Radio', 'code': fp.read()})
    return jsonify({'ok': False, 'error': '示例插件文件未找到'}), 404


@app.route('/api/plugins/official-pack')
def api_plugin_official_pack():
    """Return all official 100% legal open-API plugins bundled in `plugins/`."""
    files = [
        'audius-open-music.js',
        'open-radio-browser.js',
        'open-podcasts-rss.js',
        'internet-archive-audio.js',
    ]
    out = []
    for fn in files:
        fp = os.path.join(PLUGINS_EXAMPLES_DIR, fn)
        if os.path.isfile(fp):
            with open(fp, 'r', encoding='utf-8') as f:
                out.append({'file': fn, 'srcUrl': f'builtin://{fn}', 'code': f.read()})
    return jsonify({
        'ok': True,
        'subscription_url': 'https://cdn.jsdelivr.net/gh/FuerYang0624/Lyra@main/plugins/open-subscription.json',
        'plugins': out,
    })


@app.route('/api/plugins/<pid>', methods=['DELETE'])
def api_plugin_delete(pid):
    PLUGINS.delete_plugin(pid)
    return jsonify({'ok': True})


@app.route('/api/plugin/http', methods=['POST'])
def api_plugin_http():
    """SSRF-protected outbound HTTP relay so desktop JS plugins bypass browser CORS cleanly."""
    payload = request.get_json(force=True, silent=True) or {}
    url = (payload.get('url') or '').strip()
    method = str(payload.get('method') or 'GET').upper()
    if method not in ('GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'PATCH'):
        return jsonify({'ok': False, 'error': '不支持的 HTTP 方法'}), 400
    headers = payload.get('headers') if isinstance(payload.get('headers'), dict) else {}
    body = payload.get('data')
    response_type = str(payload.get('responseType') or 'json').lower()
    timeout = max(2, min(20, int(payload.get('timeout') or 12)))

    try:
        resp = _ssrf_safe_request(
            method,
            url,
            headers=headers,
            data=body.encode('utf-8') if isinstance(body, str) else body,
            timeout=timeout,
            stream=True,
        )
        # Cap relay payload to 5 MB to protect memory
        chunks = []
        total = 0
        for chunk in resp.iter_content(chunk_size=32768):
            if not chunk:
                continue
            total += len(chunk)
            if total > 5 * 1024 * 1024:
                resp.close()
                return jsonify({'ok': False, 'error': '响应体积超过 5 MB 限制'}), 413
            chunks.append(chunk)
        raw = b''.join(chunks)
        resp.close()
        out_headers = {k.lower(): v for k, v in resp.headers.items()}
        if response_type == 'arraybuffer':
            return jsonify({
                'ok': True,
                'status': resp.status_code,
                'headers': out_headers,
                'data': base64.b64encode(raw).decode('ascii'),
                'isBase64': True,
            })
        text = raw.decode(resp.encoding or 'utf-8', errors='replace')
        return jsonify({
            'ok': True,
            'status': resp.status_code,
            'headers': out_headers,
            'data': text,
            'isBase64': False,
        })
    except ValueError as err:
        return jsonify({'ok': False, 'error': str(err)}), 403
    except Exception as err:
        return jsonify({'ok': False, 'error': f'请求失败: {err}'}), 502


@app.route('/api/proxy/audio')
def api_proxy_audio():
    """SSRF-guarded audio streaming relay with custom headers and Range seeking support."""
    url = (request.args.get('u') or '').strip()
    h_b64 = (request.args.get('h') or '').strip()
    custom_headers = {}
    if h_b64:
        try:
            pad = '=' * (-len(h_b64) % 4)
            decoded = base64.urlsafe_b64decode((h_b64 + pad).encode('ascii')).decode('utf-8')
            parsed_h = json.loads(decoded)
            if isinstance(parsed_h, dict):
                custom_headers = {str(k): str(v) for k, v in parsed_h.items()}
        except Exception:
            pass
    if request.headers.get('Range'):
        custom_headers['Range'] = request.headers['Range']
    try:
        r = _ssrf_safe_request('GET', url, headers=custom_headers, timeout=18, stream=True)
    except ValueError as err:
        return str(err), 403
    except Exception as err:
        return f'Upstream audio error: {err}', 502

    ct = r.headers.get('Content-Type') or 'audio/mpeg'
    resp_headers = {
        'Content-Type': ct,
        'Accept-Ranges': r.headers.get('Accept-Ranges', 'bytes'),
        'Cache-Control': 'no-cache',
    }
    for hk in ('Content-Length', 'Content-Range'):
        if r.headers.get(hk):
            resp_headers[hk] = r.headers[hk]

    def gen():
        try:
            for chunk in r.iter_content(chunk_size=65536):
                if chunk:
                    yield chunk
        finally:
            r.close()

    return Response(stream_with_context(gen()), status=r.status_code, headers=resp_headers)


# ---------------------------------------------------------------------------
# Local Hi-Fi Library, Multi-Folder, Embedded Cover & Deduplication
# ---------------------------------------------------------------------------
@app.route('/api/local/folders', methods=['GET', 'POST', 'DELETE'])
def api_local_folders():
    if request.method == 'GET':
        return jsonify({'ok': True, 'download_dir': DOWNLOAD_DIR, 'folders': FOLDERS.list_folders()})
    data = request.get_json(force=True, silent=True) or {}
    if request.method == 'DELETE':
        return jsonify({'ok': True, 'folders': FOLDERS.remove_folder(data.get('path') or '')})
    folder_path = (data.get('path') or '').strip()
    if not folder_path and data.get('pick') and sys.platform == 'darwin':
        try:
            out = subprocess.check_output(
                ['osascript', '-e', 'POSIX path of (choose folder with prompt "选择要导入 Lyra 曲库的本地音乐文件夹")'],
                stderr=subprocess.DEVNULL,
                timeout=60,
            ).decode('utf-8').strip()
            folder_path = out
        except Exception:
            return jsonify({'ok': False, 'cancelled': True})
    if not folder_path:
        return jsonify({'ok': False, 'error': '请提供文件夹路径'}), 400
    try:
        folders = FOLDERS.add_folder(folder_path)
        return jsonify({'ok': True, 'folders': folders})
    except Exception as err:
        return jsonify({'ok': False, 'error': str(err)}), 400


@app.route('/api/downloads/local')
def api_downloads_local():
    tracks = _scan_local_library()
    counts = {}
    for t in tracks:
        if t.get('writable'):
            k = t.get('dl_key') or ''
            if k:
                counts[k] = counts.get(k, 0) + 1
    dup_count = sum(c - 1 for c in counts.values() if c > 1)
    return jsonify({
        'tracks': tracks,
        'count': len(tracks),
        'duplicate_count': dup_count,
        'local_keys': list(counts.keys()),
        'dir': DOWNLOAD_DIR,
        'folders': FOLDERS.list_folders(),
    })


@app.route('/api/local/stream/<file_key>')
def api_local_stream_by_key(file_key):
    with _LOCAL_INDEX_LOCK:
        full = _LOCAL_INDEX.get(file_key)
    if not full:
        _scan_local_library()
        with _LOCAL_INDEX_LOCK:
            full = _LOCAL_INDEX.get(file_key)
    return _stream_local_file(full)


@app.route('/api/downloads/stream/<path:relpath>')
def api_downloads_stream(relpath):
    root_real = os.path.realpath(DOWNLOAD_DIR)
    full = os.path.realpath(os.path.join(root_real, relpath))
    if not full.startswith(root_real + os.sep) or not os.path.isfile(full):
        return 'not found', 404
    return _stream_local_file(full)


@app.route('/api/local/cover/<file_key>')
def api_local_cover(file_key):
    """Extract embedded cover art from local FLAC/MP3/M4A via TinyTag (zero external requests!)."""
    cache_path = os.path.join(COVER_CACHE_DIR, f'loc_{file_key}.img')
    if os.path.isfile(cache_path):
        with open(cache_path, 'rb') as fp:
            data = fp.read()
        if data:
            mime = 'image/png' if data[:8] == b'\x89PNG\r\n\x1a\n' else 'image/jpeg'
            return Response(data, status=200, headers={'Content-Type': mime, 'Cache-Control': 'public, max-age=86400'})

    with _LOCAL_INDEX_LOCK:
        full = _LOCAL_INDEX.get(file_key)
    if not full:
        _scan_local_library()
        with _LOCAL_INDEX_LOCK:
            full = _LOCAL_INDEX.get(file_key)
    if not full or not os.path.isfile(full):
        return '', 404
    try:
        tag = TinyTag.get(full, image=True)
        img_bytes = None
        if hasattr(tag, 'images') and tag.images and getattr(tag.images, 'any', None):
            img_bytes = tag.images.any.data
        elif hasattr(tag, 'get_image'):
            img_bytes = tag.get_image()
        if img_bytes:
            with open(cache_path, 'wb') as fp:
                fp.write(img_bytes)
            mime = 'image/png' if img_bytes[:8] == b'\x89PNG\r\n\x1a\n' else 'image/jpeg'
            return Response(img_bytes, status=200, headers={'Content-Type': mime, 'Cache-Control': 'public, max-age=86400'})
    except Exception:
        pass
    return '', 404


@app.route('/api/downloads/reveal', methods=['POST'])
def api_downloads_reveal():
    data = request.get_json(force=True, silent=True) or {}
    rel = (data.get('local_path') or '').strip()
    fk = (data.get('file_key') or '').strip()
    target = ''
    if fk:
        with _LOCAL_INDEX_LOCK:
            target = _LOCAL_INDEX.get(fk, '')
    if not target:
        root_real = os.path.realpath(DOWNLOAD_DIR)
        target = os.path.realpath(os.path.join(root_real, rel)) if rel else root_real
        if not (target == root_real or target.startswith(root_real + os.sep)):
            return jsonify({'error': '路径越界'}), 403
    if not target or not os.path.exists(target):
        return jsonify({'error': '文件不存在'}), 404
    try:
        if sys.platform == 'darwin':
            subprocess.Popen(['open', '-R', target] if os.path.isfile(target) else ['open', target])
        elif sys.platform.startswith('win'):
            subprocess.Popen(['explorer', '/select,' + target] if os.path.isfile(target) else ['explorer', target])
        else:
            subprocess.Popen(['xdg-open', os.path.dirname(target) if os.path.isfile(target) else target])
        return jsonify({'ok': True})
    except Exception as err:
        return jsonify({'error': str(err)}), 500


@app.route('/api/downloads/file', methods=['DELETE', 'POST'])
def api_downloads_delete():
    data = request.get_json(force=True, silent=True) or {}
    rel = (data.get('local_path') or '').strip()
    if not rel:
        return jsonify({'ok': False, 'error': '仅支持删除 Lyra 缓存目录内的文件'}), 400
    root_real = os.path.realpath(DOWNLOAD_DIR)
    target = os.path.realpath(os.path.join(root_real, rel))
    if not target.startswith(root_real + os.sep) or not os.path.isfile(target):
        return jsonify({'ok': False, 'error': '本地文件不存在'}), 404
    try:
        os.remove(target)
        lrc_side = os.path.splitext(target)[0] + '.lrc'
        if os.path.isfile(lrc_side) and os.path.realpath(lrc_side).startswith(root_real + os.sep):
            os.remove(lrc_side)
        tracks = _scan_local_library()
        return jsonify({'ok': True, 'count': len(tracks)})
    except Exception as err:
        return jsonify({'ok': False, 'error': str(err)}), 500


@app.route('/api/downloads/batch-delete', methods=['POST'])
def api_downloads_batch_delete():
    data = request.get_json(force=True, silent=True) or {}
    rels = data.get('local_paths') or []
    root_real = os.path.realpath(DOWNLOAD_DIR)
    removed = 0
    for rel in rels:
        r = str(rel or '').strip()
        if not r:
            continue
        target = os.path.realpath(os.path.join(root_real, r))
        if target.startswith(root_real + os.sep) and os.path.isfile(target):
            try:
                os.remove(target)
                removed += 1
                lrc_side = os.path.splitext(target)[0] + '.lrc'
                if os.path.isfile(lrc_side) and os.path.realpath(lrc_side).startswith(root_real + os.sep):
                    os.remove(lrc_side)
            except Exception:
                pass
    tracks = _scan_local_library()
    return jsonify({'ok': True, 'removed': removed, 'count': len(tracks)})


@app.route('/api/downloads/deduplicate', methods=['POST'])
def api_downloads_deduplicate():
    items = [x for x in _scan_local_library() if x.get('writable')]
    groups = {}
    for it in items:
        k = it.get('dl_key') or ''
        if k:
            groups.setdefault(k, []).append(it)
    root_real = os.path.realpath(DOWNLOAD_DIR)
    removed_files = []
    freed_bytes = 0
    for grp in groups.values():
        if len(grp) <= 1:
            continue
        grp.sort(key=lambda x: (1 if x.get('lossless') else 0, x.get('size_bytes', 0), x.get('mtime', 0)), reverse=True)
        for dup in grp[1:]:
            rel = dup.get('local_path') or ''
            target = os.path.realpath(os.path.join(root_real, rel))
            if target.startswith(root_real + os.sep) and os.path.isfile(target):
                try:
                    os.remove(target)
                    freed_bytes += dup.get('size_bytes', 0)
                    removed_files.append(f"{dup.get('song_name')} - {dup.get('singers')}")
                except Exception:
                    pass
    after = _scan_local_library()
    return jsonify({
        'ok': True,
        'removed_count': len(removed_files),
        'freed_mb': round(freed_bytes / 1048576, 2),
        'count': len(after),
    })


# ---------------------------------------------------------------------------
# User-Initiated Local Caching / Download (SSRF-safe, Dedup-aware)
# ---------------------------------------------------------------------------
@app.route('/api/cache/download', methods=['POST'])
def api_cache_download():
    data = request.get_json(force=True, silent=True) or {}
    url = (data.get('url') or '').strip()
    song = _clean_tag_str(data.get('song_name') or 'Lyra-Audio') or 'Lyra-Audio'
    artist = _clean_tag_str(data.get('singers') or '')
    ext = re.sub(r'[^a-z0-9]', '', str(data.get('ext') or 'mp3').lower()) or 'mp3'
    headers = data.get('headers') if isinstance(data.get('headers'), dict) else {}
    force = bool(data.get('force'))
    lrc = str(data.get('lyric') or '').strip()

    if not url:
        return jsonify({'error': '缺少可缓存的音频链接'}), 400
    if not force:
        existing = _find_existing_download(song, artist)
        if existing:
            return jsonify({'already_downloaded': True, 'existing': existing})

    try:
        _validate_outbound_url(url)
    except ValueError as err:
        return jsonify({'error': str(err)}), 403

    safe_base = re.sub(r'[\\/:*?"<>|]+', '_', f'{song} - {artist}'.strip(' -'))[:110] or 'Lyra-Track'
    dest_dir = os.path.join(DOWNLOAD_DIR, 'cached')
    os.makedirs(dest_dir, exist_ok=True)
    dest_path = os.path.join(dest_dir, f'{safe_base}.{ext}')
    dl_id = uuid.uuid4().hex[:12]
    q = queue.Queue()
    with _DL_LOCK:
        _DL_JOBS[dl_id] = {'queue': q, 'path': dest_path, 'filename': f'{safe_base}.{ext}'}

    def worker():
        try:
            r = _ssrf_safe_request('GET', url, headers=headers, timeout=25, stream=True)
            if r.status_code < 200 or r.status_code >= 300:
                q.put({'status': 'error', 'error': f'音频源返回 HTTP {r.status_code}'})
                r.close()
                return
            total = int(r.headers.get('Content-Length') or 0)
            got = 0
            tmp_path = dest_path + '.part'
            with open(tmp_path, 'wb') as fp:
                for chunk in r.iter_content(chunk_size=65536):
                    if not chunk:
                        continue
                    fp.write(chunk)
                    got += len(chunk)
                    pct = int(min(99, got * 100 / total)) if total > 0 else 50
                    q.put({'status': 'downloading', 'percent': pct, 'got': got, 'total': total})
            r.close()
            os.replace(tmp_path, dest_path)
            if lrc:
                try:
                    with open(os.path.splitext(dest_path)[0] + '.lrc', 'w', encoding='utf-8') as lf:
                        lf.write(lrc)
                except Exception:
                    pass
            q.put({'status': 'done', 'percent': 100, 'filename': f'{safe_base}.{ext}', 'size_mb': round(got / 1048576, 2)})
        except Exception as err:
            q.put({'status': 'error', 'error': str(err)})

    threading.Thread(target=worker, daemon=True).start()
    return jsonify({'ok': True, 'download_id': dl_id, 'filename': f'{safe_base}.{ext}'})


@app.route('/api/download/<dl_id>/progress')
def api_download_progress(dl_id):
    with _DL_LOCK:
        job = _DL_JOBS.get(dl_id)
    if not job:
        return 'not found', 404
    q = job['queue']

    def gen():
        while True:
            try:
                ev = q.get(timeout=30)
            except queue.Empty:
                yield 'data: {"status":"error","error":"下载超时"}\n\n'
                break
            yield f'data: {json.dumps(ev, ensure_ascii=False)}\n\n'
            if ev.get('status') in ('done', 'error'):
                break
        with _DL_LOCK:
            _DL_JOBS.pop(dl_id, None)

    return Response(stream_with_context(gen()), mimetype='text/event-stream', headers={'Cache-Control': 'no-cache'})


# ---------------------------------------------------------------------------
# Personal Cloud (WebDAV & Subsonic/Navidrome) + Open Radio + Open Lyrics
# ---------------------------------------------------------------------------
@app.route('/api/cloud/config', methods=['GET', 'POST'])
def api_cloud_config():
    if request.method == 'GET':
        return jsonify(CLOUD.get_public_config())
    data = request.get_json(force=True, silent=True) or {}
    return jsonify(CLOUD.update_config(data))


@app.route('/api/cloud/test', methods=['POST'])
def api_cloud_test():
    data = request.get_json(force=True, silent=True) or {}
    kind = data.get('kind')
    if kind == 'webdav':
        return jsonify(CLOUD.test_webdav())
    if kind == 'navidrome':
        return jsonify(CLOUD.test_navidrome())
    return jsonify({'ok': False, 'error': '未知云盘类型'}), 400


@app.route('/api/cloud/tracks')
def api_cloud_tracks():
    force = request.args.get('refresh') == '1'
    wd = CLOUD.list_webdav_tracks(force_refresh=force)
    nv = CLOUD.list_navidrome_tracks()
    return jsonify({'ok': True, 'webdav': wd, 'navidrome': nv, 'tracks': nv + wd})


@app.route('/api/cloud/search')
def api_cloud_search():
    q = (request.args.get('q') or '').strip().lower()
    if not q:
        return jsonify({'tracks': []})
    nv = CLOUD.search_navidrome(q)
    wd = [
        t for t in CLOUD.list_webdav_tracks(force_refresh=False)
        if q in (t.get('song_name', '') + ' ' + t.get('singers', '')).lower()
    ]
    return jsonify({'tracks': nv + wd})


@app.route('/api/cloud/webdav/stream')
def api_cloud_webdav_stream():
    target = (request.args.get('u') or '').strip()
    r, status = CLOUD.stream_webdav_response(target, request.headers.get('Range', ''))
    if r is None:
        return 'forbidden', status
    hdrs = {'Content-Type': r.headers.get('Content-Type', 'audio/mpeg'), 'Accept-Ranges': 'bytes'}
    for hk in ('Content-Length', 'Content-Range'):
        if r.headers.get(hk):
            hdrs[hk] = r.headers[hk]

    def gen():
        try:
            for chunk in r.iter_content(chunk_size=65536):
                if chunk:
                    yield chunk
        finally:
            r.close()

    return Response(stream_with_context(gen()), status=status, headers=hdrs)


@app.route('/api/cloud/navidrome/stream/<song_id>')
def api_cloud_navidrome_stream(song_id):
    r, status = CLOUD.stream_navidrome_response(song_id, request.headers.get('Range', ''))
    if r is None:
        return 'not found', status
    hdrs = {'Content-Type': r.headers.get('Content-Type', 'audio/mpeg'), 'Accept-Ranges': 'bytes'}
    for hk in ('Content-Length', 'Content-Range'):
        if r.headers.get(hk):
            hdrs[hk] = r.headers[hk]

    def gen():
        try:
            for chunk in r.iter_content(chunk_size=65536):
                if chunk:
                    yield chunk
        finally:
            r.close()

    return Response(stream_with_context(gen()), status=status, headers=hdrs)


@app.route('/api/cloud/navidrome/cover/<cover_id>')
def api_cloud_navidrome_cover(cover_id):
    raw, mime = CLOUD.fetch_navidrome_cover(cover_id)
    if not raw:
        return '', 404
    return Response(raw, status=200, headers={'Content-Type': mime or 'image/jpeg', 'Cache-Control': 'public, max-age=86400'})


@app.route('/api/radios')
def api_radios():
    return jsonify(CLOUD.list_radio_presets())


@app.route('/api/radios/<preset_id>')
def api_radio_detail(preset_id):
    preset, tracks = CLOUD.fetch_open_radio_stations(preset_id)
    return jsonify({'radio': preset, 'tracks': tracks})


@app.route('/api/lyric/lookup')
def api_lyric_lookup():
    """Lookup sidecar local .lrc first, then fallback to open-source lrclib.net (zero commercial scraping)."""
    fk = (request.args.get('file_key') or '').strip()
    if fk:
        with _LOCAL_INDEX_LOCK:
            full = _LOCAL_INDEX.get(fk)
        if full:
            lrc_path = os.path.splitext(full)[0] + '.lrc'
            if os.path.isfile(lrc_path):
                try:
                    with open(lrc_path, 'r', encoding='utf-8', errors='replace') as fp:
                        txt = fp.read().strip()
                    if txt:
                        return jsonify({'lyric': txt, 'source': '本地 LRC'})
                except Exception:
                    pass
    song = (request.args.get('song') or '').strip()
    artist = (request.args.get('artist') or '').strip()
    return jsonify(fetch_open_lrclib_lyric(song, artist))


# ---------------------------------------------------------------------------
# Playlists, Favorites, History & Listening Report
# ---------------------------------------------------------------------------
@app.route('/api/playlists', methods=['GET', 'POST'])
def api_playlists():
    if request.method == 'GET':
        return jsonify({'playlists': PLAYLISTS.list_playlists(include_tracks=False)})
    data = request.get_json(force=True, silent=True) or {}
    try:
        pl = PLAYLISTS.create_playlist(data.get('name'), tracks=data.get('tracks'))
        return jsonify(pl), 201
    except Exception as err:
        return jsonify({'error': str(err)}), 400


@app.route('/api/playlists/<pid>', methods=['GET', 'PATCH', 'DELETE'])
def api_playlist_detail(pid):
    if request.method == 'GET':
        pl = PLAYLISTS.get_playlist(pid)
        return (jsonify(pl), 200) if pl else (jsonify({'error': '歌单不存在'}), 404)
    if request.method == 'PATCH':
        data = request.get_json(force=True, silent=True) or {}
        try:
            ok = PLAYLISTS.rename_playlist(pid, data.get('name'))
            return jsonify({'ok': ok}) if ok else (jsonify({'error': '歌单不存在'}), 404)
        except Exception as err:
            return jsonify({'error': str(err)}), 400
    try:
        ok = PLAYLISTS.delete_playlist(pid)
        return jsonify({'ok': ok}) if ok else (jsonify({'error': '歌单不存在'}), 404)
    except Exception as err:
        return jsonify({'error': str(err)}), 400


@app.route('/api/playlists/<pid>/tracks', methods=['POST'])
def api_playlist_add_tracks(pid):
    data = request.get_json(force=True, silent=True) or {}
    tracks = data.get('tracks') or ([data['track']] if isinstance(data.get('track'), dict) else [])
    added, count = PLAYLISTS.add_tracks(pid, tracks)
    if added is None:
        return jsonify({'error': '歌单不存在'}), 404
    return jsonify({'ok': True, 'added': added, 'count': count})


@app.route('/api/playlists/<pid>/tracks/<path:track_id>', methods=['DELETE'])
def api_playlist_remove_track(pid, track_id):
    ok, count = PLAYLISTS.remove_track(pid, track_id)
    if ok is None:
        return jsonify({'error': '歌单不存在'}), 404
    return jsonify({'ok': ok, 'count': count})


@app.route('/api/favorites/toggle', methods=['POST'])
def api_favorites_toggle():
    data = request.get_json(force=True, silent=True) or {}
    try:
        favorited, count = PLAYLISTS.toggle_favorite(record=data.get('track'), track_id=data.get('track_id'))
        return jsonify({'ok': True, 'favorited': favorited, 'count': count})
    except Exception as err:
        return jsonify({'error': str(err)}), 400


@app.route('/api/playlists/export')
def api_playlists_export():
    payload = PLAYLISTS.export_all()
    payload['plugin_subscriptions'] = PLUGINS.get_subscriptions()
    return Response(
        json.dumps(payload, ensure_ascii=False, indent=2),
        mimetype='application/json; charset=utf-8',
        headers={'Content-Disposition': 'attachment; filename="lyra-backup.json"'},
    )


@app.route('/api/playlists/import-json', methods=['POST'])
def api_playlists_import_json():
    data = request.get_json(force=True, silent=True) or {}
    try:
        pls, trks = PLAYLISTS.import_backup(data)
        if isinstance(data.get('plugin_subscriptions'), list):
            existing = PLUGINS.get_subscriptions()
            PLUGINS.set_subscriptions(existing + data['plugin_subscriptions'])
        return jsonify({'ok': True, 'imported_playlists': pls, 'imported_tracks': trks})
    except Exception as err:
        return jsonify({'error': str(err)}), 400


@app.route('/api/history', methods=['GET', 'POST', 'DELETE'])
def api_history():
    if request.method == 'GET':
        return jsonify({'tracks': HISTORY.list()})
    if request.method == 'DELETE':
        HISTORY.clear()
        return jsonify({'ok': True})
    data = request.get_json(force=True, silent=True) or {}
    if isinstance(data.get('track'), dict):
        HISTORY.record(data['track'])
        TASTE.record_signal('play', data['track'])
    return jsonify({'ok': True})


@app.route('/api/taste/profile', methods=['GET', 'POST'])
def api_taste_profile():
    if request.method == 'GET':
        return jsonify({'ok': True, **TASTE.snapshot()})
    data = request.get_json(force=True, silent=True) or {}
    snap = TASTE.update_profile(
        preferred_artists=data.get('preferred_artists'),
        preferred_styles=data.get('preferred_styles'),
        onboarded=data.get('onboarded', True),
    )
    return jsonify({'ok': True, **snap})


@app.route('/api/taste/signal', methods=['POST'])
def api_taste_signal():
    data = request.get_json(force=True, silent=True) or {}
    TASTE.record_signal(str(data.get('signal') or 'play'), data.get('track') or {})
    return jsonify({'ok': True})


@app.route('/api/report')
def api_report():
    snap = TASTE.snapshot()
    events = snap.get('play_events') or []
    hist = HISTORY.list()
    favs = PLAYLISTS.get_favorite_tracks()
    local_dl = _scan_local_library()
    cur_month = datetime.now().strftime('%Y-%m')

    artist_counts = {}
    song_counts = {}
    song_meta = {}
    hour_buckets = {'清晨 (5-11)': 0, '午后 (11-17)': 0, '傍晚 (17-22)': 0, '深夜 (22-5)': 0}
    total_sec = 0
    lossless_plays = 0

    source_items = events if events else [
        {
            'song_name': t.get('song_name', ''),
            'singers': t.get('singers', ''),
            'hour': datetime.fromtimestamp(t.get('played_at', time.time())).hour,
            'duration_sec': int(t.get('duration_sec') or 210),
            'lossless': bool(t.get('lossless')),
            'month': datetime.fromtimestamp(t.get('played_at', time.time())).strftime('%Y-%m'),
        }
        for t in hist
    ]

    month_count = 0
    for ev in source_items:
        if ev.get('month') == cur_month:
            month_count += 1
        a = (ev.get('singers') or '').split('/')[0].split(',')[0].strip()
        if a and a != '未知艺人':
            artist_counts[a] = artist_counts.get(a, 0) + 1
        s_key = f"{ev.get('song_name', '')}::{a}"
        if ev.get('song_name'):
            song_counts[s_key] = song_counts.get(s_key, 0) + 1
            song_meta[s_key] = {'song_name': ev.get('song_name', ''), 'singers': ev.get('singers', '')}
        h = int(ev.get('hour', 12))
        if 5 <= h < 11:
            hour_buckets['清晨 (5-11)'] += 1
        elif 11 <= h < 17:
            hour_buckets['午后 (11-17)'] += 1
        elif 17 <= h < 22:
            hour_buckets['傍晚 (17-22)'] += 1
        else:
            hour_buckets['深夜 (22-5)'] += 1
        total_sec += int(ev.get('duration_sec') or 210)
        if ev.get('lossless'):
            lossless_plays += 1

    top_artists = [{'name': k, 'count': v} for k, v in sorted(artist_counts.items(), key=lambda kv: -kv[1])[:6]]
    top_songs = [{**song_meta[k], 'count': v} for k, v in sorted(song_counts.items(), key=lambda kv: -kv[1])[:6]]
    peak_period = max(hour_buckets.items(), key=lambda kv: kv[1])[0] if any(hour_buckets.values()) else '随时随心'

    return jsonify({
        'month': cur_month,
        'total_plays': len(source_items),
        'month_plays': month_count,
        'total_minutes': round(total_sec / 60),
        'favorites_count': len(favs),
        'local_count': len(local_dl),
        'lossless_ratio': round(lossless_plays / max(1, len(source_items)) * 100),
        'peak_period': peak_period,
        'hour_buckets': [{'label': k, 'count': v} for k, v in hour_buckets.items()],
        'top_artists': top_artists,
        'top_songs': top_songs,
    })


# ---------------------------------------------------------------------------
# Tri-Engine Cross-Device Cloud Sync (Playlists + History + Plugin Subscriptions!)
# ---------------------------------------------------------------------------
@app.route('/api/sync/config', methods=['GET', 'POST'])
def api_sync_config():
    if request.method == 'GET':
        return jsonify(SYNC.get_public_config())
    data = request.get_json(force=True, silent=True) or {}
    return jsonify(SYNC.update_config(data))


@app.route('/api/sync/supabase/auth', methods=['POST'])
def api_sync_supabase_auth():
    data = request.get_json(force=True, silent=True) or {}
    email = (data.get('email') or '').strip()
    password = (data.get('password') or '').strip()
    mode = 'signup' if data.get('mode') == 'signup' else 'signin'
    if not email or not password:
        return jsonify({'error': '请输入邮箱和密码'}), 400
    try:
        return jsonify(SYNC.supabase_auth(email, password, mode=mode))
    except Exception as err:
        return jsonify({'error': str(err)}), 400


@app.route('/api/sync/run', methods=['POST'])
def api_sync_run():
    data = request.get_json(force=True, silent=True) or {}
    direction = data.get('direction') if data.get('direction') in ('merge', 'push', 'pull') else 'merge'
    local_bundle = {
        'playlists': PLAYLISTS.export_all().get('playlists') or [],
        'history': HISTORY.list(),
        'taste': TASTE.snapshot(),
        'plugin_subscriptions': PLUGINS.get_subscriptions(),
    }
    try:
        merged, summary = SYNC.run_sync(local_bundle, direction=direction)
        if direction in ('merge', 'pull'):
            if merged.get('playlists'):
                PLAYLISTS.replace_all(merged['playlists'])
            if merged.get('history') is not None:
                HISTORY.replace_all(merged['history'])
            if merged.get('taste'):
                TASTE.replace_all(merged['taste'])
            if isinstance(merged.get('plugin_subscriptions'), list):
                PLUGINS.set_subscriptions(merged['plugin_subscriptions'])
        summary['plugin_subscriptions'] = PLUGINS.get_subscriptions()
        return jsonify(summary)
    except Exception as err:
        return jsonify({'error': str(err)}), 400


@app.route('/api/sync/lan')
def api_sync_lan():
    port = int(os.environ.get('PORT', 5050))
    host = os.environ.get('HOST', '127.0.0.1')
    ip = detect_lan_ip()
    return jsonify({
        'lan_enabled': host in ('0.0.0.0', '::'),
        'lan_ip': ip,
        'port': port,
        'lan_url': f'http://{ip}:{port}',
        'local_url': f'http://127.0.0.1:{port}',
    })


@app.route('/api/sync/lan-merge', methods=['POST'])
def api_sync_lan_merge():
    """Zero-account LAN bidirectional merge between Phone and Desktop (playlists, history & plugin subscriptions)."""
    data = request.get_json(force=True, silent=True) or {}
    remote_pls = data.get('playlists') or []
    remote_hist = data.get('history') or []
    remote_subs = data.get('plugin_subscriptions') or []

    try:
        if remote_pls:
            PLAYLISTS.import_backup({'playlists': remote_pls})
    except Exception:
        pass

    if isinstance(remote_subs, list) and remote_subs:
        PLUGINS.set_subscriptions(PLUGINS.get_subscriptions() + remote_subs)

    exported_pls = PLAYLISTS.list_playlists(include_tracks=True)
    local_hist = HISTORY.list()
    seen = set()
    merged_hist = []
    for t in list(local_hist) + list(remote_hist):
        if not isinstance(t, dict) or not t.get('song_name'):
            continue
        k = f"{t.get('song_name', '')}::{t.get('singers', '')}"
        if k not in seen:
            seen.add(k)
            merged_hist.append(t)
        if len(merged_hist) >= 120:
            break
    if remote_hist:
        HISTORY.replace_all(merged_hist)

    return jsonify({
        'ok': True,
        'playlists': exported_pls,
        'history': merged_hist,
        'plugin_subscriptions': PLUGINS.get_subscriptions(),
    })


def run_server(host='127.0.0.1', port=5050):
    print(f'Lyra ({APP_ZH_NAME}) v{__version__} listening on http://{host}:{port}', flush=True)
    app.run(host=host, port=port, debug=False, threaded=True, use_reloader=False)


if __name__ == '__main__':
    run_server(
        host=os.environ.get('HOST', '127.0.0.1'),
        port=int(os.environ.get('PORT', 5050)),
    )
