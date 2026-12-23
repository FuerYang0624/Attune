/**
 * Lyra Mobile Clean Engine v2.0.0 (Zero Built-in Commercial Scrapers)
 * ===================================================================
 * Provides 100% legal built-in services for Android & iOS:
 *   1. Open Radio Browser (https://www.radio-browser.info/ — public open-data radio directory)
 *   2. LRCLIB Open Synced Lyrics (https://lrclib.net/)
 *   3. Official Open Radio Example Plugin loader
 *   4. 3-Way Cross-Device Sync (LAN Direct Mac + WebDAV + GitHub Gist), including plugin_subscriptions!
 *   5. China-CDN + GitHub Release Update Checker
 *
 * All external commercial/third-party audio retrieval is handled exclusively by user-imported
 * plugins running inside `plugin_runtime.js` (`window.LyraPlugins`).
 *
 * License: MIT
 */
(function (global) {
  'use strict';

  const capHttp = () => (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp) || null;

  async function httpReq(opts) {
    const ch = capHttp();
    const method = String(opts.method || 'GET').toUpperCase();
    const headers = Object.assign({ 'User-Agent': 'Lyra-Mobile/2.0' }, opts.headers || {});
    if (ch) {
      const req = {
        url: opts.url,
        method,
        headers,
        connectTimeout: opts.timeout || 12000,
        readTimeout: opts.timeout || 12000,
      };
      if (opts.data !== undefined && method !== 'GET' && method !== 'HEAD') req.data = opts.data;
      const res = await ch.request(req);
      let data = res.data;
      if (opts.expectJson && typeof data === 'string') {
        try { data = JSON.parse(data); } catch (_) {}
      }
      return { status: res.status || 200, data, headers: res.headers || {} };
    }
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeout || 12000);
    try {
      const res = await fetch(opts.url, {
        method,
        headers,
        body: (opts.data !== undefined && method !== 'GET' && method !== 'HEAD')
          ? (typeof opts.data === 'string' ? opts.data : JSON.stringify(opts.data))
          : undefined,
        signal: ctrl.signal,
      });
      const txt = await res.text();
      let data = txt;
      if (opts.expectJson) { try { data = JSON.parse(txt); } catch (_) {} }
      return { status: res.status, data, headers: {} };
    } finally {
      clearTimeout(tid);
    }
  }

  function fmtSec(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /* =========================================================================
   * 1. 100% Legal Open Radio Browser (Public Community Radio Directory)
   * ========================================================================= */
  const OPEN_RADIOS = [
    { id: 'lofi',       title: 'Lo-Fi 专注',   sub: '全球 Lo-Fi 开放电台', tag: 'lofi',       cover: './radios/focus_study.jpg' },
    { id: 'classical',  title: '古典钢琴',     sub: '古典乐与器乐直播流',  tag: 'classical',  cover: './radios/chinese_classic.jpg' },
    { id: 'jazz',       title: '深夜爵士',     sub: 'Smooth Jazz Radio',   tag: 'jazz',       cover: './radios/night_chill.jpg' },
    { id: 'ambient',    title: '纯净氛围',     sub: '冥想阅读白噪音电台',  tag: 'ambient',    cover: './radios/cantonese.jpg' },
    { id: 'electronic', title: '律动电子',     sub: '运动提神公开电台',    tag: 'electronic', cover: './radios/workout.jpg' },
    { id: 'pop',        title: '全球流行',     sub: '世界各地热门公开台',  tag: 'pop',        cover: './radios/global_pop.jpg' },
  ];

  const RADIO_MIRRORS = [
    'https://de1.api.radio-browser.info/json',
    'https://nl1.api.radio-browser.info/json',
    'https://at1.api.radio-browser.info/json',
  ];

  async function fetchOpenRadioStations(tagOrId, limit = 24) {
    const preset = OPEN_RADIOS.find(r => r.id === tagOrId || r.tag === tagOrId) || OPEN_RADIOS[0];
    for (const base of RADIO_MIRRORS) {
      try {
        const url = `${base}/stations/bytag/${encodeURIComponent(preset.tag)}?hidebroken=true&order=votes&reverse=true&limit=${limit}`;
        const r = await httpReq({ url, expectJson: true, timeout: 8000 });
        if (r.status === 200 && Array.isArray(r.data) && r.data.length) {
          return r.data
            .filter(st => st && /^https?:\/\//i.test(st.url_resolved || st.url || ''))
            .map(st => ({
              track_id: `radio:${st.stationuuid || st.name}`,
              song_name: String(st.name || 'Open Radio').trim(),
              singers: `${st.country || 'Global'} · ${preset.title}`,
              album: `LIVE · ${String(st.codec || 'MP3').toUpperCase()}${st.bitrate ? ' ' + st.bitrate + 'k' : ''}`,
              duration: 'LIVE',
              duration_sec: 0,
              cover_url: (st.favicon && /^https?:\/\//i.test(st.favicon)) ? st.favicon : preset.cover,
              source: 'open:radio',
              source_label: '开放电台',
              is_radio: true,
              direct_url: st.url_resolved || st.url,
              lossless: ['FLAC', 'WAV'].includes(String(st.codec || '').toUpperCase()),
            }));
        }
      } catch (_) {}
    }
    return [];
  }

  /* =========================================================================
   * 2. Official Legal Example Plugin Source (Open Radio Browser)
   * ========================================================================= */
  const OPEN_RADIO_EXAMPLE_CODE = `
const axios = require("axios");
const API_BASE = "https://de1.api.radio-browser.info/json";
function mapStation(st) {
  return {
    id: st.stationuuid || st.url_resolved || st.name,
    title: (st.name || "Open Radio").trim(),
    artist: [st.country || "Global", st.tags ? st.tags.split(",").slice(0, 2).join(" · ") : "Live Radio"].filter(Boolean).join(" · "),
    album: st.codec ? ("LIVE · " + String(st.codec).toUpperCase() + (st.bitrate ? " " + st.bitrate + "kbps" : "")) : "Open Radio",
    artwork: st.favicon && /^https?:\\/\\//i.test(st.favicon) ? st.favicon : "",
    duration: 0,
    url: st.url_resolved || st.url || "",
  };
}
module.exports = {
  platform: "Open Radio",
  version: "1.0.0",
  author: "Lyra Open Source",
  description: "全球开源社区网络电台检索（Radio Browser Public API，完全合法示例插件）",
  async search(query, page = 1) {
    const res = await axios.get(API_BASE + "/stations/search", { params: { name: query, hidebroken: true, order: "clickcount", reverse: true, limit: 25, offset: (page - 1) * 25 } });
    const list = Array.isArray(res.data) ? res.data : [];
    return { isEnd: list.length < 25, data: list.filter(s => s && (s.url_resolved || s.url)).map(mapStation) };
  },
  async getMediaSource(item) { return item && item.url ? { url: item.url } : null; },
  async getTopLists() {
    return [{ title: "全球开放电台精选", data: [
      { id: "lofi", title: "Lo-Fi 专注学习" },
      { id: "classical", title: "古典钢琴与交响" },
      { id: "jazz", title: "深夜爵士咖啡" },
      { id: "ambient", title: "白噪音与氛围" },
      { id: "pop", title: "全球流行热台" }
    ]}];
  },
  async getTopListDetail(topListItem) {
    const tag = (topListItem && topListItem.id) || "lofi";
    const res = await axios.get(API_BASE + "/stations/bytag/" + encodeURIComponent(tag), { params: { hidebroken: true, order: "votes", reverse: true, limit: 25 } });
    const list = Array.isArray(res.data) ? res.data : [];
    return { title: (topListItem && topListItem.title) || tag, musicList: list.filter(s => s && (s.url_resolved || s.url)).map(mapStation) };
  }
};
`.trim();

  /* =========================================================================
   * 3. Open Synced Lyrics (LRCLIB Public Open API) & LRC Parser
   * ========================================================================= */
  async function fetchOpenLyrics(track) {
    if (!track || !track.song_name) return { lrc: '', tlyric: '' };
    const artist = String(track.singers || '').split(/[/,&、，]+/)[0].trim();
    const qs = artist
      ? `track_name=${encodeURIComponent(track.song_name)}&artist_name=${encodeURIComponent(artist)}`
      : `q=${encodeURIComponent(track.song_name)}`;
    try {
      const r = await httpReq({ url: `https://lrclib.net/api/search?${qs}`, expectJson: true, timeout: 7000 });
      if (r.status === 200 && Array.isArray(r.data) && r.data.length) {
        const hit = r.data.find(x => x && x.syncedLyrics) || r.data[0];
        return { lrc: (hit && (hit.syncedLyrics || hit.plainLyrics)) || '', tlyric: '' };
      }
    } catch (_) {}
    return { lrc: '', tlyric: '' };
  }

  function parseLRC(lrcText, transText = '') {
    const parseOne = (txt) => {
      const out = [];
      for (const raw of String(txt || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        const times = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
        const content = line.replace(/\[[^\]]*\]/g, '').trim();
        if (!content) continue;
        for (const m of times) {
          const ms = m[3] ? Number('0.' + m[3]) : 0;
          out.push({ t: Number(m[1]) * 60 + Number(m[2]) + ms, text: content, sub: '' });
        }
      }
      return out.sort((a, b) => a.t - b.t);
    };
    const main = parseOne(lrcText);
    const trans = parseOne(transText);
    if (trans.length) {
      for (const tl of trans) {
        const match = main.find(m => Math.abs(m.t - tl.t) <= 0.45 && !m.sub);
        if (match) match.sub = tl.text;
      }
    }
    return main;
  }

  /* =========================================================================
   * 4. Cross-Device Sync (Playlists + History + Plugin Subscriptions!)
   * ========================================================================= */
  function mergeSyncData(local, remote) {
    const tk = (t) => `${t.song_name || ''}::${t.singers || ''}`;
    const plMap = new Map();
    const order = [];
    for (const src of [local.playlists || [], remote.playlists || []]) {
      for (const p of src) {
        if (!p || !p.id) continue;
        if (!plMap.has(p.id)) {
          plMap.set(p.id, { id: p.id, name: p.name || '未命名歌单', system: !!p.system, tracks: [] });
          order.push(p.id);
        }
        const dst = plMap.get(p.id);
        const seen = new Set(dst.tracks.map(tk));
        for (const t of (p.tracks || [])) {
          if (t && t.song_name && !seen.has(tk(t))) { seen.add(tk(t)); dst.tracks.push(t); }
        }
      }
    }
    const histSeen = new Set();
    const history = [];
    for (const t of [...(local.history || []), ...(remote.history || [])]) {
      if (t && t.song_name && !histSeen.has(tk(t))) { histSeen.add(tk(t)); history.push(t); }
      if (history.length >= 120) break;
    }
    const subMap = new Map();
    for (const s of [...(local.plugin_subscriptions || []), ...(remote.plugin_subscriptions || [])]) {
      if (s && s.url) subMap.set(s.url, s);
    }
    return {
      playlists: order.map(id => plMap.get(id)),
      history,
      plugin_subscriptions: [...subMap.values()],
    };
  }

  async function syncWithLan({ lanUrl, localPayload }) {
    const base = String(lanUrl || '').trim().replace(/\/+$/, '');
    if (!base.startsWith('http')) throw new Error('请输入有效的局域网地址');
    const r = await httpReq({
      url: `${base}/api/sync/lan-merge`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify({
        playlists: localPayload.playlists || [],
        history: localPayload.history || [],
        plugin_subscriptions: localPayload.plugin_subscriptions || [],
      }),
      expectJson: true,
      timeout: 12000,
    });
    if (r.status < 200 || r.status >= 300 || !r.data || !r.data.ok) {
      throw new Error('无法连接电脑端 Lyra，请确认两台设备在同一 Wi-Fi 且电脑已开启 --lan');
    }
    return { merged: mergeSyncData(localPayload, r.data) };
  }

  async function syncWithWebDav({ url, username, password, localPayload }) {
    const target = String(url || '').trim().replace(/\/+$/, '');
    const fileUrl = target.endsWith('.json') ? target : `${target}/lyra-sync.json`;
    const auth = 'Basic ' + btoa(unescape(encodeURIComponent(`${username}:${password}`)));
    let remote = {};
    try {
      const g = await httpReq({ url: fileUrl, method: 'GET', headers: { Authorization: auth }, expectJson: true, timeout: 12000 });
      if (g.status >= 200 && g.status < 300 && g.data && typeof g.data === 'object') remote = g.data;
    } catch (_) {}
    const merged = mergeSyncData(localPayload, remote);
    const p = await httpReq({
      url: fileUrl,
      method: 'PUT',
      headers: { Authorization: auth, 'Content-Type': 'application/json; charset=utf-8' },
      data: JSON.stringify({ ...merged, synced_at: Math.floor(Date.now() / 1000), app: 'Lyra' }, null, 2),
      timeout: 15000,
    });
    if (p.status >= 400) throw new Error(`WebDAV 写入失败 (HTTP ${p.status})`);
    return { merged };
  }

  async function syncWithGist({ token, gistId, localPayload }) {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    };
    let gid = String(gistId || '').trim();
    if (!gid) {
      const lst = await httpReq({ url: 'https://api.github.com/gists?per_page=30', headers, expectJson: true, timeout: 12000 });
      if (Array.isArray(lst.data)) {
        const hit = lst.data.find(g => g.files && g.files['lyra-cloud-sync.json']);
        if (hit) gid = hit.id;
      }
    }
    let remote = {};
    if (gid) {
      const gr = await httpReq({ url: `https://api.github.com/gists/${gid}`, headers, expectJson: true, timeout: 12000 });
      const content = gr.data && gr.data.files && gr.data.files['lyra-cloud-sync.json'] && gr.data.files['lyra-cloud-sync.json'].content;
      if (content) { try { remote = JSON.parse(content); } catch (_) {} }
    }
    const merged = mergeSyncData(localPayload, remote);
    const body = JSON.stringify({
      description: 'Lyra (天琴) Cross-Device Sync',
      public: false,
      files: { 'lyra-cloud-sync.json': { content: JSON.stringify(merged, null, 2) } },
    });
    const wr = await httpReq({
      url: gid ? `https://api.github.com/gists/${gid}` : 'https://api.github.com/gists',
      method: gid ? 'PATCH' : 'POST',
      headers,
      data: body,
      expectJson: true,
      timeout: 15000,
    });
    if (wr.status >= 400) throw new Error(`GitHub Gist 写入失败 (HTTP ${wr.status})`);
    return { gistId: (wr.data && wr.data.id) || gid, merged };
  }

  /* =========================================================================
   * 5. Automatic Update Checker (China CDN + GitHub Releases)
   * ========================================================================= */
  function cmpVer(a, b) {
    const pa = String(a || '0').replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
    const pb = String(b || '0').replace(/^v/i, '').split('.').map(x => parseInt(x, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  }

  async function checkAppUpdate(curVer) {
    const t = Date.now();
    for (const u of [
      `https://cdn.jsdelivr.net/gh/FuerYang0624/Lyra@main/version.json?t=${t}`,
      `https://fastly.jsdelivr.net/gh/FuerYang0624/Lyra@main/version.json?t=${t}`,
    ]) {
      try {
        const r = await httpReq({ url: u, expectJson: true, timeout: 7000 });
        if (r.status === 200 && r.data && r.data.version) {
          const latest = String(r.data.version).replace(/^v/i, '').trim();
          const urls = Array.isArray(r.data.apk_urls)
            ? r.data.apk_urls
            : (Array.isArray(r.data.android_urls) ? r.data.android_urls : []);
          return {
            ok: true,
            latestVersion: latest,
            hasUpdate: cmpVer(latest, curVer) > 0,
            downloadUrl: urls[0] || r.data.release_url || '',
            downloadUrls: urls,
            releaseUrl: r.data.release_url || 'https://github.com/FuerYang0624/Lyra/releases/latest',
            notes: r.data.notes || '',
          };
        }
      } catch (_) {}
    }
    return { ok: false, hasUpdate: false };
  }

  global.LyraEngine = {
    OPEN_RADIOS,
    OPEN_RADIO_EXAMPLE_CODE,
    fmtSec,
    fetchOpenRadioStations,
    fetchOpenLyrics,
    parseLRC,
    syncWithLan,
    syncWithWebDav,
    syncWithGist,
    checkAppUpdate,
  };
})(typeof window !== 'undefined' ? window : globalThis);
