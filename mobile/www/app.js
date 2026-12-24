'use strict';

/* ==========================================================================
   Attune · 知音 Mobile Soda-Inspired Minimalist Controller v3.5.0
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

let APP_VERSION = '3.5.0';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s || '')
  .replace(/\\u0026/gi, '&').replace(/\\u0027/gi, "'").replace(/&amp;/gi, '&')
  .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const E = window.AttuneEngine || window.LyraEngine;
const Native = (window.Capacitor && window.Capacitor.Plugins && (window.Capacitor.Plugins.AttuneNative || window.Capacitor.Plugins.LyraNative)) || null;
const audioDirect = $('#audioDirect');
const activeAudio = audioDirect;

const ICON_PLAY_RING  = `<svg viewBox="0 0 24 24" width="22" height="22"><polygon points="8.2,5 19.8,12 8.2,19" fill="currentColor"/></svg>`;
const ICON_PAUSE_RING = `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="6.5" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/></svg>`;
const ICON_PLAY_MINI  = `<svg viewBox="0 0 24 24" width="17" height="17"><polygon points="8,5 19.5,12 8,19" fill="currentColor"/></svg>`;
const ICON_PAUSE_MINI = `<svg viewBox="0 0 24 24" width="17" height="17"><rect x="6.5" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.3" fill="currentColor"/></svg>`;
const ICON_HEART      = `<svg class="sf" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`;
const ICON_DL         = `<svg class="sf" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.2-4.2M12 15l4.2-4.2M5 19h14"/></svg>`;
const ICON_DL_DONE    = `<svg class="sf" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>`;
const ICON_PLUS       = `<svg class="sf" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>`;
const ICON_NOTE       = `<svg class="sf" viewBox="0 0 24 24"><path d="M9 18V6l12-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
const ICON_LOCK       = `<svg class="sf" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>`;
const ICON_UNLOCK     = `<svg class="sf" viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.4-2"/></svg>`;

const THEME_META_COLOR = {
  dark: '#101115', light: '#F3F4F8', mist_blue: '#E6F3FF',
  kyoto: '#0A1514', aurora: '#091122', sunset: '#180E16',
  vinyl_noir: '#110F0D', cyber_neon: '#080A18',
};

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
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

function saveStore() { saveJSON('attune_mob_store_v1', store); }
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
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTid);
  toastTid = setTimeout(() => el.classList.remove('show'), 2300);
}

// ---------------- App State ----------------
let activeTab = 'player'; // Default open straight into Qishui Full-Screen Player!
let discoverSection = 'rec'; // 'rec' | 'plaza'
let searchScope = 'songs';   // 'songs' | 'playlists'
let searchMode = 'all';
let searchRaw = [];
let searchPlazaList = [];
let showPreviews = false;
let searchOpenedFromPlayer = false;

let mobPlayQual = localStorage.getItem('attune_mob_play_qual') || 'high';
if (!['standard', 'high', 'lossless', 'hires'].includes(mobPlayQual)) mobPlayQual = 'high';
let mobPlazaPlatform = 'all';
let mobPlazaCat = '全部精选';
let activeChart = 'taste';
let playerMode = localStorage.getItem('attune_mob_pmode') || 'taste';
let chartCache = {};

let activeLibTab = 'playlists'; // Default '我的' opens My Playlists directory!
let openedCustomPlId = '';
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
let lrcSize = Number(localStorage.getItem('attune_mob_lrc_size') || 20);
let lastCmtKey = '';
let lastPlayingState = null;
let mobTrackStartedAt = 0;
let sleepTimerId = null;
let sleepMinutes = 0;

// ---------------- Theme, Dynamic Cover Ambient Tint & Wallpapers ----------------
let curTheme = localStorage.getItem('attune_mob_theme') || 'dark';
function applyTheme(t) {
  curTheme = THEME_META_COLOR[t] ? t : 'dark';
  document.documentElement.setAttribute('data-theme', curTheme);
  localStorage.setItem('attune_mob_theme', curTheme);
  const mc = $('#metaThemeColor');
  if (mc) mc.setAttribute('content', THEME_META_COLOR[curTheme] || '#101115');
  $$('.th-btn').forEach(b => b.classList.toggle('active', b.dataset.th === curTheme));
}
$$('.th-btn').forEach(b => {
  b.onclick = () => { applyTheme(b.dataset.th); toast(`已切换主题：${b.textContent.trim()}`); };
});
applyTheme(curTheme);

function seedTintFromText(str) {
  const palettes = [
    [82, 86, 56], [46, 68, 88], [86, 54, 62], [52, 78, 68],
    [76, 62, 92], [88, 66, 48], [44, 62, 78], [68, 72, 58],
  ];
  let h = 0;
  const s = String(str || 'Attune');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return palettes[h % palettes.length];
}

function updateCoverAmbient(track) {
  const url = (track && track.cover_url) || '';
  const fallbackRgb = seedTintFromText((track && track.song_name) || 'Attune');
  document.documentElement.style.setProperty('--cover-tint', fallbackRgb.join(', '));
  const wash = $('#bgCoverWash');
  const flBg = $('#flAmbientBg');
  if (wash) wash.style.backgroundImage = url ? `url("${url}")` : 'none';
  if (flBg) flBg.style.backgroundImage = url ? `url("${url}")` : 'none';
  if (!url) return;
  const img = new Image();
  img.crossOrigin = 'Anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 16; c.height = 16;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 16, 16);
      const d = ctx.getImageData(0, 0, 16, 16).data;
      let r = 0, g = 0, b = 0, cnt = 0;
      for (let i = 0; i < d.length; i += 4) {
        r += d[i]; g += d[i + 1]; b += d[i + 2]; cnt++;
      }
      if (cnt > 0) {
        // Keep ambient tone rich & readable with white text (clamp brightness)
        r = Math.round((r / cnt) * 0.62);
        g = Math.round((g / cnt) * 0.62);
        b = Math.round((b / cnt) * 0.62);
        document.documentElement.style.setProperty('--cover-tint', `${r}, ${g}, ${b}`);
      }
    } catch {}
  };
  img.src = url;
}

let wpData = localStorage.getItem('attune_mob_wp') || '';
let wpBlur = Number(localStorage.getItem('attune_mob_wp_blur') ?? 10);
let wpDim = Number(localStorage.getItem('attune_mob_wp_dim') ?? 50);
function syncWallpaper() {
  document.documentElement.style.setProperty('--wp-blur', `${wpBlur}px`);
  document.documentElement.style.setProperty('--wp-dim', String((wpDim / 100).toFixed(2)));
  if ($('#wpBlurRange')) { $('#wpBlurRange').value = wpBlur; $('#wpBlurVal').textContent = String(wpBlur); }
  if ($('#wpDimRange')) { $('#wpDimRange').value = wpDim; $('#wpDimVal').textContent = String(wpDim); }
  if (wpData) {
    $('#bgWallpaper').style.backgroundImage = `url("${wpData}")`;
    document.documentElement.classList.add('has-wp');
    if ($('#wpClearBtn')) $('#wpClearBtn').hidden = false;
    if ($('#wpSliders')) $('#wpSliders').hidden = false;
    if ($('#wpStatus')) $('#wpStatus').textContent = '已启用自定义背景壁纸';
  } else {
    $('#bgWallpaper').style.backgroundImage = '';
    document.documentElement.classList.remove('has-wp');
    if ($('#wpClearBtn')) $('#wpClearBtn').hidden = true;
    if ($('#wpSliders')) $('#wpSliders').hidden = true;
    if ($('#wpStatus')) $('#wpStatus').textContent = '默认跟随专辑封面动态沉浸取色';
  }
  $$('#mobBuiltinWpGrid [data-mwp]').forEach(c => {
    c.style.outline = (c.dataset.mwp === wpData) ? '2px solid var(--accent)' : 'none';
  });
}

let activeMobWpCat = '全部';
function renderMobWallpapers() {
  if (!$('#mobBuiltinWpGrid') || !Array.isArray(E.BUILTIN_WALLPAPERS)) return;
  const list = activeMobWpCat === '全部'
    ? E.BUILTIN_WALLPAPERS
    : E.BUILTIN_WALLPAPERS.filter(w => w.cat === activeMobWpCat);
  $('#mobBuiltinWpGrid').innerHTML = list.slice(0, 18).map(w => `
    <button type="button" class="pl-plaza-card" data-mwp="${esc(w.url)}" style="min-height:60px">
      <img src="${esc(w.url)}" alt="${esc(w.name)}" loading="lazy" style="aspect-ratio:16/10">
      <div class="pl-plaza-body" style="padding:4px 6px"><strong style="font-size:11px">${esc(w.name)}</strong></div>
    </button>`).join('');
  $$('#mobBuiltinWpGrid [data-mwp]').forEach(btn => {
    btn.style.outline = (btn.dataset.mwp === wpData) ? '2px solid var(--accent)' : 'none';
    btn.onclick = () => {
      wpData = btn.dataset.mwp;
      try { localStorage.setItem('attune_mob_wp', wpData); } catch {}
      syncWallpaper();
      toast(`已应用壁纸：${btn.textContent.trim()}`);
    };
  });
}
$$('#mobWpCats [data-mwpcat]').forEach(btn => {
  btn.onclick = () => {
    activeMobWpCat = btn.dataset.mwpcat || '全部';
    $$('#mobWpCats [data-mwpcat]').forEach(b => b.classList.toggle('active', b === btn));
    renderMobWallpapers();
  };
});
renderMobWallpapers();
syncWallpaper();

if ($('#wpPickBtn')) $('#wpPickBtn').onclick = () => $('#wpFileInput').click();
if ($('#wpFileInput')) {
  $('#wpFileInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1080 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        wpData = c.toDataURL('image/jpeg', 0.80);
        try { localStorage.setItem('attune_mob_wp', wpData); } catch {}
        syncWallpaper();
        toast('已应用相册壁纸');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
if ($('#wpClearBtn')) $('#wpClearBtn').onclick = () => { wpData = ''; localStorage.removeItem('attune_mob_wp'); syncWallpaper(); toast('已恢复专辑封面沉浸取色'); };
if ($('#wpBlurRange')) $('#wpBlurRange').oninput = () => { wpBlur = Number($('#wpBlurRange').value); localStorage.setItem('attune_mob_wp_blur', String(wpBlur)); syncWallpaper(); };
if ($('#wpDimRange')) $('#wpDimRange').oninput = () => { wpDim = Number($('#wpDimRange').value); localStorage.setItem('attune_mob_wp_dim', String(wpDim)); syncWallpaper(); };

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
    $('#settingsOverlay').hidden = true;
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
let deskLrc = loadJSON('attune_mob_desklrc_v1', {
  enabled: false, doubleLine: true, locked: false, fontSize: 19, subScale: 82, lineSpacing: 5, color: '#66D9E8',
});
let deskLine1 = 'Attune · 知音';
let deskLine2 = '';

function saveDeskLrc() { saveJSON('attune_mob_desklrc_v1', deskLrc); }
function renderDeskLrcControls() {
  if ($('#mobDeskLrcToggle')) $('#mobDeskLrcToggle').textContent = deskLrc.enabled ? '关闭' : '开启';
  if ($('#mobDeskLrcState')) {
    $('#mobDeskLrcState').textContent = deskLrc.enabled
      ? (Native ? '已开启原生悬浮窗，切出应用仍可实时看词' : '已开启应用内顶部横排悬浮歌词')
      : '首次开启需授予系统悬浮窗权限';
  }
  if ($('#npDeskLrcBtn')) $('#npDeskLrcBtn').classList.toggle('on', deskLrc.enabled);
  if ($('#flDeskLrcBtn')) {
    $('#flDeskLrcBtn').classList.toggle('on', deskLrc.enabled);
    $('#flDeskLrcBtn').textContent = deskLrc.enabled ? '悬浮词 · 已开' : '悬浮桌面词';
  }
  if ($('#pmoreDeskLrcBtn')) $('#pmoreDeskLrcBtn').textContent = deskLrc.enabled ? '横排桌面词：开' : '横排桌面词：关';
  if ($('#npDeskLrcLockBtn')) {
    $('#npDeskLrcLockBtn').hidden = !deskLrc.enabled;
    $('#npDeskLrcLockBtn').innerHTML = deskLrc.locked ? ICON_LOCK : ICON_UNLOCK;
  }
  $$('#mobDeskLrcMode button').forEach(b => b.classList.toggle('active', (b.dataset.mlrcMode === 'double') === deskLrc.doubleLine));
  if ($('#mobDeskLrcLock')) $('#mobDeskLrcLock').innerHTML = `${deskLrc.locked ? ICON_LOCK : ICON_UNLOCK}<span id="mobDeskLrcLockLbl">${deskLrc.locked ? '已锁定穿透' : '未锁定'}</span>`;
  if ($('#mobDeskLrcSize')) { $('#mobDeskLrcSize').value = deskLrc.fontSize; $('#mobDeskLrcSizeVal').textContent = String(deskLrc.fontSize); }
  if ($('#mobDeskLrcSubScale')) { $('#mobDeskLrcSubScale').value = deskLrc.subScale; $('#mobDeskLrcSubVal').textContent = String(deskLrc.subScale); }
  if ($('#mobDeskLrcGap')) { $('#mobDeskLrcGap').value = deskLrc.lineSpacing; $('#mobDeskLrcGapVal').textContent = String(deskLrc.lineSpacing); }
  $$('#mobDeskLrcColors .sw-dot').forEach(d => d.classList.toggle('active', d.dataset.col === deskLrc.color));
}

async function pushDeskLrcState() {
  renderDeskLrcControls();
  const l1 = deskLine1 || (curTrack() ? curTrack().song_name : 'Attune · 知音');
  const l2 = deskLrc.doubleLine ? (deskLine2 || (curTrack() ? curTrack().singers : '')) : '';
  if (Native && typeof Native.setDesktopLyrics === 'function') {
    $('#inAppDeskLrc').hidden = true;
    try {
      const res = await Native.setDesktopLyrics({
        visible: deskLrc.enabled, line1: l1, line2: l2, doubleLine: deskLrc.doubleLine,
        fontSize: deskLrc.fontSize, subScale: deskLrc.subScale / 100, lineSpacing: deskLrc.lineSpacing,
        color: deskLrc.color, locked: deskLrc.locked,
      });
      if (deskLrc.enabled && res && res.needPermission) {
        deskLrc.enabled = false; saveDeskLrc(); renderDeskLrcControls();
        toast('请在系统设置中允许 Attune「显示在其他应用上层」');
        Native.requestOverlayPermission().catch(() => {});
      }
    } catch {}
    return;
  }
  const box = $('#inAppDeskLrc');
  box.hidden = !deskLrc.enabled;
  box.classList.toggle('locked', deskLrc.locked);
  if (deskLrc.enabled) {
    $('#idl1').textContent = l1; $('#idl1').style.fontSize = `${deskLrc.fontSize}px`; $('#idl1').style.color = deskLrc.color;
    $('#idl2').hidden = !deskLrc.doubleLine || !l2; $('#idl2').textContent = l2;
    $('#idl2').style.fontSize = `${Math.round(deskLrc.fontSize * (deskLrc.subScale / 100))}px`;
    $('#idl2').style.marginTop = `${deskLrc.lineSpacing}px`;
  }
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
  deskLrc.enabled = !deskLrc.enabled; saveDeskLrc(); await pushDeskLrcState();
  toast(deskLrc.enabled ? '已开启横排桌面悬浮歌词' : '已关闭桌面歌词');
}
function toggleMobileDeskLrcLock() {
  deskLrc.locked = !deskLrc.locked; saveDeskLrc(); pushDeskLrcState();
  toast(deskLrc.locked ? '桌面歌词已锁定触摸穿透' : '桌面歌词已解锁，可上下拖动调位置');
}
if ($('#mobDeskLrcToggle')) $('#mobDeskLrcToggle').onclick = toggleMobileDeskLrc;
if ($('#npDeskLrcBtn')) $('#npDeskLrcBtn').onclick = toggleMobileDeskLrc;
if ($('#flDeskLrcBtn')) $('#flDeskLrcBtn').onclick = toggleMobileDeskLrc;
if ($('#pmoreDeskLrcBtn')) $('#pmoreDeskLrcBtn').onclick = toggleMobileDeskLrc;
if ($('#mobDeskLrcLock')) $('#mobDeskLrcLock').onclick = toggleMobileDeskLrcLock;
if ($('#npDeskLrcLockBtn')) $('#npDeskLrcLockBtn').onclick = toggleMobileDeskLrcLock;
$$('#mobDeskLrcMode button').forEach(b => { b.onclick = () => { deskLrc.doubleLine = b.dataset.mlrcMode === 'double'; saveDeskLrc(); pushDeskLrcState(); }; });
if ($('#mobDeskLrcSize')) $('#mobDeskLrcSize').oninput = () => { deskLrc.fontSize = Number($('#mobDeskLrcSize').value); saveDeskLrc(); pushDeskLrcState(); };
if ($('#mobDeskLrcSubScale')) $('#mobDeskLrcSubScale').oninput = () => { deskLrc.subScale = Number($('#mobDeskLrcSubScale').value); saveDeskLrc(); pushDeskLrcState(); };
if ($('#mobDeskLrcGap')) $('#mobDeskLrcGap').oninput = () => { deskLrc.lineSpacing = Number($('#mobDeskLrcGap').value); saveDeskLrc(); pushDeskLrcState(); };
$$('#mobDeskLrcColors .sw-dot').forEach(d => { d.onclick = () => { deskLrc.color = d.dataset.col; saveDeskLrc(); pushDeskLrcState(); }; });
renderDeskLrcControls();

// ---------------- 3-Entry Soda Navigation & Smart Android Back Stack ----------------
function switchTab(tab) {
  if (!['discover', 'player', 'library'].includes(tab)) tab = 'player';
  activeTab = tab;
  document.body.setAttribute('data-active-tab', tab);
  $$('.tab-view').forEach(v => v.classList.remove('active'));
  const map = { discover: '#viewDiscover', player: '#viewPlayer', library: '#viewLibrary' };
  if ($(map[tab])) $(map[tab]).classList.add('active');
  $('#stbDiscover').classList.toggle('active', tab === 'discover');
  $('#stbMine').classList.toggle('active', tab === 'library');
  if (tab === 'library') {
    updateMineHeroStats();
    renderLibrary();
  }
  if (tab === 'discover') {
    renderSearchHistory();
  }
}

$('#stbDiscover').onclick = () => { searchOpenedFromPlayer = false; switchTab('discover'); };
$('#stbMine').onclick = () => { searchOpenedFromPlayer = false; switchTab('library'); };
$('#stbCenterBtn').onclick = () => {
  if (activeTab === 'player') togglePlayPause();
  else switchTab('player');
};

function jumpToQuickSearch(fromPlayer = false) {
  searchOpenedFromPlayer = fromPlayer;
  switchTab('discover');
  setTimeout(() => {
    if ($('#searchInput')) $('#searchInput').focus();
  }, 80);
}
$('#playerSearchBtn').onclick = () => jumpToQuickSearch(true);
$('#mineSearchBtn').onclick = () => jumpToQuickSearch(false);

// Settings & Secondary Sync Directory Navigation
function openSettingsOverlay() { $('#settingsOverlay').hidden = false; syncVersionBadges(); }
function closeSettingsOverlay() { $('#settingsOverlay').hidden = true; }
function openSyncSubPage() { $('#syncSubOverlay').hidden = false; syncVersionBadges(); }
function closeSyncSubPage() { $('#syncSubOverlay').hidden = true; }

$('#mineSettingsBtn').onclick = openSettingsOverlay;
$('#settingsBackBtn').onclick = closeSettingsOverlay;
$('#openSyncSubPageBtn').onclick = openSyncSubPage;
$('#syncSubBackBtn').onclick = closeSyncSubPage;

// Full-Screen Lyrics & Full-Screen Comments Navigation
function openFullLyrics() {
  $('#fullLyricsOverlay').hidden = false;
  scrollActiveLyric(true);
}
function closeFullLyrics() {
  $('#fullLyricsOverlay').hidden = true;
  if ($('#flToolsStrip')) $('#flToolsStrip').hidden = true;
}
function openFullComments() {
  $('#fullCommentsOverlay').hidden = false;
  const cur = curTrack();
  if ($('#fcSongTitle')) $('#fcSongTitle').textContent = cur ? `《${cur.song_name}》热评` : '歌曲热评';
  if (cur) loadComments(cur, false);
  else renderMobComments(null);
}
function closeFullComments() {
  $('#fullCommentsOverlay').hidden = true;
}

$('#npLiveLrc').onclick = openFullLyrics;
$('#npArtBox').onclick = openFullLyrics;
$('#flCloseBtn').onclick = closeFullLyrics;
$('#flToolsBtn').onclick = () => { $('#flToolsStrip').hidden = !$('#flToolsStrip').hidden; };
$('#flPlayBtn').onclick = togglePlayPause;
$('#flSwitchSrcBtn').onclick = () => openMobSwitchSourceModal();
$('#flOpenCmtBtn').onclick = () => { closeFullLyrics(); openFullComments(); };
$('#flFavBtn').onclick = () => toggleFavorite(curTrack());
$('#flDlBtn').onclick = () => downloadMobileTrack(curTrack(), $('#flDlBtn'));

$('#plOpenCommentsBtn').onclick = openFullComments;
$('#fcCloseBtn').onclick = closeFullComments;

let lastBackPressAt = 0;
window.__attuneHandleBack = window.__lyraHandleBack = function () {
  if (!$('#qrScanOverlay').hidden) { closeQrScanner(); return true; }
  if (carCockpitOpen) { setCarMode(false); return true; }
  const modals = ['#analyticsModal', '#modeSelectModal', '#playerMoreModal', '#mobAltSrcModal', '#mobPlayQualModal', '#mobDlQualModal', '#mobCoffeeModal', '#newPlModal', '#importPlModal', '#addToPlModal'];
  for (const m of modals) {
    if ($(m) && !$(m).hidden) { $(m).hidden = true; return true; }
  }
  if ($('#plDetailSheet').classList.contains('open')) { closePlDetailSheet(); return true; }
  if ($('#queueSheet').classList.contains('open')) { closeQueueSheet(); return true; }
  if (!$('#syncSubOverlay').hidden) { closeSyncSubPage(); return true; }
  if (!$('#settingsOverlay').hidden) { closeSettingsOverlay(); return true; }
  if (!$('#fullCommentsOverlay').hidden) { closeFullComments(); return true; }
  if (!$('#fullLyricsOverlay').hidden) { closeFullLyrics(); return true; }
  if (activeTab === 'discover' && !$('#searchResultsArea').hidden) {
    showSearchExplore();
    if (searchOpenedFromPlayer) { searchOpenedFromPlayer = false; switchTab('player'); }
    return true;
  }
  if (activeTab === 'discover' && searchOpenedFromPlayer) {
    searchOpenedFromPlayer = false; switchTab('player'); return true;
  }
  if (activeTab === 'library' && openedCustomPlId) {
    openedCustomPlId = ''; renderLibrary(); return true;
  }
  if (activeTab === 'library' && activeLibTab !== 'playlists') {
    switchLibTab('playlists'); return true;
  }
  if (activeTab !== 'player') {
    switchTab('player'); return true;
  }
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
const MOB_QUAL_LBL = { standard: '标准 128k', high: '极高 320k', lossless: '无损 FLAC', hires: 'Hi-Res 母带' };

function syncMobDlQualUI() {
  $$('#mobDlQualSeg [data-mdlq]').forEach(b => b.classList.toggle('active', b.dataset.mdlq === mobDlQuality));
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
  if (/deezer/i.test(raw)) return '全球';
  return '';
}

let mobDlPickSeq = 0;
let mobSelectedDlQual = mobDlQuality;
let mobSelectedDlIdx = -1;
let mobLoadedDlAlts = [];
let mobManualRowLocked = false;

function renderMobDlSelectionUI() {
  $$('[data-pick-dlq]').forEach(b => {
    const q = b.dataset.pickDlq;
    b.classList.toggle('active', q === mobSelectedDlQual);
    const em = b.querySelector('[data-mtier-st]');
    if (mobLoadedDlAlts.length) {
      const hasTier = mobLoadedDlAlts.some(a => !Array.isArray(a.availableTiers) || a.availableTiers.includes(q));
      b.classList.toggle('has-tier', hasTier);
      if (em) em.textContent = hasTier ? '有源' : '自动';
    } else if (em) {
      em.textContent = '';
    }
  });
  $$('#mobDlSourcesList .mob-dl-src-item').forEach((el, i) => {
    el.classList.toggle('selected', i === mobSelectedDlIdx);
  });
  const sumEl = $('#mobDlSelSummary');
  if (sumEl) {
    const qTxt = MOB_QUAL_LBL[mobSelectedDlQual] || '极高 320k';
    const picked = (mobSelectedDlIdx >= 0 && mobLoadedDlAlts[mobSelectedDlIdx]) ? mobLoadedDlAlts[mobSelectedDlIdx] : null;
    if (picked) {
      const plat = cleanMobSourceBadge(picked) || picked.sourceLabel || '优选源';
      sumEl.textContent = `已选：${plat} · ${qTxt}（${picked.versionTag || '正式原版'}）`;
    } else {
      sumEl.textContent = `已选：${qTxt} · 自动优选正式原版`;
    }
  }
}

function autoPickBestMobAltForQual(q) {
  if (!mobLoadedDlAlts.length) { mobSelectedDlIdx = -1; return; }
  const idx = mobLoadedDlAlts.findIndex(a => a.versionTag === '正式原版' && (!Array.isArray(a.availableTiers) || a.availableTiers.includes(q)));
  mobSelectedDlIdx = idx >= 0 ? idx : 0;
}

async function loadMobDlSources(t, seq) {
  const listEl = $('#mobDlSourcesList');
  const cntEl = $('#mobDlSrcCnt');
  if (!listEl || typeof E.findTrackAlternatives !== 'function') return;
  mobLoadedDlAlts = [];
  mobSelectedDlIdx = -1;
  mobManualRowLocked = false;
  if (cntEl) cntEl.textContent = '检索中…';
  listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:12px"><span class="spin"></span>正在匹配五大平台正式原版…</div>`;
  renderMobDlSelectionUI();
  try {
    const alts = await E.findTrackAlternatives(t);
    if (seq !== mobDlPickSeq) return;
    mobLoadedDlAlts = alts || [];
    if (!mobLoadedDlAlts.length) {
      if (cntEl) cntEl.textContent = '自动优选';
      listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:10px">点击下方「立即下载」将按所选音质直接下载</div>`;
      renderMobDlSelectionUI();
      return;
    }
    if (cntEl) cntEl.textContent = `${mobLoadedDlAlts.length} 个音源`;
    autoPickBestMobAltForQual(mobSelectedDlQual);
    listEl.innerHTML = '';
    mobLoadedDlAlts.forEach((alt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mob-dl-src-item' + (idx === mobSelectedDlIdx ? ' selected' : '');
      const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || alt.source;
      const subParts = [alt.album && alt.album !== '单曲' ? alt.album : '', alt.duration && alt.duration !== '—' ? alt.duration : '', alt.versionTag || '正式原版'].filter(Boolean);
      btn.innerHTML = `
        <span class="mob-src-radio"></span>
        <div class="mob-src-main">
          <div class="mob-src-title">${esc(alt.song_name)} — ${esc(alt.singers)}</div>
          <div class="mob-src-sub">${esc(subParts.join(' · '))}</div>
        </div>
        <div class="mob-src-tags">
          <span class="mob-src-pill">${esc(alt.lossless ? 'FLAC' : '320k')}</span>
          <span class="mob-src-pill plat">${esc(plat)}</span>
        </div>`;
      btn.onclick = () => {
        mobSelectedDlIdx = idx;
        mobManualRowLocked = true;
        renderMobDlSelectionUI();
      };
      listEl.appendChild(btn);
    });
    renderMobDlSelectionUI();
  } catch {
    if (seq === mobDlPickSeq) {
      if (cntEl) cntEl.textContent = '直接下载';
      listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:10px">点击右下角「立即下载」即可下载</div>`;
    }
  }
}

function downloadMobileTrack(t, btnEl = null) {
  if (!t) { toast('请先选择一首歌曲'); return; }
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

const closeMobDlModal = () => { $('#mobDlQualModal').hidden = true; pendingMobDl = null; };
if ($('#mobDlQualCancelBtn')) $('#mobDlQualCancelBtn').onclick = closeMobDlModal;
if ($('#mobDlCancelBtn2')) $('#mobDlCancelBtn2').onclick = closeMobDlModal;
$$('[data-pick-dlq]').forEach(btn => {
  btn.onclick = () => {
    mobSelectedDlQual = btn.dataset.pickDlq || 'high';
    if (!mobManualRowLocked) autoPickBestMobAltForQual(mobSelectedDlQual);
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
    const stream = await E.resolvePlayable(t, { preferMp3: quality !== 'lossless' && quality !== 'hires', quality, exactSource });
    const ext = stream.ext || 'mp3';
    const safeTitle = `${t.song_name} - ${String(t.singers || '').replace(/\s*\/\s*/g, '、')}`.replace(/[\\/:*?"<>|]/g, ' ').trim();
    const filename = `${safeTitle}.${ext}`;
    let savedPath = `Downloads/Attune/${filename}`;
    if (Native && typeof Native.downloadTrack === 'function') {
      const res = await Native.downloadTrack({ url: stream.url, filename, title: t.song_name });
      if (!res || !res.ok) throw new Error((res && res.error) || '直连下载失败');
      if (res.path) savedPath = res.path;
      toast(`已下载《${t.song_name}》${res.sizeMb ? ` (${res.sizeMb} MB)` : ''}`);
    } else {
      const a = document.createElement('a');
      a.href = stream.url; a.download = filename; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      toast(`已调起下载《${t.song_name}》`);
    }
    store.downloads = [
      { ...t, _resolvedSource: stream.sourceLabel || cleanMobSourceBadge(t), _alts: undefined, savedPath, savedAt: Date.now() },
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
    $('#npDlBtn').innerHTML = curDone ? ICON_DL_DONE : ICON_DL;
  }
  if ($('#flDlBtn')) {
    $('#flDlBtn').classList.toggle('done', curDone);
    $('#flDlBtn').innerHTML = curDone ? ICON_DL_DONE : ICON_DL;
  }
  $$('.t-row').forEach(row => {
    const done = store.downloads.some(x => trackKey(x) === row.dataset.tk);
    const btn = row.querySelector('.dl');
    if (btn) { btn.classList.toggle('done', done); btn.innerHTML = done ? ICON_DL_DONE : ICON_DL; }
  });
}

// ---------------- Clean Track Row Renderer ----------------
function createRow(t, opts = {}) {
  const li = document.createElement('li');
  li.className = 't-row' + (curTrack() && trackKey(curTrack()) === trackKey(t) ? ' playing' : '');
  li.dataset.tk = trackKey(t);
  const done = isDownloaded(t);
  const covHtml = t.cover_url ? `<img src="${esc(t.cover_url)}" loading="lazy" onerror="this.remove()">` : ICON_NOTE;
  const srcBadge = cleanMobSourceBadge(t);
  const subParts = [t.singers, t.album && t.album !== '单曲' ? t.album : '', t.duration && t.duration !== '—' ? t.duration : ''].filter(Boolean);
  li.innerHTML = `
    <div class="t-cov">${covHtml}</div>
    <div class="t-main">
      <div class="t-name">${esc(t.song_name)}</div>
      <div class="t-sub">
        ${t.lossless ? '<span class="t-tag ll">SQ</span>' : ''}
        ${srcBadge ? `<span class="t-tag">${esc(srcBadge)}</span>` : ''}
        ${esc(subParts.join(' · '))}
      </div>
    </div>
    <div class="t-acts">
      <button type="button" class="t-ibtn dl ${done ? 'done' : ''}" aria-label="下载">${done ? ICON_DL_DONE : ICON_DL}</button>
      <button type="button" class="t-ibtn addpl" aria-label="收藏到歌单">${ICON_PLUS}</button>
    </div>`;
  li.onclick = () => opts.onPlay && opts.onPlay();
  const dlBtn = li.querySelector('.dl');
  dlBtn.onclick = (e) => { e.stopPropagation(); downloadMobileTrack(t, dlBtn); };
  li.querySelector('.addpl').onclick = (e) => { e.stopPropagation(); openAddToPlModal(t); };
  return li;
}

function syncFavUI() {
  const cur = curTrack();
  const liked = isFav(cur);
  if ($('#npFavBtn')) $('#npFavBtn').classList.toggle('on', liked);
  if ($('#flFavBtn')) $('#flFavBtn').classList.toggle('on', liked);
  if ($('#carFavBtn')) $('#carFavBtn').classList.toggle('on', liked);
}

function toggleFavorite(t) {
  if (!t) return;
  const fp = favPlaylist();
  const k = trackKey(t);
  const idx = fp.tracks.findIndex(x => trackKey(x) === k);
  if (idx >= 0) {
    fp.tracks.splice(idx, 1);
    toast(`已取消喜欢《${t.song_name}》`);
  } else {
    fp.tracks.unshift({ ...t, _alts: undefined });
    toast(`已加入「我喜欢的音乐」`);
  }
  saveStore(); syncFavUI(); updateMineHeroStats();
  if (activeTab === 'library') renderLibrary();
}

// ---------------- ENTRY 1: 发现 (Atmospheric Mood Cards + Daily Recs + Plaza + Dual Search) ----------------
const SODA_MOOD_CARDS = [
  { id: 'taste',   title: '今日知音推荐', sub: '依据你的收藏与听歌偏好甄选', cover: './radios/chinese_classic.jpg', kind: 'chart', chart: 'taste' },
  { id: 'roam',    title: '私人漫游 FM',  sub: '顺着喜爱的曲风无限沉浸连播', cover: './radios/night_drive.jpg',     kind: 'roam' },
  { id: 'hot100',  title: '全网热榜 Top 100', sub: '多平台实时爆火热歌总榜', cover: './radios/global_pop.jpg',      kind: 'chart', chart: 'hot' },
  { id: 'redisc',  title: '曾经爱听 · 拾遗', sub: '重温你收藏与听过的熟悉旋律', cover: './radios/cafe_jazz.jpg',       kind: 'rediscover' },
  { id: 'classic', title: '怀旧岁月老歌', sub: '一首歌一段故事，句句经典',   cover: './radios/cantonese.jpg',       kind: 'chart', chart: 'classic' },
  { id: 'heal',    title: '深夜 EMO 治愈', sub: '晚风与耳机里的温柔独处',     cover: './radios/night_chill.jpg',     kind: 'curated', plId: 'attune_midnight_heal' },
];

function renderSodaMoodCards() {
  const grid = $('#sodaMoodGrid');
  if (!grid) return;
  const favFirst = favPlaylist().tracks[0];
  const histFirst = store.history[0];
  grid.innerHTML = SODA_MOOD_CARDS.map(c => {
    let sub = c.sub;
    let cov = c.cover;
    if (c.id === 'redisc' && (favFirst || histFirst)) {
      const ref = favFirst || histFirst;
      sub = `重温《${ref.song_name}》等熟悉好歌`;
      if (ref.cover_url) cov = ref.cover_url;
    }
    return `
      <button type="button" class="soda-mood-card" data-smood="${esc(c.id)}">
        <img src="${esc(cov)}" alt="" loading="lazy" onerror="this.src='./radios/chinese_classic.jpg'">
        <strong>${esc(c.title)}</strong>
        <small>${esc(sub)}</small>
      </button>`;
  }).join('');

  grid.querySelectorAll('[data-smood]').forEach(btn => {
    btn.onclick = async () => {
      const item = SODA_MOOD_CARDS.find(x => x.id === btn.dataset.smood);
      if (!item) return;
      if (item.kind === 'rediscover') {
        const pool = [...favPlaylist().tracks, ...store.history];
        const uniq = [];
        const seen = new Set();
        for (const t of pool) {
          const k = trackKey(t);
          if (k && !seen.has(k)) { seen.add(k); uniq.push(t); }
        }
        if (uniq.length) {
          startQueue(uniq, 0, true);
          switchTab('player');
          toast('正在重温你曾经爱听的歌曲');
        } else {
          await playModeChannel('classic', true);
        }
        return;
      }
      if (item.kind === 'curated') {
        const pl = (E.POPULAR_PLAYLISTS || []).find(p => p.id === item.plId) || (E.POPULAR_PLAYLISTS || [])[0];
        if (pl) openPopularPlaylist(pl, false);
        return;
      }
      if (item.kind === 'roam') {
        await playModeChannel('taste', true);
        return;
      }
      await playModeChannel(item.chart || 'hot', true);
    };
  });
}

$$('#discoverSecTabs [data-dsec]').forEach(btn => {
  btn.onclick = () => {
    discoverSection = btn.dataset.dsec || 'rec';
    $$('#discoverSecTabs [data-dsec]').forEach(b => b.classList.toggle('active', b === btn));
    $('#dsecRec').hidden = discoverSection !== 'rec';
    $('#dsecPlaza').hidden = discoverSection !== 'plaza';
    if (discoverSection === 'plaza' && !mobPlazaItems.length) {
      loadMobilePublicPlaza(false);
      renderCuratedPlazaGrid();
    }
  };
});

async function loadChart(key, force = false) {
  activeChart = key || 'taste';
  $$('#chartTabs [data-chart]').forEach(b => b.classList.toggle('active', b.dataset.chart === activeChart));
  const ul = $('#chartList');
  if (!force && chartCache[activeChart] && chartCache[activeChart].length) {
    renderChartTracks(chartCache[activeChart]);
    return chartCache[activeChart];
  }
  if (ul) ul.innerHTML = `<li class="empty-box"><span class="spin"></span>正在同步推荐曲库…</li>`;
  try {
    const likedArtists = [...new Set([
      ...favPlaylist().tracks.map(t => (t.singers || '').split('/')[0].trim()),
      ...store.history.slice(0, 20).map(t => (t.singers || '').split('/')[0].trim()),
    ].filter(Boolean))];
    const tracks = await E.buildPersonalizedTop100(activeChart, likedArtists);
    chartCache[activeChart] = tracks || [];
    renderChartTracks(chartCache[activeChart]);
    return chartCache[activeChart];
  } catch {
    if (ul) ul.innerHTML = `<li class="empty-box">推荐加载失败，请点击「换一批」重试</li>`;
    return [];
  }
}

function renderChartTracks(list) {
  const ul = $('#chartList');
  if (!ul) return;
  ul.innerHTML = '';
  if (!list || !list.length) {
    ul.innerHTML = `<li class="empty-box">暂无曲目，请刷新重试</li>`;
    return;
  }
  list.slice(0, 60).forEach((t, idx) => {
    ul.appendChild(createRow(t, { onPlay: () => { startQueue(list, idx, true); switchTab('player'); } }));
  });
}

$$('#chartTabs [data-chart]').forEach(b => { b.onclick = () => loadChart(b.dataset.chart, false); });
if ($('#chartRefreshBtn')) $('#chartRefreshBtn').onclick = () => loadChart(activeChart, true);
if ($('#discoverPlayAllBtn')) {
  $('#discoverPlayAllBtn').onclick = () => {
    const list = chartCache[activeChart] || [];
    if (list.length) { startQueue(list, 0, true); switchTab('player'); }
  };
}

// Playlist Square inside 发现
const MOB_PLAZA_CATS = ['全部精选', '华语', '经典老歌', '抖音热歌', '粤语', '欧美', '日韩ACG', '古风', '民谣摇滚', '深夜治愈', '纯音乐', '学习专注', '运动驾车'];
let mobPlazaPage = 1;
let mobPlazaItems = [];

function renderMobPlazaCats() {
  const box = $('#mobPlazaCatChips');
  if (!box) return;
  box.innerHTML = MOB_PLAZA_CATS.map(c => `<button type="button" class="h-pill${mobPlazaCat === c ? ' active' : ''}" data-mcat="${esc(c)}">${esc(c)}</button>`).join('');
  box.querySelectorAll('[data-mcat]').forEach(b => {
    b.onclick = () => { mobPlazaCat = b.dataset.mcat; renderMobPlazaCats(); loadMobilePublicPlaza(false); };
  });
}

function renderPlazaCardHTML(p, attrName, idx) {
  return `
    <button type="button" class="pl-plaza-card" ${attrName}="${idx}">
      <img src="${esc(p.cover || './radios/chinese_classic.jpg')}" alt="" loading="lazy" onerror="this.src='./radios/chinese_classic.jpg'">
      ${p.tag ? `<span class="pl-plat-tag">${esc(p.tag)}</span>` : ''}
      <div class="pl-plaza-body">
        <strong>${esc(p.title)}</strong>
        <small>${esc(p.sub || '')}</small>
      </div>
    </button>`;
}

async function loadMobilePublicPlaza(append = false) {
  const grid = $('#mobPublicPlazaGrid');
  const moreBtn = $('#mobPlazaMoreBtn');
  if (!grid || !E.browseMobilePlaza) return;
  if (!append) {
    mobPlazaPage = 1;
    mobPlazaItems = [];
    grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1"><span class="spin"></span>正在聚合公开歌单…</div>`;
    if (moreBtn) moreBtn.hidden = true;
  } else {
    mobPlazaPage += 1;
    if (moreBtn) { moreBtn.disabled = true; moreBtn.textContent = '加载中…'; }
  }
  const list = await E.browseMobilePlaza(mobPlazaPlatform, mobPlazaCat, mobPlazaPage);
  if (!append && !list.length) {
    grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1">暂无相关歌单，换个分类试试</div>`;
    if (moreBtn) moreBtn.hidden = true;
    return;
  }
  const seen = new Set(mobPlazaItems.map(x => x.id));
  const fresh = list.filter(x => x && !seen.has(x.id));
  mobPlazaItems = append ? [...mobPlazaItems, ...fresh] : fresh;
  grid.innerHTML = mobPlazaItems.map((p, i) => renderPlazaCardHTML(p, 'data-pubidx', i)).join('');
  grid.querySelectorAll('[data-pubidx]').forEach(card => {
    card.onclick = () => openPopularPlaylist(mobPlazaItems[Number(card.dataset.pubidx)], false);
  });
  if (moreBtn) {
    moreBtn.disabled = false;
    moreBtn.textContent = '加载更多歌单';
    moreBtn.hidden = fresh.length < 4;
  }
}

