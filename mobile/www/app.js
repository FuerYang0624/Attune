'use strict';

/* ==========================================================================
   Attune · 知音 Mobile Controller v4.3.6
   - 3-Entry Architecture: 发现 · [Immersive Vertical-Swipe Player] · 我的
   - Full-Screen Progressive Karaoke Lyrics & Full-Screen Hot Comments
   - Dual-Scope Search (Songs + Playlist Plaza) + Outside Camera QR Scanner
   - Native UDP + 48-Thread Real-Subnet LAN Discovery + Secondary Sync Page
   ========================================================================== */

try {
  if (!localStorage.getItem('attune_mob_ls_v30')) {
    const oldKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('lyra_mob_')) oldKeys.push(k);
    }
    oldKeys.forEach(k => {
      const nk = 'attune_mob_' + k.slice(9);
      if (localStorage.getItem(nk) === null) localStorage.setItem(nk, localStorage.getItem(k));
    });
    localStorage.setItem('attune_mob_ls_v30', '1');
  }
} catch {}

let APP_VERSION = '4.3.6';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s || '')
  .replace(/\\u0026/gi, '&').replace(/\\u0027/gi, "'").replace(/&amp;/gi, '&')
  .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const E = window.AttuneEngine || window.LyraEngine;
const songSelection=window.AttunePlayback.selector();
const Native = (window.Capacitor && window.Capacitor.Plugins && (window.Capacitor.Plugins.AttuneNative || window.Capacitor.Plugins.LyraNative)) || null;
const IOS = window.Capacitor?.getPlatform?.()==='ios' ? window.Capacitor.Plugins?.AttuneLyrics : null;
// Android can stream a growing file. iOS plays the remote URL while its
// native download is in progress and uses a local route only after validation.
const AudioCache=Native || (IOS?.queueAudio ? {
  warmAudioPrefix:args=>IOS.queueAudio({...args,action:'warm'}),
  audioPrefixStatus:args=>IOS.queueAudio({...args,action:'inspect'}),
  discardAudioPrefix:args=>IOS.queueAudio({...args,action:'discard'}),
  async openAudioRoute(args) {
    const state=await IOS.queueAudio({...args,action:'open'});
    const route={ticket:state.ticket};
    if (fullyBuffered(state) && /^file:\/\/\/.*\/Library\/Caches\/AttunePlaybackV1\/[a-f0-9-]+\.[a-z0-9]+$/i.test(state.file))
      route.url=window.Capacitor.convertFileSrc(state.file);
    return route;
  },
} : null);
// Container paths can change on every install. Keep the temporary URL map
// in memory and persist only opaque local keys, never a path from a playlist.
let iosFiles = new Map(), iosScan = null, iosImporting = false;
const iosLocal = t => typeof t?.localUri==='string' && t.localUri.startsWith('attune-ios:');
const audioDirect = window.AttuneSharedAudio?.($('#audioDirect'),Native) || $('#audioDirect');
const activeAudio = audioDirect;
const launch = AttuneLaunch(activeAudio, () => currentStream && !mediaOperation?.commit ? curTrack() : null,
  Boolean(Native || window.Capacitor?.isNativePlatform?.()));

const ICON_PLAY_RING  = `<svg viewBox="0 0 24 24" width="22" height="22"><polygon points="8.2,5 19.8,12 8.2,19" fill="currentColor"/></svg>`;
const ICON_PAUSE_RING = `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="6.5" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/></svg>`;
const ICON_PLAY_MINI  = `<svg viewBox="0 0 24 24" width="17" height="17"><polygon points="8,5 19.5,12 8,19" fill="currentColor"/></svg>`;
const ICON_PAUSE_MINI = `<svg viewBox="0 0 24 24" width="17" height="17"><rect x="6.5" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/></svg>`;
const ICON_HEART      = `<svg class="sf" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`;
const ICON_DL         = `<svg class="sf" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.2-4.2M12 15l4.2-4.2M5 19h14"/></svg>`;
const ICON_DL_DONE    = `<svg class="sf" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>`;
const ICON_QUEUE_NEXT = '<svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h17M3 11h8M3 17h6M15 10l7 5-7 5z"/></svg>';
const ICON_SONG_MENU = '<svg class="sf" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="4" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="20" cy="12" r="1.2"/></svg>';
const ICON_NOTE       = `<svg class="sf" viewBox="0 0 24 24"><path d="M9 18V6l12-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
const ICON_LOCK       = `<svg class="sf" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>`;
const ICON_UNLOCK     = `<svg class="sf" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.4-2"/></svg>`;

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; }
}

// ---------------- Persistent Local Store & Listening Time Analytics ----------------
let store = loadJSON('attune_mob_store_v1', {
  playlists: [{ id: 'favorites', name: '我喜欢的音乐', system: true, tracks: [] }],
  history: [],
  downloads: [],
  searchHist: [],
  listenSeconds: 0,
  hourStats: {},
  artistStats: {},
});
if (!Array.isArray(store.playlists) || !store.playlists.some(p => p.id === 'favorites')) {
  store.playlists = [{ id: 'favorites', name: '我喜欢的音乐', system: true, tracks: [] }, ...(store.playlists || [])];
}
if (!Array.isArray(store.downloads)) store.downloads = [];
if (!Array.isArray(store.history)) store.history = [];
if (!Array.isArray(store.searchHist)) store.searchHist = [];
if (typeof store.listenSeconds !== 'number' || store.listenSeconds <= 0) {
  store.listenSeconds = Math.max(0, (store.history.length || 0) * 195);
}
if (!store.hourStats || typeof store.hourStats !== 'object') store.hourStats = {};
if (!store.artistStats || typeof store.artistStats !== 'object') store.artistStats = {};

function saveStore() { return saveJSON('attune_mob_store_v1', store); }

// Clean old synced records once on load. Only this phone's downloads may
// reference its media store. Regular search results retain their alternatives.
// A synced row can have a different provider ID. For offline reuse require
// a named artist, a bounded duration and the same edition as the file.
function sameSavedRecording(track,other) {
  return !!(track && other && !track.is_preview && !other.is_preview &&
    [track,other].every(t=>E.trackSeconds(t)>0 && typeof t.singers==='string' && t.singers.trim() &&
      !/^(?:未知艺人|未知歌手|群星|本地音乐|various artists|unknown)$/i.test(t.singers.trim())) &&
    E.sameCatalogueRecording(track,other));
}
function deviceDownloadFor(track,allowEquivalent=false) {
  if (!track) return null;
  const direct=store.downloads.find(d=>{
    if (!d.localUri || trackKey(d)!==trackKey(track)) return false;
    if (d.id && d.id===track.id && d.source===track.source) return true;
    // Older desktop imports can use a Client name and track_id only.
    const local=E.portableTrack(d);
    return local && local.source===track.source && !!(d.track_id || d.id) &&
      (d.track_id || d.id)===(track.track_id || track.id);
  });
  if (direct || !allowEquivalent) return direct;
  return store.downloads.find(d=>d.localUri && sameSavedRecording(track,E.portableTrack(d)) && localStream(d));
}
function restoreMobileTrack(row) {
  if (IOS && iosLocal(row)) {
    const record=store.downloads.find(d=>d.localUri===row.localUri);
    if (record) return {...record};
    return null; // Don't send deleted local files to a catalogue by name.
  }
  if (row?.localUri && store.downloads.some(d=>d.localUri===row.localUri && trackKey(row)===trackKey(d))) return row;
  const clean=E.portableTrack(row);
  // Legacy sync snapshots predate the local marker. Their portable
  // track_id / source_id survive even when the catalogue entry expired.
  if (clean) clean._syncTitle=row._syncTitle ?? !!(row.track_id || row.source_id);
  return clean;
}
for (const p of store.playlists) {
  if (Array.isArray(p.tracks)) p.tracks=p.tracks.map(restoreMobileTrack).filter(Boolean);
}
store.history=store.history.map(restoreMobileTrack).filter(Boolean);
function favPlaylist() { return store.playlists.find(p => p.id === 'favorites'); }
function trackKey(t) { return t ? `${t.song_name || ''}::${t.singers || ''}` : ''; }
function isFav(t) { return Boolean(t && favPlaylist().tracks.some(x => trackKey(x) === trackKey(t))); }
function isDownloaded(t) { return Boolean(t && store.downloads.some(x => trackKey(x) === trackKey(t))); }

// ---------------- Unified Version Label Sync (Eliminates Version Mismatch!) ----------------
async function syncVersionBadges() {
  if (Native && typeof Native.getAppInfo === 'function') {
    try {
      const info = await Native.getAppInfo();
      if (info && info.versionName && /^\d+\.\d+/.test(info.versionName)) {
        APP_VERSION = info.versionName;
      }
      if (info && info.localIp && $('#mobLocalIpBadge')) {
        $('#mobLocalIpBadge').textContent = `手机 IP：${info.localIp}`;
      }
    } catch {}
  }
  $$('[data-ver-text]').forEach(el => { el.textContent = `v${APP_VERSION}`; });
}

// ---------------- Toast ----------------
let toastTid = null;
function toast(msg,undo) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTid);
  const dismiss=()=>{el.classList.remove('show');el.replaceChildren();};
  if (undo) {
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent='撤销';
    btn.onclick=()=>{clearTimeout(toastTid);dismiss();undo();};
    el.append(btn);
  }
  toastTid = setTimeout(dismiss,undo ? 5200 : 2300);
}

// ---------------- App State ----------------
let activeTab = 'player'; // Default open straight into Qishui Full-Screen Player!
let discoverSection = 'rec';
let lastSongChart = 'hot';
let returnSection = 'rec';
let searchScope = 'songs';   // 'songs' | 'playlists'
let searchMode = 'all';
let searchRaw = [];
let playlistQuery = '';
let songRequest = 0;
let showPreviews = false, onlyLossless = false, previewChoice = null;
let searchOrigin = '';

let mobPlayQual = localStorage.getItem('attune_mob_play_qual') || 'hires';
if (!['standard', 'high', 'lossless', 'hires'].includes(mobPlayQual)) mobPlayQual = 'hires';
let mobPlazaPlatform = 'all';
let mobPlazaCat = '全部精选';
let activeChart = 'taste';
let chartCache = {};
// Small metadata snapshots only. Do not persist stream URLs, local paths,
// cookies, search text or temporary access tokens in the discovery cache.
const discoveryCache = (() => {
  const key='attune_mob_discovery_v1';
  const saved=loadJSON(key, []);
  const items=new Map();
  const week=7*86400000;
  for (const item of Array.isArray(saved) ? saved : []) {
    // Older QQ responses were decoded as UTF-8 before reaching the catalogue.
    if (item?.name==='plaza' && Array.isArray(item.list))
      item.list=item.list.filter(row => row?.platform!=='qq' || !/\uFFFD/.test([row.title,row.sub].join('')));
    if (item?.age > Date.now()-week && item.age <= Date.now() && Array.isArray(item.list) && item.list.length)
      items.set(item.name,item);
  }
  const fields = ('id song_name singers album duration duration_sec cover_url source sourceLabel rank is_preview ' +
    'neteaseId qqMid qqSongId kugouHash kugou320Hash kugouSqHash kugouAlbumId catalog_only rid miguContentId miguCopyrightId').split(' ');
  return {
    read(name) {
      const hit = items.get(name);
      return hit && Date.now()-hit.age < week ? hit.list : null;
    },
    save(name,list) {
      if (!list.length) return;
      const whitelist = name === 'plaza' ? ['platform','rawId','id','title','sub','cover'] : fields;
      const compact = list.slice(0,100).map(row => {
        const item = {};
        for (const k of whitelist) {
          const v = row[k];
          if (typeof v === 'string' && v.length <= 768 || typeof v === 'boolean' || Number.isFinite(v))
            item[k] = v;
        }
        return item;
      });
      items.delete(name);
      items.set(name,{name,age:Date.now(),list:compact});
      while (items.size > 4) items.delete(items.keys().next().value);
      saveJSON(key,[...items.values()]);
    }
  };
})();
const staleCharts = new Set();

let activeLibTab = 'playlists'; // Default '我的' opens My Playlists directory!
let openedCustomPlId = '', playlistScroll = 0;
let pendingAddTrack = null;
let activePlazaData = null;

let queue = [];
let qIdx = -1;
let playReq = 0;
let shuffleOn = false;
let repeatMode = 'all';
let lrcLines = [];
let lrcActive = -1;
let lrcOffset = 0;
let lrcSize = Number(localStorage.getItem('attune_mob_lrc_size') || 22);
let lastCmtKey = '';
let lastPlayingState = null;
let mobTrackStartedAt = 0;
let sleepTimerId = null;
let sleepMinutes = 0;

PhoneTheme.bind(light => {
  if (Native?.setSystemBars) Native.setSystemBars({light}).catch(() => {});
});

// App artwork and the Android launcher share one packaged icon catalogue.
let mobIconSrc = './icon.png';
// Keep signed artwork untouched. Size-only URLs from playlists and old
// discovery snapshots are safe to resize just like unsized album artwork.
function coverVariant(raw, side) {
  const src=String(raw || '').trim().replace(/^\/\//,'https://').replace(/\{size\}/g, String(side));
  if (!/^https?:/i.test(src)) return src;
  try {
    const u=new URL(src);
    if (u.username || u.password) return '';
    if (/^p\d+\.music\.126\.net$/.test(u.hostname) && (!u.search || /^\?param=\d+y\d+$/.test(u.search))) {
      u.protocol='https:';
      u.search='?param='+side+'y'+side;
    } else if (['y.qq.com','y.gtimg.cn'].includes(u.hostname) && !u.search && /^\/music\/photo_new\/T002R\d+x\d+M000\w+\.jpg$/.test(u.pathname)) {
      u.protocol='https:';
      u.hostname='y.gtimg.cn';
      if (side<=200) u.pathname=u.pathname.replace(/T002R\d+x\d+/, 'T002R150x150');
    } else return src.replace(/^http:/i,'https:');
    return u.href;
  } catch { return ''; }
}

function coverMirror(src) {
  try {
    const u=new URL(src);
    if (/^p\d+\.music\.126\.net$/.test(u.hostname) && /^\?param=\d+y\d+$/.test(u.search)) {
      u.hostname=u.hostname==='p2.music.126.net' ? 'p1.music.126.net' : 'p2.music.126.net';
    } else if (u.hostname==='y.gtimg.cn' && !u.search && u.pathname.startsWith('/music/photo_new/')) {
      u.hostname='y.qq.com';
    } else return '';
    return u.href;
  } catch { return ''; }
}

// WebView image requests can fail independently of Capacitor's catalogue
// calls. Keep the bridge as a bounded, image-only fallback for known CDNs.
const nativeCover = (() => {
  const pending=new Map(), cache=new Map(), jobs=[];
  let running=0, bytes=0;
  function run() {
    if (running>=3 || !jobs.length) return;
    running++;
    const job=jobs.shift();
    job().finally(()=>{ running--; run(); });
  }
  async function load(url, http) {
    const u=new URL(url);
    if (u.protocol!=='https:' || u.port || u.username || u.password) return '';
    const referer = /^p\d+\.music\.126\.net$/.test(u.hostname) ? 'https://music.163.com/' :
      /^(y\.gtimg\.cn|y\.qq\.com|[py]\.qpic\.cn|qpic\.y\.qq\.com)$/.test(u.hostname) ? 'https://y.qq.com/' :
      /^img\d*\.kuwo\.cn$/.test(u.hostname) ? 'https://www.kuwo.cn/' :
      /^img(?:\d*|e|essl)\.kugou\.com$/.test(u.hostname) ? 'https://www.kugou.com/' :
      /^is\d+(-ssl)?\.mzstatic\.com$/.test(u.hostname) ? 'https://music.apple.com/' :
      /^(cdn|e-cdn)-images(?:-\d+)?\.dzcdn\.net$/.test(u.hostname) ? 'https://www.deezer.com/' :
      /^(?:cdnmusic|cdnimg|freetyst|d)\.migu\.cn$/.test(u.hostname) ? 'https://music.migu.cn/' : '';
    if (!referer) return '';
    const res=await http.request({url,method:'GET',headers:{Referer:referer,Accept:'image/*'},
      responseType:'arraybuffer',connectTimeout:2200,readTimeout:3000,disableRedirects:true});
    const data=res.data;
    if (res.status!==200 || typeof data!=='string' || data.length>512*1024) return '';
    const mime=data.startsWith('/9j/') ? 'jpeg' : data.startsWith('iVBORw0KGgo') ? 'png' :
      data.startsWith('UklGR') && data.slice(11,16)==='XRUJQ' ? 'webp' : '';
    if (!mime) return '';
    const result='data:image/'+mime+';base64,'+data;
    cache.set(url,result);
    bytes+=result.length;
    while (cache.size>60 || bytes>4*1024*1024) {
      const key=cache.keys().next().value;
      bytes-=cache.get(key).length;
      cache.delete(key);
    }
    return result;
  }
  return url=>{
    const http=window.Capacitor?.Plugins?.CapacitorHttp;
    if (!http?.request || !/^https:\/\//.test(url)) return '';
    if (cache.has(url)) return cache.get(url);
    if (pending.has(url)) return pending.get(url);
    if (pending.size>=24) return '';
    const task=new Promise(resolve=>jobs.push(async ()=>{
      try { resolve(await load(url,http)); } catch { resolve(''); }
      finally { pending.delete(url); }
    }));
    pending.set(url,task);
    run();
    return task;
  };
})();

// A stalled WebView socket may not fire an error for many seconds. Probe
// visible, undecoded thumbnails once per render, leaving lazy rows alone.
let coverCheck;
function checkVisibleArtwork() {
  if (coverCheck || !window.Capacitor?.Plugins?.CapacitorHttp?.request) return;
  coverCheck=setTimeout(()=>{
    coverCheck=null;
    if (document.hidden || navigator.onLine===false) return;
    for (const img of $$('img[data-cover]:not([data-app-icon])')) {
      if (img.complete) continue;
      const box=img.getBoundingClientRect();
      if (!box.width || box.bottom<0 || box.top>innerHeight) continue;
      const src=img.dataset.cover;
      Promise.resolve(nativeCover(src)).then(recovered=>{
        if (recovered && img.isConnected && !img.complete && img.dataset.cover===src) img.src=recovered;
      });
    }
  },1800);
}
async function fallbackToMobIcon(img) {
  const src=img.dataset.cover;
  if (!src || !img.isConnected) return;
  const current=img.getAttribute('src');
  const mirror=coverMirror(src);
  if (current===src && mirror) { img.src=mirror; return; }
  if (!current.startsWith('data:')) {
    const recovered=await nativeCover(src);
    if (!img.isConnected || img.dataset.cover!==src || img.getAttribute('src')!==current) return;
    if (recovered) { img.src=recovered; return; }
  }
  img.onerror=null;
  img.dataset.appIcon='';
  img.src=mobIconSrc;
  if (!img.dataset.retried && navigator.onLine!==false) {
    img.dataset.retried='1';
    setTimeout(()=>{
      if (img.isConnected && img.dataset.cover===src && img.hasAttribute('data-app-icon') &&
          !document.hidden && navigator.onLine!==false) setMobArtwork(img,src);
    },2400);
  }
}
function setMobArtwork(img,url) {
  const src=coverVariant(url,img.loading==='lazy'?180:640);
  if (img.dataset.cover!==src) delete img.dataset.retried;
  img.dataset.cover=src;
  img.referrerPolicy='no-referrer';
  img.onerror=src ? ()=>fallbackToMobIcon(img) : null;
  img.toggleAttribute('data-app-icon',!src);
  img.src=src || mobIconSrc;
  if (src) checkVisibleArtwork();
}
function mobCoverImage(url, lazy = false) {
  const src=coverVariant(url,lazy?180:640);
  if (src) checkVisibleArtwork();
  const fallback=src ? `data-cover="${esc(src)}" onerror="fallbackToMobIcon(this)"` : 'data-app-icon';
  return `<img src="${esc(src || mobIconSrc)}" alt="" referrerpolicy="no-referrer" decoding="async" ${fallback}${lazy?' loading="lazy" fetchpriority="low"':''}>`;
}

// Missing artwork is repaired in coalesced metadata batches. Ignore rows
// removed by a later navigation and never block list painting on the request.
const missingCovers=new Map(), coverTracks=new WeakMap();
let fetchingCovers=false;
// Stable sleeve colors are painted underneath the image, including
// while offline. An artwork miss no longer produces a wall of app icons.
function sleeveStyle(text) {
  let n=0;
  for (const char of String(text || '')) n=(n*31+char.codePointAt(0))>>>0;
  return '--sleeve:'+([170,191,217,245,325,12,34][n%7])+';--tilt:'+(n%160+10)+'deg';
}
const albumArtwork=new Map(), waitingArtwork=new Set(), coverQueries=new Map();
const visibleArt=typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (isIntersecting) waitingArtwork.add(target);
    else waitingArtwork.delete(target);
  }
  scanVisibleArt();
},{rootMargin:'90px'}) : null;
function coverKey(t) {
  if (t?.localUri || t?._syncTitle) return '';
  if (t?.source==='kugou' && t.kugouAlbumId) return 'kg:'+t.kugouAlbumId;
  if (t?.source==='kuwo' && t.rid) return 'kw:'+t.rid;
  return '';
}
function scanVisibleArt() {
  if (navigator.onLine===false || document.hidden) return;
  for (const img of waitingArtwork) {
    if (coverQueries.size>=2) break;
    waitingArtwork.delete(img);
    const track=coverTracks.get(img), id=coverKey(track);
    if (!img.isConnected || !id || track.cover_url) continue;
    visibleArt?.unobserve(img);
    let task=coverQueries.get(id);
    if (!task) {
      if (albumArtwork.has(id)) task=Promise.resolve(albumArtwork.get(id));
      else {
        task=E.catalogueCover(track).then(url=>{
          if (!/^https?:\/\//i.test(url)) return '';
          if (albumArtwork.size>=400) albumArtwork.delete(albumArtwork.keys().next().value);
          albumArtwork.set(id,url);
          return url;
        }).catch(()=>'').finally(()=>{
          coverQueries.delete(id);
          setTimeout(scanVisibleArt,70);
        });
        coverQueries.set(id,task);
      }
    }
    task.then(url=>{
      if (url && img.isConnected && coverTracks.get(img)===track && !img.dataset.cover) {
        track.cover_url=url;
        setMobArtwork(img,url);
        coverTracks.delete(img);
      }
    });
  }
}
function requestMissingCover(img,track) {
  const id=String(track?.neteaseId || '');
  if (!img || track.cover_url || iosLocal(track)) return;
  if (!/^\d{1,15}$/.test(id)) {
    if (visibleArt && coverKey(track)) {
      coverTracks.set(img,track);
      visibleArt.observe(img);
      if (waitingArtwork.has(img)) scanVisibleArt();
    }
    return;
  }
  coverTracks.set(img,track);
  if (!missingCovers.has(id)) missingCovers.set(id,new Set());
  missingCovers.get(id).add(img);
  if (!fetchingCovers) {
    fetchingCovers=true;
    setTimeout(fillMissingCovers,45);
  }
}
async function fillMissingCovers() {
  const ids=[];
  for (const [id,images] of missingCovers) {
    if ([...images].some(img=>img.isConnected)) ids.push(id);
    else missingCovers.delete(id);
    if (ids.length===24) break;
  }
  const found=ids.length && navigator.onLine!==false ? await E.neteaseCoverBatch(ids).catch(()=>null) : null;
  for (const id of ids) {
    const url=found?.get(id);
    for (const img of missingCovers.get(id)) {
      const track=coverTracks.get(img);
      if (img.isConnected && url && String(track?.neteaseId)===id) {
        track.cover_url=url;
        setMobArtwork(img,url);
        coverTracks.delete(img);
      }
    }
    missingCovers.delete(id);
  }
  if (missingCovers.size) setTimeout(fillMissingCovers,100);
  else fetchingCovers=false;
}
function retryMobileCovers() {
  if (document.hidden || navigator.onLine===false) return;
  checkVisibleArtwork();
  for (const img of $$('img[data-app-icon]')) {
    if (img.dataset.cover) setMobArtwork(img,img.dataset.cover);
    else if (coverTracks.has(img)) requestMissingCover(img,coverTracks.get(img));
  }
}
window.addEventListener('online',retryMobileCovers);
document.addEventListener('visibilitychange',retryMobileCovers);

function setupMobIcons() {
  const icons = window.ATTUNE_ICONS;
  if (!icons || !icons.length) return;
  const key = 'attune_mob_app_icon';
  const colors = icons.filter(icon => icon.tier !== 'archive');
  const archive = icons.filter(icon => icon.tier === 'archive');
  const groups = [...new Set(colors.map(icon => icon.group))];
  const option = icon => `
    <label>
      <input type="radio" name="mobIcon" value="${esc(icon.id)}">
      <img src="./icons/${esc(icon.id)}.png" loading="lazy" alt="">
      <span>${esc(icon.name)}</span>
    </label>`;
  $('#mobIconTitle').textContent = `江上明月 · ${colors.length} 款`;
  $('#mobIconColors').innerHTML = groups.map(group => `
    <fieldset>
      <legend>${esc(group)}</legend>
      <div class="mob-icon-row">${colors.filter(icon => icon.group === group).map(option).join('')}</div>
    </fieldset>`).join('');
  $('#mobIconArchive .mob-icon-row').innerHTML = archive.map(option).join('');
  $('#mobIconArchive').hidden = !archive.length;
  for (const panel of [$('#mobIconCard'), $('#mobIconArchive')]) {
    panel.ontoggle = () => {
      if (panel.open) panel.scrollIntoView({ block: 'nearest' });
    };
  }

  const status = $('#mobIconStatus'), retry = $('#mobIconRetry');
  const launcher = window.Capacitor?.getPlatform?.() === 'ios' ? IOS : Native;
  const hasLauncher = typeof launcher?.setLauncherIcon === 'function';
  const launcherLabel = '同步到手机桌面';
  if (hasLauncher) status.textContent = launcherLabel;
  // Coalesce taps while the launcher is processing an update. The last choice must
  // survive a task restart even if a particular launcher refreshes slowly.
  let queuedIcon, syncing = false;
  async function updateLauncher(id, checkOnly = false) {
    if (!hasLauncher) return;
    queuedIcon = checkOnly ? {id, checkOnly} : {id};
    if (syncing) return;
    syncing = true;
    retry.hidden = true;
    status.textContent = '正在同步桌面图标…';
    while (queuedIcon) {
      const next = queuedIcon;
      queuedIcon = null;
      try {
        const result = await launcher.setLauncherIcon(next);
        if (queuedIcon) continue;
        retry.hidden = true;
        if (result?.unavailable) status.textContent = '仅在应用内显示';
        else if (result?.matches === false) {
          status.textContent = '主屏幕图标和应用内不同';
          retry.textContent = '同步到主屏幕';
          retry.hidden = false;
        } else status.textContent = result?.changed ? '桌面图标已切换，可能稍后显示' : launcherLabel;
      } catch {
        if (!queuedIcon) {
          status.textContent = '应用内已更新，桌面同步失败';
          retry.textContent = '重试同步';
          retry.hidden = false;
        }
      }
    }
    syncing = false;
  }
  function applyIcon(id, persist = false) {
    const icon = icons.find(item => item.id === id) || icons[0];
    mobIconSrc = `./icons/${icon.id}.png`;
    $$('img[data-app-icon]').forEach(img => { img.src = mobIconSrc; });
    $('link[rel="icon"]').href = mobIconSrc;
    $('link[rel="apple-touch-icon"]').href = mobIconSrc;
    $('#mobIconDesc').textContent = `${icon.name} · ${icon.desc}`;
    $('#mobIconArchiveStatus').textContent = icon.tier === 'archive' ? `已选 · ${icon.name}` : `${archive.length} 款`;
    $$('#mobIconGrid input').forEach(input => { input.checked = input.value === icon.id; });
    if (persist || (id && id !== icon.id)) localStorage.setItem(key, icon.id);
    // Avoid an unsolicited iOS confirmation on cold launch and upgrades.
    if (id || IOS) updateLauncher(icon.id, !!IOS && !persist);
  }
  retry.onclick = () => updateLauncher($('#mobIconGrid input:checked').value);
  $('#mobIconGrid').onchange = e => applyIcon(e.target.value, true);
  applyIcon(localStorage.getItem(key));
  $('#mobIconCard').hidden = false;
}
setupMobIcons();

// ---------------- Optional Car Driving Cockpit ----------------
let carCockpitOpen = false;
let carDeckTab = 'drive';
let carClockTimer = null;
let carDriveCache = [];

function setCarMode(open) {
  carCockpitOpen = Boolean(open);
  const cockpit = $('#carCockpit');
  if (!cockpit) return;
  cockpit.hidden = !carCockpitOpen;
  cockpit.setAttribute('aria-hidden', carCockpitOpen ? 'false' : 'true');
  if (carCockpitOpen) {
    closeSettingsOverlay();
    const updClock = () => {
      const d = new Date();
      if ($('#carClock')) $('#carClock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };
    updClock();
    if (!carClockTimer) carClockTimer = setInterval(updClock, 15000);
    syncCarDeck(carDeckTab);
    if (curTrack()) syncCarNowPlaying(curTrack());
  } else if (carClockTimer) {
    clearInterval(carClockTimer);
    carClockTimer = null;
  }
}
if ($('#mobCarModeBtn')) $('#mobCarModeBtn').onclick = () => setCarMode(true);
if ($('#carExitBtn')) $('#carExitBtn').onclick = () => setCarMode(false);

// ---------------- Horizontal Mobile Floating Desktop Lyrics ----------------
const overlayRanges = {
  Size:'fontSize', Gap:'lineSpacing', PrevScale:'prevScale', SubScale:'subScale',
  PrevOpacity:'prevOpacity', NextOpacity:'nextOpacity',
};
const savedLrc = loadJSON('attune_mob_desklrc_v1', {}) || {};
const hasNativeLyrics = typeof Native?.setDesktopLyrics === 'function';
const deskLrc = {
  enabled:false, doubleLine:true, locked:false, fontSize:19, lineSpacing:2, color:'#66D9E8',
  prevScale:savedLrc.subScale ?? 75, subScale:82, prevOpacity:72, nextOpacity:88, align:'center',
  ...savedLrc,
};
// The in-app preview uses the same 1.3em line boxes as the WebView fallback.
// Limit negative margins to the leading shared by each pair of lines.
function styleOverlayRows(box, prev, main, next) {
  box.style.textAlign = deskLrc.align;
  main.style.color = deskLrc.color;
  main.style.fontSize = deskLrc.fontSize + 'px';
  for (const row of [prev,next]) {
    const before = row===prev;
    const size = Math.max(10, Math.round(deskLrc.fontSize * (before ? deskLrc.prevScale : deskLrc.subScale) / 100));
    const gap = Math.max(deskLrc.lineSpacing, 1-Math.floor(.15*(size+deskLrc.fontSize)));
    row.style.fontSize = size+'px';
    row.style.opacity = (before ? deskLrc.prevOpacity : deskLrc.nextOpacity) / 100;
    row.style[before ? 'marginBottom' : 'marginTop'] = gap+'px';
  }
}
let deskLine1 = 'Attune · 知音';
let deskLine2 = '';

function saveDeskLrc() { saveJSON('attune_mob_desklrc_v1', deskLrc); }
function renderDeskLrcControls() {
  pushDeskLrcState.lastStyle = JSON.stringify(deskLrc);
  if ($('#mobDeskLrcToggle')) $('#mobDeskLrcToggle').textContent = deskLrc.enabled ? '关闭' : '开启';
  if ($('#mobDeskLrcState')) {
    $('#mobDeskLrcState').textContent = deskLrc.enabled
      ? (hasNativeLyrics ? '切出应用仍可看歌词' : '应用内显示，拖动可调整高度')
      : hasNativeLyrics ? '首次开启需允许悬浮窗权限' : '在应用内显示歌词';
  }
  if ($('#flDeskLrcBtn')) {
    $('#flDeskLrcBtn').classList.toggle('on', deskLrc.enabled);
    $('#flDeskLrcBtn').textContent = deskLrc.enabled ? '桌面歌词 · 开' : '桌面歌词';
  }
  if ($('#pmoreDeskLrcBtn')) $('#pmoreDeskLrcBtn span').textContent = deskLrc.enabled ? '桌面歌词 · 开' : '桌面歌词 · 关';
  if ($('#npDeskLrcLockBtn')) {
    $('#npDeskLrcLockBtn').hidden = !deskLrc.enabled;
    $('#npDeskLrcLockBtn').setAttribute('aria-label', deskLrc.locked ? '解锁桌面歌词' : '锁定桌面歌词');
    $('#npDeskLrcLockBtn').innerHTML = deskLrc.locked ? ICON_LOCK : ICON_UNLOCK;
  }
  const rows = deskLrc.tripleLine ? 'triple' : deskLrc.doubleLine ? 'double' : 'single';
  $$('#mobDeskLrcMode button').forEach(b => {
    b.classList.toggle('active', b.dataset.mlrcMode === rows);
    b.setAttribute('aria-pressed', String(b.dataset.mlrcMode === rows));
  });
  const lock = $('#mobDeskLrcLock');
  if (lock.dataset.locked !== String(deskLrc.locked)) {
    lock.dataset.locked = String(deskLrc.locked);
    lock.setAttribute('aria-pressed',String(deskLrc.locked));
    lock.innerHTML = `${deskLrc.locked ? ICON_LOCK : ICON_UNLOCK}<span id="mobDeskLrcLockLbl">${deskLrc.locked ? '已锁定' : '未锁定'}</span>`;
  }
  $$('#mobDeskAlign button').forEach(b => {
    b.classList.toggle('active',b.dataset.align===deskLrc.align);
    b.setAttribute('aria-pressed',String(b.dataset.align===deskLrc.align));
  });
  for (const [key,prop] of Object.entries(overlayRanges)) {
    const input = $('#mobDeskLrc'+key);
    input.value = deskLrc[prop];
    const label = input.parentElement;
    label.hidden = label.dataset.neighbour==='prev' ? !deskLrc.tripleLine :
      label.dataset.neighbour==='next' && !deskLrc.doubleLine;
    label.querySelector('span').textContent = input.value;
  }
  $('#samplePrev').hidden = !deskLrc.tripleLine;
  $('#sampleNext').hidden = !deskLrc.doubleLine;
  styleOverlayRows($('#mobDeskSample'),$('#samplePrev'),$('#sampleMain'),$('#sampleNext'));
  $$('#mobDeskLrcColors .sw-dot').forEach(d => {
    const active = d.dataset.col === deskLrc.color;
    d.classList.toggle('active', active);
    d.setAttribute('aria-pressed', String(active));
  });
}

async function pushDeskLrcState() {
  const prefs = JSON.stringify(deskLrc);
  if (pushDeskLrcState.lastStyle !== prefs) {
    renderDeskLrcControls();
  }
  const l1 = deskLine1 || (curTrack() ? curTrack().song_name : 'Attune · 知音');
  const previous = lrcActive > 0 ? lrcLines[lrcActive-1]?.text || '' : '';
  const l2 = deskLrc.tripleLine ? lrcLines[lrcActive + 1]?.text || '' : deskLine2 || curTrack()?.singers || '';
  if (hasNativeLyrics) {
    $('#inAppDeskLrc').hidden = true;
    try {
      const res = await Native.setDesktopLyrics({
        visible: deskLrc.enabled, line1: l1, line2: l2, previous, lineIndex:lrcActive,
        doubleLine: deskLrc.doubleLine, tripleLine: !!deskLrc.tripleLine,
        fontSize: deskLrc.fontSize, subScale: deskLrc.subScale / 100, lineSpacing: deskLrc.lineSpacing,
        color: deskLrc.color, locked: deskLrc.locked, align:deskLrc.align,
        prevScale:deskLrc.prevScale / 100, prevOpacity:deskLrc.prevOpacity / 100,
        nextOpacity:deskLrc.nextOpacity / 100,
        offsetSeconds: lrcOffset, recordingKey: lyricRecording, revision: deskLrc.revision || 0,
      });
      if (deskLrc.enabled && res && res.needPermission) {
        deskLrc.enabled = false; saveDeskLrc(); renderDeskLrcControls();
        toast('请在系统设置中允许 Attune「显示在其他应用上层」');
        return false;
      }
      if (res && Number(res.revision) > (deskLrc.revision || 0)) {
        applyFloatingLyricsChange(res);
      } else if (deskLrc.enabled && res?.ok === false && !(res.revision < (deskLrc.revision || 0))) {
        throw new Error('overlay unavailable');
      }
    } catch {
      if (deskLrc.enabled) {
        deskLrc.enabled = false; saveDeskLrc(); renderDeskLrcControls();
        toast('悬浮歌词未打开，请检查系统悬浮窗权限');
      }
      return false;
    }
    return true;
  }
  const box = $('#inAppDeskLrc');
  box.hidden = !deskLrc.enabled;
  box.classList.toggle('locked', deskLrc.locked);
  if (deskLrc.enabled) {
    const transition = deskLrc.tripleLine && previous && $('#idl1').textContent === previous &&
      box.dataset.line === String(lrcActive - 1) && box.dataset.song === lyricRecording;
    box.dataset.line = String(lrcActive);
    box.dataset.song = lyricRecording;
    $('#idl0').hidden = !deskLrc.tripleLine;
    $('#idl0').textContent = previous;
    $('#idl1').textContent = l1;
    $('#idl2').hidden = !deskLrc.tripleLine && (!deskLrc.doubleLine || !l2);
    $('#idl2').textContent = l2;
    styleOverlayRows(box,$('#idl0'),$('#idl1'),$('#idl2'));
    if (transition && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      for (const id of ['#idl0','#idl1','#idl2']) $(id).animate?.(
        [{transform:'translateY(55%)',opacity:.38},{transform:'translateY(0)'}],
        {duration:245,easing:'cubic-bezier(.2,.8,.25,1)'});
    }
  }
}

// The web overlay is confined to this app. Save its position as a fraction
// so that rotating the phone or changing line count keeps it on screen.
if (!hasNativeLyrics) {
  const box = $('#inAppDeskLrc');
  $('#mobDeskLrcLockDesc').textContent = '锁定后可点透歌词';
  const place = fraction => {
    const y = Math.max(0, Math.min(1, fraction))*100;
    box.style.top = y+'%';
    box.style.transform = 'translateY(-'+y+'%)';
  };
  if (Number.isFinite(deskLrc.fraction)) place(deskLrc.fraction);
  let drag;
  box.addEventListener('pointerdown', e => {
    if (deskLrc.locked || !e.isPrimary || e.button !== 0) return;
    const rect = box.getBoundingClientRect();
    drag = {id:e.pointerId, y:e.clientY, top:rect.top, travel:Math.max(1,innerHeight-rect.height)};
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    const dy = e.clientY-drag.y;
    if (!drag.moving && Math.abs(dy)<5) return;
    drag.moving = true;
    deskLrc.fraction = Math.max(0,Math.min(1,(drag.top+dy)/drag.travel));
    place(deskLrc.fraction);
  });
  box.addEventListener('pointerup', e => {
    if (e.pointerId !== drag?.id) return;
    if (drag.moving) saveDeskLrc();
    else {
      openSettingsOverlay('lyrics');
      $('#lyricAppearance').open = true;
      $('#mobDeskLrcCard').scrollIntoView({block:'start'});
    }
    drag = null;
  });
  box.addEventListener('lostpointercapture', () => { drag = null; });
}

async function toggleMobileDeskLrc() {
  if (!deskLrc.enabled && Native && typeof Native.checkOverlayPermission === 'function') {
    try {
      const perm = await Native.checkOverlayPermission();
      if (!perm || !perm.granted) {
        toast('请先在设置中开启「显示在其他应用上层」悬浮窗权限');
        await Native.requestOverlayPermission();
        return;
      }
    } catch {}
  }
  deskLrc.enabled = !deskLrc.enabled; saveDeskLrc();
  if (await pushDeskLrcState() === false) return;
  toast(deskLrc.enabled ? '已开启横排桌面悬浮歌词' : '已关闭桌面歌词');
}
function toggleMobileDeskLrcLock() {
  deskLrc.locked = !deskLrc.locked; saveDeskLrc(); pushDeskLrcState();
  toast(deskLrc.locked ? (hasNativeLyrics ? '已锁定，轻点歌词右侧屏幕边缘显示小锁' : '已锁定，在桌面歌词设置中解锁') : '轻点歌词调样式，拖动可移动');
}
if ($('#mobDeskLrcToggle')) $('#mobDeskLrcToggle').onclick = toggleMobileDeskLrc;
if ($('#flDeskLrcBtn')) $('#flDeskLrcBtn').onclick = toggleMobileDeskLrc;
if ($('#pmoreDeskLrcBtn')) $('#pmoreDeskLrcBtn').onclick = () => {
  $('#playerMoreModal').hidden = true;
  toggleMobileDeskLrc();
};
if ($('#mobDeskLrcLock')) $('#mobDeskLrcLock').onclick = toggleMobileDeskLrcLock;
if ($('#npDeskLrcLockBtn')) $('#npDeskLrcLockBtn').onclick = toggleMobileDeskLrcLock;
$$('#mobDeskLrcMode button').forEach(b => { b.onclick = () => {
  deskLrc.doubleLine = b.dataset.mlrcMode !== 'single';
  deskLrc.tripleLine = b.dataset.mlrcMode === 'triple';
  saveDeskLrc();
  pushDeskLrcState();
}; });
$$('#mobDeskAlign button').forEach(b => { b.onclick = () => {
  deskLrc.align = b.dataset.align;
  saveDeskLrc(); pushDeskLrcState();
}; });
let overlayFrame = 0;
for (const [key, prop] of Object.entries(overlayRanges)) {
  const input = $('#mobDeskLrc'+key);
  input.oninput = () => {
    deskLrc[prop] = Number(input.value);
    if (overlayFrame) return;
    overlayFrame = requestAnimationFrame(()=>{
      overlayFrame = 0;
      saveDeskLrc(); pushDeskLrcState();
    });
  };
}
$$('#mobDeskLrcColors .sw-dot').forEach(d => { d.onclick = () => { deskLrc.color = d.dataset.col; saveDeskLrc(); pushDeskLrcState(); }; });
renderDeskLrcControls();

// ---------------- Navigation & Android back ----------------
// Keep motion interruptible. The new page takes input immediately, even
// when the previous animation has not finished yet.
const transitions = new WeakMap();
const tabOrder = ['discover','player','library'];
const discoverOrder = ['rec','songs','plaza'];
function cancelEntrance(node) {
  transitions.get(node)?.cancel();
  transitions.delete(node);
}
function enterPage(node, direction, start, duration=230) {
  cancelEntrance(node);
  if (quietMotion.matches || !node.animate || (!direction && !start)) return;
  const distance = node.id==='discoverHomeArea' ? 12 : 34;
  const motion = node.animate([
    {transform:start || 'translate3d('+(direction*distance)+'px,0,0) scale(.986)',opacity:start ? 1 : .78},
    {transform:'translate3d(0,0,0) scale(1)',opacity:1}
  ],{duration,easing:'cubic-bezier(.2,.78,.2,1)'});
  transitions.set(node,motion);
  motion.onfinish=()=>{ if (transitions.get(node)===motion) transitions.delete(node); };
}
let playerOrigin='discover';
$('#playerCollapseBtn').onclick=()=>switchTab(playerOrigin);
function switchTab(tab) {
  if (tab!==activeTab) {
    closePlaylistSwipe();
    songSelection.cancel();
    if (activeTab==='discover' && phoneChecks.active) {phoneChecks.reset();renderSearchList();}
  }
  if (!tabOrder.includes(tab)) tab = 'player';
  const previous = activeTab;
  if (tab==='player' && previous!=='player' && searchOrigin!=='player') playerOrigin=previous;
  if (tab!=='discover') {
    searchOrigin='';
    $('#searchInput').blur();
  }
  if (tab!=='player') {
    clearSlide();
    if (listenPage) showListenPage(0);
    pageMotion?.cancel();
  }
  activeTab = tab;
  if (tab==='player' && !activeAudio.paused) startMobKaraokeLoop();
  document.body.setAttribute('data-active-tab', tab);
  const map = { discover: '#viewDiscover', player: '#viewPlayer', library: '#viewLibrary' };
  if (previous!==tab) {
    cancelEntrance($(map[previous]));
    $(map[previous]).classList.remove('active');
    enterPage($(map[tab]),Math.sign(tabOrder.indexOf(tab)-tabOrder.indexOf(previous)));
  }
  $(map[tab]).classList.add('active');
  $('#stbDiscover').classList.toggle('active', tab === 'discover');
  $('#stbMine').classList.toggle('active', tab === 'library');
  syncMobilePlayLabel();
  for (const id of ['stbDiscover', 'stbCenterBtn', 'stbMine']) {
    const btn = $('#' + id);
    if ((btn.dataset.tab || 'player') === tab) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
  if (tab === 'library') {
    updateMineHeroStats();
    renderLibrary();
  }
  if (tab === 'discover') {
    if (!$('#dsecRec').hidden && !$('#discoverHomeArea').hidden) showChart();
    renderSearchHistory();
  }
  if (tab === 'player' && startupMissing) scheduleCatalogueRecovery();
}

$('#stbPrev').onclick = () => animateSwipeTransition('prev', () => playPrev(true));
$('#stbNext').onclick = () => animateSwipeTransition('next', () => playNext(false));
$('#stbDiscover').onclick = () => {
  searchOrigin = '';
  if (activeTab === 'discover') {
    $('#searchInput').blur();
    clearSearch(false);
    selectDiscoverSection('rec');
  } else switchTab('discover');
};
$('#stbMine').onclick = () => { searchOrigin = ''; switchTab('library'); };
$('#stbCenterBtn').onclick = () => {
  if (activeTab === 'player') togglePlayPause();
  else switchTab('player');
};

function jumpToQuickSearch(fromPlayer = false) {
  searchOrigin = fromPlayer ? 'player' : 'library';
  if (discoverSection !== 'rec' && discoverSection !== 'songs') {
    clearSearch(false);
    selectDiscoverSection('rec');
  }
  switchTab('discover');
  $('#viewDiscover').scrollTop = 0;
  // Keep focus in the original tap so WebView opens its keyboard reliably.
  $('#searchInput').focus({preventScroll:true});
  $('#searchInput').select();
}
$('#playerSearchBtn').onclick = () => jumpToQuickSearch(true);
$('#mineSearchBtn').onclick = () => jumpToQuickSearch(false);

// The index and each of its detail pages share one toolbar. Native Back and
// the header button always unwind the same level, including in the sync flow.
const settings = $('#settingsOverlay');
const settingsIndex = $('#settingsIndex');
const settingsBody = settings.querySelector('.spg-body');
const settingsBack = $('#settingsBackBtn');
let settingsPage = '', settingsScroll = 0, settingsFocus;

function showSettingsPage(page = '') {
  const previous = settingsPage;
  const current = settingsIndex.querySelector('[data-pref="' + page + '"]');
  const heading = $('#settingsTitle');
  if (page && !current) return;
  if (!previous && page) settingsScroll = settingsBody.scrollTop;
  settingsPage = page;
  settingsIndex.hidden = !!page;
  for (const section of settings.querySelectorAll('[data-settings-page]')) {
    section.hidden = section.dataset.settingsPage !== page;
  }
  settingsBack.setAttribute('aria-label', page ? '返回设置' : '返回');
  heading.textContent = current?.getAttribute('aria-label') || '设置';
  if (page === 'network' || previous === 'network') $('.net-test').open = page === 'network';
  if (!page) {
    $('#prefQuality').textContent = MOB_PQ_LABELS[mobPlayQual] + ' · ' + playSpeed + '×';
    $('#prefTheme').textContent = $('.phone-swatches [aria-pressed=true]')?.textContent || '';
    $('#prefLyricsState').textContent = deskLrc.enabled ? (deskLrc.locked ? '已锁定' : '已开启') : '已关闭';
    $('#prefNetworkHint').textContent = AudioCache?.audioPrefixStatus ? '待播预读' : '连接检测';
  }
  settingsBody.scrollTop = page ? 0 : settingsScroll;
  const returnTo = !page && previous && settingsIndex.querySelector('[data-pref="' + previous + '"]');
  (returnTo || heading).focus({preventScroll:true});
  if (page !== previous) enterPage(settingsBody,page ? 1 : -1);
}
function openSettingsOverlay(page = '') {
  if (settings.hidden) {
    settingsFocus = document.activeElement;
    settingsScroll = 0;
    settingsBody.scrollTop = 0;
    settings.hidden = false;
    if (!page) enterPage(settingsBody,1);
  }
  showSettingsPage(page);
  syncVersionBadges();
}
function closeSettingsOverlay() {
  cancelEntrance(settingsBody);
  settings.hidden = true;
  $('.net-test').open = false;
  settingsPage = '';
  settingsFocus?.focus({preventScroll:true});
  settingsFocus = null;
}
function backFromSettings() {
  if (settingsPage) showSettingsPage();
  else closeSettingsOverlay();
}
function openSyncSubPage() {
  refreshSourcePairing();
  settings.inert = true;
  $('#syncSubOverlay').hidden = false;
  $('#syncSubOverlay .spg-body').scrollTop = 0;
  enterPage($('#syncSubOverlay .spg-body'),1);
  $('#syncSubOverlay h2').focus({preventScroll:true});
  syncVersionBadges();
}
function closeSyncSubPage() {
  // A pending desktop response must not replace playback after leaving.
  handoffRevision++;
  cancelEntrance($('#syncSubOverlay .spg-body'));
  if (!settings.hidden) enterPage(settingsBody,-1);
  $('#syncSubOverlay').hidden = true;
  settings.inert = false;
  $(settings.hidden ? '#playerDesktopBtn' : '#openSyncSubPageBtn').focus({preventScroll:true});
}

$('#mineSettingsBtn').onclick = () => openSettingsOverlay();
for (const button of settingsIndex.querySelectorAll('[data-pref]')) {
  button.onclick = () => showSettingsPage(button.dataset.pref);
}
settingsBack.onclick = backFromSettings;
$('#openSyncSubPageBtn').onclick = openSyncSubPage;
$('#syncSubBackBtn').onclick = closeSyncSubPage;

// A single page index keeps swipes, keyboard, tabs and Android back in sync.
const listenViews = [$('#playerSwipeStage'), $('#fullLyricsOverlay'), $('#fullCommentsOverlay')];
const listenPanes = [$('#spStageCard'), $('#npLrcScroll'), $('#npCmtList')];
const quietMotion = matchMedia('(prefers-reduced-motion: reduce)');
// Keep the player's stable page id (0) independent of its visual position.
const listenOrder = [2, 0, 1];
const listenNeighbor = (index,dx) => listenOrder[listenOrder.indexOf(index) + (dx<0 ? 1 : -1)];
let listenPage = 0;
let pageMotion, slide;

// Slide only the reading layer. A small counter-motion of the artwork
// conveys depth without rebuilding either scroll container or the player.
function clearSlide() {
  if (!slide) return;
  const {layer,motion,under,depth}=slide;
  slide=null;
  motion?.cancel();
  depth?.cancel();
  under.style.removeProperty('transform');
  layer.style.removeProperty('transform');
  for (const view of listenViews.slice(1)) {
    view.classList.remove('paging');
    view.inert=false;
  }
}
function underTransform(side,portion) {
  return 'translate3d('+(-side*14*portion)+'px,0,0) scale('+(1-.023*portion)+')';
}
function previewSlide(from,to,dx) {
  if (slide?.to!==to) {
    clearSlide();
    const layer=listenViews[Math.max(from,to)];
    slide={from,to,layer,under:$('#spStageCard .sp-cover-wrap'),side:layer===listenViews[listenOrder[0]] ? -1 : 1,track:curTrack()};
    for (const i of [from,to]) {
      if (!i) continue;
      listenViews[i].classList.add('paging');
      listenViews[i].inert=i!==from;
    }
    if (to===1) scrollActiveLyric(true);
    if (to===2) refreshCommentPage();
  }
  const distance=Math.min(innerWidth,Math.abs(dx));
  slide.x=slide.side*(from===0 ? innerWidth-distance : distance);
  slide.layer.style.transform='translate3d('+slide.x+'px,0,0)';
  slide.under.style.transform=underTransform(slide.side,1-Math.abs(slide.x)/innerWidth);
}
function settleSlide(commit) {
  const {layer,x,from,to}=slide;
  if (commit) showListenPage(to,true);
  const end=(commit ? to : from)===0 ? slide.side*innerWidth : 0;
  if (!layer.animate || quietMotion.matches || Math.abs(end-x)<1) return clearSlide();
  for (const view of listenViews.slice(1)) view.inert=view.hidden;
  const timing={duration:105+Math.abs(end-x)/innerWidth*145,easing:'cubic-bezier(.2,.78,.2,1)',fill:'both'};
  slide.depth=slide.under.animate([{transform:slide.under.style.transform},
    {transform:underTransform(slide.side,end===0 ? 1 : 0)}],timing);
  const animation=slide.motion=layer.animate(
    [{transform:'translate3d('+x+'px,0,0)'},{transform:'translate3d('+end+'px,0,0)'}],timing);
  animation.onfinish=()=>{ if (slide?.motion===animation) clearSlide(); };
}
// Keep the screen on while reading lyrics, even during a pause. Serialize
// requests so a late permission response cannot re-lock a page we just left.
let lyricScreen=null, lyricScreenPending=false, nativeScreenState=null;
let lyricPageHidden=false;
async function syncLyricScreen() {
  const visible=()=>listenPage===1 && activeTab==='player' && !document.hidden && !lyricPageHidden;
  const enabled=visible();
  const plugin=Native?.setLyricsAwake ? Native : window.Capacitor?.Plugins?.AttuneLyrics;
  if (plugin?.setLyricsAwake && nativeScreenState!==enabled) {
    nativeScreenState=enabled;
    try { await plugin.setLyricsAwake({enabled}); return; }
    catch { nativeScreenState=null; }
  } else if (plugin?.setLyricsAwake) return;
  if (!visible()) {
    const lock=lyricScreen;
    lyricScreen=null;
    if (lock) await lock.release().catch(()=>{});
    return;
  }
  if (lyricScreenPending || lyricScreen || !navigator.wakeLock?.request) return;
  lyricScreenPending=true;
  try {
    const lock=await navigator.wakeLock.request('screen');
    if (!visible()) await lock.release();
    else {
      lyricScreen=lock;
      lock.addEventListener('release',()=>{ if (lyricScreen===lock) lyricScreen=null; },{once:true});
    }
  } catch { /* Browser, battery, or permissions can disallow a screen lock. */ }
  finally { lyricScreenPending=false; }
}
document.addEventListener('visibilitychange',syncLyricScreen);
window.addEventListener('pagehide',()=>{ lyricPageHidden=true; syncLyricScreen(); });
window.addEventListener('pageshow',()=>{ lyricPageHidden=false; syncLyricScreen(); });
window.addEventListener('focus',syncLyricScreen);

function showListenPage(index,sliding=false) {
  if (index === listenPage || !listenViews[index]) return;
  if (!sliding) clearSlide();
  const direction = Math.sign(listenOrder.indexOf(index)-listenOrder.indexOf(listenPage));
  const previous = listenViews[listenPage];
  const returnFocus = previous.contains(document.activeElement);
  listenPage = index;
  syncLyricScreen();
  const [stage, lyrics, comments] = listenViews;
  lyrics.hidden = index !== 1;
  comments.hidden = index !== 2;
  stage.inert = $('#tabbar').inert = index !== 0;
  setLyricTools(false);
  // Reuse the decoded image in the same place on both pages. No second
  // artwork request when opening comments over a slow connection.
  if (index) $(index===1 ? '.fl-song-chip' : '.fc-top').prepend($('#flCoverImg'));
  if (index === 1) {
    lyricScrollPausedUntil = 0;
    if (lrcActive < 0) $('#npLrcScroll').scrollTop = 0;
    scrollActiveLyric(true);
  }
  if (index === 2 && (!sliding || slide.track!==curTrack())) refreshCommentPage();
  if (index !== 2 && !activeAudio.paused) startMobKaraokeLoop();
  const next = listenViews[index];
  next.inert=false;
  if (returnFocus) next.querySelector('[aria-current=page]').focus({preventScroll:true});
  pageMotion?.cancel();
  if (!sliding && !quietMotion.matches && next.animate) {
    const pane = listenPanes[index];
    pageMotion = pane.animate([
      {transform:`translate3d(${direction*30}px,0,0)`,opacity:.68},
      {transform:'translate3d(0,0,0)',opacity:1}
    ], {duration:220,easing:'cubic-bezier(.22,.76,.18,1)'});
  }
}
for (const [idx, view] of listenViews.entries()) {
  const nav = view.querySelector('.listen-pages');
  listenOrder.forEach(i=>{
    const label=['播放','歌词','评论'][i];
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.dataset.listen=String(i);
    button.setAttribute('aria-controls',listenViews[i].id);
    if (i===idx) button.setAttribute('aria-current','page');
    button.onclick=()=>showListenPage(i);
    nav.append(button);
  });
}
function openFullLyrics() { showListenPage(1); }
function closeFullLyrics() { showListenPage(0); }
function openFullComments() { showListenPage(2); }
function closeFullComments() { showListenPage(0); }
function refreshCommentPage() {
  const cur = curTrack();
  $('#fcSongTitle').textContent = cur ? cur.song_name : '歌曲评论';
  if (cur) loadComments(cur, false);
  else renderMobComments(null);
}

$('#npLiveLrc').onclick = openFullLyrics;
$('#npArtBox').onclick = openFullLyrics;
for (const el of [$('#npArtBox'), $('#npLiveLrc'), $('#openAnalyticsCard')]) {
  el.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      el.click();
    }
  });
}
$('#flCloseBtn').onclick = closeFullLyrics;
function setLyricTools(open) {
  $('#flToolsStrip').hidden = !open;
  $('#flToolsBtn').setAttribute('aria-expanded',String(open));
}
$('#flToolsBtn').onclick = () => setLyricTools($('#flToolsStrip').hidden);
setLyricTools(false);
$('#flPlayBtn').onclick = togglePlayPause;
$('#flSwitchSrcBtn').onclick = () => openMobSwitchSourceModal();
$('#flOpenCmtBtn').onclick = openFullComments;
$('#flFavBtn').onclick = () => toggleFavorite(curTrack());
$('#flDlBtn').onclick = () => downloadMobileTrack(curTrack(), $('#flDlBtn'));

$('#fcCloseBtn').onclick = closeFullComments;

let lastBackPressAt = 0;
function unwindPage() {
  if (closePlaylistSwipe()) return true;
  if ($('#hubSheet').open) { $('#hubSheet').close(); return true; }
  if ($('#releasePrompt')?.hasAttribute('open')) { mobileUpdates.close(); return true; }
  if (!$('#qrScanOverlay').hidden) { closeQrScanner(); return true; }
  if (!$('#importPlModal').hidden) { closeLinkImport(); return true; }
  const modals = ['#analyticsModal', '#playerMoreModal', '#mobAltSrcModal', '#mobPlayQualModal', '#mobDlQualModal', '#mobCoffeeModal', '#newPlModal', '#addToPlModal'];
  for (const m of modals) {
    if ($(m) && !$(m).hidden) { $(m).hidden = true; return true; }
  }
  if (carCockpitOpen) { setCarMode(false); return true; }
  if ($('#plDetailSheet').classList.contains('open')) { closePlDetailSheet(); return true; }
  if ($('#queueSheet').classList.contains('open')) { closeQueueSheet(); return true; }
  if (!$('#syncSubOverlay').hidden) { closeSyncSubPage(); return true; }
  if (!settings.hidden) { backFromSettings(); return true; }
  if (!$('#fullCommentsOverlay').hidden) { closeFullComments(); return true; }
  if (!$('#flToolsStrip').hidden) { setLyricTools(false); $('#flToolsBtn').focus({preventScroll:true}); return true; }
  if (!$('#fullLyricsOverlay').hidden) { closeFullLyrics(); return true; }
  if (activeTab === 'discover') {
    if (playlistQuery || !$('#searchResultsArea').hidden || searchOrigin) {
      leaveSearch(); return true;
    }
    if ($('#searchInput').value || document.activeElement === $('#searchInput')) {
      $('#searchInput').value = '';
      $('#searchClearBtn').hidden = true;
      $('#searchInput').blur();
      renderSearchHistory();
      return true;
    }
    if (discoverSection !== 'rec') { selectDiscoverSection('rec'); return true; }
  }
  if (activeTab === 'library' && openedCustomPlId) {
    returnToPlaylists(); return true;
  }
  if (activeTab === 'library' && activeLibTab !== 'playlists') {
    switchLibTab('playlists'); return true;
  }
  if (activeTab !== 'player') {
    switchTab('player'); return true;
  }
  return false;
}
document.addEventListener('pointerdown',()=>{ lastBackPressAt=0; },{capture:true,passive:true});
window.__attuneHandleBack = window.__lyraHandleBack = function () {
  if (unwindPage()) { lastBackPressAt=0; return true; }
  const now = Date.now();
  if (now - lastBackPressAt < 2200) {
    lastBackPressAt = 0;
    if (Native && typeof Native.moveToBackground === 'function') {
      Native.moveToBackground().catch(() => {});
      return true;
    }
    return false;
  }
  lastBackPressAt = now;
  toast('再按一次退至后台继续播放');
  return true;
};

// ---------------- High-Speed Direct Native Download & Visual Progress ----------------
let mobDlQuality = localStorage.getItem('attune_mob_dl_qual') || 'high';
let mobDlAskQuality = localStorage.getItem('attune_mob_dl_ask') !== 'false';
let pendingMobDl = null;
const MOB_QUAL_LBL = { standard: '标准', high: '极高', lossless: '无损', hires: 'Hi-Res' };

function syncMobDlQualUI() {
  $$('#mobDlQualSeg [data-mdlq]').forEach(b => {
    const active = b.dataset.mdlq === mobDlQuality;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}
syncMobDlQualUI();
$$('#mobDlQualSeg [data-mdlq]').forEach(b => {
  b.onclick = () => {
    mobDlQuality = b.dataset.mdlq || 'high';
    localStorage.setItem('attune_mob_dl_qual', mobDlQuality);
    syncMobDlQualUI();
    toast(`默认下载音质：${MOB_QUAL_LBL[mobDlQuality]}`);
  };
});

if (Native && typeof Native.addListener === 'function') {
  Native.addListener('trackDownloadProgress', (ev) => {
    if (!ev) return;
    const pct = Number(ev.percent) || 0;
    const spd = Number(ev.speedKbps) || 0;
    const pill = $('#mobLiveDlPill');
    const txt = $('#mobLiveDlTxt');
    if (pill && txt) {
      if (pct > 0 && pct < 100) {
        pill.hidden = false;
        const spdStr = spd >= 1024 ? `${(spd / 1024).toFixed(1)} MB/s` : (spd > 0 ? `${spd} KB/s` : '');
        txt.textContent = `下载中 ${pct}%${spdStr ? ' · ' + spdStr : ''}`;
      } else if (pct >= 100) {
        pill.hidden = true;
      }
    }
  });
}

function cleanMobSourceBadge(t) {
  if (!t) return '';
  if (t._resolvedSource) return t._resolvedSource;
  const raw = String(t.sourceLabel || t.source || '').trim();
  if (/qq/i.test(raw)) return 'QQ音乐';
  if (/网易|netease/i.test(raw)) return '网易云';
  if (/酷狗|kugou/i.test(raw)) return '酷狗';
  if (/酷我|kuwo/i.test(raw)) return '酷我';
  if (/汽水|soda|douyin/i.test(raw)) return '汽水';
  if (/咪咕|migu/i.test(raw)) return '咪咕';
  if (/apple/i.test(raw)) return 'Apple Music · 目录';
  if (/deezer/i.test(raw)) return 'Deezer · 目录';
  if (window.AttuneHub?.byKey.has(t.source)) return window.AttuneHub.byKey.get(t.source).label;
  return '';
}

let mobDlPickSeq = 0;
let mobSelectedDlQual = mobDlQuality;
let mobSelectedDlIdx = -1;
let mobLoadedDlAlts = [];

function renderMobDlSelectionUI() {
  $$('[data-pick-dlq]').forEach(b => {
    const q = b.dataset.pickDlq;
    b.classList.toggle('active', q === mobSelectedDlQual);
    b.setAttribute('aria-pressed', String(q === mobSelectedDlQual));
  });
  $$('#mobDlSourcesList .mob-dl-src-item').forEach((el, i) => {
    el.classList.toggle('selected', i === mobSelectedDlIdx);
    el.setAttribute('aria-pressed', String(i === mobSelectedDlIdx));
  });
  const sumEl = $('#mobDlSelSummary');
  if (sumEl) {
    const qTxt = MOB_QUAL_LBL[mobSelectedDlQual] || '极高';
    const picked = (mobSelectedDlIdx >= 0 && mobLoadedDlAlts[mobSelectedDlIdx]) ? mobLoadedDlAlts[mobSelectedDlIdx] : null;
    if (picked) {
      const plat = cleanMobSourceBadge(picked) || picked.sourceLabel || '优选源';
      sumEl.textContent = `已选：${plat} · ${qTxt}（${picked.versionTag || '正式原版'}）`;
    } else {
      sumEl.textContent = `已选：${qTxt} · 自动优选正式原版`;
    }
  }
}

async function loadMobDlSources(t, seq) {
  const listEl = $('#mobDlSourcesList');
  const cntEl = $('#mobDlSrcCnt');
  if (!listEl || typeof E.findTrackAlternatives !== 'function') return;
  mobLoadedDlAlts = [];
  mobSelectedDlIdx = -1;
  if (cntEl) cntEl.textContent = '检索中…';
  listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:12px"><span class="spin"></span>正在匹配可选版本…</div>`;
  renderMobDlSelectionUI();
  const seen=new Set();
  function append(alts) {
    if (seq!==mobDlPickSeq || !alts?.length) return;
    if (!mobLoadedDlAlts.length) listEl.replaceChildren();
    for (const alt of alts) {
      const key=alt.source+':'+(alt.id || alt.track_id);
      if (seen.has(key)) continue;
      seen.add(key);
      const idx=mobLoadedDlAlts.push(alt)-1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mob-dl-src-item' + (idx === mobSelectedDlIdx ? ' selected' : '');
      const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || alt.source;
      const subParts = [alt._desktopChoice ? '电脑' : '',alt.album && alt.album !== '单曲' ? alt.album : '', alt.duration && alt.duration !== '—' ? alt.duration : '', alt.versionTag || '正式原版'].filter(Boolean);
      btn.innerHTML = `
        <span class="mob-src-radio"></span>
        <div class="mob-src-main">
          <div class="mob-src-title">${esc(alt.song_name)} — ${esc(alt.singers)}</div>
          <div class="mob-src-sub">${esc(subParts.join(' · '))}</div>
        </div>
        <div class="mob-src-tags">
          <span class="mob-src-pill plat">${sourceEmblem(plat, false)}${esc(plat)}</span>
        </div>`;
      btn.onclick = () => {
        mobSelectedDlIdx = idx === mobSelectedDlIdx ? -1 : idx;
        renderMobDlSelectionUI();
      };
      listEl.appendChild(btn);
    }
    if (cntEl) cntEl.textContent = `${mobLoadedDlAlts.length} 个候选版本`;
    renderMobDlSelectionUI();
  }
  try {
    append(await E.findTrackAlternatives(t,undefined,append));
  } catch {}
  if (seq===mobDlPickSeq && !mobLoadedDlAlts.length) {
    if (cntEl) cntEl.textContent='自动优选';
    listEl.innerHTML='<div class="muted-sm" style="text-align:center;padding:10px">下载时按所选音质匹配版本</div>';
    renderMobDlSelectionUI();
  }
}

function downloadMobileTrack(t, btnEl = null) {
  if (!t) { toast('请先选择一首歌曲'); return; }
  if (iosLocal(t)) { toast('已保存在本机的「知音 → Music」'); return; }
  const already = isDownloaded(t);
  if (!mobDlAskQuality && !already) {
    executeMobileDownload(t, btnEl, mobDlQuality, false);
    return;
  }
  pendingMobDl = { track: t, btnEl };
  mobSelectedDlQual = mobDlQuality;
  $('#mobDlQualTitle').textContent = already ? `替换版本 ·《${t.song_name}》` : `下载《${t.song_name}》`;
  if ($('#mobDlConfirmBtn')) $('#mobDlConfirmBtn').textContent = already ? '确认替换' : '立即下载';
  if ($('#mobDlRememberChk')) $('#mobDlRememberChk').checked = false;
  $('#mobDlQualModal').hidden = false;
  renderMobDlSelectionUI();
  loadMobDlSources(t, ++mobDlPickSeq);
}

const closeMobDlModal = () => { ++mobDlPickSeq; $('#mobDlQualModal').hidden = true; pendingMobDl = null; };
if ($('#mobDlQualCancelBtn')) $('#mobDlQualCancelBtn').onclick = closeMobDlModal;
if ($('#mobDlCancelBtn2')) $('#mobDlCancelBtn2').onclick = closeMobDlModal;
$$('[data-pick-dlq]').forEach(btn => {
  btn.onclick = () => {
    mobSelectedDlQual = btn.dataset.pickDlq || 'high';
    renderMobDlSelectionUI();
  };
});
if ($('#mobDlConfirmBtn')) {
  $('#mobDlConfirmBtn').onclick = () => {
    const q = mobSelectedDlQual || mobDlQuality;
    if ($('#mobDlRememberChk') && $('#mobDlRememberChk').checked) {
      mobDlQuality = q; mobDlAskQuality = false;
      localStorage.setItem('attune_mob_dl_qual', mobDlQuality);
      localStorage.setItem('attune_mob_dl_ask', 'false');
      syncMobDlQualUI();
    }
    const target = pendingMobDl;
    const pickedAlt = (mobSelectedDlIdx >= 0 && mobLoadedDlAlts[mobSelectedDlIdx]) ? mobLoadedDlAlts[mobSelectedDlIdx] : null;
    closeMobDlModal();
    if (pickedAlt) executeMobileDownload(pickedAlt, target ? target.btnEl : null, q, true);
    else if (target && target.track) executeMobileDownload(target.track, target.btnEl, q, false);
  };
}

async function executeMobileDownload(t, btnEl = null, quality = mobDlQuality, exactSource = false) {
  if (!t) return;
  const pill = $('#mobLiveDlPill');
  const txt = $('#mobLiveDlTxt');
  if (pill && txt) { pill.hidden = false; txt.textContent = `正在下载《${t.song_name}》…`; }
  try {
    const stream = await E.resolvePlayable(t, { preferMp3: quality !== 'lossless' && quality !== 'hires', quality, exactSource, download: true });
    if (!matchesQuality(stream, quality)) {
      if (!confirm('未确认达到' + MOB_QUAL_LBL[quality] + '。当前音源为' + qualityDescription(stream) + '，仍然下载吗？')) return;
    }
    let localUri = '', measured = stream;
    const ext = stream.ext || 'mp3';
    const safeTitle = `${t.song_name} - ${String(t.singers || '').replace(/\s*\/\s*/g, '、')}`.replace(/[\\/:*?"<>|]/g, ' ').trim();
    const filename = `${safeTitle}.${ext}`;
    let savedPath = `Downloads/Attune/${filename}`;
    if (IOS?.saveAudio) {
      const result=await IOS.saveAudio({url:stream.url,name:safeTitle,seconds:E.trackSeconds(stream.recording)||E.trackSeconds(t)||0});
      // A scan that began before this download may not contain the new file.
      if (iosScan) await iosScan.catch(()=>{});
      await refreshIOSMusic();
      toast(result.added ? '已保存到「我的 → 本地」' : '本地音乐里已有这首歌');
      return;
    }
    if (Native && typeof Native.downloadTrack === 'function') {
      const res = await Native.downloadTrack({ url: stream.url, filename, title: t.song_name });
      if (!res || !res.ok) throw new Error((res && res.error) || '直连下载失败');
      if (res.path) savedPath = res.path;
      localUri = res.localUri || '';
      // Classify the bytes actually saved. A link can return a different
      // response to the download request than to the earlier range probe.
      measured = E.describeStream({ext, probe:res.probe || {}}, t.duration_sec);
      toast(`已下载《${t.song_name}》${res.sizeMb ? ` (${res.sizeMb} MB)` : ''}`);
    } else {
      const a = document.createElement('a');
      a.href = stream.url; a.download = filename; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      toast(IOS ? '如已保存，请到「我的 → 本地」导入文件' : `已调起下载《${t.song_name}》`);
      return; // A browser handoff doesn't mean a playable file was saved.
    }
    const {codec, quality: actual, bitDepth, sampleRate, channels, bitrate, estimated, verifiedLossless} = measured;
    const downloadSpec = {codec, quality:actual, bitDepth, sampleRate, channels, bitrate, estimated, verifiedLossless};
    store.downloads = [
      { ...t, _resolvedSource: stream.sourceLabel || cleanMobSourceBadge(t), _alts: undefined, savedPath, localUri, downloadSpec, savedAt: Date.now() },
      ...store.downloads.filter(x => trackKey(x) !== trackKey(t)),
    ].slice(0, 300);
    saveStore(); syncDlUI(); updateMineHeroStats();
    if (activeTab === 'library' && activeLibTab === 'downloads') renderLibrary();
  } catch (err) {
    toast(`下载失败：${err.message || '请稍后重试'}`);
  } finally {
    if (pill) pill.hidden = true;
  }
}

function syncDlUI() {
  const cur = curTrack();
  const curDone = isDownloaded(cur);
  if ($('#npDlBtn')) {
    $('#npDlBtn').classList.toggle('done', curDone);
    $('#npDlIcon').innerHTML = curDone ? ICON_DL_DONE : ICON_DL;
    $('#npDlLabel').textContent = curDone ? '替换下载版本' : '下载歌曲';
  }
  if ($('#flDlBtn')) {
    $('#flDlBtn').classList.toggle('done', curDone);
    $('#flDlBtn').innerHTML = curDone ? ICON_DL_DONE : ICON_DL;
  }
  const downloaded=new Set(store.downloads.map(trackKey));
  $$('.t-row').forEach(row => {
    const done = downloaded.has(row.dataset.tk);
    if (done && !row.querySelector('.t-tag.ll')) {
      const label=document.createElement('span');
      label.className='t-tag ll';
      label.textContent='本地';
      row.querySelector('.t-sub')?.prepend(label);
    }
  });
}

// ---------------- Clean Track Row Renderer ----------------
// A skeleton reserves the same space as the first few rows. Keep the
// last good content instead whenever we are updating a cached result.
function loadingRows(ul, label) {
  stopTrackList(ul);
  const status = document.createElement('li');
  status.className = 'loading-rows';
  status.setAttribute('role','status');
  status.setAttribute('aria-label',label);
  for (let i=0;i<5;i++) status.append(document.createElement('i'));
  ul.replaceChildren(status);
}

function retryRows(ul, message, retry) {
  const note = document.createElement('li');
  note.className = 'empty-box list-error';
  note.textContent = navigator.onLine===false ? '网络已断开，联网后可重新加载' : message;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '重新加载';
  button.onclick = retry;
  note.append(button);
  ul.replaceChildren(note);
}

// Materialize a small first screen even for a 500-song import. The sentinel
// moves with the list, and repeated renders cannot append rows from old lists.
const trackObservers = new WeakMap();
function stopTrackList(ul) {
  trackObservers.get(ul)?.disconnect();
  trackObservers.delete(ul);
}
// This is a local filter. Keep indices in the full queue so selecting a
// match never replaces a long playlist with just the search results.
function searchableTracks(ul, input, tracks, play, key) {
  const row=input.closest('.track-find'), count=row.querySelector('output');
  row.hidden=false;
  if (input.dataset.list!==key) input.value='';
  input.dataset.list=key;
  const normalize=s=>s.normalize('NFKC').toLowerCase();
  let index;
  function paint() {
    const terms=normalize(input.value.trim()).split(/\s+/).filter(Boolean);
    count.textContent='';
    if (!terms.length) return showTrackList(ul,tracks,play);
    index ||= tracks.map(t=>normalize([t.song_name,t.singers,t.album].join(' ')));
    const hits=[];
    for (let i=0;i<index.length;i++) if (terms.every(q=>index[i].includes(q))) hits.push(i);
    count.textContent=hits.length+' / '+tracks.length;
    if (!hits.length) {
      stopTrackList(ul);
      ul.innerHTML='<li class="empty-box">列表中没有匹配的歌曲</li>';
      return;
    }
    showTrackList(ul,hits.map(i=>tracks[i]),(i,open)=>play(hits[i],open));
  }
  input.oninput=paint;
  input.onkeydown=event=>{ if (!event.isComposing && event.key==='Enter') input.blur(); };
  paint();
}

function showTrackList(ul,tracks,play,ranked=false,streaming=false) {
  stopTrackList(ul);
  const downloaded = new Set(store.downloads.map(trackKey));
  const end = document.createElement('li');
  end.className = 'list-tail';
  end.setAttribute('aria-hidden','true');
  // Keep short result pages intact, including the final row just outside
  // the viewport. Only split long lists that benefit from lazy rendering.
  const limit = window.IntersectionObserver && tracks.length>60 ? (streaming ? 24 : 32) : tracks.length;
  let index=0;
  // Reconcile only the visible prefix during a search. A later platform may
  // contribute a better ID to an unchanged row. Rebind actions to that row
  // without restarting its image load or changing the scroll position.
  const signature=t=>JSON.stringify([t.id,t.song_name,t.singers,t.album,t.duration,t.source,
    t.sourceLabel,t.cover_url,!!t.localUri,streaming && phoneChecks.active,AttunePlayback.directoryOnly(t),downloaded.has(trackKey(t))]);
  if (streaming) {
    const keep=new Map();
    for (const row of [...ul.children]) {
      if (!row.resultKey || keep.has(row.resultKey)) row.remove();
      else keep.set(row.resultKey,row);
    }
    const until=Math.min(Math.max(limit,keep.size),tracks.length);
    while (index<until) {
      const i=index++, t=tracks[i], key=signature(t);
      let row=keep.get(key);
      const opts={downloaded,probe:true,verified:phoneChecks.active,onPlay:open=>play(i,open)};
      if (row) {
        keep.delete(key);
        bindTrackActions(row,t,opts);
      } else {
        row=createRow(t,opts);
        row.resultKey=key;
      }
      if (ul.children[i]!==row) ul.insertBefore(row,ul.children[i] || null);
    }
    for (const unused of keep.values()) unused.remove();
    if (index===tracks.length) return;
    ul.appendChild(end);
  }
  function append() {
    const frag = document.createDocumentFragment();
    const until = Math.min(index===0 ? Math.max(limit,ul.restoreThrough || 0) : index+limit,tracks.length);
    while (index<until) {
      const i=index++;
      const rank = ranked ? Number(tracks[i].rank) || i+1 : 0;
      const row=createRow(tracks[i],{downloaded,rank,probe:true,verified:streaming && phoneChecks.active,onPlay:open=>play(i,open)});
      if (ul.id==='libTrackList' && editingPlaylist()) attachPlaylistSwipe(row,tracks[i],editingPlaylist());
      if (streaming) row.resultKey=signature(tracks[i]);
      frag.appendChild(row);
    }
    end.before(frag);
    if (index===tracks.length) {
      end.remove();
      stopTrackList(ul);
    }
  }
  if (!streaming) {
    ul.replaceChildren(end);
    ul.scrollTop = 0;
    append();
  }
  if (index<tracks.length) {
    const observer = new IntersectionObserver(entries=>{
      if (trackObservers.get(ul)!==observer || !entries.some(e=>e.isIntersecting)) return;
      observer.unobserve(end);
      append();
      if (end.isConnected) observer.observe(end);
    },{root:ul.id==='plDetailList' ? ul : null,rootMargin:'720px 0px'});
    trackObservers.set(ul,observer);
    observer.observe(end);
  }
}

function createRow(t, opts = {}) {
  const li = document.createElement('li');
  li.className = 't-row' + (curTrack() && trackKey(curTrack()) === trackKey(t) ? ' playing' : '');
  li.dataset.tk = trackKey(t);
  const done = opts.downloaded?.has(li.dataset.tk) ?? isDownloaded(t);
  const covHtml = mobCoverImage(t.cover_url,true);
  const srcBadge = iosLocal(t) ? '' : opts.verified ? '已核验' : AttunePlayback.directoryOnly(t) ? '待匹配' : cleanMobSourceBadge(t);
  const subParts = [t.singers, t.album && t.album !== '单曲' ? t.album : '', t.duration && t.duration !== '—' ? t.duration : ''].filter(Boolean);
  li.innerHTML = `
    ${opts.rank ? `<span class="track-rank${opts.rank <= 3 ? ' podium' : ''}" aria-label="第 ${opts.rank} 名">${String(opts.rank).padStart(2, '0')}</span>` : ''}
    <button type="button" class="t-cov sleeve" aria-label="播放并打开播放器 · ${esc(t.song_name)}" style="${sleeveStyle(t.song_name)}">${covHtml}</button>
    <div class="t-main" role="button" tabindex="0" aria-label="播放 ${esc(t.song_name)}">
      <div class="t-name">${esc(t.song_name)}</div>
      <div class="t-sub">
        ${t.localUri || done ? '<span class="t-tag ll">本地</span>' : ''}
        <span class="t-tag probe-tag" ${srcBadge ? '' : 'hidden'}>${esc(srcBadge)}</span>
        ${esc(subParts.join(' · '))}
      </div>
    </div>
    <div class="t-acts">
      <button type="button" class="t-ibtn play-next" aria-label="下一首播放" title="下一首播放">${ICON_QUEUE_NEXT}</button>
      <button type="button" class="t-ibtn addpl" aria-label="更多操作，收藏或下载" title="更多操作">${ICON_SONG_MENU}</button>
    </div>`;
  if (!t.cover_url) requestMissingCover(li.querySelector('.t-cov img'),t);
  bindTrackActions(li,t,opts);
  return li;
}
function bindTrackActions(li,t,opts) {
  if (opts.probe && !t.is_preview && !t.localUri) {
    const tag=li.querySelector('.probe-tag');
    const original=AttunePlayback.directoryOnly(t) ? '待匹配' : cleanMobSourceBadge(t);
    phoneChecks.watch(li,t,label=>{
      if (tag.textContent!==(label || original || '')) tag.textContent=label || original || '';
      tag.hidden=!tag.textContent;
      tag.classList.toggle('verified',!!label);
    });
  }
  li.onclick = e => opts.onPlay?.(!!e.target.closest('.t-cov'));
  li.querySelector('.t-main').onkeydown = e => {
    if (e.key==='Enter' || e.key===' ') { e.preventDefault(); e.currentTarget.click(); }
  };
  li.querySelector('.play-next').onclick = e => { e.stopPropagation(); queueNext(t); };
  li.querySelector('.addpl').onclick = (e) => { e.stopPropagation(); openAddToPlModal(t); };
}

function syncFavUI() {
  const cur = curTrack();
  const liked = isFav(cur);
  for (const button of $$('#npFavBtn,#flFavBtn,#carFavBtn')) {
    button.classList.toggle('on', liked);
    button.setAttribute('aria-pressed',String(!!liked));
  }
}

function editingPlaylist() {
  return activeLibTab==='favorites' ? favPlaylist() :
    activeLibTab==='playlists' && openedCustomPlId ? store.playlists.find(p=>p.id===openedCustomPlId) : null;
}
function membershipKey(id,t) {
  return JSON.stringify([id,t.song_name,t.singers].map(x=>String(x||'').normalize('NFKC').toLowerCase().trim()));
}
function playlistIndex(p,t) {
  const i=p.tracks.indexOf(t);
  return i>=0 ? i : p.tracks.findIndex(song=>trackKey(song)===trackKey(t));
}
// Keep the removal on this phone when a union sync brings back the old
// desktop snapshot. Do not transmit deletion markers or remove local files.
function changeMembership(id,t,add,at=0,quiet=false) {
  const p=store.playlists.find(item=>item.id===id);
  if (!p || !t) return;
  const i=playlistIndex(p,t);
  if ((i>=0)===add) return;
  if (!add && editingPlaylist()===p) songSelection.cancel();
  const removed=p.tracks[i], prior=p.tracks;
  const hidden=new Set(store.hiddenPlaylistRows || []);
  const key=membershipKey(id,t);
  const tracks=prior.slice();
  if (add) {
    tracks.splice(Math.min(at,tracks.length),0,{...t,_alts:undefined,_queuedNext:undefined});
    hidden.delete(key);
  } else {
    tracks.splice(i,1);
    if (!tracks.some(x=>membershipKey(id,x)===key)) hidden.add(key);
  }
  const updated={...store,hiddenPlaylistRows:[...hidden],
    playlists:store.playlists.map(list=>list===p ? {...p,tracks} : list)};
  if (!saveJSON('attune_mob_store_v1',updated)) { toast('本机存储不足，歌单未修改'); return; }
  store=updated;
  syncFavUI();
  updateMineHeroStats();
  if (activeTab==='library') {
    const view=$('#viewLibrary'), ul=$('#libTrackList');
    const top=view.scrollTop;
    // Restore the materialized portion before setting scrollTop. Otherwise
    // editing item 140 in a long list would jump back to the first 32 rows.
    ul.restoreThrough=ul.querySelectorAll('.t-row').length;
    try { renderLibrary(); view.scrollTop=top; }
    finally { delete ul.restoreThrough; }
  }
  if (quiet) return;
  if (add) toast(id==='favorites' ? '已加入我喜欢的音乐' : '已加入「'+p.name+'」');
  else toast(id==='favorites' ? '已取消喜欢' : '已移出歌单',()=>changeMembership(id,removed,true,i,true));
}
function toggleFavorite(t) {
  if (t) changeMembership('favorites',t,!isFav(t));
}

let openSwipeRow=null;
function closePlaylistSwipe() {
  if (!openSwipeRow) return false;
  openSwipeRow.classList.remove('revealed');
  openSwipeRow.querySelector('.remove-song').disabled=true;
  openSwipeRow=null;
  return true;
}
document.addEventListener('pointerdown',e=>{
  if (openSwipeRow && !openSwipeRow.contains(e.target)) closePlaylistSwipe();
},{capture:true,passive:true});
function attachPlaylistSwipe(row,track,pl) {
  const action=document.createElement('button');
  action.type='button';
  action.className='remove-song';
  action.textContent=pl.id==='favorites' ? '取消喜欢' : '移出歌单';
  action.disabled=true;
  row.classList.add('editable');
  row.appendChild(action);
  let drag,ignoreUntil=0;
  const width=100;
  function finish(reveal) {
    row.classList.remove('swiping');
    row.style.removeProperty('--drag-x');
    if (reveal) {
      if (openSwipeRow!==row) closePlaylistSwipe();
      openSwipeRow=row;
      row.classList.add('revealed');
      action.disabled=false;
    } else if (openSwipeRow===row) closePlaylistSwipe();
    drag=null;
  }
  row.addEventListener('touchstart',e=>{
    const touch=e.touches[0];
    if (e.touches.length!==1 || !touch || touch.clientX<20 || touch.clientX>innerWidth-20) return;
    if (openSwipeRow!==row) closePlaylistSwipe();
    drag={x:touch.clientX,y:touch.clientY,start:openSwipeRow===row ? -width : 0};
  },{passive:true});
  row.addEventListener('touchmove',e=>{
    if (!drag) return;
    if (e.touches.length!==1) return finish(false);
    const dx=e.touches[0].clientX-drag.x, dy=e.touches[0].clientY-drag.y;
    if (!drag.locked) {
      if (Math.max(Math.abs(dx),Math.abs(dy))<8) return;
      if (Math.abs(dx)<Math.abs(dy)*1.35 || (!drag.start && dx>0)) { drag=null;return; }
      drag.locked=true;
      row.classList.add('swiping');
    }
    if (e.cancelable) e.preventDefault();
    drag.offset=Math.min(0,Math.max(-width,drag.start+dx));
    row.style.setProperty('--drag-x',drag.offset+'px');
  },{passive:false});
  row.addEventListener('touchend',e=>{
    if (!drag?.locked) { drag=null;return; }
    if (e.cancelable) e.preventDefault();
    ignoreUntil=performance.now()+300;
    finish(drag.offset < -width*.45);
  },{passive:false});
  row.addEventListener('touchcancel',()=>finish(false),{passive:true});
  row.addEventListener('click',e=>{
    if (e.target===action) return;
    if (openSwipeRow===row || performance.now()<ignoreUntil) {
      e.preventDefault();e.stopImmediatePropagation();
      closePlaylistSwipe();
    }
  },true);
  action.onclick=e=>{
    e.stopPropagation();
    closePlaylistSwipe();
    changeMembership(pl.id,track,false);
  };
}

// ---------------- ENTRY 1: 发现 (Recommendations, Song charts, Playlists, More) ----------------
// Discovery keeps just three sections. Search uses the same song and playlist tabs.
function selectDiscoverSection(section, force = false) {
  $('#discoverPull').hidden=true;
  const from=discoverOrder.indexOf(discoverSection), to=discoverOrder.indexOf(section);
  if (to<0) return;
  discoverSection = section;
  $('#discoverSecTabs').style.setProperty('--section-index',String(to));
  if (from!==to && activeTab==='discover' && !$('#discoverHomeArea').hidden) {
    enterPage($('#discoverHomeArea'),Math.sign(to-from));
  }
  const playlists = section === 'plaza';
  setSearchScope(playlists ? 'playlists' : 'songs');
  $$('#viewDiscover [data-dsec]').forEach(btn => {
    const selected = btn.dataset.dsec === section;
    btn.classList.toggle('active', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
  $('#dsecRec').hidden = section !== 'rec' && section !== 'songs';
  $('#dsecPlaza').hidden = !playlists;
  $('#plazaSizeBtn').hidden = !playlists;
  $('#hubMenu').hidden = playlists;
  $('#viewDiscover').scrollTop = 0;
  renderSearchHistory();
  if (activeTab === 'discover' && !$('#discoverHomeArea').hidden && !$('#dsecRec').hidden) showChart();
  if (playlists && (force || !mobPlazaItems.length)) loadMobilePublicPlaza();
}
$$('#viewDiscover [data-dsec]').forEach(btn => {
  btn.onclick = () => {
    const { dsec, sscope } = btn.dataset;
    if (sscope && $('#searchInput').value.trim()) {
      setSearchScope(sscope);
      runSearch();
      return;
    }
    if (playlistQuery || !$('#searchResultsArea').hidden || $('#searchInput').value) clearSearch(false);
    searchOrigin = '';
    selectDiscoverSection(dsec);
  };
});

// Bind once to the persistent container. Results, input, scrollable filters and
// the playlist detail sheet keep their own gestures, including system back.
function bindDiscoverGestures() {
  const view=$('#viewDiscover'), home=$('#discoverHomeArea'), hint=$('#discoverPull');
  const tabs=$('#discoverSecTabs');
  const threshold=78;
  let drag, refreshing, frame=0, suppressClickUntil=0;
  const available=()=>activeTab==='discover' && !home.hidden && !searchOrigin &&
    !playlistQuery && !$('#searchInput').value && $('#searchResultsArea').hidden &&
    !document.activeElement?.matches('input,textarea,[contenteditable=true]') &&
    !$('#plDetailSheet').classList.contains('open');
  const neighbor=dx=>discoverOrder[discoverOrder.indexOf(discoverSection)+(dx<0 ? 1 : -1)];
  function draw() {
    frame=0;
    const {axis,dx,dy}=drag;
    if (axis==='pull') {
      const label=dy>=threshold ? '松开刷新' : '下拉刷新';
      if (hint.textContent!==label) hint.textContent=label;
      hint.hidden=false;
    }
    if (quietMotion.matches) return;
    // Track the finger at the beginning, then resist overtravel. No layout
    // reads between frames. The indicator shares the tabs' responsive pitch.
    const page=axis==='page' && neighbor(dx);
    const x=axis==='page' ? (page ? Math.tanh(dx/114)*104 : Math.tanh(dx/106)*14) : 0;
    if (axis==='page') {
      tabs.classList.add('following-drag');
      const step=page ? -Math.sign(dx)*Math.min(.96,Math.abs(dx)/(innerWidth*.55)) : 0;
      tabs.style.setProperty('--section-drag',String(step));
    }
    const y=axis==='pull' ? Math.tanh(Math.max(0,dy)/105)*68 : 0;
    home.style.transform='translate3d('+x+'px,'+y+'px,0)';
  }
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame=0;
    drag=null;
    tabs.classList.remove('following-drag');
    tabs.style.removeProperty('--section-drag');
    if (!refreshing) hint.hidden=true;
    home.style.removeProperty('transform');
  }
  async function refresh() {
    if (refreshing) return;
    refreshing=true;
    hint.textContent='正在刷新';
    hint.hidden=false;
    try {
      if (discoverSection==='plaza') await loadMobilePublicPlaza(false,true);
      else await loadChart(activeChart,true);
    } finally {
      refreshing=false;
      hint.hidden=true;
    }
  }
  home.addEventListener('touchstart',e=>{
    reset();
    suppressClickUntil=0;
    if (!available() || e.touches.length!==1 || window.getSelection()?.isCollapsed===false ||
        e.target.closest('.h-pills,.hist-strip,form,a,input,button:not(#discoveryPicks button,.pl-plaza-card,.t-ibtn,.t-cov)')) return;
    const {clientX:x,clientY:y}=e.touches[0];
    if (x<20 || x>innerWidth-20) return;
    drag={x,y,stamp:e.timeStamp,top:view.scrollTop<=1,section:discoverSection};
  },{passive:true});
  home.addEventListener('touchmove',e=>{
    if (!drag) return;
    if (e.touches.length!==1 || drag.section!==discoverSection) return reset();
    const dx=e.touches[0].clientX-drag.x, dy=e.touches[0].clientY-drag.y;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx),Math.abs(dy))<9) return;
      if (Math.abs(dx)>Math.abs(dy)*1.3) drag.axis='page';
      else if (e.cancelable && dy>Math.abs(dx)*1.3 && drag.top && view.scrollTop<=1 && !refreshing) drag.axis='pull';
      else return reset();
      cancelEntrance(home);
    }
    suppressClickUntil=performance.now()+500;
    if (e.cancelable) e.preventDefault();
    drag.dx=dx;
    drag.dy=dy;
    if (!frame) frame=requestAnimationFrame(draw);
  },{passive:false});
  home.addEventListener('touchend',e=>{
    if (!drag) return;
    const {axis,section,stamp,dx,dy}=drag;
    const start=home.style.transform;
    reset();
    if (!axis || !available() || discoverSection!==section) return;
    if (axis==='pull' && dy>=threshold && dy>Math.abs(dx)*1.3) refresh();
    const next=axis==='page' && Math.abs(dx)>Math.abs(dy)*1.3 &&
      Math.abs(dx)>=(e.timeStamp-stamp<180 ? 36 : Math.min(innerWidth*.19,78)) && neighbor(dx);
    if (next) selectDiscoverSection(next);
    else if (start) enterPage(home,0,start,185);
  },{passive:true});
  home.addEventListener('touchcancel',reset,{passive:true});
  home.addEventListener('click',e=>{
    if (e.detail && performance.now()<suppressClickUntil) { e.preventDefault();e.stopPropagation(); }
    suppressClickUntil=0;
  },true);
  window.addEventListener('blur',reset);
}
bindDiscoverGestures();

// Loading a car deck or a playback mode must not switch the visible song chart.
const pendingCharts = new Map();
let renderedChart, recommendationRound=0;
function showChart() {
  const songs = discoverSection === 'songs';
  activeChart = songs ? lastSongChart : 'taste';
  $('#chartTabs').hidden = !songs;
  const neteaseName = E.NETEASE_CHARTS[activeChart]?.name.replace(/^网易云| Top 100$/g, '') || '热歌';
  $('#discoverListTitle').textContent = songs ? (E.PHONE_CHARTS[activeChart] || '网易云' + neteaseName) : '每日精选';
  $('#chartRefreshBtn').textContent = songs ? '刷新' : '换一批';
  syncFilter('#chartTabs', 'chart', activeChart);
  return loadChart(activeChart);
}
function loadChart(key, force = false) {
  const name = key || 'taste';
  const visible = () => activeTab === 'discover' && activeChart === name &&
    !$('#dsecRec').hidden && !$('#discoverHomeArea').hidden;
  const ul = $('#chartList');
  const status = (text='') => {
    if (!visible()) return;
    $('#chartStatus').hidden = !text;
    $('#chartStatus').textContent = text;
  };
  if (!chartCache[name]?.length) {
    const snapshot = discoveryCache.read(name);
    if (snapshot) {
      // Older snapshots were sometimes a run of songs from one artist.
      chartCache[name]=name==='taste' && snapshot.length>2 &&
        new Set(snapshot.slice(0,3).map(t=>t.singers)).size<3 ?
        E.dailyMix([snapshot],favPlaylist().tracks,store.history) : snapshot;
      staleCharts.add(name);
    }
  }
  if (visible() && renderedChart !== chartCache[name] && chartCache[name]?.length)
    renderChartTracks(chartCache[name]);
  status(staleCharts.has(name) ? '上次加载的歌曲 · 正在更新' : '');
  if (pendingCharts.has(name)) {
    if (visible()) pendingCharts.get(name).loading();
    return !force && chartCache[name]?.length ? Promise.resolve(chartCache[name]) : pendingCharts.get(name).promise;
  }
  if (!force && !staleCharts.has(name) && chartCache[name]?.length) {
    return Promise.resolve(chartCache[name]);
  }
  function loading() {
    if (!visible()) return;
    if (renderedChart?.length && renderedChart === chartCache[name]) return;
    renderedChart = null;
    $('#discoveryPicks').hidden = true;
    $('#discoverPlayAllBtn').disabled = true;
    stopTrackList(ul);
    loadingRows(ul,'正在加载歌曲');
  }
  loading();
  const promise = Promise.resolve().then(async () => {
    const chart = E.NETEASE_CHARTS?.[name];
    let tracks;
    if (E.PHONE_CHARTS[name]) tracks=await E.fetchPhoneChart(name);
    else if (name==='taste' || !chart) {
      if (force) recommendationRound++;
      tracks=await E.buildPersonalizedTop100(favPlaylist().tracks,store.history,recommendationRound);
    } else tracks=(await E.fetchNetEasePlaylist(chart.id,100,true)).tracks;
    if (!tracks?.length) throw Error('empty chart');
    staleCharts.delete(name);
    status();
    discoveryCache.save(name,tracks);
    chartCache[name] = tracks;
    if (visible()) renderChartTracks(chartCache[name]);
    return chartCache[name];
  }).catch(() => {
    staleCharts.add(name);
    if (visible()) {
      if (chartCache[name]?.length) {
        status('暂时无法更新 · 正在显示上次加载的歌曲');
        if (renderedChart !== chartCache[name]) renderChartTracks(chartCache[name]);
      } else {
        status();
        retryRows(ul,'暂时连不上曲库，可到「我的 → 设置」检查网络',()=>loadChart(name,true));
      }
    }
    return chartCache[name] || [];
  }).finally(() => pendingCharts.delete(name));
  pendingCharts.set(name, { promise, loading });
  return !force && chartCache[name]?.length ? Promise.resolve(chartCache[name]) : promise;
}

function renderChartTracks(list) {
  const ul = $('#chartList');
  stopTrackList(ul);
  renderedChart = list;
  const picks = $('#discoveryPicks');
  // Give the first three songs their own covers. Keep the real order and
  // playback indices, even when selecting from the list below the covers.
  const lead = activeChart === 'taste' && list?.length >= 6 ? 3 : 0;
  const play = (idx,open) => selectPhoneTrack(list,idx,open);
  picks.hidden = !lead;
  picks.replaceChildren();
  for (let i=0; i<lead; i++) {
    const t=list[i], btn=document.createElement('button');
    btn.type='button';
    btn.setAttribute('aria-label', '播放 ' + t.song_name + ' · ' + t.singers);
    btn.innerHTML=`<span class="sleeve" style="${sleeveStyle(t.song_name)}">${mobCoverImage(t.cover_url)}
      </span><strong>${esc(t.song_name)}</strong><small>${esc(t.singers || '')}</small>`;
    btn.onclick=e=>play(i,!!e.target.closest('.sleeve'));
    const card=document.createElement('div'), menu=document.createElement('button');
    card.className='pick-card';
    menu.type='button';
    menu.className='pick-more';
    menu.setAttribute('aria-label',t.song_name+' · 更多操作');
    menu.innerHTML=ICON_SONG_MENU;
    menu.onclick=()=>openAddToPlModal(t);
    card.append(btn,menu);
    picks.append(card);
    phoneChecks.watch(card,t,label=>{card.classList.toggle('playable',!!label);});
    if (!t.cover_url) requestMissingCover(btn.querySelector('img'),t);
  }
  $('#discoverPlayAllBtn').disabled = !list?.length;
  ul.replaceChildren();
  if (!list || !list.length) {
    ul.innerHTML = `<li class="empty-box">暂无曲目，请刷新重试</li>`;
    return;
  }
  // Mount the first screen immediately and extend the list near its end.
  showTrackList(ul,list.slice(lead,100),(i,open)=>play(i+lead,open),activeChart!=='taste');
}

$$('#chartTabs [data-chart]').forEach(b => { b.onclick = () => { lastSongChart = b.dataset.chart; showChart(); }; });
if ($('#chartRefreshBtn')) $('#chartRefreshBtn').onclick = () => loadChart(activeChart, true);
if ($('#discoverPlayAllBtn')) {
  $('#discoverPlayAllBtn').onclick = () => {
    const list = chartCache[activeChart] || [];
    if (list.length) startQueue(list, 0, true);
  };
}

// One public playlist view for browsing, keyword searches and pagination.
let mobPlazaPage = 0;
let mobPlazaItems = [];
let playlistRequest = 0;
let detailRequest = 0;
const playlistLabels = { soda: '汽水音乐', netease: '网易云', qq: 'QQ音乐', kugou: '酷狗', kuwo: '酷我', migu: '咪咕', deezer: 'Deezer' };
const categories = Object.keys(E.PLAYLIST_CATEGORIES || { '全部精选': [], '华语': [], '粤语': [], '深夜治愈': [] });
$('#mobPlazaCatChips').innerHTML = categories.map(category =>
  `<button type="button" class="h-pill" data-mcat="${esc(category)}">${esc(category === '全部精选' ? '全部' : category)}</button>`
).join('');
function syncFilter(group, key, selected) {
  const wrap = $(group);
  wrap.querySelectorAll('button').forEach(button => {
    const active = inScope(selected,button.dataset[key]);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
    if (active && wrap.clientWidth && !wrap.classList.contains('expanded')) {
      const left = button.getBoundingClientRect().left - wrap.getBoundingClientRect().left;
      if (left < 0 || left + button.offsetWidth > wrap.clientWidth) {
        wrap.scrollLeft += left + (button.offsetWidth - wrap.clientWidth) / 2;
      }
    }
  });
}
function expandCategories(open) {
  $('#mobPlazaCatChips').classList.toggle('expanded', open);
  const btn = $('#mobCatExpandBtn');
  btn.setAttribute('aria-expanded', String(open));
  btn.setAttribute('aria-label', open ? '收起分类' : '展开全部分类');
  syncFilter('#mobPlazaCatChips', 'mcat', mobPlazaCat);
}
$('#mobCatExpandBtn').onclick = () => expandCategories(!$('#mobPlazaCatChips').classList.contains('expanded'));
$$('#mobPlazaCatChips [data-mcat]').forEach(button => {
  button.onclick = () => { mobPlazaCat = button.dataset.mcat; expandCategories(false); loadMobilePublicPlaza(); };
});
$$('#mobPlazaPlatTabs [data-mpplat]').forEach(button => {
  button.onclick = () => { mobPlazaPlatform = button.dataset.mpplat; loadMobilePublicPlaza(); };
});

// Browsing and playlist search use the same grid and remembered density.
$('#sodaImport').onclick=()=>openLinkImport('');
const plazaSizeKey='attune_mob_plaza_size';
function setPlazaSize(large) {
  const btn=$('#plazaSizeBtn');
  $('#mobPublicPlazaGrid').classList.toggle('large-covers',large);
  btn.setAttribute('aria-label',large ? '切换为小封面' : '切换为大封面');
  btn.title=btn.getAttribute('aria-label');
  btn.classList.toggle('large-covers',large);
}
setPlazaSize(localStorage.getItem(plazaSizeKey)==='large');
$('#plazaSizeBtn').onclick=()=>{
  const grid=$('#mobPublicPlazaGrid'), view=$('#viewDiscover');
  const top=$('.discover-head').getBoundingClientRect().bottom;
  const first=Array.from(grid.children).find(card=>card.getBoundingClientRect().bottom>top);
  const large=!grid.classList.contains('large-covers');
  setPlazaSize(large);
  localStorage.setItem(plazaSizeKey,large ? 'large' : 'small');
  if (first && grid.getBoundingClientRect().top<top) view.scrollTop+=first.getBoundingClientRect().top-top;
};

function renderPublicPlaylist(p, index) {
  const label = playlistLabels[p.platform] || p.tag || '公开歌单';
  return `
    <button type="button" class="pl-plaza-card" data-pubidx="${index}">
      <span class="pl-cov-wrap sleeve" style="${sleeveStyle(p.title)}">
        ${mobCoverImage(p.cover,true)}
        <span class="pl-plat-tag">${esc(label)}</span>
      </span>
      <span class="pl-plaza-body"><strong>${esc(p.title)}</strong><small>${esc(p.sub || '')}</small></span>
    </button>`;
}
async function loadMobilePublicPlaza(append = false, refresh = false) {
  const grid = $('#mobPublicPlazaGrid');
  const moreBtn = $('#mobPlazaMoreBtn');
  if (append && moreBtn.disabled) return;
  const request = ++playlistRequest;
  const page = append ? mobPlazaPage + 1 : 1;
  const front = !append && mobPlazaPlatform === 'all' && mobPlazaCat === '全部精选' && !playlistQuery;
  const preserve = refresh && mobPlazaItems.length>0;
  const previous = preserve ? mobPlazaItems : front && discoveryCache.read('plaza');
  syncFilter('#mobPlazaPlatTabs', 'mpplat', mobPlazaPlatform);
  $('#sodaGuide').hidden=mobPlazaPlatform!=='soda';
  syncFilter('#mobPlazaCatChips', 'mcat', mobPlazaCat);
  $('#mobPlazaQuery').hidden = !playlistQuery;
  $('#mobPlazaQueryText').textContent = playlistQuery ? `“${playlistQuery}” 的公开歌单` : '';
  if (!append && !preserve) {
    mobPlazaPage = 0;
    mobPlazaItems = previous || [];
    grid.innerHTML = previous ? previous.map(renderPublicPlaylist).join('') :
      '<div class="empty-box"><span class="spin"></span>正在查找公开歌单…</div>';
  }
  delete moreBtn.dataset.retry;
  moreBtn.hidden = !append;
  moreBtn.disabled = true;
  moreBtn.textContent = '加载中…';
  const identity = item => item.platform + ':' + item.id;
  const seen = new Set(append ? mobPlazaItems.map(identity) : []);
  let inserted=0, batch=[], fill;
  // Append only. A slower catalogue must never move an already displayed
  // button underneath a finger, or change which playlist the button opens.
  function paint(rows, limit=Infinity) {
    if (request!==playlistRequest) return;
    const fresh=[];
    for (const row of rows || []) {
      if (!row?.id || seen.has(identity(row))) continue;
      seen.add(identity(row));
      fresh.push(row);
      if (fresh.length>=limit) break;
    }
    if (!fresh.length) return;
    if (!append && !inserted) {
      grid.replaceChildren();
      mobPlazaItems=[];
    }
    const first=mobPlazaItems.length;
    mobPlazaItems.push(...fresh);
    inserted+=fresh.length;
    grid.insertAdjacentHTML('beforeend', fresh.map((row,i)=>renderPublicPlaylist(row,first+i)).join(''));
  }
  function preview(rows) {
    if (request!==playlistRequest || previous?.length) return;
    batch=rows;
    paint(rows,3);
    // Let the other services supply the next rows first, but always fill
    // the screen if a provider hangs. Do not wait for it to finish.
    fill ||= setTimeout(()=>paint(batch,9),550);
  }
  try {
    const input = await E.browseMobilePlaza(mobPlazaPlatform, mobPlazaCat, page, playlistQuery, preview);
    if (request !== playlistRequest) return;
    paint(input);
    if (previous && !inserted) throw Error('empty response');
    mobPlazaPage = page;
    if (front) discoveryCache.save('plaza',mobPlazaItems);
    if (!mobPlazaItems.length) {
      grid.innerHTML = '<div class="empty-box">暂无相关公开歌单，试试其他关键词、平台或分类。</div>';
    }
    moreBtn.hidden = !inserted;
    moreBtn.textContent = '加载更多歌单';
  } catch {
    if (request !== playlistRequest) return;
    if (preserve) mobPlazaPage=0;
    if (previous) toast('暂时无法更新，仍显示上次的歌单');
    else if (!append) grid.innerHTML = '<div class="empty-box">暂时无法加载歌单，请检查网络后重试。</div>';
    moreBtn.hidden = false;
    moreBtn.dataset.retry = 'true';
    moreBtn.textContent = '重新加载';
  } finally {
    clearTimeout(fill);
    if (request === playlistRequest) moreBtn.disabled = false;
  }
}
AttuneSearchFlow.bindMore($('#viewDiscover'), $('#mobPlazaMoreBtn'));
$('#mobPlazaMoreBtn').onclick = () => {
  const append=Boolean(mobPlazaItems.length && mobPlazaPage);
  loadMobilePublicPlaza(append,!append);
};
$('#mobPublicPlazaGrid').onclick = event => {
  const card = event.target.closest('[data-pubidx]');
  if (card) openPublicPlaylist(mobPlazaItems[Number(card.dataset.pubidx)]);
};

const publicPlaylistCache = new Map();
async function publicPlaylist(meta,onFirst,refresh=false) {
  const key = [meta.platform, meta.id].join(':');
  const old=publicPlaylistCache.get(key);
  if (old && (!old.completed || (!refresh && Date.now()-old.completed<600000))) return old.task;
  const id = meta.rawId || String(meta.id).split(':').pop();
  const providers = {
    soda: () => E.fetchQishuiPlaylist('https://music.douyin.com/qishui/share/playlist?playlist_id='+encodeURIComponent(id),onFirst),
    qq: () => E.fetchQQPlaylist(id,onFirst),
    netease: () => E.fetchNetEasePlaylist(id,undefined,false,onFirst),
    migu: () => E.fetchMiguPlaylist(id,onFirst),
    deezer: () => E.fetchDeezerPlaylist(id,onFirst),
    kugou: () => E.fetchKugouPlaylist(id,onFirst),
    kuwo: () => E.fetchKuwoPlaylist(id,onFirst),
  };
  if (!Object.prototype.hasOwnProperty.call(providers,meta.platform)) throw Error('未知歌单平台');
  if (!old && publicPlaylistCache.size>=12) publicPlaylistCache.delete(publicPlaylistCache.keys().next().value);
  const entry={task:providers[meta.platform]().then(result=>({...result,tracks:result.tracks || []}))};
  publicPlaylistCache.set(key,entry);
  let data;
  try {
    data=await entry.task;
    return data;
  } finally {
    entry.completed=Date.now();
    if ((!data?.tracks.length || data.partial) && publicPlaylistCache.get(key)===entry) {
      if (old?.completed) publicPlaylistCache.set(key,old);
      else publicPlaylistCache.delete(key);
    }
  }
}
async function publicTracks(meta) {
  return (await publicPlaylist(meta)).tracks;
}
async function openPublicPlaylist(meta) {
  songSelection.cancel();
  if (!meta) return;
  const request = ++detailRequest;
  const find=$('#plTrackFind'), refresh=$('#plDetailRefreshBtn');
  find.value='';
  $('#plTrackFindRow').hidden=true;
  refresh.disabled=true;
  refresh.removeAttribute('aria-busy');
  activePlazaData = null;
  $('#plDetailTitle').textContent = meta.title;
  $('#plDetailSaveBtn').disabled = $('#plDetailPlayAllBtn').disabled = true;
  const cover = $('#plDetailCover');
  setMobArtwork(cover,meta.cover);
  $('#plDetailSub').textContent = playlistLabels[meta.platform] || '公开歌单';
  stopTrackList($('#plDetailList'));
  loadingRows($('#plDetailList'),'正在加载歌单');
  $('#plDetailSheet').removeAttribute('inert');
  $('#plDetailSheet').classList.add('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'false');
  const state={name:meta.title,tracks:[]};
  const ul=$('#plDetailList');
  function display(tracks,first=false,partial=false,total=0) {
    if (request!==detailRequest || !tracks.length) return;
    const top=state.tracks.length ? ul.scrollTop : 0;
    state.tracks=tracks;
    activePlazaData=state;
    if (!meta.cover || cover.hasAttribute('data-app-icon')) setMobArtwork(cover,tracks.find(t=>t.cover_url)?.cover_url);
    $('#plDetailSaveBtn').disabled=first;
    $('#plDetailSaveBtn span').textContent=partial ? '收藏当前列表' : '收藏歌单';
    $('#plDetailPlayAllBtn').disabled=false;
    const label=playlistLabels[meta.platform] || '公开歌单';
    const amount=partial && total>tracks.length ? tracks.length+' / '+total : tracks.length;
    $('#plDetailSub').textContent=label+' · '+amount+' 首'+(first ? ' · 正在补全' : partial ? ' · 部分可用' : '');
    refresh.disabled=first;
    searchableTracks(ul,find,tracks,(i,open)=>playPublicList(state,i,true,open),String(request));
    if (top>0) ul.scrollTop=top;
  }
  try {
    const {tracks,partial,total}=await publicPlaylist(meta,rows=>display(rows,true));
    // Someone who taps Play All immediately should get the rest of
    // this playlist too, without interrupting audio, a new queue or edits.
    if (state.started && state.started===queue && queue.length===state.tracks.length &&
        queue.length<tracks.length && queue.every((t,i)=>t.id===tracks[i].id && trackKey(t)===trackKey(tracks[i]))) {
      queue.push(...tracks.slice(queue.length).map(t=>({...E.mobileRecording(t)})));
      persistQueueSnapshot();
      scheduleNextAudio();
      if ($('#queueSheet').classList.contains('open')) renderQueueList();
    }
    if (request!==detailRequest) return;
    if (!tracks.length) return retryRows(ul,'暂未获取到歌单曲目',()=>openPublicPlaylist(meta));
    display(tracks,false,partial,total);
    refresh.onclick=async()=>{
      if (request!==detailRequest || refresh.disabled) return;
      refresh.disabled=true;
      refresh.setAttribute('aria-busy','true');
      try {
        const data=await publicPlaylist(meta,null,true);
        if (request!==detailRequest) return;
        if (!data.tracks.length || (data.partial && data.tracks.length<state.tracks.length)) throw Error('incomplete');
        display(data.tracks,false,data.partial,data.total);
      } catch {
        if (request===detailRequest) toast('刷新失败，已保留当前列表');
      } finally {
        if (request===detailRequest) {
          refresh.disabled=false;
          refresh.removeAttribute('aria-busy');
        }
      }
    };
  } catch {
    if (request===detailRequest) retryRows(ul,'暂时无法打开歌单',()=>openPublicPlaylist(meta));
  }
}
function playPublicList(state,index,single=false,open=false) {
  if (!state?.tracks.length) return;
  if (single) return selectPhoneTrack(state.tracks,index,open,closePlDetailSheet);
  startQueue(state.tracks,index,true);
  state.started=queue;
}

function closePlDetailSheet() {
  songSelection.cancel();
  stopTrackList($('#plDetailList'));
  ++detailRequest;
  $('#plTrackFind').oninput=$('#plDetailRefreshBtn').onclick=null;
  $('#plTrackFind').blur();
  $('#plDetailSheet').setAttribute('inert','');
  $('#plDetailSheet').classList.remove('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'true');
}
$('#plDetailCloseBtn').onclick = closePlDetailSheet;
$('#plDetailBackdrop').onclick = closePlDetailSheet;
$('#plDetailPlayAllBtn').onclick = () => playPublicList(activePlazaData,0);
$('#plDetailSaveBtn').onclick = () => {
  if (!activePlazaData || !activePlazaData.tracks.length) return;
  const id = 'pl_imp_' + Date.now();
  store.playlists.push({ id, name: activePlazaData.name, kind: 'imported', system: false, tracks: activePlazaData.tracks.map(t => ({ ...t, _alts: undefined })) });
  saveStore(); updateMineHeroStats();
  $('#plDetailSaveBtn').disabled = true;
  toast(`已收藏「${activePlazaData.name}」到我的歌单`);
};

// Song results are inline. Playlist results share the public catalogue and all its filters.
function clearSearch(refresh = true) {
  $('#mobSongMoreBtn').hidden = true;
  const hadQuery = Boolean(playlistQuery);
  const hadResults = hadQuery || !$('#searchResultsArea').hidden;
  ++songRequest;
  ++playlistRequest;
  playlistQuery = '';
  $('#searchInput').value = '';
  $('#searchClearBtn').hidden = true;
  $('#discoverHomeArea').hidden = false;
  $('#searchResultsArea').hidden = true;
  $('#mobPlazaQuery').hidden = true;
  if (hadQuery) mobPlazaItems = [];
  if (refresh && hadResults) selectDiscoverSection(returnSection, hadQuery);
  else renderSearchHistory();
}

function renderSearchHistory() {
  const wrap = $('#searchHistWrap');
  const box = $('#searchHistChips');
  if (!wrap || !box) return;
  if (!store.searchHist.length || playlistQuery || $('#discoverHomeArea').hidden || $('#searchForm').hidden || document.activeElement !== $('#searchInput')) { wrap.hidden = true; return; }
  wrap.hidden = false;
  box.innerHTML = store.searchHist.map(q => `<button type="button" class="hist-chip">${esc(q)}</button>`).join('');
  box.querySelectorAll('.hist-chip').forEach(b => {
    b.onclick = () => {
      $('#searchInput').value = b.textContent;
      $('#searchClearBtn').hidden = false;
      runSearch();
    };
  });
}
if ($('#clearHistBtn')) $('#clearHistBtn').onclick = () => { store.searchHist = []; saveStore(); renderSearchHistory(); };

$('#searchInput').addEventListener('focus', renderSearchHistory);
$('#searchInput').addEventListener('blur', () => {
  setTimeout(() => {
    if (!$('#searchHistWrap').contains(document.activeElement)) renderSearchHistory();
  }, 150);
});
$('#searchInput').addEventListener('input', () => {
  const value = $('#searchInput').value;
  $('#searchClearBtn').hidden = !value;
  if (!value && (playlistQuery || !$('#searchResultsArea').hidden)) clearSearch();
});
$('#searchClearBtn').onclick = () => { clearSearch(); $('#searchInput').focus(); };
function leaveSearch() {
  const target = searchOrigin;
  $('#searchInput').blur();
  if (target) {
    clearSearch(false);
    switchTab(target);
    selectDiscoverSection('rec');
  } else clearSearch();
}
$('#searchBackExploreBtn').onclick = $('#mobPlazaQueryBack').onclick = leaveSearch;
function setSearchScope(scope) {
  searchScope = scope === 'playlists' ? 'playlists' : 'songs';
  const field = $('#searchInput');
  field.placeholder = searchScope === 'songs' ? '搜索歌曲或歌手' : '搜索公开歌单';
  field.setAttribute('aria-label', searchScope === 'songs' ? '搜索歌曲或歌手' : '搜索公开歌单');
}
const sourceHub=window.AttuneHub;
const hubSheet=$('#hubSheet');
const hubMulti=$('#hubMulti'), hubFilter=$('#hubFilter');
let picking=null;
function inScope(mode,key) { return Array.isArray(mode) ? mode.includes(key) : mode===key; }
function syncPicking() {
  $('#hubAll').textContent=picking ? '恢复全网' : searchMode==='all' ? '全网 ✓' : '恢复全网';
  $('#hubAll').classList.toggle('primary',!picking && searchMode==='all');
  hubMulti.setAttribute('aria-pressed',String(!!picking));
  hubMulti.disabled=picking?.size===0;
  hubMulti.textContent=picking ? '应用 · '+picking.size : '多选';
  for (const b of $$('#hubGroups [data-hub-key]')) {
    b.setAttribute('aria-pressed',String(picking ? picking.has(b.dataset.hubKey) : inScope(searchMode,b.dataset.hubKey)));
  }
}
hubFilter.oninput=()=>{
  const q=hubFilter.value.trim().toLowerCase();
  for (const section of $$('#hubGroups section')) {
    let count=0;
    for (const b of section.querySelectorAll('[data-hub-key]')) {
      const s=sourceHub.byKey.get(b.dataset.hubKey);
      b.hidden=![s.label,s.id,s.key].join(' ').toLowerCase().includes(q);
      if (!b.hidden) count++;
    }
    section.hidden=!count;
  }
  $('#hubGroups').scrollTop=0;
};
hubMulti.onclick=()=>{
  if (!picking) {
    picking=new Set(searchMode==='all' ? [] : [].concat(searchMode));
    syncPicking();
    return;
  }
  if (picking.size) chooseDirectory(picking.size===sourceHub.native.size ? 'all' :
    picking.size===1 ? [...picking][0] : [...picking]);
};
function chooseDirectory(mode) {
  searchMode=mode;
  syncFilter('#searchSourceTabs','src',mode);
  $('#hubMenu').classList.toggle('active',mode!=='all');
  $('#hubMenu span').textContent=mode==='all' ? '来源 '+sourceHub.catalogue.length :
    Array.isArray(mode) ? '已选 '+mode.length : sourceHub.byKey.get(mode)?.label;
  if (hubSheet.open) hubSheet.close();
  const q=$('#searchInput').value.trim();
  if (q) runSearch();
}
const providerKeys=window.AttunePhoneCatalogues;
const authPanel=$('#hubAuth'), authField=$('#hubCredential'), authChoice=$('#hubAccount');
for (const [key,text] of Object.entries(providerKeys.fields)) authChoice.add(new Option(text,key));
function updateDirectory(key) {
  const button=$('#hubGroups [data-hub-key="'+key+'"]');
  if (!button) return;
  const status=sourceHub.needsGrant(key) ? '需授权' :
    sourceHub.states.get(key) || (providerKeys.authorized(key) ? '已设置' : '');
  button.querySelector('small').textContent=status;
}
window.addEventListener('attune-source-status',event=>{
  if (hubSheet.open && sourceHub.native.has(event.detail)) updateDirectory(event.detail);
});
function showAccess(show,key) {
  authField.value='';
  if (key) authChoice.value=key;
  authPanel.hidden=!show;
  $('#hubGroups').hidden=show;
  hubMulti.hidden=hubFilter.hidden=show;
  $('#hubConnect').setAttribute('aria-expanded',String(show));
  $('#hubConnect').textContent=show ? '返回来源' : '平台授权';
  if (!show) return;
  const label=providerKeys.fields[authChoice.value];
  authField.setAttribute('aria-label', label);
  authField.placeholder=label;
  $('#hubNotice').textContent='只发给所选平台，仅本次运行有效。请勿输入密码或客户端密钥。';
  $('#hubRemove').disabled=!providerKeys.authorized(authChoice.value);
}
authChoice.onchange=()=>showAccess(true);
function grantAccess(value) {
  const key=authChoice.value;
  authField.value='';
  if (!providerKeys.grant(key,value)) {
    $('#hubNotice').textContent='格式不正确，请检查授权信息。';
    return;
  }
  songSelection.cancel();
  phoneChecks.reset();
  E.resetPhoneSearch();
  showAccess(false);
  for (const row of sourceHub.catalogue) updateDirectory(row.key);
}
authPanel.onsubmit=event=>{
  event.preventDefault();
  if (authField.value.trim()) grantAccess(authField.value.trim());
  else authField.focus();
};
$('#hubRemove').onclick=()=>grantAccess('');
hubSheet.addEventListener('close',()=>showAccess(false));
function openDirectories() {
  picking=null;
  hubFilter.value='';
  const count=sourceHub.native.size;
  $('#hubHeading').textContent='搜索来源';
  $('#hubHint').textContent='手机独立检索 · '+count+' 个来源。目录用于查找同名版本，能否完整播放取决于平台授权和网络。';
  showAccess(false);
  const groups=$('#hubGroups');
  groups.replaceChildren();
  const categories=[
    ['音频候选','逐首核验，优先匹配所选音质',s=>sourceHub.core.includes(s.key) || sourceHub.direct.includes(s.key)],
    ['国内目录','按歌名找可播版本',s=>sourceHub.directories.includes(s.key) && s.group.startsWith('cn_')],
    ['海外目录','部分平台需要授权',s=>sourceHub.directories.includes(s.key) && s.group==='global'],
    ['播客与有声读物','目录搜索',s=>sourceHub.directories.includes(s.key) && s.group==='audio'],
  ];
  for (const [name,desc,match] of categories) {
    const items=sourceHub.catalogue.filter(match);
    if (!items.length) continue;
    const section=document.createElement('section');
    section.innerHTML='<h4>'+esc(name)+' · '+items.length+' <small>'+esc(desc)+'</small></h4><div></div>';
    groups.append(section);
    for (const item of items) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=item.label.replace(/\s*·\s*目录$/,'');
      button.append(document.createElement('small'));
      button.dataset.hubKey=item.key;
      button.onclick=()=>{
        if (sourceHub.needsGrant(item.key)) return showAccess(true,item.key);
        if (!picking) return chooseDirectory(item.key);
        if (picking.has(item.key)) picking.delete(item.key);
        else picking.add(item.key);
        syncPicking();
      };
      section.lastElementChild.append(button);
      updateDirectory(item.key);
    }
  }
  syncPicking();
  hubSheet.showModal();
  groups.scrollTop=0;
  groups.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
$('#hubMenu span').textContent='来源 '+sourceHub.catalogue.length;
$('#hubMenu').onclick=openDirectories;
$('#hubAll').onclick=()=>chooseDirectory('all');
$('#hubClose').onclick=()=>hubSheet.close();
$('#hubConnect').onclick=()=>showAccess(authPanel.hidden);
hubSheet.onclick=event=>{
  if (event.target===hubSheet && event.clientY<hubSheet.getBoundingClientRect().top) hubSheet.close();
};
$$('#searchSourceTabs [data-src]').forEach(p=>{p.onclick=()=>chooseDirectory(p.dataset.src || 'all');});

// Manual source pairing is optional and short-lived. Neither a playlist
// merge nor a transport handoff should ever turn it on.
async function federatedSearch(q,mode,onBatch,page=1) {
  const ids=mode==='all' ? [] : [].concat(mode).map(k=>sourceHub.byKey.get(k)?.id).filter(Boolean);
  const native=mode==='all' || [].concat(mode).some(k=>sourceHub.native.has(k));
  const link=desktopSession();
  const remote=page===1 && link?.sources?.some(id=>mode==='all' || ids.includes(id));
  if (!remote) {
    if (native) return E.unifiedSearch(q,mode,onBatch,page);
    return [];
  }
  let phone=[],desktop=[];
  const combined=()=>E.mergeCatalogues(q,phone,link===desktopSession() ? desktop : []);
  const fromPhone=rows=>{phone=rows;onBatch?.(combined());};
  const fromDesk=rows=>{desktop=rows;onBatch?.(combined());};
  const [local,other]=await Promise.allSettled([
    native ? E.unifiedSearch(q,mode,fromPhone,page) : [],
    linkedSearch(q,ids.length>1 ? ids : ids[0] || '',page,fromDesk),
  ]);
  if (other.status==='fulfilled') desktop=other.value;
  if (local.status==='fulfilled') phone=local.value;
  else if (!desktop.length) throw local.reason;
  return combined();
}

const phoneChecks=AttunePlayback.checks({
  rows:phoneSearchRows,resolve:checkPhoneTrack,render:renderSearchList,tier:()=>mobPlayQual,
  ready:()=>!mediaOperation && !stallTimer && (activeAudio.paused || activeAudio.readyState>=3),
});
function getVisibleSearch() {
  return phoneChecks.visible(phoneSearchRows());
}
function phoneSearchRows() {
  const rows=showPreviews ? searchRaw : searchRaw.filter(t=>!t.is_preview);
  if (!onlyLossless) return rows;
  const tagged=t=>t.lossless || ['hires','lossless'].includes(t.quality_tier);
  return rows.flatMap(t=>{
    if (tagged(t)) return [t];
    const match=t._alts?.find(alt=>tagged(alt) && (showPreviews || !alt.is_preview));
    return match ? [{...match,_alts:t._alts}] : [];
  });
}
function renderSearchList() {
  $('#searchLossless').setAttribute('aria-pressed',String(onlyLossless));
  const pvCount = searchRaw.filter(t => t.is_preview).length;
  const pvBtn = $('#togglePreviewBtn');
  if (pvCount > 0 && !phoneChecks.active) {
    pvBtn.hidden = false;
    pvBtn.textContent = showPreviews ? `隐藏 ${pvCount} 首片段` : `已折叠 ${pvCount} 首彩铃`;
  } else { pvBtn.hidden = true; }
  const list = getVisibleSearch();
  phoneChecks.update();
  $('#searchCountTag').textContent = phoneChecks.active ? phoneChecks.message() : '共 '+list.length+' 首';
  $('#searchPlayAllBtn').disabled = !list.length;
  const ul = $('#searchList');
  if (!list.length) {
    stopTrackList(ul);
    ul.innerHTML='<li class="empty-box"></li>';
    ul.firstChild.textContent=phoneChecks.active ? phoneChecks.empty() : onlyLossless && searchRaw.length ? '暂未找到标注无损的版本，点「仅无损」查看全部' : '未找到匹配歌曲，可切换到「歌单」试试';
    return;
  }
  showTrackList(ul,list,(i,open)=>selectPhoneTrack(list,i,open),false,true);
}
$('#togglePreviewBtn').onclick = () => { previewChoice=showPreviews=!showPreviews; renderSearchList(); };
$('#searchLossless').onclick = () => { phoneChecks.reset();onlyLossless=!onlyLossless;renderSearchList(); };
$('#searchPlayAllBtn').onclick = () => {
  const list = getVisibleSearch();
  if (list.length) startQueue(list, 0, true);
};

function searchLibrary(query, mode='all') {
  const selected=[].concat(mode).map(key=>sourceHub.byKey.get(key)).filter(Boolean);
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const items = new Map();
  const add = t => {
    if (!t.song_name) return;
    if (selected.length && !selected.some(s=>t.source_id===s.id || t.source===s.key ||
      s.key==='soda' && t.source==='soda_import' || s.key==='netease' && t.source==='netease_direct')) return;
    const text = [t.song_name, t.singers, t.album].join(' ').toLowerCase();
    if (tokens.every(token => text.includes(token)) && !items.has(trackKey(t))) items.set(trackKey(t), t);
  };
  for (const t of store.downloads) add(t);
  for (const list of store.playlists) for (const t of list.tracks || []) add(t);
  for (const t of store.history) add(t);
  return [...items.values()];
}

const mobileSongMore = $('#mobSongMoreBtn');
let mobileSongPage = 0, mobileSongKeyword = '';
AttuneSearchFlow.bindMore($('#viewDiscover'), mobileSongMore);
mobileSongMore.onclick = async () => {
  if (mobileSongMore.disabled || mobileSongMore.hidden || !mobileSongKeyword) return;
  const request = songRequest;
  delete mobileSongMore.dataset.retry;
  mobileSongMore.disabled = true;
  mobileSongMore.textContent = '正在加载…';
  try {
    const page = mobileSongPage + 1;
    const batch = await federatedSearch(mobileSongKeyword, searchMode, null, page);
    if (request !== songRequest) return;
    const known = new Set(searchRaw.map(trackKey));
    const fresh = batch.filter(t=>{
      const key = trackKey(t);
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    mobileSongPage = page;
    searchRaw.push(...fresh);
    if (fresh.length) renderSearchList();
    mobileSongMore.hidden = !fresh.length || page >= 30;
    mobileSongMore.textContent = '加载更多歌曲';
  } catch {
    if (request !== songRequest) return;
    mobileSongMore.dataset.retry = 'true';
    mobileSongMore.textContent = '重试加载更多';
  } finally {
    if (request === songRequest) mobileSongMore.disabled = false;
  }
};

// Downloads still work offline. A saved catalogue card, however, must
// not hide a playable result, its alternate IDs or a longer studio edition.
function catalogueMatch(row,results) {
  // An untimed suggestion or the imported edit can arrive before a verified
  // full studio entry. Never let that first hit mask the restored duration.
  let compatible=-1;
  for (let i=0;i<results.length;i++) {
    const hit=results[i];
    if (hit.is_preview || !E.sameCatalogueRecording(row,hit)) continue;
    if (!E.sameRecording(row,hit)) return i;
    if (compatible<0) compatible=i;
  }
  return compatible;
}
function joinSearchRows(library,results) {
  if (!results.length) return library.slice();
  const saved=[], unmatched=[];
  const used=new Set();
  for (const row of library) {
    const index=catalogueMatch(row,results);
    if (row.localUri || index<0) {
      (row.localUri ? saved : unmatched).push(row);
      if (row.localUri && index>=0) used.add(index);
    } else if (!used.has(index)) {
      used.add(index);
      const hit=results[index];
      // Preserve a local provider as a fallback for the same cut only.
      const extras=!row._syncTitle && E.sameRecording(row,hit) ? [row,...(row._alts || [])] : [];
      const variants=[...(hit._alts || [hit])];
      for (const other of extras) {
        if (other._syncTitle || !other.id || variants.some(t=>t.id===other.id)) continue;
        const {_alts,...alt}=other;
        variants.push(alt);
      }
      saved.push({...hit,_alts:variants});
    }
  }
  return [...saved,...results.filter((_,i)=>!used.has(i)),...unmatched];
}

async function runSongSearch(q) {
  songSelection.cancel();
  phoneChecks.reset();
  mobileSongPage = 1;
  mobileSongKeyword = q;
  mobileSongMore.hidden = true;
  mobileSongMore.disabled = false;
  mobileSongMore.textContent = '加载更多歌曲';
  delete mobileSongMore.dataset.retry;
  const request = ++songRequest;
  const mode = searchMode;
  searchRaw = [];
  showPreviews = false;
  $('#searchCountTag').textContent = '';
  $('#searchPlayAllBtn').disabled = true;
  $('#togglePreviewBtn').hidden = true;
  previewChoice=null;
  const library = searchLibrary(q,mode);
  const display = (results, loading) => {
    if (request !== songRequest) return;
    searchRaw = joinSearchRows(library,results);
    if (loading && !searchRaw.length) return;
    showPreviews = previewChoice ?? (searchRaw.length > 0 && !searchRaw.some(t => !t.is_preview));
    renderSearchList();
    if (loading && !phoneChecks.active) $('#searchCountTag').textContent += ' · 继续搜索中';
    if (!loading && mode==='soda' && !searchRaw.length) {
      $('#searchList').innerHTML='<li class="empty-box">可从「发现 → 歌单 → 汽水 / 抖音」浏览，或导入公开分享链接。</li>';
    } else if (!loading && !searchRaw.length && mode!=='all' && sourceHub.needsGrant(mode)) {
      $('#searchList').innerHTML='<li class="empty-box"><button type="button" class="text-link-sm">设置平台授权</button></li>';
      $('#searchList button').onclick=()=>{ openDirectories(); showAccess(true,mode); };
    }
  };
  if (navigator.onLine===false && library.length) { display([], false); return; }
  loadingRows($('#searchList'),'正在搜索歌曲');
  display([], true);
  let pendingFrame = 0;
  try {
    const rows = await federatedSearch(q, mode, partial => {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = requestAnimationFrame(() => display(partial, true));
    });
    cancelAnimationFrame(pendingFrame);
    display(rows, false);
    if (request === songRequest) mobileSongMore.hidden = !rows.length || mode!=='all' && ![].concat(mode).some(k=>sourceHub.native.has(k));
  } catch {
    cancelAnimationFrame(pendingFrame);
    if (request !== songRequest) return;
    if (library.length || mode==='soda' || sourceHub.needsGrant(mode)) display([], false);
    else retryRows($('#searchList'),'暂时无法取得搜索结果',()=>runSongSearch(q));
  }
}

function runSearch() {
  const q = $('#searchInput').value.trim();
  if (!q) { clearSearch(); return; }
  $('#searchInput').blur();
  if (AttuneSearchFlow.playlistLinks(q).length) {
    openLinkImport(q);
    return;
  }
  $('#searchClearBtn').hidden = false;
  $('#viewDiscover').scrollTop = 0;
  store.searchHist = [q, ...store.searchHist.filter(x => x !== q)].slice(0, 12);
  saveStore();
  const playlists = searchScope === 'playlists';
  if (!playlistQuery && $('#searchResultsArea').hidden) returnSection = discoverSection;
  $('#discoverHomeArea').hidden = !playlists;
  $('#searchResultsArea').hidden = playlists;
  if (playlists) {
    ++songRequest;
    playlistQuery = q;
    mobPlazaCat = '全部精选';
    expandCategories(false);
    selectDiscoverSection('plaza', true);
  } else {
    ++playlistRequest;
    playlistQuery = '';
    mobPlazaItems = [];
    selectDiscoverSection('songs');
    runSongSearch(q);
  }
  renderSearchHistory();
}
$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch(); });

// ---------------- ENTRY 3: 我的 (Duration Analytics + Playlists Directory + Library) ----------------
function updateMineHeroStats() {
  const totalSec = Math.max(0, Math.floor(store.listenSeconds || 0));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if ($('#mineListenHours')) $('#mineListenHours').textContent = String(hrs);
  if ($('#mineListenMins')) $('#mineListenMins').textContent = String(mins);
  const favCnt = favPlaylist().tracks.length;
  const customCnt = store.playlists.filter(p => !p.system).length;
  const dlCnt = store.downloads.length;
  if ($('#mineSummaryStats')) {
    $('#mineSummaryStats').textContent = `${favCnt} 首收藏 · ${customCnt + 1} 个歌单 · ${dlCnt} 首${IOS ? '本地' : '下载'}`;
  }
  const mosaic = $('#mineMosaic');
  if (mosaic) {
    const covers = [...favPlaylist().tracks, ...store.history]
      .map(t => t && t.cover_url).filter(Boolean);
    const uniq = [...new Set(covers)].slice(0, 8);
    while (uniq.length < 8) uniq.push(`./radios/${['chinese_classic', 'cantonese', 'night_chill', 'global_pop'][uniq.length % 4]}.jpg`);
    mosaic.innerHTML = uniq.map(u => mobCoverImage(u, true)).join('');
  }
}

function openListeningAnalytics() {
  const totalSec = Math.max(0, Math.floor(store.listenSeconds || 0));
  const hrs = (totalSec / 3600).toFixed(1);
  const artistMap = { ...(store.artistStats || {}) };
  for (const t of [...favPlaylist().tracks, ...store.history]) {
    const a = String((t && t.singers) || '').split(/[\/、,&]/)[0].trim();
    if (a && a !== '未知艺人') artistMap[a] = (artistMap[a] || 0) + 1;
  }
  const topArtists = Object.entries(artistMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxA = Math.max(1, ...(topArtists.map(x => x[1])));

  const periods = [
    { key: '清晨 (05-09)', sum: [5,6,7,8].reduce((s, h) => s + (store.hourStats[h] || 0), 0) },
    { key: '白昼 (09-17)', sum: [9,10,11,12,13,14,15,16].reduce((s, h) => s + (store.hourStats[h] || 0), 0) },
    { key: '傍晚 (17-21)', sum: [17,18,19,20].reduce((s, h) => s + (store.hourStats[h] || 0), 0) },
    { key: '深夜 (21-05)', sum: [21,22,23,0,1,2,3,4].reduce((s, h) => s + (store.hourStats[h] || 0), 0) },
  ];
  const maxP = Math.max(1, ...periods.map(p => p.sum));

  $('#analyticsBody').innerHTML = `
    <div class="ana-stats">
      <div class="ana-stat"><b>${hrs}h</b><span>累计聆听</span></div>
      <div class="ana-stat"><b>${favPlaylist().tracks.length}</b><span>红心收藏</span></div>
      <div class="ana-stat"><b>${store.history.length}</b><span>最近听过</span></div>
    </div>
    <div>
      <strong style="font-size:13.5px">偏爱歌手排行</strong>
      ${topArtists.length ? topArtists.map(([name, cnt]) => `
        <div class="ana-bar-row">
          <span class="ana-bar-lbl">${esc(name)}</span>
          <div class="ana-bar-trk"><i style="width:${Math.round(cnt / maxA * 100)}%"></i></div>
          <span class="muted-sm">${cnt}</span>
        </div>`).join('') : '<div class="muted-sm" style="margin-top:6px">多听几首歌后这里将自动生成你的歌手画像</div>'}
    </div>
    <div>
      <strong style="font-size:13.5px">听歌活跃时段</strong>
      ${periods.map(p => `
        <div class="ana-bar-row">
          <span class="ana-bar-lbl">${esc(p.key)}</span>
          <div class="ana-bar-trk"><i style="width:${Math.max(6, Math.round(p.sum / maxP * 100))}%"></i></div>
        </div>`).join('')}
    </div>`;
  $('#analyticsModal').hidden = false;
}
$('#openAnalyticsCard').onclick = openListeningAnalytics;
$('#analyticsCloseBtn').onclick = () => { $('#analyticsModal').hidden = true; };
$('#analyticsBg').onclick = () => { $('#analyticsModal').hidden = true; };

function indexIOSMusic(items) {
  const files=new Map(), tracks=[];
  for (const item of items) {
    if (!/^[a-f0-9]{64}$/.test(item?.key) || !item.title || !(item.seconds>0)) continue;
    try {
      const ref=new URL(item.file);
      if (ref.protocol!=='file:' || ref.host || ref.search || ref.hash ||
          !/\/Documents\/Music\/[^/\\]+\.(mp3|m4a|aac|wav|flac|aif|aiff|caf)$/i.test(decodeURIComponent(ref.pathname))) continue;
      const localUri='attune-ios:'+item.key;
      if (files.has(localUri)) continue;
      files.set(localUri,window.Capacitor.convertFileSrc(ref.href));
      tracks.push({id:'ios-'+item.key,localUri,source:'local',sourceLabel:'本地',
        song_name:item.title,singers:item.artist||'本地音乐',album:item.album||'',duration_sec:item.seconds});
    } catch { /* Skip invalid documents without dropping the other files. */ }
  }
  iosFiles=files;
  const changed=JSON.stringify(store.downloads)!==JSON.stringify(tracks);
  store.downloads=tracks;
  if (changed) {
    saveStore();
    updateMineHeroStats();
    syncDlUI();
    if (activeTab==='library' && activeLibTab==='downloads') renderLibrary();
  }
}

async function refreshIOSMusic(pick=false) {
  if (!IOS?.listMusic || iosImporting) return iosScan?.catch(()=>{});
  if (iosScan && !pick) return iosScan.catch(()=>{});
  const status=$('#iosLibraryStatus'), button=$('#iosImport');
  const hint='可多选，副本保存在「知音 → Music」';
  iosImporting=pick;
  button.disabled=pick;
  status.textContent=pick ? '请选择本机或 iCloud 云盘上的音频' : '正在读取本机音乐…';
  const pending=Promise.resolve().then(()=>pick ? IOS.importMusic() : IOS.listMusic());
  iosScan=pending;
  try {
    const result=await pending;
    if (iosScan!==pending) return;
    if (result.cancelled) { status.textContent=hint; return; }
    if (!Array.isArray(result.tracks)) throw new Error('未能读取本机音乐');
    indexIOSMusic(result.tracks);
    const skipped=result.skipped ? ` · 跳过 ${result.skipped} 个重复或无法读取的文件` : '';
    status.textContent=pick ? `已导入 ${result.added} 首${skipped}` : hint;
  } catch {
    status.textContent='无法读取文件，请检查本机空间或稍后重试';
  } finally {
    if (iosScan===pending) { iosScan=null; iosImporting=button.disabled=false; }
  }
}
if (IOS) {
  $('#iosHelp').hidden=false;
  $('#iosInstallGuide').onclick=()=>openIOSGuide(APP_VERSION);
  $('.mix-setting small').textContent='系统通知音频中断时暂停，允许恢复后继续。';
  if (IOS.listMusic && IOS.importMusic) {
    $('#libTabs [data-lib="downloads"]').textContent='本地';
    $('#iosImport').onclick=()=>refreshIOSMusic(true);
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden && activeTab==='library' && activeLibTab==='downloads') refreshIOSMusic();
    });
  }
}

function switchLibTab(tab) {
  const order = $$('#libTabs [data-lib]').map(b=>b.dataset.lib);
  const previous = activeLibTab;
  if (previous==='playlists' && !openedCustomPlId && tab!==previous) playlistScroll=$('#viewLibrary').scrollTop;
  activeLibTab = tab || 'playlists';
  openedCustomPlId = '';
  $$('#libTabs [data-lib]').forEach(b => b.classList.toggle('active', b.dataset.lib === activeLibTab));
  renderLibrary();
  if (activeLibTab==='downloads' && IOS) refreshIOSMusic();
  if (activeLibTab==='playlists') $('#viewLibrary').scrollTop=playlistScroll;
  else if (previous!==activeLibTab) $('#viewLibrary').scrollTop=0;
  const panel = activeLibTab==='playlists' ? '#libPlaylistsView' : activeLibTab==='journal' ? '#commentLibrary' : '#libTracksView';
  if (previous!==activeLibTab) enterPage($(panel),Math.sign(order.indexOf(activeLibTab)-order.indexOf(previous)));
}
$$('#libTabs [data-lib]').forEach(b => { b.onclick = () => switchLibTab(b.dataset.lib); });

function renderLibrary() {
  closePlaylistSwipe();
  $$('#libTabs [data-lib]').forEach(b => b.classList.toggle('active', b.dataset.lib === activeLibTab));
  const plView = $('#libPlaylistsView');
  const trView = $('#libTracksView');
  const ul = $('#libTrackList');
  stopTrackList(ul);
  $('#iosLibrary').hidden=activeLibTab!=='downloads' || !IOS?.importMusic;
  $('#libTrackFindRow').hidden=true;
  $('#libTrackFind').oninput=null;
  const jBox = $('#commentLibrary');
  const clearBtn = $('#libClearHistBtn');
  if (clearBtn) clearBtn.hidden = true;
  jBox.hidden = activeLibTab !== 'journal';
  $('#libHeaderCard').hidden = !jBox.hidden;
  if (jBox.hidden) CommentLibrary.hide();
  if (ul) ul.hidden = false;

  if (activeLibTab === 'playlists' && !openedCustomPlId) {
    plView.hidden = false;
    trView.hidden = true;
    const customPls = store.playlists.filter(p => !p.system);
    const fav = favPlaylist();
    if ($('#minePlCountLbl')) $('#minePlCountLbl').textContent = `我的歌单 (${customPls.length + 1})`;
    const box = $('#myPlaylistsList');
    const favCov = (fav.tracks[0] && fav.tracks[0].cover_url) || './radios/chinese_classic.jpg';

    let html = `
      <div class="soda-pl-row" data-open-pl="favorites">
        <div class="spr-cov">
          ${mobCoverImage(favCov)}
          <span class="spr-heart-badge"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg></span>
        </div>
        <div class="spr-info">
          <strong>我喜欢的音乐</strong>
          <small>收藏 · ${fav.tracks.length} 首</small>
        </div>
      </div>`;

    customPls.forEach(p => {
      const cov = p.tracks && p.tracks[0] && p.tracks[0].cover_url;
      const kindLbl = p.kind === 'imported' || String(p.id).startsWith('pl_imp_') ? '导入歌单' : '自建歌单';
      html += `
        <div class="soda-pl-row" data-open-pl="${esc(p.id)}">
          <div class="spr-cov">${mobCoverImage(cov)}</div>
          <div class="spr-info">
            <strong>${esc(p.name)}</strong>
            <small>${kindLbl} · ${(p.tracks || []).length} 首</small>
          </div>
          <button type="button" class="spr-del" aria-label="删除歌单「${esc(p.name)}」" data-del-pl="${esc(p.id)}">删除</button>
        </div>`;
    });

    const histCov = (store.history[0] && store.history[0].cover_url) || './radios/night_chill.jpg';
    html += `
      <div class="soda-pl-row" data-jump-lib="history">
        <div class="spr-cov">${mobCoverImage(histCov)}</div>
        <div class="spr-info">
          <strong>最近播放记录</strong>
          <small>历史 · ${store.history.length} 首</small>
        </div>
      </div>`;

    box.innerHTML = html;
    box.querySelectorAll('.soda-pl-row').forEach(row=>{
      const link=row.querySelector('.spr-info');
      link.tabIndex=0;
      link.setAttribute('role','button');
      link.onkeydown=e=>{
        if (e.key==='Enter'||e.key===' ') { e.preventDefault(); row.click(); }
      };
    });
    box.querySelectorAll('[data-open-pl]').forEach(row => {
      row.onclick = (e) => {
        if (e.target.closest('[data-del-pl]')) return;
        const pid = row.dataset.openPl;
        if (pid === 'favorites') switchLibTab('favorites');
        else {
          playlistScroll=$('#viewLibrary').scrollTop;
          openedCustomPlId=pid;
          renderLibrary();
          $('#viewLibrary').scrollTop=0;
          enterPage($('#libTracksView'),1);
        }
      };
    });
    box.querySelectorAll('[data-del-pl]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const pl = store.playlists.find(x => x.id === btn.dataset.delPl);
        if (!pl || !confirm('删除歌单「'+pl.name+'」？已下载的歌曲会保留。')) return;
        store.playlists = store.playlists.filter(x => x.id !== pl.id);
        saveStore(); updateMineHeroStats(); renderLibrary();
        toast(`已删除歌单「${pl.name}」`);
      };
    });
    const histJump = box.querySelector('[data-jump-lib="history"]');
    if (histJump) histJump.onclick = () => switchLibTab('history');
    return;
  }

  plView.hidden = true;
  trView.hidden = false;

  if (activeLibTab === 'journal') {
    ul.hidden = true;
    CommentLibrary.show();
    return;
  }

  $('#libPlayAllBtn').hidden = false;
  let tracks = [];
  if (activeLibTab === 'playlists' && openedCustomPlId) {
    const pl = store.playlists.find(x => x.id === openedCustomPlId);
    if (!pl) { openedCustomPlId = ''; renderLibrary(); return; }
    $('#libBackToPlsBtn').hidden = false;
    $('#libActiveTitle').textContent = pl.name;
    tracks = pl.tracks || [];
  } else if (activeLibTab === 'favorites') {
    $('#libBackToPlsBtn').hidden = true;
    $('#libActiveTitle').textContent = '我喜欢的音乐';
    tracks = favPlaylist().tracks || [];
  } else if (activeLibTab === 'downloads') {
    $('#libBackToPlsBtn').hidden = true;
    $('#libActiveTitle').textContent = IOS?.listMusic ? '本地音乐' : '已下载到本地';
    tracks = store.downloads || [];
  } else if (activeLibTab === 'history') {
    $('#libBackToPlsBtn').hidden = true;
    $('#libActiveTitle').textContent = '最近播放';
    tracks = store.history || [];
    if (clearBtn) clearBtn.hidden = tracks.length === 0;
  }

  $('#libPlayAllBtn').disabled = !tracks.length;
  $('#libActiveMeta').textContent = `${tracks.length} 首曲目`;
  ul.innerHTML = '';
  if (!tracks.length) {
    ul.innerHTML = `<li class="empty-box">当前列表还没有歌曲</li>`;
    $('#libPlayAllBtn').onclick = () => toast('列表暂无歌曲');
    return;
  }
  const play=(idx,open)=>selectPhoneTrack(tracks,idx,open);
  if (tracks.length>8 || $('#libTrackFind').value) searchableTracks(ul,$('#libTrackFind'),tracks,play,activeLibTab+':'+openedCustomPlId);
  else showTrackList(ul,tracks,play);
  $('#libPlayAllBtn').onclick = () => { startQueue(tracks, 0, true); };
}

function returnToPlaylists() {
  openedCustomPlId='';
  renderLibrary();
  $('#viewLibrary').scrollTop=playlistScroll;
  enterPage($('#libPlaylistsView'),-1);
}
$('#libBackToPlsBtn').onclick = returnToPlaylists;
if ($('#libClearHistBtn')) {
  $('#libClearHistBtn').onclick = () => {
    if (!store.history.length || !confirm('清空最近播放记录？')) return;
    store.history = []; saveStore(); updateMineHeroStats(); renderLibrary(); toast('已清空播放历史');
  };
}

// Create & Import Playlist Modals
function openNewPlModal(keep = false) {
  $('#newPlSelector').hidden = Boolean(pendingAddTrack);
  if (!keep) $('#newPlInput').value = '';
  $('#newPlModal').hidden = false;
  $('#newPlInput').focus();
}
$('#newPlBtn').onclick = () => {
  pendingAddTrack = null;
  $('#importPlInput').value = '';
  openNewPlModal();
};
$('#newPlCancelBtn').onclick = () => { $('#newPlModal').hidden = true; };
$('#newPlBg').onclick = () => { $('#newPlModal').hidden = true; };
$('#newPlForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#newPlInput').value.trim();
  if (!name) return;
  const id = 'pl_' + Date.now();
  store.playlists.push({ id, name, kind: 'created', system: false, tracks: pendingAddTrack ? [{ ...pendingAddTrack, _alts: undefined }] : [] });
  pendingAddTrack = null;
  saveStore(); updateMineHeroStats();
  $('#newPlModal').hidden = true;
  if (activeTab === 'library') renderLibrary();
  toast(`已创建歌单「${name}」`);
});

let mobileImport = null;
function openLinkImport(text='') {
  $('#newPlModal').hidden = true;
  $('#importPlModal').hidden = false;
  $('#importPlInput').value = text;
  $('#importPlInput').focus();
}
function closeLinkImport() {
  mobileImport?.abort();
  mobileImport = null;
  $('#importPlModal').hidden = true;
  $('#importPlBtn').disabled = $('#importPlInput').disabled = false;
  $('#importPlBtn').textContent = '立即导入';
}
$('#openImportModalBtn').onclick = () => {
  pendingAddTrack = null;
  $('#newPlInput').value = '';
  openLinkImport();
};
$('#linkFromNewTab').onclick = () => openLinkImport($('#importPlInput').value);
$('#createNewTab').onclick = () => $('#newPlInput').focus();
$('#selectLinkTab').onclick = () => $('#importPlInput').focus();
$('#createFromLinkTab').onclick = () => {
  closeLinkImport();
  openNewPlModal(true);
};
$('#newPlInput').onpaste = event => {
  const text = event.clipboardData?.getData('text') || '';
  if (pendingAddTrack || !AttuneSearchFlow.playlistLinks(text).length) return;
  event.preventDefault();
  openLinkImport(text);
};
$('#importPlCancelBtn').onclick = $('#importPlBg').onclick = closeLinkImport;
$('#importPlForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('#importPlInput').value.trim();
  if (!raw || mobileImport) { if (!raw) toast('请粘贴歌单分享链接'); return; }
  const links = AttuneSearchFlow.playlistLinks(raw);
  const ctrl = mobileImport = new AbortController();
  $('#importPlBtn').disabled = $('#importPlInput').disabled = true;
  try {
    const result = await AttuneSearchFlow.importMany(links.length ? links : [raw],
      link=>E.importAnyPlaylist(link),
      res=>{
        const id = 'pl_imp_' + Date.now() + '_' + store.playlists.length;
        store.playlists.push({id, name:res.name || '导入歌单', kind:'imported', system:false, tracks:res.tracks});
        saveStore();
        updateMineHeroStats();
        if (activeTab==='library') renderLibrary();
        return id;
      },
      (i,n)=>{ $('#importPlBtn').textContent='正在读取 '+i+' / '+n; }, ctrl.signal);
    if (ctrl.signal.aborted) return;
    if (result.failed.length) {
      $('#importPlInput').value = result.failed.join('\n');
      toast(result.saved.length ? '已保存 '+result.saved.length+' 张，保留未成功的链接供重试' : result.message || '读取失败，请确认歌单公开可见');
      return;
    }
    $('#importPlInput').value = '';
    closeLinkImport();
    activeLibTab = 'playlists';
    openedCustomPlId = result.saved.length === 1 ? result.saved[0] : null;
    switchTab('library');
    toast('已导入 '+result.saved.length+' 张歌单');
  } finally {
    if (mobileImport === ctrl) {
      mobileImport = null;
      $('#importPlBtn').disabled = $('#importPlInput').disabled = false;
      $('#importPlBtn').textContent = '立即导入';
    }
  }
});

function openAddToPlModal(t) {
  if (!t) return;
  pendingAddTrack = t;
  $('#addToPlTitle').textContent = t.song_name;
  const dismiss=()=>{ pendingAddTrack=null; $('#addToPlModal').hidden=true; };
  $('#pickNext').onclick=()=>{dismiss();queueNext(t);};
  $('#pickDownload').disabled=!!t.localUri || isDownloaded(t);
  $('#pickDownload').lastChild.textContent=$('#pickDownload').disabled ? '已下载' : '下载';
  $('#pickDownload').onclick=()=>{dismiss();downloadMobileTrack(t);};
  const box = $('#addToPlList');
  box.replaceChildren();
  for (const p of store.playlists) {
    const has=playlistIndex(p,t)>=0;
    const btn=document.createElement('button');
    btn.type='button';
    btn.dataset.pickPl=p.id;
    btn.className='pick-pl-item'+(has ? ' added' : '');
    const label=document.createElement('span'),hint=document.createElement('small');
    label.textContent=p.name;
    hint.textContent=has ? (p.id==='favorites' ? '取消喜欢' : '移出歌单') : (p.id==='favorites' ? '喜欢' : '加入歌单');
    btn.append(label,hint);
    btn.onclick=()=>{ dismiss(); changeMembership(p.id,t,!has); };
    box.appendChild(btn);
  }
  $('#addToPlModal').hidden = false;
}
$('#addToPlCloseBtn').onclick = () => { pendingAddTrack = null; $('#addToPlModal').hidden = true; };
$('#addToPlBg').onclick = () => { pendingAddTrack = null; $('#addToPlModal').hidden = true; };
$('#addToPlNewBtn').onclick = () => { $('#addToPlModal').hidden = true; openNewPlModal(); };

// ---------------- Playback Engine, Vertical Swipe & Quality/Source Switching ----------------
let playSpeed = Number(localStorage.getItem('attune_mob_spd') || 1) || 1;
function applySpeed(s) {
  playSpeed = s; audioDirect.playbackRate = s;
  localStorage.setItem('attune_mob_spd', String(s));
  $$('#speedBtns button').forEach(b => {
    const active = Number(b.dataset.spd) === s;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}
$$('#speedBtns button').forEach(b => { b.onclick = () => { applySpeed(Number(b.dataset.spd)); syncMobPlayQualUI(); toast(`播放倍速：${b.dataset.spd}x`); }; });
applySpeed(playSpeed);

const MOB_PQ_LABELS = { standard: '标准', high: '极高', lossless: '无损', hires: 'Hi-Res', unknown: '待确认' };
let currentStream = null;
let interruptedOnPause = null;
let pendingRecording = null;
let lastQualityChange = '';
let deferredPlaybackStart = null;
let mediaOperation = null;
let selectedSource = null;
let stallTimer = 0, recoveredOnce = false;
function clearStallWatch() {
  clearTimeout(stallTimer);
  stallTimer = 0;
}

function qualityDescription(stream) {
  if (!stream) return '尚未加载音频';
  const parts = [stream.codec?.toUpperCase() || MOB_PQ_LABELS[stream.quality] || '待确认'];
  if (stream.bitDepth) parts.push(stream.bitDepth + ' bit');
  if (stream.sampleRate) parts.push(stream.sampleRate / 1000 + ' kHz');
  if (stream.channels) parts.push(stream.channels === 2 ? '双声道' : stream.channels === 1 ? '单声道' : stream.channels + ' 声道');
  if (stream.bitrate) parts.push((stream.estimated ? '约 ' : '标称 ') + stream.bitrate + ' kbps');
  return parts.join(' · ');
}

function syncMobPlayQualUI() {
  const live = currentStream;
  AttuneComparison.visible(Boolean(live && !live.local));
  const label = live ? MOB_PQ_LABELS[live.quality] || '待确认' : '音质';
  for (const btn of [$('#npPlayQualBtn'), $('#carQualBtn')]) {
    btn.dataset.quality = live?.quality || '';
    btn.classList.toggle('is-hires', live?.verifiedLossless === true);
    btn.textContent = label;
    btn.title = qualityDescription(live);
    btn.setAttribute('aria-label', '播放音质，' + btn.title);
  }
  $('#mobLiveQuality').textContent = live ? qualityDescription(live) : '播放后显示实际音频信息';
  const detail = live?.local ? '本地文件' : live?.observed ? '播放流' : '音源探测';
  const actual = live ? [live.sourceLabel, detail, label, playSpeed + '×'].filter(Boolean).join(' · ') + '。' : '';
  const lower = live && !matchesQuality(live, mobPlayQual) &&
    (!live.quality || live.quality === 'unknown' || Object.keys(MOB_PQ_LABELS).indexOf(live.quality) < Object.keys(MOB_PQ_LABELS).indexOf(mobPlayQual));
  $('#mobQualityHint').textContent = actual + '在线优先' + MOB_PQ_LABELS[mobPlayQual] +
    (lower ? live.quality === 'unknown' ? '，当前规格未确认' : '，当前低于所选档位' : '') +
    (lastQualityChange ? '。' + lastQualityChange : '');
  $$('#mobPlayQualSeg [data-mpq], #mobPlayQualModal [data-pick-pq]').forEach(button => {
    const active = (button.dataset.mpq || button.dataset.pickPq) === mobPlayQual;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function matchesQuality(stream, tier) {
  return stream.quality === tier || (tier === 'lossless' && stream.quality === 'hires');
}

function beginMediaOperation() {
  clearStallWatch();
  mediaOperation?.abort();
  mediaOperation = new AbortController();
  $('#npPlayBtn').classList.add('loading');
  $('#stbCenterBtn').setAttribute('aria-busy', 'true');
  return mediaOperation;
}

function endMediaOperation(job) {
  job?.settled?.();
  if (mediaOperation !== job) return;
  mediaOperation = null;
  $('#npPlayBtn').classList.remove('loading');
  $('#stbCenterBtn').removeAttribute('aria-busy');
}

// A successful metadata event does not guarantee that playback will start.
// Some WebViews leave the play promise pending indefinitely after a disconnect.
function playWithDeadline(job) {
  if (inputPause.active) return Promise.reject(new DOMException('录音中','NotAllowedError'));
  return new Promise((resolve, reject) => {
    const finish = (error) => {
      clearTimeout(timer);
      job?.signal.removeEventListener('abort', fail);
      audioDirect.removeEventListener('error', fail);
      if (error) reject(error); else resolve();
    };
    const fail = () => finish(Object.assign(new Error('播放超时或中断'),
      {code:audioDirect.error?.code || 'LOAD_TIMEOUT'}));
    const timer = setTimeout(fail, Native?.openAudioRoute ? 5000 : 8000);
    if (job?.signal.aborted) return fail();
    audioDirect.addEventListener('error', fail, {once:true});
    job?.signal.addEventListener('abort', fail, {once:true});
    try { Promise.resolve(audioDirect.play()).then(() => finish(), finish); }
    catch (error) { finish(error); }
  });
}

// The Android bridge already inspected these bytes. A slow reply should not
// postpone decoder startup on a normal skip. Quality swaps and upgrades must
// still await the actual format before replacing an existing stream.
async function observePlaybackFormat(url, stream, job) {
  let timer;
  try {
    const probe = await Promise.race([
      Native.audioRouteFormat({url}),
      new Promise(resolve => { timer=setTimeout(()=>resolve(null), 180); }),
    ]);
    if (probe?.contentType && !job.signal.aborted && mediaOperation===job) {
      Object.assign(stream, E.describeStream({ext:stream.ext, probe}, audioDirect.duration),
        {observed:true,prefixBytes:Number(probe.prefixBytes)||0});
    }
  } catch { /* Older native builds expose only the initial probe. */ }
  finally { clearTimeout(timer); }
}

// Prefer an opaque same-origin stream on Android. Route setup is optional
// on the web or during app upgrades; never buffer a whole track as base64.
async function openPlaybackStream(stream, position, job, startBeforeFormat = false) {
  const direct = stream.effectiveUrl || stream.url;
  if (!stream.local && /^https?:\/\//i.test(direct) && AudioCache?.openAudioRoute) {
    let timeout;
    try {
      const route = await Promise.race([
        AudioCache.openAudioRoute({url:direct, ticket:stream.prefixId, cacheOnly:!!stream.cacheOnly}),
        new Promise(resolve => { timeout=setTimeout(()=>resolve(null), 1200); }),
      ]);
      if (job.signal.aborted) throw new DOMException('已取消','AbortError');
      if (route?.ticket) stream.prefixId=route.ticket;
      if (route?.url) {
        await loadMediaSource(route.url,position,job,audioDirect,stream);
        if (Native?.audioRouteFormat && !job.signal.aborted) {
          const format = observePlaybackFormat(route.url,stream,job);
          if (startBeforeFormat) job.format = format;
          else await format;
        }
        return;
      }
    } catch (e) {
      // A stalled CDN should not cost two consecutive decoder timeouts for
      // the same URL. Immediate bridge/HTTP failures still get direct playback.
      if (stream.cacheOnly || job.signal.aborted || e.code === 'PREVIEW' || e.code === 'LOAD_TIMEOUT') throw e;
    } finally { clearTimeout(timeout); }
  }
  if (job.signal.aborted) throw new DOMException('已取消','AbortError');
  if (stream.cacheOnly) throw Object.assign(Error('本机缓存已过期'),{code:'NETWORK'});
  return loadMediaSource(direct,position,job,audioDirect,stream);
}

function loadMediaSource(url, position, job, element = audioDirect, stream = null) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      element.removeEventListener('loadedmetadata', ready);
      element.removeEventListener('error', failed);
      job.signal.removeEventListener('abort', failed);
    };
    const failed = () => {
      cleanup();
      if (job.signal.aborted) return reject(new DOMException('已取消','AbortError'));
      const code = element.error?.code;
      const message = code===3 ? '解码失败' : code===4 ? '音频地址或格式不可用' : code===2 ? '网络连接中断' : '音频加载超时';
      reject(Object.assign(new Error(message),{code:code || 'LOAD_TIMEOUT'}));
    };
    const ready = () => {
      cleanup();
      const duration = element.duration;
      if (element === audioDirect && !stream?.local && E.truncatedAudio(curTrack(),duration,stream?.recording)) {
        reject(Object.assign(new Error('音源仅返回片段'),{code:'PREVIEW'}));
        return;
      }
      if (element===audioDirect && stream?.recording && duration>0 && Number.isFinite(duration) &&
          (curTrack()?._syncTitle || (!E.sameRecording(curTrack(),stream.recording) &&
            E.sameCatalogueRecording(curTrack(),stream.recording)))) {
        // A short imported catalogue row has been corrected by a full
        // studio match. Keep playlist identity but use the decoder clock.
        curTrack().duration_sec=duration;
        curTrack().duration=E.fmtSec(duration);
        setPlayerDuration(duration);
      }
      if (position > 0 && position < duration - .5) {
        try { element.currentTime = position; } catch {}
      }
      resolve();
    };
    // The native route can still be negotiating a redirect. Allow one
    // extension for real decoder progress, without extending dead requests.
    let timer = setTimeout(()=>{
      if (element.readyState>=1 && !element.error) return ready();
      if (element.buffered?.length)
        timer=setTimeout(failed,3000);
      else failed();
    },Native?.openAudioRoute ? 4200 : 5500);
    job.signal.addEventListener('abort', failed, { once: true });
    element.addEventListener('error', failed);
    element.addEventListener('loadedmetadata', ready);
    element.setDownloadURI?.(stream?.local ? stream.nativeUri : '');
    element.src = url;
    element.playbackRate = element === audioDirect ? playSpeed : 1;
    element.load();
  });
}

async function switchStream(alt = null) {
  cancelAutoAdvance();
  const cur = curTrack();
  if (!cur) return;
  // Resolutions can supersede one another. Once the audio element itself is
  // being swapped, finish the seek (or rollback) before taking a new snapshot.
  if (mediaOperation?.commit) {
    await mediaOperation.commit;
    if (curTrack() !== cur) return;
  }
  const job = beginMediaOperation();
  const previous = currentStream;
  const locked = !alt && AttuneComparison.locked;
  const candidate = alt || (locked ? previous?.recording : selectedSource);
  const tier = mobPlayQual;
  const active = () => !job.signal.aborted && cur === curTrack();
  const report = (message, candidate) => {
    if (!alt) AttuneComparison.note(tier,candidate,'未切换 · ' + message);
    lastQualityChange = message; toast(message);
  };
  const format = stream => [stream?.codec,stream?.bitDepth,stream?.sampleRate,stream?.channels].join('/');
  const samePcm = stream => Boolean(previous?.pcmTag && stream.pcmTag && previous.pcmTag === stream.pcmTag &&
    ['codec','sampleRate','bitDepth','channels','frames'].every(key=>previous[key] === stream[key]));
  const matches = stream => locked ? stream.quality === tier : matchesQuality(stream,tier);
  let replaced = false, position = 0, resume = false;
  try {
    if (locked && !candidate?.id) {report('无法确认当前版本，保留原音频'); return;}
    const options={quality:tier,matchTier:!alt,exactSource:Boolean(candidate),signal:job.signal};
    const link=desktopSession();
    const stream=candidate?._desktopChoice && link?.refs.has(candidate.track_id)
      ? await fromDesktop(link,candidate,tier,job.signal,candidate,true)
      : await resolveWithDesktop(candidate || cur,options,opts=>E.resolvePlayable(candidate || cur,opts));
    if (!stream) throw Error('音源暂不可用');
    if (!active()) return;
    const comparable = previous?.pcmTag && stream.pcmTag;
    const sameFormat = previous && ['codec','sampleRate','bitDepth','channels','frames','quality'].every(k=>previous[k] === stream[k]);
    const sameId = stream.recording?.id && previous?.recording?.id ? stream.recording.id === previous.recording.id : null;
    if (locked && !sameId) {
      report('无法确认是同一曲目，保留原音频',stream);
      return;
    }
    if (samePcm(stream)) {
      report('FLAC 音频标识相同，已保留原音频',stream);
      return;
    }
    const comparablePrefix = previous?.prefixTag && stream.prefixTag;
    if (!comparable && sameFormat && (!comparablePrefix || previous.prefixTag===stream.prefixTag) &&
        (stream.effectiveUrl || stream.url) === (previous.effectiveUrl || previous.url)) {
      report('播放地址未变，内容未确认，保留原音频',stream);
      return;
    }
    if (!alt && previous && !matches(stream)) {
      report('未匹配到' + MOB_PQ_LABELS[tier] + '，已保留原音频',stream);
      return;
    }
    // Sample the position after resolving so the old stream can keep playing.
    position = audioDirect.currentTime || retryPosition;
    resume = !audioDirect.paused || Boolean(alt && (!previous || !$('#playbackNotice').hidden));
    replaced = true;
    job.commit = new Promise(resolve => { job.settled = resolve; });
    await openPlaybackStream(stream, position, job);
    if (!active()) return;
    if (!alt && previous && !matches(stream)) {
      throw new Error('播放流已降级');
    }
    if (resume) await playWithDeadline(job);
    if (!active()) return;
    currentStream = stream;
    lastQualityChange = previous && stream.quality !== previous.quality ?
      '本次切换 · ' + (MOB_PQ_LABELS[previous.quality] || '待确认') + ' → ' + (MOB_PQ_LABELS[stream.quality] || '待确认') : '';
    if (!alt && previous) {
      const relation = AttuneComparison.relation(format(previous),format(stream),previous.observed && stream.observed,sameId,{
        same_audio:samePcm(stream), different_audio:previous.pcmTag && stream.pcmTag && !samePcm(stream),
        same_prefix:previous.prefixTag && previous.prefixTag===stream.prefixTag,
      });
      AttuneComparison.note(tier,stream,relation);
      lastQualityChange = relation;
    } else if (alt) {
      AttuneComparison.reset();
      AttuneComparison.note(stream.quality,stream,stream.observed ? '实播 · 手动换源' : '探测 · 手动换源');
    }
    recoveredOnce = false;
    keepActiveTicket(alt || selectedSource || cur,stream);
    if (alt) selectedSource = alt;
    cur._resolvedSource = stream.sourceLabel;
    updateNowPlayingUI(cur);
    followPlayingRecording();
    reportPlayback();
    toast(stream.sourceLabel + ' · ' + qualityDescription(stream));
  } catch {
    if (!active()) return;
    if (previous && replaced) {
      try {
        await openPlaybackStream(previous, position, job);
        if (resume && active()) await playWithDeadline(job);
      } catch {
        if (!active()) return;
        currentStream = null;
        audioDirect.removeAttribute('src');
        audioDirect.load();
      }
    } else if (replaced) {
      audioDirect.removeAttribute('src');
      audioDirect.load();
    }
    if (active()) report(currentStream ? (locked ? '当前版本未能取得所选档位，已保留原音频' : '切换失败，已保留原音频') : '音源暂不可用，请换源');
  } finally {
    if (active()) {
      syncMobPlayQualUI();
      if (replaced && previous && currentStream === previous) syncLyrics(activeAudio.currentTime || 0, true);
    }
    endMediaOperation(job);
    if (active() && replaced && currentStream) updateMediaSession(cur);
    if (active()) refreshWarmup();
  }
}

function setMobPlayQual(tier) {
  if (!['standard', 'high', 'lossless', 'hires'].includes(tier)) return;
  if (tier !== mobPlayQual) { discardNextAudio(); scheduleNextAudio(); }
  mobPlayQual = tier;
  songSelection.cancel();
  if (phoneChecks.active) {phoneChecks.reset();renderSearchList();} else phoneChecks.reset();
  localStorage.setItem('attune_mob_play_qual', tier);
  syncMobPlayQualUI();
  $('#mobPlayQualModal').hidden = true;
  if (currentStream?.local && (curTrack()?.localUri || matchesQuality(currentStream,tier))) {
    toast('本地文件保持原音质，偏好对在线播放生效'); return;
  }
  if (currentStream?.quality === tier && !mediaOperation) {
    toast('当前已是' + MOB_PQ_LABELS[tier] + ' · ' + qualityDescription(currentStream)); return;
  }
  if (currentStream) { toast('正在查找' + MOB_PQ_LABELS[tier] + '版本…'); return switchStream(); }
  if (mediaOperation) return playAt(qIdx, true, retryPosition);
  toast('在线播放将优先使用' + MOB_PQ_LABELS[tier]);
}

syncMobPlayQualUI();
$('#npPlayQualBtn').onclick = () => { $('#mobPlayQualModal').hidden = false; };
$('#mobPlayQualBg').onclick = () => { $('#mobPlayQualModal').hidden = true; };
$('#mobPlayQualCancelBtn').onclick = () => { $('#mobPlayQualModal').hidden = true; };
$$('#mobPlayQualModal [data-pick-pq]').forEach(b => { b.onclick = () => setMobPlayQual(b.dataset.pickPq); });
$$('#mobPlayQualSeg [data-mpq]').forEach(b => { b.onclick = () => setMobPlayQual(b.dataset.mpq); });

// Audio Source Switcher
let mobAltSrcSeq = 0;
async function openMobSwitchSourceModal() {
  cancelAutoAdvance();
  const cur = curTrack();
  if (!cur) { toast('请先播放一首歌曲'); return; }
  if ($('#playerMoreModal')) $('#playerMoreModal').hidden = true;
  const modal = $('#mobAltSrcModal');
  const listEl = $('#mobAltSrcList');
  if ($('#mobAltSrcTitle')) $('#mobAltSrcTitle').textContent = `切换音源 · ${cur.song_name}`;
  listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:14px"><span class="spin"></span>正在匹配其他平台版本…</div>`;
  modal.hidden = false;
  const seq = ++mobAltSrcSeq;
  const link=desktopSession();
  const connected=!!link?.sources.length;
  $('#hubAltHint').textContent=connected ? '已另外连接电脑' : '手机独立匹配 · 优先完整版本';
  const seen=new Set();
  const active=()=>seq===mobAltSrcSeq && curTrack()===cur && !modal.hidden;
  function show(alts) {
    if (!active() || !alts?.length) return;
    if (!seen.size) listEl.replaceChildren();
    const curSrc = cur._resolvedSource || cleanMobSourceBadge(cur);
    alts.forEach(alt => {
      const key=(alt._desktopChoice ? 'desktop:' : 'phone:')+(alt.id || alt.track_id);
      if (seen.has(key)) return;
      seen.add(key);
      const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || alt.source;
      const isCur = Boolean(curSrc && plat === curSrc && alt.versionTag === '正式原版');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mob-dl-src-item' + (isCur ? ' selected' : '');
      const subParts = [alt._desktopChoice ? '电脑' : '',alt.album && alt.album !== '单曲' ? alt.album : '', alt.duration && alt.duration !== '—' ? alt.duration : '', alt.versionTag || '正式原版'].filter(Boolean);
      btn.innerHTML = `
        <span class="mob-src-radio"></span>
        <div class="mob-src-main">
          <div class="mob-src-title">${esc(alt.song_name)} — ${esc(alt.singers)}</div>
          <div class="mob-src-sub">${esc(subParts.join(' · '))}</div>
        </div>
        <div class="mob-src-tags">
          <span class="mob-src-pill plat">${sourceEmblem(plat, false)}${esc(plat)}</span>
        </div>`;
      btn.onclick = () => switchMobileAudioSource(alt);
      listEl.appendChild(btn);
    });
  }
  const jobs=[E.findTrackAlternatives(cur,undefined,show).then(show)];
  if (connected) jobs.push(linkedSearch(E.phoneTitle(cur),'',1,rows=>{
    if (!active() || link!==desktopSession()) return;
    show(rows.filter(t=>link.refs.has(t.track_id) && !t.is_preview && !t.catalog_only &&
      (E.sameCatalogueRecording(cur,t) || cur._syncTitle && E.syncTitleHit(cur,t))).map(t=>({...t,_desktopChoice:true})));
  }));
  await Promise.allSettled(jobs);
  if (active() && !seen.size) listEl.innerHTML='<div class="muted-sm" style="text-align:center;padding:14px">暂无其他可用平台音源</div>';
}

$('#hubAltConnect').onclick=()=>{
  $('#mobAltSrcModal').hidden=true;
  openDirectories();
};

async function switchMobileAudioSource(alt) {
  const cur = curTrack();
  if (!cur || !alt) return;
  $('#mobAltSrcModal').hidden = true;
  const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || '新音源';
  toast('正在切换至' + plat + '…');
  return switchStream(alt);
}
$('#npSwitchSrcBtn').onclick = openMobSwitchSourceModal;
if ($('#pmoreSwitchSrcBtn')) $('#pmoreSwitchSrcBtn').onclick = openMobSwitchSourceModal;
if ($('#carSwitchSrcBtn')) $('#carSwitchSrcBtn').onclick = openMobSwitchSourceModal;
$('#mobAltSrcBg').onclick = () => { $('#mobAltSrcModal').hidden = true; };
$('#mobAltSrcCloseBtn').onclick = () => { $('#mobAltSrcModal').hidden = true; };

function curTrack() { return (qIdx >= 0 && qIdx < queue.length) ? queue[qIdx] : null; }

// A single plan drives the Next button, metadata and byte cache. Commit the
// whole shuffle window so sliding it never throws away the remaining draws.
// Keep five prepared recordings across consecutive skips. The native reader
// also retains five prefixes, but opens at most three network reads at once.
const AUDIO_WINDOW = 5;
const ADDRESS_CONCURRENCY = 3;
let upcomingDraw = null;
function drawUpcoming(committed = []) {
  const indices = committed.slice();
  // A user request precedes both the random draw and single-track repeat.
  for (let i=qIdx+1;queue[i]?._queuedNext && indices.length<AUDIO_WINDOW;i++)
    if (!indices.includes(i)) indices.push(i);
  while (indices.length < Math.min(AUDIO_WINDOW, queue.length-1)) {
    const blocked = [qIdx,...indices].sort((a,b)=>a-b);
    let n = Math.floor(Math.random() * (queue.length - blocked.length));
    for (const i of blocked) if (n>=i) n++;
    indices.push(n);
  }
  return {list:queue, index:qIdx, size:queue.length, indices};
}
function upcomingQueueIndex(manual = false) {
  if (queue.length < 2 || qIdx < 0 || (!manual && repeatMode === 'one' && !queue[qIdx+1]?._queuedNext)) return -1;
  if (shuffleOn) {
    if (upcomingDraw?.list !== queue || upcomingDraw.index !== qIdx || upcomingDraw.size !== queue.length)
      upcomingDraw = drawUpcoming();
    return upcomingDraw.indices[0];
  }
  if (!manual && repeatMode === 'off' && qIdx + 1 === queue.length) return -1;
  return (qIdx + 1) % queue.length;
}

let nextAddresses = [], nextAudioTimer = 0, refreshedAddressFor = -1, finalRefreshFor = -1, prefixSequence = 0;
const NEXT_AUDIO_TTL = 150000;
function upcomingTracks() {
  const next = upcomingQueueIndex();
  if (next<0 || !queue[next]) return [];
  if (shuffleOn) return upcomingDraw.indices.map(i=>queue[i]);
  const tracks = [];
  for (let i=next; tracks.length<AUDIO_WINDOW; i++) {
    if (i===queue.length && repeatMode!=='all') break;
    const index=i%queue.length;
    if (index===qIdx) break;
    tracks.push(queue[index]);
  }
  return tracks;
}

// Tapping another row rebuilds the queue with fresh objects. Reuse a ticket
// only if the actual recording (including the provider's IDs) survived.
function sameQueueRecording(a,b) {
  return a===b || !!(a && b && trackKey(a)===trackKey(b) &&
    (a.id || a.qqMid || a.neteaseId || a.kugouHash || a.rid || a.miguContentId || a.qqSongId ||
      (a.song_name && a.singers && a.album===b.album && !a._alts?.length && !b._alts?.length)) &&
    ['source','id','qqMid','qqSongId','neteaseId','kugouHash','kugou320Hash','kugouSqHash',
     'rid','miguContentId','miguCopyrightId','duration_sec','duration','is_preview','localUri','_syncTitle']
      .every(k=>a[k]===b[k]));
}
// Tickets belong to a single native process. Keep only a small list of
// in-memory references. Disk data stays private and the native reader always
// verifies identity, length and expiry before committing an offline route.
let recentAudio=[];
function keepActiveTicket(track,stream,tier=mobPlayQual) {
  if (!track || !stream?.prefixId || !AudioCache?.audioPrefixStatus) return;
  recentAudio=[{track,stream,tier},...recentAudio.filter(r=>r.stream.prefixId!==stream.prefixId)]
    .slice(0,AUDIO_WINDOW*2+2);
}
async function diskSnapshot(stream,resume=false) {
  const ticket=stream?.prefixId, url=stream?.effectiveUrl || stream?.url;
  if (!ticket || !url || !AudioCache?.audioPrefixStatus) return null;
  let timer;
  try {
    return await Promise.race([AudioCache.audioPrefixStatus({ticket,url,resume}),
      new Promise(done=>{timer=setTimeout(()=>done(null),600);})]);
  } catch {return null;} finally {clearTimeout(timer);}
}
function fullyBuffered(state) {
  return !!state?.complete && state.bytes>0 && state.totalBytes===state.bytes;
}
async function findOfflineAudio(track,allowEquivalent=false,failed=null) {
  // Never feed a failed file back to the decoder. A transport interruption
  // can still be rescued by a complete copy of the same URL on disk.
  const matched=[...nextAddresses,...recentAudio].filter(slot=>{
    if (slot.failed || !slot.stream?.prefixId) return false;
    if (failed?.prefixId===slot.stream.prefixId && (!failed.transport || failed.cacheOnly)) return false;
    return (allowEquivalent || slot.tier===mobPlayQual) && (sameQueueRecording(track,slot.track) ||
      sameSavedRecording(track,slot.stream.recording || slot.track));
  });
  for (const slot of matched) {
    const stream=slot.stream, state=await diskSnapshot(stream);
    if (fullyBuffered(state)) {
      slot.complete=true;
      slot.expires=Date.now()+state.ttlMs;
      return {...stream,cacheOnly:true,prepared:true};
    }
  }
  return null;
}
// An Android write in progress can finish while the screen is locked.
// Keep its native lifetime until it finishes or is reported interrupted.
// Older bridges and failed partial writes still renew their signed URLs.
let lastDiskCheck=0;
async function checkDiskWindow() {
  if (!AudioCache?.audioPrefixStatus || Date.now()-lastDiskCheck<8000) return;
  lastDiskCheck=Date.now();
  const resume=canWarmQueue();
  // The old socket may still be unwinding when Android reports the new
  // route. Also revisit the current song while playback continues.
  if (resume && currentStream?.prefixId && !currentStream.cacheOnly && !activeAudio.paused &&
      (!currentStream.desktop || currentStream.desktopRevision===networkRevision))
    diskSnapshot(currentStream,true);
  for (const slot of nextAddresses) {
    if (slot.complete || !slot.stream?.prefixId || slot.checking || !slot.disk && !slot.prefix?.bytes) continue;
    slot.checking=true;
    const stream=slot.stream;
    diskSnapshot(stream,resume).then(state=>{
      if (!nextAddresses.includes(slot) || stream!==slot.stream || !state) return;
      if (fullyBuffered(state)) {
        slot.complete=true;
        slot.expires=Date.now()+state.ttlMs;
      } else if (resume && !state.pending && (state.finished || !state.bytes)) {
        slot.disk=false;
        // A dropped on-disk ticket cannot be resumed. Renew the prefetch
        // once; bridge versions without byte reporting still use URL TTL.
        if (state.bytes===0 && !state.pending && slot.prefix?.bytes && !retriedWarmTracks.has(slot.track)) {
          retriedWarmTracks.add(slot.track);
          slot.expires=Date.now();
          slot.failed=true;
          slot.retryAt=Date.now();
          scheduleNextAudio();
        }
      }
    }).finally(()=>{slot.checking=false;});
  }
}
function preparedRecording(track) {
  const slot=nextAddresses.find(slot=>freshAddress(slot) && sameQueueRecording(slot.track,track));
  return slot?.stream?.recording || slot?.ticket?.alternate || track;
}
async function requestPrefix(slot, url) {
  const ticket = Date.now().toString(36) + '-' + (++prefixSequence);
  const signal=slot.controller.signal;
  const cancel=()=>{
    // A queue reorder or sync can discard an address after its file finished.
    // Retain a reference only for a validated recording. The bridge checks
    // completeness and expiry again when asked to serve it.
    const keepComplete=slot.stream?.prefixId===ticket && !slot.failed;
    if (keepComplete) keepActiveTicket(slot.track,slot.stream,slot.tier);
    AudioCache.discardAudioPrefix?.({ticket,keepComplete}).catch(()=>{});
  };
  signal.addEventListener('abort',cancel,{once:true});
  slot.dropPrefix=()=>{ signal.removeEventListener('abort',cancel); cancel(); };
  slot.ticket.prefixId=ticket;
  const status=await AudioCache.warmAudioPrefix({url,ticket});
  if (signal.aborted || slot.ticket.prefixId!==ticket) return;
  // Very short lifetimes expire natively. Skip stale tickets on handoff,
  // but don't continuously refresh them during a long recording.
  if (status?.pending) slot.disk=true;
  if (status?.bytes && status.ttlMs>=0) {
    slot.expires=Date.now()+status.ttlMs;
    slot.disk=typeof status.complete==='boolean' && status.totalBytes>0;
    slot.complete=slot.disk && status.complete;
  }
  return status;
}
// On WKWebView let the media stack prefetch the nearest two URLs. WebKit
// decides the byte count. Never start another player or change audio focus.
function warmIOSMedia(slot) {
  if (slot.iosMedia || window.Capacitor?.getPlatform?.()!=='ios' ||
      !/^https?:\/\//i.test(slot.ticket?.prefixUrl) ||
      !audioPlan().slice(0,2).includes(slot.track) || slot.controller.signal.aborted) return;
  const media=slot.iosMedia=new Audio();
  media.preload='auto';
  media.src=slot.ticket.prefixUrl;
  slot.controller.signal.addEventListener('abort',()=>{
    media.removeAttribute('src');
    media.load();
    slot.iosMedia=null;
  },{once:true});
}
function warmPrefix(slot) {
  if (!AudioCache?.warmAudioPrefix) { warmIOSMedia(slot); return; }
  if (slot.stream) {
    // A format fallback or cross-platform winner needs its own bytes. This
    // also runs on resume if validation completed during a seek or pause.
    const url=slot.stream.effectiveUrl || slot.stream.url;
    const directMatch=slot.stream.url===slot.ticket.prefixUrl && !slot.prefix?.url;
    if ((!slot.ticket.prefixId || (!directMatch && url!==slot.ticket.prefixUrl && url!==slot.prefix?.url)) && /^https?:\/\//i.test(url)) {
      slot.dropPrefix?.();
      slot.expires=0;
      slot.disk=slot.complete=false;
      slot.ticket.prefixUrl=url;
      requestPrefix(slot,url).then(status=>{ if (status) slot.prefix=status; }).catch(()=>{});
      slot.stream.prefixId=slot.ticket.prefixId;
    }
    return;
  }
  const url = slot.ticket.prefixUrl;
  if (!url || slot.ticket.prefixId || !AudioCache?.warmAudioPrefix || !AudioCache.openAudioRoute) return;
  // The bridge resolves on the first usable chunk, not on completion of the
  // whole speculative read. On older clients the result has no byte count.
  const validate=status=>{
    if (!nextAddresses.includes(slot) || slot.controller.signal.aborted || slot.ticket.prefixUrl!==url) return;
    slot.prefix=status || {bytes:0};
    validatePrepared(slot);
  };
  // A slow Range response, an older bridge or a rejected speculative read
  // must not block the normal resolver from checking other encodings.
  const timer=setTimeout(validate,650);
  requestPrefix(slot,url).then(validate,()=>validate()).finally(()=>clearTimeout(timer));
}
function validatePrepared(slot) {
  if (!slot.prefix || slot.resolution || !canWarmAudio()) return;
  // Run the ordinary version, preview and format checks before a skip. Its
  // native probe reads the prepared header locally. A skip during validation
  // joins the same promise, and a failed background lookup never skips music.
  const {track,tier,ticket,controller:{signal}}=slot;
  ticket.desktopTried=!!desktopCandidate(track);
  const options={quality:tier,signal,ticket};
  const checked=nextAddresses.includes(slot) && tier===mobPlayQual && phoneChecks.take(track);
  slot.resolution=(checked ? Promise.resolve(checked) :
    resolveWithDesktop(track,options,opts=>E.resolvePlayable(track,opts))).then(stream=>{
    if (signal.aborted || !stream?.url) return null;
    const same=[stream.url,stream.effectiveUrl].includes(ticket.prefixUrl) ||
      !!slot.prefix?.url && slot.prefix.url===stream.effectiveUrl;
    slot.stream={...stream,prepared:true,prefixId:same ? ticket.prefixId : stream.prefixId};
    if (nextAddresses.includes(slot) && canWarmAudio()) {
      warmPrefix(slot);
      // A queue row can be an import. Bind both caches to the resolved ID.
      if (stream.recording && (track._syncTitle || mobileLyricKey(track)!==mobileLyricKey(stream.recording) ||
          mobileCommentKey(track)!==mobileCommentKey(stream.recording))) warmMobileQueue();
    }
    return slot.stream;
  }).catch(error=>{
    slot.failed=true;
    slot.error=error;
    // Transient failures must not occupy a slot for the full URL lifetime.
    // Retry at most once per selection; foreground taps always get a fresh lookup.
    if (nextAddresses.includes(slot) && !retriedWarmTracks.has(slot.track) && error.code!=='RESTRICTED') {
      retriedWarmTracks.add(slot.track);
      slot.retryAt=Date.now()+3500;
      setTimeout(()=>{ if (nextAddresses.includes(slot) && slot.failed) scheduleNextAudio(); },3600);
    }
    return null;
  }).finally(()=>{
    if (track._syncTitle && nextAddresses.includes(slot)) scheduleNextAudio();
  });
}
function discardNextAudio() {
  clearTimeout(nextAudioTimer);
  nextAudioTimer = 0;
  nextAddresses.forEach(slot=>slot.controller.abort());
  nextAddresses = [];
}
// On Android the player can continue with the screen off. The page's normal
// artwork policy is visibility-based and must not evict this audio window.
let waitingForPlay = null, warmupDeferred = false, retriedWarmTracks = new WeakSet();
function canWarmQueue() {
  if (!AudioCache?.warmAudioPrefix) return AttuneTimeline.canPrefetch();
  const net=navigator.connection;
  // WebView's effectiveType is a moving RTT estimate. On a newly connected
  // VPN it can say "2g" even on Wi-Fi. Continue the bounded native window,
  // while honoring explicit data-saving preferences.
  return (!document.hidden || !activeAudio.paused) && navigator.onLine!==false &&
    !net?.saveData && !matchMedia('(prefers-reduced-data: reduce)').matches;
}
function canWarmAudio() {
  if (mediaOperation || stallTimer || !canWarmQueue()) return false;
  if (!currentStream) return waitingForPlay && waitingForPlay===curTrack() && AudioCache?.warmAudioPrefix;
  return !activeAudio.paused && !activeAudio.ended && activeAudio.readyState >= 2;
}
function scheduleNextAudio() {
  if (nextAudioTimer || (!currentStream && !waitingForPlay)) return;
  nextAudioTimer = setTimeout(prepareNextAddress,20);
}
function freshAddress(slot, horizon=0, scheduling=false) {
  const expires=scheduling && slot.expires-slot.started<30000 ? Infinity : slot.expires;
  return slot.tier===mobPlayQual &&
    Date.now()+horizon<((slot.disk || slot.complete) && expires ? expires : Math.min(slot.started+NEXT_AUDIO_TTL,expires || Infinity));
}
function audioPlan() {
  const next=upcomingTracks();
  return waitingForPlay ? [waitingForPlay,...next.slice(0,AUDIO_WINDOW-1)] : next;
}
function prepareNextAddress() {
  nextAudioTimer = 0;
  warmupDeferred = !canWarmAudio();
  if (warmupDeferred) return;
  const planned = audioPlan();
  nextAddresses = nextAddresses.filter(slot=>{
    if (planned.includes(slot.track) && freshAddress(slot,0,true)) {
      if (!slot.failed || !slot.retryAt || Date.now()<slot.retryAt) return true;
    }
    slot.controller.abort();
    return false;
  });
  for (const slot of nextAddresses) if (slot.settled && !slot.failed) {
    warmPrefix(slot);
    validatePrepared(slot);
  }
  // Slow providers must not consume all foreground HTTP connections.
  // Completing a lookup (or handing it to the resolver) wakes this pump.
  // An ID-less sync row goes directly into catalogue validation. It
  // still consumes a worker until its stream is ready, even without a URL.
  if (nextAddresses.filter(slot=>!slot.settled ||
      (slot.track._syncTitle && slot.resolution && !slot.stream && !slot.failed)).length >= ADDRESS_CONCURRENCY) return;
  for (const track of planned) {
    if (track.localUri || track.is_preview || nextAddresses.some(slot=>sameQueueRecording(track,slot.track)) ||
        deviceDownloadFor(track)) continue;
    const slot = {track,tier:mobPlayQual,started:Date.now(),controller:new AbortController()};
    nextAddresses.push(slot);
    prepareSlot(slot);
    // Stagger outstanding lookups. A quick reply advances the queue early.
    if (nextAddresses.length<planned.length) nextAudioTimer=setTimeout(prepareNextAddress,AudioCache?.warmAudioPrefix ? 25 : 70);
    break;
  }
}
async function prepareSlot(slot) {
  const {track,tier,controller:{signal}} = slot;
  try {
    slot.ticket = E.prepareAddress(track,tier,signal);
    if (slot.ticket && AudioCache?.warmAudioPrefix && AudioCache.openAudioRoute) {
      // Join the still-pending lookup. A slow primary must not defer the
      // search for another recording until its entire socket budget expires.
      const hedge = setTimeout(()=>{
        if (signal.aborted || !nextAddresses.includes(slot) || !canWarmAudio()) return;
        // Share only the promise. The address task mutates its ticket on
        // completion and must not replace our new prefix URL after a win.
        slot.ticket={...slot.ticket};
        slot.prefix={bytes:0};
        slot.settled=true;
        validatePrepared(slot);
        scheduleNextAudio();
      },350);
      try { await slot.ticket.result; } finally { clearTimeout(hedge); }
      // The resolver owns this slot now. A late primary may not overwrite
      // the selected alternative, even if it returns a valid address.
      if (slot.resolution) return;
    } else await slot.ticket?.result;
    if (!AudioCache?.warmAudioPrefix && !slot.ticket?.prefixUrl && nextAddresses.includes(slot) && canWarmAudio()) {
      const previous = slot.ticket;
      slot.ticket = null;
      slot.ticket = await E.prepareAlternateAddress(track,tier,signal,previous);
      await slot.ticket?.result;
    }
  } catch { /* A failed warmup never marks the recording unplayable. */ }
  slot.settled = true;
  slot.failed = !slot.ticket?.prefixUrl;
  if (!nextAddresses.includes(slot)) return;
  if (slot.failed && AudioCache?.warmAudioPrefix && AudioCache.openAudioRoute) {
    // Delegate ID-less imports to the same matching pipeline as foreground
    // playback. No unjoinable secondary search before that pipeline.
    slot.ticket=slot.ticket || {};
    slot.prefix={bytes:0};
    slot.failed=false;
  }
  clearTimeout(nextAudioTimer);
  prepareNextAddress();
}
function takeNextAudio(track, signal) {
  let ticket;
  const planned = upcomingTracks();
  nextAddresses = nextAddresses.filter(slot=>{
    const original=slot.track;
    if (!slot.failed && freshAddress(slot)) {
      if (!ticket && sameQueueRecording(original,track) && slot.ticket) {
        ticket={...slot.ticket,release:()=>slot.controller.abort()};
        if (slot.resolution) ticket.join=async()=>{
          const stream=await slot.resolution;
          // An already-failed slot is discarded by the outer guard. A failure
          // *after* joining must not burn a second full resolver deadline.
          if (slot.error) throw slot.error;
          return stream;
        };
        signal.addEventListener('abort',ticket.release,{once:true});
        return false;
      }
      const retained=planned.find(t=>sameQueueRecording(t,original));
      if (retained) { slot.track=retained; return true; }
    }
    slot.controller.abort();
    return false;
  });
  return ticket;
}
function resetUpcoming() {
  cancelAutoAdvance();
  upcomingDraw = null;
  discardNextAudio();
  scheduleNextAudio();
  if (currentStream && !activeAudio.paused) warmMobileQueue();
}
function refreshWarmup() {
  if (!canWarmAudio()) {
    stopMetadataWarmup();
    if (navigator.connection?.saveData ||
        matchMedia('(prefers-reduced-data: reduce)').matches) {
      releaseStandby();
      discardNextAudio();
    }
    else {
      // A network handover is exactly when the phone needs its cached files.
      // Do not discard them just because the browser reports an offline event.
      warmupDeferred=true;
      if (navigator.onLine===false) {
        releaseStandby();
        checkDiskWindow();
      }
    }
    return;
  }
  scheduleNextAudio();
  prepareStandby();
  warmMobileQueue();
}
document.addEventListener('visibilitychange', refreshWarmup);
window.addEventListener('offline', refreshWarmup);
window.addEventListener('online', refreshWarmup);
navigator.connection?.addEventListener?.('change',refreshWarmup);
window.matchMedia('(prefers-reduced-data: reduce)').addEventListener?.('change',refreshWarmup);

function persistQueueSnapshot() {
  if (!queue.length) return;
  const start = Math.max(0, qIdx - 15);
  saveJSON('attune_mob_last_queue_v1', {
    idx: Math.max(0, qIdx - start),
    tracks: queue.slice(start, start + 50).map(t => ({ ...t, _alts: undefined })),
  });
}

// Resolve the selected item while keeping the current queue, playback and
// lock-screen controls intact. Pass the winning stream once, outside the
// persisted queue. A second tap or a route change revokes the first intent.
function insertAfterCurrent(track,queued) {
  const index=qIdx+1;
  // Never change indices at or behind the playhead while an address or
  // failure-recovery operation is in flight. Move a future duplicate once.
  const later=queue.findIndex((t,i)=>i>=index && sameQueueRecording(t,track));
  const item=later<0 ? {...E.mobileRecording(track)} : queue.splice(later,1)[0];
  if (queued) item._queuedNext=true;
  else delete item._queuedNext;
  queue.splice(index,0,item);
  upcomingDraw=null;
  return index;
}
function queueNext(track) {
  if (!track) return;
  if (!curTrack()) {
    startQueue([track],0,false);
    return toast('已加入待播清单');
  }
  insertAfterCurrent(track,true);
  persistQueueSnapshot();
  if ($('#queueSheet').classList.contains('open')) renderQueueList();
  scheduleNextAudio();
  warmMobileQueue();
  toast('已设为下一首');
}
async function selectPhoneTrack(list,idx,open=false,beforeOpen) {
  const t=list[idx];
  if (!t) return false;
  const show=()=>{ if (open) { beforeOpen?.(); switchTab('player'); } };
  if (sameQueueRecording(curTrack(),t) && currentStream && !activeAudio.error && !activeAudio.ended) {
    songSelection.cancel();
    if (activeAudio.paused && !mediaOperation) togglePlayPause();
    show();
    return true;
  }
  const commit=stream=>{
    if (list[idx]!==t && !list.includes(t)) return;
    if (!curTrack()) startQueue([t],0,true,0,stream);
    else playAt(insertAfterCurrent(t,false),true,0,null,null,stream);
    show();
  };
  if (t.localUri || deviceDownloadFor(t)) {songSelection.cancel();commit(null);return true;}
  return songSelection.choose(t,signal=>phoneChecks.select(t,signal),commit);
}
async function checkPhoneTrack(t,signal,background=false) {
  const local=localStream(deviceDownloadFor(t) || t);
  if (local) return local;
  const quality=mobPlayQual;
  const offline=navigator.onLine===false;
  const cached=await findOfflineAudio(t,offline);
  if (signal.aborted) throw new DOMException('已取消','AbortError');
  if (cached) return cached;
  if (offline) throw Object.assign(Error('offline'),{code:'NETWORK'});
  const prepared=nextAddresses.find(slot=>slot.tier===quality && slot.stream &&
    freshAddress(slot) && sameQueueRecording(slot.track,t));
  const options={quality,signal,background,skipDesktop:background};
  const stream=prepared?.stream || await resolveWithDesktop(t,options,opts=>E.resolvePlayable(t,opts));
  if (stream?.unverified) {
    await E.confirmMedia(stream,t._syncTitle ? stream.recording || t : t,signal);
    return {...stream,unverified:false};
  }
  return stream;
}
function startQueue(list, idx = 0, autoPlay = true, position = 0, selectedStream = null) {
  queue = (list || []).map(t => ({ ...E.mobileRecording(t),_queuedNext:undefined }));
  playAt(idx, autoPlay, position, null, null, selectedStream);
}

function localStream(track) {
  const uri = track.localUri;
  if (!uri || !window.Capacitor?.convertFileSrc) return null;
  // Only accept native Download/Attune records. Do not route arbitrary file
  // paths received in a playlist or through device sync through the bridge.
  const saved = store.downloads.find(d => d.localUri === uri && trackKey(track) === trackKey(d));
  if (!saved) return null;
  if (IOS) {
    const url=iosFiles.get(uri);
    return url ? {url,sourceLabel:'本地',quality:'unknown',local:true} : null;
  }
  if (!/^content:\/\/media\/[^/]+\/downloads\/\d+$/.test(uri) &&
      !/^file:\/\/\/storage\/[^/]+\/(?:\d+\/)?(?:Download\/Attune|Android\/data\/io\.github\.fueryang0624\.attune\/files\/Download)\/[^/]+$/.test(uri)) return null;
  const spec = {...saved.downloadSpec};
  if (!spec.verifiedLossless && ['hires', 'lossless'].includes(spec.quality)) spec.quality = 'unknown';
  return { ...spec, url: window.Capacitor.convertFileSrc(uri), nativeUri: uri, sourceLabel: '本地', local: true };
}

// An implicit download match can be an older MP3. For premium preferences
// give the same recording a short upgrade window, always retaining local
// playback offline, on timeout, or when no better original is available.
async function upgradeCachedAudio(track, local, signal) {
  const tier = mobPlayQual;
  if (navigator.onLine === false || !['lossless','hires'].includes(tier) || matchesQuality(local,tier)) return local;
  const search = new AbortController();
  const cancel = () => search.abort();
  signal.addEventListener('abort', cancel, {once:true});
  const timer = setTimeout(cancel, 2800);
  try {
    const found = await Promise.race([
      E.resolvePlayable(track,{quality:tier, signal:search.signal}),
      new Promise(resolve => search.signal.addEventListener('abort',()=>resolve(null),{once:true})),
    ]);
    if (found?.verifiedLossless && (found.quality === tier || !local.verifiedLossless)) return found;
  } catch { /* Keep the downloaded version available. */ }
  finally {
    clearTimeout(timer);
    signal.removeEventListener('abort',cancel);
    cancel();
  }
  return local;
}

// One failure chain spans same-song recovery and automatic skips only.
// A manual selection starts a fresh chain, even for the same queue index.
let advanceTimer=0, failureChain=null, networkRevision=0;

// The active song gets one alternate address. Resolve it after the next
// tracks have had first use of the connection. Never start a second player,
// and leave all format, version and preview checks to the regular resolver.
let standby=null;
function releaseStandby() {
  if (!standby) return;
  clearTimeout(standby.timer);
  standby.controller.abort();
  standby=null;
}
function prepareStandby() {
  const stream=currentStream;
  if (!AudioCache?.warmAudioPrefix || !stream?.recording?.id || stream.local ||
      activeAudio.paused || !canWarmQueue() || !E.prepareAlternateAddress) return;
  if (standby?.stream===stream && Date.now()-standby.started<NEXT_AUDIO_TTL-5000) return;
  releaseStandby();
  const selected=selectedSource || curTrack(), tier=mobPlayQual;
  const slot=standby={stream,controller:new AbortController(),started:Date.now()};
  slot.timer=setTimeout(async()=>{
    if (standby!==slot || currentStream!==stream || !canWarmAudio()) {
      if (slot===standby) releaseStandby();
      return;
    }
    try {
      const ticket=await E.prepareAlternateAddress(selected,tier,slot.controller.signal,
        {key:stream.recording.source,id:stream.recording.id});
      if (slot===standby && ticket?.id && ticket.id!==stream.recording.id) slot.ticket=ticket;
    } catch { /* An alternate is optional. */ }
  },600);
}
function takeStandby(stream) {
  const slot=standby;
  if (!slot?.ticket || slot.stream!==stream || slot.ticket.quality!==mobPlayQual ||
      Date.now()-slot.started>=NEXT_AUDIO_TTL) return null;
  standby=null;
  return {...slot.ticket,release:()=>slot.controller.abort()};
}
function cancelAutoAdvance() {
  clearTimeout(advanceTimer);
  clearTimeout(reconnectSong?.timer);
  advanceTimer=0;
  reconnectSong=null;
}
function pauseListening() {
  inputPause.cancel();
  songSelection.cancel();
  handoffRevision++;
  interruptedOnPause=null;
  cancelAutoAdvance();
  clearStallWatch();
  if (mediaOperation && !mediaOperation.commit) {
    mediaOperation.abort();
    endMediaOperation(mediaOperation);
    if (!currentStream) {
      activeAudio.removeAttribute('src');
      activeAudio.load();
    }
  }
  activeAudio.pause();
  interruptedOnPause=null;
  syncPlayButtons(false);
}
function playbackFailed(reason, position, networkError=false) {
  const request=playReq, track=curTrack(), list=queue;
  const chain=failureChain;
  const offline=navigator.onLine===false;
  if (!track || !chain) return;
  // Do not leave 0:35 / 0:30 on screen after rejecting a preview.
  setPlayerDuration(E.trackSeconds(track));
  showMobileProgress(position,E.trackSeconds(track));
  syncPlayButtons(false);
  const automatic=$('#mobAltSrcModal').hidden;
  if ((offline || networkError) && automatic) {
    // A transport failure says nothing about the next song. Stay on this
    // recording, including when Android changes routes without an online event.
    reconnectSong={request,track,position,offline,until:Date.now()+600000};
    const delay=!offline && [700,3000,9000,22000][chain.network++];
    if (delay) retryOnConnection(delay);
    reportPlayback(offline ? '已离线，联网后继续' : delay===700 ? '' :
      delay ? '连接不稳，正在重试' : '连接中断，联网后继续',position);
    return;
  }
  chain.tried.add(qIdx);
  chain.network=0;
  let next=upcomingQueueIndex(repeatMode==='one');
  if (shuffleOn && next>=0 && chain.tried.has(next))
    next=upcomingDraw.indices.find(i=>!chain.tried.has(i)) ?? -1;
  const canAdvance=automatic && chain.tried.size<5 && next>=0 && !chain.tried.has(next);
  reportPlayback(canAdvance ? '' : chain.tried.size>1 ? '连续多首不可用，已暂停' : reason,position);
  if (!canAdvance) return;
  const target=list[next];
  advanceTimer=setTimeout(()=>{
    advanceTimer=0;
    if (request!==playReq || list!==queue || track!==curTrack() || target!==queue[next] ||
        mediaOperation || currentStream || !$('#mobAltSrcModal').hidden) return;
    if (navigator.onLine===false) {
      playbackFailed(reason,position,true);
      return;
    }
    playAt(next,true,0,null,chain);
  },450);
}

// Keep failed URLs scoped to this attempt. A preview or expired URL need
// not rule out another encoding of this recording. Skip a confirmed cut
// short mid-song or an explicitly rejected manual source on the next pass.
function failedCandidate(stream,prior,{clipped,transport,manual,interrupted}) {
  const urls=[...new Set([...(prior?.urls || []),stream.url,stream.effectiveUrl].filter(Boolean))];
  const ids=[...(prior?.ids || [])];
  const id=stream.recording?.id;
  if (id && !stream.desktop && (manual || clipped && interrupted ||
      !clipped && !stream.prepared && stream.recording.source!=='netease_direct')) ids.push(id);
  return {...stream,urls,ids,clipped,interrupted:interrupted || prior?.interrupted,transport:transport || prior?.transport,
    manual:manual || prior?.manual,skipDesktop:stream.desktop || prior?.skipDesktop,
    attempts:(prior?.attempts || 0)+1,started:prior?.started || Date.now()};
}

async function playAt(idx, autoPlay = true, position = 0, failedStream = null, chain = null, selectedStream = null) {
  songSelection.cancel();
  if (idx < 0 || idx >= queue.length) return;
  cancelAutoAdvance();
  const backup=failedStream && takeStandby(currentStream);
  releaseStandby();
  failureChain=chain || {tried:new Set(),network:0,changed:false};
  if (!chain) retriedWarmTracks=new WeakSet();
  if (qIdx!==idx) {
    failureChain.changed=false;
    failureChain.manual=null;
  }
  if (failedStream?.manual) failureChain.manual=failedStream.manual;
  const revision=networkRevision;
  const draw = shuffleOn && upcomingDraw?.list===queue && upcomingDraw.index===qIdx &&
    upcomingDraw.size===queue.length ? upcomingDraw.indices : null;
  // Reconnecting while shuffled keeps the user's already prepared next songs.
  const pendingDraw = draw && idx===qIdx ? draw : draw?.[0]===idx ? draw.slice(1) : null;
  upcomingDraw = null;
  clearTimeout(nextAudioTimer);
  nextAudioTimer = 0;
  waitingForPlay = reconnectSong = null;
  warmupDeferred = false;
  if (!autoPlay) discardNextAudio();
  deferredPlaybackStart = null;
  stopMetadataWarmup();
  clearStallWatch();
  // A rejected URL at startup does not spend the mid-song recovery.
  recoveredOnce = Boolean(failedStream?.interrupted);
  mediaOperation?.abort();
  endMediaOperation(mediaOperation);
  qIdx = idx;
  delete queue[idx]._queuedNext;
  if (pendingDraw) upcomingDraw = drawUpcoming(pendingDraw);
  AttuneComparison.reset();
  $('#mobAltSrcModal').hidden = true;
  currentStream = selectedSource = null;
  lastQualityChange = '';
  mobTrackStartedAt = Date.now();
  const reqId = ++playReq;
  const t = queue[idx];
  pendingRecording=autoPlay && !failedStream ? selectedStream?.recording || preparedRecording(t) : null;
  const freshLookup=autoPlay && t._syncTitle && !t.localUri;
  if (freshLookup && !pendingRecording) pendingRecording=failureChain.manual || t;
  delete t._resolvedSource;
  reportPlayback(failureChain.network>1 ? '连接不稳，正在重试' : '',position);
  $('#npDurTime').textContent = E.fmtSec(t.duration_sec || 0);
  if ($('#carDurTime')) $('#carDurTime').textContent = $('#npDurTime').textContent;
  endScrub();
  showMobileProgress(retryPosition, t.duration_sec);
  persistQueueSnapshot();
  audioDirect.pause();
  audioDirect.removeAttribute('src');
  audioDirect.load();
  updateNowPlayingUI(t);
  syncMobPlayQualUI();
  syncRowHighlight();
  if ($('#queueSheet').classList.contains('open')) renderQueueList();
  // Preserve the visible lyric and its scroll position during address retries.
  if (freshLookup && pendingRecording?._syncTitle) {
    if (!chain || !lrcLines.length) {
      clearMobileLyrics();
      lyricRecording='';
    }
  } else if (!chain || !lrcLines.length || lyricRecording!==lyricRecordingKey(pendingRecording || t))
    loadLyrics(pendingRecording || t, reqId);

  if (!autoPlay) {
    syncPlayButtons(false);
    if (AudioCache?.warmAudioPrefix) {
      waitingForPlay = t;
      scheduleNextAudio();
      warmMobileQueue();
    }
    return;
  }
  const job = beginMediaOperation();
  const active = () => reqId === playReq && !job.signal.aborted;
  const selectRecording=recording=>{
    if (!freshLookup || !active() || !recording || recording._syncTitle) return;
    pendingRecording=recording;
    if (lyricRecording!==lyricRecordingKey(recording)) loadLyrics(recording,reqId);
    if (!$('#fullCommentsOverlay').hidden) refreshCommentPage();
  };
  let stream = selectedStream, ticket = null;
  try {
    // A recording previously downloaded to this device remains playable
    // without a connection. Never promote an arbitrary URI from a shared list.
    const offline=navigator.onLine===false;
    const rescue=offline || !!failureChain.network || !!failedStream?.transport;
    const row=failureChain.manual || t;
    const saved = !t.localUri && !failedStream?.local && deviceDownloadFor(row,rescue);
    const local = localStream(saved || t);
    if (iosLocal(t) && !local) throw new Error('找不到本地文件');
    const reusable=!failedStream && recentAudio.some(r=>r.tier===mobPlayQual &&
      (sameQueueRecording(row,r.track) || sameSavedRecording(row,r.stream.recording)));
    if (!stream && !local && (rescue || reusable)) {
      stream=await findOfflineAudio(row,rescue,failedStream);
      if (!active()) return;
      if (offline && !stream) throw Object.assign(new Error('网络未连接'),{code:'NETWORK'});
    }
    ticket=backup || (!stream && !failedStream && nextAddresses.length ? takeNextAudio(t,job.signal) : null);
    if (backup) job.signal.addEventListener('abort',ticket.release,{once:true});
    if (!active()) return;
    if (!stream && !local && !ticket && !failedStream && !rescue && !failureChain.manual)
      stream=phoneChecks.take(row);
    if (!stream && !local && ticket?.join) {
      try { stream=await ticket.join(); }
      catch (error) {
        // A lookup started before pairing has not tried the desktop yet.
        if (!active() || ticket.desktopTried || !desktopCandidate(t)) throw error;
        stream=await desktopBackup(desktopCandidate(t),t,{quality:mobPlayQual},job.signal).catch(()=>null);
        if (!stream) throw error;
      }
    }
    if (!active()) return;
    if (stream?.desktop && stream.desktopRevision!==networkRevision && !stream.cacheOnly) {
      stream=fullyBuffered(await diskSnapshot(stream)) ? {...stream,cacheOnly:true} : null;
      if (!active()) return;
    }
    if (!stream && local) stream=saved && !rescue && !failedStream ? await upgradeCachedAudio(t,local,job.signal) : local;
    if (!stream) {
      const options={
        quality:mobPlayQual,signal:job.signal,ticket,skipDesktop:!!failedStream?.skipDesktop,
        onRecording:selectRecording,
        excludeIds:failedStream?.ids || [],
        excludeUrls:failedStream?.urls || [],
      };
      stream=await resolveWithDesktop(row,options,opts=>E.resolvePlayable(row,opts));
    }
    if (!active()) return;
    try {
      selectRecording(stream.recording);
      await openPlaybackStream(stream, position, job, !local);
      if (local && stream !== local && !stream.verifiedLossless) throw new Error('播放流已降级');
    } catch (err) {
      if (!active() || !local || stream === local) throw err;
      stream = local;
      await openPlaybackStream(local,position,job);
    }
    if (!active()) return;
    currentStream = stream;
    selectedSource=failureChain.manual || null;
    if (!t.cover_url && stream.cover) t.cover_url = stream.cover;
    t._resolvedSource = stream.sourceLabel || '在线';
    await Promise.all([playWithDeadline(job),job.format]);
    if (!active()) return;
    if (!stream.local) AttuneComparison.note(mobPlayQual,stream,stream.observed ? '实播 · 首次加载' : '探测 · 播放流待确认');
  } catch (error) {
    if (!active() || error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError' && stream && stream === currentStream) {
      // The WebView needs a user gesture. Keep the prepared media and defer
      // accounting until play() actually succeeds for this queue selection.
      deferredPlaybackStart = {request:reqId, track:t, recovering:!!failedStream && position > 0};
      syncPlayButtons(false);
      toast(inputPause.active ? '录音中，结束后可点播放' : '音频已就绪，请点播放');
      return;
    }
    if (!failedStream && !stream && navigator.onLine!==false && Native?.networkStatus) {
      // A VPN can reconnect without a WebView network or resume event.
      await Promise.race([checkPlaybackRoute(),new Promise(done=>setTimeout(done,150))]);
      if (!active()) return;
    }
    if (!failedStream && !stream && navigator.onLine!==false && $('#mobAltSrcModal').hidden &&
        revision!==networkRevision && !failureChain.changed) {
      failureChain.changed=true;
      return playAt(idx,true,position,null,failureChain);
    }
    const transport=['NETWORK','LOAD_TIMEOUT',2].includes(error.code);
    // Some providers pass the header probe but fail in the system decoder.
    // Try up to three distinct candidates, never looping on the same link.
    if (stream && (!stream.local || !t.localUri) && navigator.onLine!==false && $('#mobAltSrcModal').hidden &&
        (!failedStream || error.code!=='LOAD_TIMEOUT' && failedStream.attempts<2 && Date.now()-failedStream.started<12000 &&
          !failedStream.urls.includes(stream.effectiveUrl || stream.url))) {
      const failed=failedCandidate(stream,failedStream,{clipped:error.code==='PREVIEW',transport});
      return playAt(idx,true,position,failed,failureChain);
    }
    currentStream = null;
    audioDirect.removeAttribute('src');
    audioDirect.load();
    syncMobPlayQualUI();
    const offline = navigator.onLine === false;
    const reason = t.localUri ? '无法读取本地文件' : offline ? '已离线，联网后将重试本曲' :
      error.code === 'PREVIEW' ? '仅找到试听片段' :
      error.code === 'RESTRICTED' ? '平台限制访问，可尝试其他来源' :
      error.code === 'NETWORK' ? '连接中断，请重试' :
      error.code === 'BAD_AUDIO' ? '音源返回的内容无法播放' :
      error.code === 'NO_MATCH' ? '暂未找到可用音源' :
      /^(播放超时|音频加载|音频地址|解码失败|网络连接|音源仅返回)/.test(error.message) ? error.message :
      '本曲加载失败，请重试';
    playbackFailed(reason,position,!t.localUri && (offline || transport ||
      failedStream?.transport && error.code==='NO_MATCH'));
    return;
  } finally {
    if (reqId===playReq) pendingRecording=null;
    ticket?.release();
    endMediaOperation(job);
  }
  finishPlaybackStart(reqId, t, stream, (!!failedStream || !!failureChain.network) && position > 0);
}

function finishPlaybackStart(request, t, stream, recovering) {
  if (request !== playReq || t !== curTrack() || !stream || stream !== currentStream) return;
  deferredPlaybackStart = null;
  // A decoder may emit playing immediately before a stall or short end.
  // Wait for actual progress before forgiving a streak of broken sources.
  failureChain.startedAt=activeAudio.currentTime || 0;
  failureChain.route=networkRevision;
  keepActiveTicket(selectedSource || t,stream);
  prepareStandby();
  // A storage or metadata error must never cause a second play or clear src.
  reportPlayback();
  syncMobPlayQualUI();
  updateNowPlayingUI(t);
  followPlayingRecording();
  store.history = [{ ...t, played_at:Math.floor(Date.now()/1000), _alts: undefined }, ...store.history.filter(x => trackKey(x) !== trackKey(t))].slice(0, 200);
  const primArtist = String(t.singers || '').split(/[\/、,&]/)[0].trim();
  if (primArtist && !recovering) store.artistStats[primArtist] = (store.artistStats[primArtist] || 0) + 1;
  scheduleListeningSave();
  updateMediaSession(t);
  scheduleNextAudio();
  warmMobileQueue();
}

// The store includes every playlist. Keep its serialization off the first
// audible frame and coalesce quick skips, flushing when Android backgrounds us.
let listeningSavePending = false;
function flushListeningSave() {
  if (!listeningSavePending) return;
  listeningSavePending = false;
  saveStore();
}
function scheduleListeningSave() {
  if (listeningSavePending) return;
  listeningSavePending = true;
  if (document.hidden) flushListeningSave();
  else if (window.requestIdleCallback) window.requestIdleCallback(flushListeningSave,{timeout:1200});
  else setTimeout(flushListeningSave,200);
}
window.addEventListener('pagehide',flushListeningSave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushListeningSave();});

// Keep the selected track's position through a quiet launch, cancellation or
// resolution retry. A new selection resets it, as does successful playback.
let retryPosition = 0, reconnectSong = null;
function retryOnConnection(delay) {
  const pending = reconnectSong;
  if (!pending || navigator.onLine===false) return;
  clearTimeout(pending.timer);
  pending.timer=setTimeout(()=>{
    if (pending!==reconnectSong || navigator.onLine===false) return;
    if (pending.request!==playReq || pending.track!==curTrack() || currentStream ||
        mediaOperation || pending.until<Date.now()) {
      reconnectSong=null;
      return;
    }
    // Android can continue an existing session under the lock screen.
    // Other WebViews may require a visible page before restarting audio.
    if (document.hidden && !Native?.openAudioRoute) {
      pending.foreground=true;
      return;
    }
    playAt(qIdx,true,pending.position,null,failureChain);
  },typeof delay==='number' ? delay : 250);
}
// A VPN switch may leave navigator.onLine unchanged. On Android, compare
// the system route rather than invalidating useful audio on every RTT update.
let lastRoute='', routeCheck=0, lastValidation;
async function checkPlaybackRoute(event) {
  const revision=++routeCheck;
  let online=event?.type==='online';
  let route=navigator.connection?.type || '';
  if (Native?.networkStatus) {
    try {
      const state=await Native.networkStatus();
      if (revision!==routeCheck) return;
      if (state?.transport) route=[state.networkId,state.transport,!!state.vpn].join('/');
      if (typeof state?.validated==='boolean') {
        // Some mobile handovers keep the same network ID. A negative
        // Android validation alone never blocks access to domestic hosts.
        online ||= lastValidation===false && state.validated;
        lastValidation=state.validated;
      }
    } catch { /* Older clients only expose navigator.connection. */ }
  }
  if (revision!==routeCheck || navigator.onLine===false) return;
  const changed=!!(route && lastRoute && route!==lastRoute);
  if (route) lastRoute=route;
  if (!changed && !online) return;
  const changedTo=++networkRevision;
  songSelection.cancel();
  if (phoneChecks.active) {phoneChecks.reset();renderSearchList();} else phoneChecks.reset();
  E.resetPhoneSearch();
  deskLink=null;
  refreshSourcePairing();
  releaseStandby();
  retriedWarmTracks=new WeakSet();
  // A partial LAN stream cannot reach its old host on cellular. Keep
  // verified full files and force cache-only use after a network change.
  const relays=nextAddresses.filter(s=>s.stream?.desktop || (IOS && s.stream?.prefixId));
  if (relays.length) await Promise.all(relays.map(async slot=>{
    const stream=slot.stream, state=await diskSnapshot(stream);
    if (stream===slot.stream && fullyBuffered(state)) {
      slot.complete=true;
      slot.expires=Date.now()+state.ttlMs;
      stream.cacheOnly=true;
    }
  }));
  if (changedTo!==networkRevision) return;
  nextAddresses=nextAddresses.filter(slot=>{
    if (slot.stream && freshAddress(slot) && (slot.stream.desktop ? slot.stream.cacheOnly : slot.complete || slot.prefix?.bytes)) return true;
    slot.controller.abort();
    return false;
  });
  if (canWarmQueue()) {
    // Resume interrupted native writes even if WebView kept reporting online.
    lastDiskCheck=0;
    checkDiskWindow();
  }
  refreshWarmup();
  retryOnConnection();
}
window.addEventListener('online',retryOnConnection);
window.addEventListener('online',checkPlaybackRoute);
// Moving from Wi-Fi to cellular does not always change navigator.onLine.
if (IOS?.addListener) Promise.resolve(IOS.addListener('routeChanged',()=>{
  checkPlaybackRoute({type:'online'});
})).catch(()=>{});
navigator.connection?.addEventListener?.('change',checkPlaybackRoute);
function resumePlaybackRoute() {
  if (document.hidden) return;
  if (reconnectSong) retryOnConnection();
  checkPlaybackRoute();
}
document.addEventListener('resume',resumePlaybackRoute);
document.addEventListener('visibilitychange',resumePlaybackRoute);
checkPlaybackRoute();
function mobilePlaybackTime() {
  return !currentStream && retryPosition > 0 ? retryPosition : activeAudio.currentTime || 0;
}
function reportPlayback(reason='', position=0) {
  retryPosition = Number.isFinite(position) ? Math.max(0, position) : 0;
  const box = $('#playbackNotice');
  if (!box) return;
  box.hidden = !reason;
  $('#playbackSource').hidden = !curTrack();
  $('#playbackReason').textContent = reason;
}
$('#playbackRetry')?.addEventListener('click', () => {
  if (curTrack()) playAt(qIdx,true,retryPosition);
  else if (startupMissing) fillFirstQueue(true);
});
$('#playbackSource')?.addEventListener('click', openMobSwitchSourceModal);

// Exercise the actual Android interception and WebView decoder without
// changing the queue, audio focus, playback speed or system volume.
if (Native?.openAudioRoute && $('#playbackTestCard')) {
  $('#playbackTestCard').hidden = false;
  $('#playbackTest').onclick = async function () {
    if (this.disabled) return;
    this.disabled = true;
    const result = $('#playbackTestResult');
    result.textContent = '正在检测…';
    const job = new AbortController();
    const test = new Audio();
    test.muted = true;
    test.preload = 'auto';
    let timeout, poll;
    async function verify() {
      const route = await Native.openAudioRoute({diagnostic:true});
      if (job.signal.aborted) return;
      await loadMediaSource(route.url, .25, job, test);
      if (job.signal.aborted || Math.abs(test.duration-2) > .05 || !Number.isFinite(test.duration)) throw new Error();
      await test.play();
      if (job.signal.aborted) return;
      await new Promise((resolve, reject) => {
        poll = setInterval(() => {
          if (test.error) reject(new Error());
          else if (test.currentTime >= .7 && test.readyState >= 2) resolve();
        }, 80);
      });
    }
    try {
      await Promise.race([verify(), new Promise((_, reject) => { timeout = setTimeout(reject, 9000); })]);
      result.textContent = '播放自检通过';
    } catch {
      result.textContent = '播放自检失败';
    } finally {
      job.abort();
      clearInterval(poll);
      clearTimeout(timeout);
      test.pause();
      test.removeAttribute('src');
      test.load();
      this.disabled = false;
    }
  };
}

// Media controls reflect only the active decoder. A queued selection or a
// warmed URL must never start an Android foreground service on its own.
const nativeMedia = typeof Native?.updatePlayback==='function';
let publishedMedia=null, mediaBuffering=false;
function sendMediaState(state) {
  try {
    Promise.resolve(Native.updatePlayback(state)).catch(()=>{
      // A restricted background start can succeed when we regain focus.
      if (publishedMedia===state) publishedMedia=null;
    });
  } catch { publishedMedia=null; }
}
async function publishMediaArt(track,sessionId) {
  const url=coverVariant(track.cover_url,180);
  if (!url) return;
  // Reuse the existing, bounded image-only bridge and its CDN allowlist.
  const image=url.startsWith('data:image/') ? url : await nativeCover(url);
  if (!image || publishedMedia?.sessionId!==sessionId || curTrack()!==track || !currentStream) return;
  const prefix=/^data:image\/(?:jpeg|png|webp);base64,/i.exec(image);
  if (prefix && image.length<=512*1024)
    sendMediaState({...publishedMedia,positionMs:Math.round(1000*(activeAudio.currentTime||0)),
      artwork:image.slice(prefix[0].length)});
}
function notifyNativePlayback(t,playing) {
  if (!nativeMedia) return;
  if (!t) {
    if (publishedMedia) sendMediaState({stop:true});
    publishedMedia=null;
    return;
  }
  if (!playing && !publishedMedia) return;
  if (!currentStream) {
    // During source replacement the new row can already be selected while
    // the old decoder is pausing. Never combine the two songs' metadata.
    if (publishedMedia?.playing) {
      publishedMedia={...publishedMedia,playing:false,buffering:false};
      sendMediaState(publishedMedia);
    }
    return;
  }
  const duration=Number.isFinite(activeAudio.duration) && activeAudio.duration>0
    ? activeAudio.duration : Number(t.duration_sec) || 0;
  const state={
    sessionId:String(playReq), title:t.song_name || '知音', artist:t.singers || '', album:t.album || '',
    playing, buffering:playing && mediaBuffering, rate:activeAudio.playbackRate || 1,
    positionMs:Math.round(Math.max(0,activeAudio.currentTime || 0)*1000),
    durationMs:Math.round(Math.max(0,duration)*1000)
  };
  if (publishedMedia && Object.keys(state).every(k=>state[k]===publishedMedia[k])) return;
  const changed=publishedMedia?.sessionId!==state.sessionId;
  publishedMedia=state;
  sendMediaState(state);
  if (changed) publishMediaArt(t,state.sessionId).catch(()=>{});
}

let displayedCover;
function updateNowPlayingUI(t) {
  if (!t) return;
  if (!$('#fullCommentsOverlay').hidden) refreshCommentPage();
  const srcTxt = t._resolvedSource || cleanMobSourceBadge(t) || '音源';
  $('#npTitle').textContent = t.song_name || '未在播放';
  $('#npArtist').disabled = false;
  $('#npArtist').textContent = t.singers || '—';
  $('#npSwitchSrcLbl').textContent = srcTxt;
  $('#npSourceEmblem').innerHTML = sourceEmblem(srcTxt);
  $('#npSwitchSrcBtn').setAttribute('aria-label', srcTxt + '，切换音源');

  if ($('#flSongTitle')) $('#flSongTitle').textContent = t.song_name || '';
  if ($('#flSongArtist')) $('#flSongArtist').textContent = `${t.singers || ''}${srcTxt ? ' · ' + srcTxt : ''}`;
  // A quality/source refresh should not restart the record at twelve o'clock.
  const art = mobCoverImage(t.cover_url);
  if (displayedCover !== art || (t.cover_url && $('#npArtBox img[data-app-icon]'))) {
    setMobArtwork($('#flCoverImg'),t.cover_url);
    $('#npArtBox').innerHTML = art;
    $('#mpCov').innerHTML = art;
    displayedCover = art;
  }
  $('#mpTitle').textContent = t.song_name || '音乐';
  syncMobilePlayLabel();
  $('#npQueueBtn').setAttribute('aria-label', queue.length ? '待播清单，' + queue.length + ' 首' : '待播清单');
  syncCarNowPlaying(t);
  syncFavUI();
  syncDlUI();
}

function syncCarNowPlaying(t) {
  if (!t) return;
  const srcTxt = t._resolvedSource || cleanMobSourceBadge(t);
  if ($('#carTitle')) $('#carTitle').textContent = t.song_name || 'Attune';
  if ($('#carArtist')) $('#carArtist').textContent = `${t.singers || ''}${srcTxt ? ' · ' + srcTxt : ''}`;
  if ($('#carSwitchSrcBtn')) $('#carSwitchSrcBtn').textContent = srcTxt ? `音源:${srcTxt}` : '换源';
  if ($('#carCover')) $('#carCover').innerHTML = mobCoverImage(t.cover_url);
  if ($('#carBg')) $('#carBg').style.backgroundImage = t.cover_url ? `url("${t.cover_url}")` : '';
}

function syncRowHighlight() {
  const cur = curTrack(), ck = cur ? trackKey(cur) : '';
  $$('.t-row').forEach(r => r.classList.toggle('playing', Boolean(ck && r.dataset.tk === ck)));
  $$('#carTrackList .car-trow').forEach(r => r.classList.toggle('playing', Boolean(ck && r.dataset.tk === ck)));
}

function syncMobilePlayLabel() {
  const action = activeTab === 'player' ? (lastPlayingState ? '暂停' : '播放') : '返回播放页';
  $('#stbCenterBtn').setAttribute('aria-label', [action, curTrack()?.song_name].filter(Boolean).join(' · '));
}

function syncPlayButtons(playing) {
  const p = Boolean(playing);
  if (lastPlayingState !== p) {
    lastPlayingState = p;
    recordDeck.classList.toggle('is-playing', p);
    syncMobilePlayLabel();
    $('#npPlayBtn').innerHTML = p ? ICON_PAUSE_RING : ICON_PLAY_RING;
    if ($('#flPlayBtn')) $('#flPlayBtn').innerHTML = p ? ICON_PAUSE_MINI : ICON_PLAY_MINI;
    if ($('#mpCov')) $('#mpCov').classList.toggle('spinning', p);
    if ($('#carPlayBtn')) {
      $('#carPlayBtn').innerHTML = p
        ? `<svg viewBox="0 0 24 24" width="34" height="34"><rect x="6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/></svg>`
        : `<svg viewBox="0 0 24 24" width="34" height="34"><polygon points="7.5,4.5 20,12 7.5,19.5" fill="currentColor"/></svg>`;
    }
  }
  mediaBuffering=false;
  notifyNativePlayback(curTrack(),p);
  if (!nativeMedia && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.playbackState = !curTrack() ? 'none' : p ? 'playing' : 'paused';
      if (!curTrack()) {
        navigator.mediaSession.metadata=null;
        navigator.mediaSession.setPositionState?.();
      }
    } catch {}
  }
  if (p) startMobKaraokeLoop();
}

function togglePlayPause() {
  if (inputPause.active) {
    const pending=inputPause.pending;
    inputPause.cancel();
    toast(pending ? '已取消录音后继续播放' : '录音中，暂不播放');
    return;
  }
  songSelection.cancel();
  handoffRevision++;
  if (advanceTimer) {
    pauseListening();
    reportPlayback('',retryPosition);
    return;
  }
  const cur = curTrack();
  if (!cur) {
    const list = chartCache[activeChart] || chartCache.taste || chartCache.hot || [];
    if (list.length) startQueue(list, 0, true);
    else switchTab('discover');
    return;
  }
  if (mediaOperation && !mediaOperation.commit && (!currentStream || activeAudio.readyState < 2)) {
    mediaOperation.abort();
    endMediaOperation(mediaOperation);
    currentStream = null;
    activeAudio.removeAttribute('src');
    activeAudio.load();
    syncMobPlayQualUI();
    toast('已取消加载');
    return;
  }
  if (!activeAudio.src || activeAudio.error) {
    playAt(qIdx, true, activeAudio.error ? activeAudio.currentTime || retryPosition : retryPosition);
    return;
  }
  if (activeAudio.paused) {
    const request = playReq, stream = currentStream;
    const pending = deferredPlaybackStart;
    playWithDeadline().then(() => {
      if (pending && pending === deferredPlaybackStart && pending.request === request && pending.track === cur) {
        finishPlaybackStart(request, cur, stream, pending.recovering);
      }
    }, err => {
      if (request === playReq && curTrack() === cur && currentStream === stream && err.name !== 'AbortError') {
        if (err.name === 'NotAllowedError') return toast('请点播放继续，不用重新加载');
        recoverInterruptedTrack();
      }
    });
  } else pauseListening();
}

function animateSwipeTransition(dir, cb) {
  const card = $('#spStageCard');
  if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { cb(); return; }
  cb(); // start resolving immediately, inside the user activation
  if (card.animate) {
    pageMotion?.cancel();
    pageMotion=card.animate([
      {transform:`translate3d(0,${dir==='next'?16:-16}px,0) scale(.985)`,opacity:.72},
      {transform:'translate3d(0,0,0) scale(1)',opacity:1}
    ],{duration:240,easing:'cubic-bezier(.22,.76,.18,1)'});
  }
}

function playNext(isAuto = false) {
  if (!queue.length) return;
  if (isAuto && repeatMode === 'one' && !queue[qIdx+1]?._queuedNext) { activeAudio.currentTime = 0; activeAudio.play().catch(() => {}); return; }
  const next = upcomingQueueIndex(!isAuto);
  if (next >= 0) playAt(next,true);
  else if (queue.length===1 && (!isAuto || repeatMode==='all')) playAt(0,true);
}

function playPrev(forcePrevious = false) {
  if (!queue.length) return;
  if (!forcePrevious && activeAudio.currentTime > 5) { activeAudio.currentTime = 0; return; }
  playAt((qIdx - 1 + queue.length) % queue.length, true);
}

const inputPause=AttunePlayback.recording({
  media:()=>activeAudio,
  identity:()=>playReq,
  resume:()=>{if (activeAudio.src && !advanceTimer && !mediaOperation) togglePlayPause();}
});
const inputBridge=Native?.getAudioState ? Native : window.Capacitor?.Plugins?.AttuneLyrics;
if (inputBridge?.addListener && (inputBridge.getAudioState || inputBridge.configurePlayback)) {
  let revision=0;
  const refresh=async()=>{
    const before=revision;
    try {
      const state=await inputBridge.getAudioState?.();
      if (state && revision===before) inputPause.change(state);
    } catch {}
  };
  Promise.resolve(inputBridge.addListener('recordingChanged',event=>{
    revision++;
    inputPause.change(event);
  })).then(refresh).catch(()=>{});
  if (inputBridge.configurePlayback) Promise.resolve(inputBridge.addListener('outputDisconnected',pauseListening)).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) refresh();});
}
function handleMediaControl({action,positionMs}) {
  if (action==='pause' || action==='stop') inputPause.cancel();
  if (!curTrack()) return;
  if (action==='pause' || action==='stop') {
    pauseListening();
    if (action==='stop') notifyNativePlayback(null,false);
  } else if (action==='play') {
    if (activeAudio.paused && !mediaOperation && !advanceTimer) togglePlayPause();
  } else if (action==='previous') playPrev(true);
  else if (action==='next') playNext(false);
  else if (action==='seek' && currentStream && !mediaOperation?.commit &&
           Number.isFinite(positionMs) && Number.isFinite(activeAudio.duration)) {
    activeAudio.currentTime=Math.max(0,Math.min(activeAudio.duration,positionMs/1000));
  }
}
if (nativeMedia && Native.addListener)
  Promise.resolve(Native.addListener('mediaControl',handleMediaControl)).catch(()=>{});
function syncMediaClock() {
  if (!currentStream || mediaOperation?.commit) return;
  if (nativeMedia) return notifyNativePlayback(curTrack(),!activeAudio.paused && !activeAudio.ended);
  const {duration,playbackRate,currentTime}=activeAudio;
  if (Number.isFinite(duration) && duration>0 && navigator.mediaSession?.setPositionState) {
    try { navigator.mediaSession.setPositionState({
      duration,playbackRate,position:Math.min(duration,Math.max(0,currentTime))
    }); } catch {}
  }
}
for (const event of ['seeked','durationchange','ratechange']) {
  audioDirect.addEventListener(event,()=>{
    syncMediaClock();
  });
}
audioDirect.addEventListener('timeupdate',()=>{
  // Some WebViews resume the clock without delivering a second playing event.
  if (publishedMedia?.buffering && !activeAudio.paused && activeAudio.readyState>=3 &&
      Math.abs(activeAudio.currentTime*1000-publishedMedia.positionMs)>100) {
    mediaBuffering=false;
    syncMediaClock();
  }
});
audioDirect.addEventListener('waiting',()=>{
  if (currentStream && !activeAudio.paused && !mediaOperation?.commit) {
    mediaBuffering=true;
    syncMediaClock();
  }
});
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden && nativeMedia && !publishedMedia) syncMediaClock();
});

function updateMediaSession(t) {
  syncMediaClock();
  if (nativeMedia || !('mediaSession' in navigator) || !t) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.song_name, artist: t.singers, album: t.album || 'Attune',
      artwork: t.cover_url ? [{ src: t.cover_url }] : [],
    });
  } catch {}
  for (const [key,action] of Object.entries({
    play:'play', pause:'pause', previoustrack:'previous', nexttrack:'next', seekto:'seek', stop:'stop'
  })) {
    try {
      navigator.mediaSession.setActionHandler(key,details=>handleMediaControl({
        action,positionMs:details?.seekTime*1000
      }));
    } catch {}
  }
}

// Keep the player, lyrics and comments together, bounded at both ends.
// Vertical swipes on the artwork change tracks. Text keeps native scrolling.
function bindListenSwipe(view,index) {
  const body = listenPanes[index] || view;
  const queuePanel = index===3;
  let drag, frame = 0, skipClick = false;
  function follow() {
    frame=0;
    if (!drag) return;
    if (!queuePanel && drag.axis==='x' && listenViews[drag.to]) {
      body.style.removeProperty('transform');
      body.classList.remove('following-drag');
      previewSlide(index,drag.to,drag.dx);
      return;
    }
    clearSlide();
    body.classList.add('following-drag');
    const x=drag.axis==='x'? Math.tanh(drag.dx/120)*(queuePanel && drag.dx<0?70:12) : 0;
    const y=drag.axis==='y'? Math.tanh(drag.dy/125)*32 : 0;
    body.style.transform='translate3d('+x+'px,'+y+'px,0)';
  }
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame=0;
    if (drag?.axis) {
      body.style.removeProperty('transform');
      body.classList.remove('following-drag');
    }
    drag=null;
  }
  function cancel() {
    if (!drag) return;
    reset();
    clearSlide();
  }
  view.addEventListener('pointerdown',e=>{
    cancel();
    skipClick=false;
    if (!e.isPrimary || e.button!==0 || activeTab!=='player' || (!queuePanel && index!==listenPage) ||
        e.clientX<20 || e.clientX>innerWidth-20 || window.getSelection()?.isCollapsed===false ||
        e.target.closest('button,input,textarea,select,a,.sp-seek-wrap,.fl-tools-strip,.np-cmt-plats,form')) return;
    clearSlide();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp};
  });
  view.addEventListener('pointermove',e=>{
    if (!drag || e.pointerId!==drag.id) return;
    if ((!queuePanel && index!==listenPage) || activeTab!=='player') return cancel();
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx),Math.abs(dy))<9) return;
      if (Math.abs(dx)>1.28*Math.abs(dy)) drag.axis='x';
      else if (Math.abs(dy)>1.3*Math.abs(dx)) drag.axis='y';
      else return;
      if (drag.axis==='y' && index!==0) return reset();
      if (e.isTrusted) view.setPointerCapture?.(e.pointerId);
      skipClick=true;
      cancelEntrance(body);
      pageMotion?.cancel();
    }
    drag.dx=dx; drag.dy=dy;
    drag.to=listenNeighbor(index,dx);
    if (!quietMotion.matches && !frame) frame=requestAnimationFrame(follow);
  });
  view.addEventListener('pointerup',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const {x,y,axis,stamp}=drag;
    // A fast flick or reversal can end before the pending frame runs.
    // Settle from the final pointer position, even on a busy WebView.
    if (axis==='x' && !queuePanel && !quietMotion.matches && activeTab==='player' && index===listenPage) {
      if (frame) cancelAnimationFrame(frame);
      drag.dx=e.clientX-x;
      drag.to=listenNeighbor(index,drag.dx);
      follow();
    }
    const recoil=body.style.transform;
    reset();
    if (!axis || activeTab!=='player' || (!queuePanel && index!==listenPage)) return clearSlide();
    const dx=e.clientX-x, dy=e.clientY-y, ax=Math.abs(dx), ay=Math.abs(dy);
    const threshold=e.timeStamp-stamp<180 ? 30 : Math.min(78,innerWidth*.19);
    if (axis==='x') {
      const target=listenNeighbor(index,dx);
      const commit=ax>=threshold && ax>ay*1.25;
      if (queuePanel && commit && dx<0) return closeQueueSheet();
      if (!queuePanel && slide) return settleSlide(commit && slide.to===target);
      if (!queuePanel && commit && listenViews[target]) return showListenPage(target);
    } else if (index===0 && ay>=50 && ay>ax*1.3 && queue.length) {
      if (dy<0) animateSwipeTransition('next',()=>playNext(false));
      else animateSwipeTransition('prev',()=>playPrev(true));
      return;
    }
    if (recoil && !queuePanel) enterPage(body,0,recoil,160);
  });
  view.addEventListener('click',e=>{
    if (skipClick && e.detail) { e.preventDefault();e.stopPropagation(); }
    skipClick=false;
  },true);
  view.addEventListener('pointercancel',cancel);
  view.addEventListener('lostpointercapture',e=>{ if (e.target===view && e.pointerId===drag?.id) cancel(); });
  window.addEventListener('blur',cancel);
}
listenViews.forEach(bindListenSwipe);
bindListenSwipe($('#queueSheet .queue-panel'),3);

// Player Action Buttons
$('#npFavBtn').onclick = () => toggleFavorite(curTrack());
$('#npAddPlBtn').onclick = () => {
  $('#playerMoreModal').hidden = true;
  openAddToPlModal(curTrack());
};
$('#npDlBtn').onclick = () => {
  $('#playerMoreModal').hidden = true;
  downloadMobileTrack(curTrack(), $('#npDlBtn'));
};
$('#npArtist').onclick = () => {
  const cur = curTrack();
  const ar = cur ? String(cur.singers || '').split(/[\/、,&]/)[0].trim() : '';
  if (!ar || ar === '—') return;
  $('#searchInput').value = ar;
  $('#searchClearBtn').hidden = false;
  searchOrigin = 'player';
  switchTab('discover');
  setSearchScope('songs');
  runSearch();
};

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented && unwindPage()) event.preventDefault();
});

// Only the artwork spins. Keep highlights fixed in screen space, and let
// the compositor hold its angle during pauses and background playback.
const recordDeck = $('#recordDeck');
const artButton = $('#playerArtBtn');
function displayPlayerArt(mode) {
  const vinyl = mode !== 'cover';
  recordDeck.dataset.art = vinyl ? 'vinyl' : 'cover';
  artButton.dataset.art = recordDeck.dataset.art;
  artButton.title = vinyl ? '切换为静态封面' : '切换为黑胶唱片';
  artButton.setAttribute('aria-label', artButton.title);
  artButton.querySelector('span').textContent = artButton.title;
}
displayPlayerArt(localStorage.getItem('attune_mob_player_art'));
artButton.onclick = () => {
  displayPlayerArt(recordDeck.dataset.art === 'vinyl' ? 'cover' : 'vinyl');
  $('#playerMoreModal').hidden=true;
  $('#plMoreMenuBtn').focus({preventScroll:true});
  localStorage.setItem('attune_mob_player_art', recordDeck.dataset.art);
};
function syncRecordVisibility() {
  recordDeck.classList.toggle('page-hidden', document.hidden);
}
document.addEventListener('visibilitychange', syncRecordVisibility);
syncRecordVisibility();

// More Options Sheet (Shuffle, Repeat, Sleep Timer, Copy)
$('#plMoreMenuBtn').onclick = () => {
  const cur = curTrack();
  if ($('#pmoreSongTitle')) $('#pmoreSongTitle').textContent = cur ? cur.song_name : '更多操作';
  $('#playerMoreModal').hidden = false;
};
$('#playerMoreCloseBtn').onclick = () => { $('#playerMoreModal').hidden = true; };
$('#playerMoreBg').onclick = () => { $('#playerMoreModal').hidden = true; };

$('#npShuffleBtn').onclick = () => {
  shuffleOn = !shuffleOn;
  resetUpcoming();
  $('#npShuffleBtn span').textContent = shuffleOn ? '随机播放：开' : '随机播放：关';
  if ($('#carShuffleBtn')) $('#carShuffleBtn').classList.toggle('on', shuffleOn);
  toast(shuffleOn ? '已开启随机播放' : '已关闭随机播放');
};
$('#npRepeatBtn').onclick = () => {
  const order = ['all', 'one', 'off'];
  repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
  resetUpcoming();
  const txt = { all: '列表循环', one: '单曲循环', off: '顺序播放' }[repeatMode];
  $('#npRepeatBtn span').textContent = `循环：${txt}`;
  toast(`循环模式：${txt}`);
};
$('#pmoreSleepBtn').onclick = () => {
  const steps = [0, 15, 30, 60];
  sleepMinutes = steps[(steps.indexOf(sleepMinutes) + 1) % steps.length];
  clearTimeout(sleepTimerId);
  if (sleepMinutes > 0) {
    $('#pmoreSleepBtn span').textContent = `睡眠定时：${sleepMinutes} 分钟`;
    sleepTimerId = setTimeout(() => {
      pauseListening();
      sleepMinutes = 0;
      $('#pmoreSleepBtn span').textContent = '睡眠定时：关闭';
    }, sleepMinutes * 60000);
    toast(`已开启 ${sleepMinutes} 分钟睡眠定时`);
  } else {
    $('#pmoreSleepBtn span').textContent = '睡眠定时：关闭';
    toast('已关闭睡眠定时');
  }
};
$('#pmoreCopySongBtn').onclick = () => {
  const cur = curTrack();
  if (!cur) return;
  navigator.clipboard?.writeText(`${cur.song_name} - ${cur.singers}`).then(() => toast('已复制歌名与歌手')).catch(() => {});
  $('#playerMoreModal').hidden = true;
};

// Audio Events, Listening Duration Meter & Seek Bar
let seeking = false;
let lastDurationTickAt = 0;
function recoverInterruptedTrack(clipped = false) {
  if (!curTrack() || !currentStream || mediaOperation) return;
  clearStallWatch();
  const position = activeAudio.currentTime || 0;
  if ((recoveredOnce && failureChain?.route===networkRevision) || !$('#mobAltSrcModal').hidden ||
      curTrack().localUri) {
    const networkError=!clipped && !currentStream.local;
    activeAudio.pause();
    currentStream=null;
    activeAudio.removeAttribute('src');
    activeAudio.load();
    syncMobPlayQualUI();
    playbackFailed(navigator.onLine===false ? '已离线，联网后将重试本曲' :
      clipped ? '仅找到试听片段' : '播放中断，已保留进度',position,networkError);
    return;
  }
  // A manually chosen source can also expire. Resolve alternatives against
  // that recording so a live version never turns into a studio recording.
  const failed=failedCandidate(currentStream,null,{clipped,transport:!clipped,manual:selectedSource,interrupted:true});
  return playAt(qIdx,true,position,failed,failureChain);
}
function watchBuffering() {
  if (stallTimer || mediaOperation || !currentStream || activeAudio.paused || activeAudio.ended) return;
  stopMetadataWarmup();
  // A transient stall (including a seek) is not a queue change. Retain
  // prepared bytes and restart scheduling once the decoder catches up.
  warmupDeferred=true;
  const stream=currentStream, position=activeAudio.currentTime;
  checkPlaybackRoute();
  // A stalled download is harmless while buffered frames keep playing.
  // An actual stall needs a short grace period for native Range recovery.
  stallTimer=setTimeout(()=>{
    stallTimer=0;
    if (currentStream!==stream || mediaOperation || activeAudio.paused || activeAudio.ended) return;
    if (seeking || activeAudio.seeking) return watchBuffering();
    if (Math.abs(activeAudio.currentTime-position)<.1) recoverInterruptedTrack();
    else if (activeAudio.readyState<3) watchBuffering();
    else refreshWarmup();
  }, standby?.ticket ? 1900 : 2500);
}
audioDirect.addEventListener('waiting', watchBuffering);
audioDirect.addEventListener('stalled', watchBuffering);
audioDirect.addEventListener('error', () => {
  if (audioDirect.error && !mediaOperation && currentStream && !audioDirect.ended &&
      (!audioDirect.paused || lastPlayingState || interruptedOnPause===currentStream)) recoverInterruptedTrack();
});
audioDirect.addEventListener('play', () => { if (!inputPause.started()) return; lastDurationTickAt = Date.now(); syncPlayButtons(true); });
audioDirect.addEventListener('playing', () => {
  if (audioDirect.paused) return;
  if (currentStream) reportPlayback();
  clearStallWatch(); lastDurationTickAt = Date.now(); syncPlayButtons(true);
  scheduleNextAudio();
  if (!mediaOperation) prepareStandby();
});
audioDirect.addEventListener('pause', () => {
  inputPause.paused();
  // A decoder failure may set paused before delivering the error event.
  // Recover that stream, but never resume after a user-initiated pause.
  interruptedOnPause=audioDirect.error && lastPlayingState && !mediaOperation ? currentStream : null;
  clearStallWatch();
  lastDurationTickAt=0;
  syncPlayButtons(false);
});
audioDirect.addEventListener('ended', () => {
  // Discard queued events from an old src and short/error responses; neither
  // indicates that the listener has finished the newly selected song.
  if (!currentStream || mediaOperation?.commit || !audioDirect.ended) return;
  clearStallWatch();
  lastDurationTickAt = 0;
  syncPlayButtons(false);
  const end = audioDirect.currentTime || 0;
  const clipped = !currentStream.local && E.truncatedAudio(curTrack(),end,currentStream.recording);
  if (end + 2 < audioDirect.duration || clipped || audioDirect.error) {
    recoverInterruptedTrack(clipped);
    return;
  }
  playNext(true);
});
audioDirect.addEventListener('seeked', () => {
  if (currentStream && !mediaOperation?.commit) syncLyrics(activeAudio.currentTime || 0, true);
});
audioDirect.addEventListener('durationchange', () => {
  if (currentStream && !mediaOperation?.commit && audioDirect.readyState >= 1)
    followPlayingRecording();
});
function setPlayerDuration(d) {
  d=Number.isFinite(d) && d>0 ? d : 0;
  $('#npDurTime').textContent = E.fmtSec(d);
  if ($('#carDurTime')) $('#carDurTime').textContent = E.fmtSec(d);
}
audioDirect.addEventListener('loadedmetadata', () => {
  const d=audioDirect.duration;
  if (!E.truncatedAudio(curTrack(),d,currentStream?.recording)) setPlayerDuration(d);
});
audioDirect.addEventListener('timeupdate', () => {
  // Some WebViews start the clock before they can buffer ahead and do
  // not send another 'playing' event. Resume both lanes exactly once.
  if (warmupDeferred && !nextAudioTimer && canWarmAudio()) {
    warmupDeferred = false;
    scheduleNextAudio();
    warmMobileQueue();
  }
  // Reserve a few seconds for decoder startup, accounting for slow playback.
  // A loop or a burst of timeupdate events must not repeatedly renew URLs.
  if (currentStream && !mediaOperation && !audioDirect.paused) {
    if (failureChain && (recoveredOnce || failureChain.tried.size || failureChain.network) &&
        audioDirect.currentTime-failureChain.startedAt>=5) {
      failureChain.tried.clear();
      failureChain.network=0;
      recoveredOnce=false;
    }
    if (!standby || Date.now()-standby.started>=NEXT_AUDIO_TTL-5000) prepareStandby();
  }
  if (currentStream && !audioDirect.paused) checkDiskWindow();
  const remaining = audioDirect.duration - audioDirect.currentTime;
  const nearingEnd = remaining>0 && remaining<=25;
  // Very short-lived links may expire even after the 25-second refresh.
  // Give the immediate successor one last renewal near the actual boundary.
  const finalWindow=nearingEnd && remaining/playSpeed<=5 && refreshedAddressFor===playReq && finalRefreshFor!==playReq;
  if (nextAddresses.length && !nextAudioTimer && (nearingEnd ? refreshedAddressFor!==playReq || finalWindow :
      nextAddresses.some(slot=>!freshAddress(slot,4000,true))) && canWarmAudio()) {
    const horizon = 4000 + (nearingEnd ? 1000 * remaining / playSpeed : 0);
    const successor=finalWindow && queue[upcomingQueueIndex()];
    const renew=slot=>(!finalWindow || slot.track===successor) && !freshAddress(slot,horizon,!nearingEnd);
    if (nextAddresses.some(renew)) {
      if (finalWindow) finalRefreshFor=playReq;
      if (nearingEnd) refreshedAddressFor = playReq;
      nextAddresses = nextAddresses.filter(slot=>{
        if (!renew(slot)) return true;
        slot.controller.abort();
        return false;
      });
      scheduleNextAudio();
    }
  }
  if (!audioDirect.paused && lastDurationTickAt > 0) {
    const now = Date.now();
    const delta = (now - lastDurationTickAt) / 1000;
    if (delta >= 1 && delta < 15) {
      store.listenSeconds = (store.listenSeconds || 0) + delta;
      const hr = new Date().getHours();
      store.hourStats[hr] = (store.hourStats[hr] || 0) + delta;
      lastDurationTickAt = now;
      if (Math.floor(store.listenSeconds) % 15 === 0) scheduleListeningSave();
    } else if (delta >= 15) {
      lastDurationTickAt = now;
    }
  }
  if (lastPlayingState !== !audioDirect.paused) syncPlayButtons(!audioDirect.paused);
  const c = mobilePlaybackTime();
  if (!seeking) showMobileProgress(c, audioDirect.duration || curTrack()?.duration_sec);
  if (!mediaOperation?.commit) syncLyrics(c);
});

function showMobileProgress(c, duration) {
  const value = duration > 0 ? Math.min(1000, Math.round(c / duration * 1000)) : 0;
  $('#npCurTime').textContent = c > .5 ? E.fmtSec(c) : '0:00';
  setSeekValue(value);
  if ($('#carCurTime')) $('#carCurTime').textContent = $('#npCurTime').textContent;
  if ($('#carSeek')) $('#carSeek').value = value;
}

function setSeekValue(value) {
  const range = $('#npSeek');
  range.value = value;
  const progress = `${Number(range.value) / 10}%`;
  range.style.setProperty('--progress', progress);
  $('#stbMusicPill').style.setProperty('--progress', progress);
  range.setAttribute('aria-valuetext', `${$('#npCurTime').textContent} / ${$('#npDurTime').textContent}`);
}
function endScrub() {
  seeking = false;
  $('.sp-seek-wrap').classList.remove('scrubbing');
}
function cancelScrub() {
  if (!seeking) return;
  endScrub();
  showMobileProgress(mobilePlaybackTime(), activeAudio.duration || curTrack()?.duration_sec);
}
$('#npSeek').addEventListener('pointercancel', cancelScrub);
$('#npSeek').addEventListener('blur', cancelScrub);
$('#npSeek').addEventListener('input', () => {
  seeking = true;
  $('.sp-seek-wrap').classList.add('scrubbing');
  if (isFinite(activeAudio.duration)) {
    const targetTime = Number($('#npSeek').value) / 1000 * activeAudio.duration;
    $('#npCurTime').textContent = targetTime > .5 ? E.fmtSec(targetTime) : '0:00';
  }
  setSeekValue($('#npSeek').value);
});
$('#npSeek').addEventListener('change', () => {
  if (isFinite(activeAudio.duration)) {
    activeAudio.currentTime = (Number($('#npSeek').value) / 1000) * activeAudio.duration;
  } else {
    cancelScrub();
    return;
  }
  endScrub();
});

// Queue Drawer
let queueObserver;
function openQueueSheet() {
  const drawer=$('#queueSheet');
  renderQueueList();
  drawer.inert=false;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden','false');
  const list=$('#queueList'), current=list.children[qIdx];
  if (current) list.scrollTop=Math.max(0,current.offsetTop-list.offsetTop-current.offsetHeight);
}
function closeQueueSheet() {
  queueObserver?.disconnect();
  const drawer=$('#queueSheet');
  drawer.inert=true;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
}
function renderQueueList() {
  if ($('#queueTitle')) $('#queueTitle').textContent = `待播清单 (${queue.length})`;
  $('#npQueueBtn').setAttribute('aria-label', queue.length ? '待播清单，' + queue.length + ' 首' : '待播清单');
  queueObserver?.disconnect();
  queueObserver=null;
  const ul = $('#queueList');
  if (!ul) return;
  ul.innerHTML = '';
  if (!queue.length) { ul.innerHTML = `<li class="empty-box">当前待播清单为空</li>`; return; }
  const rows=document.createDocumentFragment();
  const downloaded=new Set(store.downloads.map(trackKey));
  const row=i=>createRow(queue[i],{downloaded,onPlay:()=>{closeQueueSheet();playAt(i,true);}});
  // Long playlists keep a stable scrollbar. Only populate rows near the
  // current recording and incoming viewport, never decode all covers at once.
  if (queue.length>64 && window.IntersectionObserver) {
    queueObserver=new IntersectionObserver((entries,observer)=>{
      if (observer!==queueObserver || !$('#queueSheet').classList.contains('open')) return;
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.replaceWith(row(Number(target.dataset.queueSlot)));
      }
    },{root:ul,rootMargin:'490px 0px'});
  }
  for (let i=0;i<queue.length;i++) {
    if (!queueObserver || Math.abs(i-qIdx)<=18) rows.appendChild(row(i));
    else {
      const slot=document.createElement('li');
      slot.dataset.queueSlot=String(i);
      slot.setAttribute('aria-hidden','true');
      rows.appendChild(slot);
      queueObserver.observe(slot);
    }
  }
  ul.appendChild(rows);
}
$('#npQueueBtn').onclick = openQueueSheet;
$('#queueCloseBtn').onclick = closeQueueSheet;
$('#queueBackdrop').onclick = closeQueueSheet;
function showEmptyQueue() {
  updateNowPlayingUI({song_name:'待播清单为空', singers:'去「发现」选择歌曲'});
  $('#npArtist').disabled = true;
  $('#mpTitle').textContent = '音乐';
  $('#npDurTime').textContent = '0:00';
  if ($('#carDurTime')) $('#carDurTime').textContent = '0:00';
  showMobileProgress(0, 0);
  clearMobileLyrics();
  syncRowHighlight();
  syncPlayButtons(false);
  syncMobPlayQualUI();
}
$('#queueClearBtn').onclick = () => {
  songSelection.cancel();
  cancelAutoAdvance();
  releaseStandby();
  upcomingDraw = null;
  waitingForPlay = null;
  discardNextAudio();
  stopMetadataWarmup();
  deferredPlaybackStart = null;
  ++commentRequest;
  mobCmtData = null;
  lastCmtKey = '';
  ++playReq;
  waitingForPlay = reconnectSong = null;
  mediaOperation?.abort();
  endMediaOperation(mediaOperation);
  recentAudio=[];
  queue = []; qIdx = -1; currentStream = selectedSource = pendingRecording = null;
  reportPlayback();
  endScrub();
  activeAudio.pause();
  activeAudio.removeAttribute('src');
  activeAudio.load();
  // A missing snapshot is a first launch or an upgrade. Explicitly clearing
  // the queue must not make launch repopulate it from history or a chart.
  saveJSON('attune_mob_last_queue_v1', {cleared:true, tracks:[], idx:0});
  launch.clear();
  showEmptyQueue();
  renderQueueList();
  toast('已清空待播队列');
};

// Car Cockpit Deck
async function syncCarDeck(deck) {
  carDeckTab = deck || 'drive';
  $$('#carDeckTabs [data-cdeck]').forEach(b => b.classList.toggle('active', b.dataset.cdeck === carDeckTab));
  const ul = $('#carTrackList');
  if (!ul) return;
  let tracks = [];
  if (carDeckTab === 'fav') tracks = favPlaylist().tracks || [];
  else if (carDeckTab === 'queue') tracks = queue || [];
  else if (carDeckTab === 'hot' || carDeckTab === 'taste') tracks = await loadChart(carDeckTab, false);
  else {
    if (!carDriveCache.length) {
      const [drive] = await E.browseMobilePlaza('all', '驾车兜风', 1).catch(() => []);
      carDriveCache = drive ? await publicTracks(drive).catch(() => []) : [];
    }
    tracks = carDriveCache;
  }
  const ck = curTrack() ? trackKey(curTrack()) : '';
  ul.innerHTML = tracks.map((t, i) => `
    <li class="car-trow${ck && trackKey(t) === ck ? ' playing' : ''}" data-cidx="${i}" data-tk="${esc(trackKey(t))}">
      ${mobCoverImage(t.cover_url)}
      <div class="car-trow-meta"><strong>${esc(t.song_name)}</strong><small>${esc(t.singers)}</small></div>
    </li>`).join('');
  ul.querySelectorAll('.car-trow').forEach(li => {
    li.onclick = () => {
      const idx = Number(li.dataset.cidx);
      if (carDeckTab === 'queue') playAt(idx, true); else startQueue(tracks, idx, true);
    };
  });
}
$$('#carDeckTabs [data-cdeck]').forEach(b => { b.onclick = () => syncCarDeck(b.dataset.cdeck); });
if ($('#carPlayBtn')) $('#carPlayBtn').onclick = togglePlayPause;
if ($('#carPrevBtn')) $('#carPrevBtn').onclick = playPrev;
if ($('#carNextBtn')) $('#carNextBtn').onclick = () => playNext(false);
if ($('#carFavBtn')) $('#carFavBtn').onclick = () => toggleFavorite(curTrack());
if ($('#carShuffleBtn')) $('#carShuffleBtn').onclick = () => $('#npShuffleBtn').click();
if ($('#carQualBtn')) $('#carQualBtn').onclick = () => { $('#mobPlayQualModal').hidden = false; };
if ($('#carDeskLrcBtn')) $('#carDeskLrcBtn').onclick = toggleMobileDeskLrc;
if ($('#carSeek')) {
  $('#carSeek').addEventListener('input', () => { seeking = true; });
  $('#carSeek').addEventListener('change', () => { if (isFinite(activeAudio.duration)) activeAudio.currentTime = (Number($('#carSeek').value) / 1000) * activeAudio.duration; seeking = false; });
}

// ---------------- Progressive Karaoke Lyrics (2-Line Stage + Full-Screen Overlay) ----------------
function applyLrcSize() {
  lrcSize = Math.min(30, Math.max(15, lrcSize));
  document.documentElement.style.setProperty('--lrc-size', `${lrcSize}px`);
  localStorage.setItem('attune_mob_lrc_size', String(lrcSize));
}
applyLrcSize();
$('#lrcSizeDown').onclick = () => { lrcSize -= 2; applyLrcSize(); };
$('#lrcSizeUp').onclick = () => { lrcSize += 2; applyLrcSize(); };
function setMobileLyricOffset(delta) {
  saveRecordingOffset(lrcOffset + delta);
  if (deskLrc.enabled && !lrcLines.length) pushDeskLrcState();
  syncLyrics(mobilePlaybackTime(), true);
  toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`);
}
$('#lrcOffsetMin').onclick = () => setMobileLyricOffset(-0.5);
$('#lrcOffsetPls').onclick = () => setMobileLyricOffset(0.5);
if ($('#lrcReloadBtn')) $('#lrcReloadBtn').onclick = () => { if (curTrack()) { followPlayingRecording(true); toast('正在重新匹配歌词…'); } };

let lyricRequest = 0, lyricRecording = '', lyricDuration = 0;
const lyricOffsets = new Map(loadJSON('attune_mob_recording_offsets', []));
function saveRecordingOffset(seconds) {
  if (!Number.isFinite(seconds)) return;
  lrcOffset = Math.max(-10, Math.min(10, Math.round(seconds*2)/2));
  if (!lyricRecording) return;
  lyricOffsets.delete(lyricRecording);
  if (lrcOffset) lyricOffsets.set(lyricRecording,lrcOffset);
  if (lyricOffsets.size > 250) lyricOffsets.delete(lyricOffsets.keys().next().value);
  saveJSON('attune_mob_recording_offsets',Array.from(lyricOffsets));
}
function applyFloatingLyricsChange(ev) {
  if (!ev || !Number.isSafeInteger(ev.revision) || ev.revision <= (deskLrc.revision || 0)) return;
  if (ev.visible && ev.locked && !deskLrc.locked) toast('已锁定，轻点歌词右侧屏幕边缘显示小锁');
  Object.assign(deskLrc, {revision:ev.revision, enabled:!!ev.visible, locked:!!ev.locked,
    doubleLine:!!ev.doubleLine, tripleLine:!!ev.tripleLine, color:ev.color, fontSize:ev.fontSize,
    lineSpacing:ev.lineSpacing, subScale:Math.round(ev.subScale*100)});
  for (const key of ['prevScale','prevOpacity','nextOpacity']) {
    if (Number.isFinite(ev[key])) deskLrc[key] = Math.round(ev[key]*100);
  }
  if (['left','center','right'].includes(ev.align)) deskLrc.align = ev.align;
  if (ev.recordingKey === lyricRecording) saveRecordingOffset(ev.offsetSeconds);
  saveDeskLrc();
  renderDeskLrcControls();
  if (deskLrc.enabled && lrcLines.length) syncLyrics(mobilePlaybackTime(), true);
  else pushDeskLrcState();
}
if (Native && typeof Native.addListener === 'function') {
  Promise.resolve(Native.addListener('desktopLyricsChanged', applyFloatingLyricsChange)).catch(()=>{});
}
function lyricRecordingKey(track) {
  if (track.localUri) return 'local:' + track.localUri;
  if (track.source === 'qq' && track.qqMid) return 'qq:' + track.qqMid;
  if (track.source?.startsWith('netease') && track.neteaseId) return 'netease:' + track.neteaseId;
  // Playback rebuilds these IDs from the winning provider. Imported rows
  // can use another identifier (e.g. Migu's copyright ID) for the same song.
  const source=track.source==='migu_import' ? 'migu' : track.source;
  const exact=source==='migu' ? track.miguContentId : source==='kugou' ? track.kugouHash :
    source==='kuwo' ? track.rid : null;
  return JSON.stringify([source,exact ? source+':'+exact : track.id,track.song_name,track.singers]);
}

const mobileLyrics = AttuneTimeline.memo(32,900000,data=>!!data?.lrc);
// A short-lived metadata cache can expire before the queue reaches the song.
const usableComments = data => data?.ok!==false && !!(data?.hot?.length || data?.latest?.length);
const mobileComments = AttuneTimeline.memo(18,15*60000,usableComments);
let metadataTimer, lyricTimer, commentTimer, commentRequest = 0;
function mobileLyricKey(track,force=false) {
  const id=lyricRecordingKey(track), seconds=Math.round(Number(track.duration_sec)||0);
  const key=JSON.stringify([id,seconds]);
  if (force || mobileLyrics.get(key)) return key;
  // Playlist and decoder durations may round to adjacent seconds. Never
  // carry a text search over to a different duration or a different edition.
  if (seconds>20 && /^(qq|netease):/.test(id)) {
    for (const d of [seconds-1,seconds+1,0]) {
      const other=JSON.stringify([id,d]);
      const cached=mobileLyrics.peek(other);
      if (cached?.sc===300 && (d || E.parseLRC(cached.lrc).at(-1)?.t<=seconds+6)) return other;
    }
  }
  return key;
}
function requestMobileLyrics(track,force=false) {
  if (iosLocal(track) && !force) return Promise.resolve({lrc:'',tlyric:''});
  const key = mobileLyricKey(track,force);
  return mobileLyrics.read(key,()=>E.fetchNetEaseLyrics({...track}),force);
}
function mobileCommentKey(track) {
  return JSON.stringify([lyricRecordingKey(track),trackKey(track)]);
}
// Serve an in-progress prefetch to the comments screen without starting a
// second pair of searches. Only completed responses enter the longer cache.
const pendingComments = new Map();
function requestMobileComments(track,force=false,low=false,onPartial) {
  if (iosLocal(track) && !force) return Promise.resolve({hot:[],latest:[],by_platform:{}});
  const key = mobileCommentKey(track);
  const task = mobileComments.read(key,()=>{
    const state = {background:low};
    pendingComments.set(key,state);
    const publish = preview => {
      if (pendingComments.get(key)!==state) return;
      state.preview=preview;
      state.receive?.(preview);
    };
    return Promise.resolve().then(()=>
      (E.fetchAllComments || E.fetchNetEaseComments)({...track},{background:low,onPartial:publish})
    ).finally(()=>{ if (pendingComments.get(key)===state) pendingComments.delete(key); });
  },force);
  const state=pendingComments.get(key);
  if (state && onPartial) {
    state.receive=onPartial;
    if (state.preview) onPartial(state.preview);
  }
  return task;
}
const mobileMetadata = AttuneTimeline.prefetcher({
  mobile:true,
  ready:()=>!mediaOperation && !stallTimer && (activeAudio.paused || activeAudio.readyState>=3),
  lyrics:t=>requestMobileLyrics(t),
  comments:t=>requestMobileComments(t,false,true),
});
const warmingLyrics=new Set();
function stopMetadataWarmup() {
  clearTimeout(metadataTimer);
  clearTimeout(lyricTimer);
  clearTimeout(commentTimer);
  mobileMetadata.cancel();
}
function warmMobileQueue() {
  stopMetadataWarmup();
  const list=queue, index=qIdx, request=playReq;
  const quiet=waitingForPlay && waitingForPlay===list[index];
  const current=()=>list===queue && index===qIdx && request===playReq &&
    (quiet || !activeAudio.paused) && canWarmQueue();
  const ready=()=>current() && !mediaOperation && !stallTimer && (quiet || activeAudio.readyState>=2);
  metadataTimer = setTimeout(()=>{
    if (!ready()) return;
    const t=currentStream?.recording || selectedSource || preparedRecording(list[index]);
    if (!t) return;
    const next=quiet ? audioPlan().slice(1) : upcomingTracks();
    const valid=()=>{
      if (!current() || repeatMode==='one') return false;
      const planned=upcomingTracks();
      return next.every((track,i)=>planned[i]===track);
    };
    // Metadata for an imported row is scheduled again by validatePrepared
    // once we have the fresh phone result (before the next track plays).
    const upcoming=next.map(preparedRecording).filter(t=>!t._syncTitle || t.localUri);
    const lyrics=upcoming.slice();
    function advanceLyrics() {
      if (!ready() || !valid()) return;
      while (lyrics.length && mobileLyrics.get(mobileLyricKey(lyrics[0]))) lyrics.shift();
      while (lyrics.length && warmingLyrics.size<3) {
        const task=requestMobileLyrics(lyrics.shift());
        warmingLyrics.add(task);
        task.catch(()=>{}).finally(()=>warmingLyrics.delete(task));
      }
      if (lyrics.length) lyricTimer=setTimeout(advanceLyrics,50);
    }
    if (next.length) advanceLyrics();
    // Only speculative comments are delayed. Opening the panel immediately
    // starts or joins its request, even when a lyric service has stalled.
    const pending=t._syncTitle && !t.localUri ? upcoming : [t,...upcoming];
    function advance() {
      if (!ready()) return;
      while (pending.length && mobileComments.get(mobileCommentKey(pending[0]))) pending.shift();
      if (!pending.length || (pending[0]!==t && !valid())) return;
      if (pendingComments.size<2) requestMobileComments(pending.shift(),false,true).catch(()=>{});
      if (pending.length) commentTimer=setTimeout(advance,100);
    }
    commentTimer=setTimeout(advance,300);
    if (next.length) metadataTimer=setTimeout(()=>{
      if (ready() && valid()) mobileMetadata.schedule([list[index],...next].filter(track=>!iosLocal(track)),0,{current:valid,artworkOnly:true});
    },500);
  },45);
}
audioDirect.addEventListener('playing',warmMobileQueue);

function followPlayingRecording(refresh = false) {
  const track = currentStream?.recording || selectedSource || curTrack();
  if (!track) return;
  const d = activeAudio.duration;
  const seconds = Number.isFinite(d) && d > 20 ? d : Number(track.duration_sec) || 0;
  if (refresh || lyricRecordingKey(track) !== lyricRecording || Math.abs(seconds - lyricDuration) > 1.5) {
    loadLyrics({...track, duration_sec:seconds}, playReq,refresh);
  } else syncLyrics(mobilePlaybackTime(), true);
}

function setMobileLyricLines(main, sub, state='ready') {
  // The external overlay needs the title during intros. On the main player
  // it is already visible, so only show a lyric preview when available.
  $('#npLiveLrc').dataset.state = state;
  $('#npLrc1').textContent = state==='ready' ? main : '';
  $('#npLrc2').textContent = state==='ready' ? sub : state==='intro' ? lrcLines[0]?.text || '' : '';
  if ($('#carLrc1')) $('#carLrc1').textContent = main;
  if ($('#carLrc2')) $('#carLrc2').textContent = sub;
  deskLine1 = main; deskLine2 = sub;
  if (deskLrc.enabled) pushDeskLrcState();
}

function clearMobileLyrics() {
  ++lyricRequest;
  lrcLines = []; lrcActive = -1;
  lyricScrollPausedUntil = 0;
  $('#npLrcScroll').scrollTop = 0;
  $('#npLrcScroll').replaceChildren();
  setMobileLyricLines(curTrack()?.song_name || '', curTrack()?.singers || '', 'waiting');
}

async function loadLyrics(track, reqId, force=false) {
  if (reqId !== playReq) return;
  const key = lyricRecordingKey(track);
  if (key !== lyricRecording) lrcOffset = lyricOffsets.get(key) || 0;
  lyricRecording = key;
  lyricDuration = Number(track.duration_sec) || 0;
  clearMobileLyrics();
  const request = lyricRequest;
  $('#npLrc1').style.setProperty('--k-pct', '100%');
  const cached=!force && mobileLyrics.peek(mobileLyricKey(track));
  if (!cached && navigator.onLine===false) {
    $('#npLrcScroll').innerHTML='<div class="empty-box">离线时暂无缓存歌词</div>';
    return;
  }
  if (!cached) $('#npLrcScroll').innerHTML = `<div class="empty-box"><span class="spin"></span>正在匹配同步歌词…</div>`;
  // Yield to playAt so setting up audio is ahead of building the lyric list.
  const res = await (cached || requestMobileLyrics(track,force).catch(() => ({ lrc: '', tlyric: '' })));
  if (reqId !== playReq || request !== lyricRequest) return;
  lrcLines = E.parseLRC(res.lrc, res.tlyric);
  const box = $('#npLrcScroll');
  if (!lrcLines.length) {
    box.innerHTML = `<div class="empty-box">纯音乐或暂未收录同步歌词</div>`;
    $('#npLiveLrc').dataset.state = 'empty';
    $('#npLrc2').textContent = '暂无同步歌词';
    return;
  }
  // One DOM update and one listener, even for long bilingual transcripts.
  box.innerHTML = lrcLines.map((line,i) =>
    `<div class="np-lrc-line" data-i="${i}"><span class="ml-txt">${esc(line.text)}</span>` +
    (line.sub ? `<span class="sub">${esc(line.sub)}</span>` : '') + '</div>'
  ).join('');
  if (!activeAudio.paused) startMobKaraokeLoop();
  syncLyrics(mobilePlaybackTime(), true);
}

let lastLyricTap;
$('#npLrcScroll').addEventListener('click', event => {
  const row = event.target.closest('.np-lrc-line');
  const line = row && lrcLines[Number(row.dataset.i)];
  if (!line) return;
  const time = performance.now();
  if (lastLyricTap?.row !== row || time - lastLyricTap.time >= 380) {
    lastLyricTap = {row,time};
    return;
  }
  lastLyricTap = null;
  if (Number.isFinite(activeAudio.duration)) {
    activeAudio.currentTime = Math.max(0, line.t - lrcOffset);
    toast('已跳至该句歌词');
  }
});

let mobKaraokeRaf = 0;
function updateMobKaraokeSweep(c) {
  if (lrcActive < 0 || !lrcLines[lrcActive]) return;
  const curL = lrcLines[lrcActive], nextL = lrcLines[lrcActive + 1];
  const dur = Math.max(0.6, Math.min(10, (nextL && nextL.t > curL.t ? nextL.t : curL.t + 4.5) - curL.t));
  const pct = activeAudio.paused ? '100%' : Math.max(0, Math.min(100, ((c + lrcOffset - curL.t) / dur) * 100)).toFixed(1) + '%';
  if (activeTab === 'player' && !listenPage) $('#npLrc1').style.setProperty('--k-pct', pct);
  if (!$('#fullLyricsOverlay').hidden) {
    const act = $('#npLrcScroll').children[lrcActive];
    if (act) act.style.setProperty('--k-pct', pct);
  }
}

function startMobKaraokeLoop() {
  if (mobKaraokeRaf) return;
  const tick = () => {
    if (activeAudio.paused || !lrcLines.length || listenPage===2 || activeTab!=='player') { mobKaraokeRaf = 0; return; }
    if (!document.hidden && !mediaOperation?.commit) {
      const now = activeAudio.currentTime || 0;
      syncLyrics(now);
      updateMobKaraokeSweep(now);
    }
    mobKaraokeRaf = requestAnimationFrame(tick);
  };
  mobKaraokeRaf = requestAnimationFrame(tick);
}

function syncLyrics(sec, instant = false) {
  if (!lrcLines.length) return;
  const t = sec + lrcOffset;
  const idx = attuneLyricIndex(lrcLines, t, lrcActive);
  if (idx === lrcActive && !instant) return;
  lrcActive = idx;
  const line = idx >= 0 ? lrcLines[idx] : null;
  const next = idx >= 0 && lrcLines[idx + 1] ? lrcLines[idx + 1] : null;
  if (line) {
    setMobileLyricLines(line.text, line.sub || next?.text || '');
  } else {
    setMobileLyricLines(curTrack()?.song_name || '前奏', curTrack()?.singers || '', 'intro');
    $('#npLrc1').style.setProperty('--k-pct', '100%');
    $('#npLrcScroll').scrollTop = 0;
  }
  scrollActiveLyric(instant);
}

// A vertical scroll pauses following. A horizontal page gesture must never
// leave the lyrics parked on an old line, even during a long instrumental.
let lyricScrollPausedUntil = 0;
let resumeLyricTimer, lyricTouch;
function pauseLyricFollow() {
  lyricScrollPausedUntil = Date.now() + 3500;
  clearTimeout(resumeLyricTimer);
  resumeLyricTimer = setTimeout(()=>{
    if (lyricScrollPausedUntil && listenPage===1 && !activeAudio.paused && !lyricTouch) {
      lyricScrollPausedUntil = 0;
      scrollActiveLyric(false);
    }
  },3500);
}
$('#npLrcScroll').addEventListener('wheel',pauseLyricFollow,{passive:true});
$('#npLrcScroll').addEventListener('touchstart',e=>{
  const touch=e.touches[0];
  lyricTouch = touch && {x:touch.clientX,y:touch.clientY};
},{passive:true});
$('#npLrcScroll').addEventListener('touchmove',e=>{
  const touch=e.touches[0];
  if (!lyricTouch || !touch) return;
  if (Math.abs(touch.clientY-lyricTouch.y)>Math.max(8,Math.abs(touch.clientX-lyricTouch.x))) {
    lyricScrollPausedUntil=Infinity;
    lyricTouch.vertical=true;
  }
},{passive:true});
for (const type of ['touchend','touchcancel']) {
  $('#npLrcScroll').addEventListener(type,()=>{
    if (lyricTouch?.vertical || lyricScrollPausedUntil) pauseLyricFollow();
    lyricTouch=null;
  },{passive:true});
}
function scrollActiveLyric(instant) {
  const box = $('#npLrcScroll');
  if (!box || ($('#fullLyricsOverlay').hidden && slide?.to!==1)) {
    updateMobKaraokeSweep(activeAudio.currentTime || 0);
    return;
  }
  box.querySelectorAll('.np-lrc-line.active').forEach(n => { n.classList.remove('active'); n.style.removeProperty('--k-pct'); });
  if (lrcActive < 0) return;
  const node = box.children[lrcActive];
  if (node) {
    node.classList.add('active');
    if (instant || Date.now() > lyricScrollPausedUntil) {
      const br = box.getBoundingClientRect(), nr = node.getBoundingClientRect();
      const top = Math.max(0, box.scrollTop + (nr.top - br.top) - box.clientHeight * 0.36 + nr.height / 2);
      box.scrollTo({ top, behavior: instant || quietMotion.matches ? 'auto' : 'smooth' });
    }
  }
  updateMobKaraokeSweep(activeAudio.currentTime || 0);
}

// ---------------- Full-Screen Hot Comments & Independent "我的评论" Journal ----------------
let mobCmtData = null;
let mobCmtPlat = 'all';
const legacyLikes = loadJSON('attune_mob_cmt_likes', []);
let mobCmtLikes = new Set(Array.isArray(legacyLikes) ? legacyLikes : []);
const savedJournal = loadJSON('attune_mob_my_journal_v1', []);
let mobMyJournal = Array.isArray(savedJournal) ? savedJournal.filter(note=>note?.content) : [];

AttuneLikes.configure({
  savedMessage:'已存到「我的 → 评论 → 赞过的」',
  notify:toast,
  cover:track=>track.cover_url || '',
  position:track=>curTrack() && currentStream && trackKey(track)===trackKey(curTrack()) ? audioDirect.currentTime : -1,
  play(track,position) {
    const i=queue.findIndex(t=>trackKey(t)===trackKey(track));
    if (i>=0) playAt(i,true,position);
    else startQueue([track],0,true,position);
    switchTab('player');
  }
});
function syncWrittenComments() {
  $('#mobCmtTabMine').textContent = mobMyJournal.length ? '我的评论 '+mobMyJournal.length : '我的评论';
  CommentLibrary.refresh();
}
function saveMobMyJournal() {
  try {
    localStorage.setItem('attune_mob_my_journal_v1', JSON.stringify(mobMyJournal));
  } catch { toast('本机存储不可用，评论改动仅在本次使用中生效'); }
  syncWrittenComments();
}
function removeMobileNote(item) {
  const index = mobMyJournal.indexOf(item);
  if (index < 0) throw Error('Missing comment');
  const next = mobMyJournal.slice();
  next.splice(index,1);
  // Commit the deletion only after storage accepts the replacement array.
  localStorage.setItem('attune_mob_my_journal_v1', JSON.stringify(next));
  mobMyJournal = next;
  syncWrittenComments();
  if (mobCmtPlat === 'mine') renderMobComments(curTrack());
  toast('已删除这条评论');
}
function replayMobileNote(item, position = Math.max(0, CommentLibrary.notePosition(item))) {
  const snap = item.trackSnapshot || {id:'mine:'+item.id, song_name:item.song_name, singers:item.singers, cover_url:item.cover_url || ''};
  const index = queue.findIndex(t => trackKey(t)===trackKey(snap));
  if (index >= 0) playAt(index, true, position);
  else startQueue([snap], 0, true, position);
  closeFullComments();
  switchTab('player');
}
CommentLibrary.configure({
  written:()=>mobMyJournal,
  count:()=>mobMyJournal.length,
  play:replayMobileNote,
  remove:removeMobileNote,
});
syncWrittenComments();

function mobPeriodLabel(d) {
  const h = d.getHours();
  if (h < 5) return '深夜'; if (h < 9) return '清晨'; if (h < 12) return '上午';
  if (h < 17) return '午后'; if (h < 20) return '傍晚'; return '夜晚';
}
function mobFmtDateTime(d, withSec = false) {
  const p = (n) => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  return withSec ? `${base}:${p(d.getSeconds())}` : base;
}

function renderJournalIntoBox(box) {
  if (!mobMyJournal.length) {
    box.innerHTML = '<div class="empty-box">还没有听歌随笔<br>在评论页写下想法，之后可以从那一刻回听。</div>';
    return;
  }
  const curK = curTrack() ? trackKey(curTrack()) : '';
  box.innerHTML = mobMyJournal.map((c, idx) => {
    const ck = `${c.song_name || ''}::${c.singers || ''}`;
    const isNow = Boolean(curK && curK === ck);
    return `
      <article class="m-cmt is-mine" data-mjournal="${idx}" style="margin-bottom:8px">
        <div class="m-mine-song">
          ${mobCoverImage(c.cover_url, true)}
          <div class="m-mine-song-txt">
            <strong>《${esc(c.song_name)}》</strong>
            <small>${esc(c.singers || '未知艺人')}</small>
          </div>
          <span class="m-mine-jump">${isNow ? '正在播放' : '播放此曲'}</span>
          <button type="button" class="m-cmt-del" data-mdel="${esc(c.id)}">删除</button>
        </div>
        <div class="m-cmt-body">${esc(c.content)}</div>
        <div class="m-mine-foot">
          <div>评论时间：${esc(c.timeStr || '')}</div>
          <div>听歌时刻：${esc(c.listenSummary || '')}</div>
        </div>
      </article>`;
  }).join('');
  box.querySelectorAll('[data-mjournal]').forEach(card => {
    card.onclick = (e) => {
      if (e.target.closest('[data-mdel]')) return;
      const item = mobMyJournal[Number(card.dataset.mjournal)];
      if (!item) return;
      replayMobileNote(item);
      toast(`已跳转播放《${item.song_name}》`);
    };
  });
  box.querySelectorAll('[data-mdel]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const note = mobMyJournal.find(item => String(item.id) === btn.dataset.mdel);
      try { removeMobileNote(note); }
      catch { toast('未能删除这条评论，请重试'); }
    };
  });
}

function commentCount(data) {
  return Math.max(Number(data?.total)||0, (data?.hot?.length||0)+(data?.latest?.length||0));
}
function commentTotal(data) {
  const count=commentCount(data);
  // This Chinese count only needs digit grouping. Cold Intl initialisation
  // can cost a whole frame on a phone as the comment panel slides in.
  const label=String(count).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  return (Number(data.total)===count?'共 ':'已加载 ') + label + ' 条';
}
let commentPager;
function renderMobComments(track, keepRows = false) {
  commentPager?.disconnect();
  commentPager=null;
  const box = $('#npCmtList');
  if (!box) return;
  $$('#npCmtPlats [data-mcplat]').forEach(b => {
    const selected = b.dataset.mcplat === mobCmtPlat;
    b.classList.toggle('active', selected);
    b.setAttribute('aria-pressed', String(selected));
  });
  if (mobCmtPlat === 'mine') {
    $('#npCmtMeta').textContent = `我的评论手札 · 共 ${mobMyJournal.length} 条`;
    renderJournalIntoBox(box);
    return;
  }
  if (!track) {
    $('#npCmtMeta').textContent='';
    box.innerHTML = '<div class="empty-box">播放任意歌曲即可查看全网热评</div>';
    return;
  }
  const data = mobCmtData;
  if (!data) {
    $('#npCmtMeta').textContent = '正在加载评论…';
    box.innerHTML = '<div class="empty-box"><span class="spin"></span></div>';
    return;
  }
  let hot = [], latest = [];
  if (mobCmtPlat === 'all') {
    hot = data.hot || []; latest = data.latest || [];
    $('#npCmtMeta').textContent = '全网热评 · ' + commentTotal(data);
  } else {
    const bucket = (data.by_platform && data.by_platform[mobCmtPlat]) || {};
    hot = bucket.hot || []; latest = bucket.latest || [];
    $('#npCmtMeta').textContent = (bucket.platform_label || playlistLabels[mobCmtPlat] || mobCmtPlat) + ' · ' + commentTotal(bucket);
  }
  const renderCard = (c, showPlat) => {
    const cid = String(c.id || `${c.user}:${(c.content || '').slice(0, 12)}`);
    const liked = mobCmtLikes.has(cid);
    const cnt = Number(c.liked || 0) + (liked ? 1 : 0);
    const cntTxt = cnt >= 10000 ? `${(cnt / 10000).toFixed(1)}万` : String(cnt);
    return `
      <article class="m-cmt">
        <div class="m-cmt-top">
          <span class="m-cmt-av-txt" aria-hidden="true">${esc(Array.from(c.user || '听')[0])}${c.avatar ? `<img src="${esc(c.avatar)}" alt="" loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
          <span class="m-cmt-user">${esc(c.user)}</span>
          ${showPlat ? `<span class="m-cmt-plat">${esc(c.platform_label || '热评')}</span>` : ''}
          <button type="button" class="m-cmt-like-btn review-heart${liked ? ' liked' : ''}" data-mlike="${esc(cid)}" data-mbase="${Number(c.liked_count ?? c.liked ?? 0)}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 5a5.6 5.6 0 0 0-8 0 5.6 5.6 0 0 0-8 8l8 8 8-8a5.6 5.6 0 0 0 0-8Z"/></svg><span>${cntTxt}</span></button>
        </div>
        <div class="m-cmt-body">${esc(c.content)}</div>
        ${c.replied ? `<div class="m-cmt-reply">@${esc(c.replied.user)}：${esc(c.replied.content)}</div>` : ''}
      </article>`;
  };
  const comments=[...hot,...latest];
  if (data.pending) $('#npCmtMeta').textContent += ' · 正在补齐';
  if (!comments.length) {
    const msg=data.pending ? '正在获取该平台的评论…' : data.ok===false ?
      '暂未取得评论，可点右上角刷新重试' : '暂未匹配到网友热评，可在下方写下感悟记入「我的评论」';
    box.innerHTML=`<div class="empty-box">${msg}</div>`;
    return;
  }
  // Paint a screenful now. Build further rows just ahead of scrolling, not
  // during the incoming swipe. Bind likes off the live scroll container.
  if (!keepRows) {
    box.replaceChildren();
    box.scrollTop=0;
  }
  let offset=box.childElementCount;
  const batchSize=window.IntersectionObserver ? 8 : comments.length;
  function appendBatch() {
    const rows=comments.slice(offset,offset+batchSize);
    const batch=document.createElement('div');
    batch.innerHTML=rows.map(c=>renderCard(c,mobCmtPlat==='all')).join('');
    batch.querySelectorAll('[data-mlike]').forEach((btn,index) => {
      const base=Number(btn.dataset.mbase || 0);
      AttuneLikes.bind(btn,track,rows[index],liked=>{
        btn.querySelector('i')?.remove();
        btn.title=liked?'取消本机点赞':'仅在本机点赞';
        btn.classList.toggle('liked',liked);
        btn.setAttribute('aria-pressed',String(liked));
        btn.setAttribute('aria-label',liked?'取消本机点赞':'赞这条评论并存到本机');
        const nv=base+Number(liked);
        btn.querySelector('span').textContent=nv>=10000?(nv/10000).toFixed(1)+'万':String(nv);
      },mobCmtLikes.has(btn.dataset.mlike));
    });
    offset+=rows.length;
    box.append(...batch.children);
  }
  if (!offset || !window.IntersectionObserver) appendBatch();
  if (offset<comments.length) {
    commentPager=new IntersectionObserver((entries,pager)=>{
      if (pager!==commentPager || !entries.some(e=>e.isIntersecting)) return;
      pager.disconnect();
      appendBatch();
      if (offset<comments.length) pager.observe(box.lastElementChild);
      else commentPager=null;
    },{root:box,rootMargin:'0px 0px 420px'});
    commentPager.observe(box.lastElementChild);
  }
}

$$('#npCmtPlats [data-mcplat]').forEach(btn => {
  btn.onclick = () => {
    const next = btn.dataset.mcplat || 'all';
    mobCmtPlat = (next === 'mine' && mobCmtPlat === 'mine') ? 'all' : next;
    renderMobComments(curTrack());
  };
});

$('#npCmtComposerForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = $('#npCmtComposerInput');
  const txt = (inp && inp.value || '').trim();
  const t = curTrack();
  if (!t) { toast('请先播放歌曲再写评论'); return; }
  if (!txt) return;
  inp.value = '';
  const nowD = new Date();
  const startD = mobTrackStartedAt > 0 ? new Date(mobTrackStartedAt) : nowD;
  const posSec = isFinite(audioDirect.currentTime) ? Math.floor(audioDirect.currentTime) : 0;
  const posTxt = posSec > 0 ? `（听到 ${E.fmtSec(posSec)} 时写下）` : '';
  const item = {
    id: `mine:${Date.now()}`,
    song_name: t.song_name,
    singers: t.singers || '',
    cover_url: t.cover_url || '',
    content: txt,
    timeStr: mobFmtDateTime(nowD, true),
    listenSummary: `${mobFmtDateTime(startD, false).slice(0, 10)} ${mobPeriodLabel(startD)} ${mobFmtDateTime(startD, false).slice(11)}${posTxt}`,
    ts: Date.now(), listen_pos_sec: posSec,
    trackSnapshot: { ...t, _alts: undefined },
  };
  mobMyJournal = [item, ...mobMyJournal].slice(0, 300);
  saveMobMyJournal();
  if (mobCmtPlat === 'mine') renderMobComments(t);
  toast('已存入「我的评论」（已记录听歌时刻）');
});

let displayedComments;
async function loadComments(track, force = false) {
  if (!track || track!==curTrack()) return;
  const recording = currentStream?.recording || selectedSource || pendingRecording || track;
  if (!currentStream && pendingRecording?._syncTitle && !recording.localUri) {
    ++commentRequest;
    mobCmtData=displayedComments=null;
    renderMobComments(track);
    return;
  }
  const key = mobileCommentKey(recording), request = ++commentRequest;
  const current = () => request===commentRequest && track===curTrack() &&
    key===mobileCommentKey(currentStream?.recording || selectedSource || pendingRecording || track);
  const same=key===lastCmtKey;
  lastCmtKey=key;
  const cached=!force && mobileComments.peek(key);
  if (cached) {
    // Keep scroll and selection when returning from lyrics, even if responses
    // were deliberately merged in reading order rather than popularity.
    if (same && displayedComments===cached && mobCmtPlat!=='mine') return;
    mobCmtData=displayedComments=cached;
    renderMobComments(track);
    return;
  }
  const inflight=!force && pendingComments.get(key);
  if (!same || force || !inflight) {
    mobCmtData=displayedComments=null;
    if (!inflight?.preview && mobCmtPlat!=='mine') renderMobComments(track);
  }
  function accept(res) {
    if (!current() || res===mobCmtData) return;
    const previous=mobCmtData;
    mobCmtData=displayedComments=res;
    if (mobCmtPlat==='mine') return;
    // Retain the rows already being read when another provider completes.
    const keep=previous?.pending && $('#npCmtList').scrollTop>8;
    if (keep && mobCmtPlat==='all') {
      const prior=[...(previous.hot||[]),...(previous.latest||[])];
      const seen=new Set(prior.map(c=>c.id));
      mobCmtData={...res,hot:[...prior,...(res.hot||[]).filter(c=>!seen.has(c.id))],
        latest:(res.latest||[]).filter(c=>!seen.has(c.id))};
    }
    const sameBucket=previous?.pending && previous.by_platform?.[mobCmtPlat] &&
      previous.by_platform[mobCmtPlat]===res.by_platform?.[mobCmtPlat];
    renderMobComments(track,keep && (mobCmtPlat==='all' || sameBucket));
  }
  const read=()=>requestMobileComments(recording,force,false,accept).catch(()=>null);
  let result=await read();
  // Background requests have a tighter deadline. If the listener joined a
  // failed one, retry once with the foreground budget. Never retry stale work.
  if (inflight?.background && !usableComments(result) && current()) result=await read();
  accept(result || {ok:false,hot:[],latest:[],total:0});
}
$('#npCmtReload').onclick = () => {
  if (mobCmtPlat === 'mine') { renderMobComments(curTrack()); return; }
  if (curTrack()) loadComments(curTrack(), true);
};

// ---------------- Outside Camera QR Scanner ("扫一扫") + Native LAN Radar ----------------
let qrStream = null;

function buildLocalSyncPayload() {
  return {
    playlists: store.playlists.map(p=>({...p,tracks:(p.tracks||[]).map(E.portableTrack).filter(Boolean)})),
    history: store.history.map(E.portableTrack).filter(Boolean),
    user_comments: mobMyJournal.map(c=>c.trackSnapshot ? {...c,trackSnapshot:E.portableTrack(c.trackSnapshot)} : c),
  };
}

function applyMergedSync(merged, label) {
  // Preserve additions made while waiting for the desktop or web service.
  merged = E.mergeSyncData(buildLocalSyncPayload(), merged);
  // Keep sync metadata intact for round trips and deduplication. The
  // playback hint is local only and portableTrack strips it on export.
  const hidden=new Set(store.hiddenPlaylistRows || []);
  for (const p of merged.playlists) {
    p.tracks=p.tracks.filter(row=>!hidden.has(membershipKey(p.id,row)));
    for (const row of p.tracks) row._syncTitle=true;
  }
  for (const row of merged.history) row._syncTitle=true;
  const updated={...store,playlists:merged.playlists,history:merged.history};
  if (!saveJSON('attune_mob_store_v1',updated)) throw Error('本机存储不足，原有歌单已保留');
  store=updated;
  // Don't rebuild the live queue or cancel audio when a sync completes.
  // Only invalidate speculative results for entries whose lookup IDs changed.
  const pending=new Map();
  for (const p of store.playlists) for (const track of p.tracks) {
    const key=desktopTitle(track);
    if (!pending.has(key)) pending.set(key,[]);
    pending.get(key).push(track);
  }
  const repaired=new Set();
  queue.forEach((track,index)=>{
    if (index===qIdx || track.localUri) return;
    const candidates=pending.get(desktopTitle(track));
    if (!candidates) return;
    const match=candidates[catalogueMatch(track,candidates)];
    if (!match) return;
    const replacement=E.preferIdentified(track,match);
    if (replacement!==track || !track._syncTitle) {
      queue[index]={...replacement,_syncTitle:true,_queuedNext:track._queuedNext};
      repaired.add(track);
    }
  });
  if (repaired.size) {
    nextAddresses=nextAddresses.filter(slot=>{
      if (!repaired.has(slot.track)) return true;
      slot.controller.abort();
      return false;
    });
    persistQueueSnapshot();
    scheduleNextAudio();
  }
  if (Array.isArray(merged.user_comments)) {
    mobMyJournal = merged.user_comments;
    saveMobMyJournal();
  }
  syncFavUI(); updateMineHeroStats();
  if (activeTab === 'library') renderLibrary();
  const msg = `${label}成功！已合并 ${store.playlists.length} 个歌单、${favPlaylist().tracks.length} 首收藏、${mobMyJournal.length} 条我的评论。`;
  if ($('#syncNote')) $('#syncNote').textContent = msg;
  toast(`${label}成功`);
}

async function connectAndSyncLanHost(rawTarget, label = '局域网电脑同步') {
  try {
    toast('正在与电脑双向合并歌单与收藏…');
    const res = await E.syncWithLan({ lanUrl: rawTarget, localPayload: buildLocalSyncPayload() });
    if (res.baseUrl) {
      if ($('#lanUrlInp')) $('#lanUrlInp').value = res.baseUrl;
      localStorage.setItem('attune_mob_lan_url', res.baseUrl);
    }
    applyMergedSync(res.merged, label);
    updatePairedRows(res.baseUrl,res.desktopTracks || [],null,res.sources);
    return true;
  } catch (err) {
    if ($('#syncNote')) $('#syncNote').textContent = err.message || '连接电脑失败，请确认手机与电脑在同一 Wi-Fi';
    toast(err.message || '连接电脑失败');
    return false;
  }
}

function renderDiscoveredHostsInto(container, hosts, onPicked) {
  if (!container) return;
  if (!hosts || !hosts.length) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  container.hidden = false;
  container.innerHTML = hosts.map((h, i) => `
    <button type="button" class="lan-host-item" data-lhost="${i}">
      <div>
        <strong>${esc(h.hostname || 'Attune 电脑端')}</strong>
        <small>${esc(h.baseUrl)}${h.shortCode ? ` · 短码 ${esc(h.shortCode)}` : ''}</small>
      </div>
      <em>一键同步 ›</em>
    </button>`).join('');
  container.querySelectorAll('[data-lhost]').forEach(btn => {
    btn.onclick = () => {
      const h = hosts[Number(btn.dataset.lhost)];
      if (h && onPicked) onPicked(h);
    };
  });
}

async function runLanRadarScan(showToastOnMiss = true, scannerSession) {
  const hint = ($('#lanUrlInp') && $('#lanUrlInp').value.trim()) || localStorage.getItem('attune_mob_lan_url') || '';
  const res = await E.discoverLanDesktops(hint);
  if (scannerSession!==undefined && scannerSession!==qrSession) return [];
  if (res && res.localIp && $('#mobLocalIpBadge')) {
    $('#mobLocalIpBadge').textContent = `手机 Wi-Fi：${res.localIp}`;
  }
  const hosts = (res && res.hosts) || [];
  renderDiscoveredHostsInto($('#discoveredLanHosts'), hosts, async (h) => {
    await connectAndSyncLanHost(h.baseUrl, `与 ${h.hostname || '电脑'} 同步`);
  });
  if (scannerSession!==undefined) renderDiscoveredHostsInto($('#qrRadarHits'), hosts, async (h) => {
    closeQrScanner();
    await connectAndSyncLanHost(h.baseUrl, `与 ${h.hostname || '电脑'} 同步`);
  });
  if (!hosts.length && showToastOnMiss) {
    toast('暂未发现同 Wi-Fi 电脑，请确认电脑端已打开且在同一局域网');
  }
  return hosts;
}

// BarcodeDetector is optional in Android WebView. Load the bundled decoder
// only when needed. Neither the camera stream nor album images leave the device.
let qrDecoderPromise;
let qrSession = 0;
function loadQrDecoder() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  if (!qrDecoderPromise) {
    qrDecoderPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './vendor/jsQR.min.js';
      script.onload = () => resolve(window.jsQR);
      script.onerror = () => { qrDecoderPromise = null; reject(new Error('无法加载识码组件')); };
      document.head.appendChild(script);
    });
  }
  return qrDecoderPromise;
}

function createQrReader() {
  let detector = null;
  try {
    if (typeof window.BarcodeDetector === 'function') {
      detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    }
  } catch { /* Use the bundled decoder on WebViews without the QR format. */ }
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  let frames = 0;
  return async source => {
    const video = source instanceof HTMLVideoElement;
    if (detector) {
      try {
        const [first] = await detector.detect(source);
        if (first?.rawValue) return first.rawValue;
        if (video && ++frames % 4 !== 0) return '';
      } catch { detector = null; }
    }
    const width = video ? source.videoWidth : source.width;
    const height = video ? source.videoHeight : source.height;
    if (!width || !height || !context) return '';
    const decode = await loadQrDecoder();
    // Bound CPU and memory use on older phones. Keep the full frame for off-centre codes.
    const scale = Math.min(1, (video ? 720 : 1920) / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    context.drawImage(source, 0, 0, w, h);
    const image = context.getImageData(0, 0, w, h);
    return decode(image.data, w, h, { inversionAttempts: video ? 'dontInvert' : 'attemptBoth' })?.data || '';
  };
}

// A generic web QR must never be used as a destination for library data.
// LAN sync accepts private IPv4, shared address space (e.g. Tailscale), and mDNS.
function desktopQrUrl(value) {
  try {
    let raw = String(value || '').trim();
    if (raw.startsWith('{')) {
      const json = JSON.parse(raw);
      raw = json.lan_url || json.baseUrl || json.url;
    }
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
    const [a, b] = url.hostname.split('.').map(Number);
    const privateIP = /^\d+(?:\.\d+){3}$/.test(url.hostname) && (
      a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
    return privateIP || /^[a-z0-9.-]+\.local$/i.test(url.hostname) ? url.origin : '';
  } catch { return ''; }
}

let qrCameraId=0, qrFrameTimer, qrWatchdog;
function qrState(state,title,tip,retry='') {
  $('#qrScanOverlay').dataset.state=state;
  $('#qrPlaceholder').hidden=state==='live';
  $('#qrPreview').hidden=state!=='live';
  $('#qrStatusTitle').textContent=title;
  $('#qrStatusTip').textContent=tip;
  $('#qrRetryBtn').hidden=!retry;
  $('#qrRetryBtn').textContent=retry;
}
function stopQrCamera() {
  ++qrCameraId;
  clearTimeout(qrWatchdog);
  clearTimeout(qrFrameTimer);
  qrStream?.getTracks().forEach(track=>track.stop());
  qrStream=null;
  const video=$('#qrVideo');
  video.pause();
  video.srcObject=null;
  const preview=$('#qrPreview');
  preview.hidden=true;
  preview.width=preview.height=1;
}
function pauseQrCamera() {
  stopQrCamera();
  qrState('paused','相机已暂停','可继续扫码，或直接从相册选取二维码','继续扫码');
}
async function startQrCamera() {
  stopQrCamera();
  const camera=qrCameraId;
  const active=()=>camera===qrCameraId && !$('#qrScanOverlay').hidden;
  const fail=(title,tip)=>{
    if (!active()) return;
    stopQrCamera();
    qrState('error',title,tip,'重新开启');
  };
  if (!navigator.mediaDevices?.getUserMedia) {
    fail('相机不可用','请从相册选取二维码，或通过同一 Wi-Fi 发现电脑');
    return;
  }
  qrState('opening','正在开启相机','请在电脑端打开「多端同步」二维码');
  // Do not block the album, LAN or close actions waiting for permission.
  // Capacitor's WebChromeClient requests CAMERA from this video-only call.
  qrWatchdog=setTimeout(()=>{
    if (active()) qrState('waiting','等待相机授权','请允许知音使用相机，也可以从相册识码','重新开启');
  },6500);
  try {
    const stream=await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false,
    });
    if (!active()) { stream.getTracks().forEach(track=>track.stop()); return; }
    qrStream=stream;
    if (document.hidden) { pauseQrCamera(); return; }
    const video=$('#qrVideo'), preview=$('#qrPreview');
    const context=preview.getContext('2d',{alpha:false});
    if (!context || !stream.getVideoTracks().length) throw new Error('camera');
    clearTimeout(qrWatchdog);
    qrWatchdog=setTimeout(()=>fail('相机没有画面','请关闭其他使用相机的应用后重试'),5500);
    stream.getVideoTracks()[0].addEventListener('ended',()=>fail('相机已断开','请检查相机权限或重新开启'),{once:true});
    video.muted=true;
    video.srcObject=stream;
    await video.play();
    if (!active()) return;
    const read=createQrReader();
    let lastTime=-1, lastFrame=performance.now(), nextRead=0, decoding=false;
    const liveHint='将电脑端「多端同步」二维码放入框内';
    const decode=async()=>{
      decoding=true;
      try {
        const data=await read(video);
        if (!active()) return;
        const target=desktopQrUrl(data);
        if (target) {
          closeQrScanner();
          await connectAndSyncLanHost(target,'扫码连接电脑同步');
        } else if (data) $('#qrStatusTip').textContent='请扫描知音电脑端的同步二维码';
      } catch {
        if (active()) $('#qrStatusTip').textContent='暂时无法识码，请从相册选图或发现电脑';
      } finally { decoding=false; }
    };
    // A hidden video feeds only actual frame pixels to the viewfinder. Do
    // not expose the WebView's native poster while play() or permission waits.
    function frame() {
      if (!active()) return;
      const now=performance.now();
      if (document.hidden) { pauseQrCamera(); return; }
      if (now-lastFrame>5000) { fail('相机没有画面','请关闭其他使用相机的应用后重试'); return; }
      const w=video.videoWidth,h=video.videoHeight;
      if (video.readyState>=2 && w && h && video.currentTime!==lastTime) {
        const scale=Math.min(1,960/Math.max(w,h));
        const width=Math.round(w*scale),height=Math.round(h*scale);
        if (preview.width!==width || preview.height!==height) { preview.width=width; preview.height=height; }
        try { context.drawImage(video,0,0,width,height); }
        catch { fail('无法显示相机画面','请重新开启相机或从相册选取二维码'); return; }
        if (lastTime<0) {
          clearTimeout(qrWatchdog);
          qrState('live','',liveHint);
        }
        lastTime=video.currentTime;
        lastFrame=now;
        if (!decoding && now>=nextRead) { nextRead=now+310; decode(); }
      }
      qrFrameTimer=setTimeout(frame,42);
    }
    frame();
  } catch (error) {
    if (error.name==='NotAllowedError' || error.name==='SecurityError')
      fail('未获得相机权限','请在系统设置中允许知音使用相机，或从相册识码');
    else if (error.name==='NotFoundError') fail('未找到相机','请从相册选取二维码，或通过同一 Wi-Fi 发现电脑');
    else fail('相机暂不可用','请关闭其他使用相机的应用，或从相册选取二维码');
  }
}

async function findQrComputers() {
  const session=qrSession,btn=$('#qrRadarBtn'),note=$('#qrRadarNote');
  btn.disabled=true;
  btn.querySelector('span').textContent='正在发现';
  note.textContent='正在查找同一 Wi-Fi 下的电脑';
  try {
    const hosts=await runLanRadarScan(false,session);
    if (session!==qrSession) return;
    note.textContent=hosts.length ? '点选上方电脑，合并歌单与收藏' : '未发现电脑，请确认两端连接同一 Wi-Fi';
  } catch {
    if (session===qrSession) note.textContent='暂时无法发现电脑，请检查 Wi-Fi 或输入短码';
  } finally {
    if (session===qrSession) {
      btn.disabled=false;
      btn.querySelector('span').textContent='重新发现';
    }
  }
}
function openQrScanner() {
  ++qrSession;
  $('#qrScanOverlay').hidden=false;
  $('#qrRadarHits').replaceChildren();
  $('#qrRadarHits').hidden=true;
  findQrComputers();
  return startQrCamera();
}
function closeQrScanner() {
  ++qrSession;
  stopQrCamera();
  $('#qrScanOverlay').hidden=true;
}
window.addEventListener('pagehide',closeQrScanner);
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && qrStream) pauseQrCamera();
});
$('#mineQuickSyncBtn').onclick=openQrScanner;
$('#syncSubScanBtn').onclick=openQrScanner;
$('#qrCloseBtn').onclick=closeQrScanner;
$('#qrRetryBtn').onclick=startQrCamera;
$('#qrGoSyncPageBtn').onclick=()=>{
  closeQrScanner();
  openSettingsOverlay();
  openSyncSubPage();
  $('#lanUrlInp').focus();
  $('#lanUrlInp').select();
};
$('#qrRadarBtn').onclick=findQrComputers;
$('#qrPickImgBtn').onclick=()=>{
  pauseQrCamera();
  $('#qrImageInput').click();
};
$('#qrImageInput').addEventListener('change',async e=>{
  const file=e.target.files?.[0];
  e.target.value='';
  if (!file || $('#qrScanOverlay').hidden) return;
  stopQrCamera();
  const camera=qrCameraId;
  qrState('photo','正在识别图片','图片仅在本机识别');
  const objectUrl=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=objectUrl;
    await image.decode();
    if (camera!==qrCameraId) return;
    const target=desktopQrUrl(await createQrReader()(image));
    if (camera!==qrCameraId) return;
    if (!target) {
      qrState('error','未找到同步二维码','请选取完整的电脑端「多端同步」二维码图片','继续扫码');
      return;
    }
    closeQrScanner();
    await connectAndSyncLanHost(target,'相册扫码同步');
  } catch {
    if (camera===qrCameraId) qrState('error','无法读取图片','请换一张清晰的二维码截图，或通过同一 Wi-Fi 发现电脑','继续扫码');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
});

// Secondary Sync Sub-Page Forms (LAN / WebDAV / GitHub Gist / JSON Backup)
$('#lanUrlInp').value = localStorage.getItem('attune_mob_lan_url') || '';
$('#davUrlInp').value = localStorage.getItem('attune_mob_dav_url') || '';
$('#davUserInp').value = localStorage.getItem('attune_mob_dav_user') || '';
$('#davPassInp').value = localStorage.getItem('attune_mob_dav_pass') || '';
$('#gistTokenInp').value = localStorage.getItem('attune_mob_gist_token') || '';
$('#gistIdInp').value = localStorage.getItem('attune_mob_gist_id') || '';

$('#autoScanLanBtn').onclick = async () => {
  const btn = $('#autoScanLanBtn');
  btn.disabled = true;
  $('#syncNote').textContent = '正在通过 UDP 广播与全子网雷达搜索同一 Wi-Fi 下的电脑…';
  try {
    const hosts = await runLanRadarScan(false);
    if (hosts.length >= 1) {
      await connectAndSyncLanHost(hosts[0].baseUrl, `自动发现 ${hosts[0].hostname || '电脑'} 同步`);
    } else {
      $('#syncNote').textContent = '未扫到电脑：请确认电脑端 Attune 已打开，且手机与电脑连在同一个 Wi-Fi（未开启访客网络隔离），也可输入电脑快连短码。';
      toast('未发现电脑，请确认同 Wi-Fi 且电脑端已打开');
    }
  } finally {
    btn.disabled = false;
  }
};

$('#syncLanForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('#lanUrlInp').value.trim();
  if (!raw) { toast('请输入电脑短码或自动搜索'); return; }
  $('#syncLanBtn').disabled = true;
  await connectAndSyncLanHost(raw, '局域网直连同步');
  $('#syncLanBtn').disabled = false;
});

// Keep a LAN connection in memory only after a user-initiated link, handoff or sync.
// The phone must still work away from home. Never persist a desktop audio
// token, copy signed URLs into a playlist, or trust a URL supplied by a row.
let deskLink=null, handoffBusy=false, handoffRevision=0;
function desktopAddress(base) {
  let u;
  try { u=new URL(base); } catch { return; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password ||
      !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)\d+(?:\.\d+){1,2}$/.test(u.hostname) &&
      !u.hostname.endsWith('.local')) return;
  return u;
}
function updatePairedRows(base,tracks,current,sources) {
  // Retain IDs in memory for a subsequent, explicit pairing with the
  // same host. Holding metadata is never permission to access the LAN.
  const link=desktopSession();
  linkDesktop(base,tracks,current,sources,!!link && link.base===desktopAddress(base)?.origin);
}
function linkDesktop(base, tracks, current=null, sources=[], paired=true) {
  const u=desktopAddress(base);
  if (!u) return;
  // A library merge may keep the phone's ID. Retain the corresponding
  // computer IDs in memory, scoped to this connection and this recording.
  const reuse=(current || !tracks.length) && deskLink?.base===u.origin && deskLink.revision===networkRevision;
  const byId=reuse ? deskLink.byId : new Map();
  for (const t of tracks) if (t?.track_id) byId.set(t.track_id,t);
  const titles=new Map();
  for (const t of byId.values()) {
    const key=desktopTitle(t);
    if (!titles.has(key)) titles.set(key,[]);
    titles.get(key).push(t);
  }
  deskLink={base:u.origin,revision:networkRevision,byId,titles,current,paired,
    savedIds:reuse ? deskLink.savedIds : new Set(byId.keys()),
    refs:reuse ? deskLink.refs : new Map(),searches:new Map(),
    sources:Array.isArray(sources) ? [...new Set(sources.filter(s=>/^[A-Za-z0-9]+MusicClient$/.test(s)))] : []};
  refreshSourcePairing();
}
function refreshSourcePairing() {
  const n=desktopSession()?.sources.length;
  $('#hubPair').textContent=n ? '断开音源' : '仅连接音源';
  $('#hubPairStatus').textContent=n ? '电脑已连接 · '+n+' 个目录' : '手机可独立播放。按需连接电脑补充本地资源。';
}
$('#hubPair').onclick=async()=>{
  const btn=$('#hubPair'), info=$('#hubPairStatus'), input=$('#lanUrlInp');
  if (desktopSession()?.sources.length) {
    deskLink=null;
    refreshSourcePairing();
    return;
  }
  if (!input.value.trim()) {
    info.textContent='先输入电脑的短码或局域网地址';
    input.focus();
    return;
  }
  const net=networkRevision, revision=handoffRevision, before=deskLink;
  const stale=()=>net!==networkRevision || revision!==handoffRevision || deskLink!==before;
  btn.disabled=true;
  info.textContent='正在连接电脑…';
  try {
    const addr=desktopAddress(await E.resolveLanBaseUrl(input.value.trim()));
    if (stale()) return;
    if (!addr) {info.textContent='请使用同一网络上的电脑地址';return;}
    const caps=await E.lanJsonRequest(addr.origin+'/api/search/mobile',{timeout:3500});
    if (stale()) return;
    if (caps?.app!=='Attune' || !Array.isArray(caps.sources) || !caps.sources.some(s=>/^[A-Za-z0-9]+MusicClient$/.test(s)))
      throw Error('Unavailable');
    linkDesktop(addr.origin,[],null,caps.sources);
    input.value=addr.origin;
    localStorage.setItem('attune_mob_lan_url',addr.origin);
  } catch {
    if (!stale()) info.textContent='连接失败，请检查同一 Wi‑Fi 和电脑端版本';
  } finally {btn.disabled=false;}
};
function desktopTitle(track) {
  return (track.song_name||'').normalize('NFKC').toLowerCase().replace(/\s/g,'');
}
function desktopRow(link,track) {
  const exact=link.byId.get(track.track_id);
  const trusted=exact && E.sameCatalogueRecording(track,exact);
  if (!track.singers || track.singers==='未知艺人') return trusted ? exact : null;
  const rows=link.titles.get(desktopTitle(track)) || [];
  const best=rows[catalogueMatch(track,rows)];
  if (best && !E.sameRecording(track,best)) return best;
  return trusted ? exact : best;
}
// Keep registry references off playlist rows and out of persistent storage.
// Only the explicit source pairing button enables requests to this desktop.
function desktopSession() {
  return deskLink?.paired && deskLink.revision===networkRevision && navigator.onLine!==false && E.lanJsonRequest ? deskLink : null;
}
function rememberDesktopRows(link,rows) {
  for (const row of rows) {
    if (!row?.track_id) continue;
    const key=desktopTitle(row);
    if (!link.titles.has(key)) link.titles.set(key,[]);
    const list=link.titles.get(key);
    if (!list.some(t=>t.track_id===row.track_id)) list.push(row);
    if (!link.byId.has(row.track_id)) link.byId.set(row.track_id,row);
    if (link.byId.size>link.savedIds.size+1400) {
      const id=Array.from(link.byId.keys()).find(k=>!link.savedIds.has(k));
      const name=desktopTitle(link.byId.get(id));
      const left=link.titles.get(name).filter(t=>t.track_id!==id);
      if (left.length) link.titles.set(name,left); else link.titles.delete(name);
      link.byId.delete(id);
      link.refs.delete(id);
    }
  }
}
async function linkedSearch(query, sourceId='', page=1, onBatch=null) {
  const link=desktopSession();
  if (!link?.sources?.length || page!==1 || !query?.trim()) return [];
  const sources=sourceId ? link.sources.filter(id=>inScope(sourceId,id)) : link.sources;
  if (!sources.length) return [];
  const key=JSON.stringify([query,sourceId]);
  let entry=link.searches.get(key);
  if (!entry || entry.until<Date.now()) {
    entry={until:Date.now()+60000,rows:[],listeners:new Set()};
    if (link.searches.size>=24) link.searches.delete(link.searches.keys().next().value);
    link.searches.set(key,entry);
    entry.task=(async()=>{
      const end=Date.now()+9500, max=sources.length===1 ? 16 : sources.length*6;
      let body={q:query,sources};
      while (Date.now()<end && link===desktopSession() && entry.rows.length<max) {
        const result=await E.lanJsonRequest(link.base+'/api/search/mobile',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify(body),timeout:Math.min(3500,end-Date.now()),
        });
        if (link!==desktopSession() || !result?.ok || !Array.isArray(result.rows)) break;
        const rows=[];
        for (const item of result.rows.slice(0,max-entry.rows.length)) {
          if (!sources.includes(item?.source_id) || !item.track_id) continue;
          const t=E.portableTrack(item);
          if (!t?.track_id) continue;
          if (!item.is_preview && /^[a-f0-9]{16}$/.test(item.ref)) link.refs.set(t.track_id,item.ref);
          if (item.is_preview) t.is_preview=true;
          if (item.catalog_only) t.catalog_only=true;
          t.sourceLabel=t.sourceLabel || t.source_label || item.source_id.replace(/MusicClient$/,'');
          rows.push(t);
        }
        if (rows.length) {
          rememberDesktopRows(link,rows.filter(t=>!t.is_preview));
          entry.rows.push(...rows);
          for (const show of entry.listeners) show(entry.rows.slice());
        }
        if (result.done!==false || !/^[a-f0-9]{32}$/.test(result.session) ||
            !Number.isInteger(result.cursor) || result.cursor!==(body.cursor || 0)+result.rows.length) break;
        body={session:result.session,cursor:result.cursor};
      }
    })().catch(()=>{}).then(()=>{
      if (!entry.rows.length && link.searches.get(key)===entry) link.searches.delete(key);
      return link===desktopSession() ? entry.rows : [];
    });
  }
  if (onBatch) {
    entry.listeners.add(onBatch);
    if (entry.rows.length) onBatch(entry.rows.slice());
  }
  try {return await entry.task;}
  finally {entry.listeners.delete(onBatch);}
}
function desktopCandidate(track) {
  const link=desktopSession();
  return link && (desktopRow(link,track) || link.sources?.length && track?.song_name) ? link : null;
}
async function fromDesktop(link,track,tier,signal,target=desktopRow(link,track),exact=false) {
  if (!target || signal.aborted || desktopSession()!==link) return null;
  const active=!exact && link.current===target;
  const quality=active && ['standard','high','lossless','hires'].includes(link.current.quality_tier)
    ? link.current.quality_tier : tier;
  // A row from another device never controls a URL. Only registry keys
  // issued by this computer in this network session can enter this request.
  const token=link.refs.get(target.track_id);
  const variants=(link.titles.get(desktopTitle(target)) || []).filter(t=>
    link.refs.has(t.track_id) && E.sameRecording(target,t)).map(t=>({token:link.refs.get(t.track_id)}));
  const res=await E.lanJsonRequest(link.base+'/api/resolve',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({track_id:target.track_id,quality,handoff:true,...(exact ? {exact_source:true} : {}),
      ...(token || variants.length ? {track:{token,_merged_sources:variants}} : {})}),
    timeout:6400,signal,
  });
  const recording=E.portableTrack(res), measured=Number(res?.stream_duration);
  const expected=E.trackSeconds(recording) || E.trackSeconds(target);
  const matches=row=>E.sameCatalogueRecording(row,recording) || (track._syncTitle &&
    E.syncTitleHit(row,recording) && (row===track || !active && (E.trackSeconds(row)<=61 || row._syncTitle)) &&
    E.sameRecording({...row,song_name:E.phoneTitle(row),duration_sec:0,duration:''},recording));
  if (!recording || signal.aborted || desktopSession()!==link || res?.is_preview ||
      !/^[a-f0-9]{16}$/i.test(res?.token || '') || !matches(track) || !matches(target) ||
      E.truncatedAudio(track,measured,recording) ||
      (measured>0 && expected && Math.abs(measured-expected)>12)) return null;
  return {url:link.base+'/api/stream/'+res.token+'?handoff=1', desktop:true, sourceLabel:res.source_id==='LocalLibrary' ? '电脑曲库' : '电脑',
    ext:res.ext,codec:res.ext,bitrate:res.bitrate_kbps,bitDepth:res.bit_depth,sampleRate:res.sample_rate,
    channels:res.channels,quality:res.quality_tier || 'unknown',verifiedLossless:!!res.verified_lossless,
    recording,desktopRevision:link.revision};
}
async function desktopBackup(link,track,options,signal) {
  const target=desktopRow(link,track);
  const direct=()=>fromDesktop(link,track,options.quality,signal,target).catch(()=>null);
  // A saved catalogue row may no longer have a working ID. Re-run the same
  // title on the desktop and include its plug-in matches in the quality race.
  if (!link.sources.length) return direct();
  // Start the best match immediately. If the first ID has died, use the next
  // batch as it arrives, even when the search is still polling slow plug-ins.
  const initialRef=link.refs.get(target?.track_id);
  const search=()=>new Promise(resolve=>{
    let rows=[],pending=0,settled=false,complete=false,hedge;
    const tried=new Set();
    const finish=stream=>{
      if (settled) return;
      settled=true;
      clearTimeout(hedge);
      signal.removeEventListener('abort',abort);
      resolve(stream);
    };
    const abort=()=>finish(null);
    const next=()=>{
      if (settled) return;
      if (signal.aborted || link!==desktopSession()) return abort();
      if (pending>=2 || (pending && hedge)) return;
      const fresh=rows.filter(t=>!t.is_preview && !tried.has(t.track_id) &&
        (t.track_id!==target?.track_id || link.refs.get(t.track_id)!==initialRef));
      const best=fresh[catalogueMatch(track,fresh)] || (track._syncTitle && fresh.find(t=>
        E.syncTitleHit(track,t) && E.sameRecording({...track,song_name:E.phoneTitle(track),duration_sec:0,duration:''},t)));
      if (!best) {
        if (complete && !pending) finish(null);
        return;
      }
      tried.add(best.track_id);
      pending++;
      // Avoid two server resolutions when the first ID responds promptly.
      if (pending===1) hedge=setTimeout(()=>{hedge=null;next();},230);
      fromDesktop(link,track,options.quality,signal,best).catch(()=>null).then(stream=>{
        pending--;
        clearTimeout(hedge);
        hedge=null;
        if (stream) finish(stream); else next();
      });
    };
    if (signal.aborted) return abort();
    signal.addEventListener('abort',abort,{once:true});
    linkedSearch(E.phoneTitle(track),'',1,batch=>{rows=batch;next();})
      .then(batch=>{rows=batch;complete=true;next();},abort);
  });
  if (!target) return search();
  const first=direct();
  let timer;
  try {
    const early=await Promise.race([first,new Promise(done=>{timer=setTimeout(done,650);})]);
    if (early || signal.aborted) return early;
    const other=search();
    return await Promise.race([first.then(s=>s || other),other.then(s=>s || first)]);
  } finally {clearTimeout(timer);}
}
async function resolveWithDesktop(track,options,primary) {
  const link=desktopCandidate(track);
  if (!link || options.skipDesktop || options.exactSource) return primary(options);
  // A reachable phone result always has a head start. Slow sockets, an
  // expired catalogue ID or a preview unlock the backup for every sync row.
  const active=!!link.current && link.current===desktopRow(link,track);
  const guard=new AbortController();
  let start, trigger, deadline, qualityWindow, originalError;
  const gate=new Promise(resolve=>{start=resolve;trigger=setTimeout(()=>{trigger=null;start();},active ? 140 : link.sources.length ? 460 : 1050);});
  const cancel=()=>{guard.abort();start();};
  if (options.signal.aborted) throw new DOMException('已取消','AbortError');
  options.signal.addEventListener('abort',cancel,{once:true});
  const local=primary({...options,signal:guard.signal}).catch(err=>{originalError=err;start();return null;});
  const remote=gate.then(()=>{
    if (guard.signal.aborted || link!==desktopSession()) return null;
    return desktopBackup(link,track,options,guard.signal);
  }).catch(()=>null);
  const timed=Promise.race([remote,new Promise(done=>{deadline=setTimeout(()=>done(null),10500);})]);
  const select=s=>{if (!s) throw Error('暂无完整来源');return s;};
  try {
    const first=await Promise.any([local.then(select),timed.then(select)]);
    // Don't trade an immediate good start for a long wait. If both services
    // are already probing, prefer a verified result close to the chosen tier.
    if (E.tierDistance(first.quality,options.quality) && (first.desktop || !trigger || active || link.sources.length)) {
      start();
      const other=await Promise.race([first.desktop ? local : timed,
        new Promise(done=>{qualityWindow=setTimeout(()=>done(null),145);})]);
      if (other && E.tierDistance(other.quality,options.quality)<E.tierDistance(first.quality,options.quality)) return other;
    }
    return first;
  } catch {
    throw originalError || Object.assign(Error('暂未找到可用音源'),{code:'NO_MATCH'});
  } finally {
    options.signal.removeEventListener('abort',cancel);
    clearTimeout(trigger);clearTimeout(deadline);clearTimeout(qualityWindow);cancel();
  }
}
async function pullDesktopPlayback() {
  if (handoffBusy) return;
  const button=$('#playerDesktopBtn'), pull=$('#handoffPullBtn'), before=playReq;
  const revision=++handoffRevision, route=networkRevision;
  const cancelled=()=>before!==playReq || revision!==handoffRevision || route!==networkRevision;
  let raw=$('#lanUrlInp').value.trim() || localStorage.getItem('attune_mob_lan_url') || '';
  handoffBusy=true;
  button.setAttribute('aria-busy','true');
  button.disabled=pull.disabled=true;
  try {
    if (!raw) {
      if ($('#syncSubOverlay').hidden) {
        openSyncSubPage();
        toast('连接同一 Wi-Fi 下的电脑，再接力播放');
        return;
      }
      const hosts=await runLanRadarScan(false);
      if (cancelled() || $('#syncSubOverlay').hidden) return;
      if (hosts.length!==1) {
        toast(hosts.length ? '请先选择要接力的电脑' : '未发现电脑，请输入短码或扫码连接');
        return;
      }
      raw=hosts[0].baseUrl;
    }
    const res=await E.handoffPullFromDesktop(raw);
    if (cancelled()) return;
    const ho=res.handoff,tr=ho.track;
    if (ho.updated_at && Date.now()/1000-ho.updated_at>45) throw Error('电脑播放信息已过期，请在电脑上播放后再接力');
    localStorage.setItem('attune_mob_lan_url', res.baseUrl);
    $('#lanUrlInp').value=res.baseUrl;
    updatePairedRows(res.baseUrl,[tr],tr,res.sources);
    // Reconnect to the same playlist if we have it. A single-song queue
    // would strand the listener as soon as the handoff finishes.
    const source=[queue,...store.playlists.map(p=>p.tracks || [])].filter(list=>list.length>1);
    const byID=t=>tr.track_id && t.track_id===tr.track_id &&
      (E.sameCatalogueRecording(t,tr) || E.syncTitleHit(tr,t));
    const match=t=>E.sameCatalogueRecording(t,tr);
    // A corrected credit or clock shouldn't strand a listener in a
    // one-song queue. Avoid guessing between namesakes or other editions.
    const uniqueTitle=list=>{
      const hits=list.filter(t=>t._syncTitle && E.syncTitleHit(tr,t));
      return hits.length===1 ? hits[0] : null;
    };
    const list=source.find(a=>a.some(byID)) || source.find(a=>a.some(match)) ||
      source.find(uniqueTitle) || [tr];
    let index=list.findIndex(byID);
    if (index<0) index=list.findIndex(match);
    if (index<0) index=Math.max(0,list.indexOf(uniqueTitle(list)));
    const rows=list.slice();
    const prior=rows[index];
    rows[index]={...(E.sameRecording(tr,prior) ? E.preferIdentified(tr,prior) : tr),_syncTitle:true};
    if (!$('#syncSubOverlay').hidden) closeSyncSubPage();
    if (!settings.hidden) closeSettingsOverlay();
    switchTab('player');
    startQueue(rows,index,true,Math.max(0,Number(ho.position_sec)||0));
  } catch (err) {
    if (!cancelled()) toast(err.message || '接力失败，请确认电脑已开启局域网连接');
  } finally {
    handoffBusy=false;
    button.removeAttribute('aria-busy');
    button.disabled=pull.disabled=false;
  }
}
$('#playerDesktopBtn').onclick=$('#handoffPullBtn').onclick=pullDesktopPlayback;

$('#handoffPushBtn').onclick = async () => {
  let raw = $('#lanUrlInp').value.trim() || localStorage.getItem('attune_mob_lan_url') || '';
  if (!raw) {
    const hosts = await runLanRadarScan(false);
    if (hosts[0]) raw = hosts[0].baseUrl;
  }
  if (!raw) { toast('请先自动搜索电脑或输入短码'); return; }
  const cur = curTrack();
  if (!cur || !cur.song_name) { toast('手机当前没有正在播放的曲目'); return; }
  try {
    const pos = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
    const res = await E.handoffPushToDesktop({ lanUrl: raw, track: cur, positionSec: pos });
    localStorage.setItem('attune_mob_lan_url', res.baseUrl);
    $('#lanUrlInp').value = res.baseUrl;
    toast(`已推送《${cur.song_name}》到电脑续播`);
  } catch (err) {
    toast(err.message || '推送失败');
  }
};

$$('#syncModeTabs [data-smode]').forEach(btn => {
  btn.onclick = () => {
    const m = btn.dataset.smode;
    $$('#syncModeTabs [data-smode]').forEach(x => {
      x.classList.toggle('active', x === btn);
      x.setAttribute('aria-pressed', String(x === btn));
    });
    $('#syncDavForm').hidden = m !== 'webdav';
    $('#syncForm').hidden = m !== 'gist';
  };
});

$('#syncDavForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = $('#davUrlInp').value.trim(), username = $('#davUserInp').value.trim(), password = $('#davPassInp').value.trim();
  if (!url || !username || !password) { toast('请填写完整 WebDAV 信息'); return; }
  localStorage.setItem('attune_mob_dav_url', url);
  localStorage.setItem('attune_mob_dav_user', username);
  localStorage.setItem('attune_mob_dav_pass', password);
  $('#syncDavBtn').disabled = true;
  try {
    const res = await E.syncWithWebDav({ url, username, password, localPayload: buildLocalSyncPayload() });
    applyMergedSync(res.merged, 'WebDAV 同步');
  } catch (err) {
    toast(err.message || 'WebDAV 同步失败');
  } finally { $('#syncDavBtn').disabled = false; }
});

$('#syncForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = $('#gistTokenInp').value.trim(), gistId = $('#gistIdInp').value.trim();
  if (!token) { toast('请填写 GitHub Token'); return; }
  localStorage.setItem('attune_mob_gist_token', token);
  $('#syncNowBtn').disabled = true;
  try {
    const res = await E.syncWithGist({ token, gistId, localPayload: buildLocalSyncPayload() });
    if (res.gistId) { $('#gistIdInp').value = res.gistId; localStorage.setItem('attune_mob_gist_id', res.gistId); }
    applyMergedSync(res.merged, 'GitHub 同步');
  } catch {
    toast('GitHub 同步失败');
  } finally { $('#syncNowBtn').disabled = false; }
});

$('#mobExportJsonBtn').onclick = () => {
  const payload = JSON.stringify({ updated_at: Date.now(), ...buildLocalSyncPayload() }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'attune-backup.json';
  document.body.appendChild(a); a.click(); a.remove();
  toast('已导出歌单备份 attune-backup.json');
};
$('#mobImportJsonBtn').onclick = () => $('#mobImportJsonInp').click();
$('#mobImportJsonInp').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0]; e.target.value = '';
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(String(r.result || '{}'));
      const merged = E.mergeSyncData(buildLocalSyncPayload(), parsed);
      applyMergedSync(merged, 'JSON 备份恢复');
    } catch { toast('备份文件格式有误'); }
  };
  r.readAsText(file);
});

// Coffee Modal & In-App APK Auto-Updater
if ($('#mobCoffeeBtn')) $('#mobCoffeeBtn').onclick = () => { $('#mobCoffeeModal details.support-invite').open = false; $('#mobCoffeeModal').hidden = false; };
if ($('#mobCoffeeCloseBtn')) $('#mobCoffeeCloseBtn').onclick = () => { $('#mobCoffeeModal').hidden = true; };
if ($('#mobCoffeeBg')) $('#mobCoffeeBg').onclick = () => { $('#mobCoffeeModal').hidden = true; };

let latestUpdateUrl = '', latestUpdateUrls = [], latestUpdateVer = '', apkUpdating = false;
function openExternal(url) {
  if (!url) return;
  if (Native && typeof Native.openExternalUrl === 'function') Native.openExternalUrl({ url }).catch(() => window.open(url, '_blank'));
  else window.open(url, '_blank');
}

// The notice and About page share a single native download. Hide the
// percentage when a mirror does not send a reliable Content-Length.
function renderApkProgress(event = {}) {
  if (!apkUpdating) return;
  const stage = event.stage || 'connecting';
  const downloaded = Math.max(0, Number(event.downloadedMb) || 0);
  const total = Math.max(0, Number(event.totalMb) || 0);
  let percent = null;
  let title, detail;
  switch (stage) {
    case 'downloading':
      percent = total ? Math.min(99, Math.max(0, Number(event.percent) || 0)) : null;
      title = '正在下载 v' + latestUpdateVer;
      detail = total ? percent + '% · ' + downloaded.toFixed(1) + ' / ' + total.toFixed(1) + ' MB'
        : '已下载 ' + downloaded.toFixed(1) + ' MB';
      break;
    case 'verifying':
      title = '正在验证安装包';
      detail = '核对版本和签名';
      break;
    case 'permission':
      title = '需要安装权限';
      detail = '允许知音安装应用，返回后会自动继续';
      break;
    case 'ready':
    case 'installer':
      title = '安装包已验证';
      detail = stage==='installer' ? '请在系统界面确认安装' : '正在检查安装权限';
      percent = 100;
      break;
    default:
      title = '正在连接下载站';
      detail = event.mirrorIndex ? '切换至线路 ' + (event.mirrorIndex + 1) : '准备下载 v' + latestUpdateVer;
  }
  for (const id of ['#mobUpdateTitle','#mobUpdateStatus']) {
    if ($(id).textContent!==title) $(id).textContent=title;
  }
  $('#mobUpdateDesc').textContent=$('#mobUpdateProgText').textContent=detail;
  for (const bar of $$('.upd-prog-track')) {
    if (percent===null) {
      bar.removeAttribute('aria-valuenow');
      bar.firstElementChild.style.removeProperty('transform');
    } else {
      bar.setAttribute('aria-valuenow',String(percent));
      bar.firstElementChild.style.transform='scaleX('+(percent/100)+')';
    }
  }
}
if (Native && typeof Native.addListener === 'function') {
  Native.addListener('apkDownloadProgress', renderApkProgress);
}

async function openIOSGuide(version) {
  if (!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version)) return;
  if (!IOS?.openInstallGuide) return openExternal(AttuneUpdates.release(version));
  try { await IOS.openInstallGuide({version}); }
  catch { toast('请在 GitHub 发布页查看 iOS 安装说明'); }
}

async function startAndroidInAppUpdate() {
  if (apkUpdating) return;
  if (IOS && latestUpdateVer) return openIOSGuide(latestUpdateVer);
  const urls = latestUpdateUrls.length ? latestUpdateUrls : (latestUpdateUrl ? [latestUpdateUrl] : []);
  if (!urls.length) { toast('未获取到更新地址'); return; }
  if (!/android/i.test(navigator.userAgent) || typeof Native?.installApkUpdate!=='function') {
    openExternal(urls[0]);
    return;
  }
  apkUpdating = true;
  const requestedVersion = latestUpdateVer;
  const banner=$('#mobUpdateBanner'), go=$('#mobUpdateGoBtn'), install=$('#mobInstallUpdateBtn');
  const check=$('#mobCheckUpdateBtn'), status=$('#mobUpdateStatus');
  banner.hidden=go.disabled=false;
  banner.setAttribute('data-busy','');
  go.hidden=install.hidden=true;
  check.disabled=true;
  $('#mobBannerTrack').hidden=$('#mobUpdateProgWrap').hidden=false;
  renderApkProgress();
  let failure='', denied=false;
  try {
    // This call remains pending through Settings. Android rechecks permission
    // and the cached APK before returning control to the system installer.
    const res = await Native.installApkUpdate({urls, version:requestedVersion});
    if (res?.ok) {
      status.textContent='请在系统界面确认安装';
    } else if (res?.needInstallPermission) {
      denied=true;
      status.textContent='尚未允许安装。点「允许安装」可重新打开系统设置';
      toast('未获安装权限，可在「更新与关于」继续');
    } else {
      failure=String(res?.error || '安装包下载失败，请稍后重试').slice(0,80);
    }
  } catch {
    failure='暂时无法更新，请稍后重试';
  } finally {
    apkUpdating=false;
    banner.removeAttribute('data-busy');
    $('#mobBannerTrack').hidden=$('#mobUpdateProgWrap').hidden=true;
    check.disabled=install.hidden=false;
    install.textContent=failure ? '重试' : denied ? '允许安装' : '重新打开安装器';
    banner.hidden=!failure;
    if (failure) {
      $('#mobUpdateTitle').textContent='未能更新至 v'+requestedVersion;
      $('#mobUpdateDesc').textContent=status.textContent=failure;
      go.hidden=false;
      go.textContent='官方发布页';
      go.onclick=()=>{
        banner.hidden=true;
        openExternal(AttuneUpdates.release(requestedVersion));
      };
    }
  }
}

const mobileUpdates=AttuneUpdates.create({
  scope:'mobile', busy:()=>apkUpdating, notify:toast,
  async probe() {
    await syncVersionBadges();
    const info=await E.checkAppUpdate(APP_VERSION);
    if (apkUpdating || !info?.ok || (info.hasUpdate && !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(info.latestVersion))) return null;
    const current=APP_VERSION, version=info.latestVersion;
    if (!info.hasUpdate || version!==latestUpdateVer) $('#mobUpdateBanner').hidden=true;
    const status=$('#mobUpdateStatus'), button=$('#mobInstallUpdateBtn');
    button.hidden=!info.hasUpdate;
    if (!info.hasUpdate) {
      latestUpdateVer=latestUpdateUrl='';
      latestUpdateUrls=[];
      status.textContent='当前已是最新版本 v'+current;
      return {current};
    }
    const android=/android/i.test(navigator.userAgent) && typeof Native?.installApkUpdate==='function';
    latestUpdateVer=version;
    const release=AttuneUpdates.release(version);
    latestUpdateUrl=android ? release.replace('/tag/','/download/')+'/Attune-Android.apk' : release;
    latestUpdateUrls=[latestUpdateUrl];
    status.textContent='发现新版本 v'+version+' · 当前 v'+current;
    button.textContent=android ? '安装 v'+version : IOS ? '更新说明' : '查看新版';
    return {
      current,version,notes:info.notes,
      installLabel:android ? '下载并安装' : IOS ? '查看 iOS 更新步骤' : '查看发布页',
      hint:android ? '下载并验证后自动打开系统安装器。首次更新可能需要允许知音安装应用。' :
        IOS ? '在 Mac 下载新版工程，用原来的 Team 和应用标识覆盖安装，无需先卸载。' : '可查看官方更新说明。iPhone 和 iPad 需要已签名的 iOS 安装包。',
      install:startAndroidInAppUpdate,
    };
  },
});
async function checkMobileUpdates(manual=false) {
  if (apkUpdating) return;
  const btn=$('#mobCheckUpdateBtn');
  if (manual) { btn.disabled=true; btn.textContent='检查中…'; }
  try { await mobileUpdates.check(manual); }
  finally { if (manual) { btn.disabled=apkUpdating; btn.textContent='检查更新'; } }
}
mobileUpdates.start();
$('#mobCheckUpdateBtn').onclick = () => checkMobileUpdates(true);
$('#mobUpdateGoBtn').onclick = () => startAndroidInAppUpdate();
if ($('#mobInstallUpdateBtn')) $('#mobInstallUpdateBtn').onclick = () => startAndroidInAppUpdate();
$('#mobUpdateDismissBtn').onclick = () => { $('#mobUpdateBanner').hidden = true; };

// Read actual resident bytes on demand. The presence of an address or a
// pending bridge call is not evidence that the decoder can use a prefix.
let warmSnapshot=0;
async function inspectQueueWarmth() {
  const card=$('#queueWarmCheck'), output=$('#queueWarmResult');
  const request=++warmSnapshot;
  if (!AudioCache?.audioPrefixStatus || !card.closest('details').open || document.hidden) return;
  card.hidden=false;
  const planned=audioPlan(), play=playReq;
  output.textContent='正在读取本机缓存…';
  const now=currentStream;
  const [active,...entries]=await Promise.all([diskSnapshot(now), ...planned.map(async track=>{
    const slot=nextAddresses.find(s=>freshAddress(s) && sameQueueRecording(track,s.track));
    const ticket=slot?.ticket?.prefixId;
    const url=slot?.stream?.effectiveUrl || slot?.stream?.url || slot?.ticket?.prefixUrl;
    if (!ticket || !url) return {bytes:0};
    const state=await diskSnapshot({url,prefixId:ticket});
    if (!state || !Number.isFinite(state.bytes)) return null;
    if (slot.ticket.prefixId!==ticket || !nextAddresses.includes(slot)) return {bytes:0};
    return {...state,complete:slot.stream?.prefixId===ticket && fullyBuffered(state)};
  })]);
  if (request!==warmSnapshot) return;
  const current=audioPlan();
  if (play!==playReq || current.length!==planned.length || current.some((t,i)=>t!==planned[i])) {
    output.textContent='待播清单已变化，请刷新';
    return;
  }
  const tracks=planned.map(preparedRecording);
  const lyrics=tracks.filter(t=>mobileLyrics.peek(mobileLyricKey(t))).length;
  const comments=tracks.filter(t=>mobileComments.peek(mobileCommentKey(t))).length;
  const total=tracks.length;
  const size=n=>n>=1048576 ? (n/1048576).toFixed(1)+' MiB' : Math.round(n/1024)+' KiB';
  const lines=[];
  if (now?.local) lines.push('当前曲 · 本机文件');
  else if (now?.prefixId) {
    const progress=fullyBuffered(active) ? '已完整缓存 '+size(active.bytes) :
      active?.bytes ? (active.finished?'已缓存部分 ':'正在缓存 ')+size(active.bytes)+' / '+size(active.totalBytes) :
      '暂无可用缓存';
    lines.push('当前曲 · '+progress);
  }
  if (!total) lines.push(repeatMode==='one' ? '单曲循环中' : '暂无待播歌曲');
  else {
    const bytes=entries.reduce((sum,n)=>sum+(n?.bytes||0),0);
    if (entries.includes(null)) lines.push('音频预读暂不可查');
    else {
      lines.push('后续整曲 '+entries.filter(fullyBuffered).length+'/'+total+' · 音频 '+
        entries.filter(n=>n.bytes>0).length+'/'+total+' · '+size(bytes));
    }
    lines.push('歌词 '+lyrics+'/'+total+' · 评论 '+comments+'/'+total);
  }
  output.textContent=lines.join('\n');
}
$('#queueWarmCheck').closest('details').addEventListener('toggle',inspectQueueWarmth);
$('#refreshWarmCheck').onclick=inspectQueueWarmth;
$('#testNetwork').onclick = async () => {
  const button = $('#testNetwork'), result = $('#connectionResult');
  if (button.disabled) return;
  button.disabled = true;
  result.textContent = '正在检查平台连接…';
  try {
    const [rows,network] = await Promise.all([
      E.checkConnectivity(),
      Native?.networkStatus ? Promise.race([Native.networkStatus().catch(()=>null),
        new Promise(resolve=>setTimeout(()=>resolve(null),1200))]) : null,
    ]);
    result.replaceChildren();
    inspectQueueWarmth();
    if (network?.transport) {
      const summary=document.createElement('small');
      summary.textContent = [network.transport,network.vpn ? '已检测到 VPN' : '未检测到 VPN',
        network.validated ? '系统已验证联网' : '系统尚未确认联网'].join(' · ');
      result.append(summary);
    }
    if (currentStream?.observed && !currentStream.local) {
      const row=document.createElement('div'), value=document.createElement('strong');
      value.textContent=currentStream.prefixBytes ? '命中预读 · '+Math.round(currentStream.prefixBytes/1024)+' KiB' : '常规加载';
      row.append('当前音频',value);
      result.append(row);
    }
    for (const {label, ok, ms, reason, fallback} of rows) {
      const row = document.createElement('div'), value = document.createElement('strong');
      value.textContent = ok ? (fallback ? '备用 · ' : '') + Math.round(ms) + ' ms' : reason || '暂不可用';
      row.append(label, value);
      result.append(row);
    }
    const note = document.createElement('small');
    note.textContent = rows.some(r=>r.ok) ? '目录只提供歌曲资料。个别平台连不上时，其他平台仍可使用。实际播放取决于授权和音频服务器。' :
      '请检查系统是否允许知音使用无线局域网或移动数据，再切换网络复测。';
    result.append(note);
  } catch {
    result.textContent='检测未完成，请重新检测。';
  } finally {
    button.disabled=false;
    button.textContent='重新检测';
  }
};
let reconnectTimer;
function scheduleCatalogueRecovery() {
  clearTimeout(reconnectTimer);
  if (document.hidden || navigator.onLine === false) return;
  reconnectTimer = setTimeout(async () => {
    if (document.hidden || navigator.onLine === false) return;
    if (activeTab === 'player' && !playReq && !queue.length) {
      // A permission prompt or a network handover can finish before the
      // original request fails. Don't reuse that failing request as a retry.
      const loading = pendingCharts.get('taste');
      if (loading) await loading.promise;
      if (!document.hidden && activeTab === 'player' && startupMissing && navigator.onLine !== false)
        fillFirstQueue(false);
      return;
    }
    if (activeTab!=='discover' || $('#discoverHomeArea').hidden) return;
    if (discoverSection === 'plaza') {
      if (!playlistQuery && $('#mobPlazaMoreBtn').dataset.retry && !mobPlazaPage) loadMobilePublicPlaza();
    } else if (staleCharts.has(activeChart)) showChart();
  }, 450);
}
window.addEventListener('online', scheduleCatalogueRecovery);
document.addEventListener('visibilitychange', scheduleCatalogueRecovery);
navigator.connection?.addEventListener?.('change', scheduleCatalogueRecovery);
// Some system dialogs return focus without changing the WebView's visibility.
window.addEventListener('focus', () => {
  if (activeTab === 'player' && !playReq && !queue.length) scheduleCatalogueRecovery();
});
// On a new installation the network may become available only after the
// first prompt. A delayed recovery may populate the cover but must never
// start sound unexpectedly or overwrite an explicit selection/cleared queue.
let startupMissing=false;
async function fillFirstQueue(autoPlay) {
  if (playReq || queue.length) return;
  startupMissing=false;
  reportPlayback();
  $('#npTitle').textContent='正在加载推荐…';
  const saved = store.history?.length ? store.history : store.downloads;
  const rec = saved?.length ? saved : await loadChart('taste');
  if (playReq || queue.length) return;
  if (rec?.length) {
    queue = rec.map(t => ({ ...t }));
    playAt(0,autoPlay,launch.position(queue[0]));
  } else {
    startupMissing=true;
    $('#npTitle').textContent='暂时没有连上曲库';
    $('#npArtist').textContent='可在「我的 → 设置」检查网络';
    $('#npArtist').disabled=true;
    reportPlayback('推荐加载失败');
  }
}
async function bootAttuneMobile() {
  syncVersionBadges();
  switchTab('player');
  updateMineHeroStats();

  // Restore last listening session onto the Center Player immediately, or preload Daily Taste!
  const savedQ = loadJSON('attune_mob_last_queue_v1', null);
  if (IOS?.listMusic) {
    // Don't delay online startup or overwrite a selection made during a scan.
    const scan=refreshIOSMusic();
    if (savedQ?.tracks?.some(iosLocal) || (!savedQ && store.history?.some(iosLocal))) {
      await scan;
      if (playReq || queue.length) return;
    }
  }
  if (savedQ?.cleared && !savedQ.tracks?.length) {
    showEmptyQueue();
  } else if (savedQ && Array.isArray(savedQ.tracks) && savedQ.tracks.length > 0) {
    queue = savedQ.tracks.map(row=>{
      const t=restoreMobileTrack(row);
      if (t && row._queuedNext===true) t._queuedNext=true;
      return t;
    }).filter(Boolean);
    if (!queue.length) { showEmptyQueue(); return; }
    const previous=savedQ.tracks[savedQ.idx];
    const sameFile=iosLocal(previous) ? queue.findIndex(t=>t.localUri===previous.localUri) : -1;
    const idx = sameFile>=0 ? sameFile : Math.min(queue.length - 1, Math.max(0, Number(savedQ.idx) || 0));
    playAt(idx, launch.enabled(), launch.position(queue[idx]));
  } else {
    await fillFirstQueue(launch.enabled());
    if (startupMissing && navigator.onLine !== false) {
      setTimeout(() => {
        if (!document.hidden && navigator.onLine !== false && activeTab==='player' && startupMissing) fillFirstQueue(false);
      }, 1600);
    }
  }

  if (deskLrc.enabled) pushDeskLrcState();

}

bootAttuneMobile();
