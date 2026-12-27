"""Drive a clean, isolated Android emulator through actual playlist playback.

Run with a disposable AVD (external DNS disabled, no previously installed
Attune). Pass a signed APK. The test never enables remote WebView debugging
or needs release secrets. No personal library or remote music is used.
"""
import os
from pathlib import Path
import re
import sys
import tempfile
import time
from xml.etree import ElementTree as ET

from check_android import adb, APP_ID, tap, wait_for_control
from check_synced_playthrough import play, ROOT, offline


def ui():
    filename = '/sdcard/attune-ui.xml'
    adb('shell', 'uiautomator', 'dump', filename)
    return [node.attrib for node in ET.fromstring(adb('exec-out', 'cat', filename)).iter('node')
            if node.get('package') == APP_ID and node.get('bounds') != '[0,0][0,0]']


def click(x, y):
    adb('shell', 'input', 'tap', str(x), str(y))


def drive(server, payloads, requests):
    start = time.monotonic()
    def log(message):
        print(f'+{time.monotonic()-start:.2f}s', message, flush=True)

    tap('发现')
    tap('来源 57')
    tap('连接电脑')
    left, top, right, bottom = wait_for_control('连接同步')
    click(left // 2, (top + bottom) // 2)
    adb('shell', 'input', 'text', f'10.0.2.2:{server.server_port}')
    click((left + right) // 2, (top + bottom) // 2)
    tree = ui()
    expected = 'http://10.0.2.2:'+str(server.server_port)
    if not any(expected in node['text'] for node in tree):
        raise AssertionError('Connection did not complete')
    log('LAN merge completed')
    tap('返回设置')
    tap('我的')
    tap('双端连续播放 自建歌单 · 2 首')
    tap('播放全部')
    log('Play all selected. Awaiting both audio bodies')
    deadline = time.monotonic() + 25
    def prefetched(i):
        return any(n == i and header and header.endswith('-'+str(len(payloads[i])-1)) for n, header in requests)
    while not all(prefetched(idx) for idx in payloads):
        if time.monotonic() > deadline:
            raise AssertionError(('Missing prefetch',requests[:12]))
        time.sleep(.25)
    first = wait_for_control('北岸回声')
    assert first and APP_ID in adb('shell','dumpsys','media_session')
    server.shutdown()
    server.server_close()
    log('Test server offline after full ranges. Checking the media session and real UI progress')
    observed = {}
    deadline = time.monotonic() + 110
    previous = None
    wrapped = False
    while time.monotonic() < deadline:
        labels = [node['text'] for node in ui()]
        title = next((name for name in ('北岸回声', '沿路信号') if name in labels), None)
        times = [int(v[2:]) for v in labels if re.fullmatch('0:[0-5][0-9]', v)]
        if not title or len(times)<2:
            continue
        seconds, duration = times[:2]
        # Polling can miss the exact final frame when the default list
        # repeat has already wrapped. Only accept a complete second pass.
        if previous == '沿路信号' and title == '北岸回声':
            assert observed[previous][-1] >= 44 and seconds <= 4, 'Premature playlist restart'
            log('Automatic transition from second track to beginning of queue')
            wrapped = True
            break
        if title != previous:
            sessions = adb('shell','dumpsys','media_session')
            assert APP_ID in sessions and title in sessions, 'System media metadata missing'
            quality = next((s for s in labels if s.startswith('播放音质')), '')
            assert '16 bit' in quality and '48 kHz' in quality, 'Expected the actual PCM format'
            log(f'Media session active for {title} {seconds}/{duration} {quality}')
            previous = title
        assert duration == (46 if title == '北岸回声' else 47), 'Unexpected stream duration'
        observed.setdefault(title,[]).append(seconds)
        if title == '沿路信号' and seconds == 47:
            break
    log(f'Observed playheads {observed}')
    for title,duration in [('北岸回声',46),('沿路信号',47)]:
        samples=observed[title]
        assert len(samples) >= 5 and min(samples)<15 and max(samples)>=duration-6, 'Expected full playback'
        assert samples==sorted(samples), 'Unexpected restart'
    assert wrapped or observed['沿路信号'][-1]==47, 'Second file stopped before the end'
    log('PASS Android native LAN playback and offline advance on the packaged app')


if __name__=='__main__':
    apk=Path(sys.argv[1]).resolve()
    assert apk.is_file() and apk.suffix=='.apk'
    assert adb('shell','getprop','ro.kernel.qemu')=='1' or adb('shell','getprop','ro.boot.qemu')=='1'
    if adb('shell','pm','list','packages',APP_ID):
        raise SystemExit('Use a clean, disposable emulator')
    adb('install',str(apk))
    adb('shell','am','start','-W','-n',APP_ID+'/.MainActivity')
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(Path(tmp)/'data'),
                          ATTUNE_DOWNLOAD_DIR=str(Path(tmp)/'downloads'), MUSICDL_ACCESS_KEY='',
                          NO_PROXY='localhost,127.0.0.1', no_proxy='localhost,127.0.0.1')
        sys.addaudithook(offline)
        play(Path(tmp), ROOT/'mobile/www', device=drive)
