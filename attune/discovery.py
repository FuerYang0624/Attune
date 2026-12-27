'''
Discovery, Cross-Platform Hot Charts Top 50, Daily 10 Picks,
Fast External Playlist Metadata Fetcher, and Public Playlist Search.
'''
import os
import re
import json
import time
import random
import hashlib
import threading
import unicodedata
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, wait
from itertools import zip_longest
from urllib.parse import urlparse, parse_qs, urlsplit
import requests

requests.packages.urllib3.disable_warnings()

DEFAULT_HEADERS = {
    'User-Agent': (
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) '
        'AppleWebKit/537.36 (KHTML, like Gecko) '
        'Chrome/126.0.0.0 Safari/537.36'
    )
}


# ---------------------------------------------------------------------------
# text & duration helpers
# ---------------------------------------------------------------------------
def fmt_duration_sec(sec):
    try:
        s = int(round(float(sec or 0)))
    except Exception:
        return ''
    if s <= 0:
        return ''
    m, r = divmod(s, 60)
    h, m = divmod(m, 60)
    if h:
        return f'{h:02d}:{m:02d}:{r:02d}'
    return f'{m:02d}:{r:02d}'


def extract_url_from_text(raw: str) -> str:
    text = (raw or '').strip()
    m = re.search(r'https?://[^\s<>"\'）)\]】》]+', text)
    return m.group(0).rstrip('.,;!?。，；！？') if m else text


def _clean_title_for_key(title: str) -> str:
    s = unicodedata.normalize('NFKC', (title or '').strip().lower())
    # Strip trailing parenthetical qualifiers like (Live), (伴奏), (feat. xxx), (电影xxx)
    s = re.sub(r'[\(\[（【][^)\]）】]*[\)\]）】]', ' ', s)
    s = re.sub(r'\b(feat|ft)\.?\s+.*$', '', s)
    s = re.sub(r'[^0-9a-z\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+', '', s)
    return s


def _clean_artist_for_key(artist: str) -> str:
    s = unicodedata.normalize('NFKC', (artist or '').strip().lower())
    # Take primary artist before separators
    primary = re.split(r'[/,&、，]|feat\.?|ft\.?|\s+x\s+', s)[0].strip()
    primary = re.sub(r'[\(\[（【][^)\]）】]*[\)\]）】]', '', primary)
    primary = re.sub(r'[^0-9a-z\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+', '', primary)
    return primary


def make_norm_key(title: str, artist: str) -> str:
    tk = _clean_title_for_key(title)
    ak = _clean_artist_for_key(artist)
    if not tk:
        return hashlib.md5(f'{title}:{artist}'.encode('utf-8')).hexdigest()[:12]
    return f'{tk}__{ak}'


def _parse_kugou_filename(filename: str):
    fn = (filename or '').strip()
    if ' - ' in fn:
        artist, title = fn.split(' - ', 1)
        return title.strip(), artist.strip()
    return fn, '未知艺人'


# ---------------------------------------------------------------------------
# 6-platform live hot & soaring chart fetchers
# ---------------------------------------------------------------------------
def _fetch_netease_chart(playlist_id: str, platform_id: str, platform_label: str, limit: int = 50, soaring: bool = False):
    r = requests.post(
        'https://music.163.com/api/v6/playlist/detail',
        data={'id': playlist_id, 'n': limit},
        headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
        timeout=(1.8, 2.6),
    )
    playlist = r.json().get('playlist') or {}
    tracks = playlist.get('tracks') or []
    # Metadata for a restricted song can be missing from tracks. Keep its
    # position reserved instead of promoting the following songs by one.
    positions = {str(t.get('id')): n for n, t in enumerate(playlist.get('trackIds') or [], 1)
                 if isinstance(t, dict) and t.get('id')}
    out = []
    for idx, t in enumerate(tracks[:limit], 1):
        idx = positions.get(str(t.get('id')), idx)
        if idx > limit:
            continue
        name = (t.get('name') or '').strip()
        if not name:
            continue
        singers = ' / '.join(a.get('name', '') for a in (t.get('ar') or []) if a.get('name')) or '未知艺人'
        album = (t.get('al') or {}).get('name') or ''
        cover = (t.get('al') or {}).get('picUrl') or ''
        dur = fmt_duration_sec((t.get('dt') or 0) / 1000.0)
        out.append({
            'rank': idx,
            'platform_id': platform_id,
            'platform_label': platform_label,
            'soaring': soaring,
            'source_id': 'NeteaseMusicClient',
            'identifier': str(t.get('id') or ''),
            'song_name': name,
            'singers': singers,
            'album': album,
            'duration': dur,
            'cover_url': cover,
        })
    return out


def _fetch_qq_chart(top_id: int, platform_id: str, platform_label: str, limit: int = 50, soaring: bool = False):
    payload = {
        'detail': {
            'module': 'musicToplist.ToplistInfoServer',
            'method': 'GetDetail',
            'param': {'topId': top_id, 'offset': 0, 'num': limit},
        }
    }
    r = requests.post(
        'https://u.y.qq.com/cgi-bin/musicu.fcg',
        json=payload,
        headers={**DEFAULT_HEADERS, 'Referer': 'https://y.qq.com/'},
        timeout=(1.8, 2.6),
    )
    lst = (r.json().get('detail') or {}).get('data', {}).get('songInfoList') or []
    out = []
    for idx, t in enumerate(lst[:limit], 1):
        name = (t.get('title') or t.get('name') or '').strip()
        if not name:
            continue
        singers = ' / '.join(s.get('name', '') for s in (t.get('singer') or []) if s.get('name')) or '未知艺人'
        alb = t.get('album') or {}
        alb_mid = alb.get('mid') or ''
        cover = f'https://y.qq.com/music/photo_new/T002R300x300M000{alb_mid}.jpg' if alb_mid else ''
        out.append({
            'rank': idx,
            'platform_id': platform_id,
            'platform_label': platform_label,
            'soaring': soaring,
            'source_id': 'QQMusicClient',
            'identifier': str(t.get('mid') or t.get('id') or ''),
            'song_name': name,
            'singers': singers,
            'album': alb.get('name') or alb.get('title') or '',
            'duration': fmt_duration_sec(t.get('interval')),
            'cover_url': cover,
        })
    return out


def _fetch_kugou_chart(rankid: int = 8888, limit: int = 50):
    r = requests.get(
        'https://mobiles.kugou.com/api/v3/rank/song',
        params={'version': 9108, 'ranktype': 1, 'plat': 0, 'pagesize': limit, 'area_code': 1, 'page': 1, 'rankid': rankid, 'with_res_tag': 0},
        headers=DEFAULT_HEADERS, timeout=(1.8, 2.6),
    )
    lst = (r.json().get('data') or {}).get('info') or []
    out = []
    for idx, t in enumerate(lst[:limit], 1):
        song_name, singers = _parse_kugou_filename(t.get('filename'))
        if not song_name:
            continue
        out.append({
            'rank': idx,
            'platform_id': 'kugou',
            'platform_label': '酷狗',
            'soaring': False,
            'source_id': 'KugouMusicClient',
            'identifier': str(t.get('hash') or ''),
            'song_name': song_name,
            'singers': singers,
            'album': t.get('remark') or '',
            'duration': fmt_duration_sec(t.get('duration')),
            'cover_url': str(t.get('imgurl') or t.get('album_sizable_cover') or '').replace('{size}', '400'),
        })
    return out


def _fetch_kuwo_chart(bang_id: int = 16, limit: int = 50):
    r = requests.get(
        'https://kbangserver.kuwo.cn/ksong.s',
        params={'from': 'pc', 'fmt': 'json', 'pn': 0, 'rn': limit, 'type': 'bang', 'data': 'content', 'id': bang_id, 'show_copyright_off': 0, 'pcmp4': 1, 'isbang': 1},
        headers=DEFAULT_HEADERS, timeout=(1.8, 2.6),
    )
    lst = r.json().get('musiclist') or []
    out = []
    for idx, t in enumerate(lst[:limit], 1):
        name = (t.get('name') or '').strip()
        if not name:
            continue
        singers = (t.get('artist') or '').replace('&', ' / ').strip() or '未知艺人'
        pic = t.get('pic') or ''
        if pic and not pic.startswith('http'):
            pic = 'https://img4.kuwo.cn/star/albumcover/' + pic.lstrip('/')
        out.append({
            'rank': idx,
            'platform_id': 'kuwo',
            'platform_label': '酷我',
            'soaring': False,
            'source_id': 'KuwoMusicClient',
            'identifier': str(t.get('id') or ''),
            'song_name': name,
            'singers': singers,
            'album': t.get('album') or '',
            'duration': fmt_duration_sec(t.get('duration')),
            'cover_url': pic,
        })
    return out


def _fetch_migu_chart(column_id: str = '27553319', limit: int = 50):
    r = requests.get(
        'https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/querycontentbyId.do',
        params={'columnId': column_id, 'needAll': 0},
        headers=DEFAULT_HEADERS, timeout=(1.8, 2.6),
    )
    contents = (r.json().get('columnInfo') or {}).get('contents') or []
    out = []
    for idx, c in enumerate(contents[:limit], 1):
        oi = c.get('objectInfo') or {}
        name = (oi.get('songName') or '').strip()
        if not name:
            continue
        singers = (oi.get('singer') or '').strip()
        if not singers and isinstance(oi.get('singerList'), list):
            singers = ' / '.join(s.get('name', '') for s in oi['singerList'] if s.get('name'))
        singers = singers or '未知艺人'
        imgs = oi.get('albumImgs') or []
        cover = imgs[0].get('img', '') if imgs and isinstance(imgs[0], dict) else ''
        out.append({
            'rank': idx,
            'platform_id': 'migu',
            'platform_label': '咪咕',
            'soaring': False,
            'source_id': 'MiguMusicClient',
            'identifier': str(oi.get('copyrightId') or oi.get('songId') or ''),
            'song_name': name,
            'singers': singers,
            'album': oi.get('album') or '',
            'duration': fmt_duration_sec(oi.get('length') or 0),
            'cover_url': cover,
        })
    return out


def _fetch_apple_chart(limit: int = 50):
    r = requests.get(
        f'https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/{limit}/songs.json',
        headers=DEFAULT_HEADERS, timeout=(1.8, 2.6),
    )
    lst = (r.json().get('feed') or {}).get('results') or []
    out = []
    for idx, t in enumerate(lst[:limit], 1):
        name = (t.get('name') or '').strip()
        if not name:
            continue
        cover = (t.get('artworkUrl100') or '').replace('100x100bb', '300x300bb')
        out.append({
            'rank': idx,
            'platform_id': 'apple',
            'platform_label': 'Apple Music',
            'soaring': False,
            'source_id': 'AppleMusicClient', 'catalog_only': True,
            'identifier': str(t.get('id') or ''),
            'song_name': name,
            'singers': (t.get('artistName') or '').strip() or '未知艺人',
            'album': t.get('collectionName') or '',
            'duration': '',
            'cover_url': cover,
        })
    return out


CHART_JOBS = [
    ('netease',      '网易云热歌', 1.15, lambda: _fetch_netease_chart('3778678',  'netease', '网易云', 100, False)),
    ('qq',           'QQ热歌',     1.15, lambda: _fetch_qq_chart(26,              'qq',      'QQ音乐', 100, False)),
    ('kugou',        '酷狗TOP500', 1.00, lambda: _fetch_kugou_chart(8888, 100)),
    ('kuwo',         '酷我热歌',   0.95, lambda: _fetch_kuwo_chart(16, 100)),
    ('migu',         '咪咕热歌',   0.90, lambda: _fetch_migu_chart('27553319', 80)),
    ('apple',        'Apple热歌',  1.05, lambda: _fetch_apple_chart(100)),
    ('netease_soar', '网易云飙升', 0.65, lambda: _fetch_netease_chart('19723756', 'netease_soar', '网易云飙升', 50, True)),
    ('qq_soar',      'QQ飙升',     0.65, lambda: _fetch_qq_chart(62,              'qq_soar',      'QQ飙升',     50, True)),
    ('netease_new',  '网易云新歌', 0.60, lambda: _fetch_netease_chart('3779629',  'netease_new',  '网易云新歌', 50, False)),
    ('qq_new',       'QQ新歌',     0.60, lambda: _fetch_qq_chart(27,              'qq_new',       'QQ新歌',     50, False)),
    ('kuwo_old',     '经典怀旧',   0.55, lambda: _fetch_kuwo_chart(26, 50)),
]


_CHART_SOURCE_PRIORITY = {
    'QQMusicClient': 6, 'NeteaseMusicClient': 5, 'KugouMusicClient': 4,
    'SodaMusicClient': 3, 'KuwoMusicClient': 2, 'MiguMusicClient': 1,
}


def _merge_chart_metadata(record, candidate):
    """Retain the best identified source even when platform requests finish out of order."""
    def priority(track):
        return _CHART_SOURCE_PRIORITY.get(track.get('source_id'), 0) if track.get('identifier') else -1

    prefer = bool(candidate.get('source_id')) and priority(candidate) > priority(record)
    if prefer:
        record['source_id'] = candidate['source_id']
        record['identifier'] = candidate['identifier']
    for key in ('cover_url', 'duration', 'album'):
        if candidate.get(key) and (prefer or not record.get(key)):
            record[key] = candidate[key]


def _platform_lists(raw_results, grouped, *, primary_only=False):
    """Keep the original recording and order, even outside the aggregate 100.

    New releases, soaring and hot charts from a provider are independent.
    Never replace a missing hot chart with the same provider's auxiliary list.
    """
    lists = {}
    for pid, (label, _, items) in raw_results.items():
        base = pid.split('_')[0]
        if not items or (primary_only and base != pid):
            continue
        rows = []
        for item in sorted(items, key=lambda t: t['rank']):
            key = make_norm_key(item['song_name'], item['singers'])
            merged = grouped[key]
            # A title-based id would collide with the composite chart in the
            # resolver cache and silently reuse a different platform/version.
            identity = item.get('identifier') or key
            rows.append({
                **item,
                'track_id': f'chart:{base}:{identity}',
                'platform_id': pid,
                'aggregate_rank': merged.get('rank') if merged.get('rank', 101) <= 100 else None,
                'platform_label': label,
                'platforms': merged['platforms'],
                'platform_count': merged['platform_count'],
                'norm_key': key,
                'source': label,
                'source_label': f"{label} 第{item['rank']}名",
                'needs_resolve': True,
            })
        lists[pid] = rows
    return lists


_CHART_POOL = ThreadPoolExecutor(max_workers=14, thread_name_prefix='attune-chart')
_CHART_BUDGET = 4.6


def _collect_charts(jobs):
    """One deadline for the whole batch, with a stable order even on timeouts."""
    pending = [_CHART_POOL.submit(fn) for _, _, _, fn in jobs]
    done, slow = wait(pending, timeout=_CHART_BUDGET)
    for task in slow:
        task.cancel()
    raw_results, platform_stats = {}, []
    for (pid, label, weight, _), task in zip(jobs, pending):
        items = []
        if task in done and not task.cancelled() and not task.exception():
            items = task.result() or []
            raw_results[pid] = label, weight, items
        platform_stats.append({'id':pid, 'label':label, 'count':len(items), 'ok':bool(items)})
    return raw_results, platform_stats


