"""
Lyra Personal Cloud & Open Audio Library (私有云曲库与开放电台引擎)
==================================================================
100% legal, zero-copyright-risk audio backends built into Lyra v2.0.0:
  1. WebDAV Personal Library (Alist / Jianguoyun / Synology NAS / Nextcloud / ownCloud)
  2. Subsonic / Navidrome Personal Library (OpenSubsonic REST API v1.16.1)
  3. Open Radio Browser (https://www.radio-browser.info/ — public open-data radio directory)
  4. LRCLIB Open Synced Lyrics (https://lrclib.net/ — open-source synced LRC database)

License: MIT
"""

import os
import re
import json
import time
import hashlib
import secrets
import threading
import xml.etree.ElementTree as ET
from urllib.parse import urlparse, unquote, quote, urljoin
import requests

AUDIO_EXTS = {'.mp3', '.flac', '.wav', '.m4a', '.aac', '.ogg', '.opus', '.ape', '.alac'}

OPEN_RADIO_PRESETS = [
    {
        'id': 'lofi',
        'name': 'Lo-Fi 专注学习',
        'subtitle': '全球高人气 Lo-Fi Beats 开放电台',
        'tag': 'lofi',
        'cover': '/static/assets/radios/focus_study.jpg',
        'accent': '#0A84FF',
    },
    {
        'id': 'classical',
        'name': '古典钢琴与交响',
        'subtitle': '高音质古典乐与器乐直播流',
        'tag': 'classical',
        'cover': '/static/assets/radios/chinese_classic.jpg',
        'accent': '#5E5CE6',
    },
    {
        'id': 'jazz',
        'name': '深夜爵士咖啡',
        'subtitle': 'Smooth Jazz & Late Night Radio',
        'tag': 'jazz',
        'cover': '/static/assets/radios/night_chill.jpg',
        'accent': '#BF5AF2',
    },
    {
        'id': 'ambient',
        'name': '白噪音与纯净氛围',
        'subtitle': '深度冥想、阅读与安眠音景',
        'tag': 'ambient',
        'cover': '/static/assets/radios/cantonese.jpg',
        'accent': '#30D158',
    },
    {
        'id': 'electronic',
        'name': '律动电子节拍',
        'subtitle': '运动与提神公开电子音乐台',
        'tag': 'electronic',
        'cover': '/static/assets/radios/workout.jpg',
        'accent': '#FF9F0A',
    },
    {
        'id': 'pop',
        'name': '全球流行广播',
        'subtitle': '世界各地开放流行电台精选',
        'tag': 'pop',
        'cover': '/static/assets/radios/global_pop.jpg',
        'accent': '#FF375F',
    },
]

RADIO_API_MIRRORS = [
    'https://de1.api.radio-browser.info/json',
    'https://nl1.api.radio-browser.info/json',
    'https://at1.api.radio-browser.info/json',
]


def _fmt_dur(sec):
    s = max(0, int(sec or 0))
    if not s:
        return ''
    m, r = divmod(s, 60)
    return f'{m}:{r:02d}'


