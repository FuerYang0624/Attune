'use strict';

/* ==========================================================================
   Lyra Mobile Clean Shell Controller v2.0.0 (Android & iOS Native App)
   - Zero built-in commercial scrapers; pure MusicFree-compatible JS plugins
   - Open Radio Browser built-in live stations + LRCLIB open synced lyrics
   - Fixed lockable horizontal desktop lyrics + 64KB direct streaming downloader
   - 3-Way Cross-Device Sync (LAN / WebDAV / Gist) syncing plugin subscriptions!
   ========================================================================== */

const APP_VERSION = '2.1.0';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const E = window.LyraEngine;
const P = window.LyraPlugins;
const Native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LyraNative) || null;

const audioDirect = $('#audioDirect');
const activeAudio = audioDirect;

const ICON_PLAY_SM  = `<svg class="sf-fill" viewBox="0 0 24 24" width="18" height="18"><polygon points="7.5,4.5 20,12 7.5,19.5"/></svg>`;
const ICON_PAUSE_SM = `<svg class="sf-fill" viewBox="0 0 24 24" width="18" height="18"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>`;
const ICON_PLAY_LG  = `<svg viewBox="0 0 24 24" width="26" height="26"><polygon points="7.5,4.5 20,12 7.5,19.5" fill="currentColor"/></svg>`;
const ICON_PAUSE_LG = `<svg viewBox="0 0 24 24" width="26" height="26"><rect x="6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/></svg>`;
const ICON_HEART    = `<svg class="sf" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`;
const ICON_DL       = `<svg class="sf" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.2-4.2M12 15l4.2-4.2M5 19h14"/></svg>`;
const ICON_DL_DONE  = `<svg class="sf" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>`;
const ICON_PLUS     = `<svg class="sf" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>`;
const ICON_NOTE     = `<svg class="sf" viewBox="0 0 24 24"><path d="M9 18V6l12-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
const ICON_LOCK     = `<svg class="sf" viewBox="0 0 24 24" style="width:15px;height:15px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>`;
const ICON_UNLOCK   = `<svg class="sf" viewBox="0 0 24 24" style="width:15px;height:15px"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.4-2"/></svg>`;

const THEME_META_COLOR = {
  dark: '#1C1C1E', light: '#F6F7FB',
  mist_blue: '#DCF2FF', sakura_glass: '#FFE4F0', mint_dew: '#D6FAF0', lavender_frost: '#EAE3FF',
  cyber_neon: '#060814', starlight_gold: '#09080E',
  aurora: '#061224', sunset: '#1E0E1A', kyoto: '#091718', vinyl_noir: '#0C0B0A',
};

const GRADS = [
  'linear-gradient(135deg,#5E5CE6,#8E8CF8)', 'linear-gradient(135deg,#2563EB,#6366F1)',
  'linear-gradient(135deg,#7C3AED,#A78BFA)', 'linear-gradient(135deg,#0EA5E9,#6366F1)',
  'linear-gradient(135deg,#4F46E5,#9333EA)',
];
function gradFor(seed) {
  let h = 0; const s = String(seed || 'Lyra');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return GRADS[h % GRADS.length];
}

// ---------------- Persistent Local Store ----------------
function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

let store = loadJSON('lyra_mob_store_v1', {
  playlists: [{ id: 'favorites', name: '我喜欢的音乐', system: true, tracks: [] }],
  history: [],
  downloads: [],
  searchHist: [],
});
if (!Array.isArray(store.playlists) || !store.playlists.some(p => p.id === 'favorites')) {
  store.playlists = [{ id: 'favorites', name: '我喜欢的音乐', system: true, tracks: [] }, ...(store.playlists || [])];
}
if (!Array.isArray(store.downloads)) store.downloads = [];
if (!Array.isArray(store.history)) store.history = [];
if (!Array.isArray(store.searchHist)) store.searchHist = [];

function saveStore() { saveJSON('lyra_mob_store_v1', store); }
function favPlaylist() { return store.playlists.find(p => p.id === 'favorites'); }
function trackKey(t) { return `${t.song_name || ''}::${t.singers || ''}`; }
function isFav(t) { return Boolean(t && favPlaylist().tracks.some(x => trackKey(x) === trackKey(t))); }
function isDownloaded(t) { return Boolean(t && store.downloads.some(x => trackKey(x) === trackKey(t))); }

// ---------------- App State ----------------
let activeTab = 'discover';
let mobChartBoards = [];
let mobActiveBoardIdx = 0;
let mobChartTracks = [];
let searchMode = 'all';
let searchRaw = [];
let showPreviews = false;
let activeLibTab = 'favorites';
let openedCustomPlId = '';
let pendingAddTrack = null;
let activePlazaData = null;

let queue = [];
let qIdx = -1;
let playReq = 0;
let shuffleOn = false;
let repeatMode = 'all';
let vinylMode = localStorage.getItem('lyra_mob_vinyl') === '1';
let lrcLines = [];
let lrcActive = -1;
let lrcOffset = 0;
let lrcSize = Number(localStorage.getItem('lyra_mob_lrc_size') || 19);
let lastCmtKey = '';
let lastPlayingState = null;

// ---------------- Toast ----------------
let toastTid = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTid);
  toastTid = setTimeout(() => el.classList.remove('show'), 2300);
}

// ---------------- Theme & Local Photo Wallpaper ----------------
let curTheme = localStorage.getItem('lyra_mob_theme') || 'dark';
function applyTheme(t) {
  curTheme = t;
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('lyra_mob_theme', t);
  const mc = $('#metaThemeColor');
  if (mc) mc.setAttribute('content', THEME_META_COLOR[t] || '#1C1C1E');
  $$('.th-btn').forEach(b => b.classList.toggle('active', b.dataset.th === t));
}
$$('.th-btn').forEach(b => {
  b.onclick = () => { applyTheme(b.dataset.th); toast(`主题已切换：${b.textContent.trim()}`); };
});
applyTheme(curTheme);

let wpData = localStorage.getItem('lyra_mob_wp') || '';
let wpBlur = Number(localStorage.getItem('lyra_mob_wp_blur') ?? 10);
let wpDim = Number(localStorage.getItem('lyra_mob_wp_dim') ?? 50);
function syncWallpaper() {
  document.documentElement.style.setProperty('--wp-blur', `${wpBlur}px`);
  document.documentElement.style.setProperty('--wp-dim', String((wpDim / 100).toFixed(2)));
  $('#wpBlurRange').value = wpBlur; $('#wpBlurVal').textContent = String(wpBlur);
  $('#wpDimRange').value = wpDim; $('#wpDimVal').textContent = String(wpDim);
  if (wpData) {
    $('#bgWallpaper').style.backgroundImage = `url("${wpData}")`;
    document.documentElement.classList.add('has-wp');
    $('#wpClearBtn').hidden = false; $('#wpSliders').hidden = false;
    $('#wpStatus').textContent = '已启用自定义背景壁纸';
  } else {
    $('#bgWallpaper').style.backgroundImage = '';
    document.documentElement.classList.remove('has-wp');
    $('#wpClearBtn').hidden = true; $('#wpSliders').hidden = true;
    $('#wpStatus').textContent = '未设置自定义背景';
  }
}
syncWallpaper();

$('#wpPickBtn').onclick = () => $('#wpFileInput').click();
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
      try { localStorage.setItem('lyra_mob_wp', wpData); } catch {}
      syncWallpaper();
      toast('已应用手机相册壁纸');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});
$('#wpClearBtn').onclick = () => { wpData = ''; localStorage.removeItem('lyra_mob_wp'); syncWallpaper(); toast('已清除自定义壁纸'); };
$('#wpBlurRange').oninput = () => { wpBlur = Number($('#wpBlurRange').value); localStorage.setItem('lyra_mob_wp_blur', String(wpBlur)); syncWallpaper(); };
$('#wpDimRange').oninput = () => { wpDim = Number($('#wpDimRange').value); localStorage.setItem('lyra_mob_wp_dim', String(wpDim)); syncWallpaper(); };

// ---------------- Horizontal Mobile Desktop Lyrics ----------------
let deskLrc = loadJSON('lyra_mob_desklrc_v1', {
  enabled: false, doubleLine: true, locked: false, fontSize: 19, subScale: 82, lineSpacing: 5, color: '#66D9E8',
});
let deskLine1 = 'Lyra · 天琴';
let deskLine2 = '';

function saveDeskLrc() { saveJSON('lyra_mob_desklrc_v1', deskLrc); }
function renderDeskLrcControls() {
  $('#mobDeskLrcToggle').textContent = deskLrc.enabled ? '关闭' : '开启';
  $('#mobDeskLrcState').textContent = deskLrc.enabled
    ? (Native ? '已开启原生悬浮窗，切出应用仍可实时显示' : '已开启应用内顶部横排悬浮歌词')
    : (Native ? '当前未开启，首次开启需授予悬浮窗权限' : '当前未开启，可上下拖动调节位置');
  $('#npDeskLrcBtn').classList.toggle('on', deskLrc.enabled);
  if ($('#npDeskLrcLockBtn')) {
    $('#npDeskLrcLockBtn').hidden = !deskLrc.enabled;
    $('#npDeskLrcLockBtn').classList.toggle('on', deskLrc.locked);
    $('#npDeskLrcLockBtn').innerHTML = deskLrc.locked ? ICON_LOCK : ICON_UNLOCK;
  }
  $$('#mobDeskLrcMode button').forEach(b => b.classList.toggle('active', (b.dataset.mlrcMode === 'double') === deskLrc.doubleLine));
  $('#mobDeskLrcLock').innerHTML = `${deskLrc.locked ? ICON_LOCK : ICON_UNLOCK}<span id="mobDeskLrcLockLbl">${deskLrc.locked ? '已锁定穿透' : '未锁定'}</span>`;
  $('#mobDeskLrcLockDesc').textContent = deskLrc.locked ? '已锁定触摸穿透，不会遮挡点按操作' : '解锁时可上下拖动悬浮歌词并记住位置';
  $('#mobDeskLrcSize').value = deskLrc.fontSize; $('#mobDeskLrcSizeVal').textContent = String(deskLrc.fontSize);
  $('#mobDeskLrcSubScale').value = deskLrc.subScale; $('#mobDeskLrcSubVal').textContent = String(deskLrc.subScale);
  $('#mobDeskLrcGap').value = deskLrc.lineSpacing; $('#mobDeskLrcGapVal').textContent = String(deskLrc.lineSpacing);
  $$('#mobDeskLrcColors .sw-dot').forEach(d => d.classList.toggle('active', d.dataset.col === deskLrc.color));
}

