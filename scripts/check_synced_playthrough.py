"""Offline integration test: a real LAN merge, relay and two natural media ends.

Run with the project's Python environment, playwright-core, Chrome and WebKit.
An optional first argument selects an extracted mobile package's www directory.
Only nonmusical PCM pulses generated here can be streamed. No external sockets.
"""
import io
import logging
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import wave

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def offline(event, args):
    if event in ('socket.connect', 'socket.sendto', 'socket.getaddrinfo'):
        host = args[0] if event == 'socket.getaddrinfo' else args[-1][0]
        if host not in ('localhost', '127.0.0.1', '::1'):
            raise AssertionError('Only the test server is allowed')


def test_pcm(index, seconds):
    data = io.BytesIO()
    with wave.open(data, 'wb') as audio:
        audio.setparams((2, 2, 48000, 0, 'NONE', ''))
        audio.writeframes((bytes([index, 0, 0, 0]) + bytes(1916)) * (100 * seconds))
    assert len(data.getvalue()) > 8 * 1024 * 1024
    return data.getvalue()


def play(root, assets, device=None):
    from attune import server
    from flask import request, Response, send_from_directory
    from werkzeug.serving import make_server

    assert Path(server.DATA_DIR).resolve().parent == root.resolve()
    app = server.app
    payloads = {}
    requests = []

    @app.get('/phone/<path:filename>')
    def phone(filename):
        return send_from_directory(str(assets), filename)

    @app.get('/fixture/<int:idx>.wav')
    def fixture(idx):
        payload = payloads[idx]
        requests.append((idx, request.headers.get('Range')))
        return Response(payload, mimetype='audio/wav', headers={
            'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=600',
        }).make_conditional(request, accept_ranges=True, complete_length=len(payload))

    logging.getLogger('werkzeug').setLevel(logging.WARNING)
    httpd = make_server('127.0.0.1', 0, app, threaded=True)
    origin = f'http://127.0.0.1:{httpd.server_port}'
    tracks = []
    for idx, title in enumerate(('北岸回声', '沿路信号'), 1):
        url = f'{origin}/fixture/{idx}.wav'
        duration = 45 + idx
        payloads[idx] = test_pcm(idx, duration)
        server.aq.remember_probe(url, payloads[idx][:4096])
        track = dict(track_id=f'NeteaseMusicClient:{idx}', source_id='NeteaseMusicClient',
                     identifier=str(idx), song_name=title, singers='测试歌手', ext='wav',
                     duration_sec=duration, duration=f'0:{duration}', download_url=url,
                     headers={'X-Test': 'desktop-secret'}, cookies={'dummy': 'desktop-secret'})
        assert server.aq.for_record(track)['quality_tier'] == 'lossless'
        tracks.append(track)
    server.PLAYLISTS.replace_all([dict(id='lanfixture', name='双端连续播放', tracks=tracks)])
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        if device:
            device(httpd, payloads, requests)
        else:
            subprocess.run(['node', str(ROOT / 'scripts' / 'synced_playthrough.cjs'), origin],
                           check=True, timeout=117)
        assert {idx for idx, _ in requests} == {1, 2}, requests
        print('PASS desktop WAV streams, each > 8 MiB', requests[:10])
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == '__main__':
    assets = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'mobile' / 'www'
    assert (assets / 'index.html').exists()
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(path / 'data'),
                          ATTUNE_DOWNLOAD_DIR=str(path / 'downloads'), MUSICDL_ACCESS_KEY='',
                          NO_PROXY='localhost,127.0.0.1', no_proxy='localhost,127.0.0.1')
        play(path, assets)
