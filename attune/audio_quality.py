"""Small bounded audio probes. A container says nothing about mastering or provenance."""
import hashlib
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


def id3_length(buf):
    if len(buf) < 10 or not buf.startswith(b'ID3') or any(b & 128 for b in buf[6:10]):
        return 0
    return 10 + sum(b << (7 * i) for i, b in enumerate(buf[6:10][::-1]))


def local_prefix(fp):
    """Skip a large embedded artwork tag without reading the artwork."""
    prefix = fp.read(4096)
    offset = id3_length(prefix)
    if offset and offset + 128 > len(prefix):
        fp.seek(offset)
        return fp.read(4096)
    return prefix


def inspect_header(buf):
    """Read at most a prefix. Never decode audio or assume an ID3 tag means MP3."""
    if not buf:
        return {}
    buf = bytes(buf[:4096])
    offset = id3_length(buf)
    if offset:
        return dict(inspect_header(buf[offset:]), tag_bytes=offset)
    if buf.startswith(b'fLaC'):
        info = {'ext': 'flac'}
        if len(buf) >= 42 and buf[4] & 127 == 0 and buf[5:8] == b'\0\0"':
            packed = int.from_bytes(buf[18:26], 'big')
            info.update(sample_rate=packed >> 44, bit_depth=((packed >> 36) & 31) + 1,
                        channels=((packed >> 41) & 7) + 1, frames=packed & ((1 << 36) - 1))
            # STREAMINFO's optional decoded-sample identifier survives retagging.
            # Only use nonzero, complete identifiers, privately, for equality.
            if (info['frames'] and any(buf[26:42]) and 8000 <= info['sample_rate'] <= 768000
                    and 4 <= info['bit_depth'] <= 32):
                info['pcm_id'] = buf[18:42]
        return info
    def le(pos, size=2):
        return int.from_bytes(buf[pos:pos + size], 'little')
    if buf.startswith(b'MAC '):
        info = {'ext': 'ape'}
        start = le(8, 4)
        if le(4) >= 3980 and 52 <= start <= len(buf) - 24:
            info.update(sample_rate=le(start + 20, 4), bit_depth=le(start + 16), channels=le(start + 18))
        return info
    if buf.startswith(b'RIFF') and buf[8:12] == b'WAVE':
        # Broadcast WAV files can have JUNK, LIST or bext before fmt. Each
        # chunk is padded to an even boundary. Stay inside the bounded prefix.
        info = {'ext': 'wav'}
        pos = 12
        while pos + 8 <= len(buf):
            size = le(pos + 4, 4)
            start = pos + 8
            if buf[pos:pos + 4] != b'fmt ':
                pos = start + size + (size & 1)
                continue
            if size < 16 or start + 16 > len(buf):
                break
            fmt = le(start)
            channels, rate = le(start + 2), le(start + 4, 4)
            width = bits = le(start + 14)
            if fmt == 0xfffe:  # WAVE_FORMAT_EXTENSIBLE
                if size < 40 or start + 40 > len(buf) or not 22 <= le(start + 16) <= size - 18:
                    break
                # Check the complete KSDATAFORMAT subtype GUID. A container
                # can hold e.g. 16 valid bits of PCM in a 32-bit sample slot.
                if buf[start + 28:start + 40] != bytes.fromhex('00001000800000aa00389b71'):
                    break
                fmt, bits = le(start + 24, 4), le(start + 18)
            if (fmt in (1, 3) and channels and 0 < bits <= width <= 64 and width % 8 == 0
                    and (fmt == 1 or bits == width and bits in (32, 64))
                    and le(start + 12) == channels * width // 8):
                info.update(sample_rate=rate, bit_depth=bits, channels=channels)
            break
        return info
    if buf.startswith(b'OggS'):
        return {'ext': 'ogg'}
    if buf[4:8] == b'ftyp':
        return {'ext': 'm4a'}
    if len(buf) >= 4 and buf[0] == 255 and buf[1] & 0xe6 == 0xe2:
        version, idx, sr = (buf[1] >> 3) & 3, buf[2] >> 4, (buf[2] >> 2) & 3
        if version != 1 and 0 < idx < 15 and sr != 3:
            rates = (0,32,40,48,56,64,80,96,112,128,160,192,224,256,320) if version == 3 else (0,8,16,24,32,40,48,56,64,80,96,112,128,144,160)
            rate = (44100,48000,32000)[sr] // {0:4,2:2,3:1}[version]
            # The first frame of a tagged or variable-rate file can carry a
            # dummy bitrate. Prefer the actual byte/frame counts in the header.
            info = dict(ext='mp3', sample_rate=rate, channels=1 if buf[3] >> 6 == 3 else 2)
            marker = max(buf.find(b'Xing', 4, 48), buf.find(b'Info', 4, 48))
            frames = size = 0
            if marker >= 0:
                if len(buf) >= marker+16 and buf[marker+7] & 3 == 3:
                    frames = int.from_bytes(buf[marker+8:marker+12], 'big')
                    size = int.from_bytes(buf[marker+12:marker+16], 'big')
            elif buf[36:40] == b'VBRI':
                if len(buf) >= 54:
                    size = int.from_bytes(buf[46:50], 'big')
                    frames = int.from_bytes(buf[50:54], 'big')
            else:
                info['bitrate_kbps'] = rates[idx]
            if frames and size:
                samples = frames * (1152 if version == 3 else 576)
                avg = round(size * 8 * rate / samples / 1000)
                if 1 <= avg <= 350:
                    info.update(frames=samples, bitrate_kbps=avg, average=True)
            return info
    return {}


def _recent_probe(url):
    when, metrics = _probes.get(url, (0, {}))
    return metrics if time.monotonic() - when < _PROBE_TTL else {}


def pcm_identity(url, prefix=None):
    with _lock:
        return (inspect_header(prefix) if prefix else _recent_probe(url)).get('pcm_id')


def prefix_identity(url, total, prefix=None):
    """Matching first 4 KiB and length is a hint, never proof of equal audio."""
    if _number(total) < 4096:
        return None
    if prefix is None:
        with _lock:
            digest = _recent_probe(url).get('prefix_digest')
    else:
        digest = hashlib.sha256(prefix[:4096]).digest() if len(prefix) >= 4096 else None
    return (_number(total), digest) if digest else None


def remember_probe(url, prefix, bitrate=0):
    """The cache contains only parsed technical fields, never media or response bodies."""
    if not url:
        return
    with _lock:
        info = inspect_header(prefix) if prefix else _recent_probe(url)
        if prefix and len(prefix) >= 4096:
            info['prefix_digest'] = hashlib.sha256(prefix[:4096]).digest()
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
    channels = _number(measured.get('channels'))
    seconds = measured.get('frames', 0) / hz if hz else 0
    estimated = bool(measured.get('average'))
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
        # Do not carry over an advertised MP3 bitrate from a previous source.
        # A lossless container's average compressed rate is not its PCM rate.
        if not local:
            br = 0
        length = seconds or _number(duration)
        if not br and _number(size) and length:
            br = round(_number(size) * 8 / length / 1000)
            estimated = True
    elif ext in ('flac', 'ape', 'wav', 'alac'):
        if not local:
            br = 0
        tier = 'unknown'
    else:
        if not measured.get('bitrate_kbps') and not local:
            media_bytes = max(0, _number(size) - measured.get('tag_bytes', 0))
            if media_bytes and _number(duration):
                br = round(media_bytes * 8 / _number(duration) / 1000)
                # Unreliable source duration or an implausibly large tag is not a bitrate.
                if (br > 350 and ext == 'mp3') or br > 600:
                    br = 0
                else:
                    basis = 'estimate'
            elif br:
                basis = 'declared'
                if (br > 350 and ext == 'mp3') or br > 600:
                    br = 0  # service quality selectors (740 / 999) are not bitrates
        tier = 'unknown' if not br or basis == 'declared' else ('high' if br >= 240 else 'standard')
    label = {'standard':'标准', 'high':'高品质', 'lossless':'无损格式', 'hires':'Hi-Res', 'unknown':'待确认'}[tier]
    return dict(ext=ext, lossless=lossless, verified_lossless=lossless, quality_tier=tier, quality_label=label,
                sample_rate=hz, bit_depth=bits, channels=channels, stream_duration=round(seconds, 3),
                bitrate_kbps=br, bitrate_estimated=estimated or basis == 'estimate', quality_basis=basis)


def for_record(rec, url='', prefix=None):
    if (rec.get('protocol') or '').upper() == 'HLS':
        # The desktop player transports decoded samples as FLAC. That does
        # not establish whether the original HLS codec was lossless.
        return dict(profile('flac'), quality_basis='transcoded', quality_label='HLS · 原始规格待确认')
    return profile(rec.get('ext'), url or rec.get('download_url'), bitrate=rec.get('bitrate'), size=rec.get('file_size_bytes'),
                   duration=rec.get('duration_sec'), prefix=prefix)


def sample_seconds(record):
    """Use the measured CBR frame and byte count for common preview cuts only."""
    with _lock:
        metrics = _recent_probe(record.get('download_url'))
    if metrics.get('ext') != 'mp3' or metrics.get('average') or not metrics.get('bitrate_kbps'):
        return 0
    size = _number(record.get('file_size_bytes')) - metrics.get('tag_bytes', 0)
    seconds = size * 8 / (metrics['bitrate_kbps'] * 1000)
    return next((cut for cut in (15, 30, 45, 60, 90) if abs(seconds - cut) < .4), 0)


def stream_fields(url, ext, bitrate=0):
    if bitrate:
        remember_probe(url, None, bitrate)
    info = profile(ext, url)
    return info['ext'], info['lossless'], info['quality_tier']


def preference(candidate, requested):
    tier = candidate.get('quality_tier')
    if tier not in _TIERS:
        return -5
    if requested == 'lossless' and tier == 'hires':
        # A higher-resolution lossless recording beats any compressed fallback.
        return -0.5
    return -abs(_TIERS.index(tier) - _TIERS.index(requested))
