"""Offline quality regression. Run with python scripts/check_playback.py in the project venv."""
import os
import json
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('This test must not use the network')


def flac(bits, rate, seconds=0, tag=0):
    packed = (rate << 44) | (1 << 41) | ((bits - 1) << 36) | (seconds * rate)
    return b'fLaC\x80\x00\x00\x22' + bytes(10) + packed.to_bytes(8, 'big') + bytes([tag]) * 16


def extensible_wave(precision, subtype=1):
    # A 32-bit slot can contain a lower-precision original sample.
    fmt = struct.pack('<HHIIHHHHII', 0xfffe, 2, 96000, 768000, 8, 32, 22, precision, 3, subtype)
    fmt += bytes.fromhex('00001000800000aa00389b71')
    junk = b'JUNK\x03\0\0\0abc\0'  # odd lengths are padded to a word boundary
    body = b'WAVE' + junk + b'fmt ' + struct.pack('<I', len(fmt)) + fmt + b'data' + bytes(4)
    return b'RIFF' + struct.pack('<I', len(body)) + body


def check():
    from attune import audio_quality as aq, server as app
    # A 19-digit ID, an unrelated CDN offer and a preview on the same page.
    tid = '7111111111111111111'
    url = 'https://cdn.douyinvod.com/fixture.mp3?expires=1'
    offer = dict(id=int(tid), duration=219000, playable_range=dict(start=0, duration=219000), play_url=url)
    def share(*items):
        return '<script>window._SSR_DATA = ' + json.dumps({'data':list(items)}) + ';</script>'
    other = dict(offer, id=int(tid)+1)
    assert not app._soda_share_media(share(other),tid)
    assert app._soda_share_media(share(other, offer),tid) == url
    for values in (dict(is_trial=True), dict(can_play=False), dict(is_paid=True),
                   dict(playable_range=dict(start=0, duration=15000)), dict(playable_range=None),
                   dict(play_url='https://cdn.douyinvod.com.invalid/other')):
        assert not app._soda_share_media(share(dict(offer,**values)),tid)
    small_mp3 = b'\xff\xfb\x90\x00'
    large_mp3 = b'\xff\xfb\xe0\x00'
    clip_url = 'https://example.invalid/preview'
    aq.remember_probe(clip_url,small_mp3)
    assert not app._complete_stream(dict(download_url=clip_url,file_size_bytes=480000),0)
    assert app._complete_stream(dict(download_url=clip_url,file_size_bytes=2200000),0)
    assert aq.profile('flac', prefix=small_mp3, size=140_000_000)['quality_tier'] == 'standard'
    assert aq.profile('mp3', prefix=large_mp3, size=140_000_000)['quality_tier'] == 'high'
    assert aq.profile('flac', prefix=flac(16,44100), size=140_000_000)['quality_tier'] == 'lossless'
    assert aq.profile('mp3', prefix=flac(24,96000))['quality_tier'] == 'hires'
    stream = aq.profile('mp3', prefix=flac(24,96000,120,1), size=30_000_000, duration=90)
    assert stream['channels'] == 2 and stream['stream_duration'] == 120
    assert stream['bitrate_estimated'] and stream['bitrate_kbps'] == 2000
    assert 'pcm_id' not in stream and not aq.pcm_identity('', flac(24,96000,120,0))
    assert aq.profile('mp3', bitrate=320000)['quality_tier'] == 'unknown'
    assert aq.profile('mp3', size=100_000_000)['quality_tier'] == 'unknown'
    measured = aq.profile('mp3', size=2_880_000, duration=180, bitrate=320_000)
    assert measured['quality_tier'] == 'standard' and measured['bitrate_kbps'] == 128
    assert measured['quality_basis'] == 'estimate'
    assert aq.profile('mp3', bitrate=128, prefix=flac(24,96000))['bitrate_kbps'] == 0
    for fake in (None, b'fLaC', b'MAC ', b'BAD' + bytes(128)):
        profile = aq.profile('flac', prefix=fake, size=120_000_000, duration=180, sample_rate=96000, bit_depth=24)
        assert not profile['verified_lossless'] and profile['quality_tier'] == 'unknown'
    hls = aq.for_record({'protocol':'HLS','ext':'flac'})
    assert hls['quality_basis'] == 'transcoded' and hls['ext'] == 'flac'
    assert not hls['verified_lossless'] and hls['quality_tier'] == 'unknown' and not hls['bitrate_kbps']
    # A VBR frame's bitrate is not the full recording's rate. Artwork should
    # not turn a standard MP3 into a high-quality file either.
    frames, length = 5000, 2_100_000
    xing = large_mp3 + bytes(32) + b'Xing' + struct.pack('>III',3,frames,length)
    vbr = aq.profile('mp3', prefix=xing)
    assert vbr['bitrate_estimated'] and vbr['bitrate_kbps'] == 129 and vbr['quality_tier'] == 'standard'
    art = b'ID3\x04\0\0\x01\0\0\0'
    tagged = aq.profile('mp3', prefix=art, size=2_097_162+1_920_000, duration=120)
    assert tagged['bitrate_kbps'] == 128 and tagged['quality_tier'] == 'standard'
    wav = aq.profile('wav', prefix=extensible_wave(24))
    assert wav['quality_tier'] == 'hires' and wav['bit_depth'] == 24 and wav['sample_rate'] == 96000
    assert aq.profile('wav', prefix=extensible_wave(16))['quality_tier'] == 'lossless'
    for invalid in (extensible_wave(24, 6), extensible_wave(33), extensible_wave(24)[:62]):
        assert aq.profile('wav', prefix=invalid)['quality_tier'] == 'unknown'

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

    class SplitResponse(NoRange):
        status_code = 206
        headers = {'Content-Type':'application/octet-stream', 'Content-Range':'bytes 0-4095/31000000'}
        body = flac(24, 96000, 130) + bytes(4054)
        def iter_content(self, chunk_size):
            yield self.body[:2]
            yield self.body[2:17]
            yield self.body[17:130]
            yield self.body[130:]
        def close(self):
            self.closed = True

    with patch.object(app.requests, 'get', return_value=SplitResponse()):
        assert app._probe_audio_info(url) == (True, 31000000)
        assert aq.stream_fields(url, 'mp3') == ('flac', True, 'hires')
    error_page = SplitResponse()
    error_page.body = b'\xef\xbb\xbf  \r\n<HTML>Unavailable</HTML>'
    with patch.object(app.requests, 'get', return_value=error_page):
        assert not app._probe_audio_info(url)[0]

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
            yield small_mp3[:2]
            yield small_mp3[2:] + bytes(chunk_size - 4)
        def close(self):
            pass

    with patch.object(app.requests, 'get', return_value=ChangedStream()) as get:
        response = client.get('/api/stream/' + track['token'])
        assert response.mimetype == 'audio/mpeg'
        assert len(response.data) == 16384 and response.data.startswith(small_mp3)
        observed = client.get('/api/stream/' + track['token'] + '/quality').get_json()
        assert observed['quality_tier'] == 'standard' and observed['ext'] == 'mp3'
        assert not observed['verified_lossless']
        assert aq.stream_fields('https://example.invalid/hires', 'flac') == ('mp3', False, 'standard')
        assert get.call_count == 1 and 'download_url' not in observed

    # Playback can differ from the probe. Inspect and replay the prefix exactly
    # once, keep nonzero ranges intact, and never send an error page as audio.
    route = '/api/stream/' + track['token']
    part = SplitResponse()
    with patch.object(app.requests, 'get', return_value=part):
        response = client.get(route, headers={'Range':'bytes=0-4095'})
        assert response.status_code == 206 and response.mimetype == 'audio/flac'
        assert response.data == part.body and part.closed
        assert client.get(route+'/quality').get_json()['quality_tier'] == 'hires'
    tail = SplitResponse()
    tail.headers = dict(part.headers, **{'Content-Range': 'bytes 4096-4195/31000000'})
    tail.body = b'<' + bytes(99)
    with patch.object(app.requests, 'get', return_value=tail):
        response = client.get(route, headers={'Range':'bytes=4096-4195'})
        assert response.status_code == 206 and response.data == tail.body
        assert client.get(route+'/quality').get_json()['quality_tier'] == 'hires'
    with patch.object(app.requests, 'get', return_value=error_page):
        assert client.get(route).status_code == 502

    # Nonzero STREAMINFO IDs match even across CDN changes and tag changes.
    # A stable URL with a new format must instead be allowed to switch.
    url_a, url_b = 'https://example.invalid/a', 'https://example.invalid/b'
    for url in (url_a, url_b):
        aq.remember_probe(url, flac(24,96000,120,7))
    first = app.REGISTRY.add_persisted(dict(record,download_url=url_a))[1]
    def resolve_alias():
        with patch.object(app, '_direct_qq_vkeys_url', return_value=dict(
                url=url_b, ext='flac', size_bytes=30_000_000, headers={}, file_size='30MB',
                lossless=True, quality_tier='hires')):
            return client.post('/api/resolve', json=dict(track=first,track_id=first['track_id'],
                               quality='hires',force_quality=True)).get_json()
    alias = resolve_alias()
    assert alias['same_audio'] and not alias['same_stream'] and 'pcm_id' not in alias
    first = alias
    aq.remember_probe(url_b, flac(24,48000,120,8))
    assert not app.REGISTRY.find_cached_by_tid(record['track_id']+'@@hires')[0]
    changed = resolve_alias()
    assert not changed['same_audio'] and not changed['same_stream'] and changed['sample_rate'] == 48000
    assert changed['different_audio']
    aq.remember_probe(url_b, flac(24,48000,120,9))
    assert not app.REGISTRY.find_cached_by_tid(record['track_id']+'@@hires')[0]

    def play(prefix, total=31_000_000):
        tok, _ = app.REGISTRY.add_persisted(dict(record,download_url=url_b))
        part = SplitResponse()
        part.body = prefix.ljust(4096,b'\0')
        part.headers = dict(part.headers, **{'Content-Range': f'bytes 0-4095/{total}'})
        with patch.object(app.requests, 'get', return_value=part):
            assert client.get('/api/stream/'+tok).data == part.body
        return tok
    def compare(tok, old):
        proof = client.get('/api/stream/'+tok+'/quality?compare='+old).get_json()
        assert not {'pcm_id','prefix_id','prefix_digest','download_url'}.intersection(proof)
        return proof['same_audio'], proof['different_audio'], proof['same_prefix']
    first_play = play(flac(24,48000,120,6))
    assert compare(play(flac(24,48000,120,6)+b'different-tag'),first_play) == (True,False,False)
    assert compare(play(flac(24,48000,120,8)),first_play) == (False,True,False)
    assert compare(play(flac(24,48000,120,0)),first_play) == (False,False,False)
    first_play = play(large_mp3)
    assert compare(play(large_mp3),first_play) == (False,False,True)
    assert compare(play(large_mp3,31_000_001),first_play) == (False,False,False)
    assert compare(play(large_mp3),'expired') == (False,False,False)

    # Same-ID fallbacks can silently supply a lower tier in the first reply.
    # Check both the order of requests and the resulting measured format.
    def fixture_lookup(url, **kwargs):
        from unittest.mock import Mock
        params = kwargs['params']
        step = params.get('quality') or params['br']
        stream = 'https://example.invalid/candidate/' + str(step)
        aq.remember_probe(stream, {14:small_mp3,11:flac(24,96000),740:flac(16,44100),999:flac(24,96000)}[step])
        return Mock(status_code=200,json=lambda:dict(url=stream,data=dict(url=stream)))
    with patch.object(app.requests, 'get', side_effect=fixture_lookup) as gets, \
            patch.object(app,'_probe_audio_info',return_value=(True,12_000_000)):
        assert app._direct_qq_vkeys_url('fixture',quality='hires')['quality_tier'] == 'hires'
        assert app._direct_netease_gdstudio_url('fixture','lossless')['quality_tier'] == 'lossless'
        assert app._direct_netease_gdstudio_url('fixture','hires')['quality_tier'] == 'hires'
        assert [call.kwargs['params'].get('quality') or call.kwargs['params']['br']
                for call in gets.call_args_list] == [14,11,740,999]

    # A strong source match may outrank an MP3, but a live performance or
    # different edit in an HD container must not supersede the studio version.
    via = 'https://example.invalid/alternate'
    aq.remember_probe(via, flac(24,96000))
    studio = dict(record, download_url=via, ext='flac', file_size_bytes=31_000_000)
    direct_low = direct('test', 'standard', None)
    from contextlib import ExitStack
    with ExitStack() as mocked:
        primary = mocked.enter_context(patch.object(app, '_direct_qq_vkeys_url', return_value=direct_low))
        migu = mocked.enter_context(patch.object(app, '_direct_migu_resolve_for_quality', return_value=None))
        for name in ('_direct_qq_turbo_records', '_direct_kugou_turbo_records',
                     '_direct_soda_turbo_records', '_direct_kuwo_search_records'):
            mocked.enter_context(patch.object(app, name, return_value=[]))
        alternates = mocked.enter_context(patch.object(app, '_direct_netease_turbo_records',
            return_value=[dict(studio, song_name='Test (Live)'), dict(studio, duration_sec=200)]))
        locked_req = dict(track=record,track_id=record['track_id'],quality='hires',force_quality=True,exact_source=True)
        locked = client.post('/api/resolve',json=locked_req)
        assert locked.get_json()['quality_tier'] == 'standard' and not alternates.called
        primary.return_value = None
        assert client.post('/api/resolve',json=locked_req).status_code == 503 and not alternates.called
        primary.return_value = direct_low
        assert app.smart_resolve_track(record, quality='hires', force_quality=True)[1]['quality_tier'] == 'standard'
        alternates.return_value = [studio]
        assert app.smart_resolve_track(record, quality='hires', force_quality=True)[1]['quality_tier'] == 'hires'
        primary.return_value = direct('test', 'high', None)
        assert app.smart_resolve_track(record, quality='lossless', force_quality=True)[1]['quality_tier'] == 'hires'
        # Migu must take part even when QQ and NetEase both work.
        alternates.return_value = [dict(studio, download_url=direct_low['url'])]
        migu.return_value = dict(direct('test', 'hires', None), identifier='mg1')
        best = app.smart_resolve_track(record, quality='hires', force_quality=True)[1]
        assert best['source_id'] == 'MiguMusicClient' and best['quality_tier'] == 'hires'
        migu.return_value = dict(migu.return_value, song_name='Test (Live)')
        assert app.smart_resolve_track(record, quality='hires', force_quality=True)[1]['quality_tier'] == 'high'
        migu.return_value = None
        # An extended catalogue can also supply the highest measured tier.
        # Trust only registry tokens. Never use a URL from a merged browser row.
        extra = app.REGISTRY.add_persisted(dict(studio, source_id='ExampleMusicClient'))[0]
        wrong = app.REGISTRY.add_persisted(dict(studio, song_name='Other', download_url=via+'-wrong'))[0]
        with patch.object(app, '_probe_audio_info', return_value=(True,31_000_000)) as verify:
            row = dict(record, _merged_sources=[{'token':wrong},{'token':extra},{'download_url':'https://invalid.invalid'}])
            result = client.post('/api/resolve', json=dict(locked_req,track=row,exact_source=False)).get_json()
            assert result['source_id']=='ExampleMusicClient' and result['quality_tier']=='hires'
            assert [c.args[0] for c in verify.call_args_list]==[via]
        alternates.return_value = [studio]
        aq.remember_probe(via, flac(24,96000,30))
        assert app.smart_resolve_track(record, quality='hires', force_quality=True)[1]['quality_tier'] == 'high'
        # A phone using its default "highest available" must be able to
        # play a desktop recording when its original directory disappears.
        primary.return_value = None
        alternates.return_value = []
        local = dict(record, track_id='QQMusicClient:saved', identifier='saved')
        saved_url = 'https://example.invalid/saved'
        saved = dict(local, download_url=saved_url, cookies={'fixture': 'private'}, ext='flac')
        aq.remember_probe(saved_url, flac(16, 44100, 120))
        with patch.object(app, '_probe_audio_info', return_value=(True, 20_000_000)) as verify:
            # A URL handed in by a client is not a server record.
            assert app.smart_resolve_track(saved, quality='hires') == (None, None)
            assert not verify.called
            _, backup = app.smart_resolve_track(saved, quality='hires', stored_record=True)
            assert backup['quality_tier'] == 'lossless' and verify.call_args.kwargs['cookies']==saved['cookies']
            _, recent = app.smart_resolve_track(local, quality='high')
            assert recent['quality_tier']=='lossless' and verify.call_count==2
            assert app.smart_resolve_track(local, quality='high', exact_source=True)==(None,None)
            assert app.smart_resolve_track(local, quality='high', force_quality=True)==(None,None)
            assert verify.call_count==2
            verify.return_value = (False, 0)
            assert app.smart_resolve_track(local, quality='hires')==(None,None)
            verify.return_value = (True, 20_000_000)
            assert app.smart_resolve_track(dict(local, song_name='Other'), quality='hires')==(None,None)
            aq.remember_probe(saved_url, flac(16, 44100, 30))
            assert app.smart_resolve_track(saved, quality='hires', stored_record=True)==(None,None)
            aq.remember_probe(saved_url, flac(16, 44100, 120))
            aq.remember_probe(via, flac(24, 96000, 120))
            alternates.return_value = [studio]
            _, upgraded = app.smart_resolve_track(saved, quality='hires', stored_record=True)
            assert upgraded['quality_tier']=='hires'
            # The automatic queue can take a cache hit, the visible playability
            # check must revalidate it, even at the requested tier.
            alternates.return_value = []
            verify.return_value = (False,0)
            assert app.smart_resolve_track(local,quality='hires')[1]['quality_tier']=='hires'
            assert client.post('/api/resolve',json=dict(track=local, track_id=local['track_id'],
                       check_audio=True, quality='hires')).status_code == 503
            # A catalogue that fails with "title artist" succeeds with the title
            # alone. A short non-playable entry must not veto a longer master.
            src = dict(local, track_id='SodaMusicClient:stale', identifier='stale',
                       source_id='SodaMusicClient',duration_sec=149,song_name='追梦赤子心',singers='GALA乐队')
            master = dict(studio, duration_sec=317, singers='GALA', song_name=src['song_name'])
            aq.remember_probe(via, flac(24,96000,317))
            alternates.reset_mock()
            alternates.side_effect = lambda term, **kwargs: [master] if term == src['song_name'] else []
            result = app.smart_resolve_track(src, quality='hires',force_quality=True)[1]
            assert result and result['duration_sec']==317 and result['singers']=='GALA', result
            assert [call.args[0] for call in alternates.call_args_list]==['追梦赤子心 GALA乐队','追梦赤子心']
            alternates.side_effect = None
    with wave.open(os.path.join(app.DOWNLOAD_DIR, 'silent.wav'), 'wb') as test:
        test.setparams((2,3,48000,0,'NONE','not compressed'))
        test.writeframes(bytes(288000))
    item = app._scan_local_downloads()[0]
    assert item['sample_rate'] == 48000 and item['bit_depth'] == 24 and item['quality_tier'] == 'hires'
    # A wrong extension must not pick an incompatible decoder. Check the
    # suffix and out-of-range reads issued by some media elements.
    mislabeled = Path(app.DOWNLOAD_DIR) / 'fixture.mp3'
    mislabeled.write_bytes(flac(16,44100,120,9)+bytes(16384)+b'TAIL')
    assert any(r['local_path']=='fixture.mp3' and r['quality_tier']=='lossless' for r in app._scan_local_downloads())
    suffix = client.get('/api/downloads/stream/fixture.mp3',headers={'Range':'bytes=-4'})
    assert suffix.status_code == 206 and suffix.mimetype == 'audio/flac' and suffix.data == b'TAIL'
    suffix.close()
    assert client.get('/api/downloads/stream/fixture.mp3',headers={'Range':'bytes=999999-'}).status_code == 416
    if shutil.which('ffmpeg'):
        # This synthetic HLS fixture and all segments stay on disk. Substitute
        # the input path only; the stream runs through the shipping encoder.
        ff = ['ffmpeg','-nostdin','-loglevel','error','-y']
        index = str(Path(app.DOWNLOAD_DIR)/'signal.m3u8')
        subprocess.run(ff+['-f','lavfi','-i','anoisesrc=d=1:c=pink:s=100:r=48000:a=0.1','-ac','2',
                           '-c:a','aac','-b:a','160k','-f','hls','-hls_time','1',index],check=True)
        tok, _ = app.REGISTRY.add_persisted(dict(record,protocol='HLS',download_url=url_a))
        popen = subprocess.Popen
        def fixture_hls(cmd, **kwargs):
            assert cmd[cmd.index('-i')+1] == url_a
            return popen([*ff,'-i',index]+cmd[cmd.index('-i')+2:], **kwargs)
        with patch.object(subprocess,'Popen',side_effect=fixture_hls):
            served = client.get('/api/stream/'+tok)
            assert served.mimetype == 'audio/flac' and served.data.startswith(b'fLaC')
            served.close()
        pcm = ['-c:a','pcm_s24le','-f','s24le','pipe:1']
        original = subprocess.check_output(ff+['-i',index]+pcm)
        assert original and original == subprocess.check_output(ff+['-i','pipe:0']+pcm,input=served.data)
        print('PASS synthesized HLS transport, 24-bit decoded samples match')
    print('PASS: formats, bitrate, split headers, Range, MIME changes, error documents, stable IDs, 4 tier switches, cache, FLAC identity, preview rejection, lossless choice, stream downgrade, 24-bit and extensible WAV')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=str(Path(tmp) / 'downloads'))
        check()
