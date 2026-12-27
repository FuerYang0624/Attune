"""
Attune (知音) Tri-Engine Cross-Device Cloud Sync (三引擎跨端云同步)
========================================================
Supports zero-server-cost & optional account sync across macOS, Windows, Linux, iOS & Android:
  1. GitHub Private Gist Sync (Personal Access Token with `gist` scope — zero server!)
  2. WebDAV Sync (Jianguoyun 坚果云 / Nextcloud / Alist / Synology NAS)
  3. Supabase Sync (Optional standard Email/Password or Anon REST backend)
  4. LAN Mobile Direct Connect helper (detects Mac local Wi-Fi IP for phone access)
"""

import hashlib
import os
import re
import json
import time
import socket
import threading
import requests


class SyncManager:
    """Persists sync configuration locally and executes smart non-destructive cloud merges."""

    def __init__(self, config_path: str):
        self._path = config_path
        self._lock = threading.Lock()
        self._cfg = self._load()

    def _default(self):
        return {
            "provider": "gist",  # gist | webdav | supabase
            "auto_sync": False,
            "gist_token": "",
            "gist_id": "",
            "webdav_url": "https://dav.jianguoyun.com/dav/Attune/attune-sync.json",
            "webdav_user": "",
            "webdav_pass": "",
            "supabase_url": "",
            "supabase_anon_key": "",
            "supabase_email": "",
            "supabase_jwt": "",
            "supabase_user_id": "",
            "last_sync_at": 0,
            "last_sync_status": "",
        }

    def _load(self):
        if os.path.exists(self._path):
            try:
                with open(self._path, "r", encoding="utf-8") as f:
                    d = json.load(f)
                    if isinstance(d, dict):
                        base = self._default()
                        base.update(d)
                        return base
            except Exception:
                pass
        return self._default()

    def _save(self):
        try:
            tmp = self._path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self._cfg, f, ensure_ascii=False, indent=2)
            os.replace(tmp, self._path)
        except Exception:
            pass

    def get_public_config(self) -> dict:
        with self._lock:
            c = dict(self._cfg)
        return {
            "provider": c["provider"],
            "auto_sync": bool(c.get("auto_sync")),
            "gist_configured": bool(c["gist_token"]),
            "gist_id": c["gist_id"],
            "webdav_url": c["webdav_url"],
            "webdav_user": c["webdav_user"],
            "webdav_configured": bool(c["webdav_url"] and c["webdav_user"] and c["webdav_pass"]),
            "supabase_url": c["supabase_url"],
            "supabase_email": c["supabase_email"],
            "supabase_configured": bool(c["supabase_url"] and c["supabase_anon_key"]),
            "supabase_signed_in": bool(c["supabase_jwt"]),
            "last_sync_at": c["last_sync_at"],
            "last_sync_status": c["last_sync_status"],
        }

    def update_config(self, payload: dict) -> dict:
        with self._lock:
            if payload.get("provider") in ("gist", "webdav", "supabase"):
                self._cfg["provider"] = payload["provider"]
            if "auto_sync" in payload and payload["auto_sync"] is not None:
                self._cfg["auto_sync"] = bool(payload["auto_sync"])
            for k in (
                "gist_token", "gist_id",
                "webdav_url", "webdav_user", "webdav_pass",
                "supabase_url", "supabase_anon_key", "supabase_email",
            ):
                if k in payload and payload[k] is not None:
                    val = str(payload[k]).strip()
                    # Only overwrite secret if non-empty (so UI doesn't blank saved secrets)
                    if k in ("gist_token", "webdav_pass", "supabase_anon_key") and val == "":
                        continue
                    self._cfg[k] = val
            self._save()
        return self.get_public_config()

    def supabase_auth(self, email: str, password: str, mode: str = "signin") -> dict:
        with self._lock:
            url = self._cfg["supabase_url"].rstrip("/")
            key = self._cfg["supabase_anon_key"]
        if not url or not key:
            raise ValueError("请先填写 Supabase Project URL 和 Anon Key")

        headers = {"apikey": key, "Content-Type": "application/json"}
        if mode == "signup":
            r = requests.post(
                f"{url}/auth/v1/signup",
                headers=headers,
                json={"email": email, "password": password},
                timeout=12,
            )
        else:
            r = requests.post(
                f"{url}/auth/v1/token?grant_type=password",
                headers=headers,
                json={"email": email, "password": password},
                timeout=12,
            )
        data = r.json() if r.content else {}
        if r.status_code >= 400:
            raise ValueError(data.get("error_description") or data.get("msg") or f"登录失败 ({r.status_code})")

        token = data.get("access_token") or ""
        uid = (data.get("user") or {}).get("id") or ""
        with self._lock:
            self._cfg["supabase_email"] = email
            self._cfg["supabase_jwt"] = token
            self._cfg["supabase_user_id"] = uid
            self._save()
        return {"ok": True, "email": email, "signed_in": bool(token)}

    @staticmethod
    def _validated_backup(payload):
        fields = ("playlists", "history", "user_comments")
        if (not isinstance(payload, dict) or not any(k in payload for k in (*fields, "taste"))
                or any(k in payload and not isinstance(payload[k], list) for k in fields)
                or not isinstance(payload.get("taste", {}), dict)):
            raise ValueError("备份文件内容异常，已停止同步")
        return payload

    def _pull_gist(self) -> dict:
        with self._lock:
            token = self._cfg["gist_token"]
            gist_id = self._cfg["gist_id"]
        if not token:
            raise ValueError("请先填写 GitHub Personal Access Token（需勾选 gist 权限）")
        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        if not gist_id:
            # Auto-discover existing Attune (or legacy Lyra) sync Gist
            r = requests.get("https://api.github.com/gists", headers=headers, params={"per_page": 30}, timeout=12)
            if r.status_code >= 400:
                raise ValueError(f"GitHub 鉴权失败 ({r.status_code})，请检查 Token")
            entries = r.json()
            if not isinstance(entries, list) or not all(isinstance(g, dict) and isinstance(g.get("files"), dict) for g in entries):
                raise ValueError("Gist 列表不完整，已停止同步")
            for g in entries:
                gfiles = g.get("files") or {}
                if "attune-cloud-sync.json" in gfiles or "lyra-cloud-sync.json" in gfiles or "attune-sync.json" in gfiles or "lyra-sync.json" in gfiles:
                    gist_id = g["id"]
                    with self._lock:
                        self._cfg["gist_id"] = gist_id
                        self._save()
                    break
        if not gist_id:
            return {}
        r = requests.get(f"https://api.github.com/gists/{gist_id}", headers=headers, timeout=12)
        if r.status_code >= 400:
            raise ValueError(f"读取 Gist 失败 ({r.status_code})")
        gfiles = (r.json() or {}).get("files") or {}
        file_obj = gfiles.get("attune-cloud-sync.json") or gfiles.get("attune-sync.json") or gfiles.get("lyra-cloud-sync.json") or gfiles.get("lyra-sync.json") or {}
        raw = file_obj.get("content") or ""
        if file_obj.get("truncated") or not raw.strip():
            raise ValueError("同步文件不完整，未写入 Gist")
        return self._validated_backup(json.loads(raw))

    def _push_gist(self, bundle: dict):
        with self._lock:
            token = self._cfg["gist_token"]
            gist_id = self._cfg["gist_id"]
        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        payload = {
            "description": "Attune (知音) Cross-Device Music Sync Data",
            "public": False,
            "files": {"attune-cloud-sync.json": {"content": json.dumps(bundle, ensure_ascii=False, indent=2)}},
        }
        if gist_id:
            r = requests.patch(f"https://api.github.com/gists/{gist_id}", headers=headers, json=payload, timeout=15)
        else:
            r = requests.post("https://api.github.com/gists", headers=headers, json=payload, timeout=15)
        if r.status_code >= 400:
            raise ValueError(f"上传到 GitHub Gist 失败 ({r.status_code})")
        new_id = (r.json() or {}).get("id")
        if new_id:
            with self._lock:
                self._cfg["gist_id"] = new_id
                self._save()

    def _pull_webdav(self) -> dict:
        with self._lock:
            url = self._cfg["webdav_url"]
            user = self._cfg["webdav_user"]
            pwd = self._cfg["webdav_pass"]
        if not url or not user or not pwd:
            raise ValueError("请先填写完整的 WebDAV 地址、账号和应用密码")
        r = requests.get(url, auth=(user, pwd), timeout=12)
        if r.status_code == 404:
            return {}
        if r.status_code >= 400:
            raise ValueError(f"WebDAV 读取失败 ({r.status_code})，请检查账号或应用密码")
        if not r.text.strip():
            raise ValueError("未读到 WebDAV 备份，已停止同步")
        return self._validated_backup(r.json())

    def _push_webdav(self, bundle: dict):
        with self._lock:
            url = self._cfg["webdav_url"]
            user = self._cfg["webdav_user"]
            pwd = self._cfg["webdav_pass"]
        # Try creating parent directory cleanly (ignore if already exists)
        parent = url.rsplit("/", 1)[0]
        if parent.startswith("http"):
            try:
                requests.request("MKCOL", parent + "/", auth=(user, pwd), timeout=6)
            except Exception:
                pass
        r = requests.put(
            url,
            auth=(user, pwd),
            headers={"Content-Type": "application/json; charset=utf-8"},
            data=json.dumps(bundle, ensure_ascii=False, indent=2).encode("utf-8"),
            timeout=15,
        )
        if r.status_code >= 400:
            raise ValueError(f"WebDAV 写入失败 ({r.status_code})")

    def _pull_supabase(self) -> dict:
        with self._lock:
            url = self._cfg["supabase_url"].rstrip("/")
            key = self._cfg["supabase_anon_key"]
            jwt = self._cfg["supabase_jwt"]
            uid = self._cfg["supabase_user_id"] or "default"
        if not url or not key:
            raise ValueError("请先配置 Supabase URL 与 Anon Key")
        headers = {"apikey": key, "Authorization": f"Bearer {jwt or key}"}
        r = requests.get(f"{url}/rest/v1/attune_sync", headers=headers, params={"user_id": f"eq.{uid}", "select": "payload"}, timeout=12)
        if r.status_code == 404:
            r = requests.get(f"{url}/rest/v1/lyra_sync", headers=headers, params={"user_id": f"eq.{uid}", "select": "payload"}, timeout=12)
        if r.status_code >= 400:
            raise ValueError(f"Supabase 读取失败 ({r.status_code})，请确认已建 attune_sync 表")
        rows = r.json()
        if not isinstance(rows, list) or (rows and not isinstance(rows[0], dict)):
            raise ValueError("Supabase 返回格式异常，已停止同步")
        return self._validated_backup(rows[0].get("payload")) if rows else {}

    def _push_supabase(self, bundle: dict):
        with self._lock:
            url = self._cfg["supabase_url"].rstrip("/")
            key = self._cfg["supabase_anon_key"]
            jwt = self._cfg["supabase_jwt"]
            uid = self._cfg["supabase_user_id"] or "default"
        headers = {
            "apikey": key,
            "Authorization": f"Bearer {jwt or key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        }
        r = requests.post(
            f"{url}/rest/v1/attune_sync",
            headers=headers,
            json={"user_id": uid, "payload": bundle, "updated_at": int(time.time())},
            timeout=15,
        )
        if r.status_code == 404:
            r = requests.post(
                f"{url}/rest/v1/lyra_sync",
                headers=headers,
                json={"user_id": uid, "payload": bundle, "updated_at": int(time.time())},
                timeout=15,
            )
        if r.status_code >= 400:
            raise ValueError(f"Supabase 写入失败 ({r.status_code})")

    def run_sync(self, local_bundle: dict, direction: str = "merge") -> tuple:
        """
        Execute cloud sync (`merge` | `push` | `pull`).
        Returns (merged_bundle, summary_dict).
        """
        with self._lock:
            provider = self._cfg["provider"]

        remote = {}
        if direction in ("merge", "pull"):
            if provider == "gist":
                remote = self._pull_gist()
            elif provider == "webdav":
                remote = self._pull_webdav()
            elif provider == "supabase":
                remote = self._pull_supabase()

        if not isinstance(remote, dict) or any(k in remote and not isinstance(remote[k], list)
                                               for k in ("playlists", "history", "user_comments")):
            raise ValueError("备份结构异常，已停止同步")
        # A foreign session may still contain an old stream, file path or
        # preview flag. Keep usable local handles on this device only.
        remote = portable_bundle(remote)
        if direction == "push":
            merged = dict(local_bundle)
        elif direction == "pull" and remote:
            merged = merge_sync_bundles(remote, local_bundle)
        else:
            merged = merge_sync_bundles(local_bundle, remote)

        merged["synced_at"] = int(time.time())
        merged["app"] = "Attune"

        if direction in ("merge", "push"):
            outgoing = portable_bundle(merged)
            if provider == "gist":
                self._push_gist(outgoing)
            elif provider == "webdav":
                self._push_webdav(outgoing)
            elif provider == "supabase":
                self._push_supabase(outgoing)

        now = int(time.time())
        status_msg = f"已通过 {provider.upper()} 同步成功"
        with self._lock:
            self._cfg["last_sync_at"] = now
            self._cfg["last_sync_status"] = status_msg
            self._save()

        return merged, {
            "ok": True,
            "provider": provider,
            "synced_at": now,
            "playlists": len(merged.get("playlists") or []),
            "history": len(merged.get("history") or []),
            "user_comments": len(merged.get("user_comments") or []),
            "status": status_msg,
        }


_TRACK_FIELDS = frozenset("""
    id track_id source_id source_label source sourceLabel identifier title artist song_name
    singers album cover cover_url duration duration_sec played_at added_at ext bitrate file_size
    has_lyric lossless quality_tier neteaseId qqMid qqSongId qq_song_id kugouHash kugou320Hash
    kugouSqHash rid miguContentId miguCopyrightId rank
""".split())


def library_id(track_id):
    """Keep local file names out of handoff and sync payloads."""
    return 'library:' + hashlib.sha256(track_id.encode('utf-8', 'surrogatepass')).hexdigest()[:24]


def portable_track(row):
    """Only catalogue values may cross the sync boundary, including old backups."""
    if not isinstance(row, dict):
        return {}
    out = {k: v for k, v in row.items() if k in _TRACK_FIELDS and isinstance(v, (str, int, float))}
    for key in ('id', 'track_id', 'identifier'):
        if re.match(r'^(?:/|\\|[a-z]:[/\\]|(?:https?|data|blob|file|content):)', str(out.get(key, '')).strip(), re.I):
            out.pop(key, None)
    if str(out.get('track_id', '')).startswith('local:') or out.get('source_id') == 'LocalLibrary':
        for key in ('id', 'track_id', 'identifier'):
            if str(out.get(key, '')).startswith('local:'):
                out[key] = library_id(out[key])
        out.update(source='电脑曲库', source_label='电脑曲库')
        out.pop('sourceLabel', None)
    for key in ('cover', 'cover_url'):
        if key in out and not re.match(r'^https?://', str(out[key]), re.I):
            out.pop(key)
    if isinstance(row.get('kugou_variants'), dict):
        out['kugou_variants'] = {
            k: v for k, v in row['kugou_variants'].items()
            if k in ('FileHash', 'HQFileHash', 'SQFileHash') and re.fullmatch(r'[a-f0-9]{32}', str(v), re.I)
        }
    return out


def portable_bundle(bundle):
    """Make a wire copy without mutating the provider's on-device records."""
    result = dict(bundle)
    if 'playlists' in bundle:
        result['playlists'] = [
            {**{k: p[k] for k in ('id', 'name', 'system', 'created_at', 'updated_at', 'description') if k in p},
             'tracks': [portable_track(t) for t in p.get('tracks') or [] if isinstance(t, dict)]}
            for p in bundle['playlists'] if isinstance(p, dict)]
    if 'history' in bundle:
        result['history'] = [portable_track(t) for t in bundle['history'] if isinstance(t, dict)]
    if 'user_comments' in bundle:
        result['user_comments'] = [
            dict(c, track=portable_track(c['track'])) if isinstance(c.get('track'), dict) else c
            for c in bundle['user_comments'] if isinstance(c, dict)]
    return result


def _norm_sync_track(t: dict) -> dict:
    """Normalize track dict across Desktop and Mobile schemas without losing fields."""
    if not isinstance(t, dict):
        return {}
    out = dict(t)
    song = str(out.get("song_name") or out.get("title") or "").strip()
    singers = str(out.get("singers") or out.get("artist") or "").strip()
    if not song:
        return {}
    out["song_name"] = song
    out["singers"] = singers or "未知艺人"
    tid = str(out.get("track_id") or out.get("id") or "").strip()
    if not tid:
        tid = "sync:" + hashlib.md5(f"{song.lower()}::{singers.lower()}".encode("utf-8")).hexdigest()[:14]
    out["track_id"] = tid
    out.setdefault("id", tid)
    if not out.get("cover_url") and out.get("cover"):
        out["cover_url"] = out["cover"]
    if not out.get("cover") and out.get("cover_url"):
        out["cover"] = out["cover_url"]
    return out


def _sync_track_dedup_key(t: dict) -> str:
    song = str(t.get("song_name") or t.get("title") or "").strip().lower()
    singers = str(t.get("singers") or t.get("artist") or "").split("/")[0].split(",")[0].strip().lower()
    if song:
        return f"{song}::{singers}"
    return str(t.get("track_id") or t.get("id") or "")


def merge_sync_bundles(local: dict, remote: dict) -> dict:
    """Non-destructive union merge of playlists, favorites, history, taste profile, and My Comments journal."""
    if not remote or not isinstance(remote, dict):
        return dict(local or {})
    if not local or not isinstance(local, dict):
        return dict(remote or {})

    # 1. Merge Playlists & Favorites cleanly by ID (unifying 'favorites' / system favorite playlist)
    pl_map = {}
    order = []
    for src in (local.get("playlists") or [], remote.get("playlists") or []):
        for pl in src:
            if not isinstance(pl, dict) or not pl.get("id"):
                continue
            raw_id = str(pl["id"])
            is_fav = bool(pl.get("system")) or raw_id in ("favorites", "fav") or pl.get("name") == "我喜欢的音乐"
            pid = "favorites" if is_fav else raw_id
            if pid not in pl_map:
                pl_map[pid] = {
                    **pl,
                    "id": pid,
                    "name": "我喜欢的音乐" if is_fav else (pl.get("name") or "未命名歌单"),
                    "system": is_fav,
                    "created_at": int(pl.get("created_at") or time.time()),
                    "tracks": [],
                    "_seen": set(),
                }
                order.append(pid)
            existing = pl_map[pid]
            for raw_t in (pl.get("tracks") or []):
                nt = _norm_sync_track(raw_t)
                if not nt:
                    continue
                dk = _sync_track_dedup_key(nt)
                if dk and dk not in existing["_seen"]:
                    existing["tracks"].append(nt)
                    existing["_seen"].add(dk)

    for pl in pl_map.values():
        pl.pop("_seen", None)

    # 2. Merge History sorted by played_at desc (deduped by song + primary artist)
    hist_map = {}
    for src in (local.get("history") or [], remote.get("history") or []):
        for raw_item in src:
            item = _norm_sync_track(raw_item)
            if not item:
                continue
            try:
                stamp = int(float(item.get("played_at") or 0))
                item["played_at"] = max(0, stamp // 1000 if stamp > 10_000_000_000 else stamp)
            except (TypeError, ValueError, OverflowError):
                item["played_at"] = 0
            dk = _sync_track_dedup_key(item)
            prev = hist_map.get(dk)
            if not prev or int(item.get("played_at") or 0) > int(prev.get("played_at") or 0):
                hist_map[dk] = item
    merged_history = sorted(hist_map.values(), key=lambda x: -int(x.get("played_at") or 0))[:200]

    # 3. Merge Personal Listening Journal ("我的评论" user_comments)
    cmt_map = {}
    for src in (local.get("user_comments") or [], remote.get("user_comments") or []):
        for c in src:
            if not isinstance(c, dict) or not str(c.get("content") or "").strip():
                continue
            cid = str(c.get("id") or "").strip()
            sig = cid or f"{c.get('song_name','')}::{c.get('ts',0)}::{str(c.get('content',''))[:40]}"
            if sig not in cmt_map:
                cmt_map[sig] = dict(c)
    merged_comments = sorted(cmt_map.values(), key=lambda x: -int(x.get("ts") or 0))[:500]

    # 4. Merge Taste Profile
    lt = local.get("taste") or {}
    rt = remote.get("taste") or {}
    aw = dict(lt.get("artist_weights") or {})
    for k, v in (rt.get("artist_weights") or {}).items():
        aw[k] = max(float(aw.get(k, 0)), float(v))
    da = dict(lt.get("disliked_artists") or {})
    for k, v in (rt.get("disliked_artists") or {}).items():
        da[k] = max(int(da.get(k, 0)), int(v))

    ev_seen = set()
    merged_events = []
    for ev in (lt.get("play_events") or []) + (rt.get("play_events") or []):
        if not isinstance(ev, dict):
            continue
        ek = f"{ev.get('ts')}:{ev.get('song_name')}"
        if ek not in ev_seen:
            ev_seen.add(ek)
            merged_events.append(ev)
    merged_events.sort(key=lambda x: -int(x.get("ts") or 0))

    merged_taste = {
        "onboarded": bool(lt.get("onboarded") or rt.get("onboarded")),
        "preferred_artists": list(dict.fromkeys((lt.get("preferred_artists") or []) + (rt.get("preferred_artists") or [])))[:20],
        "preferred_styles": list(dict.fromkeys((lt.get("preferred_styles") or []) + (rt.get("preferred_styles") or [])))[:12],
        "disliked_keys": list(dict.fromkeys((lt.get("disliked_keys") or []) + (rt.get("disliked_keys") or [])))[-300:],
        "disliked_artists": da,
        "artist_weights": aw,
        "play_events": merged_events[:600],
    }

    return {
        "playlists": [pl_map[pid] for pid in order],
        "history": merged_history,
        "user_comments": merged_comments,
        "taste": merged_taste,
    }


def detect_lan_ip() -> str:
    """Detect the active physical Wi-Fi/LAN IPv4 address (avoiding TUN/VPN 198.18/198.19 ranges)."""
    import subprocess
    for iface in ("en0", "en1"):
        try:
            out = subprocess.check_output(["ipconfig", "getifaddr", iface], stderr=subprocess.DEVNULL, timeout=1).decode().strip()
            if out and not out.startswith("127.") and not out.startswith("198.18.") and not out.startswith("198.19."):
                return out
        except Exception:
            pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.5)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"