class ChartAggregator:
    def __init__(self, cache_path: str):
        self._cache_path = cache_path
        self._lock = threading.Lock()
        self._cache = self._load_cache()
        self._refresh_done = threading.Event()
        self._refresh_done.set()
        self._retry_after = 0

    def _load_cache(self):
        if os.path.exists(self._cache_path):
            try:
                with open(self._cache_path, 'r', encoding='utf-8') as f:
                    d = json.load(f)
                if isinstance(d, dict) and (d.get('top100') or d.get('top50')):
                    if not d.get('top100') and d.get('top50'):
                        d['top100'] = list(d.get('top50') or []) + list(d.get('extra_pool') or [])[:50]
                    return d
            except Exception:
                pass
        return None

    def _save_cache(self, data):
        tmp = self._cache_path + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self._cache_path)

    def get_charts(self, force_refresh: bool = False, *, wait_timeout=5.0):
        # The launcher, search hints, daily feed and charts can all start at
        # once on a fresh installation. They must share a single live query.
        with self._lock:
            cached = self._cache
            if not force_refresh:
                if (cached and 'platform_lists' in cached
                        and cached.get('date') == datetime.now().strftime('%Y-%m-%d')
                        and time.time() - cached.get('updated_at', 0) < (
                            12 * 3600 if len(cached.get('top100') or []) >= 90
                            and all(x.get('ok') for x in cached.get('platform_stats') or []) else 600)):
                    return cached
                if time.monotonic() < self._retry_after:
                    return dict(cached or {}, refresh_failed=True)
            if self._refresh_done.is_set():
                self._refresh_done.clear()
                threading.Thread(target=self._refresh_bg, daemon=True).start()
            if cached and not force_refresh:
                return cached

        finished = self._refresh_done.wait(timeout=wait_timeout)
        with self._lock:
            if not finished:
                return dict(self._cache or {}, refresh_pending=True)
            if self._retry_after:
                return dict(self._cache or {}, refresh_failed=True)
            return self._cache or {}

    def with_platform_lists(self, force_refresh=False):
        data = self.get_charts(force_refresh=force_refresh)
        # Only wait for a legacy composite-only cache to acquire source lists.
        if not force_refresh and 'platform_lists' not in data and data.get('top100'):
            self._refresh_done.wait(timeout=5.0)
            with self._lock:
                return self._cache or data
        return data

    def _refresh_bg(self):
        refreshed = False
        try:
            fresh = self._aggregate_live()
            if fresh.get('top50'):
                with self._lock:
                    self._cache = fresh
                    refreshed = True
                try:
                    self._save_cache(fresh)
                except OSError:
                    pass  # A read-only cache should not discard valid results.
                return
        except Exception:
            pass
        finally:
            with self._lock:
                self._retry_after = 0 if refreshed else time.monotonic() + 20
                self._refresh_done.set()

    def _aggregate_live(self):
        raw_results, platform_stats = _collect_charts(CHART_JOBS)
        order_idx = {pid: i for i, (pid, _, _, _) in enumerate(CHART_JOBS)}

        grouped = {}
        for pid in sorted(raw_results, key=order_idx.get):
            label, weight, items = raw_results[pid]
            base_platform = pid.split('_')[0]
            for item in items:
                key = make_norm_key(item['song_name'], item['singers'])
                rec = grouped.get(key)
                rank = item['rank']
                rank_pts = weight * max(0.15, 1.0 - (rank - 1) / 108.0)

                if rec is None:
                    rec = {
                        'norm_key': key,
                        'track_id': f'chart:{key}',
                        'song_name': item['song_name'],
                        'singers': item['singers'],
                        'album': item.get('album') or '',
                        'duration': item.get('duration') or '',
                        'cover_url': item.get('cover_url') or '',
                        'source_id': item.get('source_id') or 'QQMusicClient',
                        'identifier': item.get('identifier') or '',
                        'score': 0.0,
                        'soaring': False,
                        'platforms': [],
                        '_base_platforms': set(),
                    }
                    grouped[key] = rec
                else:
                    _merge_chart_metadata(rec, item)

                rec['score'] += rank_pts
                if item.get('soaring'):
                    rec['soaring'] = True
                rec['_base_platforms'].add(base_platform)
                rec['platforms'].append({
                    'id': pid,
                    'base': base_platform,
                    'label': label,
                    'rank': rank,
                    'soaring': bool(item.get('soaring')),
                })

        all_ranked = []
        for rec in grouped.values():
            pcount = len(rec['_base_platforms'])
            # Strong consensus bonus when a song charts across multiple independent platforms
            total_score = rec['score'] + 0.72 * max(0, pcount - 1)
            rec['score'] = round(total_score, 3)
            rec['platform_count'] = pcount
            rec['platforms'].sort(key=lambda p: (p['soaring'], p['rank']))
            del rec['_base_platforms']
            all_ranked.append(rec)

        all_ranked.sort(key=lambda r: (-r['score'], -r['platform_count'], r['platforms'][0]['rank']))
        max_score = all_ranked[0]['score'] if all_ranked else 1.0

        for idx, rec in enumerate(all_ranked, 1):
            rec['rank'] = idx
            rec['heat'] = max(25, min(100, int(round(rec['score'] / max_score * 100))))
            rec['source'] = f'{rec["platform_count"]}平台热榜' if rec['platform_count'] > 1 else rec['platforms'][0]['label']
            rec['source_label'] = ' · '.join(f'{p["label"]} 第{p["rank"]}名' for p in rec['platforms'][:4])
            rec['ext'] = ''
            rec['file_size'] = ''
            rec['lossless'] = False
            rec['needs_resolve'] = True

        top100 = all_ranked[:100]
        top50 = top100[:50]
        extra_pool = all_ranked[100:260]
        return {
            'date': datetime.now().strftime('%Y-%m-%d'),
            'updated_at': int(time.time()),
            'updated_str': datetime.now().strftime('%Y-%m-%d %H:%M'),
            'platform_stats': platform_stats,
            'platform_lists': _platform_lists(raw_results, grouped, primary_only=True),
            'active_platforms': len({s['id'].split('_')[0] for s in platform_stats if s['ok']}),
            'total_candidates': len(all_ranked),
            'top100': top100,
            'top50': top50,
            'extra_pool': extra_pool,
        }


