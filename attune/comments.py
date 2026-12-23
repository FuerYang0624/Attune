"""
Attune (知音) Song Comments Engine (歌曲热评引擎)
=======================================
Fetches public Hot Comments & Recent Comments from NetEase Cloud Music
for any playing track (even when audio streams from Migu/Kuwo/Soda/QQ),
caches them in memory, and supports one-click Markdown / TXT archival export.
"""

import re
import time
import threading
from datetime import datetime
import requests

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Referer": "https://music.163.com/",
    "Accept": "application/json, text/plain, */*",
}


class CommentsService:
    """In-memory cached NetEase song comment fetcher & Markdown/TXT exporter."""

    def __init__(self, ttl_sec: int = 1800):
        self._ttl = ttl_sec
        self._lock = threading.Lock()
        self._cache = {}  # key -> (ts, payload)
        self._id_cache = {}  # key -> (ts, netease_id)

    def _clean(self, text: str) -> str:
        t = re.sub(r"[\(\[（【][^)\]）】]*[\)\]）】]", "", str(text or ""))
        return re.sub(r"\s+", " ", t).strip().lower()

    def _resolve_netease_id(self, song_name: str, singers: str, source_id: str = "", identifier: str = ""):
        # Direct hit when already from NetEase
        if source_id == "NeteaseMusicClient" and identifier and str(identifier).isdigit():
            return str(identifier)

        cache_key = f"{self._clean(song_name)}::{self._clean(singers)}"
        now = time.time()
        with self._lock:
            hit = self._id_cache.get(cache_key)
            if hit and now - hit[0] < self._ttl * 2:
                return hit[1]

        primary_artist = re.split(r"[/,&、，]", singers or "")[0].strip()
        if primary_artist in ("未知艺人", "本地音乐"):
            primary_artist = ""
        query = f"{song_name} {primary_artist}".strip()
        if not query:
            return None

        best_id = None
        best_score = -1
        target_song = self._clean(song_name)
        target_art = self._clean(primary_artist)

        try:
            r = requests.get(
                "https://music.163.com/api/search/get/web",
                params={"s": query, "type": 1, "limit": 8, "offset": 0},
                headers=DEFAULT_HEADERS,
                timeout=6,
                verify=False,
            )
            songs = ((r.json() or {}).get("result") or {}).get("songs") or []
            for s in songs:
                sid = str(s.get("id") or "")
                if not sid.isdigit():
                    continue
                sname = self._clean(s.get("name", ""))
                sarts = " ".join(self._clean(a.get("name", "")) for a in (s.get("artists") or []))
                score = 0
                if sname == target_song:
                    score += 60
                elif target_song and (target_song in sname or sname in target_song):
                    score += 30
                if target_art and target_art in sarts:
                    score += 40
                for bad in ("伴奏", "dj", "铃声", "翻唱"):
                    if bad in sname and bad not in target_song:
                        score -= 25
                if score > best_score:
                    best_score = score
                    best_id = sid
        except Exception:
            pass

        with self._lock:
            self._id_cache[cache_key] = (now, best_id)
        return best_id

    def _serialize_comment(self, raw: dict) -> dict:
        user = raw.get("user") or {}
        ts_ms = raw.get("time") or 0
        time_str = raw.get("timeStr") or ""
        if not time_str and ts_ms:
            try:
                time_str = datetime.fromtimestamp(ts_ms / 1000.0).strftime("%Y-%m-%d")
            except Exception:
                time_str = ""
        ip_loc = (raw.get("ipLocation") or {}).get("location") or ""
        replied_list = raw.get("beReplied") or []
        replied = None
        if replied_list and isinstance(replied_list[0], dict):
            rp = replied_list[0]
            if rp.get("content"):
                replied = {
                    "user": (rp.get("user") or {}).get("nickname") or "匿名听众",
                    "content": str(rp.get("content") or "").strip(),
                }
        return {
            "id": str(raw.get("commentId") or ""),
            "user": user.get("nickname") or "网易云听众",
            "avatar": user.get("avatarUrl") or "",
            "content": str(raw.get("content") or "").strip(),
            "liked_count": int(raw.get("likedCount") or 0),
            "time_str": time_str,
            "location": ip_loc,
            "replied": replied,
        }

    def fetch_comments(self, song_name: str, singers: str, source_id: str = "", identifier: str = "", limit: int = 20) -> dict:
        cache_key = f"{self._clean(song_name)}::{self._clean(singers)}::{identifier if source_id == 'NeteaseMusicClient' else ''}"
        now = time.time()
        with self._lock:
            hit = self._cache.get(cache_key)
            if hit and now - hit[0] < self._ttl:
                return hit[1]

        nid = self._resolve_netease_id(song_name, singers, source_id=source_id, identifier=identifier)
        if not nid:
            return {
                "ok": False,
                "song_name": song_name,
                "singers": singers,
                "platform": "网易云音乐",
                "netease_id": "",
                "total": 0,
                "hot_comments": [],
                "latest_comments": [],
                "message": "暂未在网易云评论库匹配到该曲目",
            }

        hot_comments = []
        latest_comments = []
        total = 0
        try:
            r = requests.get(
                f"https://music.163.com/api/v1/resource/comments/R_SO_4_{nid}",
                params={"limit": min(30, max(10, limit)), "offset": 0},
                headers=DEFAULT_HEADERS,
                timeout=8,
                verify=False,
            )
            data = r.json() or {}
            total = int(data.get("total") or 0)
            for c in (data.get("hotComments") or [])[:20]:
                item = self._serialize_comment(c)
                if item["content"]:
                    hot_comments.append(item)
            seen_ids = {c["id"] for c in hot_comments}
            for c in (data.get("comments") or [])[:15]:
                item = self._serialize_comment(c)
                if item["content"] and item["id"] not in seen_ids:
                    latest_comments.append(item)
        except Exception as err:
            return {
                "ok": False,
                "song_name": song_name,
                "singers": singers,
                "platform": "网易云音乐",
                "netease_id": nid,
                "total": 0,
                "hot_comments": [],
                "latest_comments": [],
                "message": f"获取评论失败：{err}",
            }

        result = {
            "ok": True,
            "song_name": song_name,
            "singers": singers,
            "platform": "网易云音乐",
            "netease_id": nid,
            "total": total,
            "hot_comments": hot_comments,
            "latest_comments": latest_comments,
        }
        with self._lock:
            self._cache[cache_key] = (now, result)
        return result


