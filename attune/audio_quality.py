"""Small bounded audio probes. A container says nothing about mastering or provenance."""
import math
import threading
import time
from collections import OrderedDict

_probes = OrderedDict()
_lock = threading.Lock()
_TIERS = ('standard', 'high', 'lossless', 'hires')
_PROBE_TTL = 15 * 60


def _number(value):
    try:
        n = float(value)
        return round(n) if math.isfinite(n) and n > 0 else 0
    except (ValueError, TypeError, OverflowError):
        return 0


def inspect_header(buf):
    """Read at most a prefix. Never decode audio or assume an ID3 tag means MP3."""
    if not buf:
        return {}
    buf = bytes(buf[:4096])
    if buf.startswith(b'ID3') and len(buf) >= 10:
        offset = 10 + sum((b & 127) << (7 * i) for i, b in enumerate(buf[6:10][::-1]))
        buf = buf[offset:]
    if buf.startswith(b'fLaC'):
        info = {'ext': 'flac'}
        if len(buf) >= 42 and buf[4] & 127 == 0 and buf[5:8] == b'\0\0"':
            packed = int.from_bytes(buf[18:26], 'big')
            info.update(sample_rate=packed >> 44, bit_depth=((packed >> 36) & 31) + 1)
        return info
    def le(pos, size=2):
        return int.from_bytes(buf[pos:pos + size], 'little')
    if buf.startswith(b'MAC '):
        info = {'ext': 'ape'}
        start = le(8, 4)
        if le(4) >= 3980 and 52 <= start <= len(buf) - 24:
            info.update(sample_rate=le(start + 20, 4), bit_depth=le(start + 16))
        return info
    if buf.startswith(b'RIFF') and buf[8:12] == b'WAVE':
        if buf[12:16] == b'fmt ' and le(20) in (1, 3) and len(buf) >= 36:
            return dict(ext='wav', sample_rate=le(24, 4), bit_depth=le(34))
        return {'ext': 'wav'}
    if buf.startswith(b'OggS'):
        return {'ext': 'ogg'}
    if buf[4:8] == b'ftyp':
        return {'ext': 'm4a'}
    if len(buf) >= 4 and buf[0] == 255 and buf[1] & 0xe6 == 0xe2:
        version, idx, sr = (buf[1] >> 3) & 3, buf[2] >> 4, (buf[2] >> 2) & 3
        if version != 1 and 0 < idx < 15 and sr != 3:
            rates = (0,32,40,48,56,64,80,96,112,128,160,192,224,256,320) if version == 3 else (0,8,16,24,32,40,48,56,64,80,96,112,128,144,160)
            rate = (44100,48000,32000)[sr] // {0:4,2:2,3:1}[version]
            # The first frame of a VBR file can carry a dummy rate.
            br = 0 if b'Xing' in buf[:48] or b'VBRI' in buf[:48] else rates[idx]
            return dict(ext='mp3', sample_rate=rate, bitrate_kbps=br)
    return {}


def _recent_probe(url):
    when, metrics = _probes.get(url, (0, {}))
    return metrics if time.monotonic() - when < _PROBE_TTL else {}


def remember_probe(url, prefix, bitrate=0):
    """The cache contains only parsed technical fields, never media or response bodies."""
    if not url:
        return
    with _lock:
        info = inspect_header(prefix) if prefix else _recent_probe(url)
        if bitrate and not info.get('bitrate_kbps'):
            info = dict(info, stated_bitrate=bitrate)
        _probes[url] = (time.monotonic(), info)
        _probes.move_to_end(url)
        if len(_probes) > 512:
            _probes.popitem(last=False)


def profile(ext='', url='', bitrate=0, size=0, duration=0, sample_rate=0, bit_depth=0, prefix=None, local=False):
    with _lock:
        measured = inspect_header(prefix) if prefix else _recent_probe(url)
    ext = str(measured.get('ext') or ext or '').lower().lstrip('.')
    hz = _number(measured.get('sample_rate') or (sample_rate if local else 0))
    bits = _number(measured.get('bit_depth') or (bit_depth if local else 0))
    if not 8000 <= hz <= 768000 or not 4 <= bits <= 64:
        bits = 0
        if not 8000 <= hz <= 768000:
            hz = 0
    br = _number(measured.get('bitrate_kbps') or measured.get('stated_bitrate') or bitrate)
    if br > 10000:
        br = round(br / 1000)
    basis = 'header' if measured.get('ext') else 'declared'
    if local and (br or bits or hz):
        basis = 'local'
    # Extensions, API values and even a four-byte magic alone are insufficient.
    # Only trust a decoded stream header. WAV also needs an explicit PCM subtype.
    lossless = bool(ext in ('flac', 'ape', 'wav') and measured.get('bit_depth') and
                    measured.get('sample_rate') and bits and hz)
    if lossless:
        # Conservative Hi-Res label. Never infer bit depth from the size or the request.
        tier = 'hires' if bits >= 24 and hz >= 48000 else 'lossless'
    elif ext in ('flac', 'ape', 'wav', 'alac'):
        tier = 'unknown'
    else:
        if not measured.get('bitrate_kbps') and not local:
            if br:
                basis = 'declared'
            elif _number(size) and _number(duration):
                br = round(_number(size) * 8 / _number(duration) / 1000)
                # Unreliable source duration or an implausibly large tag is not a bitrate.
                if br > 350 and ext == 'mp3':
                    br = 0
                else:
                    basis = 'estimate'
        tier = 'unknown' if not br else ('high' if br >= 240 else 'standard')
    label = {'standard':'标准', 'high':'高品质', 'lossless':'无损格式', 'hires':'Hi-Res', 'unknown':'待确认'}[tier]
    return dict(ext=ext, lossless=lossless, verified_lossless=lossless, quality_tier=tier, quality_label=label,
                sample_rate=hz, bit_depth=bits, bitrate_kbps=br, quality_basis=basis)


def for_record(rec, url='', prefix=None):
    if (rec.get('protocol') or '').upper() == 'HLS':
        return dict(profile('mp3', bitrate=192), quality_basis='transcoded')
    return profile(rec.get('ext'), url or rec.get('download_url'), bitrate=rec.get('bitrate'), size=rec.get('file_size_bytes'),
                   duration=rec.get('duration_sec'), prefix=prefix)


def stream_fields(url, ext, bitrate=0):
    if bitrate:
        remember_probe(url, None, bitrate)
    info = profile(ext, url)
    return info['ext'], info['lossless'], info['quality_tier']


def preference(candidate, requested):
    tier = candidate.get('quality_tier')
    if tier not in _TIERS:
        return -5
    return -abs(_TIERS.index(tier) - _TIERS.index(requested))
