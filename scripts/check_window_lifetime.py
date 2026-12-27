"""Regression for packaged-browser fallback, stalled metadata and clean profiles."""
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / 'desktop/cross_platform')]


def check():
    import attune_desktop as desktop
    from attune import server
    from attune.browser_session import session
    client = server.app.test_client()
    origin = 'http://127.0.0.1:6088'
    clock = [125.0]

    def ping(token, close=False, ip='127.0.0.1', host=origin):
        return client.post('/api/browser-session', json=dict(token=token, close=close),
                           base_url=origin, headers={'Origin': host},
                           environ_base={'REMOTE_ADDR': ip}).status_code

    with patch('attune.browser_session.time.monotonic', lambda: clock[0]):
        key = session.begin()
        assert ping(key, ip='192.168.90.11') == 403
        assert ping(key, host='https://other.invalid') == 403
        assert ping('incorrect') == 404
        clock[0] += 91
        assert not session.wait()
        assert ping(key) == 404

        def browser(url):
            key = url.removeprefix(origin + '/#attune-window=')
            assert len(key) == 32 and ping(key) == 204
            clock[0] += 150
            assert session.deadline > clock[0]
            assert ping(key, True) == 204
            clock[0] += 4
            assert ping(key) == 204
            clock[0] += 10
            assert session.deadline > clock[0]
            assert ping(key, True) == 204
            clock[0] += 9
            return True

        with patch.object(desktop, '_owns_backend', True), patch.object(desktop.webbrowser, 'open', browser), \
                patch.object(desktop, '_message') as prompt:
            desktop._open_browser_player(origin+'/')
            assert session.key is None
            prompt.assert_not_called()
        with patch.object(desktop, '_owns_backend', False), patch.object(desktop.webbrowser, 'open') as visit:
            desktop._open_browser_player(origin+'/')
            visit.assert_called_once_with(origin+'/')
            assert session.key is None
    valid = Mock(status_code=200)
    valid.json.return_value = {'result': {'songs': [
        {'id': 123, 'name': '试音', 'dt': 165000, 'artists': [{'name': '样本'}]}]}}
    malformed = Mock(status_code=200)
    malformed.json.side_effect = ValueError('incomplete')
    for post in (server.requests.Timeout('timeout'), malformed, Mock(status_code=503), valid,
                 Mock(status_code=401), Mock(status_code=403), Mock(status_code=429)):
        with patch.object(server.requests, 'post', side_effect=[post]) as request, \
                patch.object(server.requests, 'get', return_value=valid) as fallback:
            found = server._direct_netease_turbo_records('试音', limit=3, catalog_page=2)
            if getattr(post, 'status_code', 0) in (401, 403, 429):
                assert not found and not fallback.called
                continue
            assert len(found) == 1 and found[0]['song_name'] == '试音'
            assert fallback.call_count == (0 if post is valid else 1)
            if fallback.called:
                assert request.call_args.kwargs['data'] == fallback.call_args.kwargs['params']
    print('PASS standalone browser startup, reload/exit and catalogue fallback')


if __name__ == '__main__':
    with TemporaryDirectory(prefix='知音 clean install ') as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(Path(tmp)/'data'),
                          ATTUNE_DOWNLOAD_DIR=str(Path(tmp)/'downloads'), MUSICDL_ACCESS_KEY='')
        check()
