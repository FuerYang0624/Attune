"""Only indexed, matching computer downloads can be played with an opaque handle."""
import os
from pathlib import Path
import sys
import tempfile
import wave
from unittest.mock import patch

from check_synced_playthrough import offline


def exercise(root):
    from attune import server as s
    from attune.sync import portable_track
    music = root / 'music'
    assert Path(s.get_active_download_dir()).resolve() == music.resolve()
    folder = music / 'private-folder'
    folder.mkdir(parents=True)
    path = folder / 'Sample - SoundLab.wav'
    with wave.open(str(path), 'wb') as a:
        a.setparams((2, 2, 48000, 0, 'NONE', ''))
        a.writeframes(bytes(192000 * 69))
    row = dict(song_name='Sample', singers='SoundLab', duration='1:09', duration_sec=69,
               source_id='QQMusicClient', track_id='QQMusicClient:one', identifier='one')
    wrong = dict(row, duration_sec=202, track_id='QQMusicClient:two')
    s.PLAYLISTS.replace_all([dict(id='demo', name='Test', tracks=[row, wrong])])
    client = s.app.test_client()

    def pick(tid):
        return client.post('/api/resolve', json=dict(handoff=True, track_id=tid, quality='hires'))

    with patch.object(s, '_scan_local_downloads', side_effect=AssertionError('unexpected disk scan')):
        assert s._indexed_phone_audio(row['track_id'], 'lossless') is None
    original = client.get('/api/downloads/local').get_json()['tracks'][0]
    local = portable_track(original)
    assert local['track_id'].startswith('library:') and 'private-folder' not in str(local)
    assert local == portable_track(local)
    assert s._indexed_phone_audio(wrong['track_id'], 'lossless') is None
    assert pick('local:../unknown.wav').status_code == 404
    assert pick('library:' + 'e' * 24).status_code == 404
    for tid in (row['track_id'], local['track_id']):
        res = pick(tid)
        data = res.get_json()
        assert res.status_code == 200 and data['track_id'] == tid, (tid, res.status_code)
        assert data['quality_tier'] == 'lossless' and data['verified_lossless']
        assert data['source_id'] == 'LocalLibrary' and data['stream_duration'] == 69
        assert not {'download_url', 'local_path', 'cookies', 'headers'}.intersection(data)
        assert 'private-folder' not in str(data)
        url = '/api/stream/' + data['token']
        assert client.get(url).status_code == 404
        url += '?handoff=1'
        with client.get(url, headers={'Range': 'bytes=0-3'}) as resp:
            assert resp.status_code == 206 and resp.data == b'RIFF'
            assert 'private' in resp.cache_control and 'private-folder' not in str(resp.headers)
        with client.get(url, headers={'Range': 'bytes=9000000-9000002'}) as resp:
            assert resp.status_code == 206 and len(resp.data) == 3
        with patch.object(s.SETTINGS, 'get_configured_download_dir', return_value=str(root)):
            assert client.get(url).status_code == 404
    outer = root / 'outer.wav'
    path.rename(outer)
    assert client.get(url).status_code == 404
    if os.name != 'nt':
        path.symlink_to(outer)
        assert client.get(url).status_code == 404
        assert s._indexed_phone_audio(row['track_id'], 'lossless') is None
    print('PASS library and synced IDs, checked duration, private Range playback, missing and moved files')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(Path(tmp) / 'data'),
                          ATTUNE_DOWNLOAD_DIR=str(Path(tmp) / 'music'), MUSICDL_ACCESS_KEY='')
        sys.addaudithook(offline)
        exercise(Path(tmp))