function renderCuratedPlazaGrid() {
  const grid = $('#popPlaylistsGrid');
  if (!grid || !E.getRankedCuratedPlaylists) return;
  const list = E.getRankedCuratedPlaylists();
  grid.innerHTML = list.map((p, i) => renderPlazaCardHTML(p, 'data-curidx', i)).join('');
  grid.querySelectorAll('[data-curidx]').forEach(card => {
    card.onclick = () => openPopularPlaylist(list[Number(card.dataset.curidx)], false);
  });
}

if ($('#mobPlazaMoreBtn')) $('#mobPlazaMoreBtn').onclick = () => loadMobilePublicPlaza(true);
$$('#mobPlazaPlatTabs [data-mpplat]').forEach(b => {
  b.onclick = () => {
    mobPlazaPlatform = b.dataset.mpplat || 'all';
    $$('#mobPlazaPlatTabs [data-mpplat]').forEach(x => x.classList.toggle('active', x === b));
    loadMobilePublicPlaza(false);
  };
});
renderMobPlazaCats();
renderCuratedPlazaGrid();

const curatedCache = {};
async function openPopularPlaylist(meta, forceRefresh = false) {
  if (!meta) return;
  const slot = E.getCuratedTimeSlot ? E.getCuratedTimeSlot().slot : 0;
  const cacheKey = `${meta.id}:${slot}`;
  activePlazaData = { name: meta.title, tracks: [] };
  $('#plDetailTitle').textContent = meta.title;
  $('#plDetailSub').textContent = '正在匹配正式原版音源…';
  $('#plDetailList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在加载歌单曲目…</li>`;
  $('#plDetailSheet').classList.add('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'false');
  try {
    let tracks = forceRefresh ? null : curatedCache[cacheKey];
    if (!tracks || !tracks.length) {
      if (meta.queries) tracks = await E.resolveCuratedPlaylist(meta, 0);
      else if (meta.platform === 'migu' && E.fetchMiguPlaylist) tracks = ((await E.fetchMiguPlaylist(meta.rawId || String(meta.id).replace(/^mg:/, ''))).tracks) || [];
      else if (meta.platform === 'deezer' && E.fetchDeezerPlaylist) tracks = ((await E.fetchDeezerPlaylist(meta.rawId || String(meta.id).replace(/^dz:/, ''))).tracks) || [];
      else tracks = ((await E.fetchNetEasePlaylist(meta.id, 120)).tracks) || [];
      if (tracks.length) curatedCache[cacheKey] = tracks;
    }
    activePlazaData = { name: meta.title, tracks };
    $('#plDetailSub').textContent = `共 ${tracks.length} 首`;
    const ul = $('#plDetailList');
    ul.innerHTML = '';
    if (!tracks.length) { ul.innerHTML = `<li class="empty-box">该歌单暂无可播曲目</li>`; return; }
    tracks.forEach((t, idx) => ul.appendChild(createRow(t, {
      onPlay: () => { startQueue(tracks, idx, true); closePlDetailSheet(); switchTab('player'); },
    })));
  } catch {
    $('#plDetailList').innerHTML = `<li class="empty-box">歌单加载失败，请稍后重试</li>`;
  }
}

function closePlDetailSheet() {
  $('#plDetailSheet').classList.remove('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'true');
}
$('#plDetailCloseBtn').onclick = closePlDetailSheet;
$('#plDetailBackdrop').onclick = closePlDetailSheet;
$('#plDetailPlayAllBtn').onclick = () => {
  if (activePlazaData && activePlazaData.tracks.length) {
    startQueue(activePlazaData.tracks, 0, true);
    closePlDetailSheet();
    switchTab('player');
  }
};
$('#plDetailSaveBtn').onclick = () => {
  if (!activePlazaData || !activePlazaData.tracks.length) return;
  const id = 'pl_imp_' + Date.now();
  store.playlists.push({ id, name: activePlazaData.name, kind: 'imported', system: false, tracks: activePlazaData.tracks.map(t => ({ ...t, _alts: undefined })) });
  saveStore(); updateMineHeroStats();
  toast(`已收藏「${activePlazaData.name}」到我的歌单`);
};

// Dual-Scope Search (Songs + Playlist Plaza!)
function showSearchExplore() {
  $('#discoverHomeArea').hidden = false;
  $('#searchResultsArea').hidden = true;
}

function renderSearchHistory() {
  const wrap = $('#searchHistWrap');
  const box = $('#searchHistChips');
  if (!wrap || !box) return;
  if (!store.searchHist.length) { wrap.hidden = true; return; }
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

$('#searchInput').addEventListener('input', () => {
  const hasVal = Boolean($('#searchInput').value.trim());
  $('#searchClearBtn').hidden = !$('#searchInput').value;
  if (!hasVal) showSearchExplore();
});
$('#searchClearBtn').onclick = () => {
  $('#searchInput').value = '';
  $('#searchClearBtn').hidden = true;
  showSearchExplore();
  $('#searchInput').focus();
};
$('#searchBackExploreBtn').onclick = () => {
  $('#searchInput').value = '';
  $('#searchClearBtn').hidden = true;
  showSearchExplore();
  if (searchOpenedFromPlayer) {
    searchOpenedFromPlayer = false;
    switchTab('player');
  }
};

function setSearchScope(scope) {
  searchScope = scope === 'playlists' ? 'playlists' : 'songs';
  $$('#searchScopeTabs [data-sscope]').forEach(b => b.classList.toggle('active', b.dataset.sscope === searchScope));
  $('#searchSongsPane').hidden = searchScope !== 'songs';
  $('#searchPlaylistsPane').hidden = searchScope !== 'playlists';
  $('#searchPlayAllBtn').hidden = searchScope !== 'songs';
  const q = $('#searchInput').value.trim();
  if (q && searchScope === 'playlists' && !searchPlazaList.length) {
    runPlaylistSearch(q);
  }
}
$$('#searchScopeTabs [data-sscope]').forEach(b => { b.onclick = () => setSearchScope(b.dataset.sscope); });

$$('#searchSourceTabs [data-src]').forEach(p => {
  p.onclick = () => {
    searchMode = p.dataset.src || 'all';
    $$('#searchSourceTabs [data-src]').forEach(x => x.classList.toggle('active', x === p));
    if ($('#searchInput').value.trim()) runSongSearch($('#searchInput').value.trim());
  };
});

function getVisibleSearch() { return showPreviews ? searchRaw : searchRaw.filter(t => !t.is_preview); }

function renderSearchList() {
  const pvCount = searchRaw.filter(t => t.is_preview).length;
  const pvBtn = $('#togglePreviewBtn');
  if (pvCount > 0) {
    pvBtn.hidden = false;
    pvBtn.textContent = showPreviews ? `隐藏 ${pvCount} 首片段` : `已折叠 ${pvCount} 首彩铃`;
  } else { pvBtn.hidden = true; }
  const list = getVisibleSearch();
  $('#searchCountTag').textContent = `找到 ${list.length} 首正式曲目`;
  const ul = $('#searchList');
  ul.innerHTML = '';
  if (!list.length) { ul.innerHTML = `<li class="empty-box">未找到匹配歌曲，可切换上方「歌单」试试</li>`; return; }
  list.forEach((t, idx) => ul.appendChild(createRow(t, {
    onPlay: () => { startQueue(list, idx, true); switchTab('player'); },
  })));
}
$('#togglePreviewBtn').onclick = () => { showPreviews = !showPreviews; renderSearchList(); };
$('#searchPlayAllBtn').onclick = () => {
  const list = getVisibleSearch();
  if (list.length) { startQueue(list, 0, true); switchTab('player'); }
};

async function runSongSearch(q) {
  $('#searchList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在检索「${esc(q)}」正式原版…</li>`;
  try {
    searchRaw = await E.unifiedSearch(q, searchMode);
    if (searchRaw.length && !searchRaw.some(t => !t.is_preview)) showPreviews = true;
    renderSearchList();
  } catch {
    $('#searchList').innerHTML = `<li class="empty-box">搜索超时，请检查网络连接</li>`;
  }
}

async function runPlaylistSearch(q) {
  const grid = $('#searchPlazaGrid');
  if (!grid) return;
  grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1"><span class="spin"></span>正在搜全网公开歌单「${esc(q)}」…</div>`;
  try {
    searchPlazaList = await E.browseMobilePlaza('all', q, 1);
    if (!searchPlazaList.length) {
      grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1">未找到相关歌单，换个关键词试试</div>`;
      return;
    }
    grid.innerHTML = searchPlazaList.map((p, i) => renderPlazaCardHTML(p, 'data-spidx', i)).join('');
    grid.querySelectorAll('[data-spidx]').forEach(card => {
      card.onclick = () => openPopularPlaylist(searchPlazaList[Number(card.dataset.spidx)], false);
    });
  } catch {
    grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1">歌单检索失败</div>`;
  }
}

async function runSearch() {
  const q = $('#searchInput').value.trim();
  if (!q) { showSearchExplore(); return; }
  $('#searchInput').blur();
  store.searchHist = [q, ...store.searchHist.filter(x => x !== q)].slice(0, 12);
  saveStore(); renderSearchHistory();
  showPreviews = false;
  searchPlazaList = [];
  $('#discoverHomeArea').hidden = true;
  $('#searchResultsArea').hidden = false;
  if (searchScope === 'playlists') runPlaylistSearch(q);
  else runSongSearch(q);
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
    $('#mineSummaryStats').textContent = `${favCnt} 首收藏 · ${customCnt + 1} 个歌单 · ${dlCnt} 首下载`;
  }
  const mosaic = $('#mineMosaic');
  if (mosaic) {
    const covers = [...favPlaylist().tracks, ...store.history]
      .map(t => t && t.cover_url).filter(Boolean);
    const uniq = [...new Set(covers)].slice(0, 8);
    while (uniq.length < 8) uniq.push(`./radios/${['chinese_classic', 'cantonese', 'night_chill', 'global_pop'][uniq.length % 4]}.jpg`);
    mosaic.innerHTML = uniq.map(u => `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.src='./icon.png'">`).join('');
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

function switchLibTab(tab) {
  activeLibTab = tab || 'playlists';
  openedCustomPlId = '';
  $$('#libTabs [data-lib]').forEach(b => b.classList.toggle('active', b.dataset.lib === activeLibTab));
  renderLibrary();
}
$$('#libTabs [data-lib]').forEach(b => { b.onclick = () => switchLibTab(b.dataset.lib); });

function renderLibrary() {
  $$('#libTabs [data-lib]').forEach(b => b.classList.toggle('active', b.dataset.lib === activeLibTab));
  const plView = $('#libPlaylistsView');
  const trView = $('#libTracksView');
  const ul = $('#libTrackList');
  const jBox = $('#libJournalList');
  const clearBtn = $('#libClearHistBtn');
  if (clearBtn) clearBtn.hidden = true;
  if (jBox) jBox.hidden = true;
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
          <img src="${esc(favCov)}" alt="" onerror="this.src='./icon.png'">
          <span class="spr-heart-badge"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg></span>
        </div>
        <div class="spr-info">
          <strong>我喜欢的音乐</strong>
          <small>收藏 · ${fav.tracks.length} 首</small>
        </div>
      </div>`;

    customPls.forEach(p => {
      const cov = (p.tracks && p.tracks[0] && p.tracks[0].cover_url) || './icon.png';
      const kindLbl = p.kind === 'imported' || String(p.id).startsWith('pl_imp_') ? '导入歌单' : '自建歌单';
      html += `
        <div class="soda-pl-row" data-open-pl="${esc(p.id)}">
          <div class="spr-cov"><img src="${esc(cov)}" alt="" onerror="this.src='./icon.png'"></div>
          <div class="spr-info">
            <strong>${esc(p.name)}</strong>
            <small>${kindLbl} · ${(p.tracks || []).length} 首</small>
          </div>
          <button type="button" class="spr-del" data-del-pl="${esc(p.id)}">删除</button>
        </div>`;
    });

    const histCov = (store.history[0] && store.history[0].cover_url) || './radios/night_chill.jpg';
    html += `
      <div class="soda-pl-row" data-jump-lib="history">
        <div class="spr-cov"><img src="${esc(histCov)}" alt="" onerror="this.src='./icon.png'"></div>
        <div class="spr-info">
          <strong>最近播放记录</strong>
          <small>历史 · ${store.history.length} 首</small>
        </div>
      </div>`;

    box.innerHTML = html;
    box.querySelectorAll('[data-open-pl]').forEach(row => {
      row.onclick = (e) => {
        if (e.target.closest('[data-del-pl]')) return;
        const pid = row.dataset.openPl;
        if (pid === 'favorites') switchLibTab('favorites');
        else { openedCustomPlId = pid; renderLibrary(); }
      };
    });
    box.querySelectorAll('[data-del-pl]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const pl = store.playlists.find(x => x.id === btn.dataset.delPl);
        if (!pl) return;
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
    $('#libBackToPlsBtn').hidden = true;
    $('#libActiveTitle').textContent = '我的评论手札';
    $('#libActiveMeta').textContent = `共 ${mobMyJournal.length} 条听歌留念（点击直接播放该曲）`;
    $('#libPlayAllBtn').hidden = true;
    ul.hidden = true;
    jBox.hidden = false;
    renderJournalIntoBox(jBox);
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
    $('#libActiveTitle').textContent = '已下载到本地';
    tracks = store.downloads || [];
  } else if (activeLibTab === 'history') {
    $('#libBackToPlsBtn').hidden = true;
    $('#libActiveTitle').textContent = '最近播放';
    tracks = store.history || [];
    if (clearBtn) clearBtn.hidden = tracks.length === 0;
  }

  $('#libActiveMeta').textContent = `${tracks.length} 首曲目`;
  ul.innerHTML = '';
  if (!tracks.length) {
    ul.innerHTML = `<li class="empty-box">当前列表还没有歌曲</li>`;
    $('#libPlayAllBtn').onclick = () => toast('列表暂无歌曲');
    return;
  }
  tracks.forEach((t, idx) => ul.appendChild(createRow(t, {
    onPlay: () => { startQueue(tracks, idx, true); switchTab('player'); },
  })));
  $('#libPlayAllBtn').onclick = () => { startQueue(tracks, 0, true); switchTab('player'); };
}

$('#libBackToPlsBtn').onclick = () => { openedCustomPlId = ''; renderLibrary(); };
if ($('#libClearHistBtn')) {
  $('#libClearHistBtn').onclick = () => {
    store.history = []; saveStore(); renderLibrary(); toast('已清空播放历史');
  };
}

// Create & Import Playlist Modals
function openNewPlModal() {
  $('#newPlInput').value = '';
  $('#newPlModal').hidden = false;
  setTimeout(() => $('#newPlInput').focus(), 60);
}
$('#newPlBtn').onclick = openNewPlModal;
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

$('#openImportModalBtn').onclick = () => { $('#importPlModal').hidden = false; setTimeout(() => $('#importPlInput').focus(), 60); };
$('#importPlCancelBtn').onclick = () => { $('#importPlModal').hidden = true; };
$('#importPlBg').onclick = () => { $('#importPlModal').hidden = true; };
$('#importPlForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('#importPlInput').value.trim();
  if (!raw) { toast('请粘贴歌单分享链接'); return; }
  $('#importPlBtn').disabled = true;
  $('#importPlBtn').textContent = '解析中…';
  try {
    const res = await E.importAnyPlaylist(raw);
    if (!res.tracks || !res.tracks.length) throw new Error('未解析到有效曲目');
    const id = 'pl_imp_' + Date.now();
    store.playlists.push({ id, name: res.name || '导入歌单', kind: 'imported', system: false, tracks: res.tracks });
    saveStore(); updateMineHeroStats();
    $('#importPlInput').value = '';
    $('#importPlModal').hidden = true;
    activeLibTab = 'playlists';
    openedCustomPlId = id;
    switchTab('library');
    toast(`已导入「${res.name}」共 ${res.tracks.length} 首`);
  } catch (err) {
    toast(err.message || '导入失败，请确认歌单公开可见');
  } finally {
    $('#importPlBtn').disabled = false;
    $('#importPlBtn').textContent = '立即导入';
  }
});

function openAddToPlModal(t) {
  if (!t) return;
  pendingAddTrack = t;
  $('#addToPlTitle').textContent = `收藏《${t.song_name}》`;
  const box = $('#addToPlList');
  box.innerHTML = store.playlists.map(p => `
    <button type="button" class="pick-pl-item" data-pick-pl="${esc(p.id)}">
      <span>${esc(p.name)}</span>
      <small class="muted-sm">${(p.tracks || []).length} 首</small>
    </button>`).join('');
  box.querySelectorAll('[data-pick-pl]').forEach(btn => {
    btn.onclick = () => {
      const pl = store.playlists.find(x => x.id === btn.dataset.pickPl);
      if (pl && pendingAddTrack) {
        if (!pl.tracks.some(x => trackKey(x) === trackKey(pendingAddTrack))) {
          pl.tracks.unshift({ ...pendingAddTrack, _alts: undefined });
          saveStore(); syncFavUI(); updateMineHeroStats();
          toast(`已收藏至「${pl.name}」`);
        } else {
          toast(`已在「${pl.name}」中`);
        }
      }
      pendingAddTrack = null;
      $('#addToPlModal').hidden = true;
    };
  });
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
    b.style.background = active ? 'var(--accent)' : '';
    b.style.color = active ? '#071710' : '';
  });
}
$$('#speedBtns button').forEach(b => { b.onclick = () => { applySpeed(Number(b.dataset.spd)); toast(`播放倍速：${b.dataset.spd}x`); }; });
applySpeed(playSpeed);

const MOB_PQ_LABELS = { standard: '标准', high: '极高', lossless: '无损', hires: 'Hi-Res' };
function syncMobPlayQualUI() {
  const lbl = MOB_PQ_LABELS[mobPlayQual] || '极高';
  if ($('#npPlayQualBtn')) $('#npPlayQualBtn').textContent = lbl;
  if ($('#carQualBtn')) $('#carQualBtn').textContent = lbl;
  $$('#mobPlayQualSeg [data-mpq]').forEach(b => b.classList.toggle('active', b.dataset.mpq === mobPlayQual));
}
async function setMobPlayQual(tier, reloadNow = true) {
  if (!['standard', 'high', 'lossless', 'hires'].includes(tier)) return;
  mobPlayQual = tier;
  localStorage.setItem('attune_mob_play_qual', tier);
  syncMobPlayQualUI();
  if ($('#mobPlayQualModal')) $('#mobPlayQualModal').hidden = true;
  const cur = curTrack();
  if (!reloadNow || !cur) { toast(`播放音质：${MOB_PQ_LABELS[tier]}`); return; }
  const resumeAt = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
  const wasPlaying = !audioDirect.paused;
  toast(`正在切换为 ${MOB_PQ_LABELS[tier]}…`);
  try {
    const stream = await E.resolvePlayable(cur, { quality: tier });
    cur._resolvedSource = stream.sourceLabel || cur._resolvedSource || cleanMobSourceBadge(cur);
    updateNowPlayingUI(cur);
    audioDirect.src = stream.url; audioDirect.playbackRate = playSpeed;
    audioDirect.addEventListener('loadedmetadata', () => {
      if (resumeAt > 1 && isFinite(audioDirect.duration) && resumeAt < audioDirect.duration - 1) {
        try { audioDirect.currentTime = resumeAt; } catch {}
      }
      if (wasPlaying) audioDirect.play().catch(() => {});
    }, { once: true });
    toast(`已切换至 ${MOB_PQ_LABELS[stream.quality || tier]}`);
  } catch {
    toast('当前音源暂不支持该档位');
  }
}
syncMobPlayQualUI();
$('#npPlayQualBtn').onclick = () => { $('#mobPlayQualModal').hidden = false; };
$('#mobPlayQualBg').onclick = () => { $('#mobPlayQualModal').hidden = true; };
$('#mobPlayQualCancelBtn').onclick = () => { $('#mobPlayQualModal').hidden = true; };
$$('#mobPlayQualModal [data-pick-pq]').forEach(b => { b.onclick = () => setMobPlayQual(b.dataset.pickPq, true); });
$$('#mobPlayQualSeg [data-mpq]').forEach(b => { b.onclick = () => setMobPlayQual(b.dataset.mpq, true); });

// Audio Source Switcher
let mobAltSrcSeq = 0;
async function openMobSwitchSourceModal() {
  const cur = curTrack();
  if (!cur) { toast('请先播放一首歌曲'); return; }
  if ($('#playerMoreModal')) $('#playerMoreModal').hidden = true;
  const modal = $('#mobAltSrcModal');
  const listEl = $('#mobAltSrcList');
  if ($('#mobAltSrcTitle')) $('#mobAltSrcTitle').textContent = `切换音源 · ${cur.song_name}`;
  listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:14px"><span class="spin"></span>正在探测 QQ / 网易云 / 酷狗 / 酷我正式原版…</div>`;
  modal.hidden = false;
  const seq = ++mobAltSrcSeq;
  try {
    const alts = await E.findTrackAlternatives(cur);
    if (seq !== mobAltSrcSeq) return;
    if (!alts || !alts.length) {
      listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:14px">暂无其他可用平台音源</div>`;
      return;
    }
    listEl.innerHTML = '';
    const curSrc = cur._resolvedSource || cleanMobSourceBadge(cur);
    alts.forEach(alt => {
      const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || alt.source;
      const isCur = Boolean(curSrc && plat === curSrc && alt.versionTag === '正式原版');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mob-dl-src-item' + (isCur ? ' selected' : '');
      const subParts = [alt.album && alt.album !== '单曲' ? alt.album : '', alt.duration && alt.duration !== '—' ? alt.duration : '', alt.versionTag || '正式原版'].filter(Boolean);
      btn.innerHTML = `
        <span class="mob-src-radio"></span>
        <div class="mob-src-main">
          <div class="mob-src-title">${esc(alt.song_name)} — ${esc(alt.singers)}</div>
          <div class="mob-src-sub">${esc(subParts.join(' · '))}</div>
        </div>
        <div class="mob-src-tags">
          <span class="mob-src-pill">${esc(alt.lossless ? 'FLAC' : '320k')}</span>
          <span class="mob-src-pill plat">${esc(plat)}</span>
        </div>`;
      btn.onclick = () => switchMobileAudioSource(alt);
      listEl.appendChild(btn);
    });
  } catch {
    if (seq === mobAltSrcSeq) listEl.innerHTML = `<div class="muted-sm" style="text-align:center;padding:14px">音源检索超时</div>`;
  }
}

async function switchMobileAudioSource(alt) {
  const cur = curTrack();
  if (!cur || !alt) return;
  $('#mobAltSrcModal').hidden = true;
  const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || '新音源';
  const resumeAt = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
  toast(`正在切换至 ${plat}…`);
  try {
    const stream = await E.resolvePlayable(alt, { quality: mobPlayQual, exactSource: true });
    cur._resolvedSource = stream.sourceLabel || plat;
    if (alt.qqMid) { cur.qqMid = alt.qqMid; cur.qqSongId = alt.qqSongId || cur.qqSongId; }
    if (alt.neteaseId) cur.neteaseId = alt.neteaseId;
    if (alt.kugouHash) { cur.kugouHash = alt.kugouHash; cur.kugou320Hash = alt.kugou320Hash; cur.kugouSqHash = alt.kugouSqHash; }
    if (alt.rid) cur.rid = alt.rid;
    if (!cur.cover_url && alt.cover_url) cur.cover_url = alt.cover_url;
    updateNowPlayingUI(cur);
    audioDirect.src = stream.url; audioDirect.playbackRate = playSpeed;
    audioDirect.addEventListener('loadedmetadata', () => {
      if (resumeAt > 1 && isFinite(audioDirect.duration) && resumeAt < audioDirect.duration - 2) {
        try { audioDirect.currentTime = resumeAt; } catch {}
      }
      audioDirect.play().catch(() => {});
    }, { once: true });
    loadLyrics(cur, playReq);
    toast(`已切换至 ${cur._resolvedSource}`);
  } catch {
    toast(`${plat} 该版本暂不可播，请尝试其他源`);
  }
}
$('#npSwitchSrcBtn').onclick = openMobSwitchSourceModal;
if ($('#pmoreSwitchSrcBtn')) $('#pmoreSwitchSrcBtn').onclick = openMobSwitchSourceModal;
if ($('#carSwitchSrcBtn')) $('#carSwitchSrcBtn').onclick = openMobSwitchSourceModal;
$('#mobAltSrcBg').onclick = () => { $('#mobAltSrcModal').hidden = true; };
$('#mobAltSrcCloseBtn').onclick = () => { $('#mobAltSrcModal').hidden = true; };

function curTrack() { return (qIdx >= 0 && qIdx < queue.length) ? queue[qIdx] : null; }

function persistQueueSnapshot() {
  if (!queue.length) return;
  saveJSON('attune_mob_last_queue_v1', {
    idx: Math.max(0, qIdx),
    tracks: queue.slice(0, 50).map(t => ({ ...t, _alts: undefined })),
  });
}

function startQueue(list, idx = 0, autoPlay = true) {
  queue = (list || []).map(t => ({ ...t }));
  playAt(idx, autoPlay);
}

async function prefetchCommentBadge(track, reqId) {
  if (!track) return;
  if ($('#plCmtCountBadge')) $('#plCmtCountBadge').textContent = '热评';
  try {
    const res = typeof E.fetchAllComments === 'function'
      ? await E.fetchAllComments(track)
      : await E.fetchNetEaseComments(track);
    if (reqId !== playReq) return;
    lastCmtKey = trackKey(track);
    mobCmtData = res;
    const tot = Number((res && res.total) || 0);
    if ($('#plCmtCountBadge')) {
      $('#plCmtCountBadge').textContent = tot >= 10000 ? `${(tot / 10000).toFixed(1)}w` : (tot > 0 ? String(tot) : '热评');
    }
    if (!$('#fullCommentsOverlay').hidden) renderMobComments(track);
  } catch {}
}

async function playAt(idx, autoPlay = true) {
  if (idx < 0 || idx >= queue.length) return;
  qIdx = idx; lrcOffset = 0;
  mobTrackStartedAt = Date.now();
  const reqId = ++playReq;
  const t = queue[idx];
  persistQueueSnapshot();
  audioDirect.pause();
  updateNowPlayingUI(t);
  syncRowHighlight();
  renderQueueList();

  loadLyrics(t, reqId);
  prefetchCommentBadge(t, reqId);

  if (!autoPlay) {
    syncPlayButtons(false);
    return;
  }

  try {
    const stream = await E.resolvePlayable(t, { quality: mobPlayQual });
    if (reqId !== playReq) return;
    t._resolvedSource = stream.sourceLabel || cleanMobSourceBadge(t) || '在线';
    audioDirect.src = stream.url;
    audioDirect.playbackRate = playSpeed;
    await audioDirect.play();
    syncPlayButtons(true);
    notifyNativePlayback(t, true);
    store.history = [{ ...t, _alts: undefined }, ...store.history.filter(x => trackKey(x) !== trackKey(t))].slice(0, 120);
    const primArtist = String(t.singers || '').split(/[\/、,&]/)[0].trim();
    if (primArtist) store.artistStats[primArtist] = (store.artistStats[primArtist] || 0) + 1;
    saveStore();
    updateMediaSession(t);
    updateNowPlayingUI(t);
  } catch {
    if (reqId !== playReq) return;
    toast(`《${t.song_name}》暂无法播放，自动跳至下一曲`);
    if (queue.length > 1) setTimeout(() => playNext(true), 550);
  }
}

function notifyNativePlayback(t, playing) {
  if (!Native || typeof Native.updatePlayback !== 'function') return;
  const tr = t || curTrack();
  Native.updatePlayback({ title: tr ? tr.song_name : 'Attune · 知音', artist: tr ? tr.singers : '', playing: Boolean(playing) }).catch(() => {});
}

function updateNowPlayingUI(t) {
  if (!t) return;
  const srcTxt = t._resolvedSource || cleanMobSourceBadge(t) || '音源';
  $('#npTitle').textContent = t.song_name || '未在播放';
  $('#npArtist').textContent = t.singers || '—';
  if ($('#npSwitchSrcLbl')) $('#npSwitchSrcLbl').textContent = srcTxt;
  $('#npLrc1').textContent = t.song_name || 'Attune · 知音';
  $('#npLrc2').textContent = t.singers || '';
  $('#npLrc1').style.setProperty('--k-pct', '100%');
  if ($('#flSongTitle')) $('#flSongTitle').textContent = t.song_name || '';
  if ($('#flSongArtist')) $('#flSongArtist').textContent = `${t.singers || ''}${srcTxt ? ' · ' + srcTxt : ''}`;
  if ($('#flCoverImg')) $('#flCoverImg').src = t.cover_url || './icon.png';

  deskLine1 = t.song_name; deskLine2 = t.singers;
  if (deskLrc.enabled) pushDeskLrcState();

  const covUrl = t.cover_url || './icon.png';
  $('#npArtBox').innerHTML = `<img src="${esc(covUrl)}" alt="" onerror="this.src='./icon.png'">`;
  $('#mpCov').innerHTML = `<img src="${esc(covUrl)}" alt="" onerror="this.src='./icon.png'">`;
  updateCoverAmbient(t);
  if ($('#npQueueBtn')) $('#npQueueBtn').textContent = queue.length > 0 ? `待播 ${queue.length}` : '待播';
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
  if ($('#carCover')) $('#carCover').innerHTML = `<img src="${esc(t.cover_url || './icon.png')}" alt="">`;
  if ($('#carBg')) $('#carBg').style.backgroundImage = t.cover_url ? `url("${t.cover_url}")` : '';
}

function syncRowHighlight() {
  const cur = curTrack(), ck = cur ? trackKey(cur) : '';
  $$('.t-row').forEach(r => r.classList.toggle('playing', Boolean(ck && r.dataset.tk === ck)));
  $$('#carTrackList .car-trow').forEach(r => r.classList.toggle('playing', Boolean(ck && r.dataset.tk === ck)));
}

function syncPlayButtons(playing) {
  const p = Boolean(playing);
  if (lastPlayingState !== p) {
    lastPlayingState = p;
    $('#npPlayBtn').innerHTML = p ? ICON_PAUSE_RING : ICON_PLAY_RING;
    if ($('#flPlayBtn')) $('#flPlayBtn').innerHTML = p ? ICON_PAUSE_MINI : ICON_PLAY_MINI;
    if ($('#mpCov')) $('#mpCov').classList.toggle('spinning', p);
    if ($('#carPlayBtn')) {
      $('#carPlayBtn').innerHTML = p
        ? `<svg viewBox="0 0 24 24" width="34" height="34"><rect x="6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/></svg>`
        : `<svg viewBox="0 0 24 24" width="34" height="34"><polygon points="7.5,4.5 20,12 7.5,19.5" fill="currentColor"/></svg>`;
    }
    notifyNativePlayback(curTrack(), p);
  }
  if (p) startMobKaraokeLoop();
}

function togglePlayPause() {
  const cur = curTrack();
  if (!cur) {
    const list = chartCache[activeChart] || chartCache.taste || chartCache.hot || [];
    if (list.length) startQueue(list, 0, true);
    return;
  }
  if (!activeAudio.src) {
    playAt(qIdx, true);
    return;
  }
  if (activeAudio.paused) activeAudio.play().catch(() => playAt(qIdx, true));
  else activeAudio.pause();
}

function animateSwipeTransition(dir, cb) {
  const card = $('#spStageCard');
  if ($('#spSwipeHint')) $('#spSwipeHint').classList.add('hide');
  if (!card) { cb(); return; }
  const cls = dir === 'next' ? 'swipe-up' : 'swipe-down';
  card.classList.add(cls);
  setTimeout(() => {
    cb();
    card.classList.remove(cls);
  }, 150);
}

function playNext(isAuto = false) {
  if (!queue.length) return;
  if (isAuto && repeatMode === 'one') { activeAudio.currentTime = 0; activeAudio.play().catch(() => {}); return; }
  if (shuffleOn && queue.length > 1) {
    let n; do { n = Math.floor(Math.random() * queue.length); } while (n === qIdx);
    playAt(n, true); return;
  }
  if (isAuto && repeatMode === 'off' && qIdx + 1 >= queue.length) return;
  playAt((qIdx + 1) % queue.length, true);
}

function playPrev() {
  if (!queue.length) return;
  if (activeAudio.currentTime > 5) { activeAudio.currentTime = 0; return; }
  playAt((qIdx - 1 + queue.length) % queue.length, true);
}

function updateMediaSession(t) {
  if (!('mediaSession' in navigator) || !t) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.song_name, artist: t.singers, album: t.album || 'Attune',
      artwork: t.cover_url ? [{ src: t.cover_url, sizes: '512x512', type: 'image/jpeg' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', () => togglePlayPause());
    navigator.mediaSession.setActionHandler('pause', () => activeAudio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
    navigator.mediaSession.setActionHandler('nexttrack', () => playNext(false));
  } catch {}
}

// Qishui Vertical Swipe Gesture on Center Player (Swipe Up = Next, Swipe Down = Prev)
let spTouchX = 0, spTouchY = 0, spTouching = false;
$('#playerSwipeStage').addEventListener('touchstart', (e) => {
  if (e.target.closest('input, button')) return;
  if (e.touches.length === 1) {
    spTouching = true;
    spTouchX = e.touches[0].clientX;
    spTouchY = e.touches[0].clientY;
  }
}, { passive: true });
$('#playerSwipeStage').addEventListener('touchend', (e) => {
  if (!spTouching || !e.changedTouches.length) return;
  spTouching = false;
  const dx = e.changedTouches[0].clientX - spTouchX;
  const dy = e.changedTouches[0].clientY - spTouchY;
  if (Math.abs(dy) > 52 && Math.abs(dy) > Math.abs(dx) * 1.25) {
    if (dy < 0) animateSwipeTransition('next', () => playNext(false));
    else animateSwipeTransition('prev', () => playPrev());
  }
}, { passive: true });

// Player Action Buttons & Mode Selector
$('#npFavBtn').onclick = () => toggleFavorite(curTrack());
$('#npAddPlBtn').onclick = () => openAddToPlModal(curTrack());
$('#npDlBtn').onclick = () => downloadMobileTrack(curTrack(), $('#npDlBtn'));
$('#npArtist').onclick = () => {
  const cur = curTrack();
  const ar = cur ? String(cur.singers || '').split(/[\/、,&]/)[0].trim() : '';
  if (!ar || ar === '—') return;
  $('#searchInput').value = ar;
  $('#searchClearBtn').hidden = false;
  searchOpenedFromPlayer = true;
  switchTab('discover');
  setSearchScope('songs');
  runSearch();
};

const MODE_LABELS = { taste: '知音推荐', hot: '全网热榜', fav: '红心收藏', classic: '岁月怀旧', soar: '飙升新声' };
async function playModeChannel(mode, autoPlay = true) {
  playerMode = MODE_LABELS[mode] ? mode : 'taste';
  localStorage.setItem('attune_mob_pmode', playerMode);
  if ($('#playerModeLbl')) $('#playerModeLbl').textContent = MODE_LABELS[playerMode];
  $$('#modePickList [data-pmode]').forEach(b => b.classList.toggle('active', b.dataset.pmode === playerMode));
  $('#modeSelectModal').hidden = true;
  if (playerMode === 'fav') {
    const favs = favPlaylist().tracks || [];
    if (!favs.length) { toast('「我喜欢的音乐」还是空的，先去点亮几颗红心吧'); return; }
    startQueue(favs, 0, autoPlay);
    switchTab('player');
    toast(`已切换至红心收藏（${favs.length} 首）`);
    return;
  }
  toast(`正在加载「${MODE_LABELS[playerMode]}」频道…`);
  const list = await loadChart(playerMode, false);
  if (list && list.length) {
    startQueue(list, 0, autoPlay);
    switchTab('player');
  }
}

$('#playerModeBtn').onclick = () => {
  $$('#modePickList [data-pmode]').forEach(b => b.classList.toggle('active', b.dataset.pmode === playerMode));
  $('#modeSelectModal').hidden = false;
};
$('#modeSelectCloseBtn').onclick = () => { $('#modeSelectModal').hidden = true; };
$('#modeSelectBg').onclick = () => { $('#modeSelectModal').hidden = true; };
$$('#modePickList [data-pmode]').forEach(b => { b.onclick = () => playModeChannel(b.dataset.pmode, true); });
if ($('#playerModeLbl')) $('#playerModeLbl').textContent = MODE_LABELS[playerMode] || '模式选择';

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
  $('#npShuffleBtn').textContent = shuffleOn ? '随机播放：开' : '随机播放：关';
  if ($('#carShuffleBtn')) $('#carShuffleBtn').classList.toggle('on', shuffleOn);
  toast(shuffleOn ? '已开启随机播放' : '已关闭随机播放');
};
$('#npRepeatBtn').onclick = () => {
  const order = ['all', 'one', 'off'];
  repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
  const txt = { all: '列表循环', one: '单曲循环', off: '顺序播放' }[repeatMode];
  $('#npRepeatBtn').textContent = `循环：${txt}`;
  toast(`循环模式：${txt}`);
};
$('#pmoreSleepBtn').onclick = () => {
  const steps = [0, 15, 30, 60];
  sleepMinutes = steps[(steps.indexOf(sleepMinutes) + 1) % steps.length];
  clearTimeout(sleepTimerId);
  if (sleepMinutes > 0) {
    $('#pmoreSleepBtn').textContent = `睡眠定时：${sleepMinutes} 分钟`;
    sleepTimerId = setTimeout(() => {
      activeAudio.pause();
      sleepMinutes = 0;
      $('#pmoreSleepBtn').textContent = '睡眠定时：关闭';
    }, sleepMinutes * 60000);
    toast(`已开启 ${sleepMinutes} 分钟睡眠定时`);
  } else {
    $('#pmoreSleepBtn').textContent = '睡眠定时：关闭';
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
audioDirect.addEventListener('play', () => { lastDurationTickAt = Date.now(); syncPlayButtons(true); });
audioDirect.addEventListener('playing', () => { lastDurationTickAt = Date.now(); syncPlayButtons(true); });
audioDirect.addEventListener('pause', () => { lastDurationTickAt = 0; syncPlayButtons(false); });
audioDirect.addEventListener('ended', () => { lastDurationTickAt = 0; syncPlayButtons(false); playNext(true); });
audioDirect.addEventListener('loadedmetadata', () => {
  const d = audioDirect.duration;
  $('#npDurTime').textContent = E.fmtSec(d);
  if ($('#carDurTime')) $('#carDurTime').textContent = E.fmtSec(d);
  const cur = curTrack();
  if (cur && (cur.duration_sec || 0) >= 90 && isFinite(d) && d > 0 && d < 20) {
    audioDirect.pause();
    if (queue.length > 1) setTimeout(() => playNext(true), 400);
  }
});
audioDirect.addEventListener('timeupdate', () => {
  if (!audioDirect.paused && lastDurationTickAt > 0) {
    const now = Date.now();
    const delta = (now - lastDurationTickAt) / 1000;
    if (delta >= 1 && delta < 15) {
      store.listenSeconds = (store.listenSeconds || 0) + delta;
      const hr = new Date().getHours();
      store.hourStats[hr] = (store.hourStats[hr] || 0) + delta;
      lastDurationTickAt = now;
      if (Math.floor(store.listenSeconds) % 15 === 0) saveStore();
    } else if (delta >= 15) {
      lastDurationTickAt = now;
    }
  }
  if (lastPlayingState !== !audioDirect.paused) syncPlayButtons(!audioDirect.paused);
  const c = audioDirect.currentTime || 0, d = audioDirect.duration || 0;
  if (!seeking) {
    const val = d ? String(Math.round((c / d) * 1000)) : '0';
    $('#npCurTime').textContent = E.fmtSec(c);
    $('#npSeek').value = val;
    if ($('#carCurTime')) $('#carCurTime').textContent = E.fmtSec(c);
    if ($('#carSeek')) $('#carSeek').value = val;
  }
  syncLyrics(c);
});

$('#npSeek').addEventListener('input', () => {
  seeking = true;
  if ($('#spSeekTip')) $('#spSeekTip').hidden = false;
  if (isFinite(activeAudio.duration)) {
    $('#npCurTime').textContent = E.fmtSec((Number($('#npSeek').value) / 1000) * activeAudio.duration);
  }
});
$('#npSeek').addEventListener('change', () => {
  if (isFinite(activeAudio.duration)) {
    activeAudio.currentTime = (Number($('#npSeek').value) / 1000) * activeAudio.duration;
  }
  seeking = false;
  setTimeout(() => { if ($('#spSeekTip') && !seeking) $('#spSeekTip').hidden = true; }, 800);
});

// Queue Drawer
function openQueueSheet() { renderQueueList(); $('#queueSheet').classList.add('open'); $('#queueSheet').setAttribute('aria-hidden', 'false'); }
function closeQueueSheet() { $('#queueSheet').classList.remove('open'); $('#queueSheet').setAttribute('aria-hidden', 'true'); }
function renderQueueList() {
  if ($('#queueTitle')) $('#queueTitle').textContent = `待播清单 (${queue.length})`;
  if ($('#npQueueBtn')) $('#npQueueBtn').textContent = queue.length > 0 ? `待播 ${queue.length}` : '待播';
  const ul = $('#queueList');
  if (!ul) return;
  ul.innerHTML = '';
  if (!queue.length) { ul.innerHTML = `<li class="empty-box">当前待播清单为空</li>`; return; }
  queue.forEach((t, i) => ul.appendChild(createRow(t, { onPlay: () => { playAt(i, true); closeQueueSheet(); } })));
}
$('#npQueueBtn').onclick = openQueueSheet;
$('#queueCloseBtn').onclick = closeQueueSheet;
$('#queueBackdrop').onclick = closeQueueSheet;
if ($('#queueClearBtn')) $('#queueClearBtn').onclick = () => { queue = []; qIdx = -1; activeAudio.pause(); renderQueueList(); toast('已清空待播队列'); };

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
      const dm = (E.POPULAR_PLAYLISTS || []).find(p => p.id === 'attune_midnight_drive') || (E.POPULAR_PLAYLISTS || [])[0];
      carDriveCache = dm ? await E.resolveCuratedPlaylist(dm).catch(() => []) : [];
    }
    tracks = carDriveCache;
  }
  const ck = curTrack() ? trackKey(curTrack()) : '';
  ul.innerHTML = tracks.map((t, i) => `
    <li class="car-trow${ck && trackKey(t) === ck ? ' playing' : ''}" data-cidx="${i}" data-tk="${esc(trackKey(t))}">
      <img src="${esc(t.cover_url || './icon.png')}" alt="" onerror="this.src='./icon.png'">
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
$('#lrcOffsetMin').onclick = () => { lrcOffset = Math.round((lrcOffset - 0.5) * 10) / 10; toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`); };
$('#lrcOffsetPls').onclick = () => { lrcOffset = Math.round((lrcOffset + 0.5) * 10) / 10; toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`); };
if ($('#lrcReloadBtn')) $('#lrcReloadBtn').onclick = () => { if (curTrack()) { loadLyrics(curTrack(), playReq); toast('正在重新匹配歌词…'); } };

async function loadLyrics(track, reqId) {
  lrcLines = []; lrcActive = -1;
  $('#npLrcScroll').innerHTML = `<div class="empty-box"><span class="spin"></span>正在匹配同步歌词…</div>`;
  const res = await E.fetchNetEaseLyrics(track).catch(() => ({ lrc: '', tlyric: '' }));
  if (reqId !== playReq) return;
  if (res.neteaseId && !track.neteaseId) track.neteaseId = res.neteaseId;
  lrcLines = E.parseLRC(res.lrc, res.tlyric);
  const box = $('#npLrcScroll');
  if (!lrcLines.length) {
    box.innerHTML = `<div class="empty-box">纯音乐或暂未收录同步歌词</div>`;
    $('#npLrc2').textContent = track.singers || '轻点查看歌词面板';
    return;
  }
  box.innerHTML = '';
  let lastTapIdx = -1, lastTapTs = 0;
  lrcLines.forEach((l, i) => {
    const d = document.createElement('div');
    d.className = 'np-lrc-line'; d.dataset.i = i;
    d.innerHTML = `<span class="ml-txt">${esc(l.text)}</span>` + (l.sub ? `<span class="sub">${esc(l.sub)}</span>` : '');
    d.onclick = () => {
      const now = Date.now();
      if (lastTapIdx === i && (now - lastTapTs) < 380) {
        lastTapIdx = -1; lastTapTs = 0;
        if (isFinite(activeAudio.duration)) {
          activeAudio.currentTime = Math.max(0, l.t - lrcOffset);
          toast('已跳至该句歌词');
        }
      } else {
        lastTapIdx = i; lastTapTs = now;
      }
    };
    box.appendChild(d);
  });
  syncLyrics(activeAudio.currentTime || 0);
}

let mobKaraokeRaf = 0;
function updateMobKaraokeSweep(c) {
  if (lrcActive < 0 || !lrcLines[lrcActive]) return;
  const curL = lrcLines[lrcActive], nextL = lrcLines[lrcActive + 1];
  const dur = Math.max(0.6, Math.min(10, (nextL && nextL.t > curL.t ? nextL.t : curL.t + 4.5) - curL.t));
  const pct = Math.max(0, Math.min(100, ((c + lrcOffset - curL.t) / dur) * 100)).toFixed(1) + '%';
  if ($('#npLrc1')) $('#npLrc1').style.setProperty('--k-pct', pct);
  if (!$('#fullLyricsOverlay').hidden) {
    const act = $('#npLrcScroll .np-lrc-line.active');
    if (act) act.style.setProperty('--k-pct', pct);
  }
}

function startMobKaraokeLoop() {
  if (mobKaraokeRaf) return;
  const tick = () => {
    if (activeAudio.paused || !lrcLines.length) { mobKaraokeRaf = 0; return; }
    updateMobKaraokeSweep(activeAudio.currentTime || 0);
    mobKaraokeRaf = requestAnimationFrame(tick);
  };
  mobKaraokeRaf = requestAnimationFrame(tick);
}

function syncLyrics(sec) {
  if (!lrcLines.length) return;
  const t = sec + lrcOffset;
  let idx = -1;
  for (let i = 0; i < lrcLines.length; i++) { if (lrcLines[i].t <= t + 0.22) idx = i; else break; }
  if (idx === lrcActive) return;
  lrcActive = idx;
  const line = idx >= 0 ? lrcLines[idx] : null;
  const next = idx >= 0 && lrcLines[idx + 1] ? lrcLines[idx + 1] : null;
  if (line) {
    const l1 = line.text, l2 = line.sub || (next ? next.text : '');
    $('#npLrc1').textContent = l1;
    $('#npLrc2').textContent = l2;
    if ($('#carLrc1')) $('#carLrc1').textContent = l1;
    if ($('#carLrc2')) $('#carLrc2').textContent = l2;
    deskLine1 = l1; deskLine2 = l2;
    if (deskLrc.enabled) pushDeskLrcState();
  }
  scrollActiveLyric(false);
}

function scrollActiveLyric(instant) {
  const box = $('#npLrcScroll');
  if (!box) return;
  box.querySelectorAll('.np-lrc-line.active').forEach(n => { n.classList.remove('active'); n.style.removeProperty('--k-pct'); });
  if (lrcActive < 0) return;
  const node = box.querySelector(`.np-lrc-line[data-i="${lrcActive}"]`);
  if (node) {
    node.classList.add('active');
    if (!$('#fullLyricsOverlay').hidden) {
      const br = box.getBoundingClientRect(), nr = node.getBoundingClientRect();
      const top = Math.max(0, box.scrollTop + (nr.top - br.top) - box.clientHeight * 0.36 + nr.height / 2);
      box.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' });
    }
  }
  updateMobKaraokeSweep(activeAudio.currentTime || 0);
}

// ---------------- Full-Screen Hot Comments & Independent "我的评论" Journal ----------------
let mobCmtData = null;
let mobCmtPlat = 'all';
let mobCmtLikes = new Set(loadJSON('attune_mob_cmt_likes', []));
let mobMyJournal = loadJSON('attune_mob_my_journal_v1', []);
if (!Array.isArray(mobMyJournal)) mobMyJournal = [];

function saveMobCmtLikes() { saveJSON('attune_mob_cmt_likes', [...mobCmtLikes]); }
function saveMobMyJournal() {
  saveJSON('attune_mob_my_journal_v1', mobMyJournal);
  if ($('#mobCmtTabMine')) {
    $('#mobCmtTabMine').textContent = mobMyJournal.length > 0 ? `我的评论 ${mobMyJournal.length}` : '我的评论';
  }
}
saveMobMyJournal();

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
    box.innerHTML = `<div class="empty-box">还没有写下过个人听歌随笔。<br>在播放页点开评论写下感悟，会自动记录听歌时刻，点此随时回听那首歌。</div>`;
    return;
  }
  const curK = curTrack() ? trackKey(curTrack()) : '';
  box.innerHTML = mobMyJournal.map((c, idx) => {
    const ck = `${c.song_name || ''}::${c.singers || ''}`;
    const isNow = Boolean(curK && curK === ck);
    return `
      <article class="m-cmt is-mine" data-mjournal="${idx}" style="margin-bottom:8px">
        <div class="m-mine-song">
          <img src="${esc(c.cover_url || './icon.png')}" alt="" loading="lazy" onerror="this.src='./icon.png'">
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
      const snap = item.trackSnapshot || { id: `mine:${item.id}`, song_name: item.song_name, singers: item.singers, cover_url: item.cover_url || '' };
      startQueue([snap], 0, true);
      closeFullComments();
      switchTab('player');
      toast(`已跳转播放《${item.song_name}》`);
    };
  });
  box.querySelectorAll('[data-mdel]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      mobMyJournal = mobMyJournal.filter(x => x.id !== btn.dataset.mdel);
      saveMobMyJournal();
      renderJournalIntoBox(box);
      toast('已删除该条我的评论');
    };
  });
}

function renderMobComments(track) {
  const box = $('#npCmtList');
  if (!box) return;
  $$('#npCmtPlats [data-mcplat]').forEach(b => b.classList.toggle('active', b.dataset.mcplat === mobCmtPlat));
  if (mobCmtPlat === 'mine') {
    $('#npCmtMeta').textContent = `我的评论手札 · 共 ${mobMyJournal.length} 条`;
    renderJournalIntoBox(box);
    return;
  }
  if (!track) {
    box.innerHTML = `<div class="empty-box">播放任意歌曲即可查看全网热评</div>`;
    return;
  }
  const data = mobCmtData || { total: 0, hot: [], latest: [], by_platform: {} };
  let hot = [], latest = [];
  if (mobCmtPlat === 'all') {
    hot = data.hot || []; latest = data.latest || [];
    $('#npCmtMeta').textContent = `全网热评 · 共 ${(data.total || 0).toLocaleString()} 条`;
  } else {
    const bucket = (data.by_platform && data.by_platform[mobCmtPlat]) || {};
    hot = bucket.hot || []; latest = bucket.latest || [];
    $('#npCmtMeta').textContent = `${bucket.platform_label || mobCmtPlat} · 共 ${(bucket.total || 0).toLocaleString()} 条`;
  }
  const renderCard = (c, showPlat) => {
    const cid = String(c.id || `${c.user}:${(c.content || '').slice(0, 12)}`);
    const liked = mobCmtLikes.has(cid);
    const cnt = Number(c.liked || 0) + (liked ? 1 : 0);
    const cntTxt = cnt >= 10000 ? `${(cnt / 10000).toFixed(1)}万` : String(cnt);
    return `
      <article class="m-cmt">
        <div class="m-cmt-top">
          ${c.avatar ? `<img src="${esc(c.avatar)}" loading="lazy">` : `<div class="m-cmt-av-txt">${esc((c.user || '听').slice(0, 1))}</div>`}
          <span class="m-cmt-user">${esc(c.user)}</span>
          ${showPlat ? `<span class="m-cmt-plat">${esc(c.platform_label || '热评')}</span>` : ''}
          <button type="button" class="m-cmt-like-btn${liked ? ' liked' : ''}" data-mlike="${esc(cid)}" data-mbase="${Number(c.liked || 0)}">赞 <span>${cntTxt}</span></button>
        </div>
        <div class="m-cmt-body">${esc(c.content)}</div>
        ${c.replied ? `<div class="m-cmt-reply">@${esc(c.replied.user)}：${esc(c.replied.content)}</div>` : ''}
      </article>`;
  };
  let html = '';
  if (hot.length) html += hot.map(c => renderCard(c, mobCmtPlat === 'all')).join('');
  if (latest.length) html += latest.map(c => renderCard(c, mobCmtPlat === 'all')).join('');
  if (!html) html = `<div class="empty-box">暂未匹配到网友热评，可在下方写下感悟记入「我的评论」</div>`;
  box.innerHTML = html;
  box.querySelectorAll('[data-mlike]').forEach(btn => {
    btn.onclick = () => {
      const cid = btn.dataset.mlike;
      const base = Number(btn.dataset.mbase || 0);
      const will = !mobCmtLikes.has(cid);
      if (will) mobCmtLikes.add(cid); else mobCmtLikes.delete(cid);
      saveMobCmtLikes();
      btn.classList.toggle('liked', will);
      const nv = base + (will ? 1 : 0);
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = nv >= 10000 ? `${(nv / 10000).toFixed(1)}万` : String(nv);
    };
  });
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
    ts: Date.now(),
    trackSnapshot: { ...t, _alts: undefined },
  };
  mobMyJournal = [item, ...mobMyJournal].slice(0, 300);
  saveMobMyJournal();
  if (mobCmtPlat === 'mine') renderMobComments(t);
  toast('已存入「我的评论」（已记录听歌时刻）');
});

