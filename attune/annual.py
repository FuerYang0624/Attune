"""Hit FM annual chart metadata only, shared by the local server and archive updater."""
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from html.parser import HTMLParser
import time

import requests


def chart_year():
    return datetime.now(timezone(timedelta(hours=8))).year


class _Chart(HTMLParser):
    def __init__(self):
        super().__init__()
        self.years, self.selected, self.rows = [], [], []
        self.selector = self.table = False
        self.row = self.cell = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'select':
            self.selector = attrs.get('name') == 'ch_year'
        elif tag == 'option' and self.selector and (attrs.get('value') or '').isdigit():
            self.years.append(attrs['value'])
            if 'selected' in attrs:
                self.selected.append(attrs['value'])
        elif tag == 'table':
            self.table = 'top100' in (attrs.get('class') or '').split()
        elif self.table and tag == 'tr':
            self.row = []
        elif self.row is not None and tag == 'td':
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag == 'select':
            self.selector = False
        elif tag == 'table':
            self.table = False
        elif tag == 'td' and self.cell is not None:
            self.row.append(' '.join(''.join(self.cell).split()))
            self.cell = None
        elif tag == 'tr' and self.row is not None:
            self.rows.append(self.row)
            self.row = None


def _page(year, page):
    url = f'https://www.hitoradio.com/newweb/chart_2.php?ch_year={year}'
    if page:
        url += '&pageNum_rsList=1'
    with requests.get(url, timeout=(3, 4), allow_redirects=False, stream=True) as response:
        if response.status_code != 200:
            raise ValueError('Hit FM unavailable')
        data = bytearray()
        for part in response.iter_content(16384):
            data.extend(part)
            if len(data) > 512 * 1024:
                raise ValueError('Unexpected Hit FM page')
        return data.decode('utf-8')


def fetch_chart(year):
    """Return 100 title/artist pairs or None for an unpublished year."""
    if not isinstance(year, int) or not 1998 <= year <= chart_year():
        raise ValueError('Invalid chart year')
    songs = []
    for page in (0, 1):
        chart = _Chart()
        chart.feed(_page(year, page))
        chart.close()
        # An unknown year can return HTTP 200 and an empty table. Never treat a
        # previous year's default page as the requested year's new chart.
        if not page and chart.years and str(year) not in chart.years and not chart.rows:
            return None
        if chart.selected != [str(year)] or len(chart.rows) != 50:
            raise ValueError('Unconfirmed chart year or incomplete page')
        for rank, title, _, artist in chart.rows:
            if rank != str(len(songs)+1) or not (0 < len(title) <= 300 and 0 < len(artist) <= 300):
                raise ValueError('Invalid chart row')
            songs.append([title, artist])
    if len({tuple(song) for song in songs}) != 100:
        raise ValueError('Repeated chart entry')
    return songs


@lru_cache(maxsize=32)
def _lookup(year, hour):
    return fetch_chart(year)


def chart_response(year):
    if not 1998 <= year <= chart_year():
        return dict(year=year, state='invalid'), 400
    try:
        songs = _lookup(year, int(time.time() // 3600))
    except (requests.RequestException, ValueError):
        return dict(year=year, state='unavailable'), 503
    if not songs:
        return dict(year=year, state='pending'), 200
    return dict(year=year, state='published', songs=songs), 200
