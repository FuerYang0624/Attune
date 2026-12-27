"""One isolated Attune sync on emulator loopback. Never serve any audio."""
import argparse
import os
from pathlib import Path
import sys
import tempfile
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))


def no_outbound(event, args):
    if event in ('socket.connect', 'socket.sendto'):
        raise AssertionError('Unexpected outbound request')


def serve(root, field):
    from werkzeug.serving import make_server
    from flask import request, abort
    from attune import server

    folder = root / 'downloads'
    assert Path(server.get_active_download_dir()).resolve() == folder.resolve()
    folder.mkdir(exist_ok=True)
    tracks = [
        dict(track_id='SodaMusicClient:' + str(711 + i), source_id='SodaMusicClient',
             song_name=title, singers='旧署名', duration_sec=30, is_preview=True,
             neteaseId='33', token='expired')
        for i, title in enumerate(('试音北岸', '试音西站', '试音南湖'))
    ]
    if field:
        with wave.open(str(folder / '已存测试 - 测试.wav'), 'wb') as signal:
            signal.setparams((1, 2, 44100, 44100, 'NONE', 'NONE'))
            signal.writeframes(bytes(88200))
        tracks.append(dict(song_name='已存测试', track_id='LocalTest:1'))
    server.PLAYLISTS.create_playlist('独立连播样本', tracks)
    original = server.PLAYLISTS.export_all()
    received = []

    @server.app.before_request
    def accept_only_merge():
        if request.path != '/api/sync/lan-merge' or request.method != 'POST':
            abort(404)
        data = request.get_json()
        if bool(data.get('catalogue_only')) != field:
            abort(400)

    @server.app.after_request
    def count(reply):
        if reply.status_code == 200:
            playlists = reply.get_json()['playlists']
            titles = [t['song_name'] for p in playlists for t in p['tracks']]
            assert titles == [t['song_name'] for t in tracks[:3]]
            if field:
                assert reply.get_json()['excluded_downloads'] and server.PLAYLISTS.export_all() == original
            received.append(True)
        return reply

    with make_server('127.0.0.1', 0, server.app) as http:
        http.timeout = 120
        print('http://10.0.2.2:' + str(http.server_port), flush=True)
        http.handle_request()
    assert received == [True]
    print('Three titles sent. Desktop disconnected.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--field', action='store_true', help='Expect read-only sync and exclude a fourth file')
    args = parser.parse_args()
    sys.addaudithook(no_outbound)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(Path(tmp)/'data'),
                          ATTUNE_DOWNLOAD_DIR=str(Path(tmp)/'downloads'), MUSICDL_ACCESS_KEY='')
        serve(Path(tmp), args.field)