async function pushDeskLrcState() {
  renderDeskLrcControls();
  const l1 = deskLine1 || (curTrack() ? curTrack().song_name : 'Lyra · 天琴');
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
        toast('请在系统设置中允许 Lyra「显示在其他应用上层」后返回');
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
        toast('请先在系统设置中开启「显示在其他应用上层」权限');
        await Native.requestOverlayPermission();
        return;
      }
    } catch {}
  }
  deskLrc.enabled = !deskLrc.enabled; saveDeskLrc(); await pushDeskLrcState();
  toast(deskLrc.enabled ? '已开启横排桌面歌词' : '已关闭桌面歌词');
}
$('#mobDeskLrcToggle').onclick = toggleMobileDeskLrc;
$('#npDeskLrcBtn').onclick = toggleMobileDeskLrc;
$$('#mobDeskLrcMode button').forEach(b => { b.onclick = () => { deskLrc.doubleLine = b.dataset.mlrcMode === 'double'; saveDeskLrc(); pushDeskLrcState(); }; });
function toggleMobileDeskLrcLock() {
  deskLrc.locked = !deskLrc.locked;
  saveDeskLrc();
  pushDeskLrcState();
  toast(deskLrc.locked ? '悬浮歌词已锁定穿透（不再拦截点击）' : '已解锁悬浮歌词，可上下拖动调位置');
}
$('#mobDeskLrcLock').onclick = toggleMobileDeskLrcLock;
if ($('#npDeskLrcLockBtn')) $('#npDeskLrcLockBtn').onclick = toggleMobileDeskLrcLock;
$('#mobDeskLrcSize').oninput = () => { deskLrc.fontSize = Number($('#mobDeskLrcSize').value); saveDeskLrc(); pushDeskLrcState(); };
$('#mobDeskLrcSubScale').oninput = () => { deskLrc.subScale = Number($('#mobDeskLrcSubScale').value); saveDeskLrc(); pushDeskLrcState(); };
$('#mobDeskLrcGap').oninput = () => { deskLrc.lineSpacing = Number($('#mobDeskLrcGap').value); saveDeskLrc(); pushDeskLrcState(); };
$$('#mobDeskLrcColors .sw-dot').forEach(d => { d.onclick = () => { deskLrc.color = d.dataset.col; saveDeskLrc(); pushDeskLrcState(); }; });
renderDeskLrcControls();