# ---------------------------------------------------------------------------
# persistent taste profile (positive/negative signals, cold-start, report events)
# ---------------------------------------------------------------------------
class TasteStore:
    def __init__(self, path: str):
        self._path = path
        self._lock = threading.Lock()
        self._data = self._load()

    def _default(self):
        return {
            'onboarded': False,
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

    def _save(self):
        try:
            tmp = self._path + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(self._data, f, ensure_ascii=False, indent=2)
            os.replace(tmp, self._path)
        except Exception:
            pass

    def snapshot(self):
        with self._lock:
            return {
                'onboarded': bool(self._data.get('onboarded')),
                'preferred_artists': list(self._data.get('preferred_artists') or []),
                'preferred_styles': list(self._data.get('preferred_styles') or []),
                'disliked_keys': list(self._data.get('disliked_keys') or []),
                'disliked_artists': dict(self._data.get('disliked_artists') or {}),
                'artist_weights': dict(self._data.get('artist_weights') or {}),
                'play_events': list(self._data.get('play_events') or []),
            }

    def set_profile(self, preferred_artists=None, preferred_styles=None, onboarded=True):
        with self._lock:
            if preferred_artists is not None:
                self._data['preferred_artists'] = [str(x).strip() for x in preferred_artists if str(x).strip()][:20]
            if preferred_styles is not None:
                self._data['preferred_styles'] = [str(x).strip() for x in preferred_styles if str(x).strip()][:12]
            self._data['onboarded'] = bool(onboarded)
            self._save()
            return {
                'onboarded': self._data['onboarded'],
                'preferred_artists': list(self._data['preferred_artists']),
                'preferred_styles': list(self._data['preferred_styles']),
            }

    def replace_all(self, data: dict):
        if not isinstance(data, dict):
            return
        with self._lock:
            base = self._default()
            base.update(data)
            self._data = base
            self._save()

    def record_signal(self, kind: str, song_name: str, singers: str, album: str = '', duration_sec: float = 0, lossless: bool = False):
        nk = make_norm_key(song_name, singers)
        ak = _clean_artist_for_key(singers)
        now = time.time()
        hour = datetime.now().hour
        with self._lock:
            aw = self._data.setdefault('artist_weights', {})
            disliked = self._data.setdefault('disliked_keys', [])
            da = self._data.setdefault('disliked_artists', {})
            events = self._data.setdefault('play_events', [])

            if kind == 'complete':
                if ak:
                    aw[ak] = round(min(25.0, float(aw.get(ak, 0.0)) + 2.2), 2)
                events.insert(0, {
                    'ts': int(now),
                    'month': datetime.now().strftime('%Y-%m'),
                    'hour': hour,
                    'song_name': song_name,
                    'singers': singers,
                    'album': album,
                    'duration_sec': int(max(30, min(900, duration_sec or 210))),
                    'lossless': bool(lossless),
                })
                self._data['play_events'] = events[:600]
            elif kind == 'repeat':
                if ak:
                    aw[ak] = round(min(25.0, float(aw.get(ak, 0.0)) + 3.0), 2)
            elif kind == 'skip':
                if ak:
                    aw[ak] = round(max(-6.0, float(aw.get(ak, 0.0)) - 0.9), 2)
            elif kind == 'dislike':
                if nk and nk not in disliked:
                    disliked.append(nk)
                    self._data['disliked_keys'] = disliked[-300:]
                if ak:
                    da[ak] = int(da.get(ak, 0)) + 1
                    aw[ak] = round(max(-10.0, float(aw.get(ak, 0.0)) - 2.5), 2)
            elif kind == 'undo_dislike':
                if nk in disliked:
                    disliked.remove(nk)
                if ak and ak in da:
                    da[ak] = max(0, int(da.get(ak, 1)) - 1)
            self._save()
        return {'ok': True, 'norm_key': nk, 'kind': kind}


# ---------------------------------------------------------------------------
# Multi-Signal Artist Affinity Graph & True-Taste Recommendation Engine (v3.3)
# ---------------------------------------------------------------------------
ARTIST_AFFINITY_CLUSTERS = [
    {
        'id': 'mandopop_golden',
        'label': '华语黄金时代',
        'artists': ['周杰伦', '林俊杰', '孙燕姿', '蔡依林', '王力宏', '陶喆', '潘玮柏', '张韶涵', '梁静茹', '五月天', '苏打绿', '吴青峰', '飞儿乐团', '萧亚轩', '周传雄', '光良', '阿杜'],
    },
    {
        'id': 'cantopop_classic',
        'label': '粤语经典情怀',
        'artists': ['陈奕迅', '张学友', '张国荣', 'Beyond', '黄家驹', '卢冠廷', '王菲', '林忆莲', '李克勤', '杨千嬅', '古巨基', '谭咏麟', '梅艳芳', '陈慧娴', '周慧敏', '容祖儿', '张敬轩', '卫兰', '侧田', '陈百强', '林子祥'],
    },
    {
        'id': 'folk_story',
        'label': '叙事民谣与诗人',
        'artists': ['赵雷', '宋冬野', '好妹妹', '好妹妹乐队', '毛不易', '李健', '朴树', '许巍', '陈粒', '房东的猫', '老狼', '马頔', '尧十三', '万晓利', '陈鸿宇', '程璧', '鹿先森乐队', '海来阿木', '刀郎'],
    },
    {
        'id': 'deep_ballad',
        'label': '深情金曲与KTV必点',
        'artists': ['李圣杰', '胡彦斌', '薛之谦', '李荣浩', '张芸京', '张信哲', '那英', '张惠妹', '林宥嘉', '蔡健雅', '刘若英', '莫文蔚', '张宇', '杨宗纬', '萧敬腾', 'A-Lin', '田馥甄', '动力火车', '信乐团', '沙宝亮', '青鸟飞鱼'],
    },
    {
        'id': 'rock_band',
        'label': '华语摇滚与独立乐队',
        'artists': ['伍佰', '万能青年旅店', '草东没有派对', '痛仰', '新裤子', '逃跑计划', '汪峰', '郑钧', '崔健', '黑豹乐队', '唐朝乐队', '二手玫瑰', '告五人', '棱镜', '落日飞车', '橘子海'],
    },
    {
        'id': 'nostalgia_era',
        'label': '岁月留声与时代记忆',
        'artists': ['小虎队', '李宗盛', '罗大佑', '邓丽君', '齐秦', '周华健', '王杰', '蔡琴', '费玉清', '童安格', '张雨生', '郑智化', '姜育恒', '孟庭苇', '许美静'],
    },
    {
        'id': 'rnb_groove',
        'label': 'R&B 与都市律动',
        'artists': ['方大同', '陶喆', '袁娅维', '单依纯', '丁世光', '周笔畅', '黄宣', '李玖哲', '曹格', '顺子'],
    },
    {
        'id': 'vocal_ost',
        'label': '实力天籁与影视原声',
        'artists': ['周深', '邓紫棋', 'G.E.M.邓紫棋', '张碧晨', '郁可唯', '黄霄雲', '张靓颖', '华晨宇', '萨顶顶', '凤凰传奇'],
    },
    {
        'id': 'western_pop',
        'label': '欧美流行与经典',
        'artists': ['Taylor Swift', 'Coldplay', 'Ed Sheeran', 'Adele', 'Bruno Mars', 'The Weeknd', 'Billie Eilish', 'Imagine Dragons', 'Maroon 5', 'Linkin Park', 'Queen', 'Lana Del Rey', 'Charlie Puth', 'Justin Bieber'],
    },
    {
        'id': 'jpkr_acg',
        'label': '日韩流行与ACG幻想',
        'artists': ['YOASOBI', 'RADWIMPS', '米津玄师', '宇多田光', '久石让', '泽野弘之', '坂本龙一', 'Aimer', 'IU', 'BIGBANG', 'NewJeans'],
    },
]

_JUNK_REC_RE = re.compile(
    r'(dj[\s\-_]*版|dj版|喊麦|串烧|铃声|彩铃|伴奏|karaoke|instrumental\s*ver|3d环绕|慢摇|车载dj|抖音dj|片段|试听版)',
    re.IGNORECASE,
)

_ARTIST_CATALOG_CACHE = {}
_ARTIST_CATALOG_LOCK = threading.Lock()


def _is_junk_rec_variant(song_name: str, singers: str = '', dur_str: str = '') -> bool:
    txt = f'{song_name or ""} {singers or ""}'
    if _JUNK_REC_RE.search(txt):
        return True
    if dur_str and ':' in str(dur_str):
        try:
            parts = [int(p) for p in str(dur_str).strip().split(':')]
            sec = parts[0] * 60 + parts[1] if len(parts) == 2 else (parts[0] * 3600 + parts[1] * 60 + parts[2])
            if 0 < sec < 68:
                return True
        except Exception:
            pass
    return False


def qq_catalogue(keyword, limit, page=1, *, alternate=None):
    payload = {
        'req_1': {
            'module': 'music.search.SearchCgiService',
            'method': 'DoSearchForQQMusicDesktop',
            'param': {'query': keyword, 'page_num': page, 'num_per_page': limit, 'search_type': 0},
        }
    }
    headers = {**DEFAULT_HEADERS, 'Referer': 'https://y.qq.com/'}
    try:
        started = time.monotonic()
        for attempt in range(2):
            response = requests.post('https://u.y.qq.com/cgi-bin/musicu.fcg',
                                     json=payload, headers=headers, timeout=(1.4, 1.9) if not attempt else (0.7, 1.0),
                                     allow_redirects=False)
            if response.status_code != 200:
                break
            data = response.json()
            result = data.get('req_1') or {}
            if int(data.get('code') or 0):
                break
            code = int(result.get('code') or 0)
            if code == 2001 and not attempt and time.monotonic() - started < 0.85:
                # Same single, bounded retry as the phone's full catalogue.
                time.sleep(0.22)
                continue
            songs = ((result.get('data') or {}).get('body') or {}).get('song') or {}
            if not code and isinstance(songs.get('list'), list):
                rows = [s for s in songs['list'] if isinstance(s, dict) and (s.get('songmid') or s.get('mid'))
                        and (s.get('songname') or s.get('name') or s.get('title'))]
                if rows:
                    return rows
            break
    except (requests.RequestException, ValueError, TypeError, AttributeError):
        pass
    # Retain IDs, durations and page offsets when an alternate full
    # catalogue is available. Suggestions are the last, page-one fallback.
    if alternate is not None:
        try:
            rows = alternate()
            if rows:
                return rows
        except (requests.RequestException, ValueError, TypeError, AttributeError):
            pass
    # Some networks receive HTTP 200 with a nonzero application code. The
    # public suggestions endpoint carries real song IDs but has only one page.
    if page != 1:
        return []
    hints = requests.get('https://c.y.qq.com/splcloud/fcgi-bin/smartbox_new.fcg',
                         params={'key':keyword, 'format':'json'}, headers=headers, timeout=(1.1, 1.6))
    matches = ((hints.json().get('data') or {}).get('song') or {}).get('itemlist') or []
    rows = []
    for item in matches[:limit]:
        if not item.get('mid') or not item.get('name'):
            continue
        artist = str(item.get('singer') or '')
        rows.append({'id':item.get('id'), 'mid':item['mid'], 'name':item['name'],
                     'singer':[{'name':name.strip()} for name in re.split(r'[/、,]', artist) if name.strip()]})
    return rows


def _fetch_artist_studio_catalog(artist_name: str, limit: int = 14) -> list:
    """Fast 30-min cached lookup of clean studio tracks for an artist (QQ Music primary + NetEase fallback)."""
    aname = (artist_name or '').strip()
    if not aname:
        return []
    now = time.time()
    with _ARTIST_CATALOG_LOCK:
        hit = _ARTIST_CATALOG_CACHE.get(aname)
        if hit and (now - hit['ts'] < 1800) and hit['items']:
            return list(hit['items'])

    items = []
    seen = set()
    ak_target = _clean_artist_for_key(aname)

    # 1. Try QQ Music studio search first
    try:
        songs = qq_catalogue(aname, limit + 8)
        for s in songs:
            sname = (s.get('title') or s.get('name') or '').strip()
            singers = ' / '.join(x.get('name', '') for x in (s.get('singer') or []) if x.get('name')) or aname
            dur = fmt_duration_sec(s.get('interval'))
            if not sname or _is_junk_rec_variant(sname, singers, dur):
                continue
            if ak_target and ak_target not in _clean_artist_for_key(singers) and aname.lower() not in singers.lower():
                continue
            nk = make_norm_key(sname, singers)
            if nk in seen:
                continue
            seen.add(nk)
            alb = s.get('album') or {}
            alb_mid = alb.get('mid') or ''
            cover = f'https://y.qq.com/music/photo_new/T002R300x300M000{alb_mid}.jpg' if alb_mid else ''
            mid = str(s.get('mid') or s.get('id') or '')
            items.append({
                'norm_key': nk,
                'track_id': f'QQMusicClient:{mid or nk}',
                'identifier': mid,
                'source_id': 'QQMusicClient',
                'song_name': sname,
                'singers': singers,
                'album': alb.get('name') or alb.get('title') or '',
                'duration': dur,
                'cover_url': cover,
                'score': 2.5,
                'platform_count': 2,
                'platforms': [{'id': 'qq', 'base': 'qq', 'label': 'QQ音乐', 'rank': len(items) + 1, 'soaring': False}],
                'needs_resolve': True,
            })
            if len(items) >= limit:
                break
    except Exception:
        pass

    # 2. Fallback / supplement via NetEase studio search
    if len(items) < max(4, limit // 2):
        try:
            r = requests.post(
                'https://music.163.com/api/cloudsearch/pc',
                data={'s': aname, 'type': 1, 'limit': limit + 6, 'offset': 0},
                headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
                timeout=(1.4, 1.9),
            )
            songs = (r.json().get('result') or {}).get('songs') or []
            for s in songs:
                sname = (s.get('name') or '').strip()
                singers = ' / '.join(a.get('name', '') for a in (s.get('ar') or []) if a.get('name')) or aname
                dur = fmt_duration_sec((s.get('dt') or 0) / 1000.0)
                if not sname or _is_junk_rec_variant(sname, singers, dur):
                    continue
                if ak_target and ak_target not in _clean_artist_for_key(singers) and aname.lower() not in singers.lower():
                    continue
                nk = make_norm_key(sname, singers)
                if nk in seen:
                    continue
                seen.add(nk)
                al = s.get('al') or {}
                sid = str(s.get('id') or '')
                items.append({
                    'norm_key': nk,
                    'track_id': f'NeteaseMusicClient:{sid or nk}',
                    'identifier': sid,
                    'source_id': 'NeteaseMusicClient',
                    'song_name': sname,
                    'singers': singers,
                    'album': al.get('name') or '',
                    'duration': dur,
                    'cover_url': al.get('picUrl') or '',
                    'score': 2.3,
                    'platform_count': 2,
                    'platforms': [{'id': 'netease', 'base': 'netease', 'label': '网易云', 'rank': len(items) + 1, 'soaring': False}],
                    'needs_resolve': True,
                })
                if len(items) >= limit:
                    break
        except Exception:
            pass

    if items:
        # Rank official studio releases ahead of Live / concert versions
        items.sort(key=lambda x: 1 if re.search(r'(\blive\b|现场|演唱会|\+)', x.get('song_name', ''), re.I) else 0)
        with _ARTIST_CATALOG_LOCK:
            _ARTIST_CATALOG_CACHE[aname] = {'ts': now, 'items': list(items)}
    return items


_ARTIST_POOL = ThreadPoolExecutor(max_workers=4, thread_name_prefix='attune-artist')
_ARTIST_TASKS = {}
_ARTIST_TASK_LOCK = threading.Lock()


def _artist_batches(names, timeout):
    # Reuse pending artist lookups when the feed opens during bootstrap.
    # Never hold up delivery of the cached chart for a secondary catalogue.
    with _ARTIST_TASK_LOCK:
        for name, task in list(_ARTIST_TASKS.items()):
            if task.done():
                del _ARTIST_TASKS[name]
        tasks = []
        for name in names:
            if name not in _ARTIST_TASKS and len(_ARTIST_TASKS) < 20:
                _ARTIST_TASKS[name] = _ARTIST_POOL.submit(_fetch_artist_studio_catalog, name, 12)
            if name in _ARTIST_TASKS:
                tasks.append(_ARTIST_TASKS[name])
    done, pending = wait(tasks, timeout=timeout)
    return [t.result() or [] for t in tasks if t in done and not t.exception()], bool(pending)


def compute_user_taste_matrix(
    favorite_tracks: list = None,
    history_tracks: list = None,
    taste_profile: dict = None,
    playlist_tracks: list = None,
    local_tracks: list = None,
    commented_tracks: list = None,
):
    """Synthesize ALL user behavioral & library signals into a precision Artist + Cluster Affinity Matrix."""
    taste = taste_profile or {}
    disliked_keys = set(taste.get('disliked_keys') or [])
    disliked_artists = taste.get('disliked_artists') or {}
    artist_weights = taste.get('artist_weights') or {}
    pref_artists = taste.get('preferred_artists') or []
    pref_styles = taste.get('preferred_styles') or []

    ak_score = {}
    ak_display = {}
    ak_reason = {}
    known_track_keys = set()
    recent_keys = set()

    def _add_artist_signal(raw_singers: str, pts: float, reason_tpl: str):
        primary = re.split(r'[/,&、，]', (raw_singers or '').strip())[0].strip()
        if not primary or primary in ('未知艺人', '本地音乐', '群星', 'Various Artists'):
            return
        ak = _clean_artist_for_key(primary)
        if not ak or int(disliked_artists.get(ak, 0)) >= 2:
            return
        ak_score[ak] = ak_score.get(ak, 0.0) + pts
        ak_display.setdefault(ak, primary)
        if ak not in ak_reason or pts >= 4.5:
            ak_reason[ak] = reason_tpl.format(artist=primary)

    # 1. Explicit cold-start / custom preferred artists (+6.0)
    for name in pref_artists:
        _add_artist_signal(name, 6.0, '因为你偏爱 {artist}')

    # 2. Personal Listening Journal ("我的评论" +5.8) — strongest emotional resonance!
    for c in (commented_tracks or []):
        _add_artist_signal(c.get('singers', ''), 5.8, '因为你为 {artist} 写过听歌随笔')
        if c.get('song_name'):
            known_track_keys.add(make_norm_key(c.get('song_name', ''), c.get('singers', '')))

    # 3. Favorites ("我喜欢的音乐" +5.0)
    for t in (favorite_tracks or []):
        _add_artist_signal(t.get('singers', ''), 5.0, '因为你收藏了 {artist}')
        known_track_keys.add(make_norm_key(t.get('song_name', ''), t.get('singers', '')))

    # 4. Local Offline Library ("已下载" — smooth logarithmic/capped boost per artist so 100 local songs map accurately!)
    local_per_artist = {}
    for t in (local_tracks or []):
        primary = re.split(r'[/,&、，]', (t.get('singers') or '').strip())[0].strip()
        ak = _clean_artist_for_key(primary)
        if ak:
            local_per_artist[ak] = local_per_artist.get(ak, 0) + 1
            if local_per_artist[ak] <= 5:
                _add_artist_signal(primary, 2.8, '源自你本地曲库中的 {artist}')
        known_track_keys.add(make_norm_key(t.get('song_name', ''), t.get('singers', '')))

    # 5. User Custom Playlists (+3.2)
    pl_per_artist = {}
    for t in (playlist_tracks or []):
        primary = re.split(r'[/,&、，]', (t.get('singers') or '').strip())[0].strip()
        ak = _clean_artist_for_key(primary)
        if ak:
            pl_per_artist[ak] = pl_per_artist.get(ak, 0) + 1
            if pl_per_artist[ak] <= 4:
                _add_artist_signal(primary, 2.4, '源自你自建歌单中的 {artist}')
        known_track_keys.add(make_norm_key(t.get('song_name', ''), t.get('singers', '')))

    # 6. Play History & Completion/Skip Weights
    for idx, t in enumerate((history_tracks or [])[:50]):
        _add_artist_signal(t.get('singers', ''), 1.6 if idx < 18 else 0.9, '因为你常听 {artist}')
        nk = make_norm_key(t.get('song_name', ''), t.get('singers', ''))
        if idx < 18:
            recent_keys.add(nk)

    for ak, w in artist_weights.items():
        fw = float(w)
        if fw > 0.4:
            ak_score[ak] = ak_score.get(ak, 0.0) + min(12.0, fw * 0.85)
            ak_reason.setdefault(ak, '契合你近期完整聆听偏好')
        elif fw < -0.8:
            ak_score[ak] = ak_score.get(ak, 0.0) + fw * 1.3

    # Rank beloved artists
    ranked_beloved = [
        (ak, ak_display.get(ak, ak), round(sc, 2), ak_reason.get(ak, f'因为你常听 {ak_display.get(ak, "")}'))
        for ak, sc in sorted(ak_score.items(), key=lambda kv: -kv[1])
        if sc >= 1.8 and ak in ak_display and int(disliked_artists.get(ak, 0)) < 2
    ]
    beloved_set = {x[0] for x in ranked_beloved}

    # Map beloved artists onto our 10 Affinity Clusters to discover similar "soulmate" artists!
    cluster_scores = []
    neighbor_scores = {}
    neighbor_reason = {}
    style_kw_map = {
        '华语流行': 'mandopop_golden', '经典怀旧': 'nostalgia_era', '粤语港乐': 'cantopop_classic',
        '民谣独立': 'folk_story', '摇滚乐队': 'rock_band', 'R&B灵魂': 'rnb_groove',
        '欧美流行': 'western_pop', '日韩ACG': 'jpkr_acg',
    }
    pref_cluster_boost = {style_kw_map[s] for s in pref_styles if s in style_kw_map}

    for cl in ARTIST_AFFINITY_CLUSTERS:
        cl_keys = [(_clean_artist_for_key(a), a) for a in cl['artists']]
        matched_Seed = [disp for ck, disp in cl_keys if ck in beloved_set]
        c_pts = sum(ak_score.get(ck, 0.0) for ck, _ in cl_keys if ck in beloved_set)
        if cl['id'] in pref_cluster_boost:
            c_pts += 6.5
        if c_pts > 1.5:
            cluster_scores.append((c_pts, cl['label'], cl['id']))
            seed_label = '、'.join(matched_Seed[:2]) if matched_Seed else cl['label']
            for ck, disp in cl_keys:
                if ck not in beloved_set and int(disliked_artists.get(ck, 0)) < 2 and ak_score.get(ck, 0.0) > -1.5:
                    boost = c_pts * 0.42
                    if boost > neighbor_scores.get(ck, (0.0, ''))[0]:
                        neighbor_scores[ck] = (boost, disp)
                        neighbor_reason[ck] = (
                            f'与你喜欢的 {seed_label} 同属{cl["label"]}'
                            if matched_Seed else f'契合你偏好的{cl["label"]}'
                        )

    cluster_scores.sort(key=lambda x: -x[0])
    ranked_neighbors = [
        (ck, disp, round(sc, 2), neighbor_reason.get(ck, '同频风格推荐'))
        for ck, (sc, disp) in sorted(neighbor_scores.items(), key=lambda kv: -kv[1][0])
    ]

    return {
        'beloved': ranked_beloved,          # [(ak, display_name, score, reason), ...]
        'neighbors': ranked_neighbors,      # [(ak, display_name, score, reason), ...]
        'inferred_styles': [x[1] for x in cluster_scores[:4]] or list(pref_styles[:3]) or ['全网口碑热歌'],
        'disliked_keys': disliked_keys,
        'disliked_artists': disliked_artists,
        'known_track_keys': known_track_keys,
        'recent_keys': recent_keys,
        'ak_score': ak_score,
        'ak_display': ak_display,
        'ak_reason': ak_reason,
    }


def _interleave_no_consecutive_artist(tracks: list) -> list:
    if len(tracks) <= 2:
        return tracks
    pool = list(tracks)
    out = []
    last_ak = ''
    while pool:
        pick_idx = 0
        for i, item in enumerate(pool):
            ak = _clean_artist_for_key(item.get('singers', ''))
            if not ak or ak != last_ak:
                pick_idx = i
                break
        chosen = pool.pop(pick_idx)
        out.append(chosen)
        last_ak = _clean_artist_for_key(chosen.get('singers', ''))
    return out


def build_daily_picks(
    charts_data: dict,
    favorite_tracks: list,
    history_tracks: list,
    seed_offset: int = 0,
    taste_profile: dict = None,
    target_count: int = 24,
    playlist_tracks: list = None,
    local_tracks: list = None,
    commented_tracks: list = None,
    mode: str = 'balanced',
    catalog_timeout: float = 2.0,
):
    today = datetime.now().strftime('%Y-%m-%d')
    mode = mode if mode in ('familiar', 'balanced', 'explore') else 'balanced'
    matrix = compute_user_taste_matrix(
        favorite_tracks=favorite_tracks,
        history_tracks=history_tracks,
        taste_profile=taste_profile,
        playlist_tracks=playlist_tracks,
        local_tracks=local_tracks,
        commented_tracks=commented_tracks,
    )
    disliked_keys = matrix['disliked_keys']
    disliked_artists = matrix['disliked_artists']
    recent_keys = matrix['recent_keys']
    known_keys = matrix['known_track_keys']

    def is_blocked(item):
        sname = item.get('song_name', '')
        singers = item.get('singers', '')
        if _is_junk_rec_variant(sname, singers, item.get('duration', '')):
            return True
        nk = item.get('norm_key') or make_norm_key(sname, singers)
        if nk in disliked_keys:
            return True
        ak = _clean_artist_for_key(singers)
        if ak and int(disliked_artists.get(ak, 0)) >= 2:
            return True
        return False

    top_all = [x for x in (charts_data.get('top100') or charts_data.get('top50') or []) if not is_blocked(x)]
    extra_pool = [x for x in (charts_data.get('extra_pool') or []) if not is_blocked(x)]
    chart_pool = top_all + extra_pool

    rng = random.Random(f'attune-daily-v33:{today}:{seed_offset}:{mode}')

    beloved = matrix['beloved']
    neighbors = matrix['neighbors']
    beloved_map = {ak: (disp, sc, rsn) for ak, disp, sc, rsn in beloved}
    neighbor_map = {ak: (disp, sc, rsn) for ak, disp, sc, rsn in neighbors}

    # Actively expand studio catalog for top beloved artists & top neighbor artists in parallel!
    seed_beloved = [disp for _, disp, _, _ in beloved[:8]]
    if len(seed_beloved) > 4:
        rot = seed_offset % max(1, len(seed_beloved) - 3)
        seed_beloved = seed_beloved[:2] + seed_beloved[2 + rot:2 + rot + 3]
    seed_neighbors = [disp for _, disp, _, _ in neighbors[:10]]
    if seed_neighbors:
        rng_nb = list(seed_neighbors)
        rng.shuffle(rng_nb)
        seed_neighbors = rng_nb[:5]

    artists_to_query = list(dict.fromkeys(seed_beloved + seed_neighbors))[:9]
    expanded_beloved = []
    expanded_neighbors = []

    batches, catalog_pending = _artist_batches(artists_to_query, catalog_timeout)
    for tracks in batches:
        for tr in tracks:
            if is_blocked(tr):
                continue
            ak = _clean_artist_for_key(tr.get('singers', ''))
            if ak in beloved_map:
                expanded_beloved.append(tr)
            elif ak in neighbor_map:
                expanded_neighbors.append(tr)

    for tr in chart_pool:
        ak = _clean_artist_for_key(tr.get('singers', ''))
        if ak in beloved_map:
            expanded_beloved.append(tr)
        elif ak in neighbor_map:
            expanded_neighbors.append(tr)

    if mode == 'familiar':
        q_beloved = int(round(target_count * 0.72))
        q_neighbor = target_count - q_beloved
        q_chart = 0
    elif mode == 'explore':
        q_beloved = int(round(target_count * 0.22))
        q_neighbor = int(round(target_count * 0.50))
        q_chart = target_count - q_beloved - q_neighbor
    else:  # balanced
        q_beloved = int(round(target_count * 0.46))
        q_neighbor = int(round(target_count * 0.34))
        q_chart = target_count - q_beloved - q_neighbor

    chosen_keys = set()
    chosen_artist_counts = {}
    bucket_beloved = []
    bucket_neighbor = []
    bucket_chart = []

    def _pick_into(dest, pool_items, quota, reason_resolver, max_per_artist=2, prefer_unheard=True):
        if quota <= 0 or not pool_items:
            return
        dedup = {}
        for it in pool_items:
            nk = it.get('norm_key') or make_norm_key(it.get('song_name', ''), it.get('singers', ''))
            if nk and nk not in dedup:
                dedup[nk] = it
        cands = list(dedup.values())
        rng.shuffle(cands)
        if prefer_unheard:
            cands.sort(key=lambda x: (
                2 if (x.get('norm_key') in recent_keys) else (1 if (x.get('norm_key') in known_keys and mode != 'familiar') else 0),
                -float(beloved_map.get(_clean_artist_for_key(x.get('singers', '')), ('', 0.0, ''))[1]),
            ))
        picked = 0
        for item in cands:
            if picked >= quota:
                break
            nk = item.get('norm_key') or make_norm_key(item.get('song_name', ''), item.get('singers', ''))
            ak = _clean_artist_for_key(item.get('singers', ''))
            if not nk or nk in chosen_keys:
                continue
            if ak and chosen_artist_counts.get(ak, 0) >= max_per_artist:
                continue
            entry = dict(item)
            entry['norm_key'] = nk
            entry['recommend_reason'] = reason_resolver(entry, ak)
            dest.append(entry)
            chosen_keys.add(nk)
            if ak:
                chosen_artist_counts[ak] = chosen_artist_counts.get(ak, 0) + 1
            picked += 1

    _pick_into(
        bucket_beloved, expanded_beloved, q_beloved,
        lambda x, ak: beloved_map.get(ak, ('', 0, f'因为你常听 {x.get("singers","").split("/")[0].strip()}'))[2],
        max_per_artist=3 if mode == 'familiar' else 2,
    )
    _pick_into(
        bucket_neighbor, expanded_neighbors, q_neighbor + max(0, q_beloved - len(bucket_beloved)),
        lambda x, ak: neighbor_map.get(ak, ('', 0, '同频风格知音推荐'))[2],
        max_per_artist=1 if mode == 'explore' else 2,
    )

    rem_needed = target_count - len(bucket_beloved) - len(bucket_neighbor)
    if rem_needed > 0:
        quality_chart = [x for x in top_all if x.get('platform_count', 1) >= 2] + top_all
        _pick_into(
            bucket_chart, quality_chart, rem_needed,
            lambda x, ak: (
                f'{x["platform_count"]} 个平台上榜'
                if x.get('platform_count', 0) >= 2 else '全网口碑精选'
            ),
            max_per_artist=1,
        )

    # Smoothly weave beloved + neighbor + discovery tracks
    merged = []
    bi, ni, ci = 0, 0, 0
    while bi < len(bucket_beloved) or ni < len(bucket_neighbor) or ci < len(bucket_chart):
        if bi < len(bucket_beloved):
            merged.append(bucket_beloved[bi]); bi += 1
        if ni < len(bucket_neighbor):
            merged.append(bucket_neighbor[ni]); ni += 1
        if bi < len(bucket_beloved) and mode != 'explore':
            merged.append(bucket_beloved[bi]); bi += 1
        if ci < len(bucket_chart):
            merged.append(bucket_chart[ci]); ci += 1

    if len(merged) < target_count:
        _pick_into(merged, chart_pool, target_count - len(merged), lambda x, ak: '今日知音甄选', max_per_artist=2)

    chosen = _interleave_no_consecutive_artist(merged)[:target_count]

    # Build "岁月拾遗 · 久违重温" (Rediscover gems from user's own Downloads / Favorites / Playlists not played recently!)
    rediscover_pool = []
    seen_redisc = set()
    for src_label, coll in (
        ('已下载珍藏', local_tracks or []),
        ('我喜欢的音乐', favorite_tracks or []),
        ('自建歌单记忆', playlist_tracks or []),
    ):
        for t in coll:
            sname = (t.get('song_name') or '').strip()
            singers = (t.get('singers') or '').strip()
            if not sname or _is_junk_rec_variant(sname, singers, t.get('duration', '')):
                continue
            nk = make_norm_key(sname, singers)
            if nk in seen_redisc or nk in recent_keys or nk in disliked_keys:
                continue
            seen_redisc.add(nk)
            item = dict(t)
            item['rediscover_tag'] = src_label
            rediscover_pool.append(item)
    rng.shuffle(rediscover_pool)
    rediscover = _interleave_no_consecutive_artist(rediscover_pool)[:6]

    return {
        'date': today,
        'catalog_pending': catalog_pending,
        'seed': seed_offset,
        'mode': mode,
        'count': len(chosen),
        'has_personalization': bool(beloved),
        'taste_summary': {
            'top_artists': [disp for _, disp, _, _ in beloved[:5]],
            'neighbor_artists': [disp for _, disp, _, _ in neighbors[:4]],
            'inferred_styles': matrix['inferred_styles'],
            'library_signals': len(known_keys),
        },
        'rediscover': rediscover,
        'tracks': chosen,
    }


# ---------------------------------------------------------------------------
# smart search autocomplete (Pinyin / initials like "zjl" + live upstream + local)
# ---------------------------------------------------------------------------
PINYIN_ALIASES = {
    'zjl': '周杰伦', 'zhoujielun': '周杰伦', 'jay': '周杰伦',
    'cyx': '陈奕迅', 'chenyixun': '陈奕迅', 'eason': '陈奕迅',
    'ljj': '林俊杰', 'linjunjie': '林俊杰', 'jj': '林俊杰',
    'dzq': '邓紫棋', 'dengziqi': '邓紫棋', 'gem': '邓紫棋',
    'zs': '周深', 'zhoushen': '周深',
    'wyt': '五月天', 'wuyuetian': '五月天', 'mayday': '五月天',
    'syz': '孙燕姿', 'sunyanzi': '孙燕姿',
    'xs': '许嵩', 'xusong': '许嵩', 'vae': '许嵩',
    'xzq': '薛之谦', 'xuezhiqian': '薛之谦',
    'mby': '毛不易', 'maobuyi': '毛不易',
    'lrh': '李荣浩', 'lironghao': '李荣浩',
    'wf': '王菲', 'wangfei': '王菲',
    'zxy': '张学友', 'zhangxueyou': '张学友',
    'ldh': '刘德华', 'liudehua': '刘德华',
    'zgr': '张国荣', 'zhangguorong': '张国荣',
    'wlh': '王力宏', 'wanglihong': '王力宏',
    'tzh': '陶喆', 'taozhe': '陶喆',
    'fdt': '方大同', 'fangdatong': '方大同',
    'csw': '陈粒', 'cl': '陈粒', 'chenli': '陈粒',
    'zly': '赵雷', 'zl': '赵雷', 'zhaolei': '赵雷',
    'lzx': '李宗盛', 'lzs': '李宗盛',
    'ps': '朴树', 'pushu': '朴树',
    'wubai': '伍佰', 'wb': '伍佰',
    'cym': '蔡依林', 'cyl': '蔡依林',
    'lj': '林忆莲', 'lyx': '李健', 'ljian': '李健',
    'wy': '王源', 'yqx': '易烊千玺', 'wjk': '王俊凯',
    'ts': 'Taylor Swift', 'tay': 'Taylor Swift', 'taylor': 'Taylor Swift',
    'adele': 'Adele', 'ed': 'Ed Sheeran', 'bruno': 'Bruno Mars',
    'coldplay': 'Coldplay', 'cp': 'Coldplay', 'yoasobi': 'YOASOBI', 'radwimps': 'RADWIMPS',
    'qt': '晴天 周杰伦', 'qhc': '青花瓷 周杰伦', 'qx': '七里香 周杰伦', 'qlx': '七里香 周杰伦',
    'yq': '夜曲 周杰伦', 'gyx': '孤勇者 陈奕迅', 'gyz': '孤勇者 陈奕迅',
    'fj': '富士山下 陈奕迅', 'fssx': '富士山下 陈奕迅', 'sn': '十年 陈奕迅',
    'hktk': '海阔天空 Beyond', 'ghsy': '光辉岁月 Beyond', 'pfdzl': '平凡之路 朴树',
    'cd': '成都 赵雷', 'xd': '小幸运 田馥甄', 'xxy': '小幸运 田馥甄',
}


def suggest_search_terms(raw_query: str, local_tracks: list = None, chart_tracks: list = None):
    q = (raw_query or '').strip()
    if not q:
        return {'query': '', 'expanded': '', 'items': []}

    q_low = q.lower()
    expanded = PINYIN_ALIASES.get(q_low, '')
    if not expanded and len(q_low) >= 2:
        for k, v in PINYIN_ALIASES.items():
            if k.startswith(q_low):
                expanded = v
                break

    effective_q = expanded or q
    items = []
    seen = set()

    def push(kind, title, subtitle, query_val):
        key = f'{kind}:{title.lower()}'
        if not title or key in seen:
            return
        seen.add(key)
        items.append({'type': kind, 'title': title, 'subtitle': subtitle, 'query': query_val})

    if expanded and expanded.lower() != q_low:
        push('artist' if ' ' not in expanded else 'song', expanded, f'智能拼音联想 ({q})', expanded)

    # Fast local match against charts & user's library (0ms)
    needle = effective_q.lower()
    for t in (local_tracks or []) + (chart_tracks or []):
        name = (t.get('song_name') or '').strip()
        artist = (t.get('singers') or '').strip()
        if not name:
            continue
        if needle in name.lower() or needle in artist.lower():
            push('song', name, artist, f'{name} {artist.split("/")[0].strip()}'.strip())
            if len(items) >= 5:
                break

    # Live NetEase suggest API (supports Chinese, Pinyin, initials, Traditional, albums, artists)
    try:
        r = requests.get(
            'https://music.163.com/api/search/suggest/web',
            params={'s': effective_q, 'limit': 6},
            headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
            timeout=1.4,
            verify=False,
        )
        res = (r.json() or {}).get('result') or {}
        for ar in (res.get('artists') or [])[:3]:
            name = (ar.get('name') or '').strip()
            if name:
                push('artist', name, '歌手', name)
        for s in (res.get('songs') or [])[:5]:
            name = (s.get('name') or '').strip()
            artists = ' / '.join(a.get('name', '') for a in (s.get('artists') or []) if a.get('name'))
            if name:
                push('song', name, artists or '单曲', f'{name} {artists.split("/")[0].strip()}'.strip())
        for al in (res.get('albums') or [])[:2]:
            name = (al.get('name') or '').strip()
            ar = (al.get('artist') or {}).get('name', '')
            if name:
                push('album', name, f'专辑 · {ar}' if ar else '专辑', f'{name} {ar}'.strip())
    except Exception:
        pass

    return {'query': q, 'expanded': expanded, 'items': items[:10]}


# ---------------------------------------------------------------------------
# fast external playlist metadata fetchers (< 1.5s for 100+ songs!)
# ---------------------------------------------------------------------------
_SODA_LUNA_HEADERS = {
    'User-Agent': 'LunaPC/3.4.0(388267242)',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Luna-Background-Type': 'foreground',
    'X-Luna-Is-Background-Req': '0',
    'X-Luna-Is-Local-User': '1',
    'Accept-Encoding': 'gzip, deflate',
}


def _clean_meta_text(val) -> str:
    s = str(val or '')
    if '\\u' in s or '&' in s:
        s = (
            s.replace('\\u0026', '&')
             .replace('\\u0027', "'")
             .replace('&amp;', '&')
             .replace('&quot;', '"')
             .replace('&#39;', "'")
             .replace('&nbsp;', ' ')
        )
    return s.strip()


def _resolve_redirect_url(url: str) -> str:
    try:
        r = requests.head(url, headers=DEFAULT_HEADERS, allow_redirects=True, timeout=10, verify=False)
        if r.url and r.url != url:
            return r.url
    except Exception:
        pass
    try:
        with requests.get(url, headers=DEFAULT_HEADERS, allow_redirects=True, stream=True, timeout=10, verify=False) as r:
            return r.url
    except Exception:
        return url


def _soda_cover(cover):
    if not isinstance(cover, dict):
        return ''
    base = next(iter(cover.get('urls') or []), '')
    uri = str(cover.get('uri') or '')
    if not re.fullmatch(r'https://[\w.-]+\.douyinpic\.com/img/', base) or not re.fullmatch(r'[\w/-]+', uri):
        return ''
    template = str(cover.get('template_prefix') or '')
    if uri.startswith('tos-cn-i-') and re.fullmatch(r'tplv-[\w-]{1,50}', template):
        return f'{base}{uri}~{template}-image.image'
    return f'{base}{uri}~c5_300x300.jpg'


def _fast_soda_playlist(final_url: str):
    q = parse_qs(urlparse(final_url).query)
    pl_id = (q.get('playlist_id') or q.get('id') or [None])[0]
    if not pl_id:
        m = re.search(r'(?:playlist|album)[_/=?-]+(\d{8,})', final_url)
        pl_id = m.group(1) if m else None
    if not pl_id:
        seg = urlparse(final_url).path.strip('/').split('/')[-1].removesuffix('.html').removesuffix('.htm')
        if seg.isdigit() and len(seg) >= 8:
            pl_id = seg
    # Fallback: fetch the share page HTML to extract playlist_id / track_id if redirected to SPA
    page_html = ''
    if not pl_id:
        try:
            pr = requests.get(final_url, headers={'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15'}, timeout=10, verify=False)
            page_html = pr.text or ''
            pm = re.search(r'playlist_id["\']?\s*[:=]\s*["\']?(\d{8,})', page_html)
            if pm:
                pl_id = pm.group(1)
        except Exception:
            pass
    if not pl_id:
        return None

    tracks = []
    seen = set()
    pl_name = ''
    pl_cover = ''
    cursor = '0'
    page_size = 20  # Official Qishui LunaPC page size (cnt=50 gets rejected on some playlists!)
    for _ in range(40):  # up to 800 songs fast
        d = None
        for host in ('https://api.qishui.com', 'https://beta-luna.douyin.com'):
            try:
                r = requests.get(
                    f'{host}/luna/pc/playlist/detail',
                    params={'playlist_id': pl_id, 'cursor': str(cursor), 'cnt': str(page_size), 'aid': '386088', 'device_platform': 'web', 'channel': 'pc_web'},
                    headers=_SODA_LUNA_HEADERS, timeout=10, allow_redirects=False,
                )
                if r.status_code == 200:
                    jd = r.json()
                    if jd.get('media_resources') or jd.get('playlist'):
                        d = jd
                        break
            except Exception:
                continue
        if not d:
            break
        pl_info = d.get('playlist') or {}
        if not pl_name:
            pl_name = _clean_meta_text(pl_info.get('title')) or f'汽水歌单 {pl_id}'
            pl_cover = _soda_cover(pl_info.get('url_cover'))
        items = d.get('media_resources') or d.get('tracks') or []
        if not items:
            break
        added = 0
        for item in items:
            if not isinstance(item, dict):
                continue
            ent = item.get('entity') or {}
            t = (ent.get('track_wrapper') or {}).get('track') or ent.get('track') or item.get('track') or item
            if not isinstance(t, dict):
                continue
            tid = str(t.get('id') or item.get('id') or '')
            name = _clean_meta_text(t.get('name'))
            if not name or (tid and tid in seen):
                continue
            if tid:
                seen.add(tid)
            singers = ' / '.join(_clean_meta_text(a.get('name')) for a in (t.get('artists') or []) if isinstance(a, dict) and a.get('name')) or '未知艺人'
            alb = t.get('album') or {}
            cover = _soda_cover(alb.get('url_cover'))
            dur_s = int(round(float(t.get('duration') or 0) / 1000.0))
            tracks.append({
                'track_id': f'SodaMusicClient:{tid or make_norm_key(name, singers)}',
                'identifier': tid,
                'source_id': 'SodaMusicClient',
                'source': '汽水',
                'source_label': '汽水音乐',
                'song_name': name,
                'singers': singers,
                'album': _clean_meta_text(alb.get('name')),
                'duration_sec': dur_s,
                'duration': fmt_duration_sec(dur_s),
                'cover_url': cover,
                'ext': '',
                'file_size': '',
                'lossless': False,
                'has_lyric': True,
                'needs_resolve': True,
            })
            added += 1
        total_cnt = int(pl_info.get('count_tracks') or 0)
        next_c = d.get('next_cursor')
        if next_c is not None and str(next_c) != str(cursor) and str(next_c) != '':
            cursor = str(next_c)
        else:
            cursor = str(len(tracks))
        if added == 0 or (total_cnt > 0 and len(tracks) >= total_cnt) or d.get('has_more') is False:
            break

    if not tracks:
        return None
    return {
        'fast': True,
        'source': 'SodaMusicClient',
        'source_label': '汽水音乐',
        'playlist_name': pl_name or f'汽水歌单 {pl_id}',
        'cover_url': pl_cover,
        'tracks': tracks,
    }


def _fast_netease_playlist(final_url: str):
    pl_id = None
    frag_q = parse_qs(urlparse(urlparse(final_url).fragment).query)
    if frag_q.get('id'):
        pl_id = frag_q['id'][0]
    if not pl_id:
        q = parse_qs(urlparse(final_url).query)
        if q.get('id'):
            pl_id = q['id'][0]
    if not pl_id:
        m = re.search(r'/playlist/(\d+)', final_url)
        pl_id = m.group(1) if m else None
    if not pl_id:
        return None

    r = requests.post(
        'https://music.163.com/api/v6/playlist/detail',
        data={'id': pl_id, 'n': 1000},
        headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
        timeout=12, verify=False,
    )
    pl = (r.json().get('playlist') or {})
    pl_name = _clean_meta_text(pl.get('name')) or f'网易云歌单 {pl_id}'
    pl_cover = pl.get('coverImgUrl') or ''
    raw_tracks = pl.get('tracks') or []
    track_ids = [str(x.get('id')) for x in (pl.get('trackIds') or []) if x.get('id')][:1000]

    by_id = {}
    for t in raw_tracks:
        tid = str(t.get('id') or '')
        if tid:
            by_id[tid] = t

    # Batch-fetch ALL remaining tracks up to 1,000 concurrently in chunks of 100!
    missing = [tid for tid in track_ids if tid not in by_id]
    if missing:
        chunks = [missing[i:i + 100] for i in range(0, len(missing), 100)]

        def _fetch_chunk(chunk):
            try:
                c_param = json.dumps([{'id': int(i)} for i in chunk])
                r2 = requests.post(
                    'https://music.163.com/api/v3/song/detail',
                    data={'c': c_param},
                    headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
                    timeout=12, verify=False,
                )
                return r2.json().get('songs') or []
            except Exception:
                return []

        with ThreadPoolExecutor(max_workers=min(5, len(chunks))) as ex:
            for batch in ex.map(_fetch_chunk, chunks):
                for s in batch:
                    sid = str(s.get('id') or '')
                    if sid:
                        by_id[sid] = s

    # Strictly preserve original playlist track ordering!
    ordered_raw = []
    used = set()
    for tid in track_ids:
        t = by_id.get(tid)
        if t and tid not in used:
            ordered_raw.append(t)
            used.add(tid)
    for t in raw_tracks:
        tid = str(t.get('id') or '')
        if tid and tid not in used:
            ordered_raw.append(t)
            used.add(tid)

    tracks = []
    seen = set()
    for t in ordered_raw:
        tid = str(t.get('id') or '')
        name = _clean_meta_text(t.get('name'))
        if not name or (tid and tid in seen):
            continue
        if tid:
            seen.add(tid)
        singers = ' / '.join(_clean_meta_text(a.get('name')) for a in (t.get('ar') or []) if a.get('name')) or '未知艺人'
        al = t.get('al') or {}
        dur_s = int(round(float(t.get('dt') or 0) / 1000.0))
        tracks.append({
            'track_id': f'NeteaseMusicClient:{tid or make_norm_key(name, singers)}',
            'identifier': tid,
            'source_id': 'NeteaseMusicClient',
            'source': '网易云',
            'source_label': '网易云音乐',
            'song_name': name,
            'singers': singers,
            'album': _clean_meta_text(al.get('name')),
            'duration_sec': dur_s,
            'duration': fmt_duration_sec(dur_s),
            'cover_url': al.get('picUrl') or '',
            'ext': '',
            'file_size': '',
            'lossless': False,
            'has_lyric': True,
            'needs_resolve': True,
        })
    return {
        'fast': True,
        'source': 'NeteaseMusicClient',
        'source_label': '网易云音乐',
        'playlist_name': pl_name,
        'cover_url': pl_cover,
        'tracks': tracks,
    }


def _fast_qq_playlist(final_url: str):
    q = parse_qs(urlparse(final_url).query)
    pl_id = (q.get('id') or q.get('disstid') or q.get('tid') or [None])[0]
    if not pl_id:
        m = re.search(r'/(?:playlist|taoge|details)/(\d+)', final_url)
        pl_id = m.group(1) if m else None
    if not pl_id:
        frag_q = parse_qs(urlparse(urlparse(final_url).fragment).query)
        pl_id = (frag_q.get('id') or frag_q.get('disstid') or [None])[0]
    if not pl_id or not str(pl_id).isdigit():
        return None

    pl_name = ''
    pl_cover = ''
    tracks = []
    seen = set()

    def _qq_parse_song(t):
        name = _clean_meta_text(t.get('title') or t.get('name') or t.get('songname'))
        if not name:
            return None
        mid = str(t.get('mid') or t.get('songmid') or '').strip()
        sid = str(t.get('id') or t.get('songid') or '').strip()
        tid = mid or sid
        singers = ' / '.join(_clean_meta_text(s.get('name')) for s in (t.get('singer') or []) if s.get('name')) or '未知艺人'
        alb = t.get('album') or {}
        alb_mid = alb.get('mid') or t.get('albummid') or ''
        alb_name = _clean_meta_text(alb.get('name') or alb.get('title') or t.get('albumname'))
        cover = f'https://y.qq.com/music/photo_new/T002R300x300M000{alb_mid}.jpg' if alb_mid else ''
        dur_s = int(t.get('interval') or 0)
        return {
            'track_id': f'QQMusicClient:{tid or make_norm_key(name, singers)}',
            'identifier': tid,
            'qq_song_id': sid,
            'source_id': 'QQMusicClient',
            'source': 'QQ',
            'source_label': 'QQ音乐',
            'song_name': name,
            'singers': singers,
            'album': alb_name,
            'duration_sec': dur_s,
            'duration': fmt_duration_sec(dur_s),
            'cover_url': cover,
            'ext': '',
            'file_size': '',
            'lossless': False,
            'has_lyric': True,
            'needs_resolve': True,
        }

    # Primary: Official QQ musicu.fcg uniform_get_Dissinfo with FULL dynamic pagination!
    # Note: QQ server caps each response to 30 songs even when song_num=100, so we
    # measure `step = len(page0)` and fetch ALL remaining offsets up to 1,000 concurrently!
    def _fetch_qq_page(begin, num=60, with_meta=False):
        payload = {
            'req_0': {
                'module': 'music.srfDissInfo.aiDissInfo',
                'method': 'uniform_get_Dissinfo',
                'param': {
                    'disstid': int(pl_id), 'userinfo': 1 if with_meta else 0,
                    'tag': 1 if with_meta else 0, 'orderlist': 1,
                    'song_begin': int(begin), 'song_num': int(num),
                    'onlysonglist': 0 if with_meta else 1, 'ctx': 1,
                },
            }
        }
        r = requests.post(
            'https://u.y.qq.com/cgi-bin/musicu.fcg',
            json=payload,
            headers={**DEFAULT_HEADERS, 'Referer': 'https://y.qq.com/'},
            timeout=10, verify=False,
        )
        return ((r.json() or {}).get('req_0') or {}).get('data') or {}

    try:
        d0 = _fetch_qq_page(0, num=60, with_meta=True)
        di = d0.get('dirinfo') or {}
        pl_name = _clean_meta_text(di.get('title'))
        pl_cover = str(di.get('picurl') or di.get('picurl2') or '').strip()
        sl0 = d0.get('songlist') or []
        total_songs = int(d0.get('total_song_num') or di.get('songnum') or len(sl0))
        all_raw = list(sl0)

        if sl0 and total_songs > len(sl0):
            step = max(1, len(sl0))
            cap = min(total_songs, 1000)
            offsets = list(range(step, cap, step))
            if offsets:
                def _pull_off(off):
                    try:
                        return (_fetch_qq_page(off, num=step, with_meta=False).get('songlist') or [])
                    except Exception:
                        return []

                with ThreadPoolExecutor(max_workers=min(6, len(offsets))) as ex:
                    for page_sl in ex.map(_pull_off, offsets):
                        if page_sl:
                            all_raw.extend(page_sl)

        for t in all_raw:
            rec = _qq_parse_song(t)
            if not rec:
                continue
            key = rec['identifier'] or make_norm_key(rec['song_name'], rec['singers'])
            if key in seen:
                continue
            seen.add(key)
            tracks.append(rec)
    except Exception:
        pass

    # Secondary fallback: legacy qzone endpoint (returns full list up to 1,000 when available)
    if not tracks:
        try:
            r = requests.get(
                'https://c.y.qq.com/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg',
                params={'type': 1, 'json': 1, 'utf8': 1, 'onlysong': 0, 'disstid': pl_id, 'format': 'json'},
                headers={**DEFAULT_HEADERS, 'Referer': 'https://y.qq.com/'},
                timeout=10, verify=False,
            )
            cd = (r.json().get('cdlist') or [{}])[0]
            pl_name = pl_name or _clean_meta_text(cd.get('dissname')) or f'QQ歌单 {pl_id}'
            pl_cover = pl_cover or cd.get('logo') or ''
            for t in (cd.get('songlist') or [])[:1000]:
                rec = _qq_parse_song(t)
                if not rec:
                    continue
                key = rec['identifier'] or make_norm_key(rec['song_name'], rec['singers'])
                if key in seen:
                    continue
                seen.add(key)
                tracks.append(rec)
        except Exception:
            pass

    if not tracks:
        return None
    return {
        'fast': True,
        'source': 'QQMusicClient',
        'source_label': 'QQ音乐',
        'playlist_name': pl_name or f'QQ歌单 {pl_id}',
        'cover_url': pl_cover,
        'tracks': tracks,
    }


def _fast_kuwo_playlist(final_url: str):
    q = parse_qs(urlparse(final_url).query)
    pl_id = (q.get('id') or q.get('pid') or [None])[0]
    if not pl_id:
        m = re.search(r'/playlist_detail/(\d+)', final_url)
        pl_id = m.group(1) if m else None
    if not pl_id:
        return None

    def _fetch_kw_page(page):
        r = requests.get(
            f'https://m.kuwo.cn/newh5app/wapi/api/www/playlist/playListInfo?pid={pl_id}&pn={page}&rn=100',
            headers={**DEFAULT_HEADERS, 'Referer': 'https://www.kuwo.cn/'},
            timeout=12, verify=False,
        )
        return r.json().get('data') or {}

    d1 = _fetch_kw_page(1)
    pl_name = _clean_meta_text(d1.get('name')) or f'酷我歌单 {pl_id}'
    pl_cover = d1.get('img') or ''
    all_raw = list(d1.get('musicList') or [])
    total = int(d1.get('total') or len(all_raw))
    if all_raw and total > len(all_raw):
        pages = list(range(2, min(11, (total + 99) // 100 + 1)))
        if pages:
            with ThreadPoolExecutor(max_workers=min(5, len(pages))) as ex:
                for dp in ex.map(lambda p: (_fetch_kw_page(p).get('musicList') or []), pages):
                    all_raw.extend(dp)

    tracks = []
    seen = set()
    for t in all_raw:
        name = _clean_meta_text(t.get('name'))
        if not name:
            continue
        tid = str(t.get('rid') or t.get('musicrid') or '').replace('MUSIC_', '')
        key = tid or make_norm_key(name, t.get('artist', ''))
        if key in seen:
            continue
        seen.add(key)
        dur_s = int(float(t.get('duration') or 0))
        tracks.append({
            'track_id': f'KuwoMusicClient:{tid or make_norm_key(name, t.get("artist", ""))}',
            'identifier': tid,
            'source_id': 'KuwoMusicClient',
            'source': '酷我',
            'source_label': '酷我音乐',
            'song_name': name,
            'singers': _clean_meta_text(t.get('artist')).replace('&', ' / ') or '未知艺人',
            'album': _clean_meta_text(t.get('album')),
            'duration_sec': dur_s,
            'duration': fmt_duration_sec(dur_s),
            'cover_url': t.get('pic') or t.get('albumpic') or '',
            'ext': '',
            'file_size': '',
            'lossless': False,
            'has_lyric': True,
            'needs_resolve': True,
        })
    return {
        'fast': True,
        'source': 'KuwoMusicClient',
        'source_label': '酷我音乐',
        'playlist_name': pl_name,
        'cover_url': pl_cover,
        'tracks': tracks,
    }


def _fast_migu_playlist(final_url: str):
    q = parse_qs(urlsplit(urlsplit(final_url).fragment).query)
    pl_id = (q.get('playlistId') or [None])[0]
    if not pl_id:
        q2 = parse_qs(urlparse(final_url).query)
        pl_id = (q2.get('playlistId') or q2.get('id') or [None])[0]
    if not pl_id:
        m = re.search(r'/playlist/(\d+)', final_url)
        pl_id = m.group(1) if m else None
    if not pl_id:
        return None

    tracks = []
    seen = set()
    for page in range(1, 17):
        r = requests.get(
            f'https://app.c.nf.migu.cn/MIGUM3.0/resource/playlist/song/v2.0?pageNo={page}&pageSize=50&playlistId={pl_id}',
            headers=DEFAULT_HEADERS, timeout=12, verify=False,
        )
        data = r.json().get('data') or {}
        sl = data.get('songList') or []
        if not sl:
            break
        for t in sl:
            name = _clean_meta_text(t.get('songName'))
            if not name:
                continue
            singers = _clean_meta_text(t.get('singer'))
            if not singers and isinstance(t.get('singerList'), list):
                singers = ' / '.join(_clean_meta_text(s.get('name')) for s in t['singerList'] if s.get('name'))
            singers = singers or '未知艺人'
            imgs = t.get('albumImgs') or []
            cover = imgs[0].get('img', '') if imgs and isinstance(imgs[0], dict) else ''
            tid = str(t.get('copyrightId') or t.get('songId') or '')
            key = tid or make_norm_key(name, singers)
            if key in seen:
                continue
            seen.add(key)
            dur_s = int(float(t.get('length') or 0))
            tracks.append({
                'track_id': f'MiguMusicClient:{tid or make_norm_key(name, singers)}',
                'identifier': tid,
                'source_id': 'MiguMusicClient',
                'source': '咪咕',
                'source_label': '咪咕音乐',
                'song_name': name,
                'singers': singers,
                'album': _clean_meta_text(t.get('album')),
                'duration_sec': dur_s,
                'duration': fmt_duration_sec(dur_s),
                'cover_url': cover,
                'ext': '',
                'file_size': '',
                'lossless': False,
                'has_lyric': True,
                'needs_resolve': True,
            })
        if len(tracks) >= int(data.get('totalCount') or 0):
            break
    return {
        'fast': True,
        'source': 'MiguMusicClient',
        'source_label': '咪咕音乐',
        'playlist_name': f'咪咕歌单 {pl_id}',
        'cover_url': tracks[0]['cover_url'] if tracks else '',
        'tracks': tracks,
    }


def _fast_kugou_playlist(final_url: str):
    m = re.search(r'/single/(\d+)', final_url)
    pl_id = m.group(1) if m else None
    if not pl_id:
        q = parse_qs(urlparse(final_url).query)
        pl_id = (q.get('specialid') or q.get('id') or [None])[0]
    if not pl_id:
        return None

    tracks = []
    seen = set()
    for page in range(1, 17):
        r = requests.get(
            f'http://mobilecdn.kugou.com/api/v3/special/song?specialid={pl_id}&page={page}&pagesize=50&plat=2&version=9108',
            headers=DEFAULT_HEADERS, timeout=12, verify=False,
        )
        data = r.json().get('data') or {}
        sl = data.get('info') or []
        if not sl:
            break
        for t in sl:
            song_name, singers = _parse_kugou_filename(_clean_meta_text(t.get('filename')))
            if not song_name:
                continue
            tid = str(t.get('hash') or '')
            key = tid or make_norm_key(song_name, singers)
            if key in seen:
                continue
            seen.add(key)
            dur_s = int(float(t.get('duration') or 0))
            tracks.append({
                'track_id': f'KugouMusicClient:{tid or make_norm_key(song_name, singers)}',
                'identifier': tid,
                'source_id': 'KugouMusicClient',
                'source': '酷狗',
                'source_label': '酷狗音乐',
                'song_name': song_name,
                'singers': singers,
                'album': _clean_meta_text(t.get('remark')),
                'duration_sec': dur_s,
                'duration': fmt_duration_sec(dur_s),
                'cover_url': '',
                'ext': '',
                'file_size': '',
                'lossless': False,
                'has_lyric': True,
                'needs_resolve': True,
            })
        if len(tracks) >= int(data.get('total') or 0):
            break
    return {
        'fast': True,
        'source': 'KugouMusicClient',
        'source_label': '酷狗音乐',
        'playlist_name': f'酷狗歌单 {pl_id}',
        'cover_url': '',
        'tracks': tracks,
    }


def _fast_deezer_playlist(final_url: str):
    m = re.search(r'/playlist/(\d+)', final_url)
    pl_id = m.group(1) if m else None
    if not pl_id:
        return None
    pl_name = f'Deezer 歌单 {pl_id}'
    pl_cover = ''
    raw_tracks = []
    try:
        r = requests.get(f'https://api.deezer.com/playlist/{pl_id}', headers=DEFAULT_HEADERS, timeout=10, verify=False)
        jd = r.json() or {}
        if jd.get('title'):
            pl_name = jd['title']
        pl_cover = jd.get('picture_medium') or jd.get('picture_big') or ''
        raw_tracks = ((jd.get('tracks') or {}).get('data')) or []
    except Exception:
        pass
    if len(raw_tracks) < 40:
        try:
            r2 = requests.get(f'https://api.deezer.com/playlist/{pl_id}/tracks', params={'limit': 100}, headers=DEFAULT_HEADERS, timeout=10, verify=False)
            extra = (r2.json() or {}).get('data') or []
            if len(extra) > len(raw_tracks):
                raw_tracks = extra
        except Exception:
            pass
    tracks = []
    seen = set()
    for t in raw_tracks[:120]:
        name = (t.get('title_short') or t.get('title') or '').strip()
        if not name:
            continue
        artist = ((t.get('artist') or {}).get('name') or '').strip() or 'Unknown Artist'
        tid = str(t.get('id') or '')
        if tid and tid in seen:
            continue
        if tid:
            seen.add(tid)
        alb = t.get('album') or {}
        tracks.append({
            'track_id': f'DeezerMusicClient:{tid or make_norm_key(name, artist)}',
            'identifier': tid,
            'source_id': 'DeezerMusicClient',
            'source': 'Deezer',
            'source_label': '海外 · Deezer',
            'song_name': name,
            'singers': artist,
            'album': alb.get('title') or '',
            'duration': fmt_duration_sec(t.get('duration') or 0),
            'cover_url': alb.get('cover_medium') or alb.get('cover_big') or pl_cover,
            'ext': '',
            'file_size': '',
            'lossless': False,
            'has_lyric': True,
            'needs_resolve': True,
        })
    if not tracks:
        return None
    return {
        'fast': True,
        'source': 'DeezerMusicClient',
        'source_label': '海外 · Deezer',
        'playlist_name': pl_name,
        'cover_url': pl_cover,
        'tracks': tracks,
    }


def _fast_audius_playlist(final_url: str):
    m = re.search(r'/playlists/([A-Za-z0-9_-]+)', final_url)
    pl_id = m.group(1) if m else None
    if not pl_id:
        return None
    pl_name = f'Audius 歌单 {pl_id}'
    pl_cover = ''
    try:
        rm = requests.get(f'https://discoveryprovider.audius.co/v1/playlists/{pl_id}', headers=DEFAULT_HEADERS, timeout=8, verify=False)
        arr = (rm.json() or {}).get('data') or []
        if isinstance(arr, list) and arr:
            meta = arr[0]
            pl_name = meta.get('playlist_name') or pl_name
            art = meta.get('artwork') or {}
            pl_cover = art.get('480x480') or art.get('150x150') or ''
    except Exception:
        pass
    r = requests.get(f'https://discoveryprovider.audius.co/v1/playlists/{pl_id}/tracks', headers=DEFAULT_HEADERS, timeout=10, verify=False)
    items = (r.json() or {}).get('data') or []
    tracks = []
    seen = set()
    for t in items[:100]:
        name = (t.get('title') or '').strip()
        if not name:
            continue
        artist = ((t.get('user') or {}).get('name') or '').strip() or 'Indie Artist'
        tid = str(t.get('id') or '')
        if tid and tid in seen:
            continue
        if tid:
            seen.add(tid)
        art = t.get('artwork') or {}
        tracks.append({
            'track_id': f'AudiusMusicClient:{tid or make_norm_key(name, artist)}',
            'identifier': tid,
            'source_id': 'AudiusMusicClient',
            'source': 'Audius',
            'source_label': '海外 · Audius',
            'song_name': name,
            'singers': artist,
            'album': t.get('genre') or '',
            'duration': fmt_duration_sec(t.get('duration') or 0),
            'cover_url': art.get('480x480') or art.get('150x150') or pl_cover,
            'ext': '',
            'file_size': '',
            'lossless': False,
            'has_lyric': True,
            'needs_resolve': True,
        })
    if not tracks:
        return None
    return {
        'fast': True,
        'source': 'AudiusMusicClient',
        'source_label': '海外 · Audius',
        'playlist_name': pl_name,
        'cover_url': pl_cover,
        'tracks': tracks,
    }


FAST_PLAYLIST_FETCHERS = {
    'SodaMusicClient':    _fast_soda_playlist,
    'NeteaseMusicClient': _fast_netease_playlist,
    'QQMusicClient':      _fast_qq_playlist,
    'KuwoMusicClient':    _fast_kuwo_playlist,
    'MiguMusicClient':    _fast_migu_playlist,
    'KugouMusicClient':   _fast_kugou_playlist,
    'DeezerMusicClient':  _fast_deezer_playlist,
    'AudiusMusicClient':  _fast_audius_playlist,
}


def fast_fetch_playlist(raw_input: str, source_hint: str = 'auto', detect_fn=None):
    url = extract_url_from_text(raw_input)
    if not url.startswith('http'):
        return None, url, source_hint
    final_url = url if re.search(r'(deezer\.com/playlist/|audius\.co/playlists/|music\.163\.com/#/playlist|y\.qq\.com/n/ryqq/playlist|kugou\.com/yy/special|kuwo\.cn/playlist_detail|music\.migu\.cn/v3/music/playlist)', url, re.I) else _resolve_redirect_url(url)
    source = source_hint if (source_hint and source_hint != 'auto') else None
    if not source and detect_fn:
        source = detect_fn(final_url) or detect_fn(url)
    if not source:
        low_u = final_url.lower()
        if 'qq.com' in low_u:
            source = 'QQMusicClient'
        elif '163.com' in low_u:
            source = 'NeteaseMusicClient'
        elif 'qishui.com' in low_u or 'douyin.com' in low_u:
            source = 'SodaMusicClient'
        elif 'kugou.com' in low_u:
            source = 'KugouMusicClient'
        elif 'kuwo.cn' in low_u:
            source = 'KuwoMusicClient'
        elif 'deezer.com' in low_u:
            source = 'DeezerMusicClient'
        elif 'audius.co' in low_u:
            source = 'AudiusMusicClient'
        elif 'migu.cn' in low_u:
            source = 'MiguMusicClient'
    fetcher = FAST_PLAYLIST_FETCHERS.get(source)
    if not fetcher:
        return None, final_url, source
    try:
        res = fetcher(final_url)
        if res and res.get('tracks'):
            return res, final_url, source
    except Exception:
        pass
    return None, final_url, source


# ---------------------------------------------------------------------------
# public playlist search & curated mood radios
# ---------------------------------------------------------------------------
def search_public_playlists(keyword: str, limit: int = 18, offset: int = 0):
    kw = (keyword or '').strip() or '华语精选'
    r = requests.post(
        'https://music.163.com/api/cloudsearch/pc',
        data={'s': kw, 'type': 1000, 'limit': limit, 'offset': max(0, int(offset))},
        headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
        timeout=10, verify=False,
    )
    pls = (r.json().get('result') or {}).get('playlists') or []
    out = []
    for p in pls:
        pid = p.get('id')
        if not pid:
            continue
        out.append({
            'id': f'ne_{pid}',
            'raw_id': str(pid),
            'name': p.get('name') or '',
            'cover_url': p.get('coverImgUrl') or '',
            'track_count': int(p.get('trackCount') or 0),
            'play_count': int(p.get('playCount') or 0),
            'creator': (p.get('creator') or {}).get('nickname') or '',
            'platform': 'netease',
            'source': 'NeteaseMusicClient',
            'source_label': '网易云',
            'url': f'https://music.163.com/#/playlist?id={pid}',
        })
    return out


MOOD_RADIOS = [
    {'id': 'chinese_classic', 'title': '华语经典', 'desc': '百听不厌的华语金曲', 'query': '华语经典怀旧',   'accent': '#3B7DDD'},
    {'id': 'focus_study',     'title': '专注学习', 'desc': '轻音乐与纯净伴读',   'query': '纯音乐 专注学习', 'accent': '#2B9CB2'},
    {'id': 'night_chill',     'title': '深夜治愈', 'desc': '温柔舒缓放松入眠',   'query': '深夜治愈 轻柔',   'accent': '#6361D6'},
    {'id': 'cantonese',       'title': '粤语金曲', 'desc': '港乐情怀与复古声浪', 'query': '粤语经典老歌',   'accent': '#A259C9'},
    {'id': 'workout',         'title': '运动燃脂', 'desc': '强节奏鼓点提神充能', 'query': '运动跑步 燃',     'accent': '#28A745'},
    {'id': 'global_pop',      'title': '欧美热单', 'desc': 'Billboard 流行精选', 'query': '欧美流行热歌',   'accent': '#D9820B'},
]


class RadioCoverCache:
    """Fetches and caches real editorial cover art for all 6 Mood Radios (7-day disk cache)."""

    def __init__(self, cache_file: str, ttl_sec: int = 7 * 86400):
        self._file = cache_file
        self._ttl = ttl_sec
        self._lock = threading.Lock()
        self._covers = self._load()
        self._refreshing = False

    def _load(self):
        if os.path.exists(self._file):
            try:
                with open(self._file, 'r', encoding='utf-8') as f:
                    d = json.load(f)
                    if isinstance(d, dict) and isinstance(d.get('covers'), dict):
                        return d
            except Exception:
                pass
        return {'updated_at': 0, 'covers': {}}

    def _save(self):
        try:
            tmp = self._file + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(self._covers, f, ensure_ascii=False, indent=2)
            os.replace(tmp, self._file)
        except Exception:
            pass

    def refresh_now(self):
        with self._lock:
            if self._refreshing:
                return
            self._refreshing = True
        try:
            def fetch_one(r):
                try:
                    pls = search_public_playlists(r['query'], limit=2)
                    for pl in pls:
                        u = (pl.get('cover_url') or '').strip()
                        if u.startswith('http'):
                            return r['id'], u
                except Exception:
                    pass
                return r['id'], ''

            updated = dict(self._covers.get('covers') or {})
            with ThreadPoolExecutor(max_workers=len(MOOD_RADIOS)) as pool:
                for rid, url in pool.map(fetch_one, MOOD_RADIOS):
                    if url:
                        updated[rid] = url
            if updated:
                with self._lock:
                    self._covers = {'updated_at': int(time.time()), 'covers': updated}
                    self._save()
        finally:
            with self._lock:
                self._refreshing = False

    def get_radios(self):
        out = []
        for r in MOOD_RADIOS:
            item = dict(r)
            item['cover_url'] = f'/static/assets/radios/{r["id"]}.jpg'
            out.append(item)
        return out


# ---------------------------------------------------------------------------
# Multi-Style / Era / Personalized Top 100 Chart Engine
# ---------------------------------------------------------------------------
CHART_CATEGORIES = [
    {'id': 'all',          'label': '综合热榜 Top 100', 'desc': '全网 6 大平台热歌、新歌、飙升与怀旧交叉加权排名前 100 首'},
    {'id': 'personalized', 'label': '猜你喜欢',         'desc': '根据你日常播放、喜欢收藏与品味偏好动态融合新歌与老歌'},
    {'id': 'new',          'label': '华语新歌',         'desc': '网易云新歌榜 + QQ 新歌榜 + 酷我新歌实时聚合'},
    {'id': 'classic',      'label': '经典老歌',         'desc': '华语黄金年代经典金曲与百听不厌的怀旧老歌'},
    {'id': 'soar',         'label': '抖音 · 飙升',      'desc': '全网热度飙升最快与短视频爆款热歌'},
    {'id': 'cantonese',    'label': '粤语金曲',         'desc': '港乐经典与粤语热门金曲榜'},
    {'id': 'western',      'label': '欧美流行',         'desc': 'Billboard、Apple 与各大平台欧美热单聚合'},
    {'id': 'jpkr',         'label': '日韩 · ACG',       'desc': '日语流行、K-Pop 与二次元动漫精选'},
    {'id': 'rap',          'label': '说唱 · 电音',      'desc': '中文说唱、Hip-Hop 与高能电子节奏'},
    {'id': 'folk',         'label': '民谣 · 独立',      'desc': '温柔民谣、独立音乐人与乐队精选'},
    {'id': 'healing',      'label': '治愈 · 纯音乐',    'desc': '轻音乐、钢琴伴读与深夜舒缓治愈旋律'},
]

_CAT_CHART_CACHE = {}
_CAT_CHART_LOCK = threading.Lock()


def _fetch_cat_chart_jobs(cat_id: str):
    if cat_id == 'new':
        return [
            ('netease_new', '网易云新歌', 1.15, lambda: _fetch_netease_chart('3779629', 'netease_new', '网易云新歌', 80, False)),
            ('qq_new',      'QQ新歌',     1.10, lambda: _fetch_qq_chart(27,             'qq_new',      'QQ新歌',     80, False)),
            ('kuwo_new',    '酷我新歌',   0.95, lambda: _fetch_kuwo_chart(17, 70)),
            ('kugou_new',   '酷狗新歌',   0.90, lambda: _fetch_kugou_chart(31308, 60)),
        ]
    if cat_id == 'classic':
        return [
            ('kuwo_old',    '酷我怀旧',   1.15, lambda: _fetch_kuwo_chart(26, 90)),
            ('kugou_old',   '酷狗老歌',   1.05, lambda: _fetch_kugou_chart(33160, 80)),
            ('netease_old', '网易云怀旧', 1.15, lambda: _fetch_netease_chart('5059642708', 'netease_old', '网易云怀旧', 80, False)),
            ('qq_old',      'QQ怀旧',     1.00, lambda: _fetch_qq_chart(36,              'qq_old',      'QQ流行经典', 60, False)),
        ]
    if cat_id == 'soar':
        return [
            ('netease_soar', '网易云飙升', 1.15, lambda: _fetch_netease_chart('19723756',   'netease_soar', '网易云飙升', 80, True)),
            ('qq_soar',      'QQ飙升',     1.15, lambda: _fetch_qq_chart(62,                'qq_soar',      'QQ飙升',     80, True)),
            ('netease_dy',   '抖音热歌',   1.10, lambda: _fetch_netease_chart('2250011882', 'netease_dy',   '抖音热歌',   80, True)),
            ('kuwo_dy',      '酷我抖音',   1.00, lambda: _fetch_kuwo_chart(158, 70)),
        ]
    if cat_id == 'cantonese':
        return [
            ('qq_hk',        'QQ香港榜',   1.15, lambda: _fetch_qq_chart(59,                'qq_hk',        'QQ粤语/港台', 80, False)),
            ('kugou_yue',    '酷狗粤语',   1.10, lambda: _fetch_kugou_chart(33165, 80)),
            ('netease_yue',  '网易云粤语', 1.15, lambda: _fetch_netease_chart('5059661515', 'netease_yue',  '网易云粤语',  80, False)),
        ]
    if cat_id == 'western':
        return [
            ('netease_us',   '网易云欧美', 1.15, lambda: _fetch_netease_chart('2809513713', 'netease_us',   '网易云欧美', 80, False)),
            ('qq_us',        'QQ欧美',     1.15, lambda: _fetch_qq_chart(3,                 'qq_us',        'QQ欧美',     80, False)),
            ('netease_bb',   'Billboard',  1.05, lambda: _fetch_netease_chart('60198',      'netease_bb',   'Billboard',  60, False)),
            ('kugou_us',     '酷狗欧美',   0.95, lambda: _fetch_kugou_chart(33162, 60)),
        ]
    if cat_id == 'jpkr':
        return [
            ('netease_acg',  '网易云ACG',  1.15, lambda: _fetch_netease_chart('71385702',   'netease_acg',  '网易云ACG',  70, False)),
            ('qq_jp',        'QQ日本',     1.10, lambda: _fetch_qq_chart(17,                'qq_jp',        'QQ日本',     60, False)),
            ('qq_kr',        'QQ韩国',     1.10, lambda: _fetch_qq_chart(16,                'qq_kr',        'QQ韩国',     60, False)),
            ('kugou_jp',     '酷狗日语',   0.95, lambda: _fetch_kugou_chart(33163, 60)),
        ]
    if cat_id == 'rap':
        return [
            ('netease_rap',  '网易云说唱', 1.15, lambda: _fetch_netease_chart('991319590',  'netease_rap',  '网易云说唱', 80, False)),
            ('qq_rap',       'QQ说唱',     1.10, lambda: _fetch_qq_chart(58,                'qq_rap',       'QQ说唱',     70, False)),
            ('netease_edm',  '网易云电音', 1.05, lambda: _fetch_netease_chart('1978921795', 'netease_edm',  '网易云电音', 70, False)),
        ]
    if cat_id == 'folk':
        return [
            ('netease_orig', '网易云原创', 1.15, lambda: _fetch_netease_chart('2884035',    'netease_orig', '网易云原创', 80, False)),
            ('netease_folk', '网易云民谣', 1.15, lambda: _fetch_netease_chart('5059661515', 'netease_folk', '民谣精选',   60, False)),
            ('qq_folk',      'QQ民谣',     1.05, lambda: _fetch_qq_chart(52,                'qq_folk',      'QQ原创/民谣', 60, False)),
        ]
    if cat_id == 'healing':
        return [
            ('netease_cls',  '古典轻音',   1.15, lambda: _fetch_netease_chart('71384707',   'netease_cls',  '古典/纯音',  80, False)),
            ('kuwo_pure',    '酷我纯音',   1.00, lambda: _fetch_kuwo_chart(145, 70)),
        ]
    return []


def _aggregate_custom_jobs(jobs, fallback_keyword: str = ''):
    raw_results, platform_stats = _collect_charts(jobs)
    order = {pid: i for i, (pid, *_rest) in enumerate(jobs)}
    grouped = {}
    for pid in sorted(raw_results, key=order.get):
        label, weight, items = raw_results[pid]
        base_platform = pid.split('_')[0]
        for item in items:
            key = make_norm_key(item['song_name'], item['singers'])
            rec = grouped.get(key)
            rank = item['rank']
            rank_pts = weight * max(0.15, 1.0 - (rank - 1) / 96.0)
            if rec is None:
                rec = {
                    'norm_key': key,
                    'track_id': f'chart:{key}',
                    'song_name': item['song_name'],
                    'singers': item['singers'],
                    'album': item.get('album') or '',
                    'duration': item.get('duration') or '',
                    'cover_url': item.get('cover_url') or '',
                    'source_id': item.get('source_id') or 'MiguMusicClient',
                    'identifier': item.get('identifier') or '',
                    'score': 0.0,
                    'soaring': bool(item.get('soaring')),
                    'platforms': [],
                    '_base_platforms': set(),
                }
                grouped[key] = rec
            else:
                _merge_chart_metadata(rec, item)
            rec['score'] += rank_pts
            if item.get('soaring'):
                rec['soaring'] = True
            rec['_base_platforms'].add(base_platform)
            rec['platforms'].append({
                'id': pid,
                'base': base_platform,
                'label': label,
                'rank': rank,
                'soaring': bool(item.get('soaring')),
            })

    # If a category returned fewer than 40 tracks, top up from high-quality public playlists of that style
    if len(grouped) < 40 and fallback_keyword:
        try:
            pls = search_public_playlists(fallback_keyword, limit=3)
            for pl in pls[:2]:
                res = _fast_netease_playlist(pl['url'])
                if not res:
                    continue
                for idx, t in enumerate((res.get('tracks') or [])[:60], 1):
                    key = make_norm_key(t['song_name'], t['singers'])
                    if key in grouped:
                        continue
                    grouped[key] = {
                        'norm_key': key,
                        'track_id': t.get('track_id') or f'chart:{key}',
                        'song_name': t['song_name'],
                        'singers': t['singers'],
                        'album': t.get('album') or '',
                        'duration': t.get('duration') or '',
                        'cover_url': t.get('cover_url') or '',
                        'source_id': t.get('source_id') or 'NeteaseMusicClient',
                        'identifier': t.get('identifier') or '',
                        'score': max(0.2, 0.9 - idx / 120.0),
                        'soaring': False,
                        'platforms': [{'id': 'pl', 'base': 'netease', 'label': pl.get('name', '精选')[:8], 'rank': idx, 'soaring': False}],
                        '_base_platforms': {'netease'},
                    }
                    if len(grouped) >= 100:
                        break
                if len(grouped) >= 100:
                    break
        except Exception:
            pass

    all_ranked = []
    for rec in grouped.values():
        pcount = len(rec['_base_platforms'])
        rec['score'] = round(rec['score'] + 0.68 * max(0, pcount - 1), 3)
        rec['platform_count'] = pcount
        rec['platforms'].sort(key=lambda p: p['rank'])
        del rec['_base_platforms']
        all_ranked.append(rec)

    all_ranked.sort(key=lambda r: (-r['score'], -r['platform_count'], r['platforms'][0]['rank']))
    max_score = all_ranked[0]['score'] if all_ranked else 1.0
    for idx, rec in enumerate(all_ranked[:100], 1):
        rec['rank'] = idx
        rec['heat'] = max(25, min(100, int(round(rec['score'] / max_score * 100))))
        rec['source'] = f'{rec["platform_count"]}平台同榜' if rec['platform_count'] > 1 else rec['platforms'][0]['label']
        rec['source_label'] = ' · '.join(f'{p["label"]} 第{p["rank"]}名' for p in rec['platforms'][:4])
        rec['ext'] = ''
        rec['file_size'] = ''
        rec['lossless'] = False
        rec['needs_resolve'] = True
    return all_ranked[:100], platform_stats, _platform_lists(raw_results, grouped)


_CAT_FALLBACK_KEYWORDS = {
    'classic': '华语经典老歌 百听不厌',
    'cantonese': '粤语经典金曲',
    'folk': '民谣 独立音乐精选',
    'healing': '治愈 轻音乐 纯音乐 钢琴',
    'jpkr': '日韩流行 ACG 动漫神曲',
    'rap': '中文说唱 Hip-Hop 电音',
    'western': '欧美经典热单 Billboard',
}


def get_category_charts(
    category: str,
    charts_data: dict,
    favorite_tracks: list = None,
    history_tracks: list = None,
    taste_profile: dict = None,
    force_refresh: bool = False,
    playlist_tracks: list = None,
    local_tracks: list = None,
    commented_tracks: list = None,
):
    cat = (category or 'all').strip().lower()
    meta = next((c for c in CHART_CATEGORIES if c['id'] == cat), CHART_CATEGORIES[0])
    cat = meta['id']

    if cat == 'all':
        tracks = list(charts_data.get('top100') or charts_data.get('top50') or [])[:100]
        return {
            'category': 'all',
            'category_label': meta['label'],
            'category_desc': meta['desc'],
            'categories': CHART_CATEGORIES,
            'tracks': tracks,
            'platform_stats': charts_data.get('platform_stats', []),
            'platform_lists': charts_data.get('platform_lists', {}),
            'updated_str': charts_data.get('updated_str', ''),
        }

    if cat == 'personalized':
        matrix = compute_user_taste_matrix(
            favorite_tracks=favorite_tracks,
            history_tracks=history_tracks,
            taste_profile=taste_profile,
            playlist_tracks=playlist_tracks,
            local_tracks=local_tracks,
            commented_tracks=commented_tracks,
        )
        disliked_keys = matrix['disliked_keys']
        beloved = matrix['beloved']
        neighbors = matrix['neighbors']
        beloved_map = {ak: (disp, sc, rsn) for ak, disp, sc, rsn in beloved}
        neighbor_map = {ak: (disp, sc, rsn) for ak, disp, sc, rsn in neighbors}

        pool_map = {}
        for t in (charts_data.get('top100') or []) + (charts_data.get('extra_pool') or []):
            if _is_junk_rec_variant(t.get('song_name', ''), t.get('singers', ''), t.get('duration', '')):
                continue
            nk = t.get('norm_key') or make_norm_key(t.get('song_name', ''), t.get('singers', ''))
            if nk not in disliked_keys and nk not in pool_map:
                pool_map[nk] = dict(t)

        top_user_artists = [disp for _, disp, _, _ in beloved[:6]]
        top_neighbor_artists = [disp for _, disp, _, _ in neighbors[:5]]
        query_artists = list(dict.fromkeys(top_user_artists + top_neighbor_artists))[:10]
        batches, _ = _artist_batches(query_artists, timeout=2.0)
        for batch in batches:
            for item in batch:
                nk = item['norm_key']
                if nk not in disliked_keys and nk not in pool_map:
                    pool_map[nk] = item

        known_keys = matrix['known_track_keys']
        recent_keys = matrix['recent_keys']
        scored = []
        for nk, item in pool_map.items():
            ak = _clean_artist_for_key(item.get('singers', ''))
            base_s = float(item.get('score') or 1.0)
            rec = dict(item)
            if ak in beloved_map:
                disp, sc, rsn = beloved_map[ak]
                final_s = base_s + min(14.0, sc) * 0.92 - (1.8 if nk in recent_keys else (0.45 if nk in known_keys else 0.0))
                rec['recommend_reason'] = rsn
                rec['source_label'] = rsn
            elif ak in neighbor_map:
                disp, sc, rsn = neighbor_map[ak]
                final_s = base_s + min(10.0, sc) * 0.85
                rec['recommend_reason'] = rsn
                rec['source_label'] = rsn
            else:
                final_s = base_s + (0.6 if rec.get('platform_count', 0) >= 3 else 0.0)
                if rec.get('platform_count', 0) >= 2:
                    rec['recommend_reason'] = f'{rec["platform_count"]} 平台同榜热门'
                else:
                    rec['recommend_reason'] = '探索发现 · 口碑热曲'
            rec['_p_score'] = final_s
            scored.append(rec)

        scored.sort(key=lambda x: -x['_p_score'])
        capped = []
        artist_cnt = {}
        for r in scored:
            ak = _clean_artist_for_key(r.get('singers', ''))
            if ak and artist_cnt.get(ak, 0) >= 4:
                continue
            if ak:
                artist_cnt[ak] = artist_cnt.get(ak, 0) + 1
            r.pop('_p_score', None)
            capped.append(r)
            if len(capped) >= 100:
                break
        final_list = _interleave_no_consecutive_artist(capped)[:100]
        for idx, r in enumerate(final_list, 1):
            r['rank'] = idx
        style_str = ' / '.join(matrix['inferred_styles'][:3])
        return {
            'category': 'personalized',
            'category_label': meta['label'],
            'category_desc': (
                f'基于你喜爱的 {"、".join(top_user_artists[:4])}（{style_str}）精准拓展同频好歌'
                if top_user_artists else meta['desc']
            ),
            'categories': CHART_CATEGORIES,
            'tracks': final_list,
            'platform_stats': [],
            'updated_str': datetime.now().strftime('%Y-%m-%d %H:%M'),
        }

    # Cached live style/era category chart (45-min TTL)
    with _CAT_CHART_LOCK:
        hit = _CAT_CHART_CACHE.get(cat)
        if not force_refresh and hit and (time.time() - hit['ts'] < 2700):
            return hit['data']

    jobs = _fetch_cat_chart_jobs(cat)
    tracks, pstats, platform_lists = _aggregate_custom_jobs(jobs, fallback_keyword=_CAT_FALLBACK_KEYWORDS.get(cat, meta['label']))
    res = {
        'category': cat,
        'category_label': meta['label'],
        'category_desc': meta['desc'],
        'categories': CHART_CATEGORIES,
        'tracks': tracks,
        'platform_stats': pstats,
        'platform_lists': platform_lists,
        'updated_str': datetime.now().strftime('%Y-%m-%d %H:%M'),
    }
    if not tracks and hit:
        return dict(hit['data'], refresh_failed=True)
    if tracks:
        with _CAT_CHART_LOCK:
            _CAT_CHART_CACHE[cat] = {'ts': time.time(), 'data': res}
    return res


# ---------------------------------------------------------------------------
# Open-Web Multi-Platform Playlist Plaza (NetEase HQ / QQ / Migu / Kugou / Kuwo / Qishui / Global Deezer & Audius)
# ---------------------------------------------------------------------------
PLAZA_PLATFORMS = [
    {'id': 'all',     'label': '全部平台'},
    {'id': 'hq',      'label': '精选'},
    {'id': 'netease', 'label': '网易云'},
    {'id': 'qq',      'label': 'QQ 音乐'},
    {'id': 'migu',    'label': '咪咕音乐'},
    {'id': 'kugou',   'label': '酷狗音乐'},
    {'id': 'kuwo',    'label': '酷我音乐'},
    {'id': 'soda',    'label': '汽水 / 抖音'},
    {'id': 'global',  'label': '海外全球'},
]

PLAZA_CATEGORIES = [
    '全部', '华语', '流行', '经典老歌', '抖音热歌', '粤语',
    '欧美', '日韩', 'ACG动漫', '古风', '说唱', 'R&B', '电子',
    '爵士', '民谣', '摇滚', '纯音乐', '学习专注', '深夜治愈',
    '助眠白噪', '咖啡下午茶', '运动燃脂', '驾车兜风', '影视原声', 'KTV必点',
]

_NETEASE_CAT_MAP = {
    '全部精选': '全部', '华语': '华语', '流行': '流行', '经典老歌': '怀旧', '抖音热歌': '网络歌曲',
    '粤语': '粤语', '欧美': '欧美', '日韩': '日语', 'ACG动漫': 'ACG', '古风': '古风',
    '说唱': '说唱', 'R&B': 'R&B/Soul', '电子': '电子', '爵士': '爵士', '民谣': '民谣',
    '摇滚': '摇滚', '纯音乐': '轻音乐', '轻音乐': '轻音乐', '学习专注': '学习', '深夜治愈': '夜晚',
    '助眠白噪': '安静', '咖啡下午茶': '下午茶', '运动燃脂': '运动', '驾车兜风': '驾车',
    '影视原声': '影视原声', 'KTV必点': 'KTV',
}

_QQ_CAT_ID_MAP = {
    '全部精选': 10000000, '华语': 165, '流行': 6, '经典老歌': 136, '抖音热歌': 3216,
    '粤语': 166, '欧美': 167, '日韩': 168, 'ACG动漫': 39, '古风': 194,
    '说唱': 10, 'R&B': 8, '电子': 24, '爵士': 21, '民谣': 28,
    '摇滚': 11, '纯音乐': 15, '轻音乐': 15, '学习专注': 101, '深夜治愈': 70,
    '助眠白噪': 78, '咖啡下午茶': 76, '运动燃脂': 99, '驾车兜风': 85,
    '影视原声': 133, 'KTV必点': 64,
}

_GLOBAL_CAT_QUERY = {
    '全部精选': '', '华语': 'mandopop chinese', '流行': 'pop hits', '经典老歌': '80s 90s classics',
    '抖音热歌': 'tiktok viral hits', '粤语': 'cantopop', '欧美': 'billboard top hits', '日韩': 'k-pop j-pop',
    'ACG动漫': 'anime ost', '古风': 'chinese instrumental', '说唱': 'hip hop rap', 'R&B': 'rnb soul chill',
    '电子': 'electronic edm', '爵士': 'smooth jazz lounge', '民谣': 'acoustic indie folk', '摇滚': 'rock classics',
    '纯音乐': 'piano ambient instrumental', '轻音乐': 'piano ambient', '学习专注': 'lofi study focus',
    '深夜治愈': 'chill night sleep', '助眠白噪': 'sleep relaxing ambient', '咖啡下午茶': 'cafe acoustic jazz',
    '运动燃脂': 'workout running gym', '驾车兜风': 'road trip drive', '影视原声': 'movie soundtrack ost', 'KTV必点': 'sing along party',
}

_PLAZA_BROWSE_CACHE = {}
_PLAZA_BROWSE_LOCK = threading.Lock()


def _browse_netease_hq(category: str = '全部精选', keyword: str = '', limit: int = 18, page: int = 1):
    if keyword:
        return search_public_playlists(keyword, limit=limit, offset=(page - 1) * limit)
    out = []
    seen = set()
    cat = _NETEASE_CAT_MAP.get(category, '全部')
    # 1. Official High-Quality Editorial Playlists (精品歌单)
    if page == 1:
        try:
            r = requests.get(
                'https://music.163.com/api/playlist/highquality/list',
                params={'cat': cat, 'limit': max(12, limit)},
                headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
                timeout=7, verify=False,
            )
            for p in ((r.json() or {}).get('playlists') or []):
                pid = str(p.get('id') or '')
                if not pid or pid in seen:
                    continue
                seen.add(pid)
                out.append({
                    'id': f'nehq_{pid}', 'raw_id': pid, 'name': p.get('name') or '',
                    'cover_url': p.get('coverImgUrl') or '',
                    'track_count': int(p.get('trackCount') or 0),
                    'play_count': int(p.get('playCount') or 0),
                    'creator': (p.get('creator') or {}).get('nickname') or '网易云精品',
                    'platform': 'netease', 'source': 'NeteaseMusicClient',
                    'source_label': '网易精品',
                    'tag': category if category != '全部精选' else ((p.get('tags') or ['精品'])[0]),
                    'url': f'https://music.163.com/#/playlist?id={pid}',
                })
        except Exception:
            pass
    # 2. Personalized Official Featured Playlists (编辑精选推荐)
    if page == 1 and category == '全部精选' and len(out) < limit:
        try:
            r2 = requests.get(
                'https://music.163.com/api/personalized/playlist',
                params={'limit': limit},
                headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
                timeout=7, verify=False,
            )
            for p in ((r2.json() or {}).get('result') or []):
                pid = str(p.get('id') or '')
                if not pid or pid in seen:
                    continue
                seen.add(pid)
                out.append({
                    'id': f'nere_{pid}', 'raw_id': pid, 'name': p.get('name') or '',
                    'cover_url': p.get('picUrl') or '',
                    'track_count': int(p.get('trackCount') or 0),
                    'play_count': int(p.get('playCount') or 0),
                    'creator': '编辑精选',
                    'platform': 'netease', 'source': 'NeteaseMusicClient',
                    'source_label': '编辑精选',
                    'tag': '官方推荐',
                    'url': f'https://music.163.com/#/playlist?id={pid}',
                })
        except Exception:
            pass
    if len(out) < limit:
        more = _browse_netease_plaza(category=category, keyword=keyword, limit=limit, page=page)
        for p in more:
            if p.get('raw_id') not in seen:
                seen.add(p.get('raw_id'))
                out.append(p)
    return out[:limit]


def _browse_netease_plaza(category: str = '全部精选', keyword: str = '', limit: int = 18, page: int = 1):
    offset = max(0, (page - 1) * limit)
    if keyword:
        return search_public_playlists(keyword, limit=limit, offset=offset)
    cat = _NETEASE_CAT_MAP.get(category, '全部')
    try:
        r = requests.get(
            'https://music.163.com/api/playlist/list',
            params={'cat': cat, 'order': 'hot', 'limit': limit, 'offset': offset},
            headers={**DEFAULT_HEADERS, 'Referer': 'https://music.163.com/'},
            timeout=8, verify=False,
        )
        pls = (r.json() or {}).get('playlists') or []
        out = []
        for p in pls:
            pid = p.get('id')
            if not pid:
                continue
            out.append({
                'id': f'ne_{pid}', 'raw_id': str(pid), 'name': p.get('name') or '',
                'cover_url': p.get('coverImgUrl') or '',
                'track_count': int(p.get('trackCount') or 0),
                'play_count': int(p.get('playCount') or 0),
                'creator': (p.get('creator') or {}).get('nickname') or '网易云音乐',
                'platform': 'netease', 'source': 'NeteaseMusicClient',
                'source_label': '网易云',
                'tag': category if category != '全部精选' else ((p.get('tags') or ['精选'])[0]),
                'url': f'https://music.163.com/#/playlist?id={pid}',
            })
        if out:
            return out
    except Exception:
        pass
    return search_public_playlists(category if category != '全部精选' else '华语精选', limit=limit, offset=offset)


def _browse_qq_plaza(category: str = '全部精选', keyword: str = '', limit: int = 18, page: int = 1):
    out = []
    sin = max(0, (page - 1) * limit)
    ein = sin + max(12, limit) - 1
    if not keyword:
        cid = _QQ_CAT_ID_MAP.get(category, 10000000)
        try:
            r = requests.get(
                'https://c.y.qq.com/splcloud/fcgi-bin/fcg_get_diss_by_tag.fcg',
                params={
                    'picmid': 1, 'rnd': 0.52, 'g_tk': 5381, 'loginUin': 0, 'hostUin': 0,
                    'format': 'json', 'inCharset': 'utf8', 'outCharset': 'utf-8',
                    'notice': 0, 'platform': 'yqq.json', 'needNewCode': 0,
                    'categoryId': cid, 'sortId': 5, 'sin': sin, 'ein': ein,
                },
                headers={**DEFAULT_HEADERS, 'Referer': 'https://y.qq.com/'},
                timeout=8, verify=False,
            )
            lst = ((r.json() or {}).get('data') or {}).get('list') or []
            for p in lst[:limit]:
                did = str(p.get('dissid') or '').strip()
                if not did:
                    continue
                out.append({
                    'id': f'qq_{did}', 'raw_id': did, 'name': (p.get('dissname') or '').strip(),
                    'cover_url': p.get('imgurl') or '',
                    'track_count': 0, 'play_count': int(p.get('listennum') or 0),
                    'creator': (p.get('creator') or {}).get('name') or 'QQ音乐',
                    'platform': 'qq', 'source': 'QQMusicClient', 'source_label': 'QQ音乐',
                    'tag': category if category != '全部精选' else 'QQ推荐',
                    'url': f'https://y.qq.com/n/ryqq/playlist/{did}',
                })
            if out:
                return out
        except Exception:
            pass
    q = keyword or (category if category != '全部精选' else '华语经典')
    try:
        r = requests.get(
            'https://c.y.qq.com/soso/fcgi-bin/client_music_search_songlist',
            params={'remoteplace': 'txt.yqq.playlist', 'searchid': 1, 'flag_qc': 0, 'page_no': max(0, page - 1), 'num_per_page': limit, 'query': q, 'format': 'json'},
            headers={**DEFAULT_HEADERS, 'Referer': 'https://y.qq.com/'},
            timeout=8, verify=False,
        )
        lst = ((r.json() or {}).get('data') or {}).get('list') or []
        for p in lst[:limit]:
            did = str(p.get('dissid') or '').strip()
            if not did:
                continue
            out.append({
                'id': f'qq_{did}', 'raw_id': did,
                'name': re.sub(r'<[^>]+>', '', p.get('dissname') or '').strip(),
                'cover_url': p.get('imgurl') or '',
                'track_count': int(p.get('song_count') or 0),
                'play_count': int(p.get('listennum') or 0),
                'creator': (p.get('creator') or {}).get('name') or 'QQ音乐',
                'platform': 'qq', 'source': 'QQMusicClient', 'source_label': 'QQ音乐',
                'tag': category if category != '全部精选' else 'QQ歌单',
                'url': f'https://y.qq.com/n/ryqq/playlist/{did}',
            })
    except Exception:
        pass
    return out


def _browse_migu_plaza(category: str = '全部精选', keyword: str = '', limit: int = 16, page: int = 1):
    out = []
    q = keyword or (category if category != '全部精选' else '华语 精选')
    try:
        r = requests.get(
            'https://pd.musicapp.migu.cn/MIGUM3.0/v1.0/content/search_all.do',
            params={'text': q, 'pageNo': max(1, page), 'pageSize': limit, 'searchSwitch': '{"songlist":1}'},
            headers=DEFAULT_HEADERS, timeout=8, verify=False,
        )
        lst = ((r.json() or {}).get('songListResultData') or {}).get('result') or []
        for p in lst[:limit]:
            mid = str(p.get('id') or '').strip()
            if not mid:
                continue
            out.append({
                'id': f'mg_{mid}', 'raw_id': mid, 'name': (p.get('name') or '').strip(),
                'cover_url': p.get('musicListPicUrl') or '',
                'track_count': int(p.get('musicNum') or 0),
                'play_count': int(p.get('playNum') or 0),
                'creator': '咪咕歌单',
                'platform': 'migu', 'source': 'MiguMusicClient', 'source_label': '咪咕',
                'tag': category if category != '全部精选' else '咪咕精选',
                'url': f'https://music.migu.cn/v3/music/playlist/{mid}',
            })
    except Exception:
        pass
    return out


def _browse_kugou_plaza(category: str = '全部精选', keyword: str = '', limit: int = 16, page: int = 1):
    out = []
    q = keyword or ('' if category == '全部精选' else category)
    try:
        if not q:
            r = requests.get(
                f'https://m.kugou.com/plist/index&json=true&page={max(1, page)}',
                headers=DEFAULT_HEADERS, timeout=8, verify=False,
            )
            lst = ((r.json() or {}).get('plist') or {}).get('list', {}).get('info') or []
        else:
            r = requests.get(
                'https://mobilecdn.kugou.com/api/v3/search/special',
                params={'format': 'json', 'keyword': q, 'page': max(1, page), 'pagesize': limit},
                headers=DEFAULT_HEADERS, timeout=8, verify=False,
            )
            lst = ((r.json() or {}).get('data') or {}).get('info') or []
        for p in lst[:limit]:
            sid = str(p.get('specialid') or '').strip()
            if not sid:
                continue
            img = (p.get('imgurl') or '').replace('{size}', '400')
            out.append({
                'id': f'kg_{sid}', 'raw_id': sid, 'name': (p.get('specialname') or '').strip(),
                'cover_url': img,
                'track_count': int(p.get('songcount') or 0),
                'play_count': int(p.get('playcount') or 0),
                'creator': (p.get('nickname') or p.get('username') or '酷狗音乐'),
                'platform': 'kugou', 'source': 'KugouMusicClient', 'source_label': '酷狗',
                'tag': category if category != '全部精选' else '酷狗精选',
                'url': f'https://www.kugou.com/yy/special/single/{sid}.html',
            })
    except Exception:
        pass
    return out


def _browse_kuwo_plaza(category: str = '全部精选', keyword: str = '', limit: int = 16, page: int = 1):
    out = []
    q = keyword or ('' if category == '全部精选' else category)
    try:
        if not q:
            r = requests.get(
                'https://m.kuwo.cn/newh5app/wapi/api/www/classify/playlist/getRcmPlayList',
                params={'pn': max(1, page), 'rn': limit, 'order': 'hot'},
                headers={**DEFAULT_HEADERS, 'Referer': 'https://www.kuwo.cn/'},
                timeout=8, verify=False,
            )
            lst = ((r.json() or {}).get('data') or {}).get('data') or []
        else:
            r = requests.get(
                'https://m.kuwo.cn/newh5app/wapi/api/www/search/searchPlayListBykeyWord',
                params={'key': q, 'pn': max(1, page), 'rn': limit},
                headers={**DEFAULT_HEADERS, 'Referer': 'https://www.kuwo.cn/'},
                timeout=8, verify=False,
            )
            lst = ((r.json() or {}).get('data') or {}).get('list') or []
        for p in lst[:limit]:
            pid = str(p.get('id') or '').strip()
            if not pid:
                continue
            out.append({
                'id': f'kw_{pid}', 'raw_id': pid, 'name': (p.get('name') or '').strip(),
                'cover_url': p.get('img') or '',
                'track_count': int(p.get('total') or 0),
                'play_count': int(p.get('listencnt') or 0),
                'creator': p.get('uname') or '酷我音乐',
                'platform': 'kuwo', 'source': 'KuwoMusicClient', 'source_label': '酷我',
                'tag': category if category != '全部精选' else '酷我热推',
                'url': f'https://www.kuwo.cn/playlist_detail/{pid}',
            })
    except Exception:
        pass
    return out


def _browse_soda_plaza(category: str = '全部精选', keyword: str = '', limit: int = 14, page: int = 1):
    offset = max(0, (page - 1) * limit)
    q = keyword or (f'汽水音乐 {category}' if category != '全部精选' else '汽水音乐 抖音热歌')
    # The app and Android both use the public playlist catalogue. IDs are
    # int64-sized strings. Keep the title and links tied to the same provider.
    try:
        response = requests.get(
            'https://api.qishui.com/luna/search/playlist',
            params={'aid': '386088', 'q': q, 'count': 20, 'cursor': max(0, page - 1)*20,
                    'device_platform': 'web', 'app_name': 'luna', 'search_type': 'playlist'},
            headers={'User-Agent': 'Attune (catalogue; https://github.com/FuerYang0624/Attune)',
                     'Accept': 'application/json'}, allow_redirects=False, timeout=2.6,
        )
        data = response.json() if response.status_code == 200 else {}
        playlists = {}
        for group in data.get('result_groups') or []:
            for row in group.get('data') or []:
                p = (row.get('entity') or {}).get('playlist') or {}
                pid = str(p.get('id') or '')
                title = _clean_meta_text(p.get('title') or '')
                if not re.fullmatch(r'\d{8,24}', pid) or not title or not p.get('count_tracks'):
                    continue
                pic = _soda_cover(p.get('url_cover'))
                owner = p.get('owner') or {}
                playlists[pid] = {
                    'id': f'soda_{pid}', 'raw_id': pid, 'name': title, 'cover_url': pic,
                    'track_count': int(p['count_tracks']), 'play_count': 0,
                    'creator': _clean_meta_text(owner.get('nickname') or owner.get('public_name') or ''),
                    'platform': 'soda', 'source': 'SodaMusicClient', 'source_label': '汽水音乐',
                    'tag': category if category != '全部精选' else '汽水热门',
                    'url': f'https://music.douyin.com/qishui/share/playlist?playlist_id={pid}',
                }
        if playlists:
            return list(playlists.values())[:limit]
    except (requests.RequestException, TypeError, AttributeError, ValueError):
        pass
    # Topic fallback is a NetEase playlist and must open on NetEase.
    raw = search_public_playlists(q, limit=limit, offset=offset)
    if len(raw) < 4 and category != '全部精选':
        raw = search_public_playlists(f'抖音 {category}', limit=limit, offset=offset)
    out = []
    for p in raw[:limit]:
        item = dict(p)
        item['platform'] = 'netease'
        item['source_label'] = '网易云'
        item['tag'] = category if category != '全部精选' else '汽水热门'
        out.append(item)
    return out


def _browse_global_plaza(category: str = '全部精选', keyword: str = '', limit: int = 18, page: int = 1):
    '''Global open-web playlists from Deezer Charts/Search + Audius Trending Indie/Electronic!'''
    out = []
    q = keyword or _GLOBAL_CAT_QUERY.get(category, '')
    idx_off = max(0, (page - 1) * limit)
    # 1. Deezer Global Playlists
    try:
        if not q:
            r = requests.get(
                'https://api.deezer.com/chart/0/playlists',
                params={'limit': limit, 'index': idx_off},
                headers=DEFAULT_HEADERS, timeout=7, verify=False,
            )
        else:
            r = requests.get(
                'https://api.deezer.com/search/playlist',
                params={'q': q, 'limit': limit, 'index': idx_off},
                headers=DEFAULT_HEADERS, timeout=7, verify=False,
            )
        for p in ((r.json() or {}).get('data') or []):
            did = str(p.get('id') or '').strip()
            if not did or int(p.get('nb_tracks') or 0) < 5:
                continue
            out.append({
                'id': f'dz_{did}', 'raw_id': did, 'name': (p.get('title') or '').strip(),
                'cover_url': p.get('picture_medium') or p.get('picture_big') or '',
                'track_count': int(p.get('nb_tracks') or 0),
                'play_count': 0,
                'creator': (p.get('user') or {}).get('name') or 'Deezer Editors',
                'platform': 'global', 'source': 'DeezerMusicClient', 'source_label': '海外 · Deezer',
                'tag': category if category != '全部精选' else 'Global Top',
                'url': f'https://www.deezer.com/playlist/{did}',
            })
    except Exception:
        pass
    # 2. Audius Global Indie/Electronic Playlists
    if page <= 2 and len(out) < limit:
        try:
            if not q:
                r2 = requests.get(
                    'https://discoveryprovider.audius.co/v1/playlists/trending',
                    params={'limit': max(6, limit // 2), 'offset': (page - 1) * 8},
                    headers=DEFAULT_HEADERS, timeout=7, verify=False,
                )
            else:
                r2 = requests.get(
                    'https://discoveryprovider.audius.co/v1/playlists/search',
                    params={'query': q, 'limit': max(6, limit // 2)},
                    headers=DEFAULT_HEADERS, timeout=7, verify=False,
                )
            for p in ((r2.json() or {}).get('data') or []):
                aid = str(p.get('id') or '').strip()
                if not aid:
                    continue
                art = p.get('artwork') or {}
                out.append({
                    'id': f'au_{aid}', 'raw_id': aid, 'name': (p.get('playlist_name') or '').strip(),
                    'cover_url': art.get('480x480') or art.get('150x150') or '',
                    'track_count': len(p.get('playlist_contents') or []),
                    'play_count': int(p.get('favorite_count') or 0),
                    'creator': (p.get('user') or {}).get('name') or 'Audius',
                    'platform': 'global', 'source': 'AudiusMusicClient', 'source_label': '海外 · Audius',
                    'tag': '独立 / 全球',
                    'url': f'https://audius.co/playlists/{aid}',
                })
        except Exception:
            pass
    return out[:limit]


def browse_plaza_playlists(platform: str = 'all', category: str = '全部', keyword: str = '',
                           limit: int = 36, page: int = 1, featured: bool = False, refresh: bool = False):
    plat = (platform or 'all').strip().lower()
    # Keep the existing provider category keys and older clients compatible.
    cat = (category or '').strip()
    if cat in ('', '全部', '全部分类'):
        cat = '全部精选'
    kw = (keyword or '').strip()
    if kw and cat != '全部精选' and cat.casefold() not in kw.casefold():
        kw = f'{kw} {cat}'
    if featured and plat == 'all':
        plat = 'hq'
    page = max(1, int(page or 1))
    cache_key = (plat, cat, kw, limit, page, featured)
    with _PLAZA_BROWSE_LOCK:
        hit = _PLAZA_BROWSE_CACHE.get(cache_key)
        if not refresh and hit and (time.time() - hit['ts'] < 1800):
            return hit['items']

    fetchers = {
        'netease': _browse_netease_plaza,
        'qq':      _browse_qq_plaza,
        'kugou':   _browse_kugou_plaza,
        'kuwo':    _browse_kuwo_plaza,
        'migu':    _browse_migu_plaza,
        'soda':    _browse_soda_plaza,
        'global':  _browse_global_plaza,
    }

    if plat in fetchers:
        # A manual platform choice also applies when the user enables Featured.
        fetcher = _browse_netease_hq if featured and plat == 'netease' else fetchers[plat]
        size = min(limit * 2, 60) if featured else limit
        items = fetcher(category=cat, keyword=kw, limit=size, page=page)
        if featured:
            items = sorted(items, key=lambda pl: int(pl.get('play_count') or 0), reverse=True)[:limit]
    else:
        if plat == 'hq':
            jobs = [_browse_netease_hq, _browse_qq_plaza, _browse_global_plaza]
            per = max(8, (limit + 2) // 3)
        else:
            jobs = list(fetchers.values())
            per = max(6, (limit + 5) // 5)

        # One slow or unavailable platform must not discard the other results.
        # Read completed futures in submission order so the grid stays stable.
        pool = ThreadPoolExecutor(max_workers=len(jobs))
        buckets = []
        try:
            futures = [pool.submit(fn, cat, kw, per, page) for fn in jobs]
            done, _ = wait(futures, timeout=3.5)
            for future in futures:
                if future in done and not future.exception():
                    buckets.append(future.result() or [])
        finally:
            pool.shutdown(wait=False, cancel_futures=True)
        seen = set()
        items = []
        for row in zip_longest(*buckets):
            for pl in row:
                if not pl:
                    continue
                name = re.sub(r'\s+', '', (pl.get('name') or '').casefold())
                if name and name not in seen:
                    seen.add(name)
                    items.append(pl)
            if len(items) >= limit:
                break
        items = items[:limit]

    if items:
        with _PLAZA_BROWSE_LOCK:
            if len(_PLAZA_BROWSE_CACHE) > 140:
                _PLAZA_BROWSE_CACHE.pop(next(iter(_PLAZA_BROWSE_CACHE)))
            _PLAZA_BROWSE_CACHE[cache_key] = {'ts': time.time(), 'items': items}
    return items