def format_comments_export(data: dict, fmt: str = "md") -> str:
    """Format fetched comments into a clean Markdown or plain-text archive."""
    song = data.get("song_name") or "未知歌曲"
    singers = data.get("singers") or "未知艺人"
    total = data.get("total") or 0
    exported_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    hot = data.get("hot_comments") or []
    latest = data.get("latest_comments") or []

    if fmt == "txt":
        lines = [
            f"《{song}》 — {singers}",
            f"来源：网易云音乐评论区（共 {total:,} 条评论） | 导出时间：{exported_at} | via Attune · 知音",
            "=" * 64,
            "",
            f"【精彩热评 ({len(hot)} 条)】",
            "",
        ]
        for idx, c in enumerate(hot, 1):
            loc = f" · {c['location']}" if c.get("location") else ""
            lines.append(f"{idx}. {c['user']}  [{c['time_str']}{loc}]  ♥ {c['liked_count']:,}")
            lines.append(f"   {c['content']}")
            if c.get("replied"):
                lines.append(f"   ↳ 回复 @{c['replied']['user']}：{c['replied']['content']}")
            lines.append("")
        if latest:
            lines.extend(["", f"【最新评论 ({len(latest)} 条)】", ""])
            for idx, c in enumerate(latest, 1):
                loc = f" · {c['location']}" if c.get("location") else ""
                lines.append(f"{idx}. {c['user']}  [{c['time_str']}{loc}]  ♥ {c['liked_count']:,}")
                lines.append(f"   {c['content']}")
                lines.append("")
        return "\n".join(lines)

    # Default: Clean Markdown
    lines = [
        f"# 《{song}》— {singers} · 评论精选",
        "",
        f"> 来源：**网易云音乐**（总评论数：{total:,}） · 导出时间：{exported_at} · 由 **Attune (知音)** 归档",
        "",
        f"## 精彩热评（{len(hot)} 条）",
        "",
    ]
    for idx, c in enumerate(hot, 1):
        loc = f" · {c['location']}" if c.get("location") else ""
        lines.append(f"### {idx}. {c['user']}  `♥ {c['liked_count']:,}`")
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
            loc = f" · {c['location']}" if c.get("location") else ""
            lines.append(f"- **{c['user']}**（{c['time_str']}{loc} · ♥ {c['liked_count']:,}）：{c['content']}")
        lines.append("")
    return "\n".join(lines)