// ---------------- Tabs Navigation & Android Smart Back Stack ----------------
function switchTab(tab) {
  activeTab = tab;
  $$('.tab-view').forEach(v => v.classList.remove('active'));
  $$('#tabbar .tb-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  const map = { discover: '#viewDiscover', search: '#viewSearch', library: '#viewLibrary', settings: '#viewSettings' };
  if (map[tab]) $(map[tab]).classList.add('active');
  if (tab === 'library') renderLibrary();
  if (tab === 'search') renderSearchHistory();
}
$$('#tabbar .tb-item').forEach(b => { b.onclick = () => switchTab(b.dataset.tab); });

let lastBackPressAt = 0;
window.__lyraHandleBack = function () {
  if ($('#mobPlayQualModal') && !$('#mobPlayQualModal').hidden) { $('#mobPlayQualModal').hidden = true; return true; }
  if ($('#mobDlQualModal') && !$('#mobDlQualModal').hidden) { $('#mobDlQualModal').hidden = true; return true; }
  if ($('#mobAboutModal') && !$('#mobAboutModal').hidden) { $('#mobAboutModal').hidden = true; return true; }
  if (!$('#newPlModal').hidden) { $('#newPlModal').hidden = true; return true; }
  if (!$('#importPlModal').hidden) { $('#importPlModal').hidden = true; return true; }
  if (!$('#addToPlModal').hidden) { $('#addToPlModal').hidden = true; return true; }
  if ($('#plDetailSheet').classList.contains('open')) { closePlDetailSheet(); return true; }
  if ($('#queueSheet').classList.contains('open')) { closeQueueSheet(); return true; }
  if ($('#npSheet').classList.contains('open')) { closeSheet(); return true; }
  if (activeTab === 'search' && !$('#searchResultsArea').hidden) { showSearchExplore(); return true; }
  if (activeTab === 'library' && openedCustomPlId) { openedCustomPlId = ''; renderLibrary(); return true; }
  if (activeTab !== 'discover') { switchTab('discover'); return true; }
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

// ---------------- Live Playback Quality Switcher (v2.1.0) ----------------
let mobPlayQuality = localStorage.getItem('lyra_mob_play_qual') || 'high';
if (!['standard', 'high', 'lossless', 'hires'].includes(mobPlayQuality)) mobPlayQuality = 'high';
const MOB_PQ_SHORT = { standard: '标准', high: '极高', lossless: '无损', hires: 'Hi-Res' };
const MOB_PQ_FULL = { standard: '标准 128k', high: '极高 320k', lossless: '无损 FLAC', hires: 'Hi-Res 臻品' };

function syncMobPlayQualUI() {
  if ($('#npPlayQualBtn')) $('#npPlayQualBtn').textContent = MOB_PQ_SHORT[mobPlayQuality] || '极高';
  $$('#mobPlayQualSeg button').forEach(b => b.classList.toggle('active', b.dataset.mpq === mobPlayQuality));
}
syncMobPlayQualUI();

async function setMobPlayQuality(tier, applyLive = true) {
  if (!MOB_PQ_SHORT[tier]) return;
  const changed = tier !== mobPlayQuality;
  mobPlayQuality = tier;
  localStorage.setItem('lyra_mob_play_qual', tier);
  syncMobPlayQualUI();
  if ($('#mobPlayQualModal')) $('#mobPlayQualModal').hidden = true;
  toast(`在线播放音质已切至：${MOB_PQ_FULL[tier]}`);

  const cur = curTrack();
  if (applyLive && changed && cur && !cur.is_radio && cur.plugin_id && P) {
    const resumeAt = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
    const wasPlaying = !audioDirect.paused;
    try {
      const m = await P.resolveMediaSource(cur, mobPlayQuality);
      if (m && m.url && curTrack() && trackKey(curTrack()) === trackKey(cur)) {
        cur.lossless = Boolean(m.lossless);
        updateNowPlayingUI(cur);
        audioDirect.src = m.url;
        audioDirect.playbackRate = playSpeed;
        const onMeta = () => {
          if (resumeAt > 1 && isFinite(audioDirect.duration) && resumeAt < audioDirect.duration - 2) {
            audioDirect.currentTime = resumeAt;
          }
          audioDirect.removeEventListener('loadedmetadata', onMeta);
        };
        audioDirect.addEventListener('loadedmetadata', onMeta);
        if (wasPlaying) audioDirect.play().catch(() => {});
        toast(`已无缝切换至 ${m.qualityLabel || MOB_PQ_FULL[tier]}`);
      }
    } catch {}
  }
}

$$('#mobPlayQualSeg button').forEach(b => { b.onclick = () => setMobPlayQuality(b.dataset.mpq, true); });
if ($('#npPlayQualBtn')) $('#npPlayQualBtn').onclick = () => { if ($('#mobPlayQualModal')) $('#mobPlayQualModal').hidden = false; };
if ($('#mobPlayQualCancelBtn')) $('#mobPlayQualCancelBtn').onclick = () => { $('#mobPlayQualModal').hidden = true; };
if ($('#mobPlayQualBg')) $('#mobPlayQualBg').onclick = () => { $('#mobPlayQualModal').hidden = true; };
$$('[data-pick-pq]').forEach(b => { b.onclick = () => setMobPlayQuality(b.dataset.pickPq, true); });

// ---------------- High-Speed Direct Native Download + Single-Track Quality Picker ----------------
let mobDlQuality = localStorage.getItem('lyra_mob_dl_qual') || 'high';
let mobDlAskQuality = localStorage.getItem('lyra_mob_dl_ask') !== 'false';
let pendingMobDl = null; // { track, btnEl }
const MOB_QUAL_LBL = { standard: '标准 128k', high: '高品质 320k', lossless: '无损 FLAC' };

function syncMobDlQualUI() {
  $$('#mobDlQualSeg button').forEach(b => b.classList.toggle('active', b.dataset.mdlq === mobDlQuality));
}
syncMobDlQualUI();
$$('#mobDlQualSeg button').forEach(b => {
  b.onclick = () => {
    mobDlQuality = b.dataset.mdlq;
    localStorage.setItem('lyra_mob_dl_qual', mobDlQuality);
    syncMobDlQualUI();
    toast(`默认下载音质：${MOB_QUAL_LBL[mobDlQuality]}`);
  };
});

if (Native && typeof Native.addListener === 'function') {
  Native.addListener('trackDownloadProgress', (ev) => {
    if (!ev) return;
    const pct = Number(ev.percent) || 0;
    const spd = Number(ev.speedKbps) || 0;
    if (pct > 0 && pct < 100) {
      const spdStr = spd >= 1024 ? `${(spd / 1024).toFixed(1)} MB/s` : `${spd} KB/s`;
      toast(`高速下载中 ${pct}%${spd ? ' · ' + spdStr : ''}`);
    }
  });
}

function downloadMobileTrack(t, btnEl = null) {
  if (!t) return;
  if (isDownloaded(t)) {
    toast(`《${t.song_name}》已在「已下载」中，自动跳过重复下载`);
    return;
  }
  if (!mobDlAskQuality || !$('#mobDlQualModal')) {
    executeMobileDownload(t, btnEl, mobDlQuality);
    return;
  }
  pendingMobDl = { track: t, btnEl };
  $('#mobDlQualTitle').textContent = `下载《${t.song_name}》`;
  $('#mobDlRememberChk').checked = false;
  $('#mobDlQualModal').hidden = false;
}

if ($('#mobDlQualCancelBtn')) $('#mobDlQualCancelBtn').onclick = () => { $('#mobDlQualModal').hidden = true; pendingMobDl = null; };
if ($('#mobDlQualBg')) $('#mobDlQualBg').onclick = () => { $('#mobDlQualModal').hidden = true; pendingMobDl = null; };
$$('[data-pick-dlq]').forEach(btn => {
  btn.onclick = () => {
    const q = btn.dataset.pickDlq || mobDlQuality;
    if ($('#mobDlRememberChk') && $('#mobDlRememberChk').checked) {
      mobDlQuality = q; mobDlAskQuality = false;
      localStorage.setItem('lyra_mob_dl_qual', mobDlQuality);
      localStorage.setItem('lyra_mob_dl_ask', 'false');
      syncMobDlQualUI();
    }
    const target = pendingMobDl;
    $('#mobDlQualModal').hidden = true;
    pendingMobDl = null;
    if (target && target.track) executeMobileDownload(target.track, target.btnEl, q);
  };
});

async function resolveMobileMedia(t, quality = mobPlayQuality) {
  if (!t) throw new Error('无效曲目');
  if (t.is_radio && t.direct_url) return { url: t.direct_url, headers: {}, ext: 'mp3' };
  if (t.plugin_id && P) {
    const m = await P.resolveWithAutoFallback(t, quality);
    if (m && m.url) return m;
  }
  if (P && P.getEnabledCount() > 0 && t.song_name) {
    const r = await P.search(`${t.song_name} ${t.singers || ''}`.trim(), 1, 'music', { timeoutMs: 7000 });
    if (r.items && r.items.length) {
      const m = await P.resolveMediaSource(r.items[0], quality);
      if (m && m.url) return m;
    }
  }
  if (t.direct_url) return { url: t.direct_url, headers: {}, ext: 'mp3' };
  throw new Error('请先在设置中启用对应的外部音源插件');
}

async function executeMobileDownload(t, btnEl = null, quality = mobDlQuality) {
  if (!t || t.is_radio) { toast('电台直播流不支持离线下载'); return; }
  if (btnEl) btnEl.classList.add('loading');
  toast(`正在极速下载《${t.song_name}》（${MOB_QUAL_LBL[quality] || '高品质'}）…`);
  try {
    const stream = await resolveMobileMedia(t, quality);
    const ext = stream.ext || 'mp3';
    const safeTitle = `${t.song_name} - ${t.singers}`.replace(/[\\/:*?"<>|]/g, '_').trim();
    const filename = `${safeTitle}.${ext}`;
    let savedPath = `Downloads/Lyra/${filename}`;
    if (Native && typeof Native.downloadTrack === 'function') {
      const referer = (stream.headers && (stream.headers.Referer || stream.headers.referer)) || '';
      const res = await Native.downloadTrack({ url: stream.url, filename, title: t.song_name, referer });
      if (!res || !res.ok) throw new Error((res && res.error) || '直连下载失败');
      if (res.path) savedPath = res.path;
      toast(`下载完成！《${t.song_name}》${res.sizeMb ? ` (${res.sizeMb} MB)` : ''}`);
    } else {
      const a = document.createElement('a');
      a.href = stream.url; a.download = filename; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      toast(`已调起下载《${t.song_name}》`);
    }
    store.downloads = [
      { ...t, _alts: undefined, savedPath, savedAt: Date.now() },
      ...store.downloads.filter(x => trackKey(x) !== trackKey(t)),
    ].slice(0, 200);
    saveStore(); syncDlUI();
    if (activeTab === 'library' && activeLibTab === 'downloads') renderLibrary();
  } catch (err) {
    toast(`下载失败：${err.message || '请稍后重试'}`);
  } finally {
    if (btnEl) btnEl.classList.remove('loading');
  }
}

function syncDlUI() {
  const cur = curTrack();
  const curDone = isDownloaded(cur);
  $('#npDlBtn').classList.toggle('done', curDone);
  $('#npDlBtn').innerHTML = curDone ? ICON_DL_DONE : ICON_DL;
  $$('.t-row').forEach(row => {
    const done = store.downloads.some(x => trackKey(x) === row.dataset.tk);
    const btn = row.querySelector('.dl');
    if (btn) { btn.classList.toggle('done', done); btn.innerHTML = done ? ICON_DL_DONE : ICON_DL; }
  });
}

// ---------------- Track Row Renderer ----------------
function createRow(t, opts = {}) {
  const li = document.createElement('li');
  li.className = 't-row' + (curTrack() && trackKey(curTrack()) === trackKey(t) ? ' playing' : '');
  li.dataset.tk = trackKey(t);
  const grad = gradFor(t.song_name + t.singers);
  const fav = isFav(t);
  const done = isDownloaded(t);
  const rankHtml = opts.showRank ? `<span class="t-rank ${t.rank <= 3 ? 'top' : ''}">${t.rank}</span>` : '';
  const covHtml = t.cover_url ? `<img src="${esc(t.cover_url)}" loading="lazy" onerror="this.remove()">` : ICON_NOTE;
  const subTxt = opts.showPath && t.savedPath
    ? `${t.singers} · 已存至 ${t.savedPath}`
    : `${t.singers}${t.album && t.album !== '单曲' ? ' · ' + t.album : ''}${t.duration && t.duration !== '—' ? ' · ' + t.duration : ''}`;
  li.innerHTML = `
    ${rankHtml}
    <div class="t-cov" style="--ph-grad:${grad}">${covHtml}</div>
    <div class="t-meta">
      <div class="t-name-row">
        <span class="t-name">${esc(t.song_name)}</span>
        ${t.lossless ? '<span class="badge-sq">无损</span>' : ''}
      </div>
      <div class="t-sub">${esc(subTxt)}</div>
    </div>
    <div class="t-act">
      <button type="button" class="t-icon dl ${done ? 'done' : ''}" aria-label="下载">${done ? ICON_DL_DONE : ICON_DL}</button>
      <button type="button" class="t-icon addpl" aria-label="收藏到歌单">${ICON_PLUS}</button>
      <button type="button" class="t-icon fav ${fav ? 'on' : ''}" aria-label="喜欢">${ICON_HEART}</button>
    </div>`;
  li.onclick = () => opts.onPlay && opts.onPlay();
  const dlBtn = li.querySelector('.dl');
  dlBtn.onclick = (e) => { e.stopPropagation(); downloadMobileTrack(t, dlBtn); };
  li.querySelector('.addpl').onclick = (e) => { e.stopPropagation(); openAddToPlModal(t); };
  li.querySelector('.fav').onclick = (e) => { e.stopPropagation(); toggleFavorite(t); };
  return li;
}

function syncFavUI() {
  const cur = curTrack();
  $('#npFavBtn').classList.toggle('on', isFav(cur));
  $$('.t-row').forEach(row => {
    const on = favPlaylist().tracks.some(x => trackKey(x) === row.dataset.tk);
    const btn = row.querySelector('.fav');
    if (btn) btn.classList.toggle('on', on);
  });
}

function toggleFavorite(t) {
  if (!t) return;
  const fp = favPlaylist();
  const k = trackKey(t);
  const idx = fp.tracks.findIndex(x => trackKey(x) === k);
  if (idx >= 0) { fp.tracks.splice(idx, 1); toast(`已取消喜欢《${t.song_name}》`); }
  else { fp.tracks.unshift({ ...t, _alts: undefined }); toast(`已喜欢《${t.song_name}》`); }
  saveStore(); syncFavUI();
  if (activeTab === 'library') renderLibrary();
}

// ---------------- Plugin Manager, Open Radios & Plugin Top Lists (v2.0.0) ----------------
function confirmMobPluginDisclaimerOnce() {
  if (localStorage.getItem('lyra_mob_plg_disclaimer_v2') === '1') return true;
  const ok = confirm(
    '导入外部音源插件说明：\n\n' +
    'Lyra 保持零内置版权源设计。外部 .js 插件与 .json 订阅由用户自行导入并在手机本地运行，请仅使用可信来源并遵守当地著作权法规。'
  );
  if (ok) localStorage.setItem('lyra_mob_plg_disclaimer_v2', '1');
  return ok;
}

function renderMobilePluginUI() {
  if (!P) return;
  const list = P.listPlugins();
  const subs = P.listSubscriptions();
  const enabledList = list.filter(p => p.enabled && !p.error);

  if ($('#mobPlgCountTag')) $('#mobPlgCountTag').textContent = `${enabledList.length} 个已启用`;
  if ($('#mobHomePlgTitle')) $('#mobHomePlgTitle').textContent = enabledList.length ? `已启用 ${enabledList.length} 个音源插件` : '音源插件扩展引擎';
  if ($('#mobHomePlgSub')) {
    $('#mobHomePlgSub').textContent = enabledList.length
      ? `${enabledList.map(p => p.platform).slice(0, 3).join(' · ')}（可与电脑跨端同步订阅）`
      : '兼容 MusicFree 标准 .js 插件与订阅链接，跨端同步一次配置全端生效';
  }
  if ($('#mobSearchPlgHint')) $('#mobSearchPlgHint').hidden = enabledList.length > 0;

  // Dynamic search source tabs
  const tabsWrap = $('#searchSourceTabs');
  if (tabsWrap) {
    const items = [{ id: 'all', label: '全部插件' }, ...enabledList.slice(0, 3).map(p => ({ id: p.id, label: p.platform }))];
    tabsWrap.innerHTML = items.map(it => `<button type="button" class="seg-item ${searchMode === it.id ? 'active' : ''}" data-src="${esc(it.id)}">${esc(it.label)}</button>`).join('');
    tabsWrap.querySelectorAll('.seg-item').forEach(p => {
      p.onclick = () => {
        searchMode = p.dataset.src;
        tabsWrap.querySelectorAll('.seg-item').forEach(x => x.classList.toggle('active', x === p));
        if ($('#searchInput').value.trim()) runSearch();
      };
    });
  }

  // Settings plugin list
  const box = $('#mobPlgList');
  if (!box) return;
  if (!list.length && !subs.length) {
    box.innerHTML = `<div class="top-sub" style="padding:8px 2px">暂未导入任何插件，可点击上方「加载开放电台示例」体验或粘贴订阅链接。</div>`;
    return;
  }
  let html = '';
  subs.forEach(s => {
    html += `
      <div class="set-row" style="padding:8px 0">
        <div style="min-width:0;flex:1"><strong>订阅：${esc(s.name || '插件订阅')}</strong><small style="word-break:break-all">${esc(s.url)}</small></div>
        <button type="button" class="btn-ghost btn-sm" data-rm-sub="${esc(s.url)}">移除</button>
      </div>`;
  });
  list.forEach(p => {
    html += `
      <div class="set-row" style="padding:8px 0">
        <div style="min-width:0;flex:1"><strong>${esc(p.platform)} <small style="font-weight:400">v${esc(p.version)}</small></strong><small>${esc(p.error || p.description || '外部音源插件')}</small></div>
        <div style="display:flex;gap:5px;flex-shrink:0">
          <button type="button" class="btn-ghost btn-sm" data-test-plg="${esc(p.id)}">测速</button>
          <button type="button" class="btn-ghost btn-sm" data-tog-plg="${esc(p.id)}">${p.enabled ? '已启' : '停用'}</button>
          <button type="button" class="btn-ghost btn-sm" data-del-plg="${esc(p.id)}">卸载</button>
        </div>
      </div>`;
  });
  box.innerHTML = html;
  box.querySelectorAll('[data-rm-sub]').forEach(b => {
    b.onclick = async () => { await P.removeSubscription(b.dataset.rmSub); toast('已移除订阅'); };
  });
  box.querySelectorAll('[data-test-plg]').forEach(b => {
    b.onclick = async () => {
      b.disabled = true; b.textContent = '…';
      const r = await P.testPlugin(b.dataset.testPlg);
      b.disabled = false; b.textContent = '测速';
      toast(r.ok ? `插件正常 · ${r.ms}ms (${r.detail})` : `插件异常：${r.error}`);
    };
  });
  box.querySelectorAll('[data-tog-plg]').forEach(b => {
    b.onclick = async () => {
      const cur = P.listPlugins().find(x => x.id === b.dataset.togPlg);
      if (cur) await P.setEnabled(cur.id, !cur.enabled);
    };
  });
  box.querySelectorAll('[data-del-plg]').forEach(b => {
    b.onclick = async () => { await P.removePlugin(b.dataset.delPlg); toast('已卸载插件'); };
  });
}

async function installMobExamplePlugin() {
  if (!P) return;
  try {
    const list = await P.installOfficialOpenPack();
    toast(`已装齐 ${list.length} 个官方开放插件（Audius / 电台 / 播客 / 公版）`);
    loadPluginCharts(true);
  } catch (err) {
    toast('加载失败：' + (err.message || err));
  }
}

if ($('#mobHomePlgBtn')) $('#mobHomePlgBtn').onclick = () => switchTab('settings');
if ($('#mobSearchGoPlgBtn')) $('#mobSearchGoPlgBtn').onclick = () => switchTab('settings');
if ($('#mobSearchLoadExBtn')) $('#mobSearchLoadExBtn').onclick = installMobExamplePlugin;
if ($('#mobPlgExampleBtn')) $('#mobPlgExampleBtn').onclick = installMobExamplePlugin;
if ($('#mobPlgRefreshBtn')) $('#mobPlgRefreshBtn').onclick = async () => {
  toast('正在刷新全部插件订阅…');
  const res = await P.refreshAllSubscriptions();
  toast(res.length ? `已刷新 ${res.filter(x => x.ok).length}/${res.length} 个订阅源` : '暂无已保存的订阅链接');
  loadPluginCharts(true);
};
if ($('#mobPlgUrlForm')) {
  $('#mobPlgUrlForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = ($('#mobPlgUrlInp').value || '').trim();
    if (!u) { toast('请先粘贴 .json 订阅或 .js 插件链接'); return; }
    if (!confirmMobPluginDisclaimerOnce()) return;
    $('#mobPlgImportBtn').disabled = true;
    toast('正在解析并加载插件…');
    try {
      const r = await P.installFromUrl(u);
      $('#mobPlgUrlInp').value = '';
      toast(`已成功导入 ${(r.installed || []).length} 个插件`);
      loadPluginCharts(true);
    } catch (err) {
      toast('导入失败：' + (err.message || err));
    } finally { $('#mobPlgImportBtn').disabled = false; }
  });
}
if ($('#mobPlgFileBtn')) $('#mobPlgFileBtn').onclick = () => $('#mobPlgFileInp').click();
if ($('#mobPlgFileInp')) {
  $('#mobPlgFileInp').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f || !confirmMobPluginDisclaimerOnce()) return;
    try {
      const text = await f.text();
      await P.installFromCode(text, { srcUrl: 'local://' + f.name });
      toast(`已导入本地插件 ${f.name}`);
      loadPluginCharts(true);
    } catch (err) { toast('导入失败：' + (err.message || err)); }
  });
}

