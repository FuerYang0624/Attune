"""Offline Hit FM page, local route, and archive checks."""
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch

sys.dont_write_bytecode = True
from update_years import ROOT, read_archive, update


def forbid_network(event, args):
    if event in {'socket.connect', 'socket.getaddrinfo', 'socket.sendto'}:
        raise AssertionError('No external requests allowed')


def rows(year, page):
    start = 50*page+1
    entries = ''.join(
        f'<tr><td>{i}</td><td>Fixture &amp; {year} {i}</td><td>Album</td><td>Artist {i}</td></tr>'
        for i in range(start, start+50))
    return (f'<select name="ch_year"><option value="{year}" selected>{year}</option></select>'
            f'<table class="top100"><tbody>{entries}</tbody></table>')


def verify(root):
    from attune import annual, server
    assert Path(server.DATA_DIR).parent == root
    client = server.app.test_client()
    files = [root/'desktop.js', root/'phone.js']
    original = (ROOT/'attune/web/years.js').read_text('utf-8')
    assert original == (ROOT/'mobile/www/years.js').read_text('utf-8')
    for file in files:
        file.write_text(original,encoding='utf-8')
    latest = max(read_archive(original))
    year = latest+1
    path = f'/api/annual-chart/{year}'
    with patch.object(annual,'chart_year',return_value=year), patch('update_years.chart_year',return_value=year):
        assert client.get(f'/api/annual-chart/{year+1}').status_code==400
        with patch.object(annual,'_page',return_value=f'<select name="ch_year"><option value="{latest}">{latest}</option></select><table class="top100"></table>') as stub:
            assert client.get(path).get_json()==dict(state='pending',year=year)
            assert stub.call_count==1
            update(files,year)
            assert all(p.read_text('utf-8')==original for p in files)
        annual._lookup.cache_clear()
        for invalid in (lambda y,p:rows(y-1,p), lambda y,p:rows(y,0),
                        lambda y,p:rows(y,p).replace('Artist 98',''),
                        lambda y,p:rows(y,p).replace('<td>75</td>','<td>76</td>')):
            with patch.object(annual,'_page',side_effect=invalid):
                assert client.get(path).status_code==503
        with patch.object(annual,'_page',side_effect=rows) as stub:
            data = client.get(path).get_json()
            assert data['state']=='published' and len(data['songs'])==100
            assert data['songs'][50]==[f'Fixture & {year} 51','Artist 51']
            assert client.get(path).get_json()==data and stub.call_count==2
            update(files,year,check=True)
            assert all(p.read_text('utf-8')==original for p in files)
            update(files,year)
            assert files[0].read_bytes()==files[1].read_bytes()
            updated = read_archive(files[0].read_text('utf-8'))
            assert updated.pop(year)==data['songs'] and updated==read_archive(original)
            update(files,year)
            assert stub.call_count==6
    print('PASS annual server, pending year, rank validation and two-file archive round trip')


if __name__=='__main__':
    sys.addaudithook(forbid_network)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=tmp+'/data', ATTUNE_DOWNLOAD_DIR=tmp+'/downloads')
        verify(Path(tmp))
