"""
Attune (知音) Multi-Platform Song Comments Engine (全网聚合热评引擎)
==================================================================
Concurrently fetches Hot & Recent Comments across:
  1. NetEase Cloud Music (网易云音乐) — probes top exact official studio matches
     and automatically selects the canonical version with the HIGHEST comment count!
  2. QQ Music (QQ音乐) — probes top exact official studio matches via musicu.fcg
     + fcg_global_comment_h5.fcg and picks the version with the most comments/likes!
  3. Kugou Music (酷狗音乐) — fetches popular comments via commentsv2!

Returns both:
  - `hot_comments` / `latest_comments`: merged across all platforms, tagged with
    `platform_id` & `platform_label`, sorted strictly descending by `liked_count`.
  - `by_platform`: per-platform buckets (`netease`, `qq`, `kugou`) so users can
    freely inspect merged view OR switch to a specific platform tab!
"""

import re
import time
import threading
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed, wait, FIRST_COMPLETED
import requests

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
}

_NON_STUDIO_RE = re.compile(
    r"(live|现场|演唱会|音乐节|伴奏|纯音乐|翻唱|cover|dj|remix|铃声|彩铃|加速|降调|弹唱|合唱版|片段|饭制)",
    re.I,
)


def _unescape_text(text: str) -> str:
    s = str(text or "")
    if "\\u" in s or "&" in s:
        s = (
            s.replace("\\u0026", "&")
             .replace("\\u0027", "'")
             .replace("&amp;", "&")
             .replace("&quot;", '"')
             .replace("&#39;", "'")
        )
    return s.strip()


def _clean_token(text: str) -> str:
    t = _unescape_text(text)
    t = re.sub(r"[\(\[（【][^)\]）】]*[\)\]）】]", "", t)
    return re.sub(r"\s+", " ", t).strip().lower()


def _primary_artist(singers: str) -> str:
    art = re.split(r"[/,&、，]", _unescape_text(singers))[0].strip()
    return "" if art in ("未知艺人", "本地音乐", "群星") else art


def _version_match_score(cand_title: str, cand_artist: str, target_song: str, target_art: str) -> int:
    ct = _clean_token(cand_title)
    ca = _clean_token(cand_artist)
    tt = _clean_token(target_song)
    ta = _clean_token(target_art)
    sc = 0
    if tt and ct:
        if ct == tt:
            sc += 70
        elif tt in ct or ct in tt:
            sc += 34
    if ta and ca:
        if ta == ca or ta in ca or ca in ta:
            sc += 50
        else:
            sc -= 55
    # Strongly prefer official studio version over Live / DJ / Cover unless requested
    if _NON_STUDIO_RE.search(cand_title or "") and not _NON_STUDIO_RE.search(target_song or ""):
        sc -= 45
    return sc