// ---------------- Discover: Open Internet Radios & Plugin Top Lists ----------------
async function loadPluginCharts(force = false) {
  if (!P) return;
  const ul = $('#chartList');
  const tabsWrap = $('#chartTabs');
  if (force || !mobChartBoards.length) {
    ul.innerHTML = `<li class="empty-box"><span class="spin"></span>正在从已启用插件加载榜单…</li>`;
    const groups = await P.getTopLists().catch(() => []);
    mobChartBoards = [];
    groups.forEach(g => {
      (g.data || []).forEach(item => mobChartBoards.push({ pluginId: g.pluginId, pluginPlatform: g.pluginPlatform, item }));
    });
  }
  tabsWrap.innerHTML = '';
  if (!mobChartBoards.length) {
    $('#chartTitle').textContent = '尚未安装插件榜单';
    $('#chartDesc').textContent = '你可以先畅听上方「全球开放网络电台」，或在「设置 → 音源插件管理」导入外部插件。';
    ul.innerHTML = `
      <li class="empty-box" style="display:flex;flex-direction:column;gap:10px;align-items:center">
        <span>暂无外部插件榜单</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
          <button type="button" class="btn-primary btn-sm" id="mobEmptyPlgGo">导入音源插件</button>
          <button type="button" class="btn-ghost btn-sm" id="mobEmptyPlgEx">加载开放电台示例</button>
        </div>
      </li>`;
    if ($('#mobEmptyPlgGo')) $('#mobEmptyPlgGo').onclick = () => switchTab('settings');
    if ($('#mobEmptyPlgEx')) $('#mobEmptyPlgEx').onclick = installMobExamplePlugin;
    return;
  }
  if (mobActiveBoardIdx >= mobChartBoards.length) mobActiveBoardIdx = 0;
  mobChartBoards.slice(0, 4).forEach((b, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-item' + (idx === mobActiveBoardIdx ? ' active' : '');
    btn.textContent = (b.item.title || b.pluginPlatform).slice(0, 8);
    btn.onclick = () => { mobActiveBoardIdx = idx; loadPluginCharts(false); };
    tabsWrap.appendChild(btn);
  });
  const active = mobChartBoards[mobActiveBoardIdx];
  $('#chartTitle').textContent = active.item.title || active.pluginPlatform;
  $('#chartDesc').textContent = `由已启用插件「${active.pluginPlatform}」提供`;
  ul.innerHTML = `<li class="empty-box"><span class="spin"></span>正在加载榜单曲目…</li>`;
  try {
    const det = await P.getTopListDetail(active.pluginId, active.item, 1);
    mobChartTracks = det.tracks || [];
    ul.innerHTML = '';
    if (!mobChartTracks.length) { ul.innerHTML = `<li class="empty-box">该榜单暂无曲目</li>`; return; }
    mobChartTracks.forEach((t, idx) => ul.appendChild(createRow(t, { showRank: true, onPlay: () => startQueue(mobChartTracks, idx) })));
  } catch {
    ul.innerHTML = `<li class="empty-box">加载失败，请点击右上角「刷新」</li>`;
  }
}
$('#chartRefreshBtn').onclick = () => loadPluginCharts(true);
$('#discoverPlayAllBtn').onclick = () => {
  if (mobChartTracks.length) startQueue(mobChartTracks, 0);
  else startOpenRadio(E.OPEN_RADIOS[0]);
};

// ---------------- Search & Open Radio Strip ----------------
const QUICK_ARTISTS = ['Lo-Fi', 'Classical', 'Jazz', 'Piano', 'Ambient', 'Pop'];
$('#quickArtists').innerHTML = QUICK_ARTISTS.map(a => `<button type="button" class="tag-chip">${esc(a)}</button>`).join('');
$$('#quickArtists .tag-chip').forEach(b => {
  b.onclick = () => { $('#searchInput').value = b.textContent; $('#searchClearBtn').hidden = false; runSearch(); };
});

const ICON_PLAY_MINI = `<svg class="sf-fill" viewBox="0 0 24 24" width="11" height="11"><polygon points="7,4.5 19.5,12 7,19.5"/></svg>`;

function renderOpenRadios() {
  const strip = $('#mobRadioStrip');
  if (!strip) return;
  strip.innerHTML = (E.OPEN_RADIOS || []).map((r, idx) => `
    <button type="button" class="radio-card" data-ridx="${idx}">
      <img src="${esc(r.cover)}" alt="" loading="lazy">
      <span class="radio-play-badge">${ICON_PLAY_MINI}</span>
      <strong>${esc(r.title)}</strong>
      <small>${esc(r.sub)}</small>
    </button>`).join('');
  strip.querySelectorAll('.radio-card').forEach(card => {
    card.onclick = () => startOpenRadio(E.OPEN_RADIOS[Number(card.dataset.ridx)]);
  });
}
renderOpenRadios();

// Time-Aware Curated Theme Playlists & Smart Roam FM (Mobile v2.1.0)
const MOB_CURATED_PLAZA = [
  { id: 'focus',     title: '深度专注 · 伴读', sub: 'Lo-Fi 节拍与器乐', tag: '专注', radio: 'lofi',       query: 'lofi study',      cover: './radios/focus_study.jpg',     slots: [1, 2, 3] },
  { id: 'classical', title: '古典钢琴 · 无损', sub: '巴赫肖邦公版名录', tag: '古典', radio: 'classical',  query: 'piano classical', cover: './radios/chinese_classic.jpg', slots: [0, 1, 2] },
  { id: 'night',     title: '深夜微醺 · 爵士', sub: '午夜爵士放松治愈', tag: '深夜', radio: 'jazz',       query: 'jazz chill',      cover: './radios/night_chill.jpg',     slots: [4, 5] },
  { id: 'workout',   title: '律动电子 · 充能', sub: '高燃合成器节拍',   tag: '动感', radio: 'electronic', query: 'electronic',      cover: './radios/workout.jpg',         slots: [2, 3] },
];
let mobCuratedMeta = null;
let mobCuratedSeed = 0;

function renderMobCuratedGrid() {
  const grid = $('#discoverCuratedGrid');
  if (!grid) return;
  const slot = Math.floor(new Date().getHours() / 4);
  const slotNames = ['凌晨静谧', '清晨醒耳', '上午高效', '午后漫游', '傍晚微风', '深夜治愈'];
  if ($('#mobCuratedPeriod')) $('#mobCuratedPeriod').textContent = `${slotNames[slot]} · 每 4 小时轮换`;
  const ranked = [...MOB_CURATED_PLAZA].sort((a, b) => (b.slots.includes(slot) ? 1 : 0) - (a.slots.includes(slot) ? 1 : 0));
  grid.innerHTML = ranked.map(p => `
    <button type="button" class="pl-plaza-card" data-cid="${esc(p.id)}">
      <img src="${esc(p.cover)}" alt="" loading="lazy">
      <span class="pl-plaza-tag">${esc(p.slots.includes(slot) ? p.tag + '·推荐' : p.tag)}</span>
      <strong>${esc(p.title)}</strong>
      <small>${esc(p.sub)}</small>
    </button>`).join('');
  grid.querySelectorAll('.pl-plaza-card').forEach(card => {
    const meta = MOB_CURATED_PLAZA.find(x => x.id === card.dataset.cid);
    card.onclick = () => openMobCurated(meta, false);
  });
}
renderMobCuratedGrid();

