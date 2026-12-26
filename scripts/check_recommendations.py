"""Offline checks for startup and refresh recommendations. Never open a real library."""
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))


def check():
    from attune import discovery, server, vocal_ai

    def sample(index):
        return {
            'song_name': f'Sample {index}', 'singers': f'Artist {index}',
            'track_id': f'test:{index}', 'duration': '03:20',
            'cookies': 'private', 'headers': {'X-Private': 'private'}, 'lyric': 'private',
        }

    favorites = sample(1)
    collected = sample(2)
    server.PLAYLISTS.replace_all([
        {'id':'favorites', 'system':True, 'name':'Favorites', 'tracks':[favorites]},
        {'id':'walk', 'system':False, 'name':'Walk', 'tracks':[collected]},
    ])
    playlist = server._collect_all_user_playlist_tracks()
    assert [t['track_id'] for t in playlist] == ['test:2']
    assert not {'cookies','headers','lyric'}.intersection(playlist[0])
    charts = {'top100': [dict(sample(i),platform_count=1) for i in range(10,52)]}
    with (patch.object(server.CHARTS, 'get_charts', return_value=charts),
          patch.object(server, '_background_downloads', return_value=[]),
          patch.object(discovery, '_fetch_artist_studio_catalog', return_value=[]),
          patch.object(vocal_ai, 'runtime_capabilities', return_value={})):
        client = server.app.test_client()
        boot = client.get('/api/bootstrap?mode=explore').get_json()['daily']
        refreshed = client.get('/api/daily?mode=explore').get_json()
        for data in (boot,refreshed):
            assert data['mode'] == 'explore'
            assert len(data['tracks']) == 24
            assert 'Artist 2' in data['taste_summary']['top_artists']
            assert {t['track_id'] for t in data['rediscover']} == {'test:1','test:2'}
            for track in data['rediscover']:
                assert not {'cookies','headers','lyric'}.intersection(track)
        assert boot['tracks'] == refreshed['tracks']
    print('PASS recommendation profile, user playlists, public metadata, boot and refresh consistency')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=tmp, MUSICDL_ACCESS_KEY='')
        os.chdir(tmp)
        with patch('socket.socket.connect', side_effect=AssertionError('network disabled')):
            check()
