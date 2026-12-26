"""Append verified Hit FM metadata to the two bundled archives.

.venv/bin/python scripts/update_years.py --check
.venv/bin/python scripts/update_years.py [--through YYYY]

Leave all curated spellings in the archive untouched. New entries use the
official title and artist text, including Traditional Chinese where provided.
"""
import argparse
import ast
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from attune.annual import chart_year, fetch_chart


def read_archive(text):
    _, sep, data = text.partition('window.AttuneYears = ')
    if not sep or not data.rstrip().endswith('};'):
        raise ValueError('Unknown years.js format')
    catalog = ast.literal_eval(data.rstrip()[:-1])
    if not catalog or list(catalog) != list(range(1998, max(catalog)+1)):
        raise ValueError('Non-contiguous archive')
    for year, rows in catalog.items():
        if len(rows) != 100 or not all(len(row) in (2, 3, 4) and all(isinstance(s, str) and s for s in row) for row in rows):
            raise ValueError(f'Invalid chart for {year}')
    return catalog


def update(files, through, check=False):
    text = files[0].read_text('utf-8')
    if any(file.read_text('utf-8') != text for file in files[1:]):
        raise ValueError('Desktop and mobile archives differ')
    catalog = read_archive(text)
    latest = max(catalog)
    if through > chart_year():
        raise ValueError('Cannot look up a future year')
    for year in range(latest+1, through+1):
        songs = fetch_chart(year)
        if songs is None:
            print(f'{year} 年榜尚未发布，保留已有榜单')
            break
        for previous, rows in catalog.items():
            if all(t in old[::2] and a in old[1::2] for (t,a),old in zip(songs, rows, strict=True)):
                raise ValueError(f'{year} repeats {previous}')
        catalog[year] = songs
        lines = ''.join('    '+json.dumps(pair,ensure_ascii=False,separators=(',',':'))+',\n' for pair in songs)
        text = text.rstrip()[:-2] + f'  {year}: [\n' + lines + '  ],\n};\n'
        print(f'{year} 年榜已核对 100 首')
    if latest == max(catalog):
        return
    text = text.replace(f'1998–{latest}',f'1998–{max(catalog)}',1)
    text = text.replace('[简体歌名, 歌手, 原题?, 原署名?]', '[歌名, 歌手, 原题?, 原署名?]')
    if read_archive(text) != catalog:
        raise ValueError('Archive failed round-trip verification')
    if not check:
        for file in files:
            tmp = file.with_suffix('.js.tmp')
            tmp.write_text(text,encoding='utf-8')
            tmp.replace(file)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true',help='只核对，不写入')
    parser.add_argument('--through',type=int,default=chart_year(),help='补至指定年份，默认当年')
    args = parser.parse_args()
    update([ROOT/'attune/web/years.js', ROOT/'mobile/www/years.js'],args.through,args.check)