async function openMobCurated(meta, refresh = false) {
  if (!meta) return;
  mobCuratedMeta = meta;
  if (refresh) mobCuratedSeed += 1;
  activePlazaData = { name: meta.title, tracks: [] };
  $('#plDetailTitle').textContent = meta.title;
  $('#plDetailSub').textContent = `${meta.sub} · 正在加载…`;
  if ($('#plDetailRefreshBtn')) $('#plDetailRefreshBtn').hidden = false;
  $('#plDetailList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在汇集曲目…</li>`;
  $('#plDetailSheet').classList.add('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'false');

  const pool = [];
  if (P && P.getEnabledCount() > 0) {
    try { const r = await P.search(meta.query, 1, 'music', { timeoutMs: 7500 }); pool.push(...(r.items || [])); } catch {}
  }
  try { const rd = await E.fetchOpenRadioStations(meta.radio, 12); pool.push(...rd); } catch {}
  const tracks = pool.sort(() => Math.random() - 0.5).slice(0, 25);
  activePlazaData = { name: meta.title, tracks };
  $('#plDetailSub').textContent = `${meta.sub} · 共 ${tracks.length} 首`;
  const ul = $('#plDetailList');
  ul.innerHTML = '';
  if (!tracks.length) { ul.innerHTML = `<li class="empty-box">暂无曲目，请检查网络</li>`; return; }
  tracks.forEach((t, idx) => ul.appendChild(createRow(t, { showRank: true, onPlay: () => startQueue(tracks, idx) })));
}
if ($('#plDetailRefreshBtn')) $('#plDetailRefreshBtn').onclick = () => { if (mobCuratedMeta) openMobCurated(mobCuratedMeta, true); };
if ($('#mobRoamBtn')) $('#mobRoamBtn').onclick = async () => {
  toast('正在开启私人漫游 FM…');
  const pool = [...mobChartTracks, ...(store.history || []).slice(0, 15)];
  if (pool.length < 8) {
    const rd = await E.fetchOpenRadioStations('lofi', 16).catch(() => []);
    pool.push(...rd);
  }
  if (!pool.length) { toast('暂未找到可漫游曲目'); return; }
  startQueue(pool.sort(() => Math.random() - 0.5), 0);
};

async function startOpenRadio(radio) {
  if (!radio) return;
  toast(`正在连接开放电台「${radio.title}」…`);
  try {
    const tracks = await E.fetchOpenRadioStations(radio.tag, 24);
    if (tracks.length) { startQueue(tracks, 0); return; }
    toast('电台暂时无法连接，请稍后重试');
  } catch {
    toast('电台加载失败，请检查网络');
  }
}

// Clean Neutral About Modal
if ($('#mobAboutBtn')) $('#mobAboutBtn').onclick = () => { $('#mobAboutModal').hidden = false; };
if ($('#mobAboutCloseBtn')) $('#mobAboutCloseBtn').onclick = () => { $('#mobAboutModal').hidden = true; };
if ($('#mobAboutBg')) $('#mobAboutBg').onclick = () => { $('#mobAboutModal').hidden = true; };
if ($('#aboutCheckUpdBtn')) $('#aboutCheckUpdBtn').onclick = () => { $('#mobAboutModal').hidden = true; switchTab('settings'); checkMobileUpdates(true); };

function closePlDetailSheet() {
  $('#plDetailSheet').classList.remove('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'true');
}
$('#plDetailCloseBtn').onclick = closePlDetailSheet;
$('#plDetailBackdrop').onclick = closePlDetailSheet;
$('#plDetailPlayBtn').onclick = () => {
  if (activePlazaData && activePlazaData.tracks.length) {
    startQueue(activePlazaData.tracks, 0);
    closePlDetailSheet();
  }
};
$('#plDetailSaveBtn').onclick = () => {
  if (!activePlazaData || !activePlazaData.tracks.length) return;
  const id = 'pl_' + Date.now();
  store.playlists.push({ id, name: activePlazaData.name, system: false, tracks: activePlazaData.tracks.map(t => ({ ...t, _alts: undefined })) });
  saveStore();
  toast(`已收藏歌单「${activePlazaData.name}」到音乐库`);
};

function showSearchExplore() {
  $('#searchExplore').hidden = false;
  $('#searchResultsArea').hidden = true;
  $('#searchCountTag').textContent = '开放电台 · 外部插件聚合';
}

function renderSearchHistory() {
  const wrap = $('#searchHistWrap');
  const box = $('#searchHistChips');
  if (!store.searchHist.length) { wrap.hidden = true; return; }
  wrap.hidden = false;
  box.innerHTML = store.searchHist.map(q => `<button type="button" class="tag-chip">${esc(q)}</button>`).join('');
  box.querySelectorAll('.tag-chip').forEach(b => {
    b.onclick = () => { $('#searchInput').value = b.textContent; $('#searchClearBtn').hidden = false; runSearch(); };
  });
}
$('#clearHistBtn').onclick = () => { store.searchHist = []; saveStore(); renderSearchHistory(); };
$('#searchInput').addEventListener('input', () => {
  const hasVal = Boolean($('#searchInput').value);
  $('#searchClearBtn').hidden = !hasVal;
  if (!hasVal) showSearchExplore();
});
$('#searchClearBtn').onclick = () => { $('#searchInput').value = ''; $('#searchClearBtn').hidden = true; showSearchExplore(); $('#searchInput').focus(); };
$('#searchBackExploreBtn').onclick = () => { $('#searchInput').value = ''; $('#searchClearBtn').hidden = true; showSearchExplore(); };

function getVisibleSearch() { return searchRaw; }

function renderSearchList() {
  const list = getVisibleSearch();
  $('#searchCountTag').textContent = `共 ${list.length} 首`;
  const ul = $('#searchList');
  ul.innerHTML = '';
  if (!list.length) {
    ul.innerHTML = `<li class="empty-box">未找到相关曲目，请在「设置 → 音源插件管理」中确认已启用对应插件</li>`;
    return;
  }
  list.forEach((t, idx) => ul.appendChild(createRow(t, { onPlay: () => startQueue(list, idx) })));
}
$('#searchPlayAllBtn').onclick = () => { const list = getVisibleSearch(); if (list.length) startQueue(list, 0); };

async function runSearch() {
  const q = $('#searchInput').value.trim();
  if (!q) { showSearchExplore(); return; }
  $('#searchInput').blur();
  store.searchHist = [q, ...store.searchHist.filter(x => x !== q)].slice(0, 12);
  saveStore(); renderSearchHistory();
  $('#searchExplore').hidden = true;
  $('#searchResultsArea').hidden = false;
  if (!P || !P.getEnabledCount()) {
    $('#searchList').innerHTML = `<li class="empty-box">当前尚未导入外部音源插件，请前往「设置 → 音源插件管理」导入后再搜索</li>`;
    return;
  }
  $('#searchList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在通过已启用插件检索「${esc(q)}」…</li>`;
  try {
    const pluginIds = searchMode && searchMode !== 'all' ? [searchMode] : null;
    const res = await P.search(q, 1, 'music', { pluginIds });
    searchRaw = res.items || [];
    renderSearchList();
  } catch {
    $('#searchList').innerHTML = `<li class="empty-box">搜索超时，请检查网络或插件状态后重试</li>`;
  }
}
$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch(); });

// ---------------- Library, Real Modal Create Playlist & All-Platform Import ----------------
function renderLibrary() {
  $$('#libTabs .seg-item').forEach(p => p.classList.toggle('active', p.dataset.lib === activeLibTab));

  if (activeLibTab === 'playlists' && !openedCustomPlId) {
    $('#libPlaylistsView').hidden = false;
    $('#libTracksView').hidden = true;
    const customPls = store.playlists.filter(p => !p.system);
    const box = $('#myPlaylistsList');
    if (!customPls.length) {
      box.innerHTML = `<div class="empty-box">还没有自建歌单，点右上角「+ 新建」或「导入歌单」开始吧！</div>`;
      return;
    }
    box.innerHTML = customPls.map(p => `
      <div class="my-pl-card" data-open-pl="${esc(p.id)}">
        <div class="my-pl-icon">${ICON_NOTE}</div>
        <div class="my-pl-meta">
          <strong>${esc(p.name)}</strong>
          <small>${p.tracks.length} 首曲目</small>
        </div>
        <button type="button" class="btn-ghost btn-sm" data-del-pl="${esc(p.id)}">删除</button>
      </div>`).join('');
    box.querySelectorAll('[data-open-pl]').forEach(card => {
      card.onclick = () => { openedCustomPlId = card.dataset.openPl; renderLibrary(); };
    });
    box.querySelectorAll('[data-del-pl]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const pid = btn.dataset.delPl;
        store.playlists = store.playlists.filter(p => p.id !== pid);
        saveStore(); renderLibrary();
        toast('已删除该歌单');
      };
    });
    return;
  }

  $('#libPlaylistsView').hidden = true;
  $('#libTracksView').hidden = false;
  $('#libBackToPlsBtn').hidden = !(activeLibTab === 'playlists' && openedCustomPlId);

  let title = '我喜欢的音乐', tracks = [], showPath = false;
  if (activeLibTab === 'playlists' && openedCustomPlId) {
    const pl = store.playlists.find(p => p.id === openedCustomPlId);
    if (!pl) { openedCustomPlId = ''; renderLibrary(); return; }
    title = pl.name; tracks = pl.tracks || [];
  } else if (activeLibTab === 'downloads') {
    title = '已下载歌曲'; tracks = store.downloads || []; showPath = true;
  } else if (activeLibTab === 'history') {
    title = '最近播放'; tracks = store.history || [];
  } else {
    const fp = favPlaylist(); title = fp.name; tracks = fp.tracks || [];
  }

  $('#libActiveTitle').textContent = title;
  $('#libActiveMeta').textContent = activeLibTab === 'downloads'
    ? `共 ${tracks.length} 首 · 保存于手机「下载/Lyra」`
    : `${tracks.length} 首曲目`;
  $('#libPlayAllBtn').onclick = () => { if (tracks.length) startQueue(tracks, 0); else toast('歌单还是空的'); };

  const ul = $('#libTrackList');
  ul.innerHTML = '';
  if (!tracks.length) {
    ul.innerHTML = `<li class="empty-box">${activeLibTab === 'downloads' ? '还没有下载记录，点每首歌右侧的下载箭头即可直存手机' : '暂无曲目，去「搜索」或「发现」添加喜欢的歌曲吧'}</li>`;
    return;
  }
  tracks.forEach((t, idx) => ul.appendChild(createRow(t, { showPath, onPlay: () => startQueue(tracks, idx) })));
}

$$('#libTabs .seg-item').forEach(p => {
  p.onclick = () => { activeLibTab = p.dataset.lib; openedCustomPlId = ''; renderLibrary(); };
});
$('#libBackToPlsBtn').onclick = () => { openedCustomPlId = ''; renderLibrary(); };

// Real Glass Modal: New Playlist (works 100% on Android!)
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
  const newPl = { id, name, system: false, tracks: [] };
  if (pendingAddTrack) {
    newPl.tracks.push({ ...pendingAddTrack, _alts: undefined });
    toast(`已创建「${name}」并收进《${pendingAddTrack.song_name}》`);
    pendingAddTrack = null;
  } else {
    toast(`已创建歌单「${name}」`);
  }
  store.playlists.push(newPl);
  saveStore();
  $('#newPlModal').hidden = true;
  activeLibTab = 'playlists';
  openedCustomPlId = id;
  if (activeTab === 'library') renderLibrary();
});