class CommentsService:
    """Concurrent multi-platform (NetEase + QQ + Kugou) comments aggregator."""

    def __init__(self, ttl_sec: int = 1800):
        self._ttl = ttl_sec
        self._lock = threading.Lock()
        self._cache = {}
        self._pending = {}
        # Providers wait on individual recording lookups. Never submit those
        # lookups back into a pool occupied by the waiting provider threads.
        self._details = ThreadPoolExecutor(max_workers=8, thread_name_prefix="attune-review")
        self._pool = ThreadPoolExecutor(max_workers=12, thread_name_prefix="attune-cmt")

    # ---------------- Platform 1: NetEase Cloud Music ----------------
    def _serialize_netease(self, raw: dict) -> dict:
        user = raw.get("user") or {}
        ts_ms = int(raw.get("time") or 0)
        time_str = raw.get("timeStr") or ""
        if not time_str and ts_ms:
            try:
                time_str = datetime.fromtimestamp(ts_ms / 1000.0).strftime("%Y-%m-%d")
            except Exception:
                time_str = ""
        ip_loc = (raw.get("ipLocation") or {}).get("location") or ""
        replied_list = raw.get("beReplied") or []
        replied = None
        if replied_list and isinstance(replied_list[0], dict) and replied_list[0].get("content"):
            rp = replied_list[0]
            replied = {
                "user": (rp.get("user") or {}).get("nickname") or "匿名听众",
                "content": _unescape_text(rp.get("content")),
            }
        cid = str(raw.get("commentId") or "")
        return {
            "id": f"ne:{cid}",
            "user": user.get("nickname") or "网易云听众",
            "avatar": user.get("avatarUrl") or "",
            "content": _unescape_text(raw.get("content")),
            "liked_count": int(raw.get("likedCount") or 0),
            "time_str": time_str,
            "ts": ts_ms,
            "location": ip_loc,
            "replied": replied,
            "platform_id": "netease",
            "platform_label": "网易云",
        }

    def _fetch_netease_by_id(self, nid: str, limit: int = 20):
        r = requests.get(
            f"https://music.163.com/api/v1/resource/comments/R_SO_4_{nid}",
            params={"limit": min(30, max(10, limit)), "offset": 0},
            headers={**DEFAULT_HEADERS, "Referer": "https://music.163.com/"},
            timeout=(1.8, 3.0),
        )
        data = r.json() or {}
        total = int(data.get("total") or 0)
        hot = []
        for c in (data.get("hotComments") or [])[:20]:
            item = self._serialize_netease(c)
            if item["content"]:
                hot.append(item)
        seen = {c["id"] for c in hot}
        latest = []
        for c in (data.get("comments") or [])[:15]:
            item = self._serialize_netease(c)
            if item["content"] and item["id"] not in seen:
                latest.append(item)
        return {"id": nid, "total": total, "hot_comments": hot, "latest_comments": latest}

    def _fetch_netease_platform(self, song_name: str, singers: str, source_id: str, identifier: str, limit: int):
        cand_ids = []
        if source_id == "NeteaseMusicClient" and identifier and str(identifier).isdigit():
            cand_ids.append(str(identifier))

        pa = _primary_artist(singers)
        query = f"{_unescape_text(song_name)} {pa}".strip()
        if query and not cand_ids:
            try:
                r = requests.post(
                    "https://music.163.com/api/cloudsearch/pc",
                    data={"s": query, "type": 1, "limit": 10, "offset": 0},
                    headers={**DEFAULT_HEADERS, "Referer": "https://music.163.com/"},
                    timeout=(1.6, 2.6),
                )
                songs = ((r.json() or {}).get("result") or {}).get("songs") or []
                scored = []
                for s in songs:
                    sid = str(s.get("id") or "")
                    if not sid.isdigit():
                        continue
                    sname = s.get("name") or ""
                    sarts = " / ".join(a.get("name", "") for a in (s.get("ar") or s.get("artists") or []) if a.get("name"))
                    sc = _version_match_score(sname, sarts, song_name, pa)
                    scored.append((sc, sid))
                scored.sort(key=lambda x: -x[0])
                for sc, sid in scored[:3]:
                    if sc >= 35 and sid not in cand_ids:
                        cand_ids.append(sid)
            except Exception:
                pass

        if not cand_ids:
            return {"platform_id": "netease", "platform_label": "网易云", "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}

        # Probe up to top 3 matching IDs concurrently & ALWAYS choose the canonical version with the MOST comments!
        best = None
        futs = [self._details.submit(self._fetch_netease_by_id, cid, limit) for cid in cand_ids[:3]]
        try:
            for fut in as_completed(futs, timeout=6.0):
                try:
                    res = fut.result()
                except Exception:
                    continue
                if not res:
                    continue
                if best is None or res["total"] > best["total"]:
                    best = res
        except Exception:
            pass

        if not best:
            return {"platform_id": "netease", "platform_label": "网易云", "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}
        return {
            "platform_id": "netease",
            "platform_label": "网易云",
            "total": best["total"],
            "song_id": best["id"],
            "hot_comments": best["hot_comments"],
            "latest_comments": best["latest_comments"],
        }

    # ---------------- Platform 2: QQ Music ----------------
    def _serialize_qq(self, raw: dict) -> dict:
        ts_sec = int(raw.get("time") or 0)
        time_str = ""
        if ts_sec > 0:
            try:
                time_str = datetime.fromtimestamp(ts_sec).strftime("%Y-%m-%d")
            except Exception:
                time_str = ""
        text = _unescape_text(raw.get("rootcommentcontent") or raw.get("content") or "")
        # Clean QQ emoji tags like [em]e400846[/em] nicely
        text = re.sub(r"\[em\]e\d+\[/em\]", "", text).strip()
        cid = str(raw.get("commentid") or raw.get("rootcommentid") or "")
        return {
            "id": f"qq:{cid}",
            "user": _unescape_text(raw.get("nick") or raw.get("rootcommentnick") or "QQ音乐听众").lstrip("@"),
            "avatar": str(raw.get("avatarurl") or "").replace("http://", "https://"),
            "content": text,
            "liked_count": int(raw.get("praisenum") or 0),
            "time_str": time_str,
            "ts": ts_sec * 1000,
            "location": "",
            "replied": None,
            "platform_id": "qq",
            "platform_label": "QQ音乐",
        }

    def _fetch_qq_by_id(self, song_id: str, limit: int = 20):
        r = requests.get(
            "https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg",
            params={
                "biztype": 1,
                "topid": song_id,
                "cmd": 8,
                "pagenum": 0,
                "pagesize": min(25, max(10, limit)),
                "format": "json",
            },
            headers={**DEFAULT_HEADERS, "Referer": "https://y.qq.com/"},
            timeout=(1.8, 3.0),
        )
        data = r.json() or {}
        hc_obj = data.get("hot_comment") or {}
        cm_obj = data.get("comment") or {}
        total = int(cm_obj.get("commenttotal") or data.get("commenttotal") or hc_obj.get("commenttotal") or 0)
        hot = []
        for c in (hc_obj.get("commentlist") or [])[:20]:
            item = self._serialize_qq(c)
            if item["content"]:
                hot.append(item)
        seen = {c["id"] for c in hot}
        latest = []
        for c in (cm_obj.get("commentlist") or [])[:15]:
            item = self._serialize_qq(c)
            if item["content"] and item["id"] not in seen:
                latest.append(item)
        if total == 0 and (hot or latest):
            total = len(hot) + len(latest)
        top_likes = max((c["liked_count"] for c in hot), default=0)
        return {"id": str(song_id), "total": total, "top_likes": top_likes, "hot_comments": hot, "latest_comments": latest}

    def _fetch_qq_platform(self, song_name: str, singers: str, limit: int):
        pa = _primary_artist(singers)
        query = f"{_unescape_text(song_name)} {pa}".strip()
        if not query:
            return {"platform_id": "qq", "platform_label": "QQ音乐", "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}

        cand_ids = []
        try:
            r = requests.get(
                "https://c.y.qq.com/soso/fcgi-bin/client_search_cp",
                params={"w": query, "p": 1, "n": 10, "format": "json"},
                headers={**DEFAULT_HEADERS, "Referer": "https://y.qq.com/"},
                timeout=(1.6, 2.6),
            )
            songs = (((r.json() or {}).get("data") or {}).get("song") or {}).get("list") or []
            scored = []
            for s in songs:
                sid = str(s.get("songid") or s.get("id") or "")
                if not sid.isdigit():
                    continue
                sname = s.get("songname") or s.get("name") or s.get("title") or ""
                sarts = " / ".join(a.get("name", "") for a in (s.get("singer") or []) if a.get("name"))
                sc = _version_match_score(sname, sarts, song_name, pa)
                scored.append((sc, sid))
            scored.sort(key=lambda x: -x[0])
            for sc, sid in scored[:3]:
                if sc >= 35 and sid not in cand_ids:
                    cand_ids.append(sid)
        except Exception:
            pass

        if not cand_ids:
            return {"platform_id": "qq", "platform_label": "QQ音乐", "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}

        best = None
        futs = [self._details.submit(self._fetch_qq_by_id, cid, limit) for cid in cand_ids[:2]]
        try:
            for fut in as_completed(futs, timeout=6.0):
                try:
                    res = fut.result()
                except Exception:
                    continue
                if not res:
                    continue
                if best is None or (res["total"], res["top_likes"]) > (best["total"], best["top_likes"]):
                    best = res
        except Exception:
            pass

        if not best:
            return {"platform_id": "qq", "platform_label": "QQ音乐", "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}
        return {
            "platform_id": "qq",
            "platform_label": "QQ音乐",
            "total": best["total"],
            "song_id": best["id"],
            "hot_comments": best["hot_comments"],
            "latest_comments": best["latest_comments"],
        }

    # ---------------- Platform 3: Kugou Music ----------------
    def _fetch_kugou_platform(self, song_name: str, singers: str, limit: int):
        pa = _primary_artist(singers)
        query = f"{_unescape_text(song_name)} {pa}".strip()
        empty = {"platform_id": "kugou", "platform_label": "酷狗", "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}
        if not query:
            return empty
        try:
            sr = requests.get(
                "http://mobilecdn.kugou.com/api/v3/search/song",
                params={"format": "json", "keyword": query, "page": 1, "pagesize": 6},
                headers=DEFAULT_HEADERS,
                timeout=(1.6, 2.6),
            )
            info = ((sr.json() or {}).get("data") or {}).get("info") or []
            scored = []
            for it in info:
                hsh = str(it.get("hash") or "").strip()
                if not hsh:
                    continue
                sc = _version_match_score(it.get("songname") or "", it.get("singername") or "", song_name, pa)
                scored.append((sc, hsh))
            scored.sort(key=lambda x: -x[0])
            if not scored or scored[0][0] < 35:
                return empty
            hsh = scored[0][1]
            cr = requests.get(
                "http://m.comment.service.kugou.com/index.php",
                params={
                    "r": "commentsv2/getCommentWithLike",
                    "code": "fc4be23b4e972707f36b8a828a93ba8a",
                    "extdata": hsh,
                    "p": 1,
                    "pagesize": min(20, max(10, limit)),
                    "ver": "1.01",
                    "clientver": 1000,
                },
                headers=DEFAULT_HEADERS,
                timeout=(1.6, 2.6),
            )
            data = cr.json() or {}
            total = int(data.get("count") or 0)
            hot = []
            for c in (data.get("weightList") or [])[:15]:
                txt = _unescape_text(c.get("content"))
                if not txt:
                    continue
                hot.append({
                    "id": f"kg:{c.get('id') or ''}",
                    "user": _unescape_text(c.get("user_name") or "酷狗听众"),
                    "avatar": str(c.get("user_pic") or "").replace("http://", "https://"),
                    "content": txt,
                    "liked_count": int((c.get("like") or {}).get("count") or 0),
                    "time_str": str(c.get("addtime") or "")[:10],
                    "ts": 0,
                    "location": "",
                    "replied": None,
                    "platform_id": "kugou",
                    "platform_label": "酷狗",
                })
            seen = {c["id"] for c in hot}
            latest = []
            for c in (data.get("list") or [])[:12]:
                txt = _unescape_text(c.get("content"))
                cid = f"kg:{c.get('id') or ''}"
                if not txt or cid in seen:
                    continue
                latest.append({
                    "id": cid,
                    "user": _unescape_text(c.get("user_name") or "酷狗听众"),
                    "avatar": str(c.get("user_pic") or "").replace("http://", "https://"),
                    "content": txt,
                    "liked_count": int((c.get("like") or {}).get("count") or 0),
                    "time_str": str(c.get("addtime") or "")[:10],
                    "ts": 0,
                    "location": "",
                    "replied": None,
                    "platform_id": "kugou",
                    "platform_label": "酷狗",
                })
            # If Kugou returned empty weightList (common on newer/some tracks), promote top-liked list entries!
            if not hot and latest:
                promoted = sorted(latest, key=lambda x: -int(x.get("liked_count") or 0))
                hot = promoted[:12]
                seen_h = {c["id"] for c in hot}
                latest = [c for c in latest if c["id"] not in seen_h]
            return {
                "platform_id": "kugou",
                "platform_label": "酷狗",
                "total": total,
                "song_id": hsh,
                "hot_comments": hot,
                "latest_comments": latest,
            }
        except Exception:
            return empty

    # ---------------- Unified Concurrent Aggregator ----------------
    def fetch_comments(self, song_name: str, singers: str, source_id: str = "", identifier: str = "",
                       limit: int = 20, *, quick=False, refresh=False) -> dict:
        clean_song = _unescape_text(song_name)
        clean_singers = _unescape_text(singers)
        # Live/studio titles and per-provider song IDs can point to different
        # discussions. Preserve them in the cache as well as the request.
        cache_key = (clean_song.casefold(), clean_singers.casefold(), source_id, identifier, limit)
        now = time.monotonic()
        with self._lock:
            hit = self._cache.get(cache_key)
            if not refresh and hit and now - hit[0] < self._ttl:
                return hit[1]
            if refresh:
                self._cache.pop(cache_key, None)
            # The immediate view and the final collection share the exact same
            # futures, even when the user opens a prefetched track mid-request.
            for key, (stamp, _) in list(self._pending.items()):
                if now - stamp > 15:
                    del self._pending[key]
            if cache_key not in self._pending:
                futs = {
                    self._pool.submit(self._fetch_netease_platform, clean_song, clean_singers, source_id, identifier, limit): "netease",
                    self._pool.submit(self._fetch_qq_platform, clean_song, clean_singers, limit): "qq",
                    self._pool.submit(self._fetch_kugou_platform, clean_song, clean_singers, limit): "kugou",
                }
                self._pending[cache_key] = now, futs
            started, futs = self._pending[cache_key]

        by_platform = {}
        remaining = set(futs)
        deadline = started + 5.0
        while remaining:
            done, remaining = wait(remaining, timeout=max(0,deadline-time.monotonic()), return_when=FIRST_COMPLETED)
            if not done:
                break
            for fut in done:
                try:
                    bucket = fut.result()
                except Exception:
                    continue
                if not bucket:
                    continue
                by_platform[futs[fut]] = bucket
                if quick and (bucket.get("hot_comments") or bucket.get("latest_comments")):
                    deadline = min(deadline, time.monotonic() + 0.12)

        partial = bool(quick and remaining and time.monotonic() < started + 5.0)
        # Merge all platforms' hot comments & rank strictly descending by liked_count!
        merged_hot = []
        merged_latest = []
        total_all = 0
        platform_summary = []
        for pid, plabel in (("netease", "网易云"), ("qq", "QQ音乐"), ("kugou", "酷狗")):
            bucket = by_platform.get(pid) or {"platform_id": pid, "platform_label": plabel, "total": 0, "song_id": "", "hot_comments": [], "latest_comments": []}
            by_platform[pid] = bucket
            total_all += int(bucket.get("total") or 0)
            merged_hot.extend(bucket.get("hot_comments") or [])
            merged_latest.extend(bucket.get("latest_comments") or [])
            platform_summary.append({
                "id": pid,
                "label": plabel,
                "total": int(bucket.get("total") or 0),
                "hot_count": len(bucket.get("hot_comments") or []),
            })

        merged_hot.sort(key=lambda c: (-int(c.get("liked_count") or 0), -int(c.get("ts") or 0)))
        merged_latest.sort(key=lambda c: (-int(c.get("liked_count") or 0), -int(c.get("ts") or 0)))

        active_labels = [p["label"] for p in platform_summary if p["hot_count"] > 0 or p["total"] > 0]
        ok = bool(merged_hot or merged_latest)
        result = {
            "ok": ok,
            "song_name": clean_song,
            "singers": clean_singers,
            "platform": " · ".join(active_labels) if active_labels else "全网评论",
            "netease_id": (by_platform.get("netease") or {}).get("song_id", ""),
            "total": total_all,
            "platforms": platform_summary,
            "by_platform": by_platform,
            "hot_comments": merged_hot[:36],
            "latest_comments": merged_latest[:24],
            "message": "" if ok else "暂未在网易云 / QQ音乐 / 酷狗匹配到该曲目评论",
        }
        if partial:
            result["pending"] = True
        else:
            with self._lock:
                if self._pending.get(cache_key, (None, None))[1] is futs:
                    self._pending.pop(cache_key, None)
                    if ok:
                        if len(self._cache) >= 220:
                            self._cache.pop(next(iter(self._cache)))
                        self._cache[cache_key] = (time.monotonic(), result)
            for unfinished in remaining:
                unfinished.cancel()
        return result


def format_comments_export(data: dict, fmt: str = "md") -> str:
    """Format fetched multi-platform comments into a clean Markdown or plain-text archive."""
    song = data.get("song_name") or "未知歌曲"
    singers = data.get("singers") or "未知艺人"
    total = data.get("total") or 0
    platform = data.get("platform") or "全网评论"
    exported_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    hot = data.get("hot_comments") or []
    latest = data.get("latest_comments") or []

    if fmt == "txt":
        lines = [
            f"《{song}》 — {singers}",
            f"来源：{platform}（共 {total:,} 条评论） | 导出时间：{exported_at} | via Attune · 知音",
            "=" * 64,
            "",
            f"【全网精彩热评 ({len(hot)} 条 · 按赞排序)】",
            "",
        ]
        for idx, c in enumerate(hot, 1):
            src = f"[{c.get('platform_label') or '热评'}] "
            loc = f" · {c['location']}" if c.get("location") else ""
            lines.append(f"{idx}. {src}{c['user']}  [{c['time_str']}{loc}]  ♥ {c['liked_count']:,}")
            lines.append(f"   {c['content']}")
            if c.get("replied"):
                lines.append(f"   ↳ 回复 @{c['replied']['user']}：{c['replied']['content']}")
            lines.append("")
        if latest:
            lines.extend(["", f"【最新评论 ({len(latest)} 条)】", ""])
            for idx, c in enumerate(latest, 1):
                src = f"[{c.get('platform_label') or '评论'}] "
                loc = f" · {c['location']}" if c.get("location") else ""
                lines.append(f"{idx}. {src}{c['user']}  [{c['time_str']}{loc}]  ♥ {c['liked_count']:,}")
                lines.append(f"   {c['content']}")
                lines.append("")
        return "\n".join(lines)

    lines = [
        f"# 《{song}》— {singers} · 全网热评精选",
        "",
        f"> 来源：**{platform}**（总评论数：{total:,}） · 导出时间：{exported_at} · 由 **Attune (知音)** 归档",
        "",
        f"## 精彩热评（{len(hot)} 条 · 按点赞降序）",
        "",
    ]
    for idx, c in enumerate(hot, 1):
        src = c.get("platform_label") or "热评"
        loc = f" · {c['location']}" if c.get("location") else ""
        lines.append(f"### {idx}. {c['user']} · `{src}` · `♥ {c['liked_count']:,}`")
        lines.append(f"*{c['time_str']}{loc}*")
        lines.append("")
        lines.append(c["content"])
        if c.get("replied"):
            lines.append("")
            lines.append(f"> 回复 **@{c['replied']['user']}**：{c['replied']['content']}")
        lines.append("")
    if latest:
        lines.extend(["---", "", f"## 最新评论（{len(latest)} 条）", ""])
        for idx, c in enumerate(latest, 1):
            src = c.get("platform_label") or "评论"
            loc = f" · {c['location']}" if c.get("location") else ""
            lines.append(f"- **[{src}] {c['user']}**（{c['time_str']}{loc} · ♥ {c['liked_count']:,}）：{c['content']}")
        lines.append("")
    return "\n".join(lines)