async function loadComments(track, force = false) {
  if (!track) return;
  const key = trackKey(track);
  if (!force && key === lastCmtKey && mobCmtData) {
    renderMobComments(track);
    return;
  }
  lastCmtKey = key;
  if (mobCmtPlat !== 'mine') {
    $('#npCmtList').innerHTML = `<div class="empty-box"><span class="spin"></span>正在聚合网易云与 QQ 热评…</div>`;
  }
  const res = typeof E.fetchAllComments === 'function' ? await E.fetchAllComments(track) : await E.fetchNetEaseComments(track);
  if (key !== lastCmtKey) return;
  mobCmtData = res;
  const tot = Number((res && res.total) || 0);
  if ($('#plCmtCountBadge')) $('#plCmtCountBadge').textContent = tot >= 10000 ? `${(tot / 10000).toFixed(1)}w` : (tot > 0 ? String(tot) : '热评');
  renderMobComments(track);
}
$('#npCmtReload').onclick = () => {
  if (mobCmtPlat === 'mine') { renderMobComments(curTrack()); return; }
  if (curTrack()) loadComments(curTrack(), true);
};

// ---------------- Outside Camera QR Scanner ("扫一扫") + Native LAN Radar ----------------
let qrStream = null;
let qrScanTimer = null;

function buildLocalSyncPayload() {
  return {
    playlists: store.playlists || [],
    history: store.history || [],
    user_comments: mobMyJournal || [],
  };
}