// Real Glass Modal: Plugin & Plain-Text Playlist Importer
$('#openImportModalBtn').onclick = () => { $('#importPlModal').hidden = false; setTimeout(() => $('#importPlInput').focus(), 60); };
$('#importPlCancelBtn').onclick = () => { $('#importPlModal').hidden = true; };
$('#importPlBg').onclick = () => { $('#importPlModal').hidden = true; };
$('#importPlForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('#importPlInput').value.trim();
  if (!raw) { toast('请先粘贴歌单链接或曲目文本'); return; }
  $('#importPlBtn').disabled = true;
  $('#importPlBtn').textContent = '解析中…';
  try {
    let tracks = [];
    let plName = '导入歌单';
    if (/^https?:\/\//i.test(raw) && P && P.getEnabledCount() > 0) {
      const res = await P.importMusicSheet(raw);
      if (res && res.tracks && res.tracks.length) {
        tracks = res.tracks;
        plName = `${res.pluginPlatform} 导入歌单`;
      }
    }
    if (!tracks.length) {
      const lines = raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 60);
      for (const line of lines) {
        const parts = line.split(/\s*[-—–]\s*/);
        const song = (parts[0] || line).trim();
        const artist = (parts[1] || '').trim();
        let hit = null;
        if (P && P.getEnabledCount() > 0) {
          try {
            const sr = await P.search(`${song} ${artist}`.trim(), 1, 'music', { timeoutMs: 4500 });
            if (sr.items && sr.items.length) hit = sr.items[0];
          } catch {}
        }
        tracks.push(hit || { track_id: 'txt:' + Math.random().toString(36).slice(2, 9), song_name: song, singers: artist || '待插件匹配', album: '文本导入', duration: '' });
      }
      plName = `文本歌单 (${tracks.length} 首)`;
    }
    if (!tracks.length) throw new Error('未解析到有效曲目');
    const id = 'pl_' + Date.now();
    store.playlists.push({ id, name: plName, system: false, tracks });
    saveStore();
    $('#importPlInput').value = '';
    $('#importPlModal').hidden = true;
    activeLibTab = 'playlists';
    openedCustomPlId = id;
    switchTab('library');
    toast(`已导入「${plName}」共 ${tracks.length} 首`);
  } catch (err) {
    toast(err.message || '导入失败');
  } finally {
    $('#importPlBtn').disabled = false;
    $('#importPlBtn').textContent = '立即导入';
  }
});

