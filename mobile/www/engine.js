'use strict';

/* ==========================================================================
   Attune · 知音 Mobile Standalone Engine v3.2.0 (Zero-Server Native Android & iOS)
   - 5-Platform Official Studio-First Engine (QQ / NetEase / Kugou / Kuwo / Qishui)
   - Strict Artist-Alias & Anti-Cover Shield (Zero Wrong-Song / Cover Impostors)
   - Full 300–500+ Song Playlist Import (QQ 30-Step / NetEase 100-Chunk / Qishui)
   - Multi-Platform Aggregated Comments + Exact-ID Instant Synced Lyrics
   ========================================================================== */

(function (global) {
  const UA_MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  const UA_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  // ---------------- Native CapacitorHttp / fetch unified helper ----------------
  async function httpRequest(url, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers = { 'User-Agent': opts.ua || UA_MOBILE, ...(opts.headers || {}) };
    const capHttp = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp;
    if (capHttp && typeof capHttp.request === 'function') {
      const res = await capHttp.request({
        url,
        method,
        headers,
        data: opts.body,
        connectTimeout: opts.timeout || 10000,
        readTimeout: opts.timeout || 14000,
        responseType: opts.responseType || 'text',
      });
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        url: res.url || url,
        headers: res.headers || {},
        text: typeof res.data === 'string' ? res.data : JSON.stringify(res.data),
        json: typeof res.data === 'object' && res.data !== null ? res.data : null,
      };
    }
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeout || 14000);
    try {
      const r = await fetch(url, { method, headers, body: opts.body, signal: ctrl.signal, redirect: 'follow' });
      const text = await r.text();
      return { ok: r.ok, status: r.status, url: r.url || url, headers: {}, text, json: null };
    } finally {
      clearTimeout(tid);
    }
  }

  async function httpJson(url, opts = {}) {
    const res = await httpRequest(url, opts);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (res.json) return res.json;
    return JSON.parse(res.text);
  }

  // ---------------- Pure-JS Kuwo DES64 (bit-for-bit verified) ----------------
  const MASK32 = 0xFFFFFFFFn;
  const MASK64 = 0xFFFFFFFFFFFFFFFFn;
  const ARRAYLS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];
  const ARRAYLSMASK = [0n, 0x100001n, 0x300003n];
  const ARRAYE = [31,0,1,2,3,4,-1,-1,3,4,5,6,7,8,-1,-1,7,8,9,10,11,12,-1,-1,11,12,13,14,15,16,-1,-1,15,16,17,18,19,20,-1,-1,19,20,21,22,23,24,-1,-1,23,24,25,26,27,28,-1,-1,27,28,29,30,31,30,-1,-1];
  const ARRAYIP1 = [39,7,47,15,55,23,63,31,38,6,46,14,54,22,62,30,37,5,45,13,53,21,61,29,36,4,44,12,52,20,60,28,35,3,43,11,51,19,59,27,34,2,42,10,50,18,58,26,33,1,41,9,49,17,57,25,32,0,40,8,48,16,56,24];
  const ARRAYIP2 = [57,49,41,33,25,17,9,1,59,51,43,35,27,19,11,3,61,53,45,37,29,21,13,5,63,55,47,39,31,23,15,7,56,48,40,32,24,16,8,0,58,50,42,34,26,18,10,2,60,52,44,36,28,20,12,4,62,54,46,38,30,22,14,6];
  const ARRAYP = [15,6,19,20,28,11,27,16,0,14,22,25,4,17,30,9,1,7,23,13,31,26,2,8,18,12,29,5,21,10,3,24];
  const ARRAYPC1 = [56,48,40,32,24,16,8,0,57,49,41,33,25,17,9,1,58,50,42,34,26,18,10,2,59,51,43,35,62,54,46,38,30,22,14,6,61,53,45,37,29,21,13,5,60,52,44,36,28,20,12,4,27,19,11,3];
  const ARRAYPC2 = [13,16,10,23,0,4,-1,-1,2,27,14,5,20,9,-1,-1,22,18,11,3,25,7,-1,-1,15,6,26,19,12,1,-1,-1,40,51,30,36,46,54,-1,-1,29,39,50,44,32,47,-1,-1,43,48,38,55,33,52,-1,-1,45,41,49,35,28,31,-1,-1];
  const MATRIXNSBOX = [
    [14,4,3,15,2,13,5,3,13,14,6,9,11,2,0,5,4,1,10,12,15,6,9,10,1,8,12,7,8,11,7,0,0,15,10,5,14,4,9,10,7,8,12,3,13,1,3,6,15,12,6,11,2,9,5,0,4,2,11,14,1,7,8,13],
    [15,0,9,5,6,10,12,9,8,7,2,12,3,13,5,2,1,14,7,8,11,4,0,3,14,11,13,6,4,1,10,15,3,13,12,11,15,3,6,0,4,10,1,7,8,4,11,14,13,8,0,6,2,15,9,5,7,1,10,12,14,2,5,9],
    [10,13,1,11,6,8,11,5,9,4,12,2,15,3,2,14,0,6,13,1,3,15,4,10,14,9,7,12,5,0,8,7,13,1,2,4,3,6,12,11,0,13,5,14,6,8,15,2,7,10,8,15,4,9,11,5,9,0,14,3,10,7,1,12],
    [7,10,1,15,0,12,11,5,14,9,8,3,9,7,4,8,13,6,2,1,6,11,12,2,3,0,5,14,10,13,15,4,13,3,4,9,6,10,1,12,11,0,2,5,0,13,14,2,8,15,7,4,15,1,10,7,5,6,12,11,3,8,9,14],
    [2,4,8,15,7,10,13,6,4,1,3,12,11,7,14,0,12,2,5,9,10,13,0,3,1,11,15,5,6,8,9,14,14,11,5,6,4,1,3,10,2,12,15,0,13,2,8,5,11,8,0,15,7,14,9,4,12,7,10,9,1,13,6,3],
    [12,9,0,7,9,2,14,1,10,15,3,4,6,12,5,11,1,14,13,0,2,8,7,13,15,5,4,10,8,3,11,6,10,4,6,11,7,9,0,6,4,2,13,1,9,15,3,8,15,3,1,14,12,5,11,0,2,12,14,7,5,10,8,13],
    [4,1,3,10,15,12,5,0,2,11,9,6,8,7,6,9,11,4,12,15,0,3,10,5,14,13,7,8,13,14,1,2,13,6,14,9,4,1,2,14,11,13,5,0,1,10,8,3,0,11,3,5,9,4,15,2,7,8,12,15,10,7,6,12],
    [13,7,10,0,6,9,5,15,8,4,3,10,11,14,12,5,2,11,9,6,15,12,0,3,4,1,14,13,1,2,7,8,1,2,12,15,10,4,0,3,13,14,6,9,7,8,9,6,15,1,5,12,3,10,14,5,8,7,11,0,4,13,2,11],
  ];
  const ARRAYMASK = Array.from({ length: 64 }, (_, n) => (1n << BigInt(n)));

  function bitTransform(arr, n, l) {
    let out = 0n;
    for (let i = 0; i < n; i++) {
      const idx = arr[i];
      if (idx >= 0 && (l & ARRAYMASK[idx]) !== 0n) out |= ARRAYMASK[i];
    }
    return out & MASK64;
  }
  function kuwoSubkeys(l) {
    let cur = bitTransform(ARRAYPC1, 56, l);
    const keys = [];
    for (let i = 0; i < 16; i++) {
      const r = ARRAYLS[i], mask = ARRAYLSMASK[r];
      cur = ((((cur & mask) << BigInt(28 - r)) & MASK64) | ((cur & ((~mask) & MASK64)) >> BigInt(r))) & MASK64;
      keys.push(bitTransform(ARRAYPC2, 64, cur));
    }
    return keys;
  }
  function kuwoDes64(keys, l) {
    const init = bitTransform(ARRAYIP2, 64, l);
    let p0 = init & MASK32, p1 = (init >> 32n) & MASK32;
    for (let i = 0; i < 16; i++) {
      const R = (bitTransform(ARRAYE, 64, p1) ^ keys[i]) & MASK64;
      let sOut = 0n;
      for (let sbi = 7; sbi >= 0; sbi--) {
        const b = Number((R >> BigInt(sbi * 8)) & 0xFFn);
        sOut = (sOut << 4n) | BigInt(MATRIXNSBOX[sbi][b] & 0xF);
      }
      const nextP1 = (p0 ^ bitTransform(ARRAYP, 32, sOut)) & MASK32;
      p0 = p1; p1 = nextP1;
    }
    return bitTransform(ARRAYIP1, 64, ((p0 << 32n) & 0xFFFFFFFF00000000n) | (p1 & MASK32));
  }
  function kuwoEncryptQuery(query) {
    const enc = new TextEncoder(), msg = enc.encode(query), key = enc.encode('ylzsxkwm');
    let kl = 0n;
    for (let i = 0; i < 8; i++) kl |= BigInt(key[i]) << BigInt(i * 8);
    const keys = kuwoSubkeys(kl & MASK64);
    const blocks = Math.floor(msg.length / 8), outLongs = [];
    for (let m = 0; m < blocks; m++) {
      let blk = 0n;
      for (let n = 0; n < 8; n++) blk |= BigInt(msg[m * 8 + n]) << BigInt(n * 8);
      outLongs.push(kuwoDes64(keys, blk & MASK64));
    }
    let rem = 0n;
    for (let n = 0; n < msg.length % 8; n++) rem |= BigInt(msg[blocks * 8 + n]) << BigInt(n * 8);
    outLongs.push(kuwoDes64(keys, rem & MASK64));
    const outBytes = new Uint8Array(outLongs.length * 8);
    for (let idx = 0; idx < outLongs.length; idx++) {
      const v = outLongs[idx];
      for (let b = 0; b < 8; b++) outBytes[idx * 8 + b] = Number((v >> BigInt(b * 8)) & 0xFFn);
    }
    let bin = '';
    for (let i = 0; i < outBytes.length; i++) bin += String.fromCharCode(outBytes[i]);
    return btoa(bin);
  }

  // ---------------- Shared metadata helpers & Light Trad->Simp Dedup ----------------
  const T2S_PAIRS = [
    '愛爱','音樂音乐','樂乐','聽听','歌单歌单','單单','夢梦','風风','雲云','雪雪','戀恋','傷伤',
    '無无','與与','為为','這这','說说','時时','間间','開开','關关','門门','問问','話话','請请',
    '誰谁','讓让','變变','點点','藍蓝','紅红','綠绿','黃黄','長长','飛飞','遠远','還还','過过',
    '發发','髮发','倫伦','傑杰','陳陈','鄧邓','張张','劉刘','許许','楊杨','趙赵','鄭郑','孫孙',
    '華华','語语','粵粤','國国','專专','輯辑','純纯','節节','奏奏','聲声','響响','會会','對对',
    '錯错','離离','別别','歸归','來来','見见','記记','憶忆','忘忘','難难','過过','歡欢','顏颜',
  ];
  const T2S_MAP = {};
  for (const p of T2S_PAIRS) { if (p.length === 2) T2S_MAP[p[0]] = p[1]; }
  function foldTrad(s) {
    return String(s || '').replace(/[\u4e00-\u9fff]/g, ch => T2S_MAP[ch] || ch);
  }

  function cleanHtml(s) {
    return String(s || '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  }
  function cleanAlbum(raw) {
    const s = cleanHtml(raw);
    if (!s || ['null', 'none', 'nil', 'n/a', 'undefined', '-', '—', '未知专辑'].includes(s.toLowerCase())) return '单曲';
    return s;
  }
  function fmtSec(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '—';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  function normKey(title, artist) {
    const n = (x) => foldTrad(String(x || '').toLowerCase())
      .replace(/[\(\[（【].*?[\)\]）】]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '');
    return `${n(title)}::${n(String(artist || '').split(/[\/,&、，]/)[0])}`;
  }

  // ---------------- Studio-Original-First Ranking (5 Mainstream Platforms Dominate!) ----------------
  const LIVE_RE = /(live|现场|演唱会|音乐节|声生不息|天赐的声音|我是歌手|歌手20|跨年|晚会|综艺|合唱版|unplugged|巡回|巡演)/i;
  const ALT_VER_RE = /(dj|remix|串烧|加速|降调|0\.8x|1\.2x|0\.9x|1\.1x|慢摇|弹唱|吉他版|钢琴版|纯音乐|伴奏|消音|翻唱|cover|原唱|致敬|模仿|试听|改编|饭制|铃声|彩铃|片段|高潮版|电音|舞曲|女声版|男声版|烟嗓|童声|八音盒|唢呐|古筝|二胡)/i;
  const PLAT_WEIGHT = { qq: 32, netease_direct: 30, netease_chart: 30, kugou: 25, kuwo: 23, soda_import: 20, migu: 2 };

  const ARTIST_ALIAS_GROUPS = [
    ['周杰伦', 'jaychou', 'jay'], ['林俊杰', 'jjlin', 'jj'], ['陈奕迅', 'easonchan', 'eason'],
    ['陶喆', 'davidtao'], ['王力宏', 'leehomwang', 'leehom'], ['邓紫棋', 'gem', 'gem邓紫棋', '邓紫棋gem'],
    ['张学友', 'jackycheung'], ['刘德华', 'andylau'], ['王菲', 'fayewong'],
    ['张国荣', 'lesliecheung'], ['梅艳芳', 'anitamui'], ['孙燕姿', 'stefaniesun'],
    ['蔡依林', 'jolintsai', 'jolin'], ['五月天', 'mayday'], ['苏打绿', 'sodagreen', '鱼丁糸'],
    ['张惠妹', 'amei', '阿密特'], ['梁静茹', 'fishleong'], ['莫文蔚', 'karenmok'],
    ['李荣浩', 'ronghaoli'], ['薛之谦', 'jokerxue'], ['周深', 'charliezhou'],
    ['毛不易', 'maobuyi'], ['张杰', 'jasonzhang'], ['华晨宇', 'huachenyu'],
    ['单依纯', 'shanyichun'], ['方大同', 'khalilfong'], ['蔡健雅', 'tanyachua'],
    ['林宥嘉', 'yogalin'], ['田馥甄', 'hebe', 'hebetien'], ['伍佰', 'wubai', '伍佰chinablue'],
    ['beyond', '黄家驹'],
  ];
  const _ALIAS_LOOKUP = new Map();
  ARTIST_ALIAS_GROUPS.forEach((grp, idx) => {
    grp.forEach(a => _ALIAS_LOOKUP.set(foldTrad(a.toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, ''), idx));
  });

  function normClean(x) {
    return foldTrad(String(x || '').toLowerCase())
      .replace(/[\(\[（【][^)\]）】]*[\)\]）】]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '');
  }

  function artistsCompatible(candArtist, targetArtist) {
    const tParts = String(targetArtist || '').split(/[\/,&、，;；]|feat\.?|ft\.?/i).map(normClean).filter(Boolean);
    const cParts = String(candArtist || '').split(/[\/,&、，;；]|feat\.?|ft\.?/i).map(normClean).filter(Boolean);
    if (!tParts.length || tParts[0] === '未知艺人') return true;
    if (!cParts.length || cParts[0] === '未知艺人') return false;
    const cFull = normClean(candArtist);
    for (const tp of tParts) {
      if (cFull.includes(tp)) return true;
      const g = _ALIAS_LOOKUP.get(tp);
      for (const cp of cParts) {
        if (cp === tp || cp.includes(tp) || tp.includes(cp)) return true;
        if (g !== undefined && _ALIAS_LOOKUP.get(cp) === g) return true;
      }
    }
    return false;
  }

  function studioVersionScore(cand, targetTitle = '', targetArtist = '', targetDur = 0) {
    const rawCt = String(cand.song_name || '');
    const rawCa = String(cand.singers || '');
    const rawAlb = String(cand.album || '');
    const nt = normClean(targetTitle || rawCt);
    const ct = normClean(rawCt);
    const hasTargetArtist = Boolean(targetArtist && normClean(targetArtist) && normClean(targetArtist) !== '未知艺人');
    let sc = 0;
    if (nt && ct) {
      if (ct === nt) sc += 82;
      else if (ct.startsWith(nt) || nt.startsWith(ct) || (nt.length >= 2 && ct.includes(nt))) sc += 32;
      else sc -= 220;
    }
    if (hasTargetArtist) {
      if (artistsCompatible(rawCa, targetArtist)) {
        sc += 74;
      } else {
        sc -= 240;
        const primaryTa = normClean(String(targetArtist).split(/[\/,&、，]/)[0]);
        if (primaryTa && normClean(foldTrad(rawCt.toLowerCase())).includes(primaryTa)) sc -= 80;
      }
    }
    if (/原唱/i.test(rawCt) && !/原唱/i.test(targetTitle || '')) sc -= 240;
    const wantLive = LIVE_RE.test(targetTitle || '');
    const wantAlt = ALT_VER_RE.test(targetTitle || '');
    const isAlt = ALT_VER_RE.test(rawCt) || ALT_VER_RE.test(rawAlb);
    const isLive = LIVE_RE.test(rawCt) || LIVE_RE.test(rawAlb);
    if (isAlt && !wantAlt) sc -= 130;
    else if (isLive && !wantLive) sc -= 62;
    else {
      sc += 24;
      if (rawAlb && rawAlb !== '单曲') sc += 4;
    }
    const cdur = Number(cand.duration_sec) || 0;
    const tdur = Number(targetDur) || 0;
    if (cdur > 0 && cdur < 48 && (tdur === 0 || tdur >= 60)) sc -= 110;
    else if (tdur > 30 && cdur > 30) {
      const diff = Math.abs(cdur - tdur);
      if (diff <= 5) sc += 26;
      else if (diff <= 14) sc += 10;
      else if (diff > 32) sc -= 45;
    }
    sc += (PLAT_WEIGHT[cand.source] ?? 6);
    return sc;
  }

  function versionTagOf(cand, targetTitle = '') {
    const raw = `${cand.song_name || ''} ${cand.album || ''}`;
    if (ALT_VER_RE.test(raw) && !ALT_VER_RE.test(targetTitle || '')) return '改编/DJ';
    if (LIVE_RE.test(raw) && !LIVE_RE.test(targetTitle || '')) return 'Live';
    return '正式原版';
  }

  // ---------------- Source 0 (PRIMARY #1): QQ Music Parallel Search + Exact-MID 4-Tier Stream ----------------
  async function searchQQDirect(keyword, limit = 16) {
    const cTask = httpJson(
      `https://c.y.qq.com/soso/fcgi-bin/client_search_cp?w=${encodeURIComponent(keyword)}&p=1&n=${limit}&format=json`,
      { headers: { Referer: 'https://y.qq.com/' }, ua: UA_DESKTOP, timeout: 3400 }
    ).then(d => (d && d.data && d.data.song && d.data.song.list) || []).catch(() => []);
    const vTask = httpJson(
      `https://api.vkeys.cn/v2/music/tencent?word=${encodeURIComponent(keyword)}&page=1&num=${limit}`,
      { ua: UA_DESKTOP, timeout: 3800 }
    ).then(d2 => ((d2 && d2.data) || []).map(v => ({
      songmid: v.mid,
      songid: v.id,
      songname: v.song || '',
      singer: String(v.singer || '').split(/[\/、,]/).filter(Boolean).map(name => ({ name: name.trim() })),
      albumname: v.album || '',
      albummid: '',
      cover: v.cover || '',
      interval: 0,
    }))).catch(() => []);
    const [cList, vList] = await Promise.all([cTask, vTask]);
    const list = cList.length ? cList : vList;
    return list.map(s => {
      const mid = String(s.songmid || s.mid || '').trim();
      const song = cleanHtml(s.songname || s.name || s.title);
      if (!mid || !song) return null;
      const singers = (s.singer || []).map(a => a && a.name).filter(Boolean).join(' / ') || '未知艺人';
      const dur = Number(s.interval) || 0;
      const albMid = s.albummid || (s.album && s.album.mid) || '';
      const cover = s.cover || (albMid ? `https://y.qq.com/music/photo_new/T002R500x500M000${albMid}.jpg` : '');
      return {
        id: `qq:${mid}`,
        source: 'qq',
        sourceLabel: 'QQ音乐',
        qqMid: mid,
        qqSongId: String(s.songid || s.id || ''),
        song_name: song,
        singers: cleanHtml(singers),
        album: cleanAlbum(s.albumname || (s.album && s.album.name)),
        duration_sec: dur,
        duration: fmtSec(dur),
        cover_url: cover,
        lossless: true,
        is_preview: (dur > 0 && dur < 50) || /(彩铃|铃声|片段|高潮版)/.test(song),
      };
    }).filter(Boolean);
  }

  async function resolveQQStream(mid, quality = 'high') {
    if (!mid) return null;
    const qOrder = quality === 'hires'
      ? [14, 11, 10, 8]
      : (quality === 'lossless' ? [10, 11, 8, 4] : (quality === 'standard' ? [4, 8] : [8, 9, 4, 10]));
    for (const q of qOrder) {
      try {
        const d = await httpJson(
          `https://api.vkeys.cn/music/tencent/song/link?mid=${encodeURIComponent(mid)}&quality=${q}`,
          { ua: UA_DESKTOP, timeout: 5500 }
        );
        const playUrl = d && d.data && d.data.url;
        if (playUrl && String(playUrl).startsWith('http')) {
          const valid = await probeRealAudio(playUrl);
          if (!valid) continue;
          const low = String(playUrl).toLowerCase();
          const ext = low.includes('.flac') ? 'flac' : (low.includes('.m4a') ? 'm4a' : 'mp3');
          const isFlac = ext === 'flac';
          const actual = (q === 14 || q === 11) ? 'hires' : (isFlac ? 'lossless' : ((q === 8 || q === 9) ? 'high' : 'standard'));
          return {
            url: String(playUrl),
            ext,
            lossless: isFlac,
            source: 'qq',
            sourceLabel: 'QQ音乐',
            quality: actual,
            fileSize: (d && d.data && d.data.size) || '',
          };
        }
      } catch {}
    }
    return null;
  }

  async function resolveNetEaseStream(nid, quality = 'high') {
    if (!nid) return null;
    // Fast direct NetEase outer URL for standard/high MP3 (~0.25s, immune to gdstudio rate-limits)
    const tryOuter = async () => {
      try {
        const outer = `https://music.163.com/song/media/outer/url?id=${encodeURIComponent(nid)}.mp3`;
        const res = await httpRequest(outer, {
          method: 'HEAD',
          headers: { Referer: 'https://music.163.com/' },
          ua: UA_DESKTOP,
          timeout: 3800,
        }).catch(() => null);
        const finalU = (res && res.url) ? String(res.url) : outer;
        if (finalU.includes('/404')) return null;
        const valid = await probeRealAudio(finalU);
        if (!valid) return null;
        return {
          url: finalU.replace(/^http:\/\/music\.163\.com/, 'https://music.163.com'),
          ext: 'mp3',
          lossless: false,
          source: 'netease',
          sourceLabel: '网易云',
          quality: quality === 'standard' ? 'standard' : 'high',
        };
      } catch { return null; }
    };
    if (quality === 'high' || quality === 'standard') {
      const fast = await tryOuter();
      if (fast) return fast;
    }
    const brOrder = (quality === 'lossless' || quality === 'hires')
      ? [999, 740, 320]
      : (quality === 'standard' ? [128, 320] : [320, 740, 128]);
    for (const br of brOrder) {
      try {
        const d = await httpJson(
          `https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=${encodeURIComponent(nid)}&br=${br}`,
          { ua: UA_DESKTOP, timeout: 5200 }
        );
        const u = d && d.url;
        if (u && String(u).startsWith('http')) {
          const valid = await probeRealAudio(u);
          if (!valid) continue;
          const actBr = Number(d.br) || br;
          const isFlac = actBr >= 700 || String(u).toLowerCase().includes('.flac');
          return {
            url: String(u),
            ext: isFlac ? 'flac' : 'mp3',
            lossless: isFlac,
            source: 'netease',
            sourceLabel: '网易云',
            quality: isFlac ? (quality === 'hires' ? 'hires' : 'lossless') : (actBr >= 256 ? 'high' : 'standard'),
          };
        }
      } catch {}
    }
    return tryOuter();
  }

  // ---------------- Source 0: Migu Direct (Full-Length Studio Audio, China CDN!) ----------------
  const MIGU_KEY_STR = 'Jk8qzuePiJ1qE3mDYhLQ3T73DtDoAhLP';
  async function miguFetchJson(url, isListen = false) {
    const native = global.Capacitor && global.Capacitor.Plugins && (global.Capacitor.Plugins.AttuneNative || global.Capacitor.Plugins.LyraNative);
    if (native && typeof native.fetchMiguJson === 'function') {
      const res = await native.fetchMiguJson({ url, isListen });
      if (res && res.ok && res.text) return JSON.parse(res.text);
      return null;
    }
    // Browser / PWA fallback
    try {
      const r = await fetch(url, {
        headers: {
          ua: 'Android_migu', version: '6.8.8', channel: '014021I', subchannel: '014021I',
          ...(isListen ? { birth: 'h5page' } : {}),
        },
      });
      if (!r.ok) return null;
      const buf = new Uint8Array(await r.arrayBuffer());
      let txt = '';
      if (buf.length > 4 && buf[0] === 0xAB && buf[1] === 0xCD && buf[2] === 0x01) {
        const seed = buf[3];
        const plain = new Uint8Array(buf.length - 4);
        for (let i = 0; i < plain.length; i++) {
          plain[i] = (buf[4 + i] + seed - MIGU_KEY_STR.charCodeAt(i % 32)) & 0xFF;
        }
        txt = new TextDecoder('utf-8').decode(plain);
      } else {
        txt = new TextDecoder('utf-8').decode(buf);
      }
      return JSON.parse(txt);
    } catch { return null; }
  }

  async function searchMiguDirect(keyword, limit = 16) {
    const sw = encodeURIComponent(JSON.stringify({ song: 1 }));
    const url = `https://c.musicapp.migu.cn/v1.0/content/search_all.do?text=${encodeURIComponent(keyword)}&pageNo=1&pageSize=${limit}&isCopyright=1&sort=1&searchSwitch=${sw}`;
    const data = await miguFetchJson(url, false).catch(() => null);
    const items = (data && data.songResultData && data.songResultData.result) || [];
    return items.map(it => {
      const cid = String(it.contentId || '').trim();
      const copyId = String(it.copyrightId || '').trim();
      if (!cid || !copyId) return null;
      const singers = (it.singers || []).map(s => s && s.name).filter(Boolean).join(' / ') || '未知艺人';
      const album = (it.albums && it.albums[0] && it.albums[0].name) || '单曲';
      const imgs = it.imgItems || [];
      let cover = '';
      for (let i = imgs.length - 1; i >= 0; i--) {
        if (imgs[i] && imgs[i].img) { cover = String(imgs[i].img).replace(/^http:/, 'https:'); break; }
      }
      const song = cleanHtml(it.name);
      const fmts = (it.newRateFormats || []).map(f => String(f && f.formatType || '').toUpperCase());
      const hasFlac = fmts.includes('SQ') || fmts.includes('ZQ');
      return {
        id: `migu:${cid}`,
        source: 'migu',
        sourceLabel: '咪咕',
        miguContentId: cid,
        miguCopyrightId: copyId,
        miguFormats: fmts,
        song_name: song,
        singers: cleanHtml(singers),
        album: cleanAlbum(album),
        duration_sec: 0,
        duration: '—',
        cover_url: cover,
        lossless: hasFlac,
        is_preview: /(彩铃|铃声|片段|高潮版)/.test(song),
      };
    }).filter(Boolean);
  }

  async function resolveMiguStream(track, quality = 'high') {
    if (!track || !track.miguContentId || !track.miguCopyrightId) return null;
    const toneOrder = quality === 'hires'
      ? ['ZQ', 'SQ', 'HQ', 'PQ']
      : (quality === 'lossless' ? ['SQ', 'HQ', 'PQ'] : (quality === 'standard' ? ['PQ', 'HQ'] : ['HQ', 'PQ', 'SQ']));
    for (const tone of toneOrder) {
      try {
        const resType = (tone === 'SQ' || tone === 'ZQ') ? 'E' : '2';
        const url = `https://c.musicapp.migu.cn/strategy/listen-url/h5/v2.4?contentId=${encodeURIComponent(track.miguContentId)}&copyrightId=${encodeURIComponent(track.miguCopyrightId)}&resourceType=${resType}&netType=01&toneFlag=${tone}&scene=`;
        const data = await miguFetchJson(url, true);
        const playUrl = data && data.data && data.data.url;
        if (playUrl && String(playUrl).startsWith('http')) {
          const cleanUrl = String(playUrl).replace(/^http:/, 'https:');
          const isFlac = tone === 'SQ' || tone === 'ZQ' || cleanUrl.toLowerCase().includes('.flac');
          const actual = tone === 'ZQ' ? 'hires' : (tone === 'SQ' ? 'lossless' : (tone === 'HQ' ? 'high' : 'standard'));
          return { url: cleanUrl, ext: isFlac ? 'flac' : 'mp3', lossless: isFlac, source: 'migu', sourceLabel: '咪咕', quality: actual };
        }
      } catch {}
    }
    return null;
  }

  async function probeRealAudio(url) {
    const native = global.Capacitor && global.Capacitor.Plugins && (global.Capacitor.Plugins.AttuneNative || global.Capacitor.Plugins.LyraNative);
    if (native && typeof native.probeAudioUrl === 'function') {
      try {
        const r = await native.probeAudioUrl({ url });
        if (!r || !r.ok) return false;
        // Hard-reject Kuwo's ~98KB spoken "账号登录已过期" error audio!
        if (r.totalBytes > 0 && r.totalBytes < 380000) return false;
        return true;
      } catch { return true; }
    }
    return true;
  }

  // ---------------- Source 1: Kuwo Direct Search (Simplified Chinese) & Voice-Trap-Protected FLAC ----------------
  async function searchKuwo(keyword, limit = 20) {
    const url = `http://www.kuwo.cn/search/searchMusicBykeyWord?vipver=1&client=kt&ft=music&cluster=0&strategy=2012&encoding=utf8&rformat=json&mobi=1&issubtitle=1&show_copyright_off=1&pn=0&rn=${limit}&all=${encodeURIComponent(keyword)}`;
    const res = await httpRequest(url, { ua: UA_DESKTOP });
    if (!res.ok) return [];
    let data;
    try { data = JSON.parse(res.text); }
    catch { try { data = JSON.parse(res.text.replace(/'/g, '"')); } catch { return []; } }
    const list = data.abslist || [];
    return list.map(it => {
      const rid = String(it.MUSICRID || it.DC_TARGETID || '').replace(/^MUSIC_/, '');
      if (!rid) return null;
      const picPath = it.web_albumpic_short || it.hts_MVPIC || '';
      const cover = picPath.startsWith('http')
        ? picPath
        : (picPath ? `https://img4.kuwo.cn/star/albumcover/${picPath.replace(/^120\//, '500/')}` : '');
      const dur = Number(it.DURATION) || 0;
      const song = cleanHtml(it.SONGNAME || it.NAME);
      const artist = cleanHtml((it.ARTIST || '未知艺人').replace(/&/g, ' / '));
      return {
        id: `kuwo:${rid}`,
        source: 'kuwo',
        sourceLabel: '酷我',
        rid,
        song_name: song,
        singers: artist,
        album: cleanAlbum(it.ALBUM),
        duration_sec: dur,
        duration: fmtSec(dur),
        cover_url: cover,
        lossless: String(it.MINFO || '').toLowerCase().includes('flac') || Number(it.HASKG) === 1,
        is_preview: (dur > 0 && dur < 62) || /(彩铃|铃声|片段|高潮版)/.test(song),
      };
    }).filter(Boolean);
  }

  async function resolveKuwoStream(rid, preferMp3 = false, quality = 'high') {
    if (!rid) return null;
    // 1. Ultra-fast Car-HiFi 4-Tier Unencrypted Endpoint (~0.23s FLAC / 320k / 128k!)
    const carBrs = (quality === 'lossless' || quality === 'hires')
      ? ['2000kflac', '320kmp3', '128kmp3']
      : (quality === 'standard' ? ['128kmp3', '320kmp3'] : (preferMp3 ? ['320kmp3', '128kmp3'] : ['320kmp3', '128kmp3', '2000kflac']));
    for (const br of carBrs) {
      try {
        const uid = String(100000000 + Math.floor(Math.random() * 800000000));
        const d = await httpJson(
          `https://nmobi.kuwo.cn/mobi.s?f=web&source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk&type=convert_url_with_sign&rid=${encodeURIComponent(rid)}&br=${br}&user=${uid}&loginUid=${uid}`,
          { ua: 'okhttp/3.10.0', timeout: 4500 }
        );
        const info = d && d.data;
        const u = info && info.url;
        const actBr = Number(info && info.bitrate) || 0;
        const fmt = String((info && info.format) || '').toLowerCase();
        if (!u || !String(u).startsWith('http') || actBr <= 64 || fmt === 'aac' || String(u).includes('923755598')) continue;
        const valid = await probeRealAudio(u);
        if (!valid) continue;
        const isFlac = fmt === 'flac' || String(u).toLowerCase().includes('.flac');
        const actual = isFlac ? (actBr > 2200 ? 'hires' : 'lossless') : (actBr >= 250 ? 'high' : 'standard');
        return { url: String(u), ext: isFlac ? 'flac' : 'mp3', lossless: isFlac, source: 'kuwo', sourceLabel: '酷我', quality: actual };
      } catch {}
    }

    // 2. Legacy DES64 fallback
    const fmts = (quality === 'lossless' || quality === 'hires')
      ? ['flac', '320kmp3', 'mp3']
      : (quality === 'standard' ? ['128kmp3', 'mp3'] : (preferMp3 ? ['320kmp3', 'mp3'] : ['320kmp3', 'mp3', 'flac']));
    for (const fmt of fmts) {
      try {
        const q = `user=0&corp=kuwo&source=kwplayer_ar_5.1.0.0_B_jiakong_vh.apk&p2p=1&type=convert_url2&sig=0&format=${fmt}&rid=${rid}`;
        const enc = encodeURIComponent(kuwoEncryptQuery(q));
        const res = await httpRequest(`http://mobi.kuwo.cn/mobi.s?f=kuwo&q=${enc}`, {
          headers: { 'User-Agent': 'okhttp/3.10.0' },
          timeout: 6500,
        });
        if (!res.ok) continue;
        const kv = {};
        for (const ln of String(res.text || '').split(/\r?\n/)) {
          const i = ln.indexOf('=');
          if (i > 0) kv[ln.slice(0, i).trim().toLowerCase()] = ln.slice(i + 1).trim();
        }
        const url = kv.url || '';
        if (!url || !url.startsWith('http')) continue;
        const retRid = String(kv.rid || '');
        const bitrate = Number(kv.bitrate || 0);
        if (retRid === '399760698' || (retRid && retRid !== String(rid)) || (bitrate > 0 && bitrate <= 64) || url.includes('923755598.mp3')) {
          continue;
        }
        const valid = await probeRealAudio(url);
        if (!valid) continue;
        const isFlac = (kv.format || fmt) === 'flac';
        return {
          url,
          ext: kv.format || fmt,
          lossless: isFlac,
          source: 'kuwo',
          sourceLabel: '酷我',
          quality: isFlac ? 'lossless' : (bitrate >= 250 ? 'high' : 'standard'),
        };
      } catch {}
    }
    return null;
  }

  // ---------------- Source 1B: Kugou Direct Search & Mobile Hi-Fi Stream ----------------
  async function searchKugouDirect(keyword, limit = 14) {
    try {
      const d = await httpJson(
        `http://mobilecdn.kugou.com/api/v3/search/song?format=json&keyword=${encodeURIComponent(keyword)}&page=1&pagesize=${limit}&showtype=1`,
        { ua: UA_MOBILE, timeout: 5500 }
      );
      const list = (d && d.data && d.data.info) || [];
      return list.map(it => {
        const hash = String(it.hash || '').trim();
        const song = cleanHtml(it.songname || it.songname_original);
        if (!hash || !song) return null;
        const sqHash = String(it.sqhash || '').trim();
        const hqHash = String(it['320hash'] || '').trim();
        const dur = Number(it.duration) || 0;
        const singers = cleanHtml(String(it.singername || '未知艺人').replace(/、/g, ' / '));
        return {
          id: `kugou:${hash}`,
          source: 'kugou',
          sourceLabel: '酷狗',
          kugouHash: hash,
          kugou320Hash: hqHash,
          kugouSqHash: sqHash,
          song_name: song,
          singers,
          album: cleanAlbum(it.album_name),
          duration_sec: dur,
          duration: fmtSec(dur),
          cover_url: '',
          lossless: Boolean(sqHash),
          is_preview: (dur > 0 && dur < 52) || /(彩铃|铃声|片段|高潮版)/.test(song),
        };
      }).filter(Boolean);
    } catch { return []; }
  }

  async function resolveKugouStream(trackOrHash, quality = 'high') {
    const obj = (trackOrHash && typeof trackOrHash === 'object') ? trackOrHash : { kugouHash: String(trackOrHash || '') };
    const sq = obj.kugouSqHash || '';
    const hq = obj.kugou320Hash || '';
    const base = obj.kugouHash || '';
    const rawOrder = (quality === 'lossless' || quality === 'hires')
      ? [sq, hq, base]
      : (quality === 'standard' ? [base, hq] : [hq, base, sq]);
    const hashes = [...new Set(rawOrder.filter(Boolean))];
    for (const h of hashes) {
      try {
        const d = await httpJson(
          `https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${encodeURIComponent(h)}`,
          { headers: { Referer: 'https://m.kugou.com/' }, ua: UA_MOBILE, timeout: 5200 }
        );
        const u = (d && d.url) || (d && Array.isArray(d.backup_url) && d.backup_url[0]) || '';
        if (!u || !String(u).startsWith('http')) continue;
        const tLen = Number(d.timeLength) || 0;
        if (tLen > 0 && tLen < 50 && (Number(obj.duration_sec) || 180) >= 80) continue;
        const valid = await probeRealAudio(u);
        if (!valid) continue;
        const ext = String(d.extName || (String(u).toLowerCase().includes('.flac') ? 'flac' : 'mp3')).toLowerCase();
        const isFlac = ext === 'flac';
        const br = Number(d.bitRate) || 0;
        const actual = isFlac ? 'lossless' : ((h === hq || br >= 256) ? 'high' : 'standard');
        const bytes = Number(d.fileSize) || 0;
        return {
          url: String(u).replace(/^http:\/\/sharefs\.kugou\.com/, 'https://sharefs.kugou.com'),
          ext,
          lossless: isFlac,
          source: 'kugou',
          sourceLabel: '酷狗',
          quality: actual,
          fileSize: bytes > 0 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : '',
        };
      } catch {}
    }
    return null;
  }

  // ---------------- Source 2: NetEase Official Search (100% Simplified Chinese!) ----------------
  async function searchNetEaseDirect(keyword, limit = 16) {
    const d = await httpJson(
      `https://music.163.com/api/search/get/web?s=${encodeURIComponent(keyword)}&type=1&limit=${limit}`,
      { headers: { Referer: 'https://music.163.com/' }, timeout: 8000 }
    ).catch(() => null);
    const songs = (d && d.result && d.result.songs) || [];
    return songs.map(s => {
      const nid = String(s.id || '');
      if (!nid) return null;
      const singers = (s.artists || []).map(a => a.name).filter(Boolean).join(' / ') || '未知艺人';
      const dur = Math.round((Number(s.duration) || 0) / 1000);
      const pic = String((s.album && s.album.picUrl) || '').replace(/^http:/, 'https:');
      const song = cleanHtml(s.name);
      return {
        id: `netease:${nid}`,
        source: 'netease_direct',
        sourceLabel: '网易云',
        neteaseId: nid,
        song_name: song,
        singers: cleanHtml(singers),
        album: cleanAlbum(s.album && s.album.name),
        duration_sec: dur,
        duration: fmtSec(dur),
        cover_url: pic ? `${pic}?param=300y300` : '',
        lossless: true,
        is_preview: (dur > 0 && dur < 62) || /(彩铃|铃声|片段)/.test(song),
      };
    }).filter(Boolean);
  }

  // ---------------- Source 3: GDStudio (Backup / Explicit JOOX / NetEase) ----------------
  async function searchGDStudio(keyword, source = 'netease', count = 12) {
    const url = `https://music-api.gdstudio.xyz/api.php?types=search&source=${encodeURIComponent(source)}&name=${encodeURIComponent(keyword)}&count=${count}&pages=1`;
    const arr = await httpJson(url, { timeout: 9000 }).catch(() => []);
    if (!Array.isArray(arr)) return [];
    const labelMap = { joox: 'JOOX', netease: '网易云', kuwo: '酷我' };
    return arr.map(it => {
      const uid = String(it.url_id || it.id || '');
      if (!uid) return null;
      const artist = Array.isArray(it.artist) ? it.artist.join(' / ') : String(it.artist || '未知艺人');
      return {
        id: `gd_${source}:${uid}`,
        source: `gd_${source}`,
        gdSource: source,
        sourceLabel: labelMap[source] || source,
        urlId: uid,
        picId: String(it.pic_id || ''),
        lyricId: String(it.lyric_id || uid),
        neteaseId: source === 'netease' ? uid : '',
        song_name: cleanHtml(it.name),
        singers: cleanHtml(artist),
        album: cleanAlbum(it.album),
        duration_sec: 0,
        duration: '—',
        cover_url: '',
        lossless: source === 'joox',
        is_preview: /(彩铃|铃声|片段|高潮版)/.test(String(it.name || '')),
      };
    }).filter(Boolean);
  }

  async function resolveGDStudioStream(gdSource, urlId, preferMp3 = false) {
    const brs = preferMp3 ? [320, 192, 999] : [999, 320, 192];
    for (const br of brs) {
      try {
        const d = await httpJson(`https://music-api.gdstudio.xyz/api.php?types=url&source=${encodeURIComponent(gdSource)}&id=${encodeURIComponent(urlId)}&br=${br}`, { timeout: 8000 });
        if (d && d.url && d.url.startsWith('http')) {
          return { url: d.url, ext: Number(d.br) >= 700 ? 'flac' : 'mp3', lossless: Number(d.br) >= 700 };
        }
      } catch {}
    }
    return null;
  }

  async function fetchGDStudioPic(gdSource, picId) {
    if (!picId) return '';
    try {
      const d = await httpJson(`https://music-api.gdstudio.xyz/api.php?types=pic&source=${encodeURIComponent(gdSource)}&id=${encodeURIComponent(picId)}&size=500`, { timeout: 6000 });
      return (d && d.url) ? d.url : '';
    } catch { return ''; }
  }

  // ---------------- Charts Top 100, Personalized, Scene Radios & Multi-Platform Plaza ----------------
  const NETEASE_CHARTS = {
    hot:       { id: '3778678',    name: '全网热歌 Top 100', desc: '全平台热歌、新歌与经典综合排名前 100 首' },
    taste:     { id: '3778678',    name: '猜你喜欢 Top 100', desc: '结合你日常播放与收藏偏好动态推荐新歌与经典老歌' },
    new:       { id: '3779629',    name: '华语新歌榜',       desc: '各大平台近期热度最高的最新发行单曲' },
    classic:   { id: '5059642708', name: '经典老歌榜',       desc: '百听不厌的华语黄金年代经典与怀旧金曲' },
    soar:      { id: '19723756',   name: '抖音 · 飙升榜',    desc: '今日热度飙升最快与短视频热门爆款' },
    cantonese: { id: '2809513713', name: '粤语 · 欧美热单',  desc: '港乐情怀与全球 Billboard 流行热单精选' },
  };

  async function buildPersonalizedTop100(favorites = [], history = []) {
    const [hotRes, oldRes] = await Promise.all([
      fetchNetEasePlaylist('3778678', 80).catch(() => ({ tracks: [] })),
      fetchNetEasePlaylist('5059642708', 40).catch(() => ({ tracks: [] })),
    ]);
    const artistWeight = {};
    const primaryOf = (s) => String(s || '').split(/[\/,&、，]/)[0].trim();
    for (const t of (favorites || [])) {
      const a = primaryOf(t.singers);
      if (a && a !== '未知艺人') artistWeight[a] = (artistWeight[a] || 0) + 4;
    }
    for (const t of (history || []).slice(0, 50)) {
      const a = primaryOf(t.singers);
      if (a && a !== '未知艺人') artistWeight[a] = (artistWeight[a] || 0) + 2;
    }
    const topArtists = Object.entries(artistWeight).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
    const extra = [];
    if (topArtists.length) {
      const batches = await Promise.all(topArtists.map(a => searchNetEaseDirect(a, 10).catch(() => [])));
      for (const b of batches) extra.push(...b);
    }
    const seen = new Set();
    const merged = [];
    for (const t of [...extra, ...(hotRes.tracks || []), ...(oldRes.tracks || [])]) {
      const k = `${t.song_name}::${primaryOf(t.singers)}`;
      if (!t.song_name || seen.has(k)) continue;
      seen.add(k);
      const a = primaryOf(t.singers);
      const w = artistWeight[a] || 0;
      merged.push({ ...t, _w: w + (merged.length < 30 ? 1.5 : 0) });
    }
    merged.sort((a, b) => (b._w || 0) - (a._w || 0));
    return merged.slice(0, 100).map((t, i) => ({ ...t, rank: i + 1, _w: undefined }));
  }

  async function browseMobilePlaza(platform = 'all', category = '全部精选', page = 1) {
    const qMap = {
      '全部精选': '华语精选', '华语': '华语流行', '经典老歌': '经典怀旧老歌', '抖音热歌': '抖音 汽水热歌',
      '粤语': '粤语经典金曲', '欧美': '欧美流行 Billboard', '日韩ACG': '日韩 ACG 动漫',
      '古风': '古风国潮', '说唱电音': '说唱 电音', '民谣摇滚': '民谣 独立乐队',
      '学习专注': '纯音乐 学习专注', '深夜治愈': '深夜治愈 轻柔', '运动驾车': '运动燃脂 车载',
    };
    const globalMap = {
      '全部精选': '', '华语': 'mandopop', '经典老歌': '90s classics', '抖音热歌': 'viral hits',
      '粤语': 'cantopop', '欧美': 'billboard pop', '日韩ACG': 'kpop anime',
      '古风': 'chinese instrumental', '说唱电音': 'hip hop edm', '民谣摇滚': 'indie rock folk',
      '学习专注': 'lofi study', '深夜治愈': 'chill sleep', '运动驾车': 'workout drive',
    };
    const neCatMap = {
      '全部精选': '全部', '华语': '华语', '经典老歌': '怀旧', '抖音热歌': '网络歌曲',
      '粤语': '粤语', '欧美': '欧美', '日韩ACG': 'ACG', '古风': '古风',
      '说唱电音': '说唱', '民谣摇滚': '民谣', '学习专注': '学习', '深夜治愈': '夜晚', '运动驾车': '运动',
    };
    const kw = qMap[category] || category || '华语精选';
    const pg = Math.max(1, Number(page) || 1);
    const offset = (pg - 1) * 18;

    const isKnownCat = Object.prototype.hasOwnProperty.call(neCatMap, category);
    const pullNetEaseHQ = async () => {
      if (!isKnownCat) return pullNetEaseSearch('', '网易歌单');
      try {
        const cat = neCatMap[category] || '全部';
        const url = pg === 1
          ? `https://music.163.com/api/playlist/highquality/list?cat=${encodeURIComponent(cat)}&limit=16`
          : `https://music.163.com/api/playlist/list?cat=${encodeURIComponent(cat)}&order=hot&limit=16&offset=${offset}`;
        const d = await httpJson(url, { headers: { Referer: 'https://music.163.com/' }, timeout: 7500 });
        return ((d && d.playlists) || []).filter(p => p && p.id).map(p => ({
          id: String(p.id), platform: 'netease',
          title: cleanHtml(p.name),
          sub: `${p.trackCount || 0}首 · ${cleanHtml((p.creator && p.creator.nickname) || '网易精品')}`,
          tag: '网易精品',
          cover: String(p.coverImgUrl || '').replace(/^http:/, 'https:'),
        }));
      } catch { return []; }
    };

    const pullNetEaseSearch = async (prefix, tagLabel) => {
      try {
        const d = await httpJson(
          `https://music.163.com/api/cloudsearch/pc?s=${encodeURIComponent(prefix + kw)}&type=1000&limit=16&offset=${offset}`,
          { headers: { Referer: 'https://music.163.com/' }, timeout: 7500 }
        );
        return (((d && d.result && d.result.playlists) || [])).filter(p => p && p.id).map(p => ({
          id: String(p.id), platform: 'netease',
          title: cleanHtml(p.name),
          sub: `${p.trackCount || 0}首 · ${cleanHtml((p.creator && p.creator.nickname) || tagLabel)}`,
          tag: tagLabel,
          cover: String(p.coverImgUrl || '').replace(/^http:/, 'https:'),
        }));
      } catch { return []; }
    };

    const pullMigu = async () => {
      try {
        const d = await httpJson(
          `https://pd.musicapp.migu.cn/MIGUM3.0/v1.0/content/search_all.do?text=${encodeURIComponent(kw)}&pageNo=${pg}&pageSize=14&searchSwitch=${encodeURIComponent('{"songlist":1}')}`,
          { timeout: 7500 }
        );
        return (((d && d.songListResultData && d.songListResultData.result) || [])).filter(p => p && p.id).map(p => ({
          id: `mg:${p.id}`, rawId: String(p.id), platform: 'migu',
          title: cleanHtml(p.name),
          sub: `${p.musicNum || 0}首 · 咪咕歌单`,
          tag: '咪咕精选',
          cover: String(p.musicListPicUrl || '').replace(/^http:/, 'https:'),
        }));
      } catch { return []; }
    };

    const pullDeezer = async () => {
      try {
        const gq = globalMap[category] || '';
        const url = gq
          ? `https://api.deezer.com/search/playlist?q=${encodeURIComponent(gq)}&limit=14&index=${(pg - 1) * 14}`
          : `https://api.deezer.com/chart/0/playlists?limit=14&index=${(pg - 1) * 14}`;
        const d = await httpJson(url, { timeout: 7500 });
        return ((d && d.data) || []).filter(p => p && p.id && Number(p.nb_tracks || 0) >= 5).map(p => ({
          id: `dz:${p.id}`, rawId: String(p.id), platform: 'deezer',
          title: cleanHtml(p.title),
          sub: `${p.nb_tracks || 0}首 · ${cleanHtml((p.user && p.user.name) || 'Deezer')}`,
          tag: '海外 · Deezer',
          cover: String(p.picture_medium || p.picture_big || '').replace(/^http:/, 'https:'),
        }));
      } catch { return []; }
    };

    if (platform === 'hq') {
      const [a, b] = await Promise.all([pullNetEaseHQ(), pullDeezer()]);
      return [...a.slice(0, 12), ...b.slice(0, 6)];
    }
    if (platform === 'netease') return pullNetEaseHQ();
    if (platform === 'migu') return pullMigu();
    if (platform === 'global') return pullDeezer();
    if (platform === 'qq') return pullNetEaseSearch('QQ音乐 ', 'QQ风向');
    if (platform === 'soda') return pullNetEaseSearch('汽水音乐 ', '汽水风向');
    if (platform === 'kugou') return pullNetEaseSearch('酷狗 ', '酷狗风向');
    if (platform === 'kuwo') return pullNetEaseSearch('酷我 ', '酷我风向');

    // 'all': Interleave NetEase HighQuality + Migu + Deezer Global + Qishui/Hot for maximum variety!
    const [hq, mg, dz, sd] = await Promise.all([
      pullNetEaseHQ(), pullMigu(), pullDeezer(), pullNetEaseSearch('', '全网热推'),
    ]);
    const out = [];
    const seen = new Set();
    const buckets = [hq, mg, sd, dz];
    for (let i = 0; i < 12 && out.length < 24; i++) {
      for (const b of buckets) {
        const it = b[i];
        if (!it || seen.has(it.title)) continue;
        seen.add(it.title);
        out.push(it);
        if (out.length >= 24) break;
      }
    }
    return out;
  }

  async function fetchMiguPlaylist(plId) {
    const d = await httpJson(
      `https://app.c.nf.migu.cn/MIGUM3.0/resource/playlist/song/v2.0?pageNo=1&pageSize=80&playlistId=${encodeURIComponent(plId)}`,
      { timeout: 10000 }
    );
    const sl = (d && d.data && d.data.songList) || [];
    const tracks = sl.map((t, idx) => {
      const name = cleanHtml(t.songName);
      if (!name) return null;
      const singers = cleanHtml(t.singer || ((t.singerList || []).map(x => x.name).filter(Boolean).join(' / ')) || '未知艺人');
      const imgs = t.albumImgs || [];
      const cover = (imgs[0] && imgs[0].img) ? String(imgs[0].img).replace(/^http:/, 'https:') : '';
      return {
        id: `migu:${t.copyrightId || t.songId || idx}`,
        source: 'migu_import', sourceLabel: '咪咕',
        miguContentId: String(t.contentId || ''),
        miguCopyrightId: String(t.copyrightId || ''),
        rank: idx + 1, song_name: name, singers,
        album: cleanAlbum(t.album), duration_sec: 0, duration: '—',
        cover_url: cover, lossless: true, is_preview: false,
      };
    }).filter(Boolean);
    return { name: `咪咕歌单 ${plId}`, cover: tracks[0] ? tracks[0].cover_url : '', tracks };
  }

  async function fetchDeezerPlaylist(plId) {
    const d = await httpJson(`https://api.deezer.com/playlist/${encodeURIComponent(plId)}/tracks?limit=80`, { timeout: 10000 });
    const list = (d && d.data) || [];
    const tracks = list.map((t, idx) => {
      const name = cleanHtml(t.title_short || t.title);
      if (!name) return null;
      const artist = cleanHtml((t.artist && t.artist.name) || 'Unknown Artist');
      const dur = Number(t.duration) || 0;
      const cover = String((t.album && (t.album.cover_medium || t.album.cover_big)) || '').replace(/^http:/, 'https:');
      return {
        id: `deezer:${t.id || idx}`,
        source: 'deezer_import', sourceLabel: '海外 · Deezer',
        rank: idx + 1, song_name: name, singers: artist,
        album: cleanAlbum(t.album && t.album.title), duration_sec: dur, duration: fmtSec(dur),
        cover_url: cover, lossless: true, is_preview: false,
      };
    }).filter(Boolean);
    return { name: `Deezer 歌单 ${plId}`, cover: tracks[0] ? tracks[0].cover_url : '', tracks };
  }

  const SCENE_RADIOS = [
    { id: 'chinese_classic', title: '华语经典', sub: '百听不厌的黄金金曲', cover: './radios/chinese_classic.jpg', neteaseId: '3778678', queries: ['晴天 周杰伦', '遇见 孙燕姿', '十年 陈奕迅', '江南 林俊杰', '青花瓷 周杰伦', '我怀念的 孙燕姿', '演员 薛之谦', '七里香 周杰伦'] },
    { id: 'focus_study',     title: '科研专注', sub: '纯净钢琴与写作心流', cover: './radios/focus_study.jpg',     neteaseId: '71385702', queries: ['River Flows in You Yiruma', 'Summer 久石让', 'Time Hans Zimmer', 'Kiss the Rain Yiruma', '千与千寻 久石让', 'Merry Christmas Mr Lawrence 坂本龙一'] },
    { id: 'night_chill',     title: '深夜治愈', sub: '温柔晚安伴眠旋律',   cover: './radios/night_chill.jpg',     neteaseId: '3136952023', queries: ['消愁 毛不易', '大鱼 周深', '克卜勒 孙燕姿', '小幸运 田馥甄', '起风了 买辣椒也用券', '匆匆那年 王菲'] },
    { id: 'cantonese',       title: '港乐黄金', sub: '维港晚风与粤语情怀', cover: './radios/cantonese.jpg',       neteaseId: '24381616', queries: ['海阔天空 Beyond', '浮夸 陈奕迅', '红日 李克勤', '千千阙歌 陈慧娴', '风继续吹 张国荣', '富士山下 陈奕迅'] },
    { id: 'workout',         title: '运动燃脂', sub: '140BPM 高能夜跑节拍', cover: './radios/workout.jpg',        neteaseId: '2809513713', queries: ['Believer Imagine Dragons', 'Faded Alan Walker', 'Shape of You Ed Sheeran', '孤勇者 陈奕迅', 'Uptown Funk Bruno Mars'] },
    { id: 'global_pop',      title: '欧美热单', sub: 'Billboard 流行精选',  cover: './radios/global_pop.jpg',      neteaseId: '60198',    queries: ['Blinding Lights The Weeknd', 'Levitating Dua Lipa', 'Starboy The Weeknd', 'Counting Stars OneRepublic', 'City of Stars'] },
  ];

  const POPULAR_PLAYLISTS = [
    { id: 'attune_research_focus', tag: '科研 / 专注', hours: [8,9,10,11,14,15,16,17], title: '深度科研 · 论文写作心流', sub: '古典钢琴与电影原声 · 每4小时轮换', cover: './radios/focus_study.jpg',
      queries: ['River Flows in You Yiruma', 'Time Hans Zimmer', 'Summer 久石让', 'Merry Christmas Mr Lawrence 坂本龙一', 'Kiss the Rain Yiruma', '千与千寻 久石让', 'Experience Ludovico Einaudi', '菊次郎的夏天 久石让', 'Cornfield Chase Hans Zimmer', '天空之城 久石让', 'Flower Dance DJ Okawari', 'Clair de Lune Debussy', '风居住的街道 矶村由纪子', 'Luv Letter DJ Okawari'] },
    { id: 'attune_golden_mandopop', tag: '华语 / 经典', hours: [10,11,12,13,19,20], title: '黄金华语 · 青春回忆殿堂', sub: '周杰伦、孙燕姿、陈奕迅 · 每4小时轮换', cover: './radios/chinese_classic.jpg',
      queries: ['晴天 周杰伦', '青花瓷 周杰伦', '遇见 孙燕姿', '十年 陈奕迅', '江南 林俊杰', '倔强 五月天', '演员 薛之谦', '我怀念的 孙燕姿', '夜曲 周杰伦', '稻香 周杰伦', '修炼爱情 林俊杰', '突然好想你 五月天', '天黑黑 孙燕姿', '淘汰 陈奕迅'] },
    { id: 'attune_commute_citypop', tag: '通勤 / 轻节奏', hours: [6,7,8,9,17,18,19], title: '早高峰通勤 · 城市漫游', sub: '清爽 R&B 与 City Pop · 每4小时轮换', cover: './radios/global_pop.jpg',
      queries: ['爱爱爱 方大同', '普通朋友 陶喆', '告五人 披星戴月的想你', 'Mojito 周杰伦', 'Plastic Love 竹内玛莉亚', 'Sunday Morning Maroon 5', 'Levitating Dua Lipa', '特别的人 方大同', '流沙 陶喆', '唯一 告五人', 'As It Was Harry Styles', '小镇姑娘 陶喆', '红豆 方大同', '夏天的风 温岚'] },
    { id: 'attune_midnight_heal', tag: '深夜 / 治愈', hours: [21,22,23,0,1,2,3,4], title: '深夜独处 · 温柔晚安曲', sub: '民谣与安静旋律 · 每4小时轮换', cover: './radios/night_chill.jpg',
      queries: ['消愁 毛不易', '斑马斑马 宋冬野', '大鱼 周深', '夜空中最亮的星 逃跑计划', '成都 赵雷', '克卜勒 孙燕姿', '小幸运 田馥甄', '起风了 买辣椒也用券', '像我这样的人 毛不易', '理想三旬 陈鸿宇', '南山南 马頔', '我记得 赵雷', '平凡的一天 毛不易', '追光者 岑宁儿'] },
    { id: 'attune_cantopop_harbour', tag: '粤语 / 怀旧', hours: [18,19,20,21,22], title: '维港晚风 · 港乐黄金年代', sub: '海阔天空、浮夸、千千阙歌 · 每4小时轮换', cover: './radios/cantonese.jpg',
      queries: ['海阔天空 Beyond', '光辉岁月 Beyond', '红日 李克勤', '浮夸 陈奕迅', '千千阙歌 陈慧娴', '风继续吹 张国荣', '喜欢你 Beyond', '月半小夜曲 李克勤', '最佳损友 陈奕迅', '喜帖街 谢安琪', '少女的祈祷 杨千嬅', '处处吻 杨千嬅', '沉默是金 张国荣', '偏偏喜欢你 陈百强'] },
    { id: 'attune_workout_140', tag: '运动 / 燃脂', hours: [6,7,17,18,19,20,21], title: '高能夜跑 · 140BPM 燃脂', sub: '强鼓点摇滚与电子舞曲 · 每4小时轮换', cover: './radios/workout.jpg',
      queries: ['Believer Imagine Dragons', 'Faded Alan Walker', 'Shape of You Ed Sheeran', 'Uptown Funk Bruno Mars', 'Natural Imagine Dragons', '孤勇者 陈奕迅', '本草纲目 周杰伦', 'Counting Stars OneRepublic', 'Thunder Imagine Dragons', 'Numb Linkin Park', 'Titanium David Guetta', 'Viva La Vida Coldplay', 'Wake Me Up Avicii', 'Closer The Chainsmokers'] },
    { id: 'attune_coding_synth', tag: '编程 / ACG', hours: [10,11,14,15,16,22,23,0,1], title: '代码心流 · 日系与电子', sub: 'YOASOBI、米津玄师 · 每4小时轮换', cover: './radios/coding_acg.jpg',
      queries: ['夜に駆ける YOASOBI', '群青 YOASOBI', 'Lemon 米津玄师', '打上花火 米津玄师', 'Starboy The Weeknd', 'Get Lucky Daft Punk', 'Unravel TK', '光るなら Goose house', 'アイドル YOASOBI', '怪物 YOASOBI', '红莲华 LiSA', 'Sparkle RADWIMPS', '前前前世 RADWIMPS', '青鸟 生物股长'] },
    { id: 'attune_cafe_jazz', tag: '爵士 / 午后', hours: [12,13,14,15,16], title: '午后咖啡馆 · 慵懒轻吟', sub: '温暖吉他与微醺爵士 · 每4小时轮换', cover: './radios/cafe_jazz.jpg',
      queries: ['Fly Me to the Moon Frank Sinatra', '慢慢喜欢你 莫文蔚', '好久不见 陈奕迅', '旅行的意义 陈绮贞', '小情歌 苏打绿', '奇妙能力歌 陈粒', 'City of Stars', 'La Vie En Rose', '盛夏的果实 莫文蔚', '阴天 莫文蔚', '走马 陈粒', '私奔到月球 五月天', '告白气球 周杰伦', '给我一首歌的时间 周杰伦'] },
    { id: 'attune_sleep_lullaby', tag: '助眠 / 冥想', hours: [22,23,0,1,2,3,4], title: '云端助眠 · 温柔晚安曲', sub: '极轻钢琴与雨声伴眠 · 每4小时轮换', cover: './radios/sleep_heal.jpg',
      queries: ['夜的钢琴曲五 石进', 'Clair de Lune Debussy', 'Gymnopedie No 1 Erik Satie', '雨的印记 Yiruma', '雪之梦 班得瑞', '初雪 班得瑞', '安妮的仙境 班得瑞', '星空 理查德克莱德曼', '秋日私语 理查德克莱德曼', '千与千寻 钢琴版'] },
    { id: 'attune_gufeng_ink', tag: '古风 / 国潮', hours: [11,12,15,16,20,21], title: '烟雨古风 · 国潮戏腔精选', sub: '水墨江南与新国风经典 · 每4小时轮换', cover: './radios/gufeng_ink.jpg',
      queries: ['赤伶 HITA', '青花瓷 周杰伦', '兰亭序 周杰伦', '清明雨上 许嵩', '庐州月 许嵩', '半城烟沙 许嵩', '牵丝戏 银临', '锦鲤抄 银临', '大鱼 周深', '凉凉 张碧晨'] },
    { id: 'attune_ktv_anthems', tag: 'KTV / 合唱', hours: [18,19,20,21,22,23], title: 'KTV 必点 · 聚会大合唱', sub: '前奏一响全场接唱 · 每4小时轮换', cover: './radios/ktv_party.jpg',
      queries: ['K歌之王 陈奕迅', '泡沫 邓紫棋', '光年之外 邓紫棋', '体面 于文文', '后来 刘若英', '小酒窝 林俊杰', '屋顶 周杰伦', '演员 薛之谦', '挪威的森林 伍佰', '知足 五月天'] },
    { id: 'attune_urban_folk', tag: '民谣 / 故事', hours: [14,15,16,17,20,21,22], title: '城市民谣 · 人间烟火', sub: '一把木吉他唱尽远方 · 每4小时轮换', cover: './radios/folk_guitar.jpg',
      queries: ['成都 赵雷', '南方姑娘 赵雷', '鼓楼 赵雷', '安和桥 宋冬野', '南山南 马頔', '理想三旬 陈鸿宇', '平凡之路 朴树', '贝加尔湖畔 李健', '借我 谢春花', '奇妙能力歌 陈粒'] },
    { id: 'attune_midnight_drive', tag: '驾车 / 兜风', hours: [17,18,19,20,21,22,23], title: '午夜飙车 · 公路兜风', sub: '重低音与晚风节奏 · 每4小时轮换', cover: './radios/night_drive.jpg',
      queries: ['一路向北 周杰伦', '漂移 周杰伦', 'Blinding Lights The Weeknd', 'Hotel California Eagles', 'Nevada Vicetone', '夜空中最亮的星 逃跑计划', '蓝莲花 许巍', '曾经的你 许巍', '漠河舞厅 柳爽', '你要跳舞吗 新裤子'] },
    { id: 'attune_chinese_rock', tag: '摇滚 / 乐队', hours: [16,17,18,19,20,21], title: '华语摇滚 · 乐队黄金时代', sub: 'Beyond、万青、草东与伍佰 · 每4小时轮换', cover: './radios/rock_band.jpg',
      queries: ['光辉岁月 Beyond', '海阔天空 Beyond', '杀死那个石家庄人 万能青年旅店', '山海 草东没有派对', '西湖 痛仰乐队', '公路之歌 痛仰乐队', 'Last Dance 伍佰', '浪人情歌 伍佰', '蓝莲花 许巍', '没有理想的人不伤心 新裤子'] },
  ];

  const BUILTIN_WALLPAPERS = [
    { id: 'ink_mountains',  name: '水墨远山',     cat: '山水', url: './wallpapers/ink_mountains.jpg' },
    { id: 'misty_lake',     name: '烟雨江南',     cat: '山水', url: './wallpapers/misty_lake.jpg' },
    { id: 'bamboo_mist',    name: '翠竹清风',     cat: '山水', url: './wallpapers/bamboo_mist.jpg' },
    { id: 'sunset_boat',    name: '孤舟晚照',     cat: '山水', url: './wallpapers/sunset_boat.jpg' },
    { id: 'cloud_sea',      name: '云海峰岚',     cat: '山水', url: './wallpapers/cloud_sea.jpg' },
    { id: 'autumn_maple',   name: '霜林红枫',     cat: '山水', url: './wallpapers/autumn_maple.jpg' },
    { id: 'space_nebula',   name: '深空星云',     cat: '宇宙', url: './wallpapers/space_nebula.jpg' },
    { id: 'aurora_sky',     name: '冰岛极光',     cat: '宇宙', url: './wallpapers/aurora_sky.jpg' },
    { id: 'cyber_city',     name: '赛博雨夜',     cat: '宇宙', url: './wallpapers/cyber_city.jpg' },
    { id: 'moon_clouds',    name: '满月星幕',     cat: '宇宙', url: './wallpapers/moon_clouds.jpg' },
    { id: 'milky_way',      name: '银河星野',     cat: '宇宙', url: './wallpapers/milky_way.jpg' },
    { id: 'neon_tokyo',     name: '霓虹夜都',     cat: '宇宙', url: './wallpapers/neon_tokyo.jpg' },
    { id: 'alpine_sunset',  name: '雪山金晖',     cat: '风景', url: './wallpapers/alpine_sunset.jpg' },
    { id: 'ocean_calm',     name: '深海蔚蓝',     cat: '风景', url: './wallpapers/ocean_calm.jpg' },
    { id: 'misty_forest',   name: '松林晨雾',     cat: '风景', url: './wallpapers/misty_forest.jpg' },
    { id: 'sakura_spring',  name: '樱吹春晴',     cat: '风景', url: './wallpapers/sakura_spring.jpg' },
    { id: 'lavender_field', name: '紫海薰衣草',   cat: '风景', url: './wallpapers/lavender_field.jpg' },
    { id: 'snow_cabin',     name: '冬夜雪屋',     cat: '风景', url: './wallpapers/snow_cabin.jpg' },
    { id: 'cute_cat',       name: '暖光橘猫',     cat: '萌宠', url: './wallpapers/cute_cat.jpg' },
    { id: 'cute_shiba',     name: '元气柴犬',     cat: '萌宠', url: './wallpapers/cute_shiba.jpg' },
    { id: 'fluffy_kitten',  name: '软萌布偶',     cat: '萌宠', url: './wallpapers/fluffy_kitten.jpg' },
    { id: 'forest_deer',    name: '林间小鹿',     cat: '萌宠', url: './wallpapers/forest_deer.jpg' },
    { id: 'golden_puppy',   name: '阳光金毛',     cat: '萌宠', url: './wallpapers/golden_puppy.jpg' },
    { id: 'red_panda',      name: '软萌小熊猫',   cat: '萌宠', url: './wallpapers/red_panda.jpg' },
    { id: 'music_portrait', name: '耳机光影',     cat: '光影', url: './wallpapers/music_portrait.jpg' },
    { id: 'retro_film',     name: '胶片日落',     cat: '光影', url: './wallpapers/retro_film.jpg' },
    { id: 'rainy_window',   name: '霓虹雨窗',     cat: '光影', url: './wallpapers/rainy_window.jpg' },
    { id: 'minimal_arch',   name: '极简光影',     cat: '光影', url: './wallpapers/minimal_arch.jpg' },
    { id: 'vinyl_warm',     name: '暖灯黑胶',     cat: '光影', url: './wallpapers/vinyl_warm.jpg' },
    { id: 'coastal_road',   name: '滨海日落公路', cat: '光影', url: './wallpapers/coastal_road.jpg' },
  ];

  const ATTUNE_QUOTES = [
    { zh: '巍巍乎若太山，洋洋乎若江河。伯牙所念，钟子期必得之。', en: 'Towering as Mount Tai, flowing as the great rivers — whatever Boya imagined, Zhong Ziqi heard in his heart.', author: '列御寇', source: '《列子 · 汤问》', cat: '知音美学' },
    { zh: '没有音乐，生命将是一场谬误。', en: 'Without music, life would be a mistake.', author: '尼采', source: '《偶像的黄昏》', cat: '哲学思辨' },
    { zh: '言语止步之处，正是音乐响起之时。', en: 'Where words fail, music speaks.', author: '安徒生', source: '《诗人市集》', cat: '音乐随想' },
    { zh: '音乐并非存在于音符之中，而存在于音符与音符之间的留白里。', en: 'Music is the space between the notes.', author: '德彪西', source: '《音乐随笔》', cat: '音乐随想' },
    { zh: '在隆冬，我终于知道，我身上有一个不可战胜的夏天。', en: 'In the midst of winter, I found there was, within me, an invincible summer.', author: '加缪', source: '《重返蒂帕萨》', cat: '哲学思辨' },
    { zh: '我们都在阴沟里，但仍有人仰望星空。', en: 'We are all in the gutter, but some of us are looking at the stars.', author: '王尔德', source: '《温德米尔夫人的扇子》', cat: '文学名句' },
    { zh: '希望是件好东西，也许是世间最好的东西，而好东西永远不会消逝。', en: 'Hope is a good thing, maybe the best of things, and no good thing ever dies.', author: '安迪', source: '电影《肖申克的救赎》', cat: '电影台词' },
    { zh: '琴键有始有终，但你是无限的，在那些琴键上能奏出的音乐是无限的。', en: 'The keys are finite, yet you are infinite — and on those keys the music you can make is infinite.', author: '1900', source: '电影《海上钢琴师》', cat: '电影台词' },
    { zh: '莫听穿林打叶声，何妨吟啸且徐行。一蓑烟雨任平生。', en: 'Pay no heed to rain beating through bamboo leaves; walk unhurried and sing through mist and rain.', author: '苏轼', source: '《定风波》', cat: '东方诗词' },
    { zh: '万物皆有裂痕，那是光照进来的地方。', en: 'There is a crack in everything, that\'s how the light gets in.', author: '莱昂纳德 · 科恩', source: '《Anthem》', cat: '音乐美学' },
    { zh: '行到水穷处，坐看云起时。', en: 'Walk to where the stream ends, then sit and watch the clouds rise.', author: '王维', source: '《终南别业》', cat: '东方诗词' },
    { zh: '世上只有一种英雄主义，就是在认清生活真相之后依然热爱生活。', en: 'There is only one heroism in the world: to see the world as it is, and to love it.', author: '罗曼 · 罗兰', source: '《米开朗琪罗传》', cat: '哲学思辨' },
    { zh: '如果再也见不到你，祝你早安、午安、晚安。', en: 'In case I don\'t see ya, good afternoon, good evening, and good night!', author: '楚门', source: '电影《楚门的世界》', cat: '电影台词' },
    { zh: '越是安静的时刻，越能听见内心最真实的声音。', en: 'The quieter you become, the more you are able to hear.', author: '鲁米', source: '《玛斯纳维》', cat: '哲学思辨' },
  ];

  async function fetchHourlyQuote(refresh = false) {
    const hr = new Date().getHours();
    const hourSlot = Math.floor(Date.now() / 3600000);
    if (!refresh && hr % 3 === 0) {
      try {
        const d = await httpJson('https://apiv3.shanbay.com/weapps/dailyquote/quote/', { timeout: 4500 });
        if (d && d.content && d.translation) {
          return { zh: d.translation, en: d.content, author: d.author || '每日名言', source: '扇贝每日双语', cat: '今日双语' };
        }
      } catch {}
    }
    const idx = refresh ? Math.floor(Math.random() * ATTUNE_QUOTES.length) : (hourSlot % ATTUNE_QUOTES.length);
    return ATTUNE_QUOTES[idx];
  }

  function getCuratedTimeSlot() {
    const hr = new Date().getHours();
    const slot = Math.floor(Date.now() / (4 * 3600 * 1000));
    const badge = hr >= 5 && hr < 9 ? '晨间更新' : (hr >= 9 && hr < 12 ? '上午更新' : (hr >= 12 && hr < 16 ? '午后轮换' : (hr >= 16 && hr < 20 ? '傍晚更新' : (hr >= 20 ? '夜色精选' : '深夜伴眠'))));
    return { slot, hr, badge };
  }

  function getRankedCuratedPlaylists() {
    const { hr, badge } = getCuratedTimeSlot();
    return [...POPULAR_PLAYLISTS]
      .sort((a, b) => ((a.hours && a.hours.includes(hr)) ? 0 : 1) - ((b.hours && b.hours.includes(hr)) ? 0 : 1))
      .map(p => ({ ...p, periodBadge: badge, timeMatch: Boolean(p.hours && p.hours.includes(hr)) }));
  }

  function seededShuffle(arr, seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      const j = (h >>> 0) % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  async function resolveCuratedPlaylist(pl, manualSeed = 0) {
    if (!pl || !Array.isArray(pl.queries)) return [];
    const { slot } = getCuratedTimeSlot();
    const picked = seededShuffle(pl.queries, `${pl.id}:${slot}:${manualSeed}`).slice(0, 8);
    const results = await Promise.all(picked.map(async (q, idx) => {
      try {
        let hits = await searchQQDirect(q, 3).catch(() => []);
        if (!hits.length) hits = await searchNetEaseDirect(q, 3).catch(() => []);
        if (!hits.length) hits = await searchKuwo(q, 2).catch(() => []);
        if (hits.length) {
          hits.sort((a, b) => studioVersionScore(b, q) - studioVersionScore(a, q));
          return { ...hits[0], rank: idx + 1 };
        }
      } catch {}
      return null;
    }));
    return results.filter(Boolean);
  }

  // ---------------- All-Platform Full 300–500+ Song Playlist Import (NetEase / QQ / Kuwo / Kugou / Qishui / Text) ----------------
  async function fetchNetEasePlaylist(playlistId, limit = 500) {
    const d = await httpJson(`https://music.163.com/api/v6/playlist/detail?id=${encodeURIComponent(playlistId)}&n=${limit}`, {
      headers: { Referer: 'https://music.163.com/' },
      timeout: 12000,
    });
    const pl = d && d.playlist;
    if (!pl) return { name: '', cover: '', tracks: [] };
    const byId = new Map();
    for (const tr of (pl.tracks || [])) {
      if (tr && tr.id) byId.set(String(tr.id), tr);
    }
    const allIds = (pl.trackIds || []).map(x => String(x && x.id || '')).filter(Boolean).slice(0, limit);
    const missing = allIds.filter(id => !byId.has(id));
    if (missing.length) {
      const chunks = [];
      for (let i = 0; i < missing.length; i += 100) chunks.push(missing.slice(i, i + 100));
      const batches = await Promise.all(chunks.map(async (ch) => {
        try {
          const cParam = encodeURIComponent(JSON.stringify(ch.map(id => ({ id: Number(id) }))));
          const r2 = await httpJson(`https://music.163.com/api/v3/song/detail?c=${cParam}`, {
            headers: { Referer: 'https://music.163.com/' },
            timeout: 12000,
          });
          return (r2 && r2.songs) || [];
        } catch { return []; }
      }));
      for (const b of batches) {
        for (const s of b) {
          if (s && s.id) byId.set(String(s.id), s);
        }
      }
    }
    const ordered = [];
    const seen = new Set();
    for (const id of allIds) {
      const tr = byId.get(id);
      if (tr && !seen.has(id)) { seen.add(id); ordered.push(tr); }
    }
    for (const tr of (pl.tracks || [])) {
      const id = String(tr && tr.id || '');
      if (id && !seen.has(id)) { seen.add(id); ordered.push(tr); }
    }
    const tracks = ordered.slice(0, limit).map((tr, idx) => {
      const singers = (tr.ar || []).map(a => a.name).filter(Boolean).join(' / ') || '未知艺人';
      const durSec = Math.round((Number(tr.dt) || 0) / 1000);
      const cover = ((tr.al && tr.al.picUrl) || '').replace(/^http:/, 'https:');
      return {
        id: `netease:${tr.id}`,
        source: 'netease_chart',
        sourceLabel: '网易云',
        neteaseId: String(tr.id),
        rank: idx + 1,
        song_name: cleanHtml(tr.name),
        singers: cleanHtml(singers),
        album: cleanAlbum(tr.al && tr.al.name),
        duration_sec: durSec,
        duration: fmtSec(durSec),
        cover_url: cover ? `${cover}?param=300y300` : '',
        lossless: true,
        is_preview: false,
      };
    });
    return { name: cleanHtml(pl.name), cover: String(pl.coverImgUrl || '').replace(/^http:/, 'https:'), tracks };
  }

  async function fetchQQPlaylist(disstid) {
    // Official QQ musicu.fcg uniform_get_Dissinfo with FULL 30-step dynamic pagination (imports 300–500+ tracks completely!)
    const fetchPage = async (begin, num = 60, withMeta = false) => {
      const res = await httpRequest('https://u.y.qq.com/cgi-bin/musicu.fcg', {
        method: 'POST', ua: UA_DESKTOP,
        headers: { Referer: 'https://y.qq.com/', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          req_0: {
            module: 'music.srfDissInfo.aiDissInfo', method: 'uniform_get_Dissinfo',
            param: {
              disstid: Number(disstid),
              userinfo: withMeta ? 1 : 0, tag: withMeta ? 1 : 0, orderlist: 1,
              song_begin: begin, song_num: num, onlysonglist: withMeta ? 0 : 1, ctx: 1,
            },
          },
        }),
        timeout: 11000,
      });
      if (!res.ok) return {};
      const d = JSON.parse(res.text);
      return (d && d.req_0 && d.req_0.data) || {};
    };

    try {
      const d0 = await fetchPage(0, 60, true);
      const di = d0.dirinfo || {};
      const sl0 = d0.songlist || [];
      if (sl0.length) {
        const total = Number(d0.total_song_num || di.songnum || sl0.length);
        const step = Math.max(1, sl0.length);
        const allRaw = [...sl0];
        if (total > sl0.length) {
          const cap = Math.min(total, 500);
          const offsets = [];
          for (let off = step; off < cap; off += step) offsets.push(off);
          // Fetch in parallel batches of 5 to keep mobile network fast & reliable
          for (let i = 0; i < offsets.length; i += 5) {
            const slice = offsets.slice(i, i + 5);
            const pages = await Promise.all(slice.map(off => fetchPage(off, step, false).then(x => x.songlist || []).catch(() => [])));
            for (const p of pages) allRaw.push(...p);
          }
        }
        const seen = new Set();
        const tracks = [];
        for (const s of allRaw) {
          const name = cleanHtml(s.title || s.name);
          if (!name) continue;
          const mid = String(s.mid || '');
          const sid = String(s.id || '');
          const k = mid || sid || `${name}::${tracks.length}`;
          if (seen.has(k)) continue;
          seen.add(k);
          const singers = (s.singer || []).map(a => a.name).filter(Boolean).join(' / ') || '未知艺人';
          const durSec = Number(s.interval) || 0;
          const alb = s.album || {};
          const albMid = alb.mid || '';
          tracks.push({
            id: `qq:${mid || sid || tracks.length}`,
            source: 'qq', sourceLabel: 'QQ音乐',
            qqMid: mid, qqSongId: sid,
            rank: tracks.length + 1,
            song_name: name,
            singers: cleanHtml(singers),
            album: cleanAlbum(alb.name || alb.title),
            duration_sec: durSec, duration: fmtSec(durSec),
            cover_url: albMid ? `https://y.gtimg.cn/music/photo_new/T002R300x300M000${albMid}.jpg` : '',
            lossless: true, is_preview: false,
          });
        }
        return { name: cleanHtml(di.title || `QQ歌单 ${disstid}`), cover: di.picurl || '', tracks };
      }
    } catch {}
    throw new Error('未读取到 QQ 音乐歌单，请确认该歌单为公开状态');
  }

  async function fetchKuwoPlaylist(pid) {
    const url = `http://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid=${encodeURIComponent(pid)}&pn=0&rn=150&encode=utf8&keyset=pl2012&identity=kuwo&pcmp4=1`;
    const d = await httpJson(url, { ua: UA_DESKTOP, timeout: 10000 });
    const list = (d && d.musiclist) || [];
    if (!list.length) throw new Error('未读取到酷我歌单');
    const tracks = list.map((it, idx) => {
      const rid = String(it.id || '').replace(/^MUSIC_/, '');
      const durSec = Number(it.duration) || 0;
      return {
        id: `kuwo:${rid || idx}`,
        source: rid ? 'kuwo' : 'kuwo_import',
        sourceLabel: '酷我',
        rid,
        rank: idx + 1,
        song_name: cleanHtml(it.name),
        singers: cleanHtml(String(it.artist || '未知艺人').replace(/&/g, ' / ')),
        album: cleanAlbum(it.album),
        duration_sec: durSec,
        duration: fmtSec(durSec),
        cover_url: '',
        lossless: true,
        is_preview: false,
      };
    }).filter(t => t.song_name);
    return { name: cleanHtml(d.title || `酷我歌单 ${pid}`), cover: d.pic || '', tracks };
  }

  async function fetchWebPagePlaylist(targetUrl, platformHint = '外部歌单') {
    const res = await httpRequest(targetUrl, { ua: UA_DESKTOP, timeout: 12000 });
    const finalUrl = res.url || targetUrl;
    const html = res.text || '';

    // Check if a shortlink redirected into NetEase / QQ / Kuwo!
    const neM = finalUrl.match(/music\.163\.com.*?(?:playlist\?.*?id=|playlist\/)(\d+)/i);
    if (neM) return fetchNetEasePlaylist(neM[1], 120);
    const qqM = finalUrl.match(/(?:y\.qq\.com|qq\.com).*?(?:playlist\/|id=|disstid=)(\d{6,})/i)
      || html.match(/disstid["']?\s*[:=]\s*["']?(\d{6,})/i);
    if (qqM) return fetchQQPlaylist(qqM[1]);
    const kwM = finalUrl.match(/kuwo\.cn.*?(?:playlist_detail\/|pid=)(\d+)/i);
    if (kwM) return fetchKuwoPlaylist(kwM[1]);

    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const plName = cleanHtml((titleMatch && titleMatch[1]) || platformHint).replace(/\s*[-–|·].*$/, '') || platformHint;
    const tracks = [];
    const seen = new Set();
    const pushTrack = (song, artist, album = '', dur = 0) => {
      const s = cleanHtml(song), a = cleanHtml(artist || '未知艺人');
      if (!s || s.length > 80) return;
      const k = `${s}::${a}`;
      if (seen.has(k)) return;
      seen.add(k);
      tracks.push({
        id: `imp:${tracks.length}:${Date.now()}`,
        source: 'web_import',
        sourceLabel: platformHint,
        rank: tracks.length + 1,
        song_name: s,
        singers: a,
        album: cleanAlbum(album),
        duration_sec: dur,
        duration: fmtSec(dur),
        cover_url: '',
        lossless: true,
        is_preview: false,
      });
    };

    // 1. KuGou embedded JSON / song items
    for (const m of html.matchAll(/"filename"\s*:\s*"([^"]+)"/g)) {
      const parts = m[1].split(/\s*-\s*/);
      if (parts.length >= 2) pushTrack(parts.slice(1).join(' - '), parts[0]);
    }
    // 2. Qishui / Douyin / Apple / Spotify JSON-LD & embedded track objects
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const obj = JSON.parse(m[1]);
        const list = obj.track || (obj.mainEntity && obj.mainEntity.track) || [];
        for (const it of (Array.isArray(list) ? list : [])) {
          const ar = Array.isArray(it.byArtist) ? it.byArtist.map(x => x.name).join(' / ') : (it.byArtist && it.byArtist.name) || '';
          if (it.name) pushTrack(it.name, ar, it.inAlbum && it.inAlbum.name);
        }
      } catch {}
    }
    if (!tracks.length) {
      // Generic embedded track JSON heuristic (works for Qishui / Kugou mobile / Spotify embed)
      for (const m of html.matchAll(/"(?:song_?name|track_?name|name)"\s*:\s*"([^"\\]{1,60})"[^}]{0,220}"(?:singer_?name|artist_?name|author)"\s*:\s*"([^"\\]{1,50})"/gi)) {
        pushTrack(m[1], m[2]);
        if (tracks.length >= 120) break;
      }
    }
    if (!tracks.length) throw new Error('该链接未能解析出公开曲目，可尝试粘贴每行「歌名 - 歌手」文本直接导入');
    return { name: plName, cover: '', tracks };
  }

  function parseTextPlaylist(raw) {
    const lines = String(raw || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const tracks = [];
    for (const ln of lines) {
      if (/^https?:\/\//i.test(ln)) continue;
      const cleaned = ln.replace(/^\d+[\.\)、\s]+/, '').trim();
      if (!cleaned) continue;
      const parts = cleaned.split(/\s*[-–—|·]\s*/);
      const song = parts[0] ? parts[0].trim() : cleaned;
      const artist = parts[1] ? parts.slice(1).join(' / ').trim() : '未知艺人';
      if (song) {
        tracks.push({
          id: `txt:${tracks.length}:${Date.now()}`,
          source: 'text_import',
          sourceLabel: '文本导入',
          rank: tracks.length + 1,
          song_name: song,
          singers: artist,
          album: '单曲',
          duration_sec: 0,
          duration: '—',
          cover_url: '',
          lossless: true,
          is_preview: false,
        });
      }
    }
    return { name: `导入歌单 (${tracks.length}首)`, cover: '', tracks };
  }

  async function fetchQishuiPlaylist(targetUrl) {
    let finalUrl = targetUrl;
    let plId = '';
    const extractId = (u) => {
      const m1 = String(u).match(/(?:playlist_id|id)=(\d{8,})/i);
      if (m1) return m1[1];
      const m2 = String(u).match(/playlist\/(\d{8,})/i);
      return m2 ? m2[1] : '';
    };
    plId = extractId(finalUrl);
    if (!plId) {
      const r = await httpRequest(targetUrl, { ua: UA_MOBILE, timeout: 10000 }).catch(() => null);
      if (r) {
        finalUrl = r.url || targetUrl;
        plId = extractId(finalUrl) || ((String(r.text || '').match(/playlist_id["']?\s*[:=]\s*["']?(\d{8,})/) || [])[1] || '');
      }
    }
    if (!plId) throw new Error('未能识别汽水音乐歌单 ID，请确认复制了公开歌单链接');

    const lunaHdrs = {
      'User-Agent': 'LunaPC/3.4.0(388267242)',
      'X-Luna-Background-Type': 'foreground',
      'X-Luna-Is-Background-Req': '0',
      'X-Luna-Is-Local-User': '1',
    };
    const tracks = [];
    const seen = new Set();
    let plName = `汽水歌单 ${plId}`, cursor = '0';
    for (let page = 0; page < 25; page++) {
      let d = null;
      for (const host of ['https://api.qishui.com', 'https://beta-luna.douyin.com']) {
        try {
          const jd = await httpJson(
            `${host}/luna/pc/playlist/detail?playlist_id=${encodeURIComponent(plId)}&cursor=${encodeURIComponent(cursor)}&cnt=20&aid=386088&device_platform=web&channel=pc_web`,
            { headers: lunaHdrs, ua: lunaHdrs['User-Agent'], timeout: 9000 }
          );
          if (jd && (jd.media_resources || jd.playlist)) { d = jd; break; }
        } catch {}
      }
      if (!d) break;
      if (d.playlist && d.playlist.title) plName = cleanHtml(d.playlist.title);
      const items = d.media_resources || d.tracks || [];
      if (!items.length) break;
      let added = 0;
      for (const it of items) {
        const ent = it.entity || {};
        const t = (ent.track_wrapper && ent.track_wrapper.track) || ent.track || it.track || it;
        const name = cleanHtml(t && t.name);
        if (!name) continue;
        const tid = String((t && t.id) || it.id || '');
        if (tid && seen.has(tid)) continue;
        if (tid) seen.add(tid);
        const singers = ((t && t.artists) || []).map(a => a && a.name).filter(Boolean).join(' / ') || '未知艺人';
        const dur = Math.round((Number(t && t.duration) || 0) / 1000);
        const covObj = t && t.album && t.album.url_cover;
        const cover = (covObj && covObj.urls && covObj.urls[0] && covObj.uri) ? `${covObj.urls[0]}${covObj.uri}~c5_300x300.jpg` : '';
        tracks.push({
          id: `soda:${tid || tracks.length}`,
          source: 'soda_import',
          sourceLabel: '汽水音乐',
          rank: tracks.length + 1,
          song_name: name,
          singers: cleanHtml(singers),
          album: cleanAlbum(t && t.album && t.album.name),
          duration_sec: dur,
          duration: fmtSec(dur),
          cover_url: cover,
          lossless: true,
          is_preview: false,
        });
        added++;
      }
      const total = Number(d.playlist && d.playlist.count_tracks) || 0;
      cursor = (d.next_cursor != null && String(d.next_cursor) !== '' && String(d.next_cursor) !== cursor) ? String(d.next_cursor) : String(tracks.length);
      if (added === 0 || (total > 0 && tracks.length >= total) || d.has_more === false) break;
    }
    if (!tracks.length) throw new Error('未能读取该汽水歌单，请确认歌单已设为公开可见');
    return { name: plName, cover: '', tracks };
  }

  async function importAnyPlaylist(rawInput) {
    const text = String(rawInput || '').trim();
    if (!text) throw new Error('请粘贴歌单链接、歌单 ID 或文本曲目列表');

    const urlMatch = text.match(/https?:\/\/[^\s"'<>]+/i);
    const url = urlMatch ? urlMatch[0] : '';

    // 0. Direct Qishui / Douyin Music Playlist URL (LunaPC official fast API!)
    if (/qishui|music\.douyin\.com/i.test(url)) {
      return fetchQishuiPlaylist(url);
    }
    // 1. Direct NetEase URL or pure numeric ID (full 500 tracks!)
    if (/music\.163\.com/i.test(url)) {
      const m = url.match(/id=(\d+)/) || url.match(/playlist\/(\d+)/);
      if (m) return fetchNetEasePlaylist(m[1], 500);
    }
    // 2. Direct QQ Music URL
    if (/qq\.com/i.test(url)) {
      const m = url.match(/playlist\/(\d+)/) || url.match(/(?:id|disstid)=(\d{6,})/);
      if (m) return fetchQQPlaylist(m[1]);
      return fetchWebPagePlaylist(url, 'QQ音乐');
    }
    // 3. Direct Kuwo URL
    if (/kuwo\.cn/i.test(url)) {
      const m = url.match(/playlist_detail\/(\d+)/) || url.match(/pid=(\d+)/);
      if (m) return fetchKuwoPlaylist(m[1]);
      return fetchWebPagePlaylist(url, '酷我');
    }
    // 4. Any other URL (NetEase shortlink 163cn.tv, Kugou, Qishui, Apple Music, Spotify)
    if (url) {
      const hint = /kugou/i.test(url) ? '酷狗' : (/douyin|qishui/i.test(url) ? '汽水音乐' : (/apple/i.test(url) ? 'Apple Music' : (/spotify/i.test(url) ? 'Spotify' : '歌单导入')));
      return fetchWebPagePlaylist(url, hint);
    }
    // 5. Pure numeric ID -> try NetEase first, then QQ, then Kuwo
    if (/^\d{6,14}$/.test(text)) {
      try { const r = await fetchNetEasePlaylist(text, 500); if (r.tracks.length) return r; } catch {}
      try { const r = await fetchQQPlaylist(text); if (r.tracks.length) return r; } catch {}
      try { const r = await fetchKuwoPlaylist(text); if (r.tracks.length) return r; } catch {}
      throw new Error('未查找到该数字歌单 ID，请确认歌单为公开状态');
    }
    // 6. Multi-line text playlist ("歌名 - 歌手")
    const parsed = parseTextPlaylist(text);
    if (parsed.tracks.length) return parsed;
    throw new Error('未识别到有效链接或曲目格式');
  }

  // ---------------- Official Studio Accompaniment Matcher ----------------
  const ACCOMP_RE = /(伴奏|纯伴奏|消音|instrumental|karaoke|off\s*vocal|\binst\.?\b|ktv版|无声版)/i;

  async function findAccompaniment(track) {
    if (!track || !track.song_name) return null;
    const cleanSong = String(track.song_name).replace(/[\(\[（【][^)\]）】]*[\)\]）】]/g, '').trim() || track.song_name;
    const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
    const nt = normKey(cleanSong, '').split('::')[0];

    const candidates = [];
    for (const q of [`${cleanSong} ${mainArtist} 伴奏`.trim(), `${cleanSong} 伴奏`]) {
      const hits = await searchKuwo(q, 10).catch(() => []);
      for (const h of hits) {
        if (!ACCOMP_RE.test(h.song_name) && !ACCOMP_RE.test(h.album)) continue;
        const stripped = String(h.song_name || '')
          .replace(/[\(\[（【][^)\]）】]*[\)\]）】]/g, '')
          .replace(/[-–—·\s]*(原版伴奏|官方伴奏|纯伴奏|ktv版伴奏|ktv伴奏|伴奏版|伴奏|消音|instrumental|karaoke|off\s*vocal|inst\.?)\s*$/i, '');
        const ct = normKey(stripped, '').split('::')[0];
        if (nt && ct !== nt) continue;
        let sc = 50;
        if (/(原版伴奏|官方伴奏|纯伴奏|ktv)/i.test(h.song_name)) sc += 25;
        if (mainArtist && foldTrad(h.singers).includes(foldTrad(mainArtist))) sc += 50;
        else if (mainArtist) sc -= 20;
        if (track.duration_sec > 25 && h.duration_sec > 25) {
          const diff = Math.abs(h.duration_sec - track.duration_sec);
          if (diff <= 6) sc += 38;
          else if (diff <= 14) sc += 18;
          else if (diff > 30) sc -= 35;
        }
        candidates.push({ sc, track: h });
      }
      if (candidates.length >= 4) break;
    }
    candidates.sort((a, b) => b.sc - a.sc);
    for (const c of candidates.slice(0, 3)) {
      const stream = await resolveKuwoStream(c.track.rid, false);
      if (stream && stream.url) {
        return { track: c.track, stream };
      }
    }
    return null;
  }

  // ---------------- Lyrics & Hot Comments ----------------
  async function findNetEaseId(songName, singers, durationSec = 0) {
    try {
      const mainArtist = String(singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${songName} ${mainArtist}`.trim();
      const d = await httpJson(`https://music.163.com/api/search/get/web?s=${encodeURIComponent(q)}&type=1&limit=10`, {
        headers: { Referer: 'https://music.163.com/' },
        timeout: 7000,
      });
      const songs = (d && d.result && d.result.songs) || [];
      if (!songs.length) return '';
      const norm = (x) => foldTrad(String(x || '').toLowerCase()).replace(/[\(\[（【].*?[\)\]）】]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
      const nt = norm(songName), na = norm(mainArtist);
      let best = songs[0], bestSc = -999;
      for (const s of songs) {
        let sc = 0;
        const ct = norm(s.name);
        const ca = norm((s.artists || []).map(a => a.name).join(' '));
        if (nt && ct === nt) sc += 50;
        else if (nt && (ct.includes(nt) || nt.includes(ct))) sc += 25;
        if (na && ca.includes(na)) sc += 40;
        const dur = (Number(s.duration) || 0) / 1000;
        if (durationSec > 20 && dur > 20) {
          const diff = Math.abs(dur - durationSec);
          if (diff <= 3) sc += 32;
          else if (diff <= 8) sc += 16;
          else if (diff > 28) sc -= 28;
        }
        if (sc > bestSc) { bestSc = sc; best = s; }
      }
      return best ? String(best.id) : '';
    } catch { return ''; }
  }

  async function fetchQQSyncedLyrics(songName, singers, durationSec = 0) {
    try {
      const mainArtist = String(singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${songName} ${mainArtist}`.trim();
      const sr = await httpJson(`https://c.y.qq.com/soso/fcgi-bin/client_search_cp?w=${encodeURIComponent(q)}&p=1&n=8&format=json`, {
        headers: { Referer: 'https://y.qq.com/' }, timeout: 4500,
      });
      const list = (sr && sr.data && sr.data.song && sr.data.song.list) || [];
      if (!list.length) return null;
      const norm = (x) => foldTrad(String(x || '').toLowerCase()).replace(/[\(\[（【].*?[\)\]）】]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
      const nt = norm(songName), na = norm(mainArtist);
      let best = null, bestSc = -999;
      for (const s of list) {
        if (!s.songmid) continue;
        let sc = 0;
        const ct = norm(s.songname);
        const ca = norm((s.singer || []).map(a => a.name).join(' '));
        if (nt && ct === nt) sc += 55; else if (nt && (ct.includes(nt) || nt.includes(ct))) sc += 25;
        if (na && ca.includes(na)) sc += 40;
        const dur = Number(s.interval) || 0;
        if (durationSec > 20 && dur > 20) {
          const diff = Math.abs(dur - durationSec);
          if (diff <= 2) sc += 70; else if (diff <= 5) sc += 40; else if (diff > 20) sc -= 45;
        }
        if (sc > bestSc) { bestSc = sc; best = s; }
      }
      if (!best || bestSc < 25) return null;
      const lr = await httpJson(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${encodeURIComponent(best.songmid)}&format=json&nobase64=1`, {
        headers: { Referer: 'https://y.qq.com/' }, timeout: 4500,
      });
      const lrc = (lr && lr.lyric) || '';
      const tlyric = (lr && lr.trans) || '';
      if (parseLRC(lrc).length >= 5) return { sc: bestSc + 10, lrc, tlyric };
    } catch {}
    return null;
  }

  async function fetchNetEaseLyrics(track) {
    const dur = Number(track.duration_sec) || 0;
    // Fast Path A: Direct QQ songmid exact lyric (~0.25s, 100% edition match!)
    const directQQTask = (async () => {
      const mid = track.qqMid || '';
      if (!mid) return null;
      try {
        const lr = await httpJson(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${encodeURIComponent(mid)}&format=json&nobase64=1`, {
          headers: { Referer: 'https://y.qq.com/' }, timeout: 3800,
        });
        const lrc = (lr && lr.lyric) || '';
        const tlyric = (lr && lr.trans) || '';
        if (parseLRC(lrc).length >= 5) return { sc: 192, lrc, tlyric };
      } catch {}
      return null;
    })();
    const neTask = (async () => {
      let nid = track.neteaseId || '';
      if (!nid) nid = await findNetEaseId(track.song_name, track.singers, dur);
      if (!nid) return null;
      try {
        const d = await httpJson(`https://music.163.com/api/song/lyric?id=${encodeURIComponent(nid)}&lv=1&tv=1`, {
          headers: { Referer: 'https://music.163.com/' }, timeout: 5000,
        });
        const lrc = (d && d.lrc && d.lrc.lyric) || '';
        const tlyric = (d && d.tlyric && d.tlyric.lyric) || '';
        const lines = parseLRC(lrc);
        if (lines.length >= 5) {
          const maxT = lines[lines.length - 1].t || 0;
          let sc = track.neteaseId ? 185 : 108;
          if (dur > 30 && (maxT > dur + 12 || maxT < dur * 0.45)) sc -= 45;
          return { sc, lrc, tlyric, neteaseId: nid };
        }
      } catch {}
      return null;
    })();
    const cleanTitle = String(track.song_name || '')
      .replace(/[\(\（\[【][^)\）\]】]*(?:原唱|live|dj|remix|版|翻唱|cover|伴奏)[^)\）\]】]*[\)\）\]】]/ig, '')
      .split(/\s*[-—–]\s*/)[0].trim() || track.song_name;
    const qqTask = track.qqMid ? Promise.resolve(null) : fetchQQSyncedLyrics(cleanTitle, track.singers, dur);
    const results = (await Promise.all([directQQTask, neTask, qqTask])).filter(Boolean);
    if (results.length) {
      results.sort((a, b) => b.sc - a.sc);
      return results[0];
    }
    // Title-only fallback if cover artist mismatched (e.g. "安和桥-宋冬野" by "小海")
    if (cleanTitle) {
      const fbQQ = await fetchQQSyncedLyrics(cleanTitle, '', dur).catch(() => null);
      if (fbQQ && fbQQ.lrc) return fbQQ;
    }
    const baseNid = track.neteaseId || '';
    try {
      const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
      const lrUrl = `https://lrclib.net/api/search?track_name=${encodeURIComponent(track.song_name)}${mainArtist ? '&artist_name=' + encodeURIComponent(mainArtist) : ''}`;
      const arr = await httpJson(lrUrl, { timeout: 6500 }).catch(() => []);
      if (Array.isArray(arr) && arr.length) {
        const best = arr.find(x => x && x.syncedLyrics && parseLRC(x.syncedLyrics).length >= 5);
        if (best) return { lrc: best.syncedLyrics, tlyric: '', neteaseId: baseNid };
      }
    } catch {}
    try {
      const q = `${track.song_name} ${String(track.singers || '').split(/[\/,&、，]/)[0]}`.trim();
      const hits = await searchGDStudio(q, 'joox', 2).catch(() => []);
      for (const h of hits) {
        const d = await httpJson(`https://music-api.gdstudio.xyz/api.php?types=lyric&source=joox&id=${encodeURIComponent(h.lyricId || h.urlId)}`, { timeout: 7000 }).catch(() => null);
        if (d && d.lyric && parseLRC(d.lyric).length >= 3) return { lrc: d.lyric, tlyric: d.tlyric || '', neteaseId: baseNid };
      }
    } catch {}
    return { lrc: '', tlyric: '', neteaseId: baseNid };
  }

  async function fetchNetEaseComments(track) {
    const candIds = [];
    if (track.neteaseId && /^\d+$/.test(String(track.neteaseId))) candIds.push(String(track.neteaseId));
    try {
      const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${track.song_name} ${mainArtist}`.trim();
      const d = await httpJson(`https://music.163.com/api/search/get/web?s=${encodeURIComponent(q)}&type=1&limit=8`, {
        headers: { Referer: 'https://music.163.com/' }, timeout: 5500,
      });
      const songs = ((d && d.result && d.result.songs) || []).map(s => ({
        id: String(s.id || ''),
        sc: studioVersionScore({
          song_name: s.name, singers: (s.artists || []).map(a => a.name).join(' / '),
          album: (s.album && s.album.name) || '', duration_sec: Math.round((Number(s.duration) || 0) / 1000),
          source: 'netease_direct',
        }, track.song_name, mainArtist, track.duration_sec || 0),
      })).filter(x => x.id && x.sc >= 40).sort((a, b) => b.sc - a.sc);
      for (const s of songs.slice(0, 2)) {
        if (!candIds.includes(s.id)) candIds.push(s.id);
      }
    } catch {}
    if (!candIds.length) return { ok: false, platform_id: 'netease', platform_label: '网易云', total: 0, hot: [], latest: [] };

    const pull = async (nid) => {
      try {
        const d = await httpJson(`https://music.163.com/api/v1/resource/comments/R_SO_4_${encodeURIComponent(nid)}?limit=20&offset=0`, {
          headers: { Referer: 'https://music.163.com/' }, timeout: 6500,
        });
        const mapC = (c) => ({
          id: `ne:${c.commentId || ''}`,
          user: (c.user && c.user.nickname) || '网易云听众',
          avatar: String((c.user && c.user.avatarUrl) || '').replace(/^http:/, 'https:'),
          content: cleanHtml(c.content || ''),
          liked: Number(c.likedCount) || 0,
          timeStr: c.time ? new Date(c.time).toLocaleDateString('zh-CN') : '',
          platform_id: 'netease',
          platform_label: '网易云',
          replied: (c.beReplied && c.beReplied[0] && c.beReplied[0].content)
            ? { user: (c.beReplied[0].user && c.beReplied[0].user.nickname) || '', content: cleanHtml(c.beReplied[0].content) }
            : null,
        });
        return {
          ok: true, platform_id: 'netease', platform_label: '网易云',
          total: Number(d.total) || 0,
          hot: (d.hotComments || []).map(mapC).filter(x => x.content),
          latest: (d.comments || []).slice(0, 12).map(mapC).filter(x => x.content),
        };
      } catch { return null; }
    };
    const resList = (await Promise.all(candIds.slice(0, 2).map(pull))).filter(Boolean);
    resList.sort((a, b) => b.total - a.total);
    return resList[0] || { ok: false, platform_id: 'netease', platform_label: '网易云', total: 0, hot: [], latest: [] };
  }

  async function fetchQQComments(track) {
    const empty = { ok: false, platform_id: 'qq', platform_label: 'QQ音乐', total: 0, hot: [], latest: [] };
    try {
      const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${track.song_name} ${mainArtist}`.trim();
      const hits = await searchQQDirect(q, 8).catch(() => []);
      const ranked = hits
        .filter(h => h.qqSongId && /^\d+$/.test(h.qqSongId))
        .map(h => ({ id: h.qqSongId, sc: studioVersionScore(h, track.song_name, mainArtist, track.duration_sec || 0) }))
        .filter(x => x.sc >= 40)
        .sort((a, b) => b.sc - a.sc);
      const ids = [];
      if (track.qqSongId && /^\d+$/.test(String(track.qqSongId))) ids.push(String(track.qqSongId));
      for (const r of ranked.slice(0, 2)) { if (!ids.includes(r.id)) ids.push(r.id); }
      if (!ids.length) return empty;
      const pull = async (sid) => {
        try {
          const d = await httpJson(
            `https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg?biztype=1&topid=${encodeURIComponent(sid)}&cmd=8&pagenum=0&pagesize=20&format=json`,
            { headers: { Referer: 'https://y.qq.com/' }, ua: UA_DESKTOP, timeout: 6500 }
          );
          const mapC = (c) => ({
            id: `qq:${c.commentid || c.rootcommentid || ''}`,
            user: cleanHtml(String(c.nick || c.rootcommentnick || 'QQ音乐听众').replace(/^@/, '')),
            avatar: String(c.avatarurl || '').replace(/^http:/, 'https:'),
            content: cleanHtml(String(c.rootcommentcontent || c.content || '').replace(/\[em\]e\d+\[\/em\]/g, '')),
            liked: Number(c.praisenum) || 0,
            timeStr: c.time ? new Date(Number(c.time) * 1000).toLocaleDateString('zh-CN') : '',
            platform_id: 'qq',
            platform_label: 'QQ音乐',
            replied: null,
          });
          const hot = ((d.hot_comment && d.hot_comment.commentlist) || []).map(mapC).filter(x => x.content);
          const latest = ((d.comment && d.comment.commentlist) || []).slice(0, 12).map(mapC).filter(x => x.content);
          const total = Number((d.comment && d.comment.commenttotal) || d.commenttotal || hot.length) || 0;
          return { ok: Boolean(hot.length || latest.length), platform_id: 'qq', platform_label: 'QQ音乐', total, hot, latest };
        } catch { return null; }
      };
      const resList = (await Promise.all(ids.slice(0, 2).map(pull))).filter(Boolean);
      resList.sort((a, b) => b.total - a.total);
      return resList[0] || empty;
    } catch { return empty; }
  }

  async function fetchAllComments(track) {
    const [ne, qq] = await Promise.all([
      fetchNetEaseComments(track).catch(() => ({ ok: false, platform_id: 'netease', platform_label: '网易云', total: 0, hot: [], latest: [] })),
      fetchQQComments(track).catch(() => ({ ok: false, platform_id: 'qq', platform_label: 'QQ音乐', total: 0, hot: [], latest: [] })),
    ]);
    const hot = [...(ne.hot || []), ...(qq.hot || [])].sort((a, b) => (b.liked || 0) - (a.liked || 0));
    const latest = [...(ne.latest || []), ...(qq.latest || [])].sort((a, b) => (b.liked || 0) - (a.liked || 0));
    const total = (ne.total || 0) + (qq.total || 0);
    return {
      ok: Boolean(hot.length || latest.length),
      total,
      hot: hot.slice(0, 32),
      latest: latest.slice(0, 20),
      by_platform: { netease: ne, qq },
      platforms: [
        { id: 'netease', label: '网易云', total: ne.total || 0, hot_count: (ne.hot || []).length },
        { id: 'qq', label: 'QQ音乐', total: qq.total || 0, hot_count: (qq.hot || []).length },
      ],
    };
  }

  // ---------------- 3-Way Cross-Device Sync + LAN Auto-Discovery & Continuity Handoff ----------------
  function normalizeJournalEntry(c) {
    if (!c || typeof c !== 'object' || !String(c.content || '').trim()) return null;
    const song = String(c.song_name || c.title || '').trim();
    if (!song) return null;
    const singers = String(c.singers || c.artist || '未知艺人').trim();
    const ts = Number(c.ts) || Date.now();
    const tStr = String(c.timeStr || c.time_str || new Date(ts).toLocaleString('zh-CN', { hour12: false }));
    const lSum = String(c.listenSummary || c.listen_summary || c.listen_started_str || tStr);
    return {
      ...c,
      id: String(c.id || `mine:${ts}`),
      song_name: song,
      singers,
      content: String(c.content).trim(),
      ts,
      timeStr: tStr,
      time_str: tStr,
      listenSummary: lSum,
      listen_summary: lSum,
      is_mine: true,
    };
  }

  function mergeSyncData(local, remote) {
    if (!remote || typeof remote !== 'object') return local;
    const plMap = new Map();
    const ingest = (pls) => {
      for (const p of (pls || [])) {
        if (!p || !p.id) continue;
        const isFav = Boolean(p.system) || p.id === 'favorites' || p.id === 'fav' || p.name === '我喜欢的音乐';
        const pid = isFav ? 'favorites' : String(p.id);
        const normTracks = (p.tracks || []).map(t => ({
          ...t,
          id: t.id || t.track_id || `${t.song_name || t.title}::${t.singers || t.artist}`,
          track_id: t.track_id || t.id || `${t.song_name || t.title}::${t.singers || t.artist}`,
          song_name: t.song_name || t.title || '',
          singers: t.singers || t.artist || '',
          cover_url: t.cover_url || t.cover || '',
        })).filter(t => t.song_name);
        const ex = plMap.get(pid);
        if (!ex) {
          plMap.set(pid, { ...p, id: pid, name: isFav ? '我喜欢的音乐' : (p.name || '未命名歌单'), system: isFav, tracks: [...normTracks] });
        } else {
          const seen = new Set(ex.tracks.map(t => `${String(t.song_name).toLowerCase()}::${String(t.singers).split('/')[0].trim().toLowerCase()}`));
          for (const t of normTracks) {
            const k = `${String(t.song_name).toLowerCase()}::${String(t.singers).split('/')[0].trim().toLowerCase()}`;
            if (!seen.has(k)) { seen.add(k); ex.tracks.push(t); }
          }
        }
      }
    };
    ingest(local.playlists);
    ingest(remote.playlists);

    const histSeen = new Set();
    const history = [];
    for (const raw of [...(local.history || []), ...(remote.history || [])]) {
      if (!raw) continue;
      const sname = raw.song_name || raw.title || '';
      const sgr = raw.singers || raw.artist || '';
      if (!sname) continue;
      const k = `${String(sname).toLowerCase()}::${String(sgr).split('/')[0].trim().toLowerCase()}`;
      if (!histSeen.has(k)) {
        histSeen.add(k);
        history.push({ ...raw, song_name: sname, singers: sgr });
      }
      if (history.length >= 150) break;
    }

    const cmtMap = new Map();
    for (const rawC of [...(local.user_comments || []), ...(remote.user_comments || [])]) {
      const nc = normalizeJournalEntry(rawC);
      if (!nc) continue;
      const sig = nc.id || `${nc.song_name}::${nc.ts}::${nc.content.slice(0, 32)}`;
      if (!cmtMap.has(sig)) cmtMap.set(sig, nc);
    }
    const user_comments = [...cmtMap.values()].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 400);

    return { updated_at: Date.now(), playlists: [...plMap.values()], history, user_comments };
  }

  function getNativeBridge() {
    return (global.Capacitor && global.Capacitor.Plugins && (global.Capacitor.Plugins.AttuneNative || global.Capacitor.Plugins.LyraNative)) || null;
  }

  async function lanJsonRequest(url, opts = {}) {
    const nb = getNativeBridge();
    const method = (opts.method || 'GET').toUpperCase();
    const timeout = opts.timeout || 5000;
    if (nb && typeof nb.lanHttpRequest === 'function') {
      try {
        const res = await nb.lanHttpRequest({
          url,
          method,
          body: opts.body || null,
          timeout,
        });
        if (res && res.ok && res.text) {
          return JSON.parse(res.text);
        }
      } catch {}
    }
    return httpJson(url, opts);
  }

  async function probeAttuneHost(baseUrl, timeoutMs = 950) {
    const clean = String(baseUrl || '').replace(/\/+$/, '');
    const res = await lanJsonRequest(`${clean}/api/sync/lan`, { timeout: timeoutMs }).catch(() => null);
    if (res && (res.app === 'Attune' || res.lan_url)) {
      return {
        baseUrl: clean,
        hostname: res.hostname || 'Attune 电脑端',
        ip: res.lan_ip || '',
        shortCode: res.short_code || '',
        info: res,
      };
    }
    return null;
  }

  function parseQrOrRawLanInput(rawInput) {
    let raw = String(rawInput || '').trim();
    if (!raw) return '';
    // Extract http://ip:port from QR codes like "http://10.24.224.68:5050/?pair=1" or JSON payloads
    try {
      if (raw.startsWith('{')) {
        const j = JSON.parse(raw);
        raw = j.lan_url || j.baseUrl || j.url || raw;
      }
    } catch {}
    const urlMatch = raw.match(/https?:\/\/[0-9a-zA-Z.\-]+(?::\d{2,5})?/i);
    if (urlMatch) return urlMatch[0].replace(/\/+$/, '');
    return raw.replace(/\/+$/, '');
  }

  async function resolveLanBaseUrl(rawInput) {
    const raw = parseQrOrRawLanInput(rawInput);
    if (!raw) throw new Error('请输入电脑局域网地址、快连短码，或直接扫一扫电脑二维码');
    // Support 2-part short pairing code like "1.8" or "31.105" (also checks phone's own /16 prefix!)
    if (/^\d{1,3}\.\d{1,3}(:\d{2,5})?$/.test(raw)) {
      const [ab, customPort] = raw.split(':');
      const port = customPort || '5050';
      const candidates = [`http://192.168.${ab}:${port}`, `http://10.0.${ab}:${port}`, `http://172.16.${ab}:${port}`];
      const nb = getNativeBridge();
      if (nb && typeof nb.getAppInfo === 'function') {
        try {
          const info = await nb.getAppInfo();
          const oct = String((info && info.localIp) || '').split('.');
          if (oct.length === 4) {
            const sameNet = `http://${oct[0]}.${oct[1]}.${ab}:${port}`;
            if (!candidates.includes(sameNet)) candidates.unshift(sameNet);
          }
        } catch {}
      }
      const checks = await Promise.all(candidates.map(u => probeAttuneHost(u, 1500)));
      const hit = checks.find(Boolean);
      if (hit) return hit.baseUrl;
      return candidates[0];
    }
    let base = raw;
    if (!/^https?:\/\//i.test(base)) base = 'http://' + base;
    if (!/:\d{2,5}$/.test(base)) base += ':5050';
    return base;
  }

  async function discoverLanDesktops(savedHint = '') {
    const cleanHint = parseQrOrRawLanInput(savedHint);
    const nb = getNativeBridge();
    // Primary: Native Android UDP Broadcast (50505) + 48-thread real Wi-Fi subnet scanner (supports 10.x, 172.x, 192.168.x!)
    if (nb && typeof nb.discoverLanHosts === 'function') {
      try {
        const nativeRes = await nb.discoverLanHosts({ hint: cleanHint, port: 5050 });
        if (nativeRes && Array.isArray(nativeRes.hosts) && nativeRes.hosts.length > 0) {
          return {
            localIp: nativeRes.localIp || '',
            hosts: nativeRes.hosts,
          };
        }
      } catch {}
    }

    // Fallback (Browser / iOS): Probe savedHint + multi-subnet parallel wave scan
    const found = [];
    if (cleanHint) {
      try {
        const resolved = await resolveLanBaseUrl(cleanHint);
        const ok = await probeAttuneHost(resolved, 1100);
        if (ok) found.push(ok);
      } catch {}
    }
    if (found.length) return { localIp: '', hosts: found };

    const prefixes = ['192.168.1', '192.168.0', '192.168.31', '192.168.3', '192.168.2', '192.168.50', '192.168.124', '10.0.0', '172.20.10'];
    const m = String(cleanHint || '').match(/(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}/);
    if (m && !prefixes.includes(m[1])) prefixes.unshift(m[1]);

    const allHosts = [];
    for (let h = 1; h <= 254; h++) allHosts.push(h);

    for (const pref of prefixes.slice(0, 6)) {
      for (let i = 0; i < allHosts.length; i += 32) {
        const batch = allHosts.slice(i, i + 32).map(h => probeAttuneHost(`http://${pref}.${h}:5050`, 560));
        const resList = await Promise.all(batch);
        const hits = resList.filter(Boolean);
        if (hits.length) return { localIp: '', hosts: hits };
      }
    }
    return { localIp: '', hosts: [] };
  }

  async function discoverLanDesktop(savedHint = '') {
    const res = await discoverLanDesktops(savedHint);
    return (res && res.hosts && res.hosts[0]) || null;
  }

  async function syncWithLan({ lanUrl, localPayload }) {
    const base = await resolveLanBaseUrl(lanUrl);
    const res = await lanJsonRequest(`${base}/api/sync/lan-merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playlists: localPayload.playlists || [],
        history: localPayload.history || [],
        user_comments: localPayload.user_comments || [],
      }),
      timeout: 10000,
    });
    if (!res || !res.ok) throw new Error('无法连接电脑端 Attune，请确认两台设备在同一 Wi-Fi 下且电脑端已打开');
    return { baseUrl: base, nowPlaying: res.now_playing || null, merged: mergeSyncData(localPayload, res) };
  }

  async function handoffPullFromDesktop(lanUrl) {
    const base = await resolveLanBaseUrl(lanUrl);
    const res = await lanJsonRequest(`${base}/api/sync/handoff`, { timeout: 6000 });
    if (!res || !res.ok || !res.desktop_now_playing || !res.desktop_now_playing.track) {
      throw new Error('电脑端当前没有正在播放的歌曲');
    }
    return { baseUrl: base, handoff: res.desktop_now_playing };
  }

  async function handoffPushToDesktop({ lanUrl, track, positionSec = 0 }) {
    const base = await resolveLanBaseUrl(lanUrl);
    const res = await lanJsonRequest(`${base}/api/sync/handoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'mobile', track, position_sec: positionSec, playing: true }),
      timeout: 6000,
    });
    if (!res || !res.ok) throw new Error('推送到电脑播放失败');
    return { baseUrl: base, ok: true };
  }

  async function syncWithWebDav({ url, username, password, localPayload }) {
    let base = String(url || '').trim().replace(/\/+$/, '');
    if (!base) throw new Error('请输入 WebDAV 地址');
    const fileUrl = base.endsWith('.json') ? base : `${base}/attune-sync.json`;
    const auth = 'Basic ' + btoa(unescape(encodeURIComponent(`${username}:${password}`)));
    const headers = { Authorization: auth, 'Content-Type': 'application/json; charset=utf-8' };

    let remote = null;
    try {
      const getRes = await httpRequest(fileUrl, { method: 'GET', headers, timeout: 10000 });
      if (getRes.ok && getRes.text) {
        remote = getRes.json || JSON.parse(getRes.text);
      }
    } catch {}

    const merged = mergeSyncData(localPayload, remote);
    const putRes = await httpRequest(fileUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify(merged, null, 2),
      timeout: 12000,
    });
    if (!putRes.ok && putRes.status !== 201 && putRes.status !== 204) {
      throw new Error(`WebDAV 写入失败 (HTTP ${putRes.status})，请检查网盘地址与专用应用密码`);
    }
    return { merged };
  }

  async function syncWithGist({ token, gistId, localPayload }) {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    };
    let targetId = (gistId || '').trim();
    if (!targetId) {
      const list = await httpJson('https://api.github.com/gists?per_page=30', { headers, timeout: 10000 }).catch(() => []);
      const found = Array.isArray(list) && list.find(g => g.files && (g.files['attune-cloud-sync.json'] || g.files['attune-sync.json'] || g.files['lyra-sync.json']));
      if (found) targetId = found.id;
    }
    let remote = null;
    if (targetId) {
      try {
        const g = await httpJson(`https://api.github.com/gists/${encodeURIComponent(targetId)}`, { headers, timeout: 10000 });
        const gf = g && g.files;
        const raw = gf && ((gf['attune-cloud-sync.json'] && gf['attune-cloud-sync.json'].content) || (gf['attune-sync.json'] && gf['attune-sync.json'].content) || (gf['lyra-sync.json'] && gf['lyra-sync.json'].content));
        if (raw) remote = JSON.parse(raw);
      } catch {}
    }
    const merged = mergeSyncData(localPayload, remote);
    const body = JSON.stringify({
      description: 'Attune (知音) Cross-Device Sync Snapshot',
      public: false,
      files: { 'attune-cloud-sync.json': { content: JSON.stringify(merged, null, 2) } },
    });
    if (targetId) {
      await httpRequest(`https://api.github.com/gists/${encodeURIComponent(targetId)}`, { method: 'PATCH', headers, body, timeout: 12000 });
    } else {
      const created = await httpJson('https://api.github.com/gists', { method: 'POST', headers, body, timeout: 12000 });
      targetId = created.id || '';
    }
    return { gistId: targetId, merged };
  }

  // ---------------- 5-Platform Official Studio-First Search & Resolver ----------------
  async function unifiedSearch(keyword, mode = 'all') {
    const tasks = [];
    // QQ Music, NetEase, Kugou & Kuwo dominate; Migu backup only!
    if (mode === 'all' || mode === 'qq') tasks.push(searchQQDirect(keyword, 16).catch(() => []));
    if (mode === 'all' || mode === 'netease') tasks.push(searchNetEaseDirect(keyword, 16).catch(() => []));
    if (mode === 'all' || mode === 'kugou') tasks.push(searchKugouDirect(keyword, 12).catch(() => []));
    if (mode === 'all' || mode === 'kuwo') tasks.push(searchKuwo(keyword, 14).catch(() => []));
    if (mode === 'migu') tasks.push(searchMiguDirect(keyword, 16).catch(() => []));

    const batches = await Promise.all(tasks);
    const merged = [];
    const seen = new Map();
    for (const batch of batches) {
      for (const item of batch) {
        const key = normKey(item.song_name, item.singers);
        const ex = key && !key.startsWith('::') ? seen.get(key) : null;
        if (ex) {
          ex._alts = ex._alts || [{ ...ex }];
          if (!ex._alts.some(a => a.id === item.id)) ex._alts.push(item);
          if (!ex.qqMid && item.qqMid) { ex.qqMid = item.qqMid; ex.qqSongId = item.qqSongId; }
          if (!ex.neteaseId && item.neteaseId) ex.neteaseId = item.neteaseId;
          if (!ex.kugouHash && item.kugouHash) {
            ex.kugouHash = item.kugouHash;
            ex.kugou320Hash = item.kugou320Hash;
            ex.kugouSqHash = item.kugouSqHash;
          }
          if (!ex.rid && item.rid) ex.rid = item.rid;
          if (!ex.miguContentId && item.miguContentId) {
            ex.miguContentId = item.miguContentId;
            ex.miguCopyrightId = item.miguCopyrightId;
          }
          if (!ex.cover_url && item.cover_url) ex.cover_url = item.cover_url;
          if (!ex.duration_sec && item.duration_sec) { ex.duration_sec = item.duration_sec; ex.duration = item.duration; }
          if (ex.is_preview && !item.is_preview) {
            const alts = ex._alts, qqMid = ex.qqMid, qqSongId = ex.qqSongId, nid = ex.neteaseId, rid = ex.rid;
            const kgH = ex.kugouHash, kg320 = ex.kugou320Hash, kgSq = ex.kugouSqHash;
            Object.assign(ex, item);
            ex._alts = alts;
            if (qqMid && !ex.qqMid) { ex.qqMid = qqMid; ex.qqSongId = qqSongId; }
            if (nid && !ex.neteaseId) ex.neteaseId = nid;
            if (kgH && !ex.kugouHash) { ex.kugouHash = kgH; ex.kugou320Hash = kg320; ex.kugouSqHash = kgSq; }
            if (rid && !ex.rid) ex.rid = rid;
          }
        } else {
          item._alts = [{ ...item }];
          if (key && !key.startsWith('::')) seen.set(key, item);
          merged.push(item);
        }
      }
    }
    // Sort so Official Studio Releases on QQ / NetEase / Kugou / Kuwo lead, pushing Live / DJ / Cover down!
    merged.sort((a, b) => studioVersionScore(b, keyword) - studioVersionScore(a, keyword));
    return merged;
  }

  async function findTrackAlternatives(track) {
    if (!track || !track.song_name) return [];
    const cleanSong = String(track.song_name || '').replace(/[\(\[（【][^)\]）】]*[\)\]）】]/g, '').trim() || track.song_name;
    const primaryArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
    const q = `${cleanSong} ${primaryArtist}`.trim();
    const [qqHits, neHits, kgHits, kwHits] = await Promise.all([
      searchQQDirect(q, 5).catch(() => []),
      searchNetEaseDirect(q, 5).catch(() => []),
      searchKugouDirect(q, 5).catch(() => []),
      searchKuwo(q, 5).catch(() => []),
    ]);
    const raw = [];
    if (track.qqMid) raw.push({ ...track, id: `qq:${track.qqMid}`, source: 'qq', sourceLabel: 'QQ音乐' });
    if (track.neteaseId) raw.push({ ...track, id: `netease:${track.neteaseId}`, source: 'netease_direct', sourceLabel: '网易云' });
    if (track.kugouHash) raw.push({ ...track, id: `kugou:${track.kugouHash}`, source: 'kugou', sourceLabel: '酷狗' });
    if (track.rid) raw.push({ ...track, id: `kuwo:${track.rid}`, source: 'kuwo', sourceLabel: '酷我' });
    raw.push(...qqHits, ...neHits, ...kgHits, ...kwHits);
    const scored = [];
    const seen = new Set();
    for (const h of raw) {
      if (h.is_preview) continue;
      const sc = studioVersionScore(h, track.song_name, track.singers, track.duration_sec || 0);
      const vTag = versionTagOf(h, track.song_name);
      if (vTag === '正式原版' && sc < 72) continue;
      if (vTag !== '正式原版' && sc < 20) continue;
      const dk = `${h.source}::${h.qqMid || h.neteaseId || h.kugouHash || h.rid || h.id}`;
      if (seen.has(dk)) continue;
      seen.add(dk);
      const tiers = h.lossless
        ? ((h.source === 'qq' || h.source === 'kuwo') ? ['standard', 'high', 'lossless', 'hires'] : ['standard', 'high', 'lossless'])
        : ['standard', 'high'];
      scored.push({
        ...h,
        versionTag: vTag,
        availableTiers: tiers,
        qualityLabel: h.lossless ? ((h.source === 'qq' || h.source === 'kuwo') ? '无损 / Hi-Res' : '无损 FLAC') : '极高 320k',
        _sc: sc,
      });
    }
    if (!scored.length) {
      const mgHits = await searchMiguDirect(q, 3).catch(() => []);
      for (const h of mgHits) {
        const sc = studioVersionScore(h, track.song_name, track.singers, track.duration_sec || 0);
        if (sc >= 65) scored.push({ ...h, versionTag: versionTagOf(h, track.song_name), availableTiers: ['standard', 'high', 'lossless'], qualityLabel: h.lossless ? '无损 FLAC' : '极高 320k', _sc: sc });
      }
    }
    scored.sort((a, b) => b._sc - a._sc);
    return scored.slice(0, 12).map(({ _sc, ...rest }) => rest);
  }

  async function resolvePlayable(track, opts = {}) {
    const preferMp3 = Boolean(opts && opts.preferMp3);
    const quality = (opts && opts.quality) || 'high';
    const exactSource = Boolean(opts && opts.exactSource);

    const finalize = (r) => {
      if (!r) return null;
      if (!r.sourceLabel) {
        const m = { qq: 'QQ音乐', netease: '网易云', netease_direct: '网易云', netease_chart: '网易云', kugou: '酷狗', kuwo: '酷我', migu: '咪咕' };
        r.sourceLabel = m[r.source] || '在线';
      }
      return r;
    };

    // Stage 0: Explicit user-selected source/version (from Download Picker or Switch Source Modal)
    if (exactSource) {
      if (track.source === 'qq' && track.qqMid) { const r = await resolveQQStream(track.qqMid, quality); if (r) return finalize(r); }
      if ((track.source === 'netease_direct' || track.source === 'netease_chart') && track.neteaseId) { const r = await resolveNetEaseStream(track.neteaseId, quality); if (r) return finalize(r); }
      if (track.source === 'kugou' && track.kugouHash) { const r = await resolveKugouStream(track, quality); if (r) return finalize(r); }
      if (track.source === 'kuwo' && track.rid) { const r = await resolveKuwoStream(track.rid, preferMp3, quality); if (r) return finalize(r); }
      if ((track.source === 'migu' || track.source === 'migu_import') && track.miguContentId && track.miguCopyrightId) { const r = await resolveMiguStream(track, quality); if (r) return finalize(r); }
    }

    // Stage 1: Exact platform IDs already attached to track (100% playlist & search edition fidelity!)
    if (track.qqMid) {
      const r = await resolveQQStream(track.qqMid, quality);
      if (r) return finalize(r);
    }
    if (track.neteaseId) {
      const r = await resolveNetEaseStream(track.neteaseId, quality);
      if (r) return finalize(r);
    }
    if (track.kugouHash) {
      const r = await resolveKugouStream(track, quality);
      if (r) return finalize(r);
    }
    if (track.rid) {
      const r = await resolveKuwoStream(track.rid, preferMp3, quality);
      if (r) return finalize(r);
    }
    for (const alt of (track._alts || [])) {
      if (alt.qqMid && alt.qqMid !== track.qqMid) { const r = await resolveQQStream(alt.qqMid, quality); if (r) return finalize(r); }
      if (alt.neteaseId && alt.neteaseId !== track.neteaseId) { const r = await resolveNetEaseStream(alt.neteaseId, quality); if (r) return finalize(r); }
      if (alt.kugouHash && alt.kugouHash !== track.kugouHash) { const r = await resolveKugouStream(alt, quality); if (r) return finalize(r); }
      if (alt.rid && alt.rid !== track.rid) { const r = await resolveKuwoStream(alt.rid, preferMp3, quality); if (r) return finalize(r); }
    }

    // Stage 2: Cross-source Studio-Original-First search across QQ + NetEase + Kugou + Kuwo concurrently!
    const cleanSong = String(track.song_name || '').replace(/[\(\[（【][^)\]）】]*[\)\]）】]/g, '').trim() || track.song_name;
    const primaryArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
    const q = `${cleanSong} ${primaryArtist}`.trim();
    const [qqHits, neHits, kgHits, kwHits] = await Promise.all([
      searchQQDirect(q, 5).catch(() => []),
      searchNetEaseDirect(q, 5).catch(() => []),
      searchKugouDirect(q, 5).catch(() => []),
      searchKuwo(q, 5).catch(() => []),
    ]);
    const allMainCands = [...qqHits, ...neHits, ...kgHits, ...kwHits]
      .filter(h => !h.is_preview)
      .map(h => ({ h, sc: studioVersionScore(h, track.song_name, track.singers, track.duration_sec || 0) }))
      .filter(x => x.sc >= 75)
      .sort((a, b) => b.sc - a.sc);

    for (const { h } of allMainCands.slice(0, 6)) {
      let r = null;
      if (h.qqMid) r = await resolveQQStream(h.qqMid, quality);
      else if (h.neteaseId) r = await resolveNetEaseStream(h.neteaseId, quality);
      else if (h.kugouHash) r = await resolveKugouStream(h, quality);
      else if (h.rid) r = await resolveKuwoStream(h.rid, preferMp3, quality);
      if (r) {
        if (!track.cover_url && h.cover_url) track.cover_url = h.cover_url;
        if (h.qqMid && !track.qqMid) track.qqMid = h.qqMid;
        if (h.neteaseId && !track.neteaseId) track.neteaseId = h.neteaseId;
        if (h.kugouHash && !track.kugouHash) track.kugouHash = h.kugouHash;
        if (h.rid && !track.rid) track.rid = h.rid;
        return finalize(r);
      }
    }

    // Stage 3: LAST-RESORT BACKUP ONLY — Migu Direct (strictly gated by studioVersionScore >= 72!)
    if (track.miguContentId && track.miguCopyrightId) {
      const r = await resolveMiguStream(track, quality);
      if (r) return finalize(r);
    }
    const miguHits = await searchMiguDirect(q, 4).catch(() => []);
    const validMigu = miguHits
      .filter(h => !h.is_preview)
      .map(h => ({ h, sc: studioVersionScore(h, track.song_name, track.singers, track.duration_sec || 0) }))
      .filter(x => x.sc >= 72)
      .sort((a, b) => b.sc - a.sc);
    for (const { h } of validMigu.slice(0, 2)) {
      const r = await resolveMiguStream(h, quality);
      if (r) return finalize(r);
    }
    throw new Error('暂未匹配到正式原版可播音源，请尝试换源或稍后重试');
  }

  // ---------------- CORS-free Native Audio Blob Fetch ----------------
  async function fetchAudioBlobUrl(url) {
    const native = global.Capacitor && global.Capacitor.Plugins && (global.Capacitor.Plugins.AttuneNative || global.Capacitor.Plugins.LyraNative);
    if (native && typeof native.fetchAudioBase64 === 'function') {
      const res = await native.fetchAudioBase64({ url });
      if (res && res.ok && res.base64) return base64ToBlobUrl(res.base64, res.mime || 'audio/mpeg');
    }
    const capHttp = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp;
    if (capHttp && typeof capHttp.request === 'function') {
      const res = await capHttp.request({
        url, method: 'GET', headers: { 'User-Agent': UA_MOBILE },
        connectTimeout: 9000, readTimeout: 20000, responseType: 'blob',
      });
      if (res && res.status >= 200 && res.status < 300 && typeof res.data === 'string' && res.data.length > 256) {
        const mime = (res.headers && (res.headers['content-type'] || res.headers['Content-Type'])) || 'audio/mpeg';
        return base64ToBlobUrl(res.data, String(mime).split(';')[0].trim());
      }
    }
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) throw new Error('Audio fetch failed');
    return URL.createObjectURL(await r.blob());
  }

  function base64ToBlobUrl(b64, mime = 'audio/mpeg') {
    const clean = String(b64).replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  }

  // ---------------- Update Checker ----------------
  function parseSemver(ver) {
    const nums = String(ver || '').replace(/^v/i, '').match(/\d+/g);
    return nums ? nums.slice(0, 3).map(Number) : [0, 0, 0];
  }
  function isNewerVersion(latest, current) {
    const a = parseSemver(latest), b = parseSemver(current);
    for (let i = 0; i < 3; i++) {
      if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
    }
    return false;
  }

  async function checkAppUpdate(currentVersion = '3.5.0') {
    const repo = 'FuerYang0624/Attune';
    const isAndroid = /android/i.test(navigator.userAgent || '');
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    const releaseBase = `https://github.com/${repo}/releases`;
    let latestTag = '', latestVersion = '', releaseUrl = `${releaseBase}/latest`, notes = '';
    let downloadUrls = [];

    // Query real-time sources concurrently & pick the HIGHEST SemVer so stale CDNs never shadow new releases!
    const ts = Date.now();
    const probes = [
      // Real-time China proxy raw manifest
      httpJson(`https://gh-proxy.com/https://raw.githubusercontent.com/${repo}/main/version.json?t=${ts}`, { timeout: 5000 }).catch(() => null),
      // Real-time GitHub raw manifest
      httpJson(`https://raw.githubusercontent.com/${repo}/main/version.json?t=${ts}`, { timeout: 5000 }).catch(() => null),
      // GitHub Releases API
      httpJson(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, timeout: 5500 }).catch(() => null),
      // GitHub releases HTML fallback
      httpRequest(`${releaseBase}/latest`, { timeout: 5500 }).catch(() => null),
      // jsDelivr fallback (China zero-VPN)
      httpJson(`https://cdn.jsdelivr.net/gh/${repo}@main/version.json?t=${ts}`, { timeout: 5000 }).catch(() => null),
    ];
    const results = await Promise.all(probes);
    const consider = (ver, tag, url, note, dlList) => {
      const cleanV = String(ver || '').replace(/^v/i, '').trim();
      if (!cleanV || !/^\d+\.\d+/.test(cleanV)) return;
      if (!latestVersion || isNewerVersion(cleanV, latestVersion) || (cleanV === latestVersion && !notes && note)) {
        latestVersion = cleanV;
        latestTag = String(tag || ('v' + cleanV));
        releaseUrl = url || `${releaseBase}/tag/${latestTag}`;
        if (note) notes = String(note).trim();
        if (Array.isArray(dlList) && dlList.length) downloadUrls = dlList.filter(Boolean);
      }
    };
    for (const r of results) {
      if (!r) continue;
      if (r.version) {
        const list = isAndroid ? r.apk_urls : (isIOS ? r.ipa_urls : []);
        consider(r.version, r.tag, r.release_url, r.notes, list);
      } else if (r.tag_name) {
        const list = [];
        for (const a of (Array.isArray(r.assets) ? r.assets : [])) {
          const nm = String(a.name || '').toLowerCase();
          if (isAndroid && nm.endsWith('.apk') && a.browser_download_url) {
            list.push(`https://gh-proxy.com/${a.browser_download_url}`, `https://ghfast.top/${a.browser_download_url}`, a.browser_download_url);
          } else if (isIOS && nm.endsWith('.ipa') && a.browser_download_url) {
            list.push(`https://gh-proxy.com/${a.browser_download_url}`, a.browser_download_url);
          }
        }
        consider(r.tag_name, r.tag_name, r.html_url, r.body, list);
      } else if (r.text) {
        const m = String(r.text).match(/\/FuerYang0624\/Attune\/releases\/tag\/(v[\d.]+)/);
        if (m && m[1]) consider(m[1], m[1], `${releaseBase}/tag/${m[1]}`, '', []);
      }
    }

    if (!latestVersion) {
      return { ok: false, hasUpdate: false, currentVersion, latestVersion: currentVersion, releaseUrl, downloadUrl: releaseUrl, downloadUrls: [] };
    }
    if (!downloadUrls.length) {
      const fname = isAndroid ? 'Attune-Android.apk' : (isIOS ? 'Attune-iOS-Unsigned.ipa' : '');
      if (fname) {
        const direct = `${releaseBase}/download/${latestTag || ('v' + latestVersion)}/${fname}`;
        downloadUrls = [`https://gh-proxy.com/${direct}`, `https://ghfast.top/${direct}`, direct];
      }
    }
    const downloadUrl = downloadUrls[0] || releaseUrl;
    return {
      ok: true,
      hasUpdate: isNewerVersion(latestVersion, currentVersion),
      currentVersion,
      latestVersion,
      latestTag: latestTag || ('v' + latestVersion),
      releaseUrl,
      downloadUrl,
      downloadUrls,
      notes: notes.slice(0, 300),
    };
  }

  const _T2S_TRAD = '愛罷寶報備貝輩筆畢邊變標別賓濱補布財參殘燦蒼倉層產長嘗償廠暢車徹塵陳稱撐成誠承程遲齒衝蟲寵籌處觸傳創春詞辭從聰錯達帶單擔膽當黨島禱導道得燈鄧敵點電疊東動棟獨讀賭度斷對隊頓奪鵝額惡兒爾發罰法繁反範飯訪飛費紛墳奮風瘋鋒逢鳳佛夫膚無撫輔復負婦該蓋趕幹剛鋼綱港高告歌閣個給根跟更工鞏貢溝構購夠關觀館貫廣歸規龜國過還海害漢號合賀黑痕很橫紅宏鴻候後厚呼忽胡壺湖護花華畫話懷壞歡環還緩換喚黃慌揮輝回毀匯會繪昏婚渾魂活火獲貨機積擊基激及極集籍幾己計記紀際繼家價駕間艱監堅兼檢簡見件建劍漸江將講獎降交驕膠焦覺節結潔解界借戒屆緊錦進近盡勁經莖驚晶睛精井景敬靜鏡競淨糾究九酒舊救就居局舉劇據距聚捲決絕覺軍君均開凱看康抗考靠科顆殼課刻客肯空孔控口苦庫誇塊快寬款況虧窺歸擴闊來蘭藍攔籃覽懶爛浪撈勞老樂雷類冷離梨黎禮李裏裡理力歷立麗勵利例連聯憐廉臉練煉戀涼良梁兩亮量療聊遼烈獵鄰林臨靈嶺領令另留流劉龍樓漏盧爐魯陸錄路旅履律慮綠輪論羅邏落媽麻馬嗎碼買賣麥滿漫忙盲貓毛矛茅沒枚梅每美門悶們夢迷謎米密秘免勉面苗描廟滅民敏名明鳴命摸模魔抹末莫墨謀母木目拿哪那納乃奶男難腦鬧內嫩能尼泥你逆年念娘鳥尿捏您寧凝牛扭農濃弄奴努怒暖挪諾哦歐偶怕拍排牌派攀盤判盼旁胖拋跑泡賠陪配佩噴盆朋棚蓬碰批披皮疲脾匹屁偏片騙飄漂票拼貧頻品平評憑屏瓶坡潑頗婆破撲鋪葡蒲樸普七妻棲期欺漆齊其奇祈棋旗企豈啟起氣棄汽泣契器恰千遷簽謙鉛前錢潛淺遣欠歉槍腔強牆搶悄敲橋喬巧切茄且竊親侵欽芹琴禽勤青輕傾清情晴請慶窮秋丘邱求球區驅屈軀趨曲取去趣圈全權泉拳勸缺卻確群然染讓饒擾繞熱人仁忍認任扔仍日榮融容溶絨柔肉如儒乳入軟銳瑞潤若弱撒灑塞賽三傘散桑嗓喪掃嫂色森僧殺沙紗傻啥曬山刪衫閃陝善扇傷商賞上尚燒稍少哨紹奢蛇捨設社射涉攝申伸身深神審嬸腎甚滲慎升生聲牲勝繩省聖盛剩失師詩施濕獅十石時實拾食蝕史使始駛士氏世市示式事侍勢視試飾室適收手守首壽受獸售授瘦書殊叔舒疏輸蔬熟暑鼠屬術述樹豎數刷耍衰摔甩帥雙霜爽誰水睡順說絲司私思斯斯死四寺似飼送松宋頌搜艘蘇俗素速宿訴肅酸蒜算雖隨歲碎穗孫損筍縮所索鎖他它她踏塔台抬太態泰貪攤灘癱壇談痰潭譚坦毯嘆炭探湯唐堂塘糖躺趟掏逃桃陶淘討套特疼騰譽梯踢提題蹄體替天添田甜填挑條跳貼鐵廳聽庭停亭挺艇通同桐銅童統桶痛偷頭投透突圖徒塗途屠土吐兔團推腿退吞屯托拖脫駝妥拓唾挖蛙瓦娃歪外彎灣玩頑晚碗萬灣汪亡王網往忘旺望危威微為違圍唯惟維偉偽尾緯衛未位味畏胃喂魏溫文聞紋穩問翁窩我臥握烏污屋無吳吾五午武舞務物誤悟霧西希昔析息悉惜稀溪膝習席襲洗喜戲細蝦瞎峽狹下夏嚇仙先纖掀鮮閒弦賢咸銜嫌顯險縣現線限憲陷獻鄉相香箱湘詳祥想響享項巷橡像向象蕭銷消宵小曉孝校笑效協邪脅斜諧鞋寫泄瀉謝屑薪芯欣辛新心信興星猩刑行形型醒姓性幸凶兄胸雄熊休修羞朽秀繡袖銹虛需許序敘緒續宣懸旋選學雪血尋巡詢循訓訊迅遜壓呀鴉鴨牙芽崖啞雅亞煙淹延嚴言岩沿炎研鹽顏掩眼演厭宴艷驗焰雁燕央揚羊陽楊洋仰養氧樣邀腰搖遙窯謠咬藥要耀爺也冶野業葉頁夜液一依衣醫儀遺疑宜姨移已以椅蟻義億憶藝議亦異役譯易疫益誼意毅翼因陰音銀吟飲引隱印應英鷹迎盈營螢影映硬擁庸永詠泳勇湧用優憂幽悠尤猶郵油游友有又右幼誘魚愚娛漁余於與宇羽雨語玉郁育浴預域欲喻遇御愈譽冤元園員圓原源緣遠願院約月岳悅閱雲勻允運蘊韻雜災栽宰載再在咱暫贊髒葬遭糟早棗澡藻灶造燥躁則責擇澤賊怎增曾贈扎渣閘眨榨炸摘宅窄債寨沾粘展占戰站張章掌漲丈帳賬障招找沼召兆趙照罩遮折哲者這浙針偵珍真診枕陣振鎮震爭征掙睜整正證政鄭症之支汁芝枝知織脂肢職植殖值執止只旨址紙指趾至志制質治致智置中忠終鐘衷腫種仲眾重舟州洲周洲軸肘帚宙皺驟朱珠株諸豬竹燭逐主煮屬住助注駐柱祝著築鑄抓爪專磚轉賺莊裝妝壯狀撞追准捉桌濁啄著仔姿資滋紫子字自宗綜總縱走奏租足族阻組祖鑽嘴最罪醉尊遵昨左作坐座做';
  const _T2S_SIMP = '爱罢宝报备贝辈笔毕边变标别宾滨补布财参残灿苍仓层产长尝偿厂畅车彻尘陈称撑成诚承程迟齿冲虫宠筹处触传创春词辞从聪错达带单担胆当党岛祷导道得灯邓敌点电叠东动栋独读赌度断对队顿夺鹅额恶儿尔发罚法繁反范饭访飞费纷坟奋风疯锋逢凤佛夫肤无抚辅复负妇该盖赶干刚钢纲港高告歌阁个给根跟更工巩贡沟构购够关观馆贯广归规龟国过还海害汉号合贺黑痕很横红宏鸿候后厚呼忽胡壶湖护花华画话怀坏欢环还缓换唤黄慌挥辉回毁汇会绘昏婚浑魂活火获货机积击基激及极集籍几己计记纪际继家价驾间艰监坚兼检简见件建剑渐江将讲奖降交骄胶焦觉节结洁解界借戒届紧锦进近尽劲经茎惊晶睛精井景敬静镜竞净纠究九酒旧救就居局举剧据距聚卷决绝觉军君均开凯看康抗考靠科颗壳课刻客肯空孔控口苦库夸块快宽款况亏窥归扩阔来兰蓝拦篮览懒烂浪捞劳老乐雷类冷离梨黎礼李里里理力历立丽励利例连联怜廉脸练炼恋凉良梁两亮量疗聊辽烈猎邻林临灵岭领令另留流刘龙楼漏卢炉鲁陆录路旅履律虑绿轮论罗逻落妈麻马吗码买卖麦满漫忙盲猫毛矛茅没枚梅每美门闷们梦迷谜米密秘免勉面苗描庙灭民敏名明鸣命摸模魔抹末莫墨谋母木目拿哪那纳乃奶男难脑闹内嫩能尼泥你逆年念娘鸟尿捏您宁凝牛扭农浓弄奴努怒暖挪诺哦欧偶怕拍排牌派攀盘判盼旁胖抛跑泡赔陪配佩喷盆朋棚蓬碰批披皮疲脾匹屁偏片骗飘漂票拼贫频品平评凭屏瓶坡泼颇婆破扑铺葡蒲朴普七妻栖期欺漆齐其奇祈棋旗企岂启起气弃汽泣契器恰千迁签谦铅前钱潜浅遣欠歉枪腔强墙抢悄敲桥乔巧切茄且窃亲侵钦芹琴禽勤青轻倾清情晴请庆穷秋丘邱求球区驱屈躯趋曲取去趣圈全权泉拳劝缺却确群然染让饶扰绕热人仁忍认任扔仍日荣融容溶绒柔肉如儒乳入软锐瑞润若弱撒洒塞赛三伞散桑嗓丧扫嫂色森僧杀沙纱傻啥晒山删衫闪陕善扇伤商赏上尚烧稍少哨绍奢蛇舍设社射涉摄申伸身深神审婶肾甚渗慎升生声牲胜绳省圣盛剩失师诗施湿狮十石时实拾食蚀史使始驶士氏世市示式事侍势视试饰室适收手守首寿受兽售授瘦书殊叔舒疏输蔬熟暑鼠属术述树竖数刷耍衰摔甩帅双霜爽谁水睡顺说丝司私思斯斯死四寺似饲送松宋颂搜艘苏俗素速宿诉肃酸蒜算虽随岁碎穗孙损笋缩所索锁他它她踏塔台抬太态泰贪摊滩瘫坛谈痰潭谭坦毯叹炭探汤唐堂塘糖躺趟掏逃桃陶淘讨套特疼腾誉梯踢提题蹄体替天添田甜填挑条跳贴铁厅听庭停亭挺艇通同桐铜童统桶痛偷头投透突图徒涂途屠土吐兔团推腿退吞屯托拖脱驼妥拓唾挖蛙瓦娃歪外弯湾玩顽晚碗万湾汪亡王网往忘旺望危威微为违围唯惟维伟伪尾纬卫未位味畏胃喂魏温文闻纹稳问翁窝我卧握乌污屋无吴吾五午武舞务物误悟雾西希昔析息悉惜稀溪膝习席袭洗喜戏细虾瞎峡狭下夏吓仙先纤掀鲜闲弦贤咸衔嫌显险县现线限宪陷献乡相香箱湘详祥想响享项巷橡像向象萧销消宵小晓孝校笑效协邪胁斜谐鞋写泄泻谢屑薪芯欣辛新心信兴星猩刑行形型醒姓性幸凶兄胸雄熊休修羞朽秀绣袖锈虚需许序叙绪续宣悬旋选学雪血寻巡询循训讯迅逊压呀鸦鸭牙芽崖哑雅亚烟淹延严言岩沿炎研盐颜掩眼演厌宴艳验焰雁燕央扬羊阳杨洋仰养氧样邀腰摇遥窑谣咬药要耀爷也冶野业叶页夜液一依衣医仪遗疑宜姨移已以椅蚁义亿忆艺议亦异役译易疫益谊意毅翼因阴音银吟饮引隐印应英鹰迎盈营萤影映硬拥庸永咏泳勇涌用优忧幽悠尤犹邮油游友有又右幼诱鱼愚娱渔余于与宇羽雨语玉郁育浴预域欲喻遇御愈誉冤元园员圆原源缘远愿院约月岳悦阅云匀允运蕴韵杂灾栽宰载再在咱暂赞脏葬遭糟早枣澡藻灶造燥躁则责择泽贼怎增曾赠扎渣闸眨榨炸摘宅窄债寨沾粘展占战站张章掌涨丈帐账障招找沼召兆赵照罩遮折哲者这浙针侦珍真诊枕阵振镇震争征挣睁整正证政郑症之支汁芝枝知织脂肢职植殖值执止只旨址纸指趾至志制质治致智置中忠终钟衷肿种仲众重舟州洲周洲轴肘帚宙皱骤朱珠株诸猪竹烛逐主煮属住助注驻柱祝着筑铸抓爪专砖转赚庄装妆壮状撞追准捉桌浊啄着仔姿资滋紫子字自宗综总纵走奏租足族阻组祖钻嘴最罪醉尊遵昨左作坐座做';
  const _T2S_MAP = {};
  for (let i = 0; i < Math.min(_T2S_TRAD.length, _T2S_SIMP.length); i++) {
    if (_T2S_TRAD[i] !== _T2S_SIMP[i]) _T2S_MAP[_T2S_TRAD[i]] = _T2S_SIMP[i];
  }
  function toSimplifiedZh(str) {
    return String(str || '').replace(/[^\x00-\x7F]/g, ch => _T2S_MAP[ch] || ch);
  }

  function parseLRC(lrcText, tlyricText = '') {
    const WATERMARK = /^(@migu\s*music@|migu\s*music|qq音乐|酷我音乐|酷狗音乐|网易云音乐)$/i;
    const parseOne = (txt) => {
      const out = [];
      let offSec = 0;
      for (const raw of String(txt || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        const om = line.match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
        if (om) { offSec = Number(om[1]) / 1000; continue; }
        const times = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
        const content = toSimplifiedZh(line.replace(/\[[^\]]*\]/g, '').trim());
        if (!content || !times.length || WATERMARK.test(content)) continue;
        for (const m of times) {
          const ms = m[3] ? Number('0.' + m[3]) : 0;
          out.push({ t: Math.max(0, Number(m[1]) * 60 + Number(m[2]) + ms - offSec), text: content, sub: '' });
        }
      }
      out.sort((a, b) => a.t - b.t);
      return out;
    };
    const main = parseOne(lrcText);
    const trans = parseOne(tlyricText);
    if (trans.length) {
      for (const tr of trans) {
        const hit = main.find(l => Math.abs(l.t - tr.t) <= 0.25 && !l.sub && l.text !== tr.text);
        if (hit) hit.sub = tr.text;
      }
    }
    return main;
  }

  const exportedEngine = {
    NETEASE_CHARTS,
    SCENE_RADIOS,
    POPULAR_PLAYLISTS,
    BUILTIN_WALLPAPERS,
    fetchHourlyQuote,
    buildPersonalizedTop100,
    browseMobilePlaza,
    getCuratedTimeSlot,
    getRankedCuratedPlaylists,
    resolveCuratedPlaylist,
    kuwoEncryptQuery,
    unifiedSearch,
    searchQQDirect,
    resolveQQStream,
    resolveNetEaseStream,
    searchKugouDirect,
    resolveKugouStream,
    findTrackAlternatives,
    searchMiguDirect,
    resolveMiguStream,
    searchKuwo,
    searchNetEaseDirect,
    resolvePlayable,
    fetchNetEasePlaylist,
    fetchQQPlaylist,
    fetchMiguPlaylist,
    fetchDeezerPlaylist,
    fetchQishuiPlaylist,
    importAnyPlaylist,
    fetchNetEaseLyrics,
    fetchNetEaseComments,
    fetchQQComments,
    fetchAllComments,
    parseLRC,
    fmtSec,
    cleanAlbum,
    syncWithLan,
    discoverLanDesktop,
    discoverLanDesktops,
    parseQrOrRawLanInput,
    handoffPullFromDesktop,
    handoffPushToDesktop,
    syncWithWebDav,
    syncWithGist,
    checkAppUpdate,
  };
  global.AttuneEngine = exportedEngine;
  global.LyraEngine = exportedEngine;
})(typeof window !== 'undefined' ? window : globalThis);