function applyMergedSync(merged, label) {
  store.playlists = merged.playlists || store.playlists;
  store.history = merged.history || store.history;
  if (Array.isArray(merged.user_comments)) {
    mobMyJournal = merged.user_comments;
    saveMobMyJournal();
  }
  saveStore(); syncFavUI(); updateMineHeroStats();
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

async function runLanRadarScan(showToastOnMiss = true) {
  const hint = ($('#lanUrlInp') && $('#lanUrlInp').value.trim()) || localStorage.getItem('attune_mob_lan_url') || '';
  const res = await E.discoverLanDesktops(hint);
  if (res && res.localIp && $('#mobLocalIpBadge')) {
    $('#mobLocalIpBadge').textContent = `手机 Wi-Fi：${res.localIp}`;
  }
  const hosts = (res && res.hosts) || [];
  renderDiscoveredHostsInto($('#discoveredLanHosts'), hosts, async (h) => {
    await connectAndSyncLanHost(h.baseUrl, `与 ${h.hostname || '电脑'} 同步`);
  });
  renderDiscoveredHostsInto($('#qrRadarHits'), hosts, async (h) => {
    closeQrScanner();
    await connectAndSyncLanHost(h.baseUrl, `与 ${h.hostname || '电脑'} 同步`);
  });
  if (!hosts.length && showToastOnMiss) {
    toast('暂未发现同 Wi-Fi 电脑，请确认电脑端已打开且在同一局域网');
  }
  return hosts;
}

async function openQrScanner() {
  $('#qrScanOverlay').hidden = false;
  if ($('#qrRadarHits')) $('#qrRadarHits').innerHTML = '';
  if ($('#qrStatusTip')) $('#qrStatusTip').textContent = '对准电脑端「多端同步」二维码，或点击下方自动发现电脑';

  // Run instant Wi-Fi UDP/Subnet radar in parallel so computer pops up automatically!
  runLanRadarScan(false).then(hosts => {
    if (hosts.length && !$('#qrScanOverlay').hidden && $('#qrStatusTip')) {
      $('#qrStatusTip').textContent = `已在当前 Wi-Fi 发现 ${hosts[0].hostname || '电脑端'}，可直接点击下方一键同步！`;
    }
  }).catch(() => {});

  if (Native && typeof Native.ensureCameraPermission === 'function') {
    try { await Native.ensureCameraPermission(); } catch {}
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if ($('#qrStatusTip')) $('#qrStatusTip').textContent = '可使用右上角「相册识码」或下方「同 Wi-Fi 自动发现电脑」';
    return;
  }
  try {
    qrStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    const vid = $('#qrVideo');
    vid.srcObject = qrStream;
    await vid.play().catch(() => {});

    if ('BarcodeDetector' in window) {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const scanTick = async () => {
        if ($('#qrScanOverlay').hidden || !qrStream) return;
        try {
          if (vid.readyState >= 2) {
            const codes = await detector.detect(vid);
            if (codes && codes.length && codes[0].rawValue) {
              const rawVal = codes[0].rawValue;
              closeQrScanner();
              await connectAndSyncLanHost(rawVal, '扫码连接电脑同步');
              return;
            }
          }
        } catch {}
        qrScanTimer = setTimeout(scanTick, 260);
      };
      qrScanTimer = setTimeout(scanTick, 350);
    } else if ($('#qrStatusTip')) {
      $('#qrStatusTip').textContent = '请点击下方「同 Wi-Fi 自动发现电脑」一键秒连';
    }
  } catch {
    if ($('#qrStatusTip')) $('#qrStatusTip').textContent = '未开启相机权限，可直接点击下方「同 Wi-Fi 自动发现电脑」秒连';
  }
}

function closeQrScanner() {
  clearTimeout(qrScanTimer);
  qrScanTimer = null;
  if (qrStream) {
    qrStream.getTracks().forEach(tr => { try { tr.stop(); } catch {} });
    qrStream = null;
  }
  const vid = $('#qrVideo');
  if (vid) vid.srcObject = null;
  $('#qrScanOverlay').hidden = true;
}

$('#mineScanBtn').onclick = openQrScanner;
$('#mineQuickSyncBtn').onclick = openQrScanner;
$('#discoverScanBtn').onclick = openQrScanner;
$('#syncSubScanBtn').onclick = openQrScanner;
$('#qrCloseBtn').onclick = closeQrScanner;
$('#qrGoSyncPageBtn').onclick = () => { closeQrScanner(); openSettingsOverlay(); openSyncSubPage(); };
$('#qrRadarBtn').onclick = async () => {
  const btn = $('#qrRadarBtn');
  btn.disabled = true; btn.textContent = '正在扫描局域网…';
  try {
    const hosts = await runLanRadarScan(true);
    if (hosts.length === 1) {
      closeQrScanner();
      await connectAndSyncLanHost(hosts[0].baseUrl, `自动发现 ${hosts[0].hostname || '电脑'} 并同步`);
    }
  } finally {
    btn.disabled = false; btn.textContent = '同 Wi-Fi 自动发现电脑';
  }
};

$('#qrPickImgBtn').onclick = () => $('#qrImageInput').click();
$('#qrImageInput').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (!('BarcodeDetector' in window)) {
    toast('当前系统不支持图片识码，请点击「同 Wi-Fi 自动发现电脑」');
    return;
  }
  try {
    const bmp = await createImageBitmap(f);
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    const codes = await detector.detect(bmp);
    if (codes && codes.length && codes[0].rawValue) {
      closeQrScanner();
      await connectAndSyncLanHost(codes[0].rawValue, '相册扫码同步');
    } else {
      toast('未在图片中识别到有效二维码');
    }
  } catch {
    toast('识别二维码失败，请使用局域网自动发现');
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
  if (!raw) { toast('请输入快连短码或点击上方雷达自动搜索'); return; }
  $('#syncLanBtn').disabled = true;
  await connectAndSyncLanHost(raw, '局域网直连同步');
  $('#syncLanBtn').disabled = false;
});

