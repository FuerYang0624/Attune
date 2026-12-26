"""Offline quality regression. Run with python scripts/check_playback.py in the project venv."""
import os
import sys
import tempfile
import wave
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('This test must not use the network')


def flac(bits, rate):
    packed = (rate << 44) | (1 << 41) | ((bits - 1) << 36)
    return b'fLaC\x80\x00\x00\x22' + bytes(10) + packed.to_bytes(8, 'big') + bytes(16)


def check():
    from attune import audio_quality as aq, server as app
    small_mp3 = b'\xff\xfb\x90\x00'
    large_mp3 = b'\xff\xfb\xe0\x00'
    assert aq.profile('flac', prefix=small_mp3, size=140_000_000)['quality_tier'] == 'standard'
    assert aq.profile('mp3', prefix=large_mp3, size=140_000_000)['quality_tier'] == 'high'
    assert aq.profile('flac', prefix=flac(16,44100), size=140_000_000)['quality_tier'] == 'lossless'
    assert aq.profile('mp3', prefix=flac(24,96000))['quality_tier'] == 'hires'
    assert aq.profile('mp3', size=100_000_000)['quality_tier'] == 'unknown'
    for fake in (None, b'fLaC', b'MAC ', b'BAD' + bytes(128)):
        profile = aq.profile('flac', prefix=fake, size=120_000_000, duration=180, sample_rate=96000, bit_depth=24)
        assert not profile['verified_lossless'] and profile['quality_tier'] == 'unknown'
    assert aq.for_record({'protocol':'HLS','ext':'flac'})['bitrate_kbps'] == 192

    ape = bytearray(76)
    ape[:6] = b'MAC \x96\x0f'
    ape[8], ape[68] = 52, 16
    ape[72:76] = (44100).to_bytes(4, 'little')
    assert aq.profile('mp3', prefix=ape)['ext'] == 'ape'
    assert aq.profile('mp3', prefix=ape)['quality_tier'] == 'lossless'

    class NoRange:
        status_code = 200
        headers = {'Content-Type':'audio/mpeg', 'Content-Length':'127000000'}
        closed = False
        def __enter__(self):
            return self
        def __exit__(self, *args):
            self.closed = True
        def iter_content(self, chunk_size):
            assert chunk_size == 4096
            yield small_mp3 + bytes(chunk_size - 4)
            raise AssertionError('Read more than a single chunk')

    response = NoRange()
    url = 'https://example.invalid/file.flac'
    with patch.object(app.requests, 'get', return_value=response) as get:
        assert app._probe_audio_info(url) == (True, 127000000)
        assert response.closed and get.call_args.kwargs['stream']
        assert aq.stream_fields(url,'flac') == ('mp3',False,'standard')

    # Both the Flask endpoint and the cache must preserve public track identity.
    record = dict(track_id='QQMusicClient:test', source_id='QQMusicClient', identifier='test',
                  duration_sec=120, song_name='Test', singers='Fixture')
    fixtures = {'standard':small_mp3, 'high':large_mp3, 'lossless':flac(16,44100), 'hires':flac(24,96000)}
    def direct(ident, quality, song_id):
        url = 'https://example.invalid/' + quality
        aq.remember_probe(url, fixtures[quality])
        return dict(url=url, ext='mp3', size_bytes=127000000, headers={}, file_size='127MB',
                    lossless=False, quality_tier='high')

    client = app.app.test_client()
    track = record
    with patch.object(app, '_direct_qq_vkeys_url', side_effect=direct) as mock:
        for tier in fixtures:
            response = client.post('/api/resolve', json=dict(track=track, track_id=track['track_id'], quality=tier, force_quality=True))
            assert response.status_code == 200, response.get_data()
            track = response.get_json()
            assert track['track_id'] == record['track_id'] and track['quality_tier'] == tier and not track['same_stream']
        for tier in fixtures:
            _, cached = app.smart_resolve_track(record, quality=tier)
            assert cached['quality_tier'] == tier and cached['track_id'] == record['track_id']
        assert mock.call_count == 4
        response = client.post('/api/resolve', json=dict(track=track, track_id=track['track_id'], quality='hires', force_quality=True))
        assert response.get_json()['same_stream']

    # Playback itself can return a lower format than the link originally advertised.
    class ChangedStream:
        status_code = 200
        headers = {'Content-Type':'audio/mpeg', 'Content-Length':'16384'}
        def iter_content(self, chunk_size):
            yield small_mp3 + bytes(chunk_size - 4)
        def close(self):
            pass

    with patch.object(app.requests, 'get', return_value=ChangedStream()) as get:
        response = client.get('/api/stream/' + track['token'])
        assert len(response.data) == 16384 and response.data.startswith(small_mp3)
        observed = client.get('/api/stream/' + track['token'] + '/quality').get_json()
        assert observed['quality_tier'] == 'standard' and observed['ext'] == 'mp3'
        assert not observed['verified_lossless']
        assert aq.stream_fields('https://example.invalid/hires', 'flac') == ('mp3', False, 'standard')
        assert get.call_count == 1 and 'download_url' not in observed
    with wave.open(os.path.join(app.DOWNLOAD_DIR, 'silent.wav'), 'wb') as test:
        test.setparams((2,3,48000,0,'NONE','not compressed'))
        test.writeframes(bytes(288000))
    item = app._scan_local_downloads()[0]
    assert item['sample_rate'] == 48000 and item['bit_depth'] == 24 and item['quality_tier'] == 'hires'
    print('PASS: format, bit depth, bitrate, ignored Range, stable IDs, 4 tier switches, warm cache, duplicate stream, stream downgrade, 24-bit local WAV')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=str(Path(tmp) / 'downloads'))
        check()