class CloudLibraryManager:
    """Manages user-configured WebDAV & Subsonic/Navidrome personal audio libraries."""

    def __init__(self, config_path: str):
        self._path = config_path
        self._lock = threading.Lock()
        self._cfg = self._load()
        self._webdav_cache = {'ts': 0, 'tracks': []}
        self._radio_cache = {}  # tag -> {'ts': ..., 'tracks': [...]}

    def _default(self):
        return {
            'webdav_enabled': False,
            'webdav_url': '',
            'webdav_user': '',
            'webdav_pass': '',
            'navidrome_enabled': False,
            'navidrome_url': '',
            'navidrome_user': '',
            'navidrome_pass': '',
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

    def _save(self):
        try:
            tmp = self._path + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(self._cfg, f, ensure_ascii=False, indent=2)
            os.replace(tmp, self._path)
        except Exception:
            pass

    def get_public_config(self):
        with self._lock:
            c = dict(self._cfg)
        return {
            'webdav_enabled': bool(c['webdav_enabled'] and c['webdav_url']),
            'webdav_url': c['webdav_url'],
            'webdav_user': c['webdav_user'],
            'webdav_has_pass': bool(c['webdav_pass']),
            'navidrome_enabled': bool(c['navidrome_enabled'] and c['navidrome_url']),
            'navidrome_url': c['navidrome_url'],
            'navidrome_user': c['navidrome_user'],
            'navidrome_has_pass': bool(c['navidrome_pass']),
        }

    def update_config(self, payload: dict):
        with self._lock:
            for bool_k in ('webdav_enabled', 'navidrome_enabled'):
                if bool_k in payload:
                    self._cfg[bool_k] = bool(payload[bool_k])
            for k in ('webdav_url', 'webdav_user', 'webdav_pass', 'navidrome_url', 'navidrome_user', 'navidrome_pass'):
                if k in payload and payload[k] is not None:
                    v = str(payload[k]).strip()
                    if k in ('webdav_pass', 'navidrome_pass') and v == '':
                        continue
                    self._cfg[k] = v
            self._webdav_cache = {'ts': 0, 'tracks': []}
            self._save()
        return self.get_public_config()

    # ------------------------------------------------------------------
    # WebDAV Personal Cloud (Alist / NAS / Nextcloud / Jianguoyun)
    # ------------------------------------------------------------------
    def _webdav_auth(self):
        with self._lock:
            url = (self._cfg.get('webdav_url') or '').strip().rstrip('/')
            user = self._cfg.get('webdav_user') or ''
            pwd = self._cfg.get('webdav_pass') or ''
        auth = (user, pwd) if user or pwd else None
        return url, auth

    def test_webdav(self):
        base_url, auth = self._webdav_auth()
        if not base_url:
            return {'ok': False, 'error': '请先填写 WebDAV 音乐目录地址'}
        try:
            r = requests.request(
                'PROPFIND',
                base_url + '/',
                auth=auth,
                headers={'Depth': '0', 'User-Agent': 'Lyra-Player/2.0'},
                timeout=10,
            )
            if r.status_code in (200, 207):
                return {'ok': True, 'message': 'WebDAV 连接成功'}
            return {'ok': False, 'error': f'WebDAV 响应 HTTP {r.status_code}，请检查地址与账号密码'}
        except Exception as err:
            return {'ok': False, 'error': f'连接失败: {err}'}

    def _parse_propfind_xml(self, xml_bytes: bytes, base_url: str):
        entries = []
        try:
            root = ET.fromstring(xml_bytes)
        except Exception:
            return entries
        base_parsed = urlparse(base_url)
        base_path = unquote(base_parsed.path).rstrip('/')
        for resp in root.iter():
            if not resp.tag.lower().endswith('response'):
                continue
            href = ''
            is_col = False
            size_bytes = 0
            for el in resp.iter():
                tag = el.tag.lower().rsplit('}', 1)[-1]
                if tag == 'href' and el.text and not href:
                    href = el.text.strip()
                elif tag == 'collection':
                    is_col = True
                elif tag == 'getcontentlength' and el.text:
                    try:
                        size_bytes = int(el.text.strip())
                    except Exception:
                        pass
            if not href:
                continue
            full_url = urljoin(base_url + '/', href)
            parsed_path = unquote(urlparse(full_url).path).rstrip('/')
            if parsed_path == base_path:
                continue
            name = os.path.basename(parsed_path)
            if not name:
                continue
            entries.append({'name': name, 'url': full_url, 'is_dir': is_col, 'size': size_bytes})
        return entries

    def list_webdav_tracks(self, force_refresh: bool = False, max_depth: int = 2):
        with self._lock:
            enabled = bool(self._cfg.get('webdav_enabled') and self._cfg.get('webdav_url'))
        if not enabled:
            return []
        if not force_refresh and (time.time() - self._webdav_cache['ts'] < 180) and self._webdav_cache['tracks']:
            return list(self._webdav_cache['tracks'])

        base_url, auth = self._webdav_auth()
        tracks = []
        visited = set()

        def walk(dir_url: str, depth: int):
            if depth > max_depth or dir_url in visited or len(tracks) >= 500:
                return
            visited.add(dir_url)
            try:
                r = requests.request(
                    'PROPFIND',
                    dir_url.rstrip('/') + '/',
                    auth=auth,
                    headers={'Depth': '1', 'User-Agent': 'Lyra-Player/2.0'},
                    timeout=12,
                )
                if r.status_code not in (200, 207):
                    return
                for item in self._parse_propfind_xml(r.content, dir_url):
                    if item['is_dir']:
                        if depth < max_depth:
                            walk(item['url'], depth + 1)
                        continue
                    ext = os.path.splitext(item['name'])[1].lower()
                    if ext not in AUDIO_EXTS:
                        continue
                    stem = os.path.splitext(item['name'])[0]
                    parts = stem.split(' - ', 1)
                    song = parts[0].strip() if len(parts) == 2 else stem
                    artist = parts[1].strip() if len(parts) == 2 else 'WebDAV 云盘'
                    tid = 'webdav:' + hashlib.md5(item['url'].encode('utf-8')).hexdigest()[:14]
                    clean_ext = ext.lstrip('.')
                    tracks.append({
                        'track_id': tid,
                        'song_name': song,
                        'singers': artist,
                        'album': 'WebDAV 私有云',
                        'duration': '',
                        'duration_sec': 0,
                        'cover_url': '',
                        'source': 'cloud:webdav',
                        'source_label': 'WebDAV 云盘',
                        'ext': clean_ext,
                        'lossless': clean_ext in {'flac', 'wav', 'ape', 'alac'},
                        'file_size': f"{item['size'] / 1048576:.2f} MB" if item['size'] else '',
                        'cloud_url': item['url'],
                        'stream_url': f"/api/cloud/webdav/stream?u={quote(item['url'], safe='')}",
                    })
            except Exception:
                return

        walk(base_url, 0)
        self._webdav_cache = {'ts': time.time(), 'tracks': tracks}
        return list(tracks)

    def stream_webdav_response(self, target_url: str, range_header: str = ''):
        base_url, auth = self._webdav_auth()
        if not base_url or not target_url.startswith(base_url):
            return None, 403
        headers = {'User-Agent': 'Lyra-Player/2.0'}
        if range_header:
            headers['Range'] = range_header
        r = requests.get(target_url, auth=auth, headers=headers, stream=True, timeout=20)
        return r, r.status_code

    # ------------------------------------------------------------------
    # Subsonic / Navidrome Personal Cloud Library
    # ------------------------------------------------------------------
    def _navidrome_params(self):
        with self._lock:
            url = (self._cfg.get('navidrome_url') or '').strip().rstrip('/')
            user = self._cfg.get('navidrome_user') or ''
            pwd = self._cfg.get('navidrome_pass') or ''
        salt = secrets.token_hex(6)
        token = hashlib.md5((pwd + salt).encode('utf-8')).hexdigest()
        return url, {
            'u': user,
            't': token,
            's': salt,
            'v': '1.16.1',
            'c': 'LyraPlayer',
            'f': 'json',
        }

    def test_navidrome(self):
        base_url, params = self._navidrome_params()
        if not base_url or not params['u']:
            return {'ok': False, 'error': '请先填写 Navidrome / Subsonic 服务器地址与账号'}
        try:
            r = requests.get(f'{base_url}/rest/ping.view', params=params, timeout=10)
            data = r.json() if r.content else {}
            sub = data.get('subsonic-response') or {}
            if sub.get('status') == 'ok':
                ver = sub.get('serverVersion') or sub.get('version') or ''
                return {'ok': True, 'message': f'Navidrome / Subsonic 连接成功 ({ver})'.strip()}
            err = (sub.get('error') or {}).get('message') or f'HTTP {r.status_code}'
            return {'ok': False, 'error': f'认证失败: {err}'}
        except Exception as err:
            return {'ok': False, 'error': f'连接失败: {err}'}

    def _map_subsonic_song(self, s: dict):
        sid = str(s.get('id') or '')
        if not sid:
            return None
        dur = int(s.get('duration') or 0)
        suffix = str(s.get('suffix') or 'mp3').lower()
        cover_id = s.get('coverArt') or ''
        return {
            'track_id': f'subsonic:{sid}',
            'song_name': str(s.get('title') or '未知曲目'),
            'singers': str(s.get('artist') or '未知歌手'),
            'album': str(s.get('album') or ''),
            'duration_sec': dur,
            'duration': _fmt_dur(dur),
            'cover_url': f'/api/cloud/navidrome/cover/{quote(str(cover_id))}' if cover_id else '',
            'source': 'cloud:navidrome',
            'source_label': 'Navidrome',
            'ext': suffix,
            'lossless': suffix in {'flac', 'wav', 'alac', 'ape'},
            'stream_url': f'/api/cloud/navidrome/stream/{quote(sid)}',
        }

    def list_navidrome_tracks(self, size: int = 80):
        with self._lock:
            enabled = bool(self._cfg.get('navidrome_enabled') and self._cfg.get('navidrome_url'))
        if not enabled:
            return []
        base_url, params = self._navidrome_params()
        params['size'] = min(200, max(10, int(size)))
        try:
            r = requests.get(f'{base_url}/rest/getRandomSongs.view', params=params, timeout=12)
            songs = ((r.json().get('subsonic-response') or {}).get('randomSongs') or {}).get('song') or []
            return [t for t in (self._map_subsonic_song(s) for s in songs) if t]
        except Exception:
            return []

    def search_navidrome(self, query: str, count: int = 30):
        with self._lock:
            enabled = bool(self._cfg.get('navidrome_enabled') and self._cfg.get('navidrome_url'))
        if not enabled or not query:
            return []
        base_url, params = self._navidrome_params()
        params.update({'query': query, 'songCount': count, 'albumCount': 0, 'artistCount': 0})
        try:
            r = requests.get(f'{base_url}/rest/search3.view', params=params, timeout=10)
            songs = ((r.json().get('subsonic-response') or {}).get('searchResult3') or {}).get('song') or []
            return [t for t in (self._map_subsonic_song(s) for s in songs) if t]
        except Exception:
            return []

    def stream_navidrome_response(self, song_id: str, range_header: str = ''):
        base_url, params = self._navidrome_params()
        if not base_url:
            return None, 404
        params['id'] = song_id
        headers = {'User-Agent': 'Lyra-Player/2.0'}
        if range_header:
            headers['Range'] = range_header
        r = requests.get(f'{base_url}/rest/stream.view', params=params, headers=headers, stream=True, timeout=20)
        return r, r.status_code

    def fetch_navidrome_cover(self, cover_id: str):
        base_url, params = self._navidrome_params()
        if not base_url or not cover_id:
            return None, ''
        params.update({'id': cover_id, 'size': 400})
        try:
            r = requests.get(f'{base_url}/rest/getCoverArt.view', params=params, timeout=8)
            if r.status_code == 200 and r.content:
                return r.content, r.headers.get('Content-Type', 'image/jpeg')
        except Exception:
            pass
        return None, ''

    # ------------------------------------------------------------------
    # Open Radio Browser (100% Legal Public Community Radio Directory)
    # ------------------------------------------------------------------
    def list_radio_presets(self):
        return list(OPEN_RADIO_PRESETS)

    def fetch_open_radio_stations(self, preset_id: str, limit: int = 24):
        preset = next((p for p in OPEN_RADIO_PRESETS if p['id'] == preset_id), OPEN_RADIO_PRESETS[0])
        tag = preset['tag']
        cached = self._radio_cache.get(tag)
        if cached and (time.time() - cached['ts'] < 600) and cached['tracks']:
            return preset, list(cached['tracks'])

        tracks = []
        for api_base in RADIO_API_MIRRORS:
            try:
                r = requests.get(
                    f'{api_base}/stations/bytag/{quote(tag)}',
                    params={'hidebroken': 'true', 'order': 'votes', 'reverse': 'true', 'limit': limit},
                    headers={'User-Agent': 'Lyra-OpenPlayer/2.0'},
                    timeout=7,
                )
                if r.status_code != 200:
                    continue
                data = r.json()
                if not isinstance(data, list):
                    continue
                for st in data:
                    stream = (st.get('url_resolved') or st.get('url') or '').strip()
                    if not stream.startswith(('http://', 'https://')):
                        continue
                    codec = str(st.get('codec') or 'MP3').upper()
                    bitrate = st.get('bitrate') or 0
                    name = (st.get('name') or 'Open Radio').strip()
                    country = (st.get('country') or 'Global').strip()
                    favicon = (st.get('favicon') or '').strip()
                    if not favicon.startswith(('http://', 'https://')):
                        favicon = preset['cover']
                    tracks.append({
                        'track_id': f"radio:{st.get('stationuuid') or hashlib.md5(stream.encode()).hexdigest()[:12]}",
                        'song_name': name,
                        'singers': f"{country} · {preset['name']}",
                        'album': f"LIVE · {codec} {bitrate}kbps".strip() if bitrate else f"LIVE · {codec}",
                        'duration': 'LIVE',
                        'duration_sec': 0,
                        'cover_url': favicon,
                        'source': 'open:radio',
                        'source_label': '开放电台',
                        'is_radio': True,
                        'direct_url': stream,
                        'stream_url': stream,
                        'lossless': codec in {'FLAC', 'WAV'},
                    })
                if tracks:
                    break
            except Exception:
                continue

        if tracks:
            self._radio_cache[tag] = {'ts': time.time(), 'tracks': tracks}
        return preset, tracks


def fetch_open_lrclib_lyric(song_name: str, singers: str = ''):
    """Fetch open-source synced LRC lyrics from public lrclib.net (zero commercial scraping)."""
    q = (song_name or '').strip()
    if not q:
        return {'lyric': '', 'source': ''}
    artist = re.split(r'[/,&、，]+', (singers or '').strip())[0].strip()
    try:
        r = requests.get(
            'https://lrclib.net/api/search',
            params={'track_name': q, 'artist_name': artist} if artist else {'q': q},
            headers={'User-Agent': 'Lyra-OpenPlayer/2.0 (https://github.com/FuerYang0624/Lyra)'},
            timeout=6,
        )
        if r.status_code == 200:
            rows = r.json()
            if isinstance(rows, list) and rows:
                for row in rows:
                    synced = (row.get('syncedLyrics') or '').strip()
                    if synced:
                        return {'lyric': synced, 'source': 'LRCLIB'}
                plain = (rows[0].get('plainLyrics') or '').strip()
                if plain:
                    return {'lyric': plain, 'source': 'LRCLIB'}
    except Exception:
        pass
    return {'lyric': '', 'source': ''}