$('#handoffPullBtn').onclick = async () => {
  let raw = $('#lanUrlInp').value.trim() || localStorage.getItem('attune_mob_lan_url') || '';
  if (!raw) {
    const hosts = await runLanRadarScan(false);
    if (hosts[0]) raw = hosts[0].baseUrl;
  }
  if (!raw) { toast('请先点击「雷达自动搜索」连接电脑'); return; }
  try {
    const res = await E.handoffPullFromDesktop(raw);
    localStorage.setItem('attune_mob_lan_url', res.baseUrl);
    $('#lanUrlInp').value = res.baseUrl;
    const ho = res.handoff;
    const tr = {
      ...ho.track,
      id: ho.track.id || ho.track.track_id || `${ho.track.song_name}::${ho.track.singers}`,
      song_name: ho.track.song_name || ho.track.title,
      singers: ho.track.singers || ho.track.artist || '',
      cover_url: ho.track.cover_url || ho.track.cover || '',
    };
    startQueue([tr], 0, true);
    const pos = Number(ho.position_sec || 0);
    if (pos > 2) {
      audioDirect.addEventListener('loadedmetadata', () => {
        if (isFinite(audioDirect.duration) && pos < audioDirect.duration - 1) {
          try { audioDirect.currentTime = pos; } catch {}
        }
      }, { once: true });
    }
    closeSyncSubPage(); closeSettingsOverlay(); switchTab('player');
    toast(`已接力电脑播放《${tr.song_name}》`);
  } catch (err) {
    toast(err.message || '接力失败');
  }
};