// Real Glass Modal: Add Song to Custom Playlist
function openAddToPlModal(t) {
  if (!t) return;
  pendingAddTrack = t;
  $('#addToPlTitle').textContent = `收藏《${t.song_name}》到歌单`;
  const box = $('#addToPlList');
  box.innerHTML = store.playlists.map(p => `
    <button type="button" class="pick-pl-item" data-pick-pl="${esc(p.id)}">
      <span>${esc(p.name)}</span>
      <small class="top-sub">${p.tracks.length} 首</small>
    </button>`).join('');
  box.querySelectorAll('[data-pick-pl]').forEach(btn => {
    btn.onclick = () => {
      const pl = store.playlists.find(x => x.id === btn.dataset.pickPl);
      if (pl && pendingAddTrack) {
        if (!pl.tracks.some(x => trackKey(x) === trackKey(pendingAddTrack))) {
          pl.tracks.unshift({ ...pendingAddTrack, _alts: undefined });
          saveStore(); syncFavUI();
          toast(`已收进「${pl.name}」`);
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

// ---------------- Hi-Fi Direct Audio Playback & Speed Control ----------------
let playSpeed = Number(localStorage.getItem('lyra_mob_spd') || 1) || 1;

function applySpeed(s) {
  playSpeed = s; audioDirect.playbackRate = s;
  localStorage.setItem('lyra_mob_spd', String(s));
  $$('#speedBtns button').forEach(b => {
    const active = Number(b.dataset.spd) === s;
    b.style.background = active ? 'var(--accent)' : ''; b.style.color = active ? '#fff' : '';
  });
}
$$('#speedBtns button').forEach(b => { b.onclick = () => { applySpeed(Number(b.dataset.spd)); toast(`播放倍速：${b.dataset.spd}x`); }; });
applySpeed(playSpeed);

function curTrack() { return (qIdx >= 0 && qIdx < queue.length) ? queue[qIdx] : null; }
function startQueue(list, idx) { queue = list.map(t => ({ ...t })); playAt(idx); }

async function playAt(idx) {
  if (idx < 0 || idx >= queue.length) return;
  qIdx = idx; lrcOffset = 0;
  const reqId = ++playReq;
  const t = queue[idx];
  audioDirect.pause();
  updateNowPlayingUI(t); syncRowHighlight(); renderQueueList();
  toast(`正在加载《${t.song_name}》…`);

  loadLyrics(t, reqId);
  if ($('#npSheet').classList.contains('open') && $('#npPaneComments').classList.contains('active')) loadComments(t);

  try {
    const stream = await resolveMobileMedia(t, mobPlayQuality);
    if (reqId !== playReq) return;
    if (stream.lossless) t.lossless = true;
    audioDirect.src = stream.url; audioDirect.playbackRate = playSpeed;
    await audioDirect.play();
    syncPlayButtons(true); notifyNativePlayback(t, true);
    store.history = [{ ...t, _alts: undefined }, ...store.history.filter(x => trackKey(x) !== trackKey(t))].slice(0, 100);
    saveStore(); updateMediaSession(t);
    if (t.cover_url) updateNowPlayingUI(t);
  } catch (err) {
    if (reqId !== playReq) return;
    toast(`《${t.song_name}》无法播放：${err.message || '自动尝试下一首'}`);
    if (queue.length > 1) setTimeout(() => playNext(true), 600);
  }
}

function notifyNativePlayback(t, playing) {
  if (!Native || typeof Native.updatePlayback !== 'function') return;
  const tr = t || curTrack();
  Native.updatePlayback({ title: tr ? tr.song_name : 'Lyra · 天琴', artist: tr ? tr.singers : '', playing: Boolean(playing) }).catch(() => {});
}

function updateNowPlayingUI(t) {
  $('#mpTitle').textContent = t.song_name; $('#mpSub').textContent = t.singers; $('#mpSub').classList.remove('lyric');
  $('#npTitle').textContent = t.song_name; $('#npArtist').textContent = `${t.singers}${t.lossless ? ' · 无损' : ''}`;
  $('#npLrc1').textContent = t.song_name; $('#npLrc2').textContent = t.singers;
  deskLine1 = t.song_name; deskLine2 = t.singers;
  if (deskLrc.enabled) pushDeskLrcState();
  const covHTML = t.cover_url ? `<img src="${esc(t.cover_url)}">` : ICON_NOTE;
  $('#mpCov').innerHTML = covHTML; $('#npArtBox').innerHTML = covHTML;
  $('#npSheetBg').style.backgroundImage = t.cover_url ? `url("${t.cover_url}")` : '';
  syncFavUI(); syncDlUI();
}

function syncRowHighlight() {
  const cur = curTrack(), ck = cur ? trackKey(cur) : '';
  $$('.t-row').forEach(r => r.classList.toggle('playing', Boolean(ck && r.dataset.tk === ck)));
}
function syncPlayButtons(playing) {
  const p = Boolean(playing);
  if (lastPlayingState !== p) {
    lastPlayingState = p;
    $('#mpPlayBtn').innerHTML = p ? ICON_PAUSE_SM : ICON_PLAY_SM;
    $('#npPlayBtn').innerHTML = p ? ICON_PAUSE_LG : ICON_PLAY_LG;
    notifyNativePlayback(curTrack(), p);
  }
  $('#npArtBox').classList.toggle('spinning', p);
  if (p) startMobKaraokeLoop();
}
function togglePlayPause() {
  if (!curTrack()) { if (mobChartTracks.length) startQueue(mobChartTracks, 0); else startOpenRadio(E.OPEN_RADIOS[0]); return; }
  if (activeAudio.paused) {
    activeAudio.play().catch(() => {});
  } else { activeAudio.pause(); }
}
function playNext(isAuto = false) {
  if (!queue.length) return;
  if (isAuto && repeatMode === 'one') { activeAudio.currentTime = 0; activeAudio.play().catch(() => {}); return; }
  if (shuffleOn && queue.length > 1) { let n; do { n = Math.floor(Math.random() * queue.length); } while (n === qIdx); playAt(n); return; }
  if (isAuto && repeatMode === 'off' && qIdx + 1 >= queue.length) return;
  playAt((qIdx + 1) % queue.length);
}
function playPrev() {
  if (!queue.length) return;
  if (activeAudio.currentTime > 4) { activeAudio.currentTime = 0; return; }
  playAt((qIdx - 1 + queue.length) % queue.length);
}
function updateMediaSession(t) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.song_name, artist: t.singers, album: t.album || 'Lyra',
      artwork: t.cover_url ? [{ src: t.cover_url, sizes: '512x512', type: 'image/jpeg' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', () => activeAudio.play());
    navigator.mediaSession.setActionHandler('pause', () => activeAudio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
    navigator.mediaSession.setActionHandler('nexttrack', () => playNext(false));
  } catch {}
}

$('#mpPlayBtn').onclick = (e) => { e.stopPropagation(); togglePlayPause(); };
$('#mpNextBtn').onclick = (e) => { e.stopPropagation(); playNext(false); };
$('#npPlayBtn').onclick = togglePlayPause;
$('#npNextBtn').onclick = () => playNext(false);
$('#npPrevBtn').onclick = playPrev;
$('#npFavBtn').onclick = () => toggleFavorite(curTrack());
$('#npAddPlBtn').onclick = () => openAddToPlModal(curTrack());
$('#npDlBtn').onclick = () => downloadMobileTrack(curTrack(), $('#npDlBtn'));
$('#npShuffleBtn').onclick = () => { shuffleOn = !shuffleOn; $('#npShuffleBtn').classList.toggle('on', shuffleOn); toast(shuffleOn ? '随机播放：开' : '随机播放：关'); };
$('#npRepeatBtn').onclick = () => {
  const order = ['all', 'one', 'off'];
  repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
  $('#npRepeatBtn').classList.toggle('on', repeatMode !== 'off');
  toast(`循环模式：${{ all: '列表循环', one: '单曲循环', off: '顺序播放' }[repeatMode]}`);
};

let seeking = false;
audioDirect.addEventListener('play', () => syncPlayButtons(true));
audioDirect.addEventListener('playing', () => syncPlayButtons(true));
audioDirect.addEventListener('pause', () => syncPlayButtons(false));
audioDirect.addEventListener('ended', () => { syncPlayButtons(false); playNext(true); });
audioDirect.addEventListener('loadedmetadata', () => {
  const d = audioDirect.duration;
  $('#npDurTime').textContent = E.fmtSec(d);
  const cur = curTrack();
  if (cur && (cur.duration_sec || 0) >= 90 && isFinite(d) && d > 0 && d < 20) {
    audioDirect.pause();
    toast('检测到异常短音轨，已自动切换下一曲');
    if (queue.length > 1) setTimeout(() => playNext(true), 400);
  }
});
audioDirect.addEventListener('timeupdate', () => {
  if (lastPlayingState !== !audioDirect.paused) syncPlayButtons(!audioDirect.paused);
  const c = audioDirect.currentTime || 0, d = audioDirect.duration || 0;
  if (!seeking) { $('#npCurTime').textContent = E.fmtSec(c); $('#npSeek').value = d ? String(Math.round((c / d) * 1000)) : '0'; }
  syncLyrics(c);
});
$('#npSeek').addEventListener('input', () => { seeking = true; if (isFinite(activeAudio.duration)) $('#npCurTime').textContent = E.fmtSec((Number($('#npSeek').value) / 1000) * activeAudio.duration); });
$('#npSeek').addEventListener('change', () => { if (isFinite(activeAudio.duration)) activeAudio.currentTime = (Number($('#npSeek').value) / 1000) * activeAudio.duration; seeking = false; });

// ---------------- Queue Drawer ----------------
function openQueueSheet() { renderQueueList(); $('#queueSheet').classList.add('open'); $('#queueSheet').setAttribute('aria-hidden', 'false'); }
function closeQueueSheet() { $('#queueSheet').classList.remove('open'); $('#queueSheet').setAttribute('aria-hidden', 'true'); }
function renderQueueList() {
  $('#queueTitle').textContent = `待播清单 (${queue.length})`;
  const ul = $('#queueList'); ul.innerHTML = '';
  if (!queue.length) { ul.innerHTML = `<li class="empty-box">当前待播清单为空</li>`; return; }
  queue.forEach((t, i) => ul.appendChild(createRow(t, { onPlay: () => { playAt(i); closeQueueSheet(); } })));
}
$('#npQueueBtn').onclick = openQueueSheet;
$('#queueCloseBtn').onclick = closeQueueSheet;
$('#queueBackdrop').onclick = closeQueueSheet;

// ---------------- Full-Screen Sheet, Subtle Karaoke Lyrics & Hot Comments ----------------
function openSheet(mode = 'disc') { $('#npSheet').classList.add('open'); $('#npSheet').setAttribute('aria-hidden', 'false'); switchNpTab(mode); }
function closeSheet() { $('#npSheet').classList.remove('open'); $('#npSheet').setAttribute('aria-hidden', 'true'); }
function switchNpTab(mode) {
  $$('#npSeg button').forEach(b => b.classList.toggle('active', b.dataset.nptab === mode));
  $$('.np-pane').forEach(p => p.classList.remove('active'));
  const map = { disc: '#npPaneDisc', lyrics: '#npPaneLyrics', comments: '#npPaneComments' };
  if (map[mode]) $(map[mode]).classList.add('active');
  if (mode === 'lyrics') scrollActiveLyric(true);
  if (mode === 'comments' && curTrack()) loadComments(curTrack());
}
$('#mpCov').onclick = () => openSheet('disc');
$('#mpOpenArea').onclick = () => openSheet('disc');
$('#npCloseBtn').onclick = closeSheet;
$$('#npSeg button').forEach(b => { b.onclick = () => switchNpTab(b.dataset.nptab); });
$('#npLiveLrc').onclick = () => switchNpTab('lyrics');
$('#npArtBox').classList.toggle('vinyl', vinylMode);
$('#npArtBox').onclick = () => { vinylMode = !vinylMode; localStorage.setItem('lyra_mob_vinyl', vinylMode ? '1' : '0'); $('#npArtBox').classList.toggle('vinyl', vinylMode); toast(vinylMode ? '黑胶唱片样式' : '大专辑封面样式'); };

// Swipe Left / Right on Now-Playing Disc + Arrow Keys to Switch Prev / Next Track!
let npTouchX = 0, npTouchY = 0;
$('#npPaneDisc').addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) { npTouchX = e.touches[0].clientX; npTouchY = e.touches[0].clientY; }
}, { passive: true });
$('#npPaneDisc').addEventListener('touchend', (e) => {
  if (!e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - npTouchX;
  const dy = e.changedTouches[0].clientY - npTouchY;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    if (dx < 0) playNext(false);
    else playPrev();
  }
}, { passive: true });
document.addEventListener('keydown', (e) => {
  if (!$('#npSheet').classList.contains('open')) return;
  if (['INPUT', 'TEXTAREA'].includes(e.target && e.target.tagName)) return;
  if (e.code === 'ArrowRight') { e.preventDefault(); playNext(false); }
  else if (e.code === 'ArrowLeft') { e.preventDefault(); playPrev(); }
});

function applyLrcSize() { lrcSize = Math.min(28, Math.max(14, lrcSize)); document.documentElement.style.setProperty('--lrc-size', `${lrcSize}px`); localStorage.setItem('lyra_mob_lrc_size', String(lrcSize)); }
applyLrcSize();
$('#lrcSizeDown').onclick = () => { lrcSize -= 2; applyLrcSize(); };
$('#lrcSizeUp').onclick = () => { lrcSize += 2; applyLrcSize(); };
$('#lrcOffsetMin').onclick = () => { lrcOffset = Math.round((lrcOffset - 0.5) * 10) / 10; toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`); };
$('#lrcOffsetPls').onclick = () => { lrcOffset = Math.round((lrcOffset + 0.5) * 10) / 10; toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`); };

async function loadLyrics(track, reqId) {
  lrcLines = []; lrcActive = -1;
  $('#npLrcScroll').innerHTML = `<div class="empty-box"><span class="spin"></span>加载歌词…</div>`;
  let rawLrc = '', tlyric = '';
  if (track.plugin_id && P) {
    const pl = await P.getLyric(track).catch(() => ({}));
    if (pl && pl.rawLrc) { rawLrc = pl.rawLrc; tlyric = pl.translation || ''; }
  }
  if (!rawLrc) {
    const res = await E.fetchOpenLyrics(track).catch(() => ({ lrc: '', tlyric: '' }));
    rawLrc = res.lrc || ''; tlyric = res.tlyric || '';
  }
  if (reqId !== playReq) return;
  lrcLines = E.parseLRC(rawLrc, tlyric);
  const box = $('#npLrcScroll');
  if (!lrcLines.length) { box.innerHTML = `<div class="empty-box">暂无同步歌词</div>`; return; }
  box.innerHTML = '';
  lrcLines.forEach((l, i) => {
    const d = document.createElement('div');
    d.className = 'np-lrc-line'; d.dataset.i = i;
    d.innerHTML = `<span class="ml-txt">${esc(l.text)}</span>` + (l.sub ? `<span class="sub">${esc(l.sub)}</span>` : '');
    d.onclick = () => { if (isFinite(activeAudio.duration)) activeAudio.currentTime = Math.max(0, l.t - lrcOffset); };
    box.appendChild(d);
  });
  syncLyrics(activeAudio.currentTime || 0);
}

let mobKaraokeRaf = 0;
function updateMobKaraokeSweep(c) {
  if (lrcActive < 0 || !lrcLines[lrcActive]) return;
  const curL = lrcLines[lrcActive], nextL = lrcLines[lrcActive + 1];
  const dur = Math.max(0.6, Math.min(10, (nextL && nextL.t > curL.t ? nextL.t : curL.t + 4.5) - curL.t));
  const pct = Math.max(0, Math.min(100, ((c + lrcOffset - curL.t) / dur) * 100));
  const act = $('#npLrcScroll .np-lrc-line.active');
  if (act) act.style.setProperty('--k-pct', pct.toFixed(1) + '%');
}
function startMobKaraokeLoop() {
  if (mobKaraokeRaf) return;
  const tick = () => {
    if (activeAudio.paused || !lrcLines.length) { mobKaraokeRaf = 0; return; }
    if ($('#npSheet').classList.contains('open') && $('#npPaneLyrics').classList.contains('active')) {
      updateMobKaraokeSweep(activeAudio.currentTime || 0);
    }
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
    $('#npLrc1').textContent = l1; $('#npLrc2').textContent = l2;
    $('#mpSub').textContent = l1; $('#mpSub').classList.add('lyric');
    deskLine1 = l1; deskLine2 = l2;
    if (deskLrc.enabled) pushDeskLrcState();
  }
  scrollActiveLyric(false);
}

function scrollActiveLyric(instant) {
  const box = $('#npLrcScroll');
  box.querySelectorAll('.np-lrc-line.active').forEach(n => { n.classList.remove('active'); n.style.removeProperty('--k-pct'); });
  if (lrcActive < 0) return;
  const node = box.querySelector(`.np-lrc-line[data-i="${lrcActive}"]`);
  if (node) {
    node.classList.add('active');
    if ($('#npSheet').classList.contains('open') && $('#npPaneLyrics').classList.contains('active')) {
      const br = box.getBoundingClientRect(), nr = node.getBoundingClientRect();
      const top = Math.max(0, box.scrollTop + (nr.top - br.top) - box.clientHeight * 0.42 + nr.height / 2);
      box.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' });
    }
  }
  updateMobKaraokeSweep(activeAudio.currentTime || 0);
}

async function loadComments(track, force = false) {
  if (!track) return;
  const key = trackKey(track);
  if (!force && key === lastCmtKey && $('#npCmtList').children.length > 1) return;
  lastCmtKey = key;
  $('#npCmtMeta').textContent = `乐评 · ${track.song_name}`;
  $('#npCmtList').innerHTML = `<div class="empty-box"><span class="spin"></span>正在检查插件乐评…</div>`;
  const res = P ? await P.getComments(track).catch(() => ({ comments: [], total: 0 })) : { comments: [], total: 0 };
  const list = res.comments || [];
  const box = $('#npCmtList');
  if (!list.length) { box.innerHTML = `<div class="empty-box">当前音源插件未提供乐评接口</div>`; return; }
  $('#npCmtMeta').textContent = `${track.source_label || '插件'} · 共 ${Number(res.total || list.length).toLocaleString()} 条`;
  box.innerHTML = list.map(c => `
    <article class="m-cmt">
      <div class="m-cmt-top">
        ${c.avatar ? `<img src="${esc(c.avatar)}" loading="lazy" onerror="this.remove()">` : ''}
        <span class="m-cmt-user">${esc(c.user || '听众')}</span>
        <span class="m-cmt-like">${Number(c.likes || c.liked || 0)} 赞</span>
      </div>
      <div class="m-cmt-body">${esc(c.content || '')}</div>
    </article>`).join('');
}
$('#npCmtReload').onclick = () => curTrack() && loadComments(curTrack(), true);

// ---------------- Human-Friendly 3-Way Cross-Device Sync (LAN / WebDAV / Gist / JSON) ----------------
$$('#syncModeTabs .seg-item').forEach(btn => {
  btn.onclick = () => {
    const m = btn.dataset.smode;
    $$('#syncModeTabs .seg-item').forEach(x => x.classList.toggle('active', x === btn));
    $('#syncLanForm').hidden = m !== 'lan';
    $('#syncDavForm').hidden = m !== 'webdav';
    $('#syncForm').hidden = m !== 'gist';
  };
});

$('#lanUrlInp').value = localStorage.getItem('lyra_mob_lan_url') || '';
$('#davUrlInp').value = localStorage.getItem('lyra_mob_dav_url') || '';
$('#davUserInp').value = localStorage.getItem('lyra_mob_dav_user') || '';
$('#davPassInp').value = localStorage.getItem('lyra_mob_dav_pass') || '';
$('#gistTokenInp').value = localStorage.getItem('lyra_mob_gist_token') || '';
$('#gistIdInp').value = localStorage.getItem('lyra_mob_gist_id') || '';

function getSyncPayload() {
  return {
    playlists: store.playlists,
    history: store.history,
    plugin_subscriptions: P ? P.listSubscriptions() : [],
  };
}

async function applyMergedSync(merged, label) {
  store.playlists = merged.playlists;
  store.history = merged.history;
  saveStore(); syncFavUI();
  let subNote = '';
  if (P && Array.isArray(merged.plugin_subscriptions) && merged.plugin_subscriptions.length) {
    for (const sub of merged.plugin_subscriptions) {
      if (sub && sub.url) {
        try { await P.installFromUrl(sub.url); } catch {}
      }
    }
    subNote = `，并已同步 ${merged.plugin_subscriptions.length} 个插件订阅源`;
    loadPluginCharts(true);
  }
  $('#syncNote').textContent = `${label}成功！当前共 ${store.playlists.length} 个歌单、${favPlaylist().tracks.length} 首喜欢${subNote}。`;
  toast(`${label}成功`);
}

$('#syncLanForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const lanUrl = $('#lanUrlInp').value.trim();
  if (!lanUrl) { toast('请先填入电脑端显示的局域网地址'); return; }
  localStorage.setItem('lyra_mob_lan_url', lanUrl);
  $('#syncLanBtn').disabled = true;
  $('#syncNote').textContent = '正在连接同一 Wi-Fi 下的电脑端 Lyra…';
  try {
    const res = await E.syncWithLan({ lanUrl, localPayload: getSyncPayload() });
    await applyMergedSync(res.merged, '局域网同步');
  } catch (err) {
    $('#syncNote').textContent = err.message || '局域网连接失败，请确认手机与电脑连在同一个 Wi-Fi 下。';
    toast('局域网同步失败');
  } finally { $('#syncLanBtn').disabled = false; }
});

$('#syncDavForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = $('#davUrlInp').value.trim();
  const username = $('#davUserInp').value.trim();
  const password = $('#davPassInp').value.trim();
  if (!url || !username || !password) { toast('请填完整 WebDAV 地址、账号和应用密码'); return; }
  localStorage.setItem('lyra_mob_dav_url', url);
  localStorage.setItem('lyra_mob_dav_user', username);
  localStorage.setItem('lyra_mob_dav_pass', password);
  $('#syncDavBtn').disabled = true;
  $('#syncNote').textContent = '正在通过 WebDAV 双向同步…';
  try {
    const res = await E.syncWithWebDav({ url, username, password, localPayload: getSyncPayload() });
    await applyMergedSync(res.merged, 'WebDAV 同步');
  } catch (err) {
    $('#syncNote').textContent = err.message || 'WebDAV 同步失败，请检查地址与专用应用密码。';
    toast('WebDAV 同步失败');
  } finally { $('#syncDavBtn').disabled = false; }
});

$('#syncForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = $('#gistTokenInp').value.trim(), gistId = $('#gistIdInp').value.trim();
  if (!token) { toast('请先填入 GitHub Token (gist 权限)'); return; }
  localStorage.setItem('lyra_mob_gist_token', token);
  $('#syncNowBtn').disabled = true; $('#syncNote').textContent = '正在双向合并同步…';
  try {
    const res = await E.syncWithGist({ token, gistId, localPayload: getSyncPayload() });
    if (res.gistId) { $('#gistIdInp').value = res.gistId; localStorage.setItem('lyra_mob_gist_id', res.gistId); }
    await applyMergedSync(res.merged, 'GitHub 云同步');
  } catch {
    $('#syncNote').textContent = '同步失败，请检查 Token 是否勾选 gist 权限。';
    toast('云同步失败');
  } finally { $('#syncNowBtn').disabled = false; }
});

