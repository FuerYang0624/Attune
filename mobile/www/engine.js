'use strict';

/* ==========================================================================
   Attune · 知音 Mobile Standalone Engine (Zero-Server Native Android & iOS)
   - Direct phone lookups, open catalogues and optional paired desktop sources
   - Strict Artist-Alias & Anti-Cover Shield (Zero Wrong-Song / Cover Impostors)
   - Full 300–500+ Song Playlist Import (QQ 30-Step / NetEase 100-Chunk / Qishui)
   - Multi-Platform Aggregated Comments + Exact-ID Instant Synced Lyrics
   ========================================================================== */

(function (global) {
  const hub = global.AttuneHub;
  const UA_MOBILE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  const UA_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  // ---------------- Native CapacitorHttp / fetch unified helper ----------------
  // QQ's legacy playlist servers default to GB2312 even for JSON. Capacitor
  // decodes "text" as UTF-8 on both platforms, irreversibly dropping bytes.
  // Request bytes only for these endpoints. application/json may already be
  // parsed by Capacitor, while arraybuffer on Android/iOS arrives as Base64.
  function playlistText(data) {
    if (typeof data === 'string') {
      if (/^\s*[\[{]/.test(data)) return data;
      const binary = atob(data);
      data = Uint8Array.from(binary, c => c.charCodeAt(0));
    }
    try { return new TextDecoder('utf-8', {fatal:true}).decode(data); }
    catch {
      // Some responses end a long introduction halfway through a multibyte
      // character. Judge encodings by the visible fields, not by that unused
      // introduction. A bad card must not hide every other result.
      const utf=new TextDecoder('utf-8').decode(data);
      const readable=text=>{
        try {
          return JSON.parse(text).data.list.filter(row=>row?.dissname &&
            !/\uFFFD/.test(row.dissname)).length;
        } catch { return -1; }
      };
      const gb=new TextDecoder('gb18030').decode(data);
      return readable(gb)>readable(utf) ? gb : utf;
    }
  }
  async function httpRequest(url, opts = {}) {
    if (opts.signal?.aborted) throw new DOMException('已取消','AbortError');
    const method = (opts.method || 'GET').toUpperCase();
    const headers = { 'User-Agent': opts.ua || UA_MOBILE, ...(opts.headers || {}) };
    const capHttp = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp;
    if (capHttp && typeof capHttp.request === 'function') {
      const task = capHttp.request({
        url,
        method,
        headers,
        data: opts.body,
        connectTimeout: opts.timeout || 10000,
        readTimeout: opts.timeout || 14000,
        responseType: opts.qqPlaza ? 'arraybuffer' : opts.responseType || 'text',
        ...(opts.publicLookup ? {disableRedirects:true,webFetchExtra:{credentials:'omit'}} : {}),
      });
      // Socket timeouts don't always cover DNS, redirects and bridge queues.
      // Give idempotent lookups an end-to-end bound, never replay a write.
      const res = method === 'GET' && opts.timeout ? await withBudget(task, opts.timeout, null) : await task;
      if (!res) throw new Error('timeout');
      const bytes = opts.qqPlaza && res.status===200 && (typeof res.data==='string' ||
        res.data instanceof ArrayBuffer || ArrayBuffer.isView(res.data));
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        url: res.url || url,
        headers: res.headers || {},
        text: bytes ? playlistText(res.data) : typeof res.data === 'string' ? res.data : JSON.stringify(res.data),
        json: !bytes && typeof res.data === 'object' && res.data !== null ? res.data : null,
      };
    }
    const ctrl = new AbortController();
    const cancel = () => ctrl.abort();
    opts.signal?.addEventListener('abort',cancel,{once:true});
    const tid = setTimeout(cancel, opts.timeout || 14000);
    try {
      const r = await fetch(url, { method, headers, body: opts.body, signal: ctrl.signal,
        ...(opts.publicLookup ? {credentials:'omit',redirect:'error'} : {redirect:'follow'}) });
      const text = opts.qqPlaza && r.ok ? playlistText(await r.arrayBuffer()) : await r.text();
      return { ok: r.ok, status: r.status, url: r.url || url, headers: {}, text, json: null };
    } finally {
      clearTimeout(tid);
      opts.signal?.removeEventListener('abort',cancel);
    }
  }

  async function httpJson(url, opts = {}) {
    const res = await httpRequest(url, opts);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (opts.preciseIds && res.text && hub?.preciseJson) return hub.preciseJson(res.text);
    if (res.json) return res.json;
    return JSON.parse(res.text);
  }

  // Send a second public catalogue request only when the first endpoint has
  // failed, returned no data or stalled. Avoid waiting for a slow losing host.
  async function firstBatch(primary, fallback, delay = 650) {
    const load = async (fn, id) => {
      try { return {id,rows:await fn()}; } catch (error) { return {id,error}; }
    };
    const a = load(primary,0);
    const early = await withBudget(a,delay,null);
    if (early?.rows?.length) return early.rows;
    const b = load(fallback,1);
    const first = await Promise.race([a,b]);
    if (first.rows?.length) return first.rows;
    const other = await (first.id ? a : b);
    if (other.rows) return other.rows;
    if (first.rows) return first.rows;
    throw other.error || first.error || Error('invalid response');
  }

  // Render useful results without synchronising the page to the slowest
  // provider. Keep the input order, and never update the caller's snapshot
  // with an old request after it has returned.
  function collectBatches(tasks, minimum, graceMs, budgetMs) {
    return new Promise(resolve => {
      const out = tasks.map(() => []);
      let remaining = tasks.length, count = 0, deadline, grace, done = false;
      const finish = () => {
        done = true;
        clearTimeout(deadline);
        clearTimeout(grace);
        resolve(out);
      };
      if (!remaining) return finish();
      deadline = setTimeout(finish,budgetMs);
      tasks.forEach((task,i) => Promise.resolve(task).catch(() => []).then(rows => {
        if (done) return;
        out[i] = rows || [];
        count += out[i].length;
        if (--remaining === 0) finish();
        else if (count >= minimum && !grace) grace = setTimeout(finish,graceMs);
      }));
    });
  }

  function networkReason(error) {
    const msg = String(error?.message || error || '');
    if (/unknownhost|resolve host|not resolved|getaddrinfo|dns/i.test(msg)) return '域名解析失败';
    if (/certificate|certpath|ssl|tls|trust anchor/i.test(msg)) return '证书或安全连接异常';
    if (/timeout|timed out|abort/i.test(msg)) return '超时';
    if (error?.code==='RESTRICTED' || /HTTP (401|403|429)/.test(msg)) return '平台限制访问';
    if (/failed to connect|network|unreachable|connection|failed to fetch/i.test(msg)) return '连接失败';
    return '接口异常';
  }

  // Invoked by the settings button only. No user input, audio request,
  // cookies supplied by the UI or persisted host ranking.
  async function checkConnectivity() {
    const query = (url, Referer) => httpJson(url, {publicLookup:true,timeout:3500,headers:{Referer},ua:UA_DESKTOP});
    const qqStatus = {fallback:false};
    const checks = [
      ['网易云搜索',searchNetEaseDirect],['QQ 音乐搜索',()=>searchQQDirect('test',1,1,true,qqStatus),qqStatus],
      ['酷狗搜索',searchKugouDirect],['酷我搜索',searchKuwo],
      ['首屏热榜',()=>fetchNetEasePlaylist('3778678',1).then(r=>r.tracks)],
      ['备用热榜',()=>query('https://mobiles.kugou.com/api/v3/rank/song?rankid=8888&page=1&pagesize=1&plat=2&version=9108',
        'https://www.kugou.com/').then(d=>d?.data?.info || [])],
      ['网易云评论',()=>query('https://music.163.com/api/v1/resource/comments/R_SO_4_186016?limit=1&offset=0',
        'https://music.163.com/').then(d=>d?.comments || [])],
      ['QQ 音乐评论',()=>query('https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg?biztype=1&topid=97773&cmd=8&pagenum=0&pagesize=1&format=json',
        'https://y.qq.com/').then(d=>d?.comment?.commentlist || [])],
      // The literal word "test" returns a successful empty Migu envelope.
      ['咪咕搜索',()=>searchMiguDirect('春天',1)],
      ['Apple Music 目录',()=>publicDirectory('test','apple',1)],
      ['Deezer 目录',()=>publicDirectory('test','deezer',1)],
    ];
    return Promise.all(checks.map(async ([label,lookup,details]) => {
      const start = Date.now();
      let reason = '';
      try {
        const rows = await withBudget(lookup('test',1,1,true),4500,null);
        if (!rows) reason = '超时';
        else if (!rows.length) reason = '接口未返回结果';
      } catch (error) { reason = networkReason(error); }
      return {label,ok:!reason,ms:Date.now()-start,reason,...details};
    }));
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
    '隊队','現现','電电','視视','劇剧','題题','畫画','戲戏','錄录','調调','師师','學学','詩诗','陸陆','龍龙','澤泽','爾尔',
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
    return `${n(title)}::${n(global.AttunePlayback?.leadArtist(artist) ?? String(artist || '').split(/[\/,&、，]/)[0])}`;
  }

  // ---------------- Studio-Original-First Ranking (5 Mainstream Platforms Dominate!) ----------------
  const LIVE_RE = /(\blive\b|现场|演唱会|音乐节|声生不息|天赐的声音|我是歌手|歌手20|跨年|晚会|综艺|合唱版|unplugged|巡回|巡演)/i;
  const ALT_VER_RE = /(\bdj\b|remix|串烧|加速|降调|0\.8x|1\.2x|0\.9x|1\.1x|慢摇|弹唱|吉他版|钢琴版|纯音乐|伴奏|消音|翻唱|\bcover\b|原唱|致敬|模仿|试听|改编|饭制|铃声|彩铃|片段|高潮版|电音|舞曲|女声版|男声版|烟嗓|童声|八音盒|唢呐|古筝|二胡)/i;
  // Album names often describe a chart, programme or compilation. Require
  // an explicit performance/version credit before treating one as an edit.
  const LIVE_ALBUM = /\blive\b|现场|演唱会|音乐节|unplugged|巡回|巡演/i;
  const ALT_ALBUM = /\bdj\b|remix|混音|串烧|加速|降调|伴奏|纯音乐|翻唱|\bcover\b|改编版|女声版|男声版|钢琴版|吉他版|消音|铃声|彩铃|试听|片段/i;

  const ARTIST_ALIAS_GROUPS = [
    ['周杰伦', 'jaychou', 'jay'], ['林俊杰', 'jjlin', 'jj'], ['陈奕迅', 'easonchan', 'eason'],
    ['陶喆', 'davidtao'], ['王力宏', 'leehomwang', 'wangleehom', 'leehom'], ['邓紫棋', 'gem', 'gem邓紫棋', '邓紫棋gem'],
    ['张学友', 'jackycheung'], ['刘德华', 'andylau'], ['王菲', 'fayewong'],
    ['张国荣', 'lesliecheung'], ['梅艳芳', 'anitamui'], ['孙燕姿', 'stefaniesun'],
    ['蔡依林', 'jolintsai', 'jolin'], ['五月天', 'mayday'], ['苏打绿', 'sodagreen', '鱼丁糸'],
    ['张惠妹', 'amei', '阿密特'], ['梁静茹', 'fishleong'], ['莫文蔚', 'karenmok'],
    ['李荣浩', 'ronghaoli'], ['薛之谦', 'jokerxue'], ['周深', 'charliezhou'],
    ['毛不易', 'maobuyi'], ['张杰', 'jasonzhang'], ['华晨宇', 'huachenyu'],
    ['单依纯', 'shanyichun'], ['方大同', 'khalilfong'], ['蔡健雅', 'tanyachua'],
    ['林宥嘉', 'yogalin'], ['田馥甄', 'hebe', 'hebetien'], ['伍佰', 'wubai', '伍佰chinablue'],
    ['gala', 'gala乐队'], ['王嘉尔','jacksonwang'], ['告五人','accusefive'],
    ['草东没有派对','nopartyforcaodong'], ['颜人中','enzoyan'], ['买辣椒也用券','冯沁苑'],
  ];
  const _ALIAS_LOOKUP = new Map();
  ARTIST_ALIAS_GROUPS.forEach((grp, idx) => {
    grp.forEach(a => _ALIAS_LOOKUP.set(foldTrad(a.toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, ''), idx));
  });

  // Only normalize explicitly listed band aliases. General search aliases
  // may refer to an individual member and must not combine their libraries.
  function catalogueArtist(key) {
    const alias = foldTrad(key).replace(/\s+/g,'');
    const base = alias.replace(/[乐樂][队隊]$/,'');
    return _ALIAS_LOOKUP.has(alias) && _ALIAS_LOOKUP.get(alias)===_ALIAS_LOOKUP.get(base) ? base : key;
  }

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
    const nt = normClean(catalogueTitle(targetTitle || rawCt));
    const ct = normClean(catalogueTitle(rawCt));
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
    const isAlt = ALT_VER_RE.test(rawCt) || ALT_ALBUM.test(rawAlb);
    const isLive = LIVE_RE.test(rawCt) || LIVE_ALBUM.test(rawAlb);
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
    // Rank editions, not brands. Catalogue badges never attest to stream quality.
    if (cand.catalog_only) sc -= 8;
    if (cand.is_preview) sc -= 30;
    return sc;
  }

  function versionTagOf(cand, targetTitle = '') {
    const song=metaText(cand.song_name), album=metaText(cand.album);
    if ((ALT_VER_RE.test(song) || ALT_ALBUM.test(album)) && !ALT_VER_RE.test(targetTitle)) return '改编/DJ';
    if ((LIVE_RE.test(song) || LIVE_ALBUM.test(album)) && !LIVE_RE.test(targetTitle)) return 'Live';
    return '正式原版';
  }

  // ---------------- QQ Music ----------------
  function requireRows(rows) {
    if (!Array.isArray(rows)) throw new Error('invalid provider response');
    return rows;
  }

  // The alternate QQ catalogue uses time for the publication date and
  // interval for duration. Accept older mm:ss records, never date strings.
  function qqSeconds(row) {
    for (const raw of [row.interval,row.duration,row.time]) {
      const value=String(raw || '').trim();
      const m=value.match(/^(?:(\d{1,3})\s*分\s*)?(\d{1,2})\s*秒$/);
      if (m && Number(m[2])<60) return Number(m[1] || 0)*60+Number(m[2]);
      if (!/^(?:\d{1,5}|\d{1,3}(?::[0-5]\d){1,2})$/.test(value)) continue;
      const n=trackSeconds({duration:value,duration_sec:value});
      if (n>0 && n<=86400) return n;
    }
    return 0;
  }

  async function searchQQDirect(keyword, limit = 16, page = 1, officialOnly = false, status, fullList=false) {
    const query = encodeURIComponent(keyword);
    const request = url => httpJson(url, {
      headers:{Referer:'https://y.qq.com/'}, ua:UA_DESKTOP, timeout:3200, publicLookup:true,
    });
    // A provider can return a non-empty array of placeholders. Don't
    // let that response cancel a usable result from a second endpoint.
    const usableRows = data => requireRows(data).filter(s =>
      String(s?.songmid || s?.mid || '').trim() && cleanHtml(s.songname || s.name || s.title));
    // Same paged catalogue and fields as the desktop adapter. The native
    // bridge serializes objects itself. A JSON string would be quoted twice.
    const desktop = async () => {
      const payload={req_1:{module:'music.search.SearchCgiService',method:'DoSearchForQQMusicDesktop',
        param:{query:keyword,page_num:page,num_per_page:limit,search_type:0}}};
      const queryCatalogue=()=>httpJson('https://u.y.qq.com/cgi-bin/musicu.fcg',{
        publicLookup:true,method:'POST',ua:UA_DESKTOP,timeout:2650,
        headers:{Referer:'https://y.qq.com/','Content-Type':'application/json'},
        body:typeof global.Capacitor?.Plugins?.CapacitorHttp?.request==='function' ? payload : JSON.stringify(payload),
      });
      // A first response can be HTTP 200 but have no usable catalogue.
      // Allow just one retry for this specific transient result, within
      // the same budget. Never repeat a denied or rate-limited request.
      const read=async()=>{
        const start=Date.now();
        let response=await queryCatalogue();
        if (!Number(response?.code) && Number(response?.req_1?.code)===2001 && Date.now()-start<850) {
          await new Promise(resolve=>setTimeout(resolve,220));
          response=await queryCatalogue();
        }
        if (Number(response?.code) || Number(response?.req_1?.code)) throw Error('QQ search unavailable');
        return usableRows(response?.req_1?.data?.body?.song?.list);
      };
      const rows=await withBudget(read(),2900,null);
      if (!rows) throw Error('timeout');
      return rows;
    };
    const legacy = () => request(
      `https://c.y.qq.com/soso/fcgi-bin/client_search_cp?w=${query}&p=${page}&n=${limit}&format=json`
    ).then(d => usableRows(d?.data?.song?.list));
    const search = () => firstBatch(desktop,legacy,450);
    let fallback;
    const suggestions = () => request(
      `https://c.y.qq.com/splcloud/fcgi-bin/smartbox_new.fcg?key=${query}&format=json`
    ).then(d => {
      fallback = usableRows(d?.data?.song?.itemlist).slice(0,limit);
      return fallback;
    });
    // The suggestion endpoint has no pagination. Do not repeat page 1
    // indefinitely when scrolling through full search results.
    const secondary = () => httpJson(
      `https://api.vkeys.cn/v2/music/tencent?word=${query}&page=${page}&num=${limit}`,
      { ua: UA_DESKTOP, timeout: 3200, publicLookup:true }
    ).then(d => usableRows(requireRows(d?.data).filter(Boolean).map(v => ({
      mid:v.mid,id:v.id,name:v.song,singer:v.singer,cover:v.cover,albumname:v.album,interval:qqSeconds(v),
    }))));
    const paged = () => officialOnly ? search() : firstBatch(search,secondary,650);
    const list = fullList || page!==1 ? await paged() : await firstBatch(paged,suggestions,status ? 750 : 1300);
    if (status) status.fallback = list===fallback;
    return qqTracks(list);
  }
  function qqTracks(list,playlist=false) {
    return list.map(s => {
      const mid = String(s.songmid || s.mid || '').trim();
      const song = cleanHtml(playlist ? s.title || s.name || s.songname : s.songname || s.name || s.title);
      const id=mid || (playlist && (s.songid || s.id));
      if (!id || !song) return null;
      const artists = Array.isArray(s.singer) ? s.singer.map(a => a && a.name) : String(s.singer || '').split(/[/、,]/);
      const singers = artists.filter(Boolean).join(' / ') || '未知艺人';
      const dur = qqSeconds(s);
      const albMid = s.albummid || s.album?.mid || s.albumMid || '';
      const cover = s.cover || s.album?.picUrl || (albMid ? `https://y.gtimg.cn/music/photo_new/T002R500x500M000${albMid}.jpg` : '');
      return {
        id: 'qq:'+id,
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
        is_preview: [15,30,45,60].includes(dur) || /(试听|彩铃|铃声|片段|高潮版)/.test(song),
      };
    }).filter(Boolean);
  }

  function tierDistance(actual, requested) {
    const tiers = ['standard', 'high', 'lossless', 'hires'];
    if (!tiers.includes(actual)) return 5;
    if (requested === 'lossless' && actual === 'hires') return .5;
    return Math.abs(tiers.indexOf(actual) - tiers.indexOf(requested));
  }

  function preferStream(current, candidate, quality, duration) {
    if (!candidate) return current;
    if (!current) return candidate;
    const score = s => s.probe?.unverified ? 6 : tierDistance(describeStream(s, duration).quality, quality);
    return score(candidate) < score(current) ? candidate : current;
  }

  // Only the first catalogue JSON query is eligible for preparation. A
  // selected song consumes that promise inside its regular resolver, so the
  // competing provider and format/preview checks keep their normal deadlines.
  const addressOnly = Symbol('addressOnly');
  const addressTimeout = 2600;
  // Apply identical provider filters to the speculative prefix and the
  // foreground probe. No alternate source search or extra tier in the worker.
  function candidateUrl(key, data, track) {
    let url;
    if (key === 'netease_direct') url = data?.url;
    else if (key === 'kugou') {
      if (data?.timeLength > 0 && data.timeLength < 50 && (Number(track.duration_sec) || 180) >= 80) return '';
      url = data?.url || (Array.isArray(data?.backup_url) && data.backup_url[0]);
    } else {
      const info = data?.data;
      url = info?.url;
      if (key === 'kuwo' && (!(Number(info?.bitrate)>64) ||
          String(info?.format).toLowerCase()==='aac' || String(url).includes('923755598'))) return '';
    }
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return '';
    return key==='migu' ? url.replace(/^http:/,'https:') : url;
  }

  async function readAddress(ticket, load, signal) {
    try {
      if (!ticket?.result) return await load();
      const pending = ticket.result;
      ticket.result = null;
      const data = await pending;
      if (signal?.aborted) return null;
      return data ?? await load();
    } catch (error) {
      if (!signal?.aborted) ticket?.failed?.(networkReason(error));
      throw error;
    }
  }

  async function resolveQQStream(mid, quality = 'high', signal, duration, ticket, songId) {
    const selector = mid ? 'mid='+encodeURIComponent(mid) : /^\d+$/.test(songId) ? 'id='+songId : '';
    if (!selector) return null;
    const qOrder = quality === 'hires'
      ? [14, 11, 10, 8]
      : (quality === 'lossless' ? [10, 11, 8, 4] : (quality === 'standard' ? [4, 8] : [8, 9, 4, 10]));
    let best = null;
    for (const [index,q] of qOrder.entries()) {
      if (signal?.aborted) return null;
      if (best && index >= 2) break;
      try {
        const load = () => httpJson(
          `https://api.vkeys.cn/music/tencent/song/link?${selector}&quality=${q}`,
          { ua: UA_DESKTOP, signal, publicLookup: ticket===addressOnly, timeout: ticket===addressOnly ? addressTimeout : best ? 1200 : 5500 }
        );
        if (ticket===addressOnly) return load();
        const d = await readAddress(ticket,load,signal);
        const playUrl = candidateUrl('qq',d);
        if (signal?.aborted) return null;
        if (playUrl) {
          const valid = await probeRealAudio(playUrl,ticket);
          if (!valid) continue;
          const low = String(playUrl).toLowerCase();
          const ext = low.includes('.flac') ? 'flac' : (low.includes('.m4a') ? 'm4a' : 'mp3');
          const isFlac = ext === 'flac';
          best = preferStream(best, {
            url: String(playUrl),
            ext,
            lossless: isFlac,
            source: 'qq',
            sourceLabel: 'QQ音乐',
            probe: valid, bitrate: Number(d.data.bitrate) || 0,
            fileSize: (d && d.data && d.data.size) || '',
          }, quality, duration);
          const tier = describeStream(best, duration).quality;
          if (quality === 'standard' || tier === quality || (quality === 'high' && tier === 'unknown')) return best;
        }
      } catch (error) {
        // Other encodings use the same endpoint. A failed connection should
        // move to a different provider, not multiply one host's timeout.
        if (networkReason(error) !== '接口异常') break;
      }
    }
    return best;
  }

  const netEaseDirectUrl = nid => `https://music.163.com/song/media/outer/url?id=${encodeURIComponent(nid)}.mp3`;
  async function resolveNetEaseStream(nid, quality = 'high', signal, excluded = [], duration, ticket) {
    // The quality lookup and the normal provider link have independent failure
    // domains. A stalled lookup must not prevent the regular link being tried.
    if (!nid || signal?.aborted) return null;
    if (ticket===addressOnly) return netEaseCandidate(nid,quality,signal,false,excluded,duration,ticket);
    const work = new AbortController();
    const stop = () => work.abort();
    signal?.addEventListener('abort', stop, { once:true });
    const candidate = basic => netEaseCandidate(nid, quality, work.signal, basic, excluded, duration, ticket).catch(() => null);
    try {
      // For compressed tiers a working first-party link need not visit the
      // metadata mirror at all. Preserve a head start for higher resolutions.
      const directFirst = (!ticket?.result || ticket.directFirst) && (quality === 'standard' || quality === 'high');
      const lead = candidate(directFirst);
      const early = await withBudget(lead, directFirst ? 240 : 400, null);
      if (work.signal.aborted) return null;
      if (early && !early.probe.unverified && (!directFirst || describeStream(early,duration).quality===quality)) return early;
      const primary = directFirst ? candidate(false) : lead;
      const basic = directFirst ? lead : candidate(true);
      const winner = await Promise.race([primary.then(result => ({result, primary:true})),
        basic.then(result => ({result, primary:false}))]);
      if (!winner.result) return await (winner.primary ? basic : primary);
      if (winner.result.probe.unverified) {
        const other = await withBudget(winner.primary ? basic : primary, 3000, null);
        return other && !other.probe.unverified ? other : winner.result;
      }
      if (winner.primary || describeStream(winner.result,duration).quality === quality) return winner.result;
      // Give a higher quality response a short head start, never a full retry cycle.
      const better = await withBudget(primary, directFirst ? 640 : 1250, null);
      return preferStream(winner.result, better, quality, duration);
    } finally {
      signal?.removeEventListener('abort', stop);
      stop();
    }
  }

  async function netEaseCandidate(nid, quality, signal, basic, excluded, duration, ticket) {
    if (!nid) return null;
    // The public media URL has no quality parameter. Verify the returned tier.
    const tryOuter = async () => {
      if (signal?.aborted) return null;
      try {
        const outer = netEaseDirectUrl(nid);
        // The bounded GET also validates CDN redirects. A separate HEAD can
        // fail on an otherwise playable file and doubles the round trip.
        if (excluded.includes(outer)) return null;
        const valid = await probeRealAudio(outer,ticket);
        if (!valid || signal.aborted) return null;
        const finalU = valid.finalUrl || outer;
        if (finalU.includes('/404') || excluded.includes(finalU)) return null;
        return {
          url: finalU.replace(/^http:\/\/music\.163\.com/, 'https://music.163.com'),
          ext: 'mp3',
          lossless: false,
          source: 'netease',
          sourceLabel: '网易云',
          probe: valid,
        };
      } catch { return null; }
    };
    if (basic) return tryOuter();
    const brOrder = quality === 'hires' ? [999,740,320] : quality === 'lossless' ? [740,999,320]
      : quality === 'standard' ? [128,320] : [320,740,128];
    let best = null;
    for (const br of brOrder) {
      if (signal?.aborted) return null;
      if (best && br <= 320) break;
      try {
        const load = () => httpJson(
          `https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=${encodeURIComponent(nid)}&br=${br}`,
          { ua: UA_DESKTOP, signal, publicLookup: ticket===addressOnly, timeout: ticket===addressOnly ? addressTimeout : best ? 1200 : 5200 }
        );
        if (ticket===addressOnly) return load();
        const d = await readAddress(ticket,load,signal);
        const u = candidateUrl('netease_direct',d);
        if (u) {
          if (signal?.aborted) return null;
          if (excluded.includes(String(u))) continue;
          const valid = await probeRealAudio(u,ticket);
          if (!valid || excluded.includes(valid.finalUrl)) continue;
          const actBr = Number(d.br) || 0;
          const isFlac = String(u).toLowerCase().includes('.flac');
          best = preferStream(best, {
            url: String(u),
            ext: isFlac ? 'flac' : 'mp3',
            lossless: isFlac,
            source: 'netease',
            sourceLabel: '网易云',
            probe: valid, bitrate: actBr,
          }, quality, duration);
          if (br <= 320 || describeStream(best, duration).quality === quality) return best;
        }
      } catch (error) {
        // Other encodings use the same endpoint. A failed connection should
        // move to a different provider, not multiply one host's timeout.
        if (networkReason(error) !== '接口异常') break;
      }
    }
    return best;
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

  // Both catalogue hosts advance by 20 even with a smaller pageSize.
  const MIGU_PAGE_SIZE = 20;
  async function searchMiguDirect(keyword, limit = MIGU_PAGE_SIZE, page = 1) {
    const sw = encodeURIComponent(JSON.stringify({ song: 1 }));
    const url = `https://c.musicapp.migu.cn/v1.0/content/search_all.do?text=${encodeURIComponent(keyword)}&pageNo=${page}&pageSize=${limit}&isCopyright=1&sort=1&searchSwitch=${sw}`;
    const rows = data => data?.code==='000000' && !data.songResultData ? [] : requireRows(data?.songResultData?.result);
    const read = async endpoint => rows(await httpJson(endpoint, {publicLookup:true, ua:UA_MOBILE, timeout:3000}));
    const native = global.Capacitor?.Plugins?.AttuneNative || global.Capacitor?.Plugins?.LyraNative;
    const items = await firstBatch(
      async () => native?.fetchMiguJson ? rows(await miguFetchJson(url,false)) : read(url),
      () => read(url.replace('c.musicapp.migu.cn/', 'pd.musicapp.migu.cn/MIGUM3.0/')), 430);
    return items.slice(0,limit).map(it => {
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
      const fmts = [...(it.newRateFormats || []), ...(it.rateFormats || [])].map(f => String(f && f.formatType || '').toUpperCase());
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

  async function resolveMiguStream(track, quality = 'high', signal, ticket) {
    if (!track || !track.miguContentId || !track.miguCopyrightId) return null;
    const toneOrder = quality === 'hires'
      ? ['ZQ', 'SQ', 'HQ', 'PQ']
      : (quality === 'lossless' ? ['SQ', 'HQ', 'PQ'] : (quality === 'standard' ? ['PQ', 'HQ'] : ['HQ', 'PQ', 'SQ']));
    for (const tone of toneOrder) {
      if (signal?.aborted) return null;
      try {
        const resType = (tone === 'SQ' || tone === 'ZQ') ? 'E' : '2';
        const url = `https://c.musicapp.migu.cn/strategy/listen-url/h5/v2.4?contentId=${encodeURIComponent(track.miguContentId)}&copyrightId=${encodeURIComponent(track.miguCopyrightId)}&resourceType=${resType}&netType=01&toneFlag=${tone}&scene=`;
        if (ticket===addressOnly) return miguFetchJson(url,true);
        const data = await readAddress(ticket,()=>miguFetchJson(url,true),signal);
        if (signal?.aborted) return null;
        const cleanUrl = candidateUrl('migu',data);
        if (cleanUrl) {
          const valid = await probeRealAudio(cleanUrl,ticket);
          if (!valid) continue;
          const ext = cleanUrl.toLowerCase().includes('.flac') ? 'flac' : 'mp3';
          return { url: cleanUrl, ext, probe: valid, source: 'migu', sourceLabel: '咪咕' };
        }
      } catch {}
    }
    return null;
  }

  // Reject a short or already-failed URL *before* the provider ranks its
  // encodings. A 30 s MP3 and a complete FLAC can share the same catalogue ID.
  // Waiting until the winner reaches resolvePlayable loses the other encodings.
  async function probeRealAudio(url, ticket) {
    if (ticket?.rejectedUrls?.has(url)) return false;
    const probe = await readAudioHeader(url, ticket);
    if (!probe || ticket?.rejectedUrls?.has(probe.finalUrl)) return false;
    if (ticket?.acceptHeader && !ticket.acceptHeader(probe)) {
      ticket.rejectedUrls.add(url);
      if (probe.finalUrl) ticket.rejectedUrls.add(probe.finalUrl);
      return false;
    }
    return probe;
  }

  // A search row, a queue prefetch and a quality fallback can converge on
  // one URL. Share the native header request, never the caller's duration or
  // acceptance decision. Failed requests and network changes are not cached.
  const headerReads=new Map();
  function sharedHeader(native,url,ticket) {
    const key=JSON.stringify([url,ticket?.prefixId]);
    // A CDN can return a preview at the same URL on the very next song
    // selection. Only reuse a completed response within a single resolver.
    const checked=ticket?.headers?.get(key);
    if (checked) return Promise.resolve(checked);
    let pending=headerReads.get(key);
    if (!pending || pending.native!==native) {
      const task=withBudget(native.probeAudioUrl({url,ticket:ticket?.prefixId}),3900,null);
      pending={native,task:task.finally(()=>{
        if (headerReads.get(key)===pending) headerReads.delete(key);
      })};
      if (headerReads.size>=64) headerReads.delete(headerReads.keys().next().value);
      headerReads.set(key,pending);
    }
    return pending.task.then(value=>{
      if (value?.ok && !value.network) ticket?.headers?.set(key,value);
      return value;
    });
  }

  async function audioPrefixResponse(url, signal) {
    const ios=global.Capacitor?.getPlatform?.()==='ios' && global.Capacitor.Plugins?.AttuneLyrics;
    if (ios?.readAudioPrefix && /^https?:\/\//i.test(url)) {
      const part=await withBudget(ios.readAudioPrefix({url}),1800,null);
      if (!part || signal.aborted) throw new Error('audio header timeout');
      if (part.status!==200 && part.status!==206) return {ok:false,status:part.status};
      const bytes=Uint8Array.from(atob(part.bytes),c=>c.charCodeAt(0));
      return new Response(bytes,{status:part.status,headers:{'Content-Type':part.contentType||'',
        'Content-Length':part.size||'','Content-Range':part.range||''}});
    }
    return fetch(url,{headers:{Range:'bytes=0-4095'},signal});
  }

  async function readAudioHeader(url, ticket) {
    const native = global.Capacitor && global.Capacitor.Plugins && (global.Capacitor.Plugins.AttuneNative || global.Capacitor.Plugins.LyraNative);
    if (native && typeof native.probeAudioUrl === 'function') {
      try {
        const r = await sharedHeader(native,url,ticket);
        // A failed probe is not proof that the WebView cannot decode a URL.
        // Do not accept an explicit server denial or an HTML/JSON response.
        if (!r || r.network) return {unverified:true};
        if (!r.ok) {
          ticket?.failed?.([401,403,429].includes(r.status) ? '平台限制访问' : '无效音频');
          return false;
        }
        // Hard-reject Kuwo's ~98KB spoken "账号登录已过期" error audio!
        if (r.totalBytes > 0 && r.totalBytes < 380000 && /(?:^|\.)kuwo\.cn$/i.test(new URL(url).hostname)) return false;
        return r;
      } catch { return {unverified:true}; }
    }
    // iOS and the browser share the format parser. Read only the header, never buffer a
    // full download when the host ignores Range. CORS failures stay unverified.
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 1800);
    try {
      const response = await audioPrefixResponse(url,ctrl.signal);
      if (!response.ok) {
        ticket?.failed?.([401,403,429].includes(response.status) ? '平台限制访问' : '无效音频');
        return false;
      }
      const contentType = response.headers.get('Content-Type') || '';
      if (/^(?:text\/|image\/)|(?:json|xml|html)$/i.test(contentType.split(';')[0].trim())) return false;
      if (!response.body?.getReader) return {unverified:true};
      const totalBytes = Number(response.status === 206
        ? response.headers.get('Content-Range')?.split('/')[1]
        : response.headers.get('Content-Length')) || 0;
      const reader = response.body.getReader();
      let head = new Uint8Array(4096);
      let n = 0;
      const tagged = () => head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33;
      while (n < head.length) {
        const {value, done} = await reader.read();
        if (done) break;
        const chunk = value.subarray(0, head.length - n);
        head.set(chunk, n);
        n += chunk.length;
      }
      void reader.cancel().catch(() => {});
      if (n < 4 || /^[<{\[]/.test(new TextDecoder().decode(head.subarray(0,Math.min(128,n))).trimStart())) return false;
      const probe = {contentType, totalBytes};
      if (n === 4096 && global.crypto?.subtle) {
        try {
          const digest = new Uint8Array(await global.crypto.subtle.digest('SHA-256',head));
          probe.prefixDigest = Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
        } catch { /* Optional comparison evidence; never prevent playback. */ }
      }
      if (tagged()) {
        if (n < 10) return probe;
        let size = 0;
        for (let i = 6; i < 10; i++) size = (size << 7) | (head[i] & 127);
        probe.tagBytes = size + 10;
        if (size + 14 > n) return probe;
        head = head.subarray(size + 10);
        n -= size + 10;
      }
      const data = new DataView(head.buffer,head.byteOffset,n);
      const magic = data.getUint32(0);
      if (magic === 0x664c6143) {
        probe.codec = 'flac';
        if (n >= 42 && (data.getUint32(4) & 0x7fffffff) === 34) {
          probe.sampleRate = data.getUint32(18) >>> 12;
          probe.bitDepth = ((data.getUint16(20) >>> 4) & 31) + 1;
          probe.channels = ((head[20] & 14) >>> 1) + 1;
          probe.frames = (head[21] & 15) * 0x100000000 + data.getUint32(22);
          const tag = head.subarray(26,42);
          if (probe.frames && tag.some(Boolean)) probe.pcmTag = Array.from(tag,b=>b.toString(16).padStart(2,'0')).join('');
        }
      } else if (magic===0x52494646 && n>=12 && data.getUint32(8)===0x57415645) {
        probe.codec='wav';
        // Match the native bounded RIFF inspection, including padded chunks.
        for (let pos=12;pos+8<=n;) {
          const size=data.getUint32(pos+4,true),start=pos+8;
          if (start+size>n) break;
          if (data.getUint32(pos)!==0x666d7420) {pos=start+size+(size&1);continue;}
          if (size<16) break;
          const channels=data.getUint16(start+2,true),width=data.getUint16(start+14,true);
          let type=data.getUint16(start,true),bits=width;
          if (type===0xfffe) {
            if (size<40 || data.getUint16(start+16,true)<22 || data.getUint16(start+16,true)>size-18 ||
                data.getUint32(start+28)!==0x00001000 || data.getUint32(start+32)!==0x800000aa ||
                data.getUint32(start+36)!==0x00389b71) break;
            type=data.getUint32(start+24,true);
            bits=data.getUint16(start+18,true);
          }
          if ((type===1 || type===3 && bits===width && [32,64].includes(bits)) && channels>0 &&
              bits>0 && bits<=width && width<=64 && width%8===0 && data.getUint16(start+12,true)===channels*width/8)
            Object.assign(probe,{wavPcm:true,sampleRate:data.getUint32(start+4,true),bitDepth:bits,channels});
          break;
        }
      } else if (magic === 0x4d414320) {
        probe.codec = 'ape';
        if (n < 76) return probe;
        const start = data.getUint32(8, true);
        if (start >= 52 && start + 24 <= n && data.getUint16(4, true) >= 3980) {
          probe.sampleRate = data.getUint32(start + 20, true);
          probe.bitDepth = data.getUint16(start + 16, true);
          probe.channels = data.getUint16(start + 18, true);
        }
      } else if (head[0] === 255 && (head[1] & 0xe6) === 0xe2) {
        const version = (head[1] >>> 3) & 3, rate = (head[2] >>> 2) & 3, index = head[2] >>> 4;
        if (version !== 1 && rate !== 3 && index > 0 && index < 15) {
          probe.codec = 'mp3';
          probe.channels = head[3] >>> 6 === 3 ? 1 : 2;
          probe.sampleRate = [44100,48000,32000][rate] / [4,0,2,1][version];
          // A VBR seek frame carries a dummy bitrate. Use the length and
          // duration instead of quoting it as the actual encoding rate.
          if (!/Xing|Info|VBRI/.test(new TextDecoder().decode(head.subarray(4,Math.min(n,48))))) {
            const rates = version === 3 ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
              : [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
            probe.bitrateKbps = rates[index];
          }
        }
      } else if (n >= 8 && data.getUint32(4) === 0x66747970) probe.codec = 'm4a';
      return probe;
    } catch { return {unverified:true}; }
    finally { clearTimeout(timeout); ctrl.abort(); }
  }

  // ---------------- Source 1: Kuwo Direct Search (Simplified Chinese) & Voice-Trap-Protected FLAC ----------------
  async function searchKuwo(keyword, limit = 20, page = 1) {
    const url = `https://www.kuwo.cn/search/searchMusicBykeyWord?vipver=1&client=kt&ft=music&cluster=0&strategy=2012&encoding=utf8&rformat=json&mobi=1&issubtitle=1&show_copyright_off=1&pn=${page-1}&rn=${limit}&all=${encodeURIComponent(keyword)}`;
    const res = await httpRequest(url, { ua: UA_DESKTOP, timeout:3700, publicLookup:true });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    let data;
    try { data = JSON.parse(res.text); }
    catch { data = JSON.parse(res.text.replace(/'/g, '"')); }
    const list = requireRows(data.abslist);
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
        is_preview: [15,30,45,60].includes(dur) || /(试听|彩铃|铃声|片段|高潮版)/.test(song),
      };
    }).filter(Boolean);
  }

  async function resolveKuwoStream(rid, preferMp3 = false, quality = 'high', signal, ticket) {
    if (!rid) return null;
    // 1. Ultra-fast Car-HiFi 4-Tier Unencrypted Endpoint (~0.23s FLAC / 320k / 128k!)
    const carBrs = (quality === 'lossless' || quality === 'hires')
      ? ['2000kflac', '320kmp3', '128kmp3']
      : (quality === 'standard' ? ['128kmp3', '320kmp3'] : (preferMp3 ? ['320kmp3', '128kmp3'] : ['320kmp3', '128kmp3', '2000kflac']));
    for (const br of carBrs) {
      if (signal?.aborted) return null;
      try {
        const uid = String(100000000 + Math.floor(Math.random() * 800000000));
        const load = () => httpJson(
          `https://nmobi.kuwo.cn/mobi.s?f=web&source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk&type=convert_url_with_sign&rid=${encodeURIComponent(rid)}&br=${br}&user=${uid}&loginUid=${uid}`,
          { ua: 'okhttp/3.10.0', signal, publicLookup: ticket===addressOnly, timeout: ticket===addressOnly ? addressTimeout : 4500 }
        );
        if (ticket===addressOnly) return load();
        const d = await readAddress(ticket,load,signal);
        if (signal?.aborted) return null;
        const info = d && d.data;
        const u = candidateUrl('kuwo',d);
        const actBr = Number(info && info.bitrate) || 0;
        const fmt = String((info && info.format) || '').toLowerCase();
        if (!u) continue;
        const valid = await probeRealAudio(u,ticket);
        if (!valid) continue;
        const isFlac = fmt === 'flac' || String(u).toLowerCase().includes('.flac');
        return { url: String(u), ext: isFlac ? 'flac' : 'mp3', source: 'kuwo', sourceLabel: '酷我', probe: valid, bitrate: actBr };
      } catch {}
    }

    // 2. Legacy DES64 fallback
    const fmts = (quality === 'lossless' || quality === 'hires')
      ? ['flac', '320kmp3', 'mp3']
      : (quality === 'standard' ? ['128kmp3', 'mp3'] : (preferMp3 ? ['320kmp3', 'mp3'] : ['320kmp3', 'mp3', 'flac']));
    for (const fmt of fmts) {
      if (signal?.aborted) return null;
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
        const valid = await probeRealAudio(url,ticket);
        if (!valid) continue;
        const isFlac = (kv.format || fmt) === 'flac';
        return {
          url,
          ext: kv.format || fmt,
          lossless: isFlac,
          source: 'kuwo',
          sourceLabel: '酷我',
          probe: valid, bitrate,
        };
      } catch {}
    }
    return null;
  }

  // ---------------- Source 1B: Kugou Direct Search & Mobile Hi-Fi Stream ----------------
  async function searchKugouDirect(keyword, limit = 14, page = 1, {secondList=false}={}) {
    const params = `keyword=${encodeURIComponent(keyword)}&page=${page}&pagesize=${limit}`;
    const get = url => httpJson(url,{ua:UA_MOBILE, timeout:3500, publicLookup:true});
    const read=secondList ? (_,second)=>second() : firstBatch;
    const list = await read(
      () => get('https://mobiles.kugou.com/api/v3/search/song?format=json&' + params + '&showtype=1')
        .then(d => requireRows(d?.data?.info)),
      () => get('https://songsearch.kugou.com/song_search_v2?' + params + '&platform=WebFilter')
        .then(d => requireRows(d?.data?.lists).map(v => ({
          hash:v.FileHash,sqhash:v.SQFileHash,'320hash':v.HQFileHash,songname:v.SongName || v.OriSongName,
          singername:v.SingerName,album_name:v.AlbumName,album_id:v.AlbumID,duration:v.Duration,imgurl:v.Image || v.AlbumImage,
        })))
    );
    return kugouTracks(list);
  }
  function kugouTracks(list) {
    return list.map(it => {
      const hash = String(it.hash || '').trim();
      // Rank and playlist endpoints often expose only “artist - title”.
      const file=cleanHtml(it.filename).split(/\s+-\s+/);
      const credit=file.length>1 ? file.shift() : '';
      const song = cleanHtml(it.songname || it.songname_original || file.join(' - '));
      if (!hash || !song) return null;
      const sqHash = String(it.sqhash || '').trim();
      const hqHash = String(it['320hash'] || '').trim();
      const dur = Number(it.duration) || 0;
      const singers = cleanHtml(String(it.singername || credit || it.authors?.map(a=>a.author_name).filter(Boolean).join(' / ') || '未知艺人').replace(/、/g, ' / '));
      return {
        id: `kugou:${hash}`,
        source: 'kugou',
        sourceLabel: '酷狗',
        kugouHash: hash,
        kugouAlbumId: String(it.album_id || ''),
        kugou320Hash: hqHash,
        kugouSqHash: sqHash,
        song_name: song,
        singers,
        album: cleanAlbum(it.album_name),
        duration_sec: dur,
        duration: fmtSec(dur),
        cover_url: String(it.album_sizable_cover || it.imgurl || it.album_img || it.sizable_cover || '')
          .replace('{size}','300').replace(/^http:/,'https:'),
        lossless: Boolean(sqHash),
        is_preview: [15,30,45,60].includes(dur) || /(试听|彩铃|铃声|片段|高潮版)/.test(song),
      };
    }).filter(Boolean);
  }

  async function catalogueCover(t) {
    // Only public rows from the original service. Never send a local title,
    // imported playlist name or cross-device context to an image endpoint.
    if (!t || t.localUri || t._syncTitle) return '';
    if (t.source==='kugou' && /^[1-9]\d{0,17}$/.test(t.kugouAlbumId)) {
      const url='https://mobiles.kugou.com/api/v3/album/info?plat=2&version=9108&albumid='+t.kugouAlbumId;
      const {data}=await httpJson(url,{timeout:2500,publicLookup:true,ua:UA_MOBILE});
      if (String(data?.albumid)===t.kugouAlbumId)
        return String(data.imgurl || '').replace('{size}','300').replace(/^http:/,'https:');
    }
    if (t.source==='kuwo' && /^\d{1,18}$/.test(t.rid) && t.song_name) {
      const query=[t.song_name, String(t.singers || '').split(' / ')[0]].join(' ').trim();
      const matches=await searchKuwo(query,10);
      return matches.find(row=>row.rid===t.rid && row.cover_url)?.cover_url || '';
    }
    return '';
  }

  async function resolveKugouStream(trackOrHash, quality = 'high', signal, ticket) {
    const obj = (trackOrHash && typeof trackOrHash === 'object') ? trackOrHash : { kugouHash: String(trackOrHash || '') };
    const sq = obj.kugouSqHash || '';
    const hq = obj.kugou320Hash || '';
    const base = obj.kugouHash || '';
    const rawOrder = (quality === 'lossless' || quality === 'hires')
      ? [sq, hq, base]
      : (quality === 'standard' ? [base, hq] : [hq, base, sq]);
    const hashes = [...new Set(rawOrder.filter(Boolean))];
    for (const h of hashes) {
      if (signal?.aborted) return null;
      try {
        const load = () => httpJson(
          `https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${encodeURIComponent(h)}`,
          { headers: { Referer: 'https://m.kugou.com/' }, ua: UA_MOBILE, signal, publicLookup: ticket===addressOnly, timeout: ticket===addressOnly ? addressTimeout : 5200 }
        );
        if (ticket===addressOnly) return load();
        const d = await readAddress(ticket,load,signal);
        const u = candidateUrl('kugou',d,obj);
        if (!u) continue;
        if (signal?.aborted) return null;
        const valid = await probeRealAudio(u,ticket);
        if (!valid) continue;
        const ext = String(d.extName || (String(u).toLowerCase().includes('.flac') ? 'flac' : 'mp3')).toLowerCase();
        const isFlac = ext === 'flac';
        const br = Number(d.bitRate) || 0;
        const bytes = Number(d.fileSize) || 0;
        return {
          url: String(u).replace(/^http:\/\/sharefs\.kugou\.com/, 'https://sharefs.kugou.com'),
          ext,
          lossless: isFlac,
          source: 'kugou',
          sourceLabel: '酷狗',
          probe: valid, bitrate: br,
          fileSize: bytes > 0 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : '',
        };
      } catch {}
    }
    return null;
  }

  // ---------------- Source 2: NetEase Official Search (100% Simplified Chinese!) ----------------
  function albumPicture(song) {
    const pic=String(song?.al?.picUrl || song?.album?.picUrl || song?.picUrl || '').trim()
      .replace(/^\/\//,'https://').replace(/^http:/i,'https:');
    return pic && !/[?#]/.test(pic) ? pic+'?param=300y300' : pic;
  }

  // Recover missing public artwork by exact ID. No title searches, personal
  // playlist identifiers or credentials are needed for these batches.
  async function neteaseCoverBatch(ids) {
    const items=[...new Set(ids.map(String))].filter(id=>/^\d{1,15}$/.test(id)).slice(0,24);
    const covers=new Map();
    if (!items.length) return covers;
    const c=encodeURIComponent(JSON.stringify(items.map(id=>({id:Number(id)}))));
    const data=await httpJson('https://music.163.com/api/v3/song/detail?c='+c,{
      headers:{Referer:'https://music.163.com/'},publicLookup:true,timeout:3200,
    });
    for (const song of data?.songs || []) {
      const id=String(song.id), pic=albumPicture(song);
      if (pic && items.includes(id)) covers.set(id,pic);
    }
    return covers;
  }
  async function searchNetEaseDirect(keyword, limit = 16, page = 1, {cloudOnly=false}={}) {
    const get = path => httpJson(
      `https://music.163.com/api/${path}?s=${encodeURIComponent(keyword)}&type=1&limit=${limit}&offset=${(page-1)*limit}`,
      { headers: { Referer: 'https://music.163.com/' }, timeout: 3600, publicLookup:true }
    ).then(d => requireRows(d?.result?.songs));
    const songs = cloudOnly ? await get('cloudsearch/pc') : await firstBatch(() => get('search/get/web'), () => get('cloudsearch/pc'));
    return songs.map(neteaseRecording).filter(Boolean);
  }
  function neteaseRecording(s) {
    const nid = String(s.id || '');
    if (!nid) return null;
    const singers = (s.artists || s.ar || []).map(a => a.name).filter(Boolean).join(' / ') || '未知艺人';
    const dur = Math.round((Number(s.duration || s.dt) || 0) / 1000);
    const song = cleanHtml(s.name);
    return {
      id: `netease:${nid}`,
      source: 'netease_direct',
      sourceLabel: '网易云',
      neteaseId: nid,
      song_name: song,
      singers: cleanHtml(singers),
      album: cleanAlbum((s.album || s.al)?.name),
      duration_sec: dur,
      duration: fmtSec(dur),
      cover_url: albumPicture(s),
      lossless: true,
      is_preview: [15,30,45,60].includes(dur) || /(试听|彩铃|铃声|片段)/.test(song),
    };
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
    hot:       { id: '3778678',    name: '网易云热歌 Top 100', desc: '网易云热歌榜前 100 首' },
    taste:     { id: '3778678',    name: '猜你喜欢 Top 100', desc: '结合你日常播放与收藏偏好动态推荐新歌与经典老歌' },
    new:       { id: '3779629',    name: '华语新歌榜',       desc: '网易云新歌榜' },
    classic:   { id: '5059642708', name: '经典老歌榜',       desc: '百听不厌的华语黄金年代经典与怀旧金曲' },
    soar:      { id: '19723756',   name: '网易云飙升榜',    desc: '网易云近期热度上升的歌曲' },
    cantonese: { id: '24381616', name: '粤语经典', desc: '港乐与粤语金曲' },
  };

  // Same domestic chart IDs as the desktop discovery service. Named lists
  // keep the originating provider and ordering even when another is down.
  const PHONE_CHARTS={
    qqHot:'QQ音乐热歌', kugouHot:'酷狗热歌', kuwoHot:'酷我热歌', miguHot:'咪咕热歌', appleHot:'Apple Music 热歌',
  };
  const loadingCharts=new Map();
  function fetchPhoneChart(key) {
    if (loadingCharts.has(key)) return loadingCharts.get(key);
    const read=(url,opts={})=>httpJson(url,{timeout:4000,publicLookup:true,...opts});
    const run=async()=>{
      if (key==='kugouHot') {
        const d=await read('https://mobiles.kugou.com/api/v3/rank/song?rankid=8888&page=1&pagesize=100&plat=2&version=9108');
        return kugouTracks(requireRows(d?.data?.info));
      }
      if (key==='kuwoHot') {
        const d=await read('https://kbangserver.kuwo.cn/ksong.s?from=pc&fmt=json&pn=0&rn=100&type=bang&data=content&id=16&show_copyright_off=0&pcmp4=1&isbang=1');
        return kuwoTracks(requireRows(d?.musiclist));
      }
      if (key==='appleHot') {
        const d=await read('https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/50/songs.json');
        return appleTracks(requireRows(d?.feed?.results));
      }
      if (key==='miguHot') {
        const d=await read('https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/querycontentbyId.do?columnId=27553319&needAll=0');
        return miguTracks(requireRows(d?.columnInfo?.contents).map(c=>c?.objectInfo));
      }
      if (key==='qqHot') {
        const body=JSON.stringify({detail:{module:'musicToplist.ToplistInfoServer',method:'GetDetail',
          param:{topId:26,offset:0,num:100}}});
        const d=await read('https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data='+encodeURIComponent(body),
          {headers:{Referer:'https://y.qq.com/'}});
        return qqTracks(requireRows(d?.detail?.data?.songInfoList));
      }
      throw Error('未知榜单');
    };
    const promise=run().then(list=>list.slice(0,100).map((t,i)=>({...t,rank:i+1})))
      .finally(()=>loadingCharts.delete(key));
    loadingCharts.set(key,promise);
    return promise;
  }

  const dailyArtist=t=>String(t.singers || '').split(CREDIT_SPLIT)[0].trim();
  function dailyArtistId(t) {
    const key=normClean(dailyArtist(t));
    return _ALIAS_LOOKUP.has(key) ? '#'+_ALIAS_LOOKUP.get(key) : key;
  }
  const dailyId=t=>dailyArtistId(t)+'/'+normClean(t.song_name);
  // Stable within the same day; an explicit reshuffle changes the seed.
  function dailyNoise(id) {
    let h=2166136261;
    for (let i=0;i<id.length;i++) h=Math.imul(h^id.charCodeAt(i),16777619);
    h=Math.imul(h^(h>>>16),0x45d9f3b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function dailyMix(groups, favorites=[], history=[], offset=0) {
    const seed=new Date().toDateString()+'/'+offset+'/';
    const recent=new Set(history.slice(0,35).map(dailyId));
    const known=new Set(favorites.map(dailyId));
    const seen=new Set(), lanes=[], selected=[], counts=new Map();
    // Keep the input feeds separate so an artist search cannot swamp the
    // charts. Prefer unfamiliar tracks; don't silently pad with previews.
    for (const list of groups) {
      const lane=[];
      for (const [index,t] of list.entries()) {
        if (!t?.song_name || t.is_preview || PREVIEW.test(t.song_name)) continue;
        const id=dailyId(t);
        if (seen.has(id)) continue;
        seen.add(id);
        const score=(recent.has(id) ? 3 : known.has(id) ? 1 : 0)+
          index/Math.max(list.length,12)*.65+dailyNoise(seed+id);
        lane.push({t,artist:dailyArtistId(t),score});
      }
      if (lane.length) lanes.push(lane.sort((a,b)=>a.score-b.score));
    }
    let cursor=0;
    const last=[];
    while (lanes.length && selected.length<100) {
      // Relax the spacing only when the remaining catalogue is too small.
      // A single reachable provider should still work offline or on failure.
      let chosen;
      for (const spacing of [8,3,1,0]) {
        for (let j=0;j<lanes.length;j++) {
          const n=(cursor+j)%lanes.length, lane=lanes[n];
          const index=lane.findIndex(({artist})=>{
            if (spacing>=3 && selected.length<24 && counts.get(artist)>=2) return false;
            return !spacing || !last.slice(-spacing).includes(artist);
          });
          if (index<0) continue;
          chosen=lane.splice(index,1)[0];
          if (!lane.length) lanes.splice(n,1);
          cursor=lane.length ? n+1 : n;
          break;
        }
        if (chosen) break;
      }
      if (!chosen) break;
      const {t,artist}=chosen;
      selected.push({...t,rank:selected.length+1});
      counts.set(artist,(counts.get(artist)||0)+1);
      last.push(artist);
    }
    return selected;
  }

  async function buildPersonalizedTop100(favorites = [], history = [], offset = 0) {
    const artists=new Map();
    for (const [tracks,weight] of [[favorites,2],[history.slice(0,50),1]]) {
      for (const t of tracks) {
        const id=dailyArtistId(t), name=dailyArtist(t);
        if (!id || /^(?:未知艺人|未知歌手|本地音乐|群星|unknown|various artists)$/i.test(name)) continue;
        artists.set(id,{name,weight:Math.min(12,(artists.get(id)?.weight||0)+weight)});
      }
    }
    const preferred=[...artists.values()].sort((a,b)=>b.weight-a.weight).slice(0,3);
    const groups=await collectBatches([
      fetchNetEasePlaylist('3778678',80).then(res=>res.tracks),
      fetchPhoneChart('qqHot'),fetchPhoneChart('kugouHot'),
      fetchNetEasePlaylist('5059642708',40).then(res=>res.tracks),
      fetchNetEasePlaylist('3779629',40).then(res=>res.tracks),
      ...preferred.map(({name})=>searchNetEaseDirect(name,10)),
    ],35,480,3700);
    const taste=groups.splice(5).flat();
    if (!groups.some(list=>list.length)) {
      groups.push(...await collectBatches([fetchPhoneChart('kuwoHot'),fetchPhoneChart('miguHot')],8,250,1900));
    }
    // If only one artist search answered, show the listener's other saved
    // songs as well. Never replace a good offline snapshot on total failure.
    const live=[taste,...groups];
    if (!live.some(list=>list.length)) return [];
    if (new Set(live.flat().map(dailyArtistId)).size<8) live.push(favorites,history.slice(0,50));
    return dailyMix(live,favorites,history,offset);
  }

  // Public playlist metadata only. The category labels and provider IDs follow
  // the desktop catalogue. A search term is never silently treated as a category.
  const PLAYLIST_CATEGORIES = {
    '全部精选': ['全部', 10000000, ''],
    '华语': ['华语', 165, 'mandopop'], '流行': ['流行', 6, 'pop'],
    '经典老歌': ['怀旧', 136, '90s classics'], '粤语': ['粤语', 166, 'cantopop'],
    '欧美': ['欧美', 167, 'billboard pop'], '日韩': ['日语', 168, 'jpop kpop'],
    '纯音乐': ['纯音乐', 15, 'instrumental'], '古风': ['古风', 194, 'chinese instrumental'],
    '民谣': ['民谣', 28, 'folk'], '摇滚': ['摇滚', 11, 'rock'],
    '说唱': ['说唱', 10, 'hip hop'], '电子': ['电子', 24, 'electronic'],
    '爵士': ['爵士', 21, 'jazz'], 'R&B': ['R&B/Soul', 8, 'rnb'],
    '学习专注': ['学习', 101, 'lofi study'], '深夜治愈': ['夜晚', 70, 'chill night'],
    '驾车兜风': ['驾车', 85, 'road trip'], '运动': ['运动', 99, 'workout'],
    '汽水热歌': ['网络歌曲', 3216, 'viral hits'], '影视原声': ['影视原声', 133, 'soundtracks'],
  };

  function sodaCover(cover) {
    const base=cover?.urls?.[0], uri=cover?.uri;
    if (!/^https:\/\/[\w.-]+\.douyinpic\.com\/img\/$/.test(base) || !uri || !/^[\w/-]+$/.test(uri)) return '';
    const template=cover.template_prefix;
    return base+uri+(/^tplv-[\w-]{1,50}$/.test(template) && uri.startsWith('tos-cn-i-')
      ? '~'+template+'-image.image' : '~c5_300x300.jpg');
  }
  async function sodaPlaylistRows(key,page) {
    const url='https://api.qishui.com/luna/search/playlist?aid=386088&q='+encodeURIComponent(key)+
      '&count=20&cursor='+((page-1)*20)+'&device_platform=web&app_name=luna&search_type=playlist';
    const data=await httpJson(url,{publicLookup:true,preciseIds:true,timeout:2600,
      ua:'Attune (catalogue; https://github.com/FuerYang0624/Attune)'});
    const items=new Map();
    for (const group of data.result_groups || []) {
      for (const row of group.data || []) {
        const pl=row.entity?.playlist;
        if (!pl?.title || !/^\d{8,24}$/.test(pl.id) || !Number(pl.count_tracks)) continue;
        items.set(String(pl.id),pl);
      }
    }
    return [...items.values()];
  }

  async function browseMobilePlaza(platform = 'all', category = '全部精选', page = 1, query = '', onBatch = null) {
    const knownCategory = Object.prototype.hasOwnProperty.call(PLAYLIST_CATEGORIES, category);
    const [neteaseCat, qqCat, globalCat] = PLAYLIST_CATEGORIES[knownCategory ? category : '全部精选'];
    const keyword = String(query || (!knownCategory ? category : '')).trim();
    const categoryText = knownCategory && category !== '全部精选' ? category : '';
    const term = [keyword, categoryText].filter(Boolean).join(' ');
    const encoded = encodeURIComponent(term);
    const pg = Math.max(1, Math.floor(Number(page) || 1)), limit = 16, offset = (pg - 1) * limit;
    const get = (url, referer) => httpJson(url, { headers: referer ? { Referer: referer } : {}, timeout: 4800, publicLookup:true });
    const plain = text => cleanHtml(text).replace(/<[^>]*>/g, '').trim();
    const readable = text => /\uFFFD/.test(text) ? '' : plain(text);
    const card = (source, id, title, cover, count, creator) => ({
      id: source + ':' + String(id), rawId: String(id), platform: source,
      title: readable(title), cover: String(cover || '').replace(/^\/\//, 'https://').replace(/^http:/, 'https:'),
      sub: [Number(count) > 0 ? Number(count) + ' 首' : '', readable(creator)].filter(Boolean).join(' · '),
    });

    async function netease(search = keyword && term) {
      const url = search
        ? 'https://music.163.com/api/cloudsearch/pc?s=' + encodeURIComponent(search) + '&type=1000'
        : 'https://music.163.com/api/playlist/list?cat=' + encodeURIComponent(neteaseCat) + '&order=hot';
      const d = await get(url + '&limit=' + limit + '&offset=' + offset, 'https://music.163.com/');
      const rows = search ? d?.result?.playlists : d?.playlists;
      return (rows || []).filter(p => p?.id).map(p => card('netease', p.id, p.name,
        p.coverImgUrl || p.picUrl, p.trackCount, p.creator?.nickname));
    }
    async function qq() {
      const base = 'https://c.y.qq.com/';
      const read = async path => {
        const d = await httpJson(base + path + '&inCharset=utf8&outCharset=utf-8', {
          qqPlaza:true, headers:{Referer:'https://y.qq.com/'}, timeout:3800,
        });
        return requireRows(d?.data?.list).filter(p => p?.dissid && readable(p.dissname));
      };
      const tags = () => read('splcloud/fcgi-bin/fcg_get_diss_by_tag.fcg?picmid=1&format=json&platform=yqq.json'
        + '&categoryId=' + qqCat + '&sortId=5&sin=' + offset + '&ein=' + (offset + limit - 1));
      const search = () => read('soso/fcgi-bin/client_music_search_songlist?remoteplace=txt.yqq.playlist&format=json'
        + '&searchid=1&flag_qc=0&page_no=' + (pg - 1) + '&num_per_page=' + limit
        + '&query=' + (encoded || encodeURIComponent('华语精选')));
      const rows = keyword ? await search() : await firstBatch(tags,search,400);
      return rows.map(p => card('qq', p.dissid, p.dissname,
        p.imgurl || p.logo || p.picurl, p.song_count || p.songnum, p.creator?.name));
    }
    async function kugou() {
      const search = async () => {
        const d=await get('https://mobiles.kugou.com/api/v3/search/special?format=json&keyword=' +
          (encoded || encodeURIComponent('华语精选')) + '&page=' + pg + '&pagesize=' + limit);
        return d?.data?.info || [];
      };
      const featured = async () => (await get('https://m.kugou.com/plist/index&json=true&page=' + pg))?.plist?.list?.info || [];
      const rows = term ? await search() : await firstBatch(featured,search,700);
      return (rows || []).filter(p => p?.specialid).map(p => card('kugou', p.specialid, p.specialname,
        String(p.imgurl || '').replace('{size}', '400'), p.songcount, p.nickname || p.username));
    }
    async function kuwo() {
      const base = 'https://m.kuwo.cn/newh5app/wapi/api/www/';
      const path = term ? 'search/searchPlayListBykeyWord?key=' + encoded : 'classify/playlist/getRcmPlayList?order=hot';
      const d = await get(base + path + '&pn=' + pg + '&rn=' + limit, 'https://www.kuwo.cn/');
      const rows = term ? d?.data?.list : d?.data?.data;
      return (rows || []).filter(p => p?.id).map(p => card('kuwo', p.id, p.name, p.img, p.total, p.uname));
    }
    async function migu() {
      const url = 'https://pd.musicapp.migu.cn/MIGUM3.0/v1.0/content/search_all.do?text='
        + (encoded || encodeURIComponent('华语精选')) + '&pageNo=' + pg + '&pageSize=' + limit
        + '&searchSwitch=' + encodeURIComponent('{"songlist":1}');
      const d = await get(url);
      return (d?.songListResultData?.result || []).filter(p => p?.id).map(p => card('migu',
        p.id, p.name, p.musicListPicUrl, p.musicNum, p.creatorName));
    }
    async function global() {
      const q = [keyword, globalCat].filter(Boolean).join(' ');
      const path = q ? 'search/playlist?q=' + encodeURIComponent(q) + '&' : 'chart/0/playlists?';
      const d = await get('https://api.deezer.com/' + path + 'limit=' + limit + '&index=' + offset);
      return (d?.data || []).filter(p => p?.id).map(p => card('deezer', p.id, p.title,
        p.picture_medium || p.picture_big, p.nb_tracks, p.user?.name));
    }
    // The public Qishui catalogue advances 20 positions even when fewer
    // cards are visible. Keep its string IDs intact across platforms.
    async function soda() {
      const key=keyword ? term : categoryText ? '汽水音乐 '+categoryText : '汽水音乐 抖音热歌';
      const native=await sodaPlaylistRows(key,pg).catch(()=>[]);
      if (native.length) return native.map(p=>card('soda',p.id,p.title,sodaCover(p.url_cover),
        p.count_tracks,p.owner?.nickname || p.owner?.public_name));
      if (platform==='all' && keyword) return [];
      // Preserve the provider on topics supplied by another catalogue.
      let rows = await netease(key);
      if (rows.length < 4 && categoryText && !keyword) {
        const more = await netease('抖音 ' + categoryText).catch(()=>[]);
        rows = [...new Map([...rows, ...more].map(row=>[row.id,row])).values()];
      }
      return rows.map(row=>({...row, collection:'soda'}));
    }
    const providers = { netease, qq, kugou, kuwo, migu, soda, global };
    const load = async provider => (await provider()).filter(row => row.title).slice(0,provider===soda ? 20 : limit);
    if (platform !== 'all') {
      if (!Object.prototype.hasOwnProperty.call(providers, platform)) return [];
      return load(providers[platform]);
    }

    // A full first page from one provider says nothing about the others.
    // A late overseas catalogue may append cards but never holds up domestic results.
    const selected=Object.values(providers);
    const batches=selected.map(()=>[]);
    const interleave=rows=>{
      const out=[], seen=new Set();
      const pages=Math.max(0,...rows.map(batch=>batch.length));
      for (let i=0;i<pages;i++) for (const list of rows) {
        const row=list[i];
        if (!row || seen.has(row.id)) continue;
        seen.add(row.id);
        out.push(row);
      }
      return out;
    };
    let responses=0;
    const tasks=selected.map(async (provider,i)=>{
      const rows=await load(provider);
      responses++;
      batches[i]=rows;
      if (onBatch && rows.length) onBatch(interleave(batches));
      return rows;
    });
    if (!onBatch) return interleave(await collectBatches(tasks,1,1000,5100));
    await Promise.allSettled(tasks);
    if (!responses) throw Error('暂时无法连接歌单平台');
    return interleave(batches);
  }

  // Index and detail endpoints use different metadata shapes. Keep a bounded
  // page window, preserve server order and stop on a repeated last page.
  const playlistLimit=2000;
  async function playlistPages(load, pageSize, onFirst) {
    const tracks=[],seen=new Set(), max=playlistLimit;
    let partial=false;
    let name='',cover='';
    function add(batch) {
      name ||= batch.name;
      cover ||= batch.cover;
      const start=tracks.length;
      for (const t of batch.tracks) {
        if (seen.has(t.id) || tracks.length>=max) continue;
        seen.add(t.id);
        tracks.push({...t,rank:tracks.length+1});
      }
      return start<tracks.length;
    }
    const first=await load(1);
    add(first);
    const count=Number(first.total)||0;
    if (tracks.length && (count>first.size || !count && first.size===pageSize)) onFirst?.(tracks.slice());
    if (count>first.size && first.size) {
      const pages=Math.min(68,Math.ceil(Math.min(max,count)/(first.step || pageSize)));
      for (let n=2;n<=pages;n+=4) {
        const group=await Promise.all(Array.from({length:Math.min(4,pages-n+1)},
          (_,i)=>load(n+i).catch(()=>load(n+i)).catch(()=>null)));
        let added=false;
        for (const batch of group) {
          if (!batch) partial=true;
          else if (add(batch)) added=true;
        }
        if (!added) break;
      }
    } else if (!count && first.size===pageSize) {
      for (let n=2;n<=Math.ceil(max/pageSize);n++) {
        const batch=await load(n).catch(()=>null);
        if (!batch || !add(batch) || batch.size<pageSize) break;
      }
    }
    return {name,cover:cover || tracks[0]?.cover_url || '',tracks,partial:partial || count>tracks.length,total:count};
  }

  function miguTracks(list) {
    return list.filter(t=>t?.songName).map(t=>{
      const name=cleanHtml(t.songName);
      const singers=cleanHtml(t.singer || (t.singerList || []).map(a=>a?.name || a?.singerName).filter(Boolean).join(' / ') || '未知艺人');
      const duration=trackSeconds({duration:t.duration || t.length,duration_sec:t.duration || t.length});
      const id=t.contentId || t.copyrightId || t.songId || name+'::'+singers;
      return {id:'migu:'+id, source:t.contentId ? 'migu' : 'migu_import',sourceLabel:'咪咕',
        miguContentId:String(t.contentId || ''),miguCopyrightId:String(t.copyrightId || ''),
        song_name:name,singers,album:cleanAlbum(t.album),duration_sec:duration,duration:fmtSec(duration),
        cover_url:String(t.albumImgs?.[0]?.img || t.img2 || t.img1 || t.img3 || '').replace(/^http:/,'https:'),
        is_preview:PREVIEW.test(name)};
    });
  }

  async function fetchMiguPlaylist(id,onFirst) {
    // The API caps responses at 50 but offsets by the *requested* size.
    // With 80 it silently skipped entries 51–80, 131–160, and so on.
    return playlistPages(async page=>{
      const url='https://app.c.nf.migu.cn/MIGUM3.0/resource/playlist/song/v2.0?pageNo='+page+'&pageSize=50&playlistId='+encodeURIComponent(id);
      const {data}=await httpJson(url,{timeout:5200,publicLookup:true});
      const list=requireRows(data?.songList);
      return {name:cleanHtml(data.title || data.playlistName || '咪咕歌单 '+id),size:list.length,
        total:data.totalCount || data.total || data.musicNum,tracks:miguTracks(list)};
    },50,onFirst);
  }

  async function fetchKugouPlaylist(id,onFirst) {
    return playlistPages(async page=>{
      const url='https://mobiles.kugou.com/api/v3/special/song?specialid='+encodeURIComponent(id)+
        '&page='+page+'&pagesize=50&plat=2&version=9108';
      const {data}=await httpJson(url,{timeout:5200,publicLookup:true});
      const list=requireRows(data?.info);
      return {name:cleanHtml(data.specialname || '酷狗歌单 '+id),size:list.length,total:data.total,tracks:kugouTracks(list)};
    },50,onFirst);
  }

  function deezerTracks(list) {
    return list.filter(t=>t?.id && t.title).map(t=>{
      const dur=Number(t.duration)||0;
      return {
        id:'deezer:'+t.id,source:'deezer_import',sourceLabel:'Deezer · 目录',catalog_only:true,
        song_name:cleanHtml(t.title),singers:cleanHtml(t.artist?.name || '未知艺人'),
        album:cleanAlbum(t.album?.title),duration_sec:dur,duration:fmtSec(dur),
        cover_url:String(t.album?.cover_medium || t.album?.cover_big || '').replace(/^http:/,'https:'),
      };
    });
  }

  async function fetchDeezerPlaylist(plId,onFirst) {
    return playlistPages(async page=>{
      const url='https://api.deezer.com/playlist/'+encodeURIComponent(plId)+'/tracks?limit=80&index='+(page-1)*80;
      const d=await httpJson(url,{timeout:5200,publicLookup:true});
      const list=requireRows(d?.data);
      return {name:'Deezer 歌单 '+plId,tracks:deezerTracks(list),total:d.total,size:list.length};
    },80,onFirst);
  }

  // Only metadata is used. Never return preview URLs, player tokens or an
  // inferred lossless flag from a directory listing.
  function appleTracks(list) {
    return list.filter(t=>(t?.trackId || t?.id) && (t.trackName || t.name)).map(t=>{
      const dur=Math.round((Number(t.trackTimeMillis)||0)/1000);
      return {
        id:'apple:'+(t.trackId || t.id),source:'apple_catalog',sourceLabel:'Apple Music · 目录',catalog_only:true,
        song_name:cleanHtml(t.trackName || t.name),singers:cleanHtml(t.artistName || '未知艺人'),
        album:cleanAlbum(t.collectionName),duration_sec:dur,duration:dur ? fmtSec(dur) : '—',
        cover_url:String(t.artworkUrl100 || '').replace('100x100bb','300x300bb'),
      };
    });
  }

  async function publicDirectory(keyword,source,page) {
    const apple=source==='apple', limit=apple ? 18 : 16;
    const term=encodeURIComponent(keyword), offset=(page-1)*limit;
    // iPhone browser identifiers trigger a musics:// redirect. Request the
    // public JSON catalogue, keeping redirects and credentials disabled.
    if (apple && offset>=200) return [];
    const url=apple ? 'https://itunes.apple.com/search?country=us&entity=song&media=music&limit='+Math.min(200,offset+limit)+'&term='+term
      : 'https://api.deezer.com/search/track?limit=16&index='+offset+'&q='+term;
    const data=await httpJson(url,{timeout:3200,publicLookup:true,ua:'Attune (music catalogue)',headers:{Accept:'application/json'}});
    return apple ? appleTracks(requireRows(data?.results).slice(offset,offset+limit)) : deezerTracks(requireRows(data?.data));
  }

  const SCENE_RADIOS = [
    { id: 'chinese_classic', title: '华语经典', sub: '百听不厌的黄金金曲', cover: './radios/chinese_classic.jpg', neteaseId: '3778678', queries: ['晴天 周杰伦', '遇见 孙燕姿', '十年 陈奕迅', '江南 林俊杰', '青花瓷 周杰伦', '我怀念的 孙燕姿', '演员 薛之谦', '七里香 周杰伦'] },
    { id: 'focus_study',     title: '科研专注', sub: '纯净钢琴与写作心流', cover: './radios/focus_study.jpg',     neteaseId: '71385702', queries: ['River Flows in You Yiruma', 'Summer 久石让', 'Time Hans Zimmer', 'Kiss the Rain Yiruma', '千与千寻 久石让', 'Merry Christmas Mr Lawrence 坂本龙一'] },
    { id: 'night_chill',     title: '深夜治愈', sub: '温柔晚安伴眠旋律',   cover: './radios/night_chill.jpg',     neteaseId: '3136952023', queries: ['消愁 毛不易', '大鱼 周深', '克卜勒 孙燕姿', '小幸运 田馥甄', '起风了 买辣椒也用券', '匆匆那年 王菲'] },
    { id: 'cantonese',       title: '港乐黄金', sub: '维港晚风与粤语情怀', cover: './radios/cantonese.jpg',       neteaseId: '24381616', queries: ['海阔天空 Beyond', '浮夸 陈奕迅', '红日 李克勤', '千千阙歌 陈慧娴', '风继续吹 张国荣', '富士山下 陈奕迅'] },
    { id: 'workout',         title: '运动燃脂', sub: '140BPM 高能夜跑节拍', cover: './radios/workout.jpg',        neteaseId: '2809513713', queries: ['Believer Imagine Dragons', 'Faded Alan Walker', 'Shape of You Ed Sheeran', '孤勇者 陈奕迅', 'Uptown Funk Bruno Mars'] },
    { id: 'global_pop',      title: '欧美热单', sub: 'Billboard 流行精选',  cover: './radios/global_pop.jpg',      neteaseId: '60198',    queries: ['Blinding Lights The Weeknd', 'Levitating Dua Lipa', 'Starboy The Weeknd', 'Counting Stars OneRepublic', 'City of Stars'] },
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

  // ---------------- All-Platform Full 300–500+ Song Playlist Import (NetEase / QQ / Kuwo / Kugou / Qishui / Text) ----------------
  async function fetchNetEasePlaylist(playlistId, limit = playlistLimit, originalRanks = false, onFirst) {
    const load = async version => {
      const d = await httpJson(`https://music.163.com/api/${version}/playlist/detail?id=${encodeURIComponent(playlistId)}&n=${limit}`, {
        headers: { Referer: 'https://music.163.com/' }, publicLookup:true, timeout:limit <= 100 ? 4800 : 10000,
      });
      return d?.playlist?.tracks?.length || d?.playlist?.trackIds?.length ? [d.playlist] : [];
    };
    const [pl] = await firstBatch(()=>load('v6'),()=>load('v3'),limit <= 100 ? 1300 : 3200);
    if (!pl) return { name: '', cover: '', tracks: [] };
    const byId = new Map();
    for (const tr of (pl.tracks || [])) {
      if (tr && tr.id) byId.set(String(tr.id), tr);
    }
    const allIds = (pl.trackIds || []).map(x => String(x && x.id || '')).filter(Boolean).slice(0, limit);
    const positions = new Map(allIds.map((id, i) => [id, i + 1]));
    const missing = allIds.filter(id => !byId.has(id));
    if (missing.length) {
      if (onFirst) {
        const prefix=[];
        for (const id of allIds) {
          if (!byId.has(id)) break;
          prefix.push(byId.get(id));
        }
        if (prefix.length) onFirst(playlistCloudTracks(prefix,positions,originalRanks));
      }
      const chunks = [];
      for (let i = 0; i < missing.length; i += 100) chunks.push(missing.slice(i, i + 100));
      const loadChunk = async ch => {
        try {
          const cParam = encodeURIComponent(JSON.stringify(ch.map(id => ({ id: Number(id) }))));
          const r2 = await httpJson(`https://music.163.com/api/v3/song/detail?c=${cParam}`, {
            headers: { Referer: 'https://music.163.com/' },
            timeout: limit <= 100 ? 3200 : 10000,
          });
          return (r2 && r2.songs) || [];
        } catch { return []; }
      };
      for (let i=0;i<chunks.length;i+=4) {
        const batches=await Promise.all(chunks.slice(i,i+4).map(loadChunk));
        for (const song of batches.flat()) if (song?.id) byId.set(String(song.id),song);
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
      if (id && !(originalRanks && positions.size) && !seen.has(id)) { seen.add(id); ordered.push(tr); }
    }
    const tracks=playlistCloudTracks(ordered.slice(0,limit),positions,originalRanks);
    return {name:cleanHtml(pl.name),cover:String(pl.coverImgUrl || '').replace(/^http:/,'https:'),tracks,
      total:Number(pl.trackCount) || allIds.length,partial:tracks.length<(Number(pl.trackCount) || allIds.length)};
  }
  function playlistCloudTracks(list,positions,originalRanks) {
    return list.map((tr, idx) => {
      const singers = (tr.ar || []).map(a => a.name).filter(Boolean).join(' / ') || '未知艺人';
      const durSec = Math.round((Number(tr.dt) || 0) / 1000);
      return {
        id: `netease:${tr.id}`,
        source: 'netease_chart',
        sourceLabel: '网易云',
        neteaseId: String(tr.id),
        rank: originalRanks ? (positions.get(String(tr.id)) || idx + 1) : idx + 1,
        song_name: cleanHtml(tr.name),
        singers: cleanHtml(singers),
        album: cleanAlbum(tr.al && tr.al.name),
        duration_sec: durSec,
        duration: fmtSec(durSec),
        cover_url: albumPicture(tr),
        lossless: true,
        is_preview: false,
      };
    });
  }

  function qqListId(url) {
    // Do not accidentally use a share author's uid, songid or tracking id.
    const id = value => value.match(/\/(?:playlist|songlist|taoge)\/(\d{6,14})(?!\d)/i)?.[1] ||
      value.match(/[?&#](?:disstid|dissid|playlistid|id)=(\d{6,14})(?!\d)/i)?.[1];
    const plain = id(url);
    if (plain) return plain;
    try { return id(decodeURIComponent(url)); } catch { return ''; }
  }

  async function fetchQQPlaylist(disstid,onFirst) {
    // Official QQ musicu.fcg uniform_get_Dissinfo with FULL 30-step dynamic pagination (imports 300–500+ tracks completely!)
    const fetchPage = async (begin, num = 60, withMeta = false) => {
      const endpoint = 'https://u.y.qq.com/cgi-bin/musicu.fcg';
      const body = JSON.stringify({
        req_0: {
          module: 'music.srfDissInfo.aiDissInfo', method: 'uniform_get_Dissinfo',
          param: {
            disstid: Number(disstid),
            userinfo: withMeta ? 1 : 0, tag: withMeta ? 1 : 0, orderlist: 1,
            song_begin: begin, song_num: num, onlysonglist: withMeta ? 0 : 1, ctx: 1,
          },
        },
      });
      // This method only reads public metadata. Some mobile networks reject
      // JSON POSTs. Both forms use the same provider, playlist ID and offset.
      const read = async post => {
        const d = await withBudget(httpJson(post ? endpoint : endpoint+'?format=json&data='+encodeURIComponent(body), {
          ua: UA_DESKTOP, timeout:5500, headers:{Referer:'https://y.qq.com/',
            ...(post ? {'Content-Type':'application/json'} : {})},
          ...(post ? {method:'POST',body} : {}),
        }),5500,null);
        const data = d?.req_0?.data;
        return data?.songlist?.length ? [data] : [];
      };
      return (await firstBatch(()=>read(false),()=>read(true),900))[0] || {};
    };

    let step=30;
    return playlistPages(async page=>{
      const d=await fetchPage((page-1)*step,step,page===1);
      const rows=d.songlist || [];
      if (page===1 && !rows.length) throw Error('未读取到 QQ 音乐歌单，请确认该歌单为公开状态');
      if (page===1) step=rows.length;
      const info=d.dirinfo || {};
      return {name:cleanHtml(info.title || 'QQ歌单 '+disstid),cover:info.picurl || '',step,
        size:rows.length,total:d.total_song_num || info.songnum,tracks:qqTracks(rows,true)};
    },30,onFirst);
  }

  function kuwoTracks(list) {
    return list.filter(it=>it?.name).map(it=>{
      const rid=String(it.rid || it.musicrid || it.id || '').replace(/^MUSIC_/,'');
      const dur=Number(it.duration)||0;
      const name=cleanHtml(it.name);
      const singers=cleanHtml(String(it.artist || '未知艺人').replace(/&/g,' / '));
      const pic=it.pic || it.albumPic || it.albumpic || it.pic120 || '';
      return {id:'kuwo:'+(rid || name+'::'+singers),source:rid ? 'kuwo' : 'kuwo_import',
        sourceLabel:'酷我',rid,song_name:name,singers,album:cleanAlbum(it.album),
        duration_sec:dur,duration:fmtSec(dur),is_preview:PREVIEW.test(name),
        cover_url:pic && !/^https?:/.test(pic) ? 'https://img4.kuwo.cn/star/albumcover/'+pic.replace(/^\/+/,'') :
          pic.replace(/^http:/,'https:')};
    });
  }

  async function fetchKuwoPlaylist(pid,onFirst) {
    const id=encodeURIComponent(pid);
    let legacyList=false;
    const load=async (page,legacy)=>{
      const url=legacy ? 'https://nplserver.kuwo.cn/pl.svc?op=getlistinfo&pid='+id+'&pn='+(page-1)+
        '&rn=100&encode=utf8&keyset=pl2012&identity=kuwo&pcmp4=1' :
        'https://m.kuwo.cn/newh5app/wapi/api/www/playlist/playListInfo?pid='+id+'&pn='+page+'&rn=100';
      const res=await httpJson(url,{timeout:4600,publicLookup:true,headers:{Referer:'https://www.kuwo.cn/'}});
      const d=legacy ? res : res?.data;
      const list=legacy ? d?.musiclist : d?.musicList;
      if (!Array.isArray(list) || !list.length) return [];
      return [{legacy,name:cleanHtml(d.name || d.title || '酷我歌单 '+pid),cover:d.pic || '',total:d.total || d.musicnum,
        size:list.length,tracks:kuwoTracks(list)}];
    };
    return playlistPages(async page=>{
      // Do not splice pages from two catalogues. The old endpoint can
      // return another page order (or page 1) even for the same playlist.
      const [data]=page===1 ? await firstBatch(()=>load(1,false),()=>load(1,true),1450) :
        await load(page,legacyList);
      if (!data) throw Error('未读取到酷我歌单');
      if (page===1) legacyList=data.legacy;
      return data;
    },100,onFirst);
  }

  async function fetchWebPagePlaylist(targetUrl, platformHint = '外部歌单') {
    const res = await httpRequest(targetUrl, { ua: UA_DESKTOP, timeout: 12000 });
    const finalUrl = res.url || targetUrl;
    const html = res.text || '';

    // Check if a shortlink redirected into NetEase / QQ / Kuwo!
    const neM = finalUrl.match(/music\.163\.com.*?(?:playlist\?.*?id=|playlist\/)(\d+)/i);
    if (neM) return fetchNetEasePlaylist(neM[1], 120);
    const qqM = (/qq\.com/i.test(finalUrl) && qqListId(finalUrl)) ||
      html.match(/(?:disstid|dissid)["']?\s*[:=]\s*["']?(\d{6,14})/i)?.[1];
    if (qqM) return fetchQQPlaylist(qqM);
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
    return {name:plName,cover:coverUrl,tracks,partial,total};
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

  async function fetchQishuiPlaylist(targetUrl, onFirst=null, firstPageOnly=false) {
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
    let coverUrl='', partial=false, total=0;
    let plName = `汽水歌单 ${plId}`, cursor = '0';
    for (let page = 0; page < 25; page++) {
      let d = null;
      for (const host of ['https://api.qishui.com', 'https://beta-luna.douyin.com']) {
        try {
          const jd = await httpJson(
            `${host}/luna/pc/playlist/detail?playlist_id=${encodeURIComponent(plId)}&cursor=${encodeURIComponent(cursor)}&cnt=20&aid=386088&device_platform=web&channel=pc_web`,
            { headers: lunaHdrs, ua: lunaHdrs['User-Agent'], publicLookup:true,preciseIds:true,timeout: firstPageOnly ? 1350 : 4800 }
          );
          if (jd && (jd.media_resources || jd.playlist)) { d = jd; break; }
        } catch {}
      }
      if (!d) {partial=true;break;}
      coverUrl ||= sodaCover(d.playlist?.url_cover);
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
        const cover=sodaCover(covObj);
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
          catalog_only: true,
          _syncTitle: true,
          is_preview: false,
        });
        added++;
      }
      total=Number(d.playlist?.count_tracks) || total;
      partial=total>tracks.length || (!total && d.has_more===true);
      if (page===0 && tracks.length && partial) onFirst?.(tracks.slice());
      if (firstPageOnly) break;
      cursor = (d.next_cursor != null && String(d.next_cursor) !== '' && String(d.next_cursor) !== cursor) ? String(d.next_cursor) : String(tracks.length);
      if (added === 0 || (total > 0 && tracks.length >= total) || d.has_more === false) break;
    }
    if (!tracks.length) throw new Error('未能读取该汽水歌单，请确认歌单已设为公开可见');
    return {name:plName,cover:coverUrl,tracks,partial,total};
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
      if (m) return fetchNetEasePlaylist(m[1]);
    }
    // 2. Direct QQ Music URL
    if (/qq\.com/i.test(url)) {
      const id = qqListId(url);
      if (id) return fetchQQPlaylist(id);
      return fetchWebPagePlaylist(url, 'QQ音乐');
    }
    if (/kugou\.com/i.test(url)) {
      const id=url.match(/(?:\/single\/|[?&](?:specialid|id)=)(\d+)/i)?.[1];
      if (id) {
        const result=await fetchKugouPlaylist(id).catch(()=>null);
        if (result?.tracks.length) return result;
      }
    }
    // 3. Direct Kuwo URL
    if (/kuwo\.cn/i.test(url)) {
      const m = url.match(/playlist_detail\/(\d+)/) || url.match(/pid=(\d+)/);
      if (m) return fetchKuwoPlaylist(m[1]);
      return fetchWebPagePlaylist(url, '酷我');
    }
    // Prefer structured catalogues over extracting titles from share pages.
    if (/migu\.cn/i.test(url)) {
      const m = url.match(/(?:playlist\/|[?&](?:playlistId|id)=)(\d+)/i);
      if (m) return fetchMiguPlaylist(m[1]);
    }
    if (/deezer\.com/i.test(url)) {
      const m = url.match(/playlist\/(\d+)/i);
      if (m) return fetchDeezerPlaylist(m[1]);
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
  function matchingEdition(song, artist, duration, target, singer, seconds) {
    if (!song || !target || versionTagOf({song_name:song}) !== versionTagOf({song_name:target})) return false;
    const norm = x => foldTrad(String(x || '').toLowerCase())
      .replace(/[\(\[（【].*?[\)\]）】]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
    const title = norm(target), candidate = norm(song);
    if (!title || !candidate || !(title.includes(candidate) || candidate.includes(title))) return false;
    const lead = norm(String(singer || '').split(/[\/,&、，]/)[0]);
    if (lead && !['未知艺人', '本地音乐'].includes(lead) && artist && !norm(artist).includes(lead)) return false;
    return !(seconds > 25 && duration > 25 && Math.abs(duration - seconds) > 12);
  }

  async function findNetEaseId(songName, singers, durationSec = 0) {
    try {
      const mainArtist = String(singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${songName} ${mainArtist}`.trim();
      const songs = await searchNetEaseDirect(q,10);
      if (!songs.length) return '';
      const norm = (x) => foldTrad(String(x || '').toLowerCase()).replace(/[\(\[（【].*?[\)\]）】]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
      const nt = norm(songName), na = norm(mainArtist);
      let best = null, bestSc = -999;
      for (const s of songs) {
        let sc = 0;
        const ct = norm(s.song_name);
        const ca = norm(s.singers);
        if (nt && ct === nt) sc += 50;
        else if (nt && (ct.includes(nt) || nt.includes(ct))) sc += 25;
        if (na && ca.includes(na)) sc += 40;
        const dur = s.duration_sec;
        if (!matchingEdition(s.song_name, ca, dur, songName, mainArtist, durationSec)) continue;
        if (durationSec > 20 && dur > 20) {
          const diff = Math.abs(dur - durationSec);
          if (diff <= 3) sc += 32;
          else if (diff <= 8) sc += 16;
          else if (diff > 28) sc -= 28;
        }
        if (sc > bestSc) { bestSc = sc; best = s; }
      }
      return best ? best.neteaseId : '';
    } catch { return ''; }
  }

  async function fetchQQSyncedLyrics(songName, singers, durationSec = 0) {
    try {
      const mainArtist = String(singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${songName} ${mainArtist}`.trim();
      const list = await searchQQDirect(q,8,1,true);
      if (!list.length) return null;
      const norm = (x) => foldTrad(String(x || '').toLowerCase()).replace(/[\(\[（【].*?[\)\]）】]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
      const nt = norm(songName), na = norm(mainArtist);
      let best = null, bestSc = -999;
      for (const s of list) {
        if (!s.qqMid) continue;
        let sc = 0;
        const ct = norm(s.song_name);
        const ca = norm(s.singers);
        if (nt && ct === nt) sc += 55; else if (nt && (ct.includes(nt) || nt.includes(ct))) sc += 25;
        if (na && ca.includes(na)) sc += 40;
        const dur = s.duration_sec;
        if (!matchingEdition(s.song_name, ca, dur, songName, mainArtist, durationSec)) continue;
        if (durationSec > 20 && dur > 20) {
          const diff = Math.abs(dur - durationSec);
          if (diff <= 2) sc += 70; else if (diff <= 5) sc += 40; else if (diff > 20) sc -= 45;
        }
        if (sc > bestSc) { bestSc = sc; best = s; }
      }
      if (!best || bestSc < 25) return null;
      const lr = await httpJson(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${encodeURIComponent(best.qqMid)}&format=json&nobase64=1`, {
        headers: { Referer: 'https://y.qq.com/' }, timeout: 4500,
      });
      const lrc = (lr && lr.lyric) || '';
      const tlyric = (lr && lr.trans) || '';
      if (parseLRC(lrc).length >= 5) return { sc: bestSc + 10, lrc, tlyric };
    } catch {}
    return null;
  }

  async function fetchNetEaseLyrics(track) {
    track=mobileRecording(track);
    const dur = Number(track.duration_sec) || 0;
    const source = channelKey(track.source);
    const fits = lrc => {
      const lines = parseLRC(lrc);
      return lines.length >= 5 && (dur <= 25 || lines[lines.length - 1].t <= dur + 6);
    };
    // A merged queue item may contain IDs for several different recordings.
    const directQQTask = (async () => {
      const mid = source === 'qq' && track.qqMid;
      if (!mid) return null;
      try {
        const lr = await httpJson(`https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${encodeURIComponent(mid)}&format=json&nobase64=1`, {
          headers: { Referer: 'https://y.qq.com/' }, timeout: 3800,
        });
        const lrc = (lr && lr.lyric) || '';
        const tlyric = (lr && lr.trans) || '';
        if (fits(lrc)) return { sc: 300, lrc, tlyric };
      } catch {}
      return null;
    })();
    // Give the actual recording ID a head start. If that endpoint stalls,
    // launch the other domestic provider, retaining the original request.
    const directQQ = source === 'qq' && track.qqMid;
    let qqMiss = false;
    if (directQQ) {
      const hit = await withBudget(directQQTask,450,undefined);
      if (hit) return hit;
      qqMiss = hit===null;
    }
    const neTask = (async () => {
      const exact = source === 'netease_direct' && track.neteaseId;
      let nid = exact;
      if (!nid) nid = await findNetEaseId(track.song_name, track.singers, dur);
      if (!nid) return null;
      try {
        const d = await httpJson(`https://music.163.com/api/song/lyric?id=${encodeURIComponent(nid)}&lv=1&tv=1`, {
          headers: { Referer: 'https://music.163.com/' }, timeout: 5000,
        });
        const lrc = (d && d.lrc && d.lrc.lyric) || '';
        const tlyric = (d && d.tlyric && d.tlyric.lyric) || '';
        if (fits(lrc)) return { sc: exact ? 300 : 108, lrc, tlyric, neteaseId: nid };
      } catch {}
      return null;
    })();
    const cleanTitle = String(track.song_name || '').replace(/[\(（\[【]原唱[^)）\]】]*[)）\]】]/g, '').trim();
    if (source === 'netease_direct' && track.neteaseId) {
      const hit = await withBudget(neTask,450,null);
      if (hit) return hit;
    }
    const tasks=[directQQTask,neTask];
    if (!directQQ || qqMiss) tasks.push(fetchQQSyncedLyrics(cleanTitle, track.singers, dur));
    // Empty responses must not win. A valid timed lyric should not wait
    // for the losing provider's full search and lyric timeouts.
    const firstTimed=lookups=>new Promise(resolve=>{
      let remaining=lookups.length;
      for (const task of lookups) task.then(value=>{
        if (value && fits(value.lrc)) resolve(value);
      }).catch(()=>{}).finally(()=>{ if (!--remaining) resolve(null); });
    });
    const domestic=firstTimed(tasks);
    const hit=await withBudget(domestic,2400,null);
    if (hit) return hit;
    const baseNid = track.neteaseId || '';
    // A slow catalogue can still finish after the backup search starts.
    // Bound the whole fallback rather than adding every host timeout.
    let finished=false;
    const backup=(async()=>{
      try {
        const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
        const lrUrl = `https://lrclib.net/api/search?track_name=${encodeURIComponent(track.song_name)}${mainArtist ? '&artist_name=' + encodeURIComponent(mainArtist) : ''}`;
        const arr = await httpJson(lrUrl, { timeout: 2400 }).catch(() => []);
        if (Array.isArray(arr) && arr.length) {
          const best = arr.filter(x => x && x.syncedLyrics &&
            matchingEdition(x.trackName, x.artistName, x.duration, cleanTitle, mainArtist, dur) && fits(x.syncedLyrics))
            .sort((a,b) => Math.abs(a.duration-dur) - Math.abs(b.duration-dur))[0];
          if (best) return { lrc: best.syncedLyrics, tlyric: '', neteaseId: baseNid };
        }
      } catch {}
      if (finished) return null;
      try {
        const q = `${track.song_name} ${String(track.singers || '').split(/[\/,&、，]/)[0]}`.trim();
        const hits = await searchGDStudio(q, 'joox', 2).catch(() => []);
        for (const h of hits) {
          if (finished) return null;
          if (!matchingEdition(h.song_name, h.singers, h.duration_sec, cleanTitle, track.singers, dur)) continue;
          const d = await httpJson(`https://music-api.gdstudio.xyz/api.php?types=lyric&source=joox&id=${encodeURIComponent(h.lyricId || h.urlId)}`, { timeout: 3000 }).catch(() => null);
          if (d && d.lyric && fits(d.lyric)) return { lrc: d.lyric, tlyric: d.tlyric || '', neteaseId: baseNid };
        }
      } catch {}
      return null;
    })();
    const late=await withBudget(firstTimed([domestic,backup]),6000,null);
    finished=true;
    if (late) return late;
    return { lrc: '', tlyric: '', neteaseId: baseNid };
  }

  // Keep the local yyyy/m/d date used by saved likes without constructing
  // a locale formatter for every comment in a background batch.
  function commentDay(ms) {
    if (!ms) return '';
    const date=new Date(Number(ms));
    return Number.isFinite(date.getTime()) ? [date.getFullYear(), date.getMonth()+1, date.getDate()].join('/') : '';
  }
  async function fetchNetEaseComments(track, {background=false}={}) {
    const candIds = [];
    if (track.neteaseId && /^\d+$/.test(String(track.neteaseId))) candIds.push(String(track.neteaseId));
    const findCandidates = async () => {
      const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${track.song_name} ${mainArtist}`.trim();
      const songs = (await searchNetEaseDirect(q,8)).map(s => ({
        id: s.neteaseId, sc: studioVersionScore(s, track.song_name, mainArtist, track.duration_sec || 0),
      })).filter(x => x.id && x.sc >= 40).sort((a, b) => b.sc - a.sc);
      for (const s of songs.slice(0, 2)) {
        if (!candIds.includes(String(s.id))) candIds.push(String(s.id));
      }
    };
    if (!candIds.length) await findCandidates().catch(()=>{});
    if (!candIds.length) return { ok: false, platform_id: 'netease', platform_label: '网易云', total: 0, hot: [], latest: [] };

    const pull = async (nid) => {
      try {
        const d = await httpJson(`https://music.163.com/api/v1/resource/comments/R_SO_4_${encodeURIComponent(nid)}?limit=20&offset=0`, {
          headers: { Referer: 'https://music.163.com/' }, timeout: background ? 2450 : 3200,
        });
        if (!d || !Array.isArray(d.hotComments) && !Array.isArray(d.comments)) return null;
        const mapC = (c) => ({
          id: `ne:${c.commentId || ''}`,
          user: (c.user && c.user.nickname) || '网易云听众',
          avatar: String((c.user && c.user.avatarUrl) || '').replace(/^http:/, 'https:'),
          content: cleanHtml(c.content || ''),
          liked: Number(c.likedCount) || 0,
          timeStr: commentDay(c.time),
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
    const resList = (await Promise.all(candIds.slice(0, background ? 1 : 2).map(pull))).filter(Boolean);
    resList.sort((a, b) => b.total - a.total);
    return resList[0] || { ok: false, platform_id: 'netease', platform_label: '网易云', total: 0, hot: [], latest: [] };
  }

  async function fetchQQComments(track, {background=false}={}) {
    const empty = { ok: false, platform_id: 'qq', platform_label: 'QQ音乐', total: 0, hot: [], latest: [] };
    try {
      const mainArtist = String(track.singers || '').split(/[\/,&、，]/)[0].trim();
      const q = `${track.song_name} ${mainArtist}`.trim();
      const hits = /^\d+$/.test(String(track.qqSongId)) ? [] : await searchQQDirect(q,8,1,true).catch(() => []);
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
            { headers: { Referer: 'https://y.qq.com/' }, ua: UA_DESKTOP, timeout: background ? 2450 : 3200 }
          );
          const mapC = (c) => ({
            id: `qq:${c.commentid || c.rootcommentid || ''}`,
            user: cleanHtml(String(c.nick || c.rootcommentnick || 'QQ音乐听众').replace(/^@/, '')),
            avatar: String(c.avatarurl || '').replace(/^http:/, 'https:'),
            content: cleanHtml(String(c.rootcommentcontent || c.content || '').replace(/\[em\]e\d+\[\/em\]/g, '')),
            liked: Number(c.praisenum) || 0,
            timeStr: commentDay(Number(c.time) * 1000),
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
      const resList = (await Promise.all(ids.slice(0, background ? 1 : 2).map(pull))).filter(Boolean);
      resList.sort((a, b) => b.total - a.total);
      return resList[0] || empty;
    } catch { return empty; }
  }

  // A queued lookup can become the visible song before both sites finish.
  // Publish the first useful bucket without serialising the two networks.
  async function fetchAllComments(track, {background=false, onPartial}={}) {
    track=mobileRecording(track);
    const empty = (platform_id,platform_label) => ({ok:false,platform_id,platform_label,total:0,hot:[],latest:[]});
    const buckets = [empty('netease','网易云'), empty('qq','QQ音乐')];
    let settled = 0, closed = false;
    const jobs = [fetchNetEaseComments,fetchQQComments].map(async (lookup,i)=>{
      const bucket = await lookup(track,{background}).catch(()=>null);
      if (closed) return;
      if (bucket) buckets[i]=bucket;
      if (++settled===1 && (bucket?.hot?.length || bucket?.latest?.length)) {
        onPartial?.({...combineComments(...buckets), pending:true});
      }
    });
    await withBudget(Promise.allSettled(jobs),background ? 3550 : 4600,null);
    closed=true;
    return combineComments(...buckets);
  }

  function combineComments(ne,qq) {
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

  // Desktop records use Client:identifier. Keep the library id stable across
  // round trips, but restore native lookup fields for old queues and handoffs.
  // Never use an exported stream URL, token or a title as a provider id.
  const desktopSources = new Map([
    ['QQMusicClient', ['qq','QQ音乐']],
    ['NeteaseMusicClient', ['netease_direct','网易云']],
    ['KugouMusicClient', ['kugou','酷狗']],
    ['KuwoMusicClient', ['kuwo','酷我']],
    ['MiguMusicClient', ['migu','咪咕']],
  ]);
  for (const key of hub?.direct || hub?.open || []) {
    const {id,label}=hub.byKey.get(key);
    desktopSources.set(id,[key,label]);
  }
  const nativeSources = new Map([...desktopSources.values()].map(pair=>[pair[0],pair]));
  const placeholderId = /^(?:null|none|undefined|unknown|nan|false|-1)$/i;
  function mobileRecording(track) {
    if (!track || track.localUri) return track;
    // Old queue backups may only retain a namespaced track_id or id. Never
    // treat a plain row index, title or an identifier from another source as one.
    const ids = [track.track_id,track.id].filter(Boolean).map(id=>String(id).split(/:(.*)/s));
    const client = [track.source_id,track.source,...ids.map(([key])=>key)].find(key=>desktopSources.has(key));
    const existing = channelKey(track.source);
    const pair = desktopSources.get(client) || nativeSources.get(existing) ||
      ids.map(([key])=>nativeSources.get(channelKey(key))).find(Boolean);
    if (!pair) return track;
    const [source, sourceLabel] = pair;
    if (mainChannels.includes(existing) && (existing!==source || streamIdentity(track,existing))) return track;
    const explicit = String(track.identifier || '').trim();
    const suffix = ids.find(([key,value])=>value && (key===client || channelKey(key)===source))?.[1];
    const catalogueId = explicit && client && !placeholderId.test(explicit) ? explicit : String(suffix || '').trim();
    const numericQQ = source==='qq' && client && /^[1-9]\d{0,19}$/.test(track.qqSongId || track.qq_song_id)
      ? String(track.qqSongId || track.qq_song_id) : '';
    const id = numericQQ && (placeholderId.test(catalogueId) || /^0+$/.test(catalogueId) ||
      !/^[a-z0-9]{1,32}$/i.test(catalogueId)) ? numericQQ : catalogueId;
    if (!id || placeholderId.test(id) || /^0+$/.test(id)) return track;
    const numeric = /^\d{1,20}$/;
    const hash = /^[a-f0-9]{32}$/i;
    const row = {...track,source,sourceLabel};
    if (hub?.hasOffer?.(source,id)) row[source+'Id']=id;
    else if (source==='qq' && /^[a-z0-9]{1,32}$/i.test(id)) {
      // Some earlier QQ and Kuwo imports used the list position in id
      // when the provider omitted its actual ID. Never promote those.
      if (!client && numeric.test(id)) return track;
      if (numeric.test(id)) { row.qqSongId=id; delete row.qqMid; }
      else row.qqMid=id;
    } else if (source==='netease_direct' && numeric.test(id)) row.neteaseId=id;
    else if (source==='kuwo' && track.source!=='kuwo_import' && /^(?:MUSIC_)?\d{1,20}$/.test(id)) row.rid=id.replace(/^MUSIC_/,'');
    else if (source==='kugou' && hash.test(id)) {
      row.kugouHash=id;
      const variants=track.kugou_variants;
      if (variants && (!variants.FileHash || variants.FileHash.toLowerCase?.()===id.toLowerCase())) {
        if (hash.test(variants.HQFileHash)) row.kugou320Hash=variants.HQFileHash;
        if (hash.test(variants.SQFileHash)) row.kugouSqHash=variants.SQFileHash;
      }
    } else if (source==='migu' && client && numeric.test(id) && track.miguCopyrightId) row.miguContentId=id;
    else return track;
    return row;
  }

  // ---------------- 3-Way Cross-Device Sync + LAN Auto-Discovery & Continuity Handoff ----------------
  // Only stable catalogue metadata travels between devices. A content URI,
  // session token or "preview" result belongs to the device/request that
  // obtained it. It must never disable a new lookup or become a playable URL.
  const portableFields = ('id track_id source source_id sourceLabel source_label identifier ' +
    'song_name singers album duration duration_sec ext file_size bitrate has_lyric lossless ' +
    'neteaseId qqMid qqSongId kugouHash kugou320Hash kugouSqHash rid miguContentId miguCopyrightId played_at').split(' ');
  function portableTrack(row) {
    if (!row || typeof row !== 'object') return null;
    const title=String(row.song_name||row.title||'').trim();
    if (!title) return null;
    const singers=String(row.singers||row.artist||'').trim() || '未知艺人';
    const copy={};
    for (const key of portableFields) {
      const value=row[key];
      if (['string','number','boolean'].includes(typeof value)) copy[key]=value;
    }
    for (const key of ['id','track_id','identifier']) {
      if (/^(?:https?:|file:|content:|\/|[a-z]:[\\/])/i.test(copy[key])) delete copy[key];
    }
    const fallback=title.toLowerCase()+'::'+singers.split(/[/,]/)[0].trim().toLowerCase();
    const cover=String(row.cover_url||row.cover||'');
    const track={...copy,id:copy.id||copy.track_id||fallback,track_id:copy.track_id||copy.id||fallback,
      song_name:title,singers,cover_url:/^https?:\/\//i.test(cover) ? cover : ''};
    // Older desktop heartbeats carry a formatted duration and a generic
    // chart ID. Restore seconds and the provider's ID before prefetch starts.
    const duration = trackSeconds(track);
    if (duration) track.duration_sec = duration;
    // A desktop handoff may request the same tier. Playback reports still
    // use describeStream's measured format, not this preference.
    if (['standard','high','lossless','hires'].includes(row.quality_tier)) track.quality_tier = row.quality_tier;
    if (!track.qqSongId && track.source_id==='QQMusicClient' && /^[1-9]\d{0,19}$/.test(row.qq_song_id))
      track.qqSongId = String(row.qq_song_id);
    if (row.kugou_variants) {
      track.kugou_variants={};
      for (const key of ['FileHash','HQFileHash','SQFileHash']) {
        const hash=row.kugou_variants[key];
        if (/^[a-f0-9]{32}$/i.test(hash)) track.kugou_variants[key]=hash;
      }
    }
    return mobileRecording(track);
  }

  // Keep the first entry's place in the playlist. A title-only record from
  // a legacy backup should not hide a later copy with a working platform ID.
  function preferIdentified(first, other) {
    if (!first) return other;
    const identified = t => mainChannels.some(key => streamIdentity(t,key));
    if (!other || !identified(other) || !sameCatalogueRecording(first,other)) return first;
    if (!identified(first)) return {...other,cover_url:other.cover_url || first.cover_url};
    // The phone may already know a QQ ID whose only response is a clip.
    // Keep its place and primary ID, but retain the synchronized desktop ID
    // for a second platform. Never merge transient URLs, cookies or tokens.
    let merged = first;
    for (const key of mainChannels) {
      if (streamIdentity(first,key) || !streamIdentity(other,key)) continue;
      if (merged === first) merged = {...first};
      const fields = key==='qq' ? ['qqMid','qqSongId'] :
        key==='kugou' ? ['kugouHash','kugou320Hash','kugouSqHash'] :
        key==='migu' ? ['miguContentId','miguCopyrightId'] : [channels[key].field];
      for (const field of fields) if (other[field]) merged[field] = other[field];
    }
    if (!trackSeconds(first) && trackSeconds(other))
      merged = {...merged,duration_sec:trackSeconds(other),duration:fmtSec(trackSeconds(other))};
    return merged;
  }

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
      ...(c.trackSnapshot ? {trackSnapshot:portableTrack(c.trackSnapshot)} : {}),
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

  // The desktop stores played_at in seconds, while older mobile backups may use
  // milliseconds or no timestamp. Merge before trimming either device's history.
  function mergeSyncData(local, remote) {
    if (!remote || typeof remote !== 'object' || Array.isArray(remote) ||
        !['history','playlists','taste','user_comments'].some(k=>k in remote) ||
        ('taste' in remote && (!remote.taste || typeof remote.taste!=='object' || Array.isArray(remote.taste))))
      throw Error('同步文件结构异常，已停止写入');
    const tracks = new Map(), playlists = new Map(), recent = [], historyPositions = new Map();
    const time = value => {
      const n = Math.floor(Number(value));
      if (!Number.isFinite(n) || n<=0) return 0;
      return n>1e10 ? Math.floor(n/1000) : n;
    };
    const normalize = t => {
      const track=portableTrack(t);
      if (!track) return null;
      const lead=track.singers.normalize('NFKC').split(/[/,]/)[0].trim().toLowerCase();
      const key=track.song_name.normalize('NFKC').toLowerCase()+'::'+catalogueArtist(lead);
      return {key,track};
    };
    // A title/lead artist can have several recordings. Prefer the same
    // edition, then a verified short-import correction in either direction.
    // Unrelated versions keep their own position, even after another sync.
    const position = (positions, entries, {key,track}) => {
      const versions=positions.get(key) || [];
      const pos=versions.find(i=>{
        const t=entries[i];
        return sameRecording(t,track) ||
          (t.id===track.id && t.album===track.album && trackSeconds(t)===trackSeconds(track));
      }) ?? versions.find(i=>restoresFullRecording(entries[i],track) || restoresFullRecording(track,entries[i]));
      if (pos!=null) return pos;
      versions.push(entries.length);
      positions.set(key,versions);
      return entries.length;
    };
    const comments = new Map();
    for (const payload of [local,remote]) {
      for (const prop of ['playlists','history','user_comments']) {
        if (prop in payload && !Array.isArray(payload[prop])) throw Error('无效的同步数据');
      }
      for (const p of payload.playlists||[]) {
        if (!p?.id) continue;
        const system=!!p.system||p.id==='fav'||p.id==='favorites'||p.name==='我喜欢的音乐';
        const id=system?'favorites':String(p.id);
        if (!playlists.has(id)) {
          playlists.set(id,{...p,id,system,name:system?'我喜欢的音乐':p.name||'未命名歌单',tracks:[]});
          tracks.set(id,new Map());
        }
        if (p.tracks != null && !Array.isArray(p.tracks)) throw Error('歌单格式异常，已停止写入');
        const entries=playlists.get(id).tracks, positions=tracks.get(id);
        for (const row of p.tracks||[]) {
          const item=normalize(row);
          if (!item) continue;
          const pos=position(positions,entries,item);
          entries[pos]=preferIdentified(entries[pos],item.track);
        }
      }
      for (const row of payload.history||[]) {
        const item=normalize(row);
        if (!item) continue;
        const played_at=time(row.played_at);
        const pos=position(historyPositions,recent,item);
        const old=recent[pos];
        const chosen=old && old.played_at<played_at ? preferIdentified(item.track,old) : preferIdentified(old,item.track);
        recent[pos]={...chosen,played_at:Math.max(old?.played_at||0,played_at)};
      }
      for (const raw of payload.user_comments||[]) {
        const entry=normalizeJournalEntry(raw);
        if (!entry) continue;
        const id = raw.id || 'mine:'+entry.ts+':'+entry.song_name+':'+entry.content.slice(0,32);
        if (!comments.has(id)) comments.set(id,{...entry,id});
      }
    }
    return {updated_at:Date.now(), playlists:[...playlists.values()],
      history:recent.sort((a,b)=>b.played_at-a.played_at).slice(0,200),
      user_comments:[...comments.values()].sort((a,b)=>b.ts-a.ts).slice(0,500),
      ...(remote.taste ? {taste:remote.taste} : {})};
  }

  function getNativeBridge() {
    return (global.Capacitor && global.Capacitor.Plugins && (global.Capacitor.Plugins.AttuneNative || global.Capacitor.Plugins.LyraNative)) || null;
  }

  async function lanJsonRequest(url, opts = {}) {
    const nb = getNativeBridge();
    const method = (opts.method || 'GET').toUpperCase();
    const timeout = opts.timeout || 5000;
    const signal=opts.signal;
    if (signal?.aborted) throw new DOMException('已取消','AbortError');
    let timer, cancel;
    const request=async()=>{
      // A timed-out merge may have succeeded on the desktop. Never replay
      // a write over a second transport. iOS has no Android LAN plug-in.
      if (typeof nb?.lanHttpRequest==='function') {
        try {
          const res=await nb.lanHttpRequest({url,method,body:opts.body || null,timeout});
          if (!res?.ok || !res.text) throw Error('电脑暂未响应');
          return JSON.parse(res.text);
        } catch (err) {
          if (signal?.aborted || (method!=='GET' && !['UNIMPLEMENTED','UNAVAILABLE'].includes(err.code))) throw err;
        }
      }
      return httpJson(url,opts);
    };
    const timeoutOrCancel=new Promise((_,reject)=>{
      cancel=()=>reject(new DOMException('已取消','AbortError'));
      timer=setTimeout(()=>reject(Error('连接电脑超时')),timeout);
      signal?.addEventListener('abort',cancel,{once:true});
    });
    try { return await Promise.race([request(),timeoutOrCancel]); }
    finally { clearTimeout(timer); signal?.removeEventListener('abort',cancel); }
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

  async function syncWithLan({ lanUrl, localPayload, catalogueOnly=false }) {
    if (catalogueOnly) localPayload={};
    const base = await resolveLanBaseUrl(lanUrl);
    const res = await lanJsonRequest(`${base}/api/sync/lan-merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(catalogueOnly ? {catalogue_only:true} : {}),
        playlists: localPayload.playlists || [],
        history: localPayload.history || [],
        user_comments: localPayload.user_comments || [],
      }),
      timeout: 10000,
    });
    if (!res || !res.ok) throw new Error('无法连接电脑端 Attune，请确认两台设备在同一 Wi-Fi 下且电脑端已打开');
    const merged = mergeSyncData(localPayload, res);
    // Duplicate rows can have different library IDs on each device. Keep
    // the desktop's list of IDs for this LAN session only, outside the union.
    const desktopTracks = (res.playlists || []).flatMap(p=>p?.tracks || []).map(portableTrack).filter(Boolean);
    return { baseUrl: base, nowPlaying: res.now_playing || null, merged, desktopTracks, sources:res.catalogue_sources,
      excludedDownloads:catalogueOnly && res.catalogue_only===true && res.excluded_downloads===true };
  }

  async function handoffPullFromDesktop(lanUrl) {
    const base = await resolveLanBaseUrl(lanUrl);
    const res = await lanJsonRequest(`${base}/api/sync/handoff`, { timeout: 6000 });
    if (!res || !res.ok || !res.desktop_now_playing || !res.desktop_now_playing.track) {
      throw new Error('电脑端当前没有正在播放的歌曲');
    }
    const track=portableTrack(res.desktop_now_playing.track);
    if (!track) throw Error('电脑端没有提供歌曲信息');
    return { baseUrl: base, handoff: {...res.desktop_now_playing,track}, sources:res.catalogue_sources };
  }

  async function handoffPushToDesktop({ lanUrl, track, positionSec = 0 }) {
    const base = await resolveLanBaseUrl(lanUrl);
    const res = await lanJsonRequest(`${base}/api/sync/handoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'mobile', track:portableTrack(track), position_sec: positionSec, playing: true }),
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

    // Only a confirmed missing file permits a first write. A timeout, bad JSON
    // or a denied read must never turn a merge into a local-only overwrite.
    const getRes = await httpRequest(fileUrl, { method: 'GET', headers, timeout: 10000 });
    if (!getRes.ok && getRes.status !== 404) throw Error(`WebDAV 读取失败 (HTTP ${getRes.status})，已保留远端数据`);
    const remote = getRes.status===404 ? {playlists:[]} : getRes.json || JSON.parse(getRes.text);
    const etag = getRes.headers?.etag || getRes.headers?.ETag;
    if (etag && !etag.startsWith('W/')) headers['If-Match']=etag;
    if (getRes.status===404) headers['If-None-Match']='*';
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
    const names = ['attune-cloud-sync.json','attune-sync.json','lyra-cloud-sync.json','lyra-sync.json'];
    if (!targetId) {
      const list = await httpJson('https://api.github.com/gists?per_page=100', { headers, timeout:10000 });
      if (!Array.isArray(list)) throw Error('无法读取 Gist 列表');
      targetId = list.find(g=>names.some(n=>g.files?.[n]))?.id || '';
    }
    let remote = {playlists:[]};
    if (targetId) {
      const g = await httpJson(`https://api.github.com/gists/${encodeURIComponent(targetId)}`,{headers, timeout:10000});
      const entry = names.map(n=>g.files?.[n]).find(Boolean);
      if (!entry?.content || entry.truncated) throw Error('同步文件不完整，未写入 Gist');
      remote = JSON.parse(entry.content);
    }
    const merged = mergeSyncData(localPayload, remote);
    const body = JSON.stringify({
      description: 'Attune (知音) Cross-Device Sync Snapshot',
      public: false,
      files: { 'attune-cloud-sync.json': { content: JSON.stringify(merged, null, 2) } },
    });
    if (targetId) {
      const saved = await httpRequest(`https://api.github.com/gists/${encodeURIComponent(targetId)}`, { method: 'PATCH', headers, body, timeout:12000 });
      if (!saved.ok) throw Error(`Gist 写入失败 (HTTP ${saved.status})`);
    } else {
      const created = await httpJson('https://api.github.com/gists', { method: 'POST', headers, body, timeout: 12000 });
      targetId = created.id || '';
    }
    return { gistId: targetId, merged };
  }

  // Playback catalogues (metadata-only directories are added to manual searches below).
  const primarySearch = {
    netease:(q,p)=>searchNetEaseDirect(q,18,p), qq:(q,p)=>searchQQDirect(q,18,p),
    kugou:(q,p)=>searchKugouDirect(q,18,p), kuwo:(q,p)=>searchKuwo(q,18,p),
    migu:(q,p)=>searchMiguDirect(q,MIGU_PAGE_SIZE,p),
  };
  const optionalChannels=hub?.direct || hub?.open || [];
  // A directory may index a recording missing from the first-party search
  // page. Compare the returned ID with the publisher's title, credit, version
  // and duration before offering the ordinary first-party playback path.
  const referenceCatalogues=['gdstudio','tunehub','yinyueku','jbsou','myfreemp3','xiaobai']
    .filter(key=>hub?.native.has(key));
  async function confirmReferences(rows,revision) {
    const ids=[...new Set(rows.map(t=>t._checkNetease).filter(id=>/^[1-9]\d{0,14}$/.test(id)))].slice(0,16);
    if (!ids.length) return rows;
    const query=encodeURIComponent(JSON.stringify(ids.map(id=>({id:Number(id)}))));
    const endpoint='https://music.163.com/api/v3/song/detail?c='+query;
    const details=await httpJson(endpoint,{headers:{Referer:'https://music.163.com/'},publicLookup:true,timeout:2400})
      .catch(()=>null);
    const songs=new Map();
    if (revision===lookupRevision && Array.isArray(details?.songs)) {
      for (const raw of details.songs) {
        if (!ids.includes(String(raw?.id))) continue;
        const t=neteaseRecording(raw);
        if (t?.song_name && !t.is_preview && t.duration_sec>0) songs.set(t.neteaseId,t);
      }
    }
    return rows.map(({_checkNetease,...row})=>{
      const t=songs.get(_checkNetease);
      if (!t || !contributors(row.singers).length || !sameRecording(row,t)) return row;
      return {...t,matchedVia:row.source};
    });
  }
  function statusLabel(error) {
    if (error?.code==='AUTH_REQUIRED') return '需授权';
    if (error?.code==='UNAVAILABLE' || error?.message==='HTTP 404') return '暂不可用';
    return networkReason(error);
  }
  // Some networks receive a blank public track response. Search the
  // matching public playlists' first page for actual catalogue entries.
  // This never treats a playlist title as a song or requests audio.
  async function sodaMatches(keyword,page) {
    let directError;
    const rows=await hub.search(keyword,'soda',page,httpRequest).catch(error=>{
      directError=error;
      return [];
    });
    if (rows.length) return rows;
    const lists=await sodaPlaylistRows(keyword,page);
    const matches=new Map();
    const tokens=keyword.split(/\s+/).map(normClean).filter(Boolean);
    if (!tokens.length) return [];
    const groups=await Promise.all(lists.slice(0,2).map(p=>fetchQishuiPlaylist(
      'https://music.douyin.com/qishui/share/playlist?playlist_id='+p.id,null,true).catch(()=>null)));
    for (const group of groups) {
      for (const track of group?.tracks || []) {
        const text=normClean([track.song_name,track.singers].join(' '));
        if (!tokens.every(t=>text.includes(t))) continue;
        const id=track.id.split(':')[1];
        if (!/^\d{8,24}$/.test(id)) continue;
        const track_id='SodaMusicClient:'+id;
        matches.set(id,{...track,id:track_id,track_id,source_id:'SodaMusicClient',source:'soda',identifier:id});
      }
    }
    if (!matches.size && directError && !groups.some(Boolean)) throw directError;
    return [...matches.values()].slice(0,16);
  }

  // A manually filtered result, a spelling variant and later pages can all
  // contain IDs absent from the first title-only search. Keep only IDs and
  // metadata obtained by THIS instance of the app, never a synced row/URL.
  const phoneMatches=new Map();
  const titleIndex=t=>normKey(phoneTitle(t),'').split('::')[0];
  function rememberPhoneHits(rows) {
    const until=Date.now()+90000;
    for (const t of rows) {
      const id=streamIdentity(t,t.source);
      if (!id || t.is_preview || t.catalog_only || t._syncTitle) continue;
      const key=titleIndex(t);
      if (!key) continue;
      const group=phoneMatches.get(key) || new Map();
      const rec={};
      for (const field of ['id','source','sourceLabel','song_name','singers','duration','duration_sec',
        'album','cover_url','qqSongId','kugou320Hash','kugouSqHash','miguCopyrightId','miguFormats',
        channels[channelKey(t.source)].field]) {
        if (t[field]!=null) rec[field]=t[field];
      }
      group.set(id,{rec,until});
      if (group.size>48) group.delete(group.keys().next().value);
      phoneMatches.delete(key);
      phoneMatches.set(key,group);
      if (phoneMatches.size>512) phoneMatches.delete(phoneMatches.keys().next().value);
    }
  }
  function freshMatches(row) {
    const matches=phoneMatches.get(titleIndex(row));
    if (!matches) return [];
    const now=Date.now(), found=[];
    for (const [id,{rec,until}] of matches) {
      if (now>=until) matches.delete(id);
      else if (syncTitleHit(row,rec) && (!contributors(row.singers).length || artistMatch(row,rec))) found.push(rec);
    }
    return found;
  }

  async function lookupProvider(key,keyword,page,report,ms) {
    const revision=lookupRevision;
    if (hub?.needsGrant?.(key)) {
      report?.(key,'需授权');
      throw Object.assign(Error('需授权'),{code:'AUTH_REQUIRED'});
    }
    report?.(key,'查询中');
    try {
      const direct=Object.prototype.hasOwnProperty.call(primarySearch,key);
      const search=direct ? primarySearch[key](keyword,page) : key==='soda' ? sodaMatches(keyword,page) :
        ['apple','deezer'].includes(key) ? publicDirectory(keyword,key,page) :
        hub.search(keyword,key,page,httpRequest);
      let rows=await withBudget(search,ms,null);
      if (!rows) throw Error('timeout');
      if (referenceCatalogues.includes(key)) rows=await confirmReferences(rows,revision);
      if (revision===lookupRevision) rememberPhoneHits(rows);
      if (report) {
        const ready=rows.filter(row=>!row.is_preview && !row.catalog_only && streamIdentity(row,row.source)).length;
        report(key,ready ? ready+' 条待核验' : rows.length ? '仅曲目资料' : '暂无结果');
      }
      return rows;
    } catch (error) {
      report?.(key,statusLabel(error));
      throw error;
    }
  }

  async function unifiedSearch(keyword, mode = 'all', onResults = null, page = 1, report = null) {
    const tasks = [...Object.keys(primarySearch),...optionalChannels].filter(key=>mode==='all' || mode===key);
    const batches = [], reasons = new Set();
    await Promise.all(tasks.map(async (key, index) => {
      const optional=mode==='all' && optionalChannels.includes(key);
      let hits;
      try { hits = await lookupProvider(key,keyword,page,report,5000); }
      catch (error) {
        if (optional || mode==='all' && key==='migu' && networkReason(error)==='接口异常') return;
        if (error?.code==='AUTH_REQUIRED') throw error;
        reasons.add(error?.message==='HTTP 404' ? '目录接口不存在' : networkReason(error));
        return;
      }
      if (optional && !hits.length) return;
      batches[index] = hits;
      if (onResults && hits.length) onResults(mergeSearch(keyword, batches.filter(Boolean)));
    }));
    if (tasks.length && !batches.length) {
      const reason = ['域名解析失败','证书或安全连接异常','连接失败','超时','平台限制访问','接口异常','目录接口不存在']
        .find(r=>reasons.has(r));
      throw Object.assign(new Error('暂时无法连接所选平台'),{code:'NETWORK',reason});
    }
    return mergeSearch(keyword, batches.filter(Boolean));
  }

  function mergeSearch(keyword, batches) {
    const merged = [];
    const seen = new Map();
    for (const batch of batches) {
      for (const raw of batch) {
        const { _alts: nested, ...item } = raw;
        const key = normKey(item.song_name, item.singers) + ':' + versionTagOf(item);
        const editions = seen.get(key) || [];
        // Keep materially different durations apart. Copying IDs between
        // a short edit and a full track can reject the full track later.
        const ex = !item.is_preview && editions.find(existing=>!existing.is_preview && sameRecording(existing,item));
        if (ex) {
          ex._alts = ex._alts || [{ ...ex }];
          if (!ex._alts.some(a => a.id === item.id && a.source===item.source)) ex._alts.push(item);
          // A later playable row must own its ID, duration and source label.
          // Do not carry the directory's sync flag onto a fresh recording.
          if ((ex.catalog_only || ex._syncTitle) && !item.catalog_only && !item._syncTitle &&
              streamIdentity(item,item.source)) {
            const variants=ex._alts;
            const cover=ex.cover_url;
            for (const field of Object.keys(ex)) delete ex[field];
            Object.assign(ex,item,{_alts:variants,cover_url:item.cover_url || cover});
          }
          if (item.catalog_only || item._syncTitle) continue;
          if (!ex.qqMid && item.qqMid) { ex.qqMid = item.qqMid; ex.qqSongId = item.qqSongId; }
          if (!ex.neteaseId && item.neteaseId) ex.neteaseId = item.neteaseId;
          if (!ex.kugouHash && item.kugouHash) {
            ex.kugouHash = item.kugouHash;
            ex.kugou320Hash = item.kugou320Hash;
            ex.kugouSqHash = item.kugouSqHash;
          }
          if (!ex.rid && item.rid) ex.rid = item.rid;
          for (const k of optionalChannels) {
            const field=k+'Id';
            if (item[field] && !ex[field]) ex[field]=item[field];
          }
          if (!ex.miguContentId && item.miguContentId) {
            ex.miguContentId = item.miguContentId;
            ex.miguCopyrightId = item.miguCopyrightId;
            ex.miguFormats = item.miguFormats;
          }
          if (!ex.cover_url && item.cover_url) ex.cover_url = item.cover_url;
          if (!ex.duration_sec && item.duration_sec) { ex.duration_sec = item.duration_sec; ex.duration = item.duration; }
        } else {
          item._alts = [{ ...item }];
          if (key && !key.startsWith('::')) {
            editions.push(item);
            seen.set(key,editions);
          }
          merged.push(item);
        }
      }
    }
    // Original versions precede live or cover versions unless explicitly requested.
    const scores = new Map(merged.map(item=>[item,studioVersionScore(item,keyword)]));
    merged.sort((a,b)=>scores.get(b)-scores.get(a) || (global.AttunePlayback?.compare(a,b) || 0));
    return merged;
  }

  // Share only public first-page *metadata*. Playback URLs, cookies, errors
  // and device-specific queue fields never enter this cache. A new manual
  // search refreshes completed results. A network change drops the window.
  const phoneQueries = new Map(), secondQueries = new Map();
  let lookupRevision=0;
  function searchPhone(keyword, mode='all', onResults=null, page=1, signal=null, reuse=false, report=null) {
    const q=String(keyword || '').trim();
    if (mode!=='all' || page!==1 || !q) return unifiedSearch(q,mode,onResults,page,report);
    let entry=phoneQueries.get(q);
    if (!entry || entry.ready && (!reuse || Date.now()>=entry.expires)) {
      entry={listeners:new Set(),rows:[],ready:false,status:new Map(),report};
      phoneQueries.set(q,entry);
      if (phoneQueries.size>48) phoneQueries.delete(phoneQueries.keys().next().value);
      entry.done=unifiedSearch(q,'all',rows=>{
        entry.rows=rows;
        // A detached view must never reject the playback subscriber.
        for (const fn of entry.listeners) {
          try { fn(rows); } catch { entry.listeners.delete(fn); }
        }
      },1,(key,label)=>{
        entry.status.set(key,label);
        entry.report?.(key,label);
      }).then(rows=>{
        entry.rows=rows;
        entry.ready=true;
        entry.expires=Date.now()+90000;
        return rows;
      }).finally(()=>{
        if ((!entry.ready || !entry.rows.length) && phoneQueries.get(q)===entry) phoneQueries.delete(q);
        entry.listeners.clear();
        entry.report=null;
      });
    } else if (report) {
      entry.report=report;
      entry.status.forEach((label,key)=>report(key,label));
    }
    if (!onResults || signal?.aborted) return entry.done;
    if (entry.rows.length) onResults(entry.rows);
    if (entry.ready) return entry.done;
    entry.listeners.add(onResults);
    const stop=()=>entry.listeners.delete(onResults);
    signal?.addEventListener('abort',stop,{once:true});
    return entry.done.finally(()=>signal?.removeEventListener('abort',stop));
  }

  // Share the exact same primary results with sync and prefetch. Only send
  // manually submitted terms to additional directory-only services.
  let directoryGeneration=0;
  async function searchLibraryAndDirectories(keyword, mode='all', onResults=null, page=1) {
    const generation=++directoryGeneration;
    // Multi-select changes manual search only. A synced track always goes
    // through the same unrestricted, priority phone playback search.
    const selected=Array.isArray(mode) ? new Set(mode.filter(k=>hub?.native.has(k))) : null;
    const report=hub?.begin?.(selected || (mode==='all' ? hub.native : [mode]));
    if (!String(keyword || '').trim() || selected?.size===0) return [];
    const directories=hub?.directories || ['apple','deezer'];
    const directory=key=>lookupProvider(key,keyword,page,report,directories.includes(key) ? 3500 : 5000);
    if (directories.includes(mode)) return directory(mode);
    if (mode!=='all' && !selected) return searchPhone(keyword,mode,onResults,page,null,false,report);
    let primary=[], failure, successful=0;
    const providers=selected ? [...hub.native].filter(key=>selected.has(key)) : directories;
    const extra=providers.map(()=>[]);
    const combined=()=>extra.some(rows=>rows.length)
      ? mergeSearch(keyword,[primary.flatMap(t=>t._alts?.length ? t._alts : [t]),...extra]) : primary;
    let published=false;
    const emit=()=>{
      if (generation!==directoryGeneration || !onResults) return;
      published=true;
      onResults(combined());
    };
    const update=rows=>{ primary=rows; schedule(); };
    // Joining several hundred metadata hits is more expensive than a DOM
    // frame on slower phones. Publish early results and coalesce late pages.
    let publishTimer;
    const schedule=()=>{
      if (!onResults || publishTimer || generation!==directoryGeneration) return;
      if (!published) return emit();
      publishTimer=setTimeout(()=>{publishTimer=null;emit();},110);
    };
    const main=selected ? null : searchPhone(keyword,mode,update,page,null,false,report)
      .then(rows=>{primary=rows;},err=>{failure=err;});
    // Leave network slots for playback. Drain secondary catalogues as they
    // complete, and stop dispatching queued work when a new search starts.
    let cursor=0;
    const worker=async()=>{
      while (generation===directoryGeneration && cursor<providers.length) {
        const i=cursor++;
        try {
          const rows=await directory(providers[i]);
          successful++;
          if (rows.length && generation===directoryGeneration) {extra[i]=rows;schedule();}
        } catch (error) {
          if (selected && (!failure || failure.code==='AUTH_REQUIRED')) failure=error;
        }
      }
    };
    await Promise.all([main,...Array.from({length:Math.min(providers.length,7)},worker)]);
    clearTimeout(publishTimer);
    if (failure && !extra.some(rows=>rows.length) && (!selected || !successful)) throw failure;
    return combined();
  }

  // Desktop rows describe a library entry, not a playable phone recording.
  // Preserve the user's spelling for the query, including traditional Chinese.
  // Strip display credits and only strip a filename's artist if it matches.
  function phoneTitle(row) {
    const raw=cleanHtml(row.song_name).replace(/[\u200b-\u200f\ufeff]/g,'').replace(/\.(mp3|aac|flac|aiff|m4a|ogg|opus|wav|ape)$/i,'').replace(/<\/?(?:em|b|strong|span|font|i)\b[^>]*>/gi,'').trim();
    const parts=raw.split(/\s+[-–—]\s+/);
    const credited=part=>metaKey(metaText(part))===metaKey(metaText(row.singers));
    if (parts.length>1 && credited(parts[0])) parts.shift();
    else if (parts.length>1 && credited(parts.at(-1))) parts.pop();
    const title=parts.join(' - ').replace(OST_CREDIT,'').replace(TITLE_CREDIT,'').trim() || raw;
    // Treat a desktop clip's trailing badge as a hint only for the query.
    // A returned clip still fails the normal preview and length checks.
    return title.replace(/\s*[(（【\[]\s*(?:片段|试听版?|试听片段|高潮版|preview|snippet)\s*[)）】\]]$/i,'').trim() || title;
  }
  // Mobile suggestion APIs may return several matches but only previews.
  // Revisit the full official lists independently of the "first batch" race.
  // Coalesce active playback and speculative work, never cache a failed pass.
  function secondaryLists(q,signal,receive) {
    let entry=secondQueries.get(q);
    if (!entry || entry.expiry<Date.now()) {
      entry={rows:[],listeners:new Set(),expiry:Infinity};
      const revision=lookupRevision;
      secondQueries.set(q,entry);
      if (secondQueries.size>24) secondQueries.delete(secondQueries.keys().next().value);
      const lookups=[
        searchNetEaseDirect(q,30,1,{cloudOnly:true}),searchKugouDirect(q,24,1,{secondList:true}),
        searchQQDirect(q,24,1,true,null,true),
        // Direct providers get the first chance. These additional catalogue
        // searches never inherit a desktop cookie, token or playback address.
        ...referenceCatalogues.map(key=>lookupProvider(key,q,1,null,3000)
          .then(rows=>rows.filter(t=>t.matchedVia)).catch(()=>[])),
      ];
      entry.done=Promise.allSettled(lookups.map(async pending=>{
        const hits=await withBudget(pending,3400,[]);
        if (!hits.length || revision!==lookupRevision) return;
        entry.rows.push(...hits);
        for (const fn of entry.listeners) fn(entry.rows);
      })).finally(()=>{
        entry.listeners.clear();
        entry.expiry=Date.now()+30000;
        if (!entry.rows.length && secondQueries.get(q)===entry) secondQueries.delete(q);
      });
    }
    if (entry.rows.length) receive(entry.rows);
    if (entry.expiry!==Infinity || signal?.aborted) return entry.done;
    entry.listeners.add(receive);
    const stop=()=>entry.listeners.delete(receive);
    signal?.addEventListener('abort',stop,{once:true});
    return entry.done.finally(()=>signal?.removeEventListener('abort',stop));
  }
  async function phoneLookup(row,signal,onBatch,afterHit=false) {
    const q=phoneTitle(row);
    if (!q) return [];
    const simple=catalogueTitle(q).replace(/\s*[(（【\[][^)）】\]]+[)）】\]]\s*$/,'').trim();
    const revision=lookupRevision;
    const active=()=>!signal?.aborted && revision===lookupRevision;
    const batches=[];
    let playable=false;
    function publish(i,hits) {
      if (!active() || !hits?.length) return;
      batches[i]=hits;
      playable ||= syncTitleCandidates(row,hits).length>0;
      onBatch(batches.flat());
    }
    const search=(term,i)=>searchPhone(term,'all',hits=>publish(i,hits),1,signal,true);
    const recent=freshMatches(row);
    if (recent.length) publish(3,recent);
    if (!active()) return recent;
    const primary=search(q,0);
    // Don't wait for every slow catalogue to time out before trying a less
    // decorated title. Stop immediately if the foreground already won.
    await withBudget(primary.catch(()=>[]),afterHit ? 300 : 720,null);
    const more=[];
    if (active() && (!playable || afterHit)) {
      if (simple && simple!==q) more.push(search(simple,1));
      const term=simple && syncTitleHit(row,{song_name:simple}) ? simple : q;
      more.push(secondaryLists(term,signal,hits=>publish(2,hits)));
      const artist=metaText(row.singers).split(CREDIT_SPLIT)[0].trim();
      if (artist && contributors(artist).length && !metaKey(term).includes(metaKey(artist)))
        more.push(search(term+' '+artist,4));
    }
    const [result]=await Promise.allSettled([primary,...more]);
    if (!active()) return [];
    if (result.status==='rejected' && !playable) throw result.reason;
    return batches.flat();
  }

  // Pick the actual merged row displayed in phone search, keeping all its
  // fresh provider IDs. Old duration, service, edition tags and player URL
  // do not take part in opening it. A credit is only a short tie-breaker.
  function firstPhoneHit(row, signal) {
    return new Promise((resolve,reject)=>{
      let best, score=-Infinity, timer, finished=false;
      const subscriber=new AbortController();
      const finish=(err=null)=>{
        if (finished) return;
        finished=true;
        subscriber.abort();
        clearTimeout(timer);
        signal?.removeEventListener('abort',abort);
        if (err) reject(err);
        else if (best) resolve(best);
        else reject(Object.assign(Error('暂未找到可用音源'),{code:'NO_MATCH'}));
      };
      const abort=()=>finish(new DOMException('已取消','AbortError'));
      if (signal?.aborted) return abort();
      signal?.addEventListener('abort',abort,{once:true});
      const credited=contributors(row.singers).length>0;
      function receive(hits) {
        if (finished) return;
        for (const hit of hits) {
          for (const candidate of [hit,...(hit._alts || [])]) {
            if (!syncTitleHit(row,candidate) || !mainChannels.some(k=>streamIdentity(candidate,k))) continue;
            const value=syncTitleScore(row,candidate);
            if (value>score) {score=value; best=candidate;}
          }
        }
        if (!best) return;
        if (!credited || score>=100) finish();
        else timer ||= setTimeout(()=>finish(),155);
      }
      phoneLookup(row,subscriber.signal,receive).then(rows=>{receive(rows);finish();},err=>finish(best ? null : err));
    });
  }

  function catalogueQueries(track) {
    const title = catalogueTitle(track.song_name);
    // A transferred row is a search hint, not a provider selection. Start
    // from exactly the keyword a listener would type in the phone's search.
    if (track._syncTitle) return {q:phoneTitle(track),cleanSong:phoneTitle(track)};
    const cleanSong = title.replace(/[(【\[][^)】\]]*[)】\]]/g,'').trim() || title;
    const primaryArtist = metaText(track.singers).split(CREDIT_SPLIT)[0].trim();
    const q = primaryArtist && primaryArtist!=='未知艺人' ? `${cleanSong} ${primaryArtist}` : cleanSong;
    return {q,cleanSong};
  }

  function alternateLookup(track, signal, onBatch) {
    const {q,cleanSong} = catalogueQueries(track);
    const batches = [];
    let found, matched = false, answered = false, failure = '';
    const failed = () => answered ? '' : failure;
    const usable = new Promise(resolve => { found = resolve; });
    const run = track._syncTitle ? (_,fn)=>phoneLookup(track,signal,fn,true) :
      (query,fn)=>unifiedSearch(query,'all',fn);
    const search = (query,index) => run(query,results => {
      if (signal?.aborted) return;
      batches[index] = results;
      matched ||= results.some(h => (h._alts || [h]).some(item => {
        const id = streamIdentity(item,item.source);
        if (track._syncTitle) return !!id && syncTitleHit(track,item);
        if (!id || id===streamIdentity(track,item.source)) return false;
        return shortCatalogueRow(track) ? restoresFullRecording(track,item) : sameRecording(track,item);
      }));
      if (onBatch) onBatch(results);
      else if (matched) found(batches.flat());
    }).then(()=>{ answered=true; },error=>{
      // A valid empty list is a negative search result. A complete outage
      // must reach the network retry path, not the next-track path.
      if (error?.code==='NETWORK' && (!failure || failure==='目录接口不存在')) failure=error.reason;
    });
    const lookup = (async () => {
      const start = Date.now();
      const primary = search(q,0);
      // Some catalogues require their exact spelling of the artist. Retry
      // metadata by title, but never use a title match alone for playback.
      if (cleanSong && q!==cleanSong) {
        await withBudget(primary,350,null);
        // A plausible catalogue ID can still be unavailable. In playback
        // mode give it a head start, then retry unless a stream already won.
        const grace = 350 - (Date.now() - start);
        if (matched && onBatch && grace>0 && !signal?.aborted)
          await new Promise(done=>setTimeout(done,grace));
        if ((!matched || onBatch) && !signal?.aborted) await search(cleanSong,1);
      }
      if (onBatch && !track._syncTitle && !signal?.aborted && cleanSong) {
        await withBudget(primary,420,null);
        if (!signal?.aborted) await Promise.allSettled(referenceCatalogues.map(async (key,i)=>{
          const rows=await lookupProvider(key,cleanSong,1,null,3000);
          if (signal?.aborted) return;
          const hits=rows.filter(t=>t.matchedVia);
          if (hits.length) {batches[2+i]=hits;onBatch(hits);}
        }));
      }
      await primary;
      return batches.flat();
    })();
    // A matching title does not guarantee a playable URL. Keep the original
    // search alive for a second pass, even if the first result arrives early.
    return {q, lookup, failed, snapshot:()=>batches.flat(), first:Promise.race([usable, lookup.then(()=>null)])};
  }

  async function findTrackAlternatives(track, signal, onResults) {
    if (!track?.song_name) return [];
    track=mobileRecording(track);
    const {lookup, first, snapshot} = alternateLookup(track, signal);
    const early = await first;
    if (!early) return rankAlternatives(track, signal, await lookup);
    // The first match wakes us up, but its array does not contain other
    // catalogues that finish during the grace period. Read the live batches.
    // Interactive sheets append late choices without replacing the selection.
    for (const delay of onResults ? [170,480] : [600]) {
      const complete=await withBudget(lookup,delay,null);
      if (signal?.aborted) return [];
      const rows=rankAlternatives(track,signal,complete || snapshot(),!complete && !!onResults);
      if (complete || !onResults) return rows;
      if (rows.length) onResults(rows);
    }
    return rankAlternatives(track,signal,await lookup);
  }

  // Both manual and automatic changes draw from the same candidate set.
  // The automatic path additionally verifies the recording before any lookup.
  const SOURCE_CHOICES = 12;
  function knownAlternatives(track) {
    return Array.isArray(track._alts)
      ? track._alts.filter(t=>t && typeof t==='object').map(mobileRecording) : [];
  }
  function rankedCandidates(track, hits, automatic=false) {
    if (track._syncTitle) return syncTitleCandidates(track,hits);
    const raw = [];
    for (const [source,sourceLabel] of nativeSources.values()) {
      const id = streamIdentity(track,source);
      if (id) raw.push({...track,id,source,sourceLabel});
    }
    raw.push(...knownAlternatives(track), ...hits.flatMap(h => h._alts || [h]));
    const scored = new Map();
    for (const h of raw) {
      if (!h || h.is_preview || PREVIEW.test(h.song_name)) continue;
      const restored = restoresFullRecording(track,h);
      const matches = restored || sameRecording(track,h);
      if (!matches && (automatic || !artistMatch(track,h))) continue;
      // Score only orders matches. It must not veto a verified alias or
      // allow a higher-scoring, different edition to reserve the same ID.
      const score = studioVersionScore(h, track.song_name, track.singers, restored ? trackSeconds(h) : trackSeconds(track));
      const sc = matches ? Math.max(160,score) + (restored ? 200 : 100) : score;
      const vTag = versionTagOf(h, track.song_name);
      if (vTag === '正式原版' && sc < 72) continue;
      if (vTag !== '正式原版' && sc < 20) continue;
      const dk = streamIdentity(h, h.source);
      if (!dk || scored.get(dk)?._sc >= sc) continue;
      const { _resolvedSource, _alts, ...candidate } = h;
      scored.set(dk,{ ...candidate, versionTag: vTag, _sc: sc });
    }
    return [...scored.values()].sort((a,b)=>b._sc-a._sc);
  }

  function rankAlternatives(track, signal, hits, partial=false) {
    if (signal?.aborted) return [];
    let scored = rankedCandidates(track,hits);
    // Search by title, even when desktop credits are stale. Prefer matching
    // performers once found. Don't fill the menu with unrelated names while
    // the matching catalogue is still in flight.
    if (track._syncTitle && contributors(track.singers).length) {
      const credited=scored.filter(t=>artistMatch(track,t));
      if (credited.length || partial) scored=credited;
    }
    scored.sort((a, b) => b._sc - a._sc);
    return scored.map(({ _sc, ...rest }) => rest);
  }

  function withBudget(task, ms, fallback) {
    let timer;
    const deadline = new Promise(resolve => { timer = setTimeout(() => resolve(fallback), ms); });
    return Promise.race([task, deadline]).finally(() => clearTimeout(timer));
  }

  // Platform IDs refer to different recordings. Never let a manual choice
  // silently resolve to a different service bundled in the merged row.
  const channels = {
    netease_direct: { field: 'neteaseId', read: (t,q,s,opts,link) => resolveNetEaseStream(t.neteaseId,q,s,opts.excludeUrls,t.duration_sec,link) },
    qq: { field: 'qqMid', read: (t,q,s,opts,link) => resolveQQStream(placeholderId.test(t.qqMid) ? '' : t.qqMid,q,s,t.duration_sec,link,t.qqSongId) },
    kugou: { field: 'kugouHash', read: (t,q,s,opts,link) => resolveKugouStream(t,q,s,link) },
    kuwo: { field: 'rid', read: (t,q,s,opts,link) => resolveKuwoStream(t.rid,opts.preferMp3,q,s,link) },
    migu: { field: 'miguContentId', read: (t,q,s,opts,link) => resolveMiguStream(t,q,s,link) },
  };
  for (const key of hub?.direct || hub?.open || []) {
    channels[key]={field:key+'Id',async read(track,quality,signal,opts,ticket) {
      // Never route a URL from a shared row. Only use a fresh catalogue
      // response from this phone, with a validated first-party destination.
      const url=await hub.obtain(key,track,httpRequest,signal);
      if (!url || signal?.aborted) return null;
      if (ticket===addressOnly) return {data:{url}};
      let best=null;
      const offers=hub.offers?.(key,track);
      for (const candidate of offers?.length ? offers : [url]) {
        if (signal?.aborted) return null;
        const probe=await probeRealAudio(candidate,ticket);
        if (!probe || signal?.aborted) continue;
        const ext=new URL(candidate).pathname.match(/\.(mp3|flac|m4a|ogg|wav|aac)$/i)?.[1] || 'mp3';
        const offer={url:candidate,ext,probe,sourceLabel:hub.byKey.get(key).label};
        best=preferStream(best,offer,quality,trackSeconds(track));
        if (!probe.unverified && describeStream(best,trackSeconds(track)).quality===quality) break;
      }
      return best;
    }};
  }
  const mainChannels = Object.keys(channels);
  function prepareAddress(track, quality, signal) {
    track=mobileRecording(track);
    if (signal.aborted || track.is_preview || track.localUri || track._syncTitle) return null;
    const primary = channelKey(track.source);
    const key = streamIdentity(track,primary) ? primary : mainChannels.find(k=>streamIdentity(track,k));
    if (!key) return null;
    const query = channels[key].read(track,quality,signal,{},addressOnly).catch(()=>null);
    const ticket = {key,id:streamIdentity(track,key),quality};
    ticket.result = withBudget(query,addressTimeout,null).then(data=>{
      ticket.prefixUrl = candidateUrl(key,data,track);
      // If the lookup is unavailable, retain the regular first-party option
      // for compressed tiers only. The foreground still validates the recording.
      if (!ticket.prefixUrl && key==='netease_direct' && ['standard','high'].includes(quality)) {
        ticket.directFirst = true;
        ticket.prefixUrl = netEaseDirectUrl(track.neteaseId);
      }
      return data;
    });
    return ticket;
  }
  // Normalize catalogue metadata, not arbitrary text in parentheses. A title
  // containing "(Part II)" is a different work, while an OST credit can vary
  // between providers. Preserve non-neutral edition labels for comparison.
  const FEATURE = /\b(?:feat(?:uring)?|ft)\b\.?\s*/i;
  const CREDIT_SPLIT = /[\/,&、;×]|\s+x\s+|\b(?:feat(?:uring)?|ft)\b\.?\s*/i;
  const PREVIEW = /试听|彩铃|铃声|片段|高潮版|\b(?:preview|ringtone|snippet|teaser)\b/i;
  const EDITIONS = [
    /伴奏|纯音乐|\b(?:instrumental|karaoke|inst)\b/i, /remix|混音/i, /翻唱|\bcover\b/i,
    /\bacoustic\b|不插电/i, /粤语版|广东话版/i, /国语版|普通话版/i, /加速|sped up/i,
    /降调|慢速|slowed/i, /剪辑|短版|\bedit\b/i, /重录|重制|\bremaster(?:ed)?\b/i,
    /加长|\bextended\b/i, /\bdemo\b|小样/i, LIVE_ALBUM,
  ];
  const metaText = value => foldTrad(cleanHtml(value).normalize('NFKC')
    .replace(/<\/?(?:em|b|strong|font)\b[^>]*>/gi,'').replace(/\s+/g,' ')).trim();
  const metaKey = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
  const OST_CREDIT = /\s*[-–—·|:]?\s*[(【\[]?\s*(?:电影|电视剧|电视|网剧|动画片?|动漫|游戏)?\s*《[^》]+》\s*(?:电影|电视剧|网剧|动画|游戏)?\s*(?:推广曲|宣传曲|主题曲|片头曲|片尾曲|插曲|原声带|OST)\s*[)】\]]?$/i;
  const TITLE_CREDIT = /\s*[-–—·|:]?\s*[(【\[]?\s*(?:原版|正式版|录音室版|单曲版|\bstudio version|\b(?:original\s+(?:motion picture\s+)?)?soundtrack|\bo\.?s\.?t\.?|\bfrom\s+["“《][^"”》]+["”》])\s*[)】\]]?$/i;
  function catalogueTitle(value) {
    const raw = metaText(value);
    const title = raw.replace(/\s*[(【\[]\s*(?:feat(?:uring)?|ft)\b[^)】\]]*[)】\]]\s*$/i,'')
      .replace(/\s+(?:feat(?:uring)?|ft)\b\.?\s*.+$/i,'')
      .replace(OST_CREDIT,'')
      .replace(TITLE_CREDIT,'')
      .trim();
    return title || raw;
  }

  // Each contributor gets a set of exact spellings. Never use substrings
  // ("Lab" must not authorize "Lab Cover"). An explicit bilingual credit
  // can supply its two halves without guessing an alias for future songs.
  function contributors(value) {
    return metaText(value).split(CREDIT_SPLIT).map(part=>{
      const text = part.trim();
      const key = metaKey(text);
      if (!key || /^(?:未知艺人|未知歌手|本地音乐|群星|unknown|variousartists)$/.test(key)) return null;
      const names = [key];
      const both = text.replace(/[()[\]【】]/g,' ').trim()
        .match(/^(\p{Script=Han}{2,})\s+([a-z][a-z '.-]{1,})$|^([a-z][a-z '.-]{1,})\s+(\p{Script=Han}{2,})$/iu);
      if (both && !ALT_VER_RE.test(text) && !LIVE_RE.test(text))
        names.push(...both.slice(1).filter(Boolean).map(metaKey));
      return new Set(names.map(s=>_ALIAS_LOOKUP.get(s) ?? s));
    }).filter(Boolean);
  }
  const sharedArtist = (left,right) => !!left && !!right && [...left].some(k=>right.has(k));
  function artistMatch(a,b) {
    const guests = t => contributors(metaText(t.song_name).split(FEATURE)[1]);
    const left = contributors(a.singers), right = contributors(b.singers);
    if (/翻唱|模仿|致敬|\bcover\b/i.test(b.singers)) return false;
    if (!left.length) return true;
    if (!right.length) return false;
    const firstGuests = guests(a), secondGuests = guests(b);
    if (sharedArtist(left[0],right[0])) {
      const aGuests=[...firstGuests,...left.slice(1)], bGuests=[...secondGuests,...right.slice(1)];
      return !aGuests.length || !bGuests.length || aGuests.some(g=>bGuests.some(h=>sharedArtist(g,h)));
    }
    // Credit order can change. Each lead must be named on the other side.
    return [...right,...secondGuests].some(id=>sharedArtist(left[0],id)) &&
      [...left,...firstGuests].some(id=>sharedArtist(right[0],id));
  }

  // A desktop catalogue can have different credits, IDs and even the
  // duration of a short edit. Never relax the identity checks used to merge
  // libraries, reuse local audio, or validate a LAN stream.
  function syncTitleHit(row, hit) {
    if (!hit || hit.is_preview || hit.localUri) return false;
    if (row._requireArtist && contributors(row.singers).length && contributors(hit.singers).length &&
        !artistMatch(row,hit)) return false;
    const name = catalogueTitle(phoneTitle(row)), title=catalogueTitle(hit.song_name);
    if (!name || !title || PREVIEW.test(title) || [15,30,45,60].includes(trackSeconds(hit))) return false;
    if (metaKey(name)===metaKey(title)) return true;
    // Platform suffixes like "(2025 Remastered)" and bilingual subtitles
    // vary. Never treat a substring match or another track number as a hit.
    const stem=t=>t.replace(/\s*(?:\([^)]*\)|【[^】]*】|\[[^\]]*\])\s*$/,'').trim();
    const base=metaKey(stem(name));
    if (!base || base!==metaKey(stem(title))) return false;
    const wrongEdition=t=>LIVE_RE.test(t) || ALT_VER_RE.test(t) || /\b(?:instrumental|karaoke|demo|acoustic)\b/i.test(t);
    return !wrongEdition(name) && !wrongEdition(title) &&
      ![name,title].some(t=>/\b(?:part|vol|pt|chapter|track)\.?\s*(?:\d+|[ivx]+)\b|第[一二三四五六七八九十\d]+[部章节]/i.test(t));
  }
  function syncTitleScore(row,hit) {
    let score=contributors(row.singers).length && artistMatch(row,hit) ? 100 : 0;
    if (metaKey(catalogueTitle(phoneTitle(row)))===metaKey(catalogueTitle(hit.song_name))) score+=20;
    if (trackSeconds(hit)>60) score+=5;
    return score;
  }
  function syncTitleCandidates(row,hits) {
    const seen=new Set(), results=[];
    for (const hit of hits.flatMap(h=>h._alts?.length ? h._alts : [h])) {
      const id=streamIdentity(hit,hit.source);
      if (!id || seen.has(id) || !syncTitleHit(row,hit)) continue;
      seen.add(id);
      results.push({...hit,versionTag:versionTagOf(hit),_sc:syncTitleScore(row,hit)});
    }
    return results.sort((a,b)=>b._sc-a._sc);
  }

  function sameRecording(track, other) {
    if (!track || !other || other.is_preview) return false;
    const name = metaKey(catalogueTitle(track.song_name));
    if (!name || name!==metaKey(catalogueTitle(other.song_name))) return false;
    const descriptor = t => metaText(t.song_name)+' '+metaText(t.album);
    const left = descriptor(track), right = descriptor(other);
    if (PREVIEW.test(right) || versionTagOf(track)!==versionTagOf(other) ||
        EDITIONS.some(re=>re.test(left)!==re.test(right)) || !artistMatch(track,other)) return false;
    const a = trackSeconds(track), b = trackSeconds(other);
    if (!a && [15,30,45,60].includes(b)) return false;
    return global.AttunePlayback?.fitsDuration({duration_sec:a},{duration_sec:b}) ??
      (!a || !b || Math.abs(a-b)<=Math.min(12,Math.max(4,Math.max(a,b)*.07)));
  }

  // Qishui imports may describe a short edit and carry no usable playback
  // identity. Keep normal recording checks strict for every identified track.
  function shortCatalogueRow(t) {
    if (!t || t.is_preview || t.localUri ||
        ![t.source,t.source_id].some(v=>/^(?:soda_import|SodaMusicClient|汽水音乐|汽水)$/.test(v))) return false;
    const seconds = trackSeconds(t);
    return seconds>0 && seconds<=180 && !mainChannels.some(k=>streamIdentity(t,k));
  }

  function restoresFullRecording(row, candidate) {
    if (!shortCatalogueRow(row) || !candidate || candidate.is_preview ||
        !streamIdentity(candidate,candidate.source)) return false;
    const a = trackSeconds(row), b = trackSeconds(candidate);
    if (b<Math.max(120,a*1.5,a+45) || b>600) return false;
    // Do not strip bracketed qualifiers: a live session, cover, radio edit
    // or remix can otherwise look exactly like the longer studio recording.
    const canonical = s => foldTrad(cleanHtml(s).normalize('NFKC').toLowerCase()).replace(/[^\p{L}\p{N}]+/gu,'');
    const name = canonical(row.song_name);
    if (!name || name!==canonical(candidate.song_name)) return false;
    for (const t of [row,candidate]) {
      if (versionTagOf(t)!=='正式原版' || PREVIEW.test(t.song_name+' '+t.album) ||
          /混音|不插电|慢速|精简|剪辑|节选|选段|抢先|短版|加长|重制|重录|翻录|instrumental|karaoke|acoustic|slowed|sped up|\b(?:edit|extended|demo|remaster(?:ed)?)\b/i.test(t.song_name+' '+(t.album||''))) return false;
    }
    const artist = t => {
      const raw = cleanHtml(t.singers).normalize('NFKC');
      if (/[/,&、;]|\b(?:feat|ft)\.?\s+/i.test(raw)) return null;
      const key = canonical(raw);
      if (!key || /^(?:未知艺人|未知歌手|群星|本地音乐|variousartists|unknown)$/.test(key)) return null;
      return catalogueArtist(key);
    };
    const lead = artist(row);
    return lead!=null && lead===artist(candidate);
  }

  function sameCatalogueRecording(track, other) {
    return sameRecording(track,other) || restoresFullRecording(track,other);
  }

  // A shared playlist may contain only a title and artist. If the first ID
  // is missing or unusable, prepare ONE matching domestic alternative. Only
  // use public search metadata, and recheck its identity on handoff.
  async function prepareAlternateAddress(track, quality, signal, previous) {
    if (signal.aborted) return null;
    if (track._syncTitle && !track.localUri && track.song_name) {
      const hits=await findTrackAlternatives(track,signal);
      if (signal.aborted) return null;
      const candidate=hits.find(t=>streamIdentity(t,t.source)!==previous?.id);
      if (!candidate) return null;
      const ticket=prepareAddress(candidate,quality,signal);
      if (ticket) ticket.alternate=candidate;
      return ticket;
    }
    if (!track.song_name || !normClean(track.singers) ||
        track.singers==='未知艺人' || track.localUri || track.is_preview) return null;
    track = mobileRecording(track);
    const short = shortCatalogueRow(track);
    let reserve;
    const select = rows => rows.filter(t=>{
      const id = streamIdentity(t,t.source);
      if (!id || id===previous?.id || !sameCatalogueRecording(track,t)) return false;
      // Give the full-length entry priority over a short or untimed hit.
      if (short && !restoresFullRecording(track,t)) { reserve ||= t; return false; }
      return true;
    });
    let candidate = select(knownAlternatives(track))[0];
    if (!candidate) {
      const other = mainChannels.find(k=>streamIdentity(track,k) && k!==previous?.key);
      if (other) candidate = {...track,source:other};
    }
    if (!candidate) {
      const {q,cleanSong} = catalogueQueries(track);
      const read = fn => async () => {
        if (signal.aborted) return [];
        const fetch=term=>(fn===searchQQDirect ? fn(term,10,1,true) : fn(term,10,1)).then(select).catch(()=>[]);
        const first = fetch(q);
        if (q===cleanSong) return first;
        return firstBatch(()=>first,()=>signal.aborted ? [] : fetch(cleanSong),550);
      };
      const sources = previous?.key==='netease_direct' ? [searchKugouDirect,searchQQDirect] :
        [searchNetEaseDirect,searchKugouDirect];
      const rows = await withBudget(firstBatch(read(sources[0]),read(sources[1]),350).catch(()=>[]),2400,[]);
      candidate = rows[0] || reserve;
    }
    if (!candidate || signal.aborted) return null;
    const ticket = prepareAddress(candidate,quality,signal);
    if (ticket) ticket.alternate = candidate;
    return ticket;
  }
  function channelKey(source) {
    if (source === 'netease' || source === 'netease_chart') return 'netease_direct';
    return source === 'migu_import' ? 'migu' : source;
  }
  function streamIdentity(t, source) {
    const key = channelKey(source);
    if (!Object.prototype.hasOwnProperty.call(channels, key)) return '';
    // Some shared QQ playlists store only a numeric song ID. Do not send
    // that value as a mid or invent a new recording from its list position.
    const id = String(t[channels[key].field] || '').trim();
    if (key==='qq' && (!id || placeholderId.test(id)) && /^\d+$/.test(t.qqSongId) &&
        !placeholderId.test(t.qqSongId)) return 'qq:id:'+t.qqSongId;
    if (key==='migu' && !t.miguCopyrightId) return '';
    if (optionalChannels.includes(key) && !hub?.hasOffer?.(key,id)) return '';
    return id && !placeholderId.test(id) && !/[\s:/?#]/.test(id) ? key + ':' + id : '';
  }

  // Imported lists can carry only "mm:ss", or no duration at all. Don't
  // classify ordinary short works (or an explicitly selected ring tone) by
  // length alone. Unknown lengths get only the common, exact preview cuts.
  function trackSeconds(t) {
    const seconds = Number(t?.duration_sec);
    if (seconds > 0 && Number.isFinite(seconds)) return seconds;
    const value = String(t?.duration || '').trim();
    if (!/^\d{1,3}(:[0-5]\d){1,2}$/.test(value)) return 0;
    return value.split(':').reduce((total, part) => 60 * total + Number(part), 0);
  }
  function truncatedAudio(track, actual, recording) {
    if (track?.is_preview || !Number.isFinite(actual) || actual <= 0) return false;
    const useFresh=track?._syncTitle && recording && !recording.localUri;
    const expected = useFresh || restoresFullRecording(track,recording) ? trackSeconds(recording) : trackSeconds(track) || trackSeconds(recording);
    if (!expected) return [30,60].some(cut=>Math.abs(actual-cut) < .25);
    return expected - actual > 12 && (actual <= 61 || actual < expected * .8);
  }
  function clippedHeader(probe, track, recording) {
    if (!probe || probe.unverified || track.is_preview) return false;
    if (probe.codec === 'flac' && probe.frames && probe.sampleRate)
      return truncatedAudio(track,probe.frames / probe.sampleRate,recording);
    // Use a measured CBR frame only. A requested bitrate, response size
    // alone or the first frame of a tagged VBR file cannot establish length.
    if (probe.codec !== 'mp3' || !probe.bitrateKbps || !probe.totalBytes) return false;
    const seconds = (probe.totalBytes - (probe.tagBytes || 0)) * 8 / (probe.bitrateKbps * 1000);
    return [15,30,45,60,90].some(cut=>Math.abs(seconds-cut)<.4 && truncatedAudio(track,cut,recording));
  }

  // A requested tier or a large file alone is never evidence of resolution.
  // The Android probe yields a codec and FLAC STREAMINFO when available.
  function describeStream(stream, duration) {
    const {probe = {}, ...result} = stream;
    const mime = String(probe.contentType || '').split(';')[0].toLowerCase();
    const declared = { 'audio/mpeg': 'mp3', 'audio/flac': 'flac', 'audio/x-flac': 'flac', 'audio/mp4': 'm4a', 'audio/wav':'wav', 'audio/x-wav':'wav' }[mime];
    const codec = probe.codec || declared || '';
    const ext = codec || (['mp3','m4a','flac','ape','wav','ogg'].includes(stream.ext) ? stream.ext : 'mp3');
    const sampleRate = Number(probe.sampleRate) || 0, bitDepth = Number(probe.bitDepth) || 0;
    const lossless = !probe.unverified && (['flac','ape'].includes(probe.codec) || probe.codec==='wav' && probe.wavPcm) &&
      sampleRate >= 8000 && sampleRate <= 768000 &&
      bitDepth >= 4 && bitDepth <= (probe.codec==='wav' ? 64 : 32);
    const channels = Number(probe.channels) || 0;
    const frames = lossless && probe.codec === 'flac' ? Number(probe.frames) || 0 : 0;
    const pcmTag = frames && channels && probe.pcmTag ? probe.pcmTag : '';
    const prefixTag = !probe.unverified && probe.totalBytes >= 4096 && probe.prefixDigest
      ? probe.totalBytes + ':' + probe.prefixDigest : '';
    const seconds = frames ? frames / sampleRate : duration;
    const losslessContainer = ['flac','ape','wav'].includes(ext);
    const kbps = losslessContainer ? 0 : Number(stream.bitrate) || 0;
    const frameRate = !probe.unverified && probe.codec === 'mp3' ? Number(probe.bitrateKbps) || 0 : 0;
    const audioBytes = Number(probe.totalBytes) - (Number(probe.tagBytes) || 0);
    const estimate = !frameRate && !probe.unverified && audioBytes > 0 && seconds > 0 && (lossless || !losslessContainer);
    const rawRate = frameRate || Math.round(estimate ? audioBytes * 8 / seconds / 1000 : kbps > 10000 ? kbps / 1000 : kbps);
    // Reject provider selectors (740 / 999) and impossible duration estimates.
    const bitrate = rawRate > 0 && (lossless || rawRate <= (ext === 'mp3' ? 350 : 600)) ? rawRate : 0;
    const estimated = Boolean(estimate && bitrate);
    let quality = 'unknown';
    if (lossless) quality = bitDepth >= 24 && sampleRate >= 48000 ? 'hires' : 'lossless';
    // A provider's advertised bitrate can describe the requested tier even
    // when it supplied a lower-quality fallback. Only grade a measured file.
    else if ((estimated || frameRate) && bitrate && !losslessContainer) quality = bitrate >= 240 ? 'high' : 'standard';
    return { ...result, codec, ext, lossless, verifiedLossless:lossless, quality, sampleRate, bitDepth, channels, frames, pcmTag, prefixTag, bitrate, estimated };
  }

  // Some servers reject Range/CORS but do serve the media element. Verify
  // that fallback separately without interrupting the currently playing song.
  function confirmMedia(stream,track,signal) {
    return new Promise((resolve,reject)=>{
      if (signal.aborted) return reject(new DOMException('已取消','AbortError'));
      const audio=document.createElement('audio');
      const finish=error=>{
        clearTimeout(timer);
        signal.removeEventListener('abort',abort);
        audio.onloadedmetadata=audio.onerror=null;
        audio.removeAttribute('src');
        audio.load();
        if (error) reject(error); else resolve();
      };
      const abort=()=>finish(new DOMException('已取消','AbortError'));
      const timer=setTimeout(()=>finish(Object.assign(Error('timeout'),{code:'NETWORK'})),4500);
      signal.addEventListener('abort',abort,{once:true});
      audio.onerror=()=>finish(Error('decode'));
      audio.onloadedmetadata=()=>{
        const seconds=audio.duration;
        if (!isFinite(seconds) || seconds<=0) return finish(Error('duration'));
        if (truncatedAudio(track,seconds,stream.recording))
          return finish(Object.assign(Error('preview'),{code:'PREVIEW'}));
        finish();
      };
      audio.preload='metadata';
      audio.src=stream.url;
    });
  }

  async function resolvePlayable(track, opts = {}) {
    const started=Date.now();
    const imported=(track._syncTitle || track.catalog_only) && !opts.exactSource && !track.localUri
      ? {_syncTitle:true,_requireArtist:!track._syncTitle,song_name:track.song_name,singers:track.singers} : null;
    if (imported) {
      // An imported ID can be a desktop token, stale preview or playlist
      // position. In contrast, manual directory results may already contain
      // phone-side alternatives. Don't discard those just to search again.
      const ready=opts.ticket?.alternate;
      const candidates=syncTitleCandidates(imported,[
        ...freshMatches(imported), ...(!track._syncTitle ? knownAlternatives(track) : []),
      ]);
      const first=ready && syncTitleHit(imported,ready) && opts.ticket.quality===(opts.quality || 'high') ?
        ready : candidates[0] || await firstPhoneHit(imported,opts.signal);
      // Once a fresh phone result confirms the credit, don't let an unrelated
      // cover race the identified recording during automatic failover. Stale
      // desktop credits still allow the normal title-only recovery.
      if (contributors(imported.singers).length && artistMatch(imported,first)) imported._requireArtist=true;
      track=candidates.length>1 || (candidates.length && first!==candidates[0]) ?
        {...first,_alts:[...(first._alts || []),...candidates]} : first;
      // Start lyrics while the phone probes this recording, never against
      // transferred service identifiers or the duration of a desktop preview.
      if (!opts.signal?.aborted) opts.onRecording?.(track);
    }
    track=mobileRecording(track);
    const accepts = t=>imported ? syncTitleHit(imported,t) : sameCatalogueRecording(track,t);
    const expected = trackSeconds(track);
    if (expected && !track.duration_sec) track = {...track,duration_sec:expected};
    const quality = opts.quality || 'high';
    const wantsLossless = quality === 'hires' || quality === 'lossless';
    const job = new AbortController();
    const abort = () => job.abort();
    const reserved = new Set(opts.excludeIds || []);
    const rejectedUrls = new Set(opts.excludeUrls || []);
    const mediaHeaders = new Map();
    const exact = Boolean(opts.exactSource);
    const distance = candidate => tierDistance(candidate.quality, quality);
    let fallback = null, unverified = null, clipped = false, catalogueFailure = '';
    let notifyFallback;
    const available = new Promise(resolve=>{ notifyFallback = resolve; });
    const ticket = opts.ticket;
    const alternate = !exact && ticket?.alternate && accepts(ticket.alternate) ? ticket.alternate : null;
    const prepared = ticket && !opts.download && ticket.quality===quality && ticket.id &&
      streamIdentity(alternate || track,ticket.key)===ticket.id && (!exact || ticket.key===channelKey(track.source));
    const failures = new Set();
    const budget = opts.download ? 20000 : exact || opts.matchTier ? 13500 : 9500;
    const remaining = () => Math.max(0, budget - (Date.now() - started));
    if (opts.signal?.aborted) throw new Error('已取消');
    opts.signal?.addEventListener('abort', abort, {once:true});

    async function tryTracks(tracks, keys, requestBudget=6300) {
      const candidates = [];
      const planned = new Set(reserved);
      for (const key of keys) {
        for (const t of tracks) {
          const id = streamIdentity(t, key);
          if (!id || planned.has(id) || (t !== track && t.is_preview)) continue;
          if (t !== track && !accepts(t)) continue;
          planned.add(id);
          candidates.push({key, t});
        }
      }
      if (!candidates.length || !remaining() || job.signal.aborted) return null;
      // Try a second network before retrying other IDs on the same host.
      const firstBySource = new Set();
      const deferred = [];
      for (let i=0;i<candidates.length;) {
        const key = candidates[i].key;
        if (firstBySource.has(key)) deferred.push(...candidates.splice(i,1));
        else { firstBySource.add(key); i++; }
      }
      candidates.push(...deferred);
      // The worker count limits concurrent sockets. Keep later IDs in the
      // backlog even when the row was assembled from more than six offers.
      for (const {key,t} of candidates) reserved.add(streamIdentity(t,key));
      // Stagger one probe per known service. A pair of stalled sockets must
      // never hold the only high-resolution candidate until the next timeout.
      let next = 0;
      const group = new AbortController();
      const stop = () => group.abort();
      job.signal.addEventListener('abort', stop, {once:true});
      const attempt = async () => {
        while (!group.signal.aborted && next < candidates.length && remaining()) {
          const {key, t} = candidates[next++];
          const request = new AbortController();
          const cancel = () => request.abort();
          group.signal.addEventListener('abort', cancel, {once:true});
          // Bound each worker independently. One unreachable host should not
          // consume the other worker's time or block the next network.
          const backlog=candidates.length-next;
          const slice = opts.download || exact ? budget : backlog ?
            Math.min(requestBudget,Math.max(1900,remaining()/Math.min(4,1+backlog))) : requestBudget;
          const joined = prepared && t===(alternate || track) && key===ticket.key;
          const link = joined ? {...ticket} : {};
          link.failed = reason => failures.add(reason);
          link.rejectedUrls = rejectedUrls;
          link.headers = mediaHeaders;
          const matchSeconds = imported || restoresFullRecording(track,t) ? trackSeconds(t) : expected;
          link.acceptHeader = probe => {
            if (clippedHeader(probe,imported ? t : track,t)) {
              clipped = true;
              return false;
            }
            // A full but different edit must not displace another encoding
            // of the requested recording, even on the same platform.
            return !(probe.codec === 'flac' && probe.frames && probe.sampleRate &&
              matchSeconds > 30 && Math.abs(probe.frames / probe.sampleRate - matchSeconds) > 12);
          };
          const raw = await withBudget(channels[key].read(t, quality, request.signal, opts, link)
            .catch(() => null), Math.min(slice,remaining()), undefined);
          if (raw === undefined) failures.add('超时');
          group.signal.removeEventListener('abort', cancel);
          cancel();
          if (!raw || group.signal.aborted || rejectedUrls.has(raw.url) ||
              rejectedUrls.has(raw.probe?.finalUrl)) continue;
          const stream = describeStream(raw, trackSeconds(t) || expected);
          stream.cover = t.cover_url;
          if (joined) {
            stream.prepared = true;
            if (link.prefixId && link.prefixUrl && (link.prefixUrl === raw.url || link.prefixUrl === raw.probe?.finalUrl))
              stream.prefixId = link.prefixId;
          }
          // Keep the URL stable for comparing retries. The native transport may
          // follow a redirect to a short-lived media URL.
          if (/^https?:\/\//i.test(raw.probe?.finalUrl || '')) stream.effectiveUrl = raw.probe.finalUrl;
          // Keep only the winning platform ID. Copying all IDs here would let
          // an unrelated merged version drive the lyric clock on a quality swap.
          const field = channels[key].field;
          stream.recording = {
            source: key, [field]: t[field], id: streamIdentity(t, key),
            song_name: t.song_name || track.song_name, singers: t.singers || track.singers,
            album: t.album || track.album, duration_sec: trackSeconds(t) || expected,
          };
          // These IDs belong to the same selected recording, and are
          // required to request a different encoding without a title search.
          if (key === 'kugou') Object.assign(stream.recording, {kugou320Hash:t.kugou320Hash, kugouSqHash:t.kugouSqHash});
          if (key === 'migu') stream.recording.miguCopyrightId = t.miguCopyrightId;
          if (key === 'qq' && t.qqSongId) stream.recording.qqSongId = t.qqSongId;
          if (stream.ext === 'ape' && !opts.download && !document.createElement('audio').canPlayType('audio/ape')) continue;
          if (raw.probe?.unverified) {
            if (!unverified) unverified = {...stream,unverified:true};
            continue;
          }
          if (stream.quality === quality || (quality === 'lossless' && stream.quality === 'hires')) return stream;
          if (!fallback) notifyFallback();
          if (!fallback || distance(stream) < distance(fallback)) fallback = stream;
          if (exact) return stream;
        }
        return null;
      };
      const run = new Promise(resolve => {
        let workers = Math.min(candidates.length, 6, Math.max(2, firstBySource.size));
        const finish = value => { if (value || --workers === 0) resolve(value); };
        const runNext = () => attempt().then(finish, () => finish(null));
        for (let i=1;i<workers;i++) {
          const timer = setTimeout(runNext, i * (wantsLossless ? 40 : 70));
          group.signal.addEventListener('abort', () => clearTimeout(timer), {once:true});
        }
        runNext();
        group.signal.addEventListener('abort', () => resolve(null), {once:true});
      });
      const result = await withBudget(run, Math.min(remaining(), exact || opts.download ? budget : 8500), null);
      group.abort();
      job.signal.removeEventListener('abort', stop);
      return result;
    }

    try {
      const main = mainChannels;
      const primary = prepared ? ticket.key : channelKey(track.source);
      const keys = exact ? [channelKey(track.source)] : main.includes(primary)
        ? [primary,...main.filter(key=>key!==primary)] : main;
      const short = shortCatalogueRow(track);
      const known = exact ? [track] : [track, ...knownAlternatives(track)]
        .filter(t=>!short || restoresFullRecording(track,t));
      if (prepared && alternate) known.unshift(alternate);
      const preferred = tryTracks(known, keys);
      // Consume matches as each catalogue answers. A slow first match must
      // not hold later matches until the socket or the entire search expires.
      // Reserve known ids up front, including staggered workers.
      const alternatives = () => new Promise(resolve => {
        if (!track.song_name || job.signal.aborted || !remaining()) return resolve(null);
        const pending = [], queued = new Set(), active = new Set();
        const perProvider = new Map();
        let complete = false, closed = false;
        // A quick untimed or short hit must not occupy the same provider's
        // only worker before its title-only results arrive. Never hold a
        // legitimate short track indefinitely if one catalogue stalls.
        let waitForFull = short;
        const release = () => { waitForFull = false; pump(); };
        const grace = short ? setTimeout(release,650) : null;
        const finish = result => {
          if (closed) return;
          closed = true;
          clearTimeout(grace);
          resolve(result);
        };
        job.signal.addEventListener('abort', () => finish(null), {once:true});
        function pump() {
          while (!closed && pending.length && active.size < mainChannels.length && remaining()) {
            // A stalled platform may return multiple IDs for a single song.
            // Leave a slot free so the next platform can start immediately.
            const index = pending.findIndex(r=>!active.has(channelKey(r.source)) &&
              (!waitForFull || restoresFullRecording(track,r)));
            if (index<0) break;
            const [item] = pending.splice(index,1);
            const key = channelKey(item.source);
            active.add(key);
            // One unresponsive ID should not consume the entire window
            // for the remaining matches on that provider.
            const backlog=pending.filter(t=>channelKey(t.source)===key).length;
            const slice=Math.min(6300,Math.max(1900,Math.floor(remaining()/Math.min(4,backlog+1))));
            tryTracks([item],[key],slice).then(stream => {
              if (stream) finish(stream);
            }).catch(()=>{}).finally(() => {
              active.delete(key);
              pump();
            });
          }
          if (!active.size && complete) {
            if (waitForFull && pending.length && remaining()) release();
            else finish(null);
          }
        }
        function enqueue(rows) {
          if (closed || job.signal.aborted) return;
          const newRows=rankedCandidates(imported || track,rows,true);
          for (const r of newRows) {
            // Retain later IDs even while the first one is pending. A small
            // queue used to lose playable choices visible in the source menu.
            // pump() still caps concurrency independently of this backlog.
            const key=channelKey(r.source), id=streamIdentity(r,key);
            const count=perProvider.get(key) || 0;
            if (!id || reserved.has(id)) continue;
            if (queued.has(id)) {
              if (waitForFull && restoresFullRecording(track,r)) {
                const earlier=pending.findIndex(t=>streamIdentity(t,t.source)===id);
                if (earlier>=0) pending[earlier]=r;
              }
              continue;
            }
            if (count>=SOURCE_CHOICES) continue;
            perProvider.set(key,count+1);
            queued.add(id);
            pending.push(r);
          }
          if (imported) pending.sort((a,b)=>b._sc-a._sc);
          pump();
        }
        if (short && track._alts?.length) enqueue([]);
        const {lookup,failed}=alternateLookup(imported || track,job.signal,enqueue);
        lookup.then(rows=>{
          catalogueFailure=failed();
          enqueue(rows);
        }).catch(()=>{}).finally(()=>{complete=true; pump();});
      });
      let selected = null;
      if (exact || opts.download) {
        selected = await preferred;
        if (!selected && !exact && !job.signal.aborted) selected = await withBudget(alternatives(),remaining(),null);
      } else {
        // A single unreachable provider is common on a cold cellular route.
        // Start catalogue matching before that provider's socket timeout.
        const first = await withBudget(preferred, prepared && ticket.prefixId ? 160 : 95, undefined);
        if (first) selected = first;
        else if (!job.signal.aborted && remaining()) {
          const secondary = alternatives();
          const winner = Promise.race([
            preferred.then(x => x || secondary),
            secondary.then(x => x || preferred),
          ]);
          // Start the extra quality window even if a playable fallback
          // appears after the second search has already started.
          selected = await withBudget(opts.matchTier ? winner : Promise.race([winner,available]),remaining(),null);
          if (selected === undefined && fallback)
            selected = await withBudget(winner,Math.min(wantsLossless ? 1100 : 175,remaining()),null);
        } else selected = await preferred;
      }
      if (job.signal.aborted) throw new Error('已取消');
      if (!selected && !fallback && !unverified) {
        // Don't keep handing the same stale phone IDs to a manual retry.
        if (imported) {
          const q=phoneTitle(imported);
          phoneQueries.delete(q);
          secondQueries.delete(q);
          phoneMatches.delete(titleIndex(imported));
        }
        // A missing secondary API is not evidence of a device outage if
        // the primary already supplied an explicit media result.
        if (catalogueFailure && (catalogueFailure!=='目录接口不存在' || (!clipped && !failures.size))) {
          failures.add(catalogueFailure==='接口异常' || catalogueFailure==='目录接口不存在' ? '连接失败' : catalogueFailure);
        }
        const reason = ['域名解析失败','证书或安全连接异常','连接失败','超时','平台限制访问','无效音频']
          .find(value=>failures.has(value)) || (!remaining() ? '超时' : '');
        const code = !reason ? 'NO_MATCH' : reason==='平台限制访问' ? 'RESTRICTED' :
          reason==='无效音频' ? 'BAD_AUDIO' : 'NETWORK';
        // One confirmed clip plus a failed connection to the remaining
        // providers is not a conclusive preview-only result. Allow recovery.
        if (clipped && code !== 'NETWORK')
          throw Object.assign(new Error('音源仅返回片段，未找到完整录音'), {code:'PREVIEW'});
        throw Object.assign(new Error(exact ? '所选音源暂不可用' : '未找到可播放的原版，请换源重试'),{code,reason});
      }
      return selected || fallback || unverified;
    } finally {
      opts.signal?.removeEventListener('abort', abort);
      job.abort();
    }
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

  async function checkAppUpdate(currentVersion = '4.3.7') {
    const repo = 'FuerYang0624/Attune';
    const platform = global.Capacitor?.getPlatform?.();
    const isIOS = platform === 'ios' || /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    const isAndroid = !isIOS && (platform === 'android' || /android/i.test(navigator.userAgent || ''));
    const releaseBase = `https://github.com/${repo}/releases`;
    let latestTag = '', latestVersion = '', releaseUrl = `${releaseBase}/latest`, notes = '';
    let downloadUrls = [];

    // The branch manifest may already describe a release that is still building.
    const ts = Date.now();
    const probes = [
      // Real-time GitHub raw manifest
      httpJson(`https://raw.githubusercontent.com/${repo}/main/version.json?t=${ts}`, { timeout: 5000 }).catch(() => null),
      // GitHub Releases API
      httpJson(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, timeout: 5500 }).catch(() => null),
      // GitHub releases HTML fallback
      httpRequest(`${releaseBase}/latest`, { timeout: 5500 }).catch(() => null),
    ];
    const results = await Promise.all(probes);
    const consider = (ver, tag, url, note, dlList) => {
      const cleanV = String(ver || '').replace(/^v/i, '').trim();
      if (!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(cleanV)) return;
      if (!latestVersion || isNewerVersion(cleanV, latestVersion) || (cleanV === latestVersion && !notes && note)) {
        latestVersion = cleanV;
        latestTag = 'v' + cleanV;
        releaseUrl = `${releaseBase}/tag/${latestTag}`;
        notes = String(note || '').trim();
        downloadUrls = (Array.isArray(dlList) ? dlList : []).filter(u => typeof u === "string" && u.startsWith(`${releaseBase}/download/${latestTag}/`));
      }
    };
    const [manifest, release, redirect] = results;
    let incomplete = '';
    for (const r of [release, redirect]) {
      if (!r || r.draft || r.prerelease) continue;
      if (r.tag_name) {
        const list = [];
        for (const a of (Array.isArray(r.assets) ? r.assets : [])) {
          const nm = String(a.name || '').toLowerCase();
          if (isAndroid && nm === 'attune-android.apk' && (!a.state || a.state === 'uploaded') && a.browser_download_url) {
            list.push(a.browser_download_url);
          } else if (isIOS && ['attune-ios-xcode.zip','attune-ios-unsigned.ipa'].includes(nm) &&
                     (!a.state || a.state === 'uploaded') && a.browser_download_url) {
            list.push(a.browser_download_url);
          }
        }
        if (isAndroid && Array.isArray(r.assets) && !list.length) incomplete = String(r.tag_name).replace(/^v/i, '');
        consider(r.tag_name, r.tag_name, r.html_url, r.body, list);
      } else if (r.ok && r.text) {
        const m = String(r.url || '').match(/\/FuerYang0624\/Attune\/releases\/tag\/(v[\d.]+)\/?$/)
          || String(r.text).match(/\/FuerYang0624\/Attune\/releases\/tag\/(v[\d.]+)(?=["'/?#\s])/);
        if (m && m[1]) consider(m[1], m[1], `${releaseBase}/tag/${m[1]}`, '', []);
      }
    }

    if (manifest?.version && !manifest.draft && !manifest.prerelease &&
        (!latestVersion || latestVersion === String(manifest.version).replace(/^v/i,''))) {
      const list = isAndroid ? manifest.apk_urls : (isIOS ? [manifest.ios_project_url, manifest.ios_unsigned_url] : []);
      consider(manifest.version, manifest.tag, manifest.release_url, manifest.notes, list);
      const summary = String(manifest.notes || '').trim();
      if (summary && latestVersion === String(manifest.version).replace(/^v/i,'')) notes = summary;
    }
    if (!latestVersion || latestVersion === incomplete) {
      return { ok: false, hasUpdate: false, currentVersion, latestVersion: currentVersion, releaseUrl, downloadUrl: releaseUrl, downloadUrls: [] };
    }
    if (!downloadUrls.length) {
      const fname = isAndroid ? 'Attune-Android.apk' : '';
      if (fname) {
        const direct = `${releaseBase}/download/${latestTag || ('v' + latestVersion)}/${fname}`;
        downloadUrls = [direct];
      }
    }
    // iPadOS can advertise a desktop Safari user agent. Never send an iOS
    // user to an Android installer or suggest installing an unsigned IPA.
    if (isIOS) downloadUrls = ['Attune-iOS-Xcode.zip','Attune-iOS-Unsigned.ipa']
      .map(name=>`${releaseBase}/download/${latestTag}/${name}`).filter(url=>downloadUrls.includes(url));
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
      const offSec = Number(String(txt || '').match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/im)?.[1] || 0) / 1000;
      for (const raw of String(txt || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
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
    mobileRecording, portableTrack, preferIdentified,
    sameRecording, sameCatalogueRecording, syncTitleHit, trackSeconds, lanJsonRequest, phoneTitle, tierDistance,
    checkConnectivity,
    neteaseCoverBatch,
    NETEASE_CHARTS,
    SCENE_RADIOS,
    PLAYLIST_CATEGORIES,
    fetchHourlyQuote,
    buildPersonalizedTop100, dailyMix, PHONE_CHARTS, fetchPhoneChart,
    browseMobilePlaza,
    kuwoEncryptQuery,
    unifiedSearch:searchLibraryAndDirectories,
    mergeCatalogues(query,primary,other) {
      if (!other.length) return primary;
      return mergeSearch(query,[primary.flatMap(t=>t._alts?.length ? t._alts : [t]),other]);
    },
    resetPhoneSearch:()=>{headerReads.clear();phoneQueries.clear();secondQueries.clear();phoneMatches.clear();++lookupRevision; ++directoryGeneration; hub?.clear?.();},
    searchQQDirect,
    resolveQQStream,
    resolveNetEaseStream,
    searchKugouDirect,
    catalogueCover,
    resolveKugouStream,
    findTrackAlternatives,
    searchMiguDirect,
    resolveMiguStream,
    searchKuwo,
    searchNetEaseDirect,
    resolvePlayable,
    prepareAddress,
    prepareAlternateAddress,
    candidateUrl,
    truncatedAudio, confirmMedia,
    describeStream,
    fetchNetEasePlaylist,
    fetchQQPlaylist, fetchKugouPlaylist, fetchKuwoPlaylist,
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
    mergeSyncData,
    syncWithLan,
    discoverLanDesktop,
    discoverLanDesktops,
    parseQrOrRawLanInput,
    resolveLanBaseUrl,
    handoffPullFromDesktop,
    handoffPushToDesktop,
    syncWithWebDav,
    syncWithGist,
    checkAppUpdate,
  };
  global.AttuneEngine = exportedEngine;
  global.LyraEngine = exportedEngine;
})(typeof window !== 'undefined' ? window : globalThis);