$('#handoffPushBtn').onclick = async () => {
  let raw = $('#lanUrlInp').value.trim() || localStorage.getItem('attune_mob_lan_url') || '';
  if (!raw) {
    const hosts = await runLanRadarScan(false);
    if (hosts[0]) raw = hosts[0].baseUrl;
  }
  if (!raw) { toast('请先点击「雷达自动搜索」连接电脑'); return; }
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
    $$('#syncModeTabs [data-smode]').forEach(x => x.classList.toggle('active', x === btn));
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
  const payload = JSON.stringify({ updated_at: Date.now(), playlists: store.playlists, history: store.history, user_comments: mobMyJournal }, null, 2);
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
      const merged = {
        playlists: [...store.playlists, ...(parsed.playlists || [])],
        history: [...store.history, ...(parsed.history || [])],
        user_comments: [...mobMyJournal, ...(parsed.user_comments || [])],
      };
      applyMergedSync(merged, 'JSON 备份恢复');
    } catch { toast('备份文件格式有误'); }
  };
  r.readAsText(file);
});

// Coffee Modal & In-App APK Auto-Updater
if ($('#mobCoffeeBtn')) $('#mobCoffeeBtn').onclick = () => { $('#mobCoffeeModal').hidden = false; };
if ($('#mobCoffeeCloseBtn')) $('#mobCoffeeCloseBtn').onclick = () => { $('#mobCoffeeModal').hidden = true; };
if ($('#mobCoffeeBg')) $('#mobCoffeeBg').onclick = () => { $('#mobCoffeeModal').hidden = true; };