// Local JSON Backup Export / Restore
$('#mobExportJsonBtn').onclick = () => {
  const payload = JSON.stringify({ updated_at: Date.now(), playlists: store.playlists, history: store.history }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lyra-backup.json';
  document.body.appendChild(a); a.click(); a.remove();
  toast('已导出歌单备份文件 lyra-backup.json');
};
$('#mobImportJsonBtn').onclick = () => $('#mobImportJsonInp').click();
$('#mobImportJsonInp').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0]; e.target.value = '';
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(String(r.result || '{}'));
      const pls = Array.isArray(parsed.playlists) ? parsed.playlists : [];
      for (const p of pls) {
        if (!p || !p.id) continue;
        const ex = store.playlists.find(x => x.id === p.id);
        if (!ex) store.playlists.push(p);
        else {
          const seen = new Set(ex.tracks.map(trackKey));
          for (const t of (p.tracks || [])) { if (!seen.has(trackKey(t))) { seen.add(trackKey(t)); ex.tracks.push(t); } }
        }
      }
      saveStore(); syncFavUI();
      toast('已从备份文件合并恢复歌单');
    } catch { toast('备份文件格式不正确'); }
  };
  r.readAsText(file);
});

// ---------------- Automatic & Manual In-App Update System (China CDN + Native APK Installer) ----------------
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
  if (!urls.length) { toast('未获取到有效更新地址'); return; }

  const isAndroidNative = /android/i.test(navigator.userAgent || '') && Native && typeof Native.installApkUpdate === 'function';
  if (!isAndroidNative) {
    openExternal(urls[0]);
    return;
  }

  apkUpdating = true;
  if ($('#mobUpdateGoBtn')) { $('#mobUpdateGoBtn').disabled = true; $('#mobUpdateGoBtn').textContent = '下载中…'; }
  if ($('#mobInstallUpdateBtn')) { $('#mobInstallUpdateBtn').disabled = true; $('#mobInstallUpdateBtn').textContent = '下载中…'; }
  if ($('#mobUpdateProgWrap')) $('#mobUpdateProgWrap').hidden = false;
  if ($('#mobUpdateProgFill')) $('#mobUpdateProgFill').style.width = '4%';
  if ($('#mobUpdateProgText')) $('#mobUpdateProgText').textContent = '正在加速下载新版 APK 安装包…';
  toast('开始应用内下载新版安装包…');

  try {
    const res = await Native.installApkUpdate({ urls, version: latestUpdateVer || 'latest' });
    if (res && res.ok) {
      if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = `v${latestUpdateVer} 已下载完毕，请在系统弹窗中确认安装`;
      if ($('#mobUpdateProgText')) $('#mobUpdateProgText').textContent = '已调起系统安装界面，请点击「安装」完成升级';
      toast('已调起系统安装器');
    } else if (res && res.needInstallPermission) {
      const msg = '安装包已下载！请在刚打开的设置里开启「允许安装未知应用」，返回后再点一次「立即安装」';
      if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = msg;
      if ($('#mobUpdateProgText')) $('#mobUpdateProgText').textContent = msg;
      toast('请开启「允许安装未知应用」后再次点击安装');
    } else {
      const errMsg = (res && res.error) || '应用内下载失败，已切换至浏览器下载';
      if ($('#mobUpdateStatus')) $('#mobUpdateStatus').textContent = errMsg;
      if ($('#mobUpdateProgText')) $('#mobUpdateProgText').textContent = errMsg;
      toast('自动切换浏览器下载安装包');
      openExternal(urls[0]);
    }
  } catch (e) {
    toast('切换浏览器下载更新');
    openExternal(urls[0]);
  } finally {
    apkUpdating = false;
    if ($('#mobUpdateGoBtn')) { $('#mobUpdateGoBtn').disabled = false; $('#mobUpdateGoBtn').textContent = '立即安装'; }
    if ($('#mobInstallUpdateBtn')) { $('#mobInstallUpdateBtn').disabled = false; $('#mobInstallUpdateBtn').textContent = '立即安装'; }
  }
}

async function checkMobileUpdates(manual = false) {
  const btn = $('#mobCheckUpdateBtn');
  if (manual) { btn.disabled = true; btn.textContent = '检查中…'; $('#mobUpdateStatus').textContent = '正在直连镜像源检测最新版本…'; }
  try {
    const info = await E.checkAppUpdate(APP_VERSION);
    if (!info.ok) {
      if (manual) { $('#mobUpdateStatus').textContent = '暂时无法连接更新服务器，请检查网络后重试。'; toast('检查更新失败'); }
      return;
    }
    if (info.hasUpdate) {
      latestUpdateVer = info.latestVersion;
      latestUpdateUrl = info.downloadUrl || info.releaseUrl;
      latestUpdateUrls = Array.isArray(info.downloadUrls) && info.downloadUrls.length ? info.downloadUrls : [latestUpdateUrl];
      $('#mobUpdateStatus').textContent = `发现新版本 v${info.latestVersion}（当前 v${APP_VERSION}）`;
      if ($('#mobInstallUpdateBtn')) { $('#mobInstallUpdateBtn').hidden = false; $('#mobInstallUpdateBtn').textContent = `安装 v${info.latestVersion}`; }
      const snooze = loadJSON('lyra_mob_upd_snooze', {});
      const snoozed = !manual && snooze.ver === info.latestVersion && (Date.now() - (snooze.ts || 0) < 6 * 3600 * 1000);
      if (!snoozed) {
        $('#mobUpdateTitle').textContent = `Lyra v${info.latestVersion} 已发布`;
        $('#mobUpdateDesc').textContent = '点击应用内直接下载并安装更新';
        $('#mobUpdateBanner').hidden = false;
      }
      if (manual) toast(`发现新版本 v${info.latestVersion}，点击即可直装`);
    } else {
      $('#mobUpdateBanner').hidden = true;
      if ($('#mobInstallUpdateBtn')) $('#mobInstallUpdateBtn').hidden = true;
      $('#mobUpdateStatus').textContent = `当前已是最新版本（v${APP_VERSION}）`;
      if (manual) toast(`当前已是最新版本 v${APP_VERSION}`);
    }
  } finally { if (manual) { btn.disabled = false; btn.textContent = '检查更新'; } }
}
$('#mobCheckUpdateBtn').onclick = () => checkMobileUpdates(true);
$('#mobUpdateGoBtn').onclick = () => startAndroidInAppUpdate();
if ($('#mobInstallUpdateBtn')) $('#mobInstallUpdateBtn').onclick = () => startAndroidInAppUpdate();
$('#mobUpdateDismissBtn').onclick = () => { $('#mobUpdateBanner').hidden = true; saveJSON('lyra_mob_upd_snooze', { ver: latestUpdateVer, ts: Date.now() }); };

// ---------------- Boot Immediately (Plugin Engine + Open Radios + Plugin Charts) ----------------
(async function bootMobile() {
  if (P) {
    P.configure({ mode: 'mobile', storageKey: 'lyra_mob_plugins_v2', subStorageKey: 'lyra_mob_subs_v2' });
    P.onChange(() => renderMobilePluginUI());
    await P.init().catch(() => {});
  }
  renderMobilePluginUI();
  loadPluginCharts(false);
  renderSearchHistory();
  if (deskLrc.enabled) pushDeskLrcState();
  setTimeout(() => checkMobileUpdates(false), 3500);
})();
