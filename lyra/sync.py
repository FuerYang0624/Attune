"""
Lyra Tri-Engine Cross-Device Cloud Sync (三引擎跨端云同步)
========================================================
Supports zero-server-cost & optional account sync across macOS, Windows, Linux, iOS & Android:
  1. GitHub Private Gist Sync (Personal Access Token with `gist` scope — zero server!)
  2. WebDAV Sync (Jianguoyun 坚果云 / Nextcloud / Alist / Synology NAS)
  3. Supabase Sync (Optional standard Email/Password or Anon REST backend)
  4. LAN Mobile Direct Connect helper (detects Mac local Wi-Fi IP for phone access)
"""

import os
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
            "gist_token": "",
            "gist_id": "",
            "webdav_url": "https://dav.jianguoyun.com/dav/Lyra/lyra-sync.json",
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
            # Auto-discover existing Lyra sync Gist
            r = requests.get("https://api.github.com/gists", headers=headers, params={"per_page": 30}, timeout=12)
            if r.status_code >= 400:
                raise ValueError(f"GitHub 鉴权失败 ({r.status_code})，请检查 Token")
            for g in (r.json() or []):
                if "lyra-cloud-sync.json" in (g.get("files") or {}):
                    gist_id = g["id"]
                    with self._lock:
                        self._cfg["gist_id"] = gist_id
                        self._save()
                    break
        if not gist_id:
            return {}
        r = requests.get(f"https://api.github.com/gists/{gist_id}", headers=headers, timeout=12)
        if r.status_code == 404:
            return {}
        if r.status_code >= 400:
            raise ValueError(f"读取 Gist 失败 ({r.status_code})")
        file_obj = ((r.json() or {}).get("files") or {}).get("lyra-cloud-sync.json") or {}
        raw = file_obj.get("content") or ""
        return json.loads(raw) if raw.strip() else {}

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
            "description": "Lyra (天琴) Cross-Device Music Sync Data",
            "public": False,
            "files": {"lyra-cloud-sync.json": {"content": json.dumps(bundle, ensure_ascii=False, indent=2)}},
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
        return r.json() if r.text.strip() else {}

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
        r = requests.get(f"{url}/rest/v1/lyra_sync", headers=headers, params={"user_id": f"eq.{uid}", "select": "payload"}, timeout=12)
        if r.status_code >= 400:
            raise ValueError(f"Supabase 读取失败 ({r.status_code})，请确认已建 lyra_sync 表")
        rows = r.json() or []
        return rows[0].get("payload") or {} if rows else {}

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

        if direction == "push":
            merged = dict(local_bundle)
        elif direction == "pull" and remote:
            merged = merge_sync_bundles(remote, local_bundle)
        else:
            merged = merge_sync_bundles(local_bundle, remote)

        merged["synced_at"] = int(time.time())
        merged["app"] = "Lyra"

        if direction in ("merge", "push"):
            if provider == "gist":
                self._push_gist(merged)
            elif provider == "webdav":
                self._push_webdav(merged)
            elif provider == "supabase":
                self._push_supabase(merged)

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
            "status": status_msg,
        }


def merge_sync_bundles(local: dict, remote: dict) -> dict:
    """Non-destructive union merge of playlists, listening history, and taste profile."""
    if not remote or not isinstance(remote, dict):
        return dict(local or {})
    if not local or not isinstance(local, dict):
        return dict(remote or {})

    # 1. Merge Playlists & Favorites cleanly by ID
    pl_map = {}
    order = []
    for src in (local.get("playlists") or [], remote.get("playlists") or []):
        for pl in src:
            if not isinstance(pl, dict) or not pl.get("id"):
                continue
            pid = pl["id"]
            if pid not in pl_map:
                pl_map[pid] = {
                    "id": pid,
                    "name": pl.get("name") or "未命名歌单",
                    "system": bool(pl.get("system")),
                    "created_at": int(pl.get("created_at") or time.time()),
                    "tracks": [],
                }
                order.append(pid)
            existing = pl_map[pid]
            seen_tids = {t.get("track_id") for t in existing["tracks"] if isinstance(t, dict)}
            for t in (pl.get("tracks") or []):
                if isinstance(t, dict) and t.get("track_id") and t["track_id"] not in seen_tids:
                    existing["tracks"].append(t)
                    seen_tids.add(t["track_id"])

    # 2. Merge History sorted by played_at desc (deduped by track_id)
    hist_map = {}
    for src in (local.get("history") or [], remote.get("history") or []):
        for item in src:
            if not isinstance(item, dict) or not item.get("track_id"):
                continue
            tid = item["track_id"]
            prev = hist_map.get(tid)
            if not prev or int(item.get("played_at") or 0) > int(prev.get("played_at") or 0):
                hist_map[tid] = item
    merged_history = sorted(hist_map.values(), key=lambda x: -int(x.get("played_at") or 0))[:200]

    # 3. Merge Taste Profile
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

    # 4. Merge Plugin Subscriptions (deduped by URL — lets users configure plugins once across Mac & Phone!)
    sub_map = {}
    for src in (local.get("plugin_subscriptions") or [], remote.get("plugin_subscriptions") or []):
        for sub in src:
            if not isinstance(sub, dict) or not sub.get("url"):
                continue
            u = str(sub["url"]).strip()
            prev = sub_map.get(u)
            if not prev or int(sub.get("updatedAt") or 0) > int(prev.get("updatedAt") or 0):
                sub_map[u] = {
                    "url": u,
                    "name": str(sub.get("name") or "插件订阅源"),
                    "updatedAt": int(sub.get("updatedAt") or time.time()),
                    "count": int(sub.get("count") or 0),
                }

    return {
        "playlists": [pl_map[pid] for pid in order],
        "history": merged_history,
        "taste": merged_taste,
        "plugin_subscriptions": list(sub_map.values()),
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