let latestUpdateUrl = '', latestUpdateUrls = [], latestUpdateVer = '', apkUpdating = false;
function openExternal(url) {
  if (!url) return;
  if (Native && typeof Native.openExternalUrl === 'function') Native.openExternalUrl({ url }).catch(() => window.open(url, '_blank'));
  else window.open(url, '_blank');
}

if (Native && typeof Native.addListener === 'function') {
  Native.addListener('apkDownloadProgress', (ev) => {
    const pct = Number(ev && ev.percent) || 0;
    const dlMb = ev && ev.downloadedMb ? `${ev.downloadedMb}` : '';
    const totMb = ev && ev.totalMb ? `/${ev.totalMb} MB` : (dlMb ? ' MB' : '');
    const stage = (ev && ev.stage) || 'downloading';
    if ($('#mobUpdateProgWrap')) $('#mobUpdateProgWrap').hidden = false;
    if ($('#mobUpdateProgFill')) $('#mobUpdateProgFill').style.width = `${Math.max(3, Math.min(100, pct))}%`;
    const label = stage === 'connecting'
      ? `正在连接下载节点 ${((ev && ev.mirrorIndex) || 0) + 1}…`
      : (stage === 'ready' ? '下载完成，正在调起系统安装器…' : `正在下载新版本 ${pct}%${dlMb ? `（${dlMb}${totMb}）` : ''}`);
    if ($('#mobUpdateProgText')) $('#mobUpdateProgText').textContent = label;
    if ($('#mobUpdateDesc')) $('#mobUpdateDesc').textContent = label;
    if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = label;
    if ($('#mobUpdateGoBtn')) $('#mobUpdateGoBtn').textContent = pct >= 100 ? '安装中' : `${pct}%`;
    if ($('#mobInstallUpdateBtn')) $('#mobInstallUpdateBtn').textContent = pct >= 100 ? '安装中' : `${pct}%`;
  });
}

