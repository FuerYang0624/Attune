# -*- coding: utf-8 -*-
"""
Attune (知音) — Local Neural AI Vocal & Accompaniment Stem Separator
==================================================================
Runs UVR-MDX-Net (UVR-MDX-NET-Inst_HQ_4.onnx) locally with:
  1. Fast pre-buffered HTTP download (eliminates ffmpeg remote streaming stalls)
  2. Progressive Window-First Separation: separates ~38s around current playback
     position FIRST (~3.8 seconds!) so you hear studio accompaniment right away
     while the rest of the full song finishes & caches in the background.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import threading
import time
import urllib.request
from pathlib import Path
from typing import Callable, Optional

MODEL_FILENAME = "UVR-MDX-NET-Inst_HQ_4.onnx"
MODEL_MIN_BYTES = 50 * 1024 * 1024
MODEL_URLS = [
    f"https://gh-proxy.com/https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/{MODEL_FILENAME}",
    f"https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/{MODEL_FILENAME}",
    f"https://ghfast.top/https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/{MODEL_FILENAME}",
]

SAMPLE_RATE = 44100
N_FFT = 5120
HOP_LENGTH = 1024
DIM_F = 2560
DIM_T = 256
COMPENSATE = 1.01
CHUNK_SAMPLES = HOP_LENGTH * (DIM_T - 1)  # 261,120 samples (~5.92s)
MAX_CACHED_STEMS = 36

_SESSION_LOCK = threading.Lock()
_ORT_SESSION = None
_ORT_PROVIDER = ""
_WINDOW_CACHE = None

_JOBS_LOCK = threading.Lock()
_JOBS: dict[str, dict] = {}


def _attune_home() -> Path:
    d = Path(os.environ.get("ATTUNE_DATA_DIR") or os.environ.get("LYRA_DATA_DIR") or (Path.home() / ".attune"))
    d.mkdir(parents=True, exist_ok=True)
    return d


def models_dir() -> Path:
    d = _attune_home() / "models"
    d.mkdir(parents=True, exist_ok=True)
    return d


def stems_dir() -> Path:
    d = _attune_home() / "stems"
    d.mkdir(parents=True, exist_ok=True)
    return d


def model_path() -> Path:
    return models_dir() / MODEL_FILENAME


def find_ffmpeg() -> Optional[str]:
    for cand in (
        shutil.which("ffmpeg"),
        "/opt/homebrew/bin/ffmpeg",
        "/usr/local/bin/ffmpeg",
        "/usr/bin/ffmpeg",
    ):
        if cand and os.path.isfile(cand) and os.access(cand, os.X_OK):
            return cand
    return None


def runtime_capabilities() -> dict:
    has_ort = False
    has_np = False
    providers: list[str] = []
    try:
        import numpy  # noqa: F401
        has_np = True
    except Exception:
        pass
    try:
        import onnxruntime as ort
        has_ort = True
        providers = list(ort.get_available_providers())
    except Exception:
        pass
    ff = find_ffmpeg()
    mp = model_path()
    model_ready = mp.is_file() and mp.stat().st_size >= MODEL_MIN_BYTES
    return {
        "available": bool(has_ort and has_np and ff),
        "has_onnxruntime": has_ort,
        "has_numpy": has_np,
        "has_ffmpeg": bool(ff),
        "ffmpeg": ff or "",
        "model_ready": model_ready,
        "model_name": MODEL_FILENAME,
        "providers": providers,
    }


def make_stem_key(identifier: str) -> str:
    return hashlib.sha1(str(identifier).encode("utf-8", errors="ignore")).hexdigest()[:16]


def get_cached_stems(stem_key: str) -> Optional[dict]:
    d = stems_dir() / stem_key
    accomp = d / "accomp.mp3"
    vocal = d / "vocal.mp3"
    if accomp.is_file() and accomp.stat().st_size > 8192 and vocal.is_file() and vocal.stat().st_size > 8192:
        try:
            accomp.touch()
        except Exception:
            pass
        return {
            "stem_key": stem_key,
            "accomp_path": str(accomp),
            "vocal_path": str(vocal),
            "accomp_url": f"/api/ai-vocal/stem/{stem_key}/accomp",
            "vocal_url": f"/api/ai-vocal/stem/{stem_key}/vocal",
        }
    return None


def _prune_old_stems() -> None:
    root = stems_dir()
    dirs = [p for p in root.iterdir() if p.is_dir()]
    if len(dirs) <= MAX_CACHED_STEMS:
        return
    dirs.sort(key=lambda p: p.stat().st_mtime)
    for old in dirs[: len(dirs) - MAX_CACHED_STEMS]:
        shutil.rmtree(old, ignore_errors=True)


def ensure_model_downloaded(progress_cb: Optional[Callable[[int, str], None]] = None) -> Path:
    mp = model_path()
    if mp.is_file() and mp.stat().st_size >= MODEL_MIN_BYTES:
        return mp

    tmp = mp.with_suffix(".onnx.tmp")
    last_err = None
    for url in MODEL_URLS:
        try:
            if progress_cb:
                progress_cb(2, "正在下载 AI 人声分离模型（约 56 MB，仅首次需要）…")
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"},
            )
            with urllib.request.urlopen(req, timeout=35) as resp:
                total = int(resp.headers.get("Content-Length") or 0)
                got = 0
                last_pct = -1
                with open(tmp, "wb") as out:
                    while True:
                        chunk = resp.read(262144)
                        if not chunk:
                            break
                        out.write(chunk)
                        got += len(chunk)
                        if total > 0 and progress_cb:
                            pct = min(99, max(2, int(got * 100 / total)))
                            if pct != last_pct:
                                last_pct = pct
                                progress_cb(pct, f"正在下载 AI 模型 {pct}%（{got/1048576:.1f}/{total/1048576:.1f} MB）")
            if tmp.stat().st_size >= MODEL_MIN_BYTES:
                tmp.replace(mp)
                return mp
            last_err = RuntimeError("模型文件不完整")
        except Exception as exc:
            last_err = exc
            try:
                tmp.unlink(missing_ok=True)
            except Exception:
                pass
    raise RuntimeError(f"AI 模型下载失败：{last_err}")


def _get_session(prefer_coreml: bool = False):
    global _ORT_SESSION, _ORT_PROVIDER
    with _SESSION_LOCK:
        if _ORT_SESSION is not None:
            return _ORT_SESSION, _ORT_PROVIDER
        import onnxruntime as ort

        mp = ensure_model_downloaded()
        opts = ort.SessionOptions()
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        cores = max(4, min(10, (os.cpu_count() or 8) // 2 or 4))
        opts.intra_op_num_threads = cores
        opts.inter_op_num_threads = 1

        avail = ort.get_available_providers()
        providers = []
        if prefer_coreml and "CoreMLExecutionProvider" in avail:
            providers.append(("CoreMLExecutionProvider", {"MLComputeUnits": "ALL"}))
        providers.append("CPUExecutionProvider")

        try:
            sess = ort.InferenceSession(str(mp), sess_options=opts, providers=providers)
        except Exception:
            sess = ort.InferenceSession(str(mp), sess_options=opts, providers=["CPUExecutionProvider"])
        _ORT_SESSION = sess
        _ORT_PROVIDER = (sess.get_providers() or ["CPUExecutionProvider"])[0]
        return _ORT_SESSION, _ORT_PROVIDER


def _prebuffer_remote_audio(input_source: str, stem_key: str, headers: Optional[dict] = None) -> tuple[str, Optional[Path]]:
    """Fast local download via requests before ffmpeg decode — avoids remote HTTP stalls!"""
    if not (input_source.startswith("http://") or input_source.startswith("https://")):
        return input_source, None
    import requests

    tmp = stems_dir() / f"_dl_{stem_key}_{int(time.time())}.bin"
    hdrs = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}
    if headers:
        hdrs.update({k: str(v) for k, v in headers.items() if v})
    try:
        with requests.get(input_source, headers=hdrs, stream=True, timeout=(8, 20)) as r:
            r.raise_for_status()
            got = 0
            with open(tmp, "wb") as fp:
                for blk in r.iter_content(chunk_size=131072):
                    if blk:
                        fp.write(blk)
                        got += len(blk)
                        if got > 80 * 1024 * 1024:
                            break
        if tmp.is_file() and tmp.stat().st_size > 8192:
            return str(tmp), tmp
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        except Exception:
            pass
    return input_source, None


def _decode_audio_to_float32(input_source: str, headers: Optional[dict] = None):
    import numpy as np

    ff = find_ffmpeg()
    if not ff:
        raise RuntimeError("未找到 ffmpeg，无法解码音频")
    cmd = [ff, "-hide_banner", "-loglevel", "error"]
    if headers and (input_source.startswith("http://") or input_source.startswith("https://")):
        hdr_lines = "".join(f"{k}: {v}\r\n" for k, v in headers.items() if v)
        if hdr_lines:
            cmd += ["-headers", hdr_lines]
    cmd += [
        "-i", input_source,
        "-vn",
        "-f", "f32le",
        "-acodec", "pcm_f32le",
        "-ac", "2",
        "-ar", str(SAMPLE_RATE),
        "pipe:1",
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60)
    if proc.returncode != 0 or len(proc.stdout) < 4096:
        err = proc.stderr.decode("utf-8", errors="ignore").strip()[-240:]
        raise RuntimeError(f"音频解码失败：{err or '空音频流'}")
    raw = np.frombuffer(proc.stdout, dtype=np.float32)
    frames = len(raw) // 2
    if frames < 2048:
        raise RuntimeError("音频时长过短，无法分离")
    return raw[: frames * 2].reshape(frames, 2).T.copy()


def _encode_float32_to_mp3(wave, out_path: Path) -> None:
    import numpy as np

    ff = find_ffmpeg()
    if not ff:
        raise RuntimeError("未找到 ffmpeg")
    clipped = np.clip(wave.T, -0.999, 0.999).astype("<f4", copy=False)
    tmp = out_path.with_suffix(".tmp.mp3")
    cmd = [
        ff, "-y", "-hide_banner", "-loglevel", "error",
        "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "2", "-i", "pipe:0",
        "-c:a", "libmp3lame", "-b:a", "192k",
        str(tmp),
    ]
    proc = subprocess.run(cmd, input=clipped.tobytes(), stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=90)
    if proc.returncode != 0 or not tmp.is_file() or tmp.stat().st_size < 4096:
        err = proc.stderr.decode("utf-8", errors="ignore").strip()[-240:]
        tmp.unlink(missing_ok=True)
        raise RuntimeError(f"音频编码失败：{err}")
    tmp.replace(out_path)


def _get_window():
    global _WINDOW_CACHE
    if _WINDOW_CACHE is None:
        import numpy as np
        _WINDOW_CACHE = (0.5 - 0.5 * np.cos(2.0 * np.pi * np.arange(N_FFT, dtype=np.float32) / float(N_FFT))).astype(np.float32)
    return _WINDOW_CACHE


def _mdx_stft(chunk):
    import numpy as np
    from numpy.lib.stride_tricks import sliding_window_view

    win = _get_window()
    pad = N_FFT // 2
    padded = np.pad(chunk, ((0, 0), (pad, pad)), mode="reflect")
    frames = sliding_window_view(padded, N_FFT, axis=1)[:, ::HOP_LENGTH, :]
    frames = frames[:, :DIM_T, :] * win[None, None, :]
    spec = np.fft.rfft(frames, n=N_FFT, axis=2)
    spec = np.transpose(spec[:, :, :DIM_F], (0, 2, 1))
    out = np.empty((1, 4, DIM_F, DIM_T), dtype=np.float32)
    out[0, 0] = spec[0].real
    out[0, 1] = spec[0].imag
    out[0, 2] = spec[1].real
    out[0, 3] = spec[1].imag
    return out


def _mdx_istft(spec_4ch, length: int = CHUNK_SAMPLES):
    import numpy as np

    win = _get_window()
    n_bins = N_FFT // 2 + 1
    c_spec = np.zeros((2, n_bins, DIM_T), dtype=np.complex64)
    c_spec[0, :DIM_F, :] = spec_4ch[0, 0] + 1j * spec_4ch[0, 1]
    c_spec[1, :DIM_F, :] = spec_4ch[0, 2] + 1j * spec_4ch[0, 3]
    frames = np.fft.irfft(np.transpose(c_spec, (0, 2, 1)), n=N_FFT, axis=2).astype(np.float32)
    frames *= win[None, None, :]

    pad = N_FFT // 2
    out_len = (DIM_T - 1) * HOP_LENGTH + N_FFT
    y = np.zeros((2, out_len), dtype=np.float32)
    win_sq = np.zeros(out_len, dtype=np.float32)
    w2 = win * win
    for t in range(DIM_T):
        s = t * HOP_LENGTH
        e = s + N_FFT
        y[:, s:e] += frames[:, t, :]
        win_sq[s:e] += w2
    y = y[:, pad : pad + length]
    w_norm = np.maximum(win_sq[pad : pad + length], 1e-8)
    y /= w_norm[None, :]
    return y


def _separate_wave_array(mix, sess, progress_cb=None, p_start=12, p_end=90):
    import numpy as np

    input_name = sess.get_inputs()[0].name
    n_samples = mix.shape[1]
    margin = HOP_LENGTH * 8  # ~0.18s smooth cosine crossfade
    step = CHUNK_SAMPLES - 2 * margin
    padded_mix = np.pad(mix, ((0, 0), (margin, CHUNK_SAMPLES)), mode="reflect")

    acc_sum = np.zeros((2, n_samples + CHUNK_SAMPLES + margin), dtype=np.float32)
    weight_sum = np.zeros(n_samples + CHUNK_SAMPLES + margin, dtype=np.float32)

    blend = np.ones(CHUNK_SAMPLES, dtype=np.float32)
    fade = np.linspace(0.0, 1.0, margin, dtype=np.float32)
    fade = 0.5 - 0.5 * np.cos(np.pi * fade)
    blend[:margin] = fade
    blend[-margin:] = fade[::-1]

    starts = list(range(0, n_samples + margin, step))
    total_chunks = max(1, len(starts))
    for idx, pos in enumerate(starts):
        chunk = padded_mix[:, pos : pos + CHUNK_SAMPLES]
        if chunk.shape[1] < CHUNK_SAMPLES:
            chunk = np.pad(chunk, ((0, 0), (0, CHUNK_SAMPLES - chunk.shape[1])), mode="constant")
        spec_in = _mdx_stft(chunk)
        spec_out = sess.run(None, {input_name: spec_in})[0]
        inst_chunk = _mdx_istft(spec_out, CHUNK_SAMPLES) * COMPENSATE
        acc_sum[:, pos : pos + CHUNK_SAMPLES] += inst_chunk * blend[None, :]
        weight_sum[pos : pos + CHUNK_SAMPLES] += blend
        if progress_cb:
            pct = p_start + int((idx + 1) * (p_end - p_start) / total_chunks)
            progress_cb(min(p_end, pct), idx + 1, total_chunks)

    valid_w = np.maximum(weight_sum[margin : margin + n_samples], 1e-6)
    accomp = acc_sum[:, margin : margin + n_samples] / valid_w[None, :]
    vocals = mix - accomp
    return accomp, vocals


def separate_to_stems(
    input_source: str,
    stem_key: str,
    headers: Optional[dict] = None,
    progress_cb: Optional[Callable[[str, int, str, Optional[dict]], None]] = None,
    prefer_coreml: bool = False,
    start_sec: float = 0.0,
) -> dict:
    cached = get_cached_stems(stem_key)
    if cached:
        if progress_cb:
            progress_cb("done", 100, "已命中本地 AI 伴奏缓存", None)
        return cached

    t0 = time.monotonic()
    if not (model_path().is_file() and model_path().stat().st_size >= MODEL_MIN_BYTES):
        def _dl_cb(pct, msg):
            if progress_cb:
                progress_cb("downloading_model", pct, msg, None)
        ensure_model_downloaded(_dl_cb)

    if progress_cb:
        progress_cb("separating", 5, "正在高速拉取音轨…", None)

    local_src, tmp_dl = _prebuffer_remote_audio(input_source, stem_key, headers=headers)
    try:
        sess, provider = _get_session(prefer_coreml=prefer_coreml)
        if progress_cb:
            progress_cb("separating", 10, "正在解码音频…", None)
        mix = _decode_audio_to_float32(local_src, headers=None if tmp_dl else headers)
    finally:
        if tmp_dl:
            try:
                tmp_dl.unlink(missing_ok=True)
            except Exception:
                pass

    n_samples = mix.shape[1]
    dur_sec = n_samples / float(SAMPLE_RATE)
    out_dir = stems_dir() / stem_key
    out_dir.mkdir(parents=True, exist_ok=True)

    # Progressive Fast-Start: if song > 55s, separate a ~38s window around start_sec FIRST (~3.8s!)
    # so user hears studio accompaniment almost immediately while the full track finishes!
    win_len_sec = 40.0
    if dur_sec > 55.0 and progress_cb:
        win_start = max(0.0, min(dur_sec - 18.0, float(start_sec or 0.0)))
        s0 = int(win_start * SAMPLE_RATE)
        s1 = min(n_samples, s0 + int(win_len_sec * SAMPLE_RATE))
        if (s1 - s0) >= SAMPLE_RATE * 10:
            def _pw_cb(pct, i, tot):
                progress_cb("separating", pct, f"极速生成当前段 AI 伴奏 {int(i*100/tot)}%…", None)
            p_acc, p_voc = _separate_wave_array(mix[:, s0:s1], sess, progress_cb=_pw_cb, p_start=12, p_end=28)
            _encode_float32_to_mp3(p_acc, out_dir / "preview_accomp.mp3")
            _encode_float32_to_mp3(p_voc, out_dir / "preview_vocal.mp3")
            progress_cb("preview_ready", 30, "已抢先切换当前段 AI 伴奏，后台补全整曲中…", {
                "preview_accomp_url": f"/api/ai-vocal/stem/{stem_key}/preview_accomp",
                "preview_vocal_url": f"/api/ai-vocal/stem/{stem_key}/preview_vocal",
                "preview_offset_sec": round(win_start, 2),
                "preview_duration_sec": round((s1 - s0) / float(SAMPLE_RATE), 2),
            })

    # Full-song separation (reuses exact overlap-add seamlessly across full track)
    def _full_cb(pct, i, tot):
        if progress_cb:
            progress_cb("separating_full", pct, f"后台精炼整曲伴奏 {int(i*100/tot)}%…", None)

    accomp, vocals = _separate_wave_array(mix, sess, progress_cb=_full_cb, p_start=32, p_end=93)
    if progress_cb:
        progress_cb("separating_full", 95, "正在保存完整纯净伴奏缓存…", None)
    accomp_path = out_dir / "accomp.mp3"
    vocal_path = out_dir / "vocal.mp3"
    _encode_float32_to_mp3(accomp, accomp_path)
    _encode_float32_to_mp3(vocals, vocal_path)

    elapsed = round(time.monotonic() - t0, 2)
    meta = {
        "stem_key": stem_key,
        "provider": provider,
        "duration_sec": round(dur_sec, 2),
        "elapsed_sec": elapsed,
        "created_at": time.time(),
    }
    try:
        (out_dir / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass
    _prune_old_stems()

    if progress_cb:
        progress_cb("done", 100, f"整曲 AI 纯净伴奏已就绪（耗时 {elapsed:.1f}s）", None)

    return {
        "stem_key": stem_key,
        "accomp_path": str(accomp_path),
        "vocal_path": str(vocal_path),
        "accomp_url": f"/api/ai-vocal/stem/{stem_key}/accomp",
        "vocal_url": f"/api/ai-vocal/stem/{stem_key}/vocal",
        "elapsed_sec": elapsed,
        "provider": provider,
    }


def start_separation_job(
    stem_key: str,
    input_source: str,
    headers: Optional[dict] = None,
    title: str = "",
    start_sec: float = 0.0,
) -> dict:
    cached = get_cached_stems(stem_key)
    if cached:
        return {
            "job_id": stem_key,
            "status": "done",
            "progress": 100,
            "message": "AI 纯净伴奏已就绪",
            **cached,
        }

    caps = runtime_capabilities()
    if not caps["available"]:
        return {
            "job_id": stem_key,
            "status": "error",
            "progress": 0,
            "error": "当前环境缺少 onnxruntime / numpy / ffmpeg，无法启用本地 AI 分离",
            "capabilities": caps,
        }

    with _JOBS_LOCK:
        existing = _JOBS.get(stem_key)
        if existing and existing.get("status") in ("queued", "downloading_model", "separating", "preview_ready", "separating_full"):
            return dict(existing)
        job = {
            "job_id": stem_key,
            "stem_key": stem_key,
            "title": title,
            "status": "queued",
            "progress": 2,
            "message": "正在启动极速 AI 人声分离…",
            "accomp_url": "",
            "vocal_url": "",
            "preview_accomp_url": "",
            "preview_vocal_url": "",
            "preview_offset_sec": 0.0,
            "preview_duration_sec": 0.0,
            "error": "",
            "updated_at": time.time(),
        }
        _JOBS[stem_key] = job

    def _worker():
        def _cb(status: str, pct: int, msg: str, extra: Optional[dict] = None):
            with _JOBS_LOCK:
                j = _JOBS.get(stem_key)
                if j:
                    if status == "separating_full" and j.get("preview_accomp_url"):
                        j["status"] = "preview_ready"
                    else:
                        j["status"] = status
                    j["progress"] = pct
                    j["message"] = msg
                    if extra:
                        j.update(extra)
                    j["updated_at"] = time.time()

        try:
            res = separate_to_stems(
                input_source, stem_key, headers=headers, progress_cb=_cb, start_sec=start_sec
            )
            with _JOBS_LOCK:
                j = _JOBS.get(stem_key)
                if j:
                    j.update({
                        "status": "done",
                        "progress": 100,
                        "message": f"整曲 AI 纯净伴奏已就绪（{res.get('elapsed_sec', 0):.1f}s）",
                        "accomp_url": res["accomp_url"],
                        "vocal_url": res["vocal_url"],
                        "elapsed_sec": res.get("elapsed_sec", 0),
                        "provider": res.get("provider", ""),
                        "updated_at": time.time(),
                    })
        except Exception as exc:
            with _JOBS_LOCK:
                j = _JOBS.get(stem_key)
                if j:
                    j.update({
                        "status": "error",
                        "error": str(exc),
                        "message": f"AI 分离失败：{exc}",
                        "updated_at": time.time(),
                    })

    threading.Thread(target=_worker, daemon=True).start()
    return dict(job)


def get_job_status(job_id: str) -> dict:
    cached = get_cached_stems(job_id)
    if cached:
        with _JOBS_LOCK:
            j = _JOBS.get(job_id) or {}
        return {
            "job_id": job_id,
            "status": "done",
            "progress": 100,
            "message": j.get("message") or "AI 纯净伴奏已就绪",
            "elapsed_sec": j.get("elapsed_sec", 0),
            "provider": j.get("provider", ""),
            **cached,
        }
    with _JOBS_LOCK:
        j = _JOBS.get(job_id)
        if j:
            return dict(j)
    return {"job_id": job_id, "status": "not_found", "progress": 0, "message": "未找到分离任务"}
