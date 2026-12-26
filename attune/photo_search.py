"""Desktop bridge for Wallhaven's public, safe-for-work metadata search.

No file-proxy endpoint, user-supplied upstream URLs, API keys or cookies.
The gallery retrieves thumbnails and chosen originals directly from their CDN.
"""
from collections import OrderedDict, deque
import json
import re
import threading
import time

from flask import Blueprint, jsonify, request
import requests

gallery = Blueprint('photo_search', __name__)
_API = 'https://wallhaven.cc/api/v1/search'
_recent = deque()
_cache = OrderedDict()
_guard = threading.Lock()


def _search(params):
    with requests.get(_API, params=params, timeout=(3, 6), allow_redirects=False,
                      headers={'Accept': 'application/json', 'User-Agent': 'Attune-PhotoGallery/3.6'},
                      stream=True) as res:
        if res.status_code != 200:
            raise ValueError('Search unavailable')
        body = bytearray()
        for block in res.iter_content(16384):
            body.extend(block)
            if len(body) > 512 * 1024:
                raise ValueError('Oversized search result')
        data = json.loads(body)
    items = []
    for item in data['data'][:24]:
        key = str(item.get('id', ''))
        if (item.get('purity') != 'sfw' or not re.fullmatch('[a-z0-9]{6}', key)
                or item.get('file_type') not in ('image/jpeg', 'image/png')):
            continue
        items.append({k: item.get(k) for k in ('id', 'dimension_x', 'dimension_y', 'file_size',
                                                  'purity', 'file_type', 'favorites')})
    return {'data': items, 'meta': {k: data['meta'].get(k) for k in ('current_page', 'last_page')}}


@gallery.get('/api/gallery/wallhaven')
def search_wallhaven():
    if request.headers.get('Sec-Fetch-Site', 'same-origin') not in ('same-origin', 'none'):
        return jsonify(error='Use the local gallery'), 403
    q = ' '.join(request.args.get('q', '').split())
    page = request.args.get('page', type=int) if 'page' in request.args else 1
    orient = request.args.get('orientation', 'all')
    if len(q) > 80 or page is None or not 1 <= page <= 100 or orient not in ('all', 'wide', 'tall'):
        return jsonify(error='Invalid search'), 400
    sorting = 'relevance' if q else 'toplist'
    if re.fullmatch(r'id:[0-9]+', q):
        sorting = 'favorites'
    params = {'purity': '100', 'sorting': sorting, 'page': page}
    if q:
        params['q'] = q
    if orient != 'all':
        params['ratios'] = 'portrait' if orient == 'tall' else 'landscape'
        params['atleast'] = '1080x1920' if orient == 'tall' else '1920x1080'
    ultra = request.args.get('uhd') == '1'
    if ultra:
        params['atleast'] = {'tall': '2160x3840', 'wide': '3840x2160', 'all': '2160x2160'}[orient]
    key = (q.casefold(), page, orient, ultra)
    with _guard:
        now = time.monotonic()
        hit = _cache.get(key)
        if hit and now - hit[0] < 300 and request.args.get('refresh') != '1':
            return jsonify(hit[1])
        while _recent and now - _recent[0] > 60:
            _recent.popleft()
        if len(_recent) >= 40:
            return jsonify(error='Too many requests'), 429
        _recent.append(now)
    try:
        result = _search(params)
    except (requests.RequestException, KeyError, ValueError, TypeError, AttributeError):
        return jsonify(error='Image provider unavailable'), 502
    with _guard:
        _cache[key] = (time.monotonic(), result)
        _cache.move_to_end(key)
        if len(_cache) > 32:
            _cache.popitem(last=False)
    return jsonify(result)