async function startAndroidInAppUpdate() {
  if (apkUpdating) return;
  const urls = latestUpdateUrls.length ? latestUpdateUrls : (latestUpdateUrl ? [latestUpdateUrl] : []);
  if (!urls.length) { toast('未获取到更新地址'); return; }
  const isAndroidNative = /android/i.test(navigator.userAgent || '') && Native && typeof Native.installApkUpdate === 'function';
  if (!isAndroidNative) { openExternal(urls[0]); return; }
  apkUpdating = true;
  if ($('#mobUpdateGoBtn')) { $('#mobUpdateGoBtn').disabled = true; $('#mobUpdateGoBtn').textContent = '下载中…'; }
  if ($('#mobInstallUpdateBtn')) { $('#mobInstallUpdateBtn').disabled = true; $('#mobInstallUpdateBtn').textContent = '下载中…'; }
  if ($('#mobUpdateProgWrap')) $('#mobUpdateProgWrap').hidden = false;
  toast('开始应用内下载新版安装包…');
  try {
    const res = await Native.installApkUpdate({ urls, version: latestUpdateVer || 'latest' });
    if (res && res.ok) {
      toast('已调起系统安装器');
    } else if (res && res.needInstallPermission) {
      const msg = '请开启「允许安装未知应用」后返回再点一次「立即安装」';
      if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = msg;
      toast(msg);
    } else {
      openExternal(urls[0]);
    }
  } catch {
    openExternal(urls[0]);
  } finally {
    apkUpdating = false;
    if ($('#mobUpdateGoBtn')) { $('#mobUpdateGoBtn').disabled = false; $('#mobUpdateGoBtn').textContent = '立即更新'; }
    if ($('#mobInstallUpdateBtn')) { $('#mobInstallUpdateBtn').disabled = false; $('#mobInstallUpdateBtn').textContent = '立即安装'; }
  }
}

async function checkMobileUpdates(manual = false) {
  await syncVersionBadges();
  const btn = $('#mobCheckUpdateBtn');
  if (manual && btn) { btn.disabled = true; btn.textContent = '检查中…'; }
  try {
    const info = await E.checkAppUpdate(APP_VERSION);
    if (!info.ok) {
      if (manual) toast('暂时无法连接更新节点');
      return;
    }
    if (info.hasUpdate) {
      latestUpdateVer = info.latestVersion;
      latestUpdateUrl = info.downloadUrl || info.releaseUrl;
      latestUpdateUrls = Array.isArray(info.downloadUrls) && info.downloadUrls.length ? info.downloadUrls : [latestUpdateUrl];
      if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = `发现新版本 v${info.latestVersion}（当前 v${APP_VERSION}）`;
      if ($('#mobInstallUpdateBtn')) { $('#mobInstallUpdateBtn').hidden = false; $('#mobInstallUpdateBtn').textContent = `安装 v${info.latestVersion}`; }
      const snooze = loadJSON('attune_mob_upd_snooze', {});
      const snoozed = !manual && snooze.ver === info.latestVersion && (Date.now() - (snooze.ts || 0) < 6 * 3600 * 1000);
      if (!snoozed) {
        $('#mobUpdateTitle').textContent = `Attune · 知音 v${info.latestVersion} 已发布`;
        $('#mobUpdateDesc').textContent = '点击应用内高速下载并直接安装';
        $('#mobUpdateBanner').hidden = false;
      }
      if (manual) toast(`发现新版本 v${info.latestVersion}`);
    } else {
      $('#mobUpdateBanner').hidden = true;
      if ($('#mobInstallUpdateBtn')) $('#mobInstallUpdateBtn').hidden = true;
      if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = `当前已是最新版本（v${APP_VERSION}）`;
      if (manual) toast(`当前已是最新版本 v${APP_VERSION}`);
    }
  } finally {
    if (manual && btn) { btn.disabled = false; btn.textContent = '检查更新'; }
  }
}
$('#mobCheckUpdateBtn').onclick = () => checkMobileUpdates(true);
$('#mobUpdateGoBtn').onclick = () => startAndroidInAppUpdate();
if ($('#mobInstallUpdateBtn')) $('#mobInstallUpdateBtn').onclick = () => startAndroidInAppUpdate();
$('#mobUpdateDismissBtn').onclick = () => { $('#mobUpdateBanner').hidden = true; saveJSON('attune_mob_upd_snooze', { ver: latestUpdateVer, ts: Date.now() }); };

// ---------------- Boot Immediately Into Center Soda Player! ----------------
async function bootAttuneMobile() {
  await syncVersionBadges();
  switchTab('player');
  renderSodaMoodCards();
  updateMineHeroStats();

  // Restore last listening session onto the Center Player immediately, or preload Daily Taste!
  const savedQ = loadJSON('attune_mob_last_queue_v1', null);
  if (savedQ && Array.isArray(savedQ.tracks) && savedQ.tracks.length > 0) {
    queue = savedQ.tracks;
    const idx = Math.min(queue.length - 1, Math.max(0, Number(savedQ.idx) || 0));
    playAt(idx, false);
    loadChart('taste', false);
  } else {
    const rec = await loadChart('taste', false);
    if (rec && rec.length) {
      queue = rec.map(t => ({ ...t }));
      playAt(0, false);
    }
  }

  if (deskLrc.enabled) pushDeskLrcState();
  setTimeout(() => checkMobileUpdates(false), 3200);
}

bootAttuneMobile();
