'use strict';

/* ==========================================================================
   Attune · 知音 Mobile Standalone Controller v3.2.0 (Android & iOS Native App)
   - 5-Platform Official Studio-First Audio Engine + One-Click Source Switcher
   - Two-Step Explicit Select-Then-Download Modal + Full Source Transparency
   - Subtle Progressive Karaoke Lyric Sweep + Native Horizontal Floating Lyrics
   - 3-Way Cross-Device Sync (LAN Direct Mac + WebDAV + GitHub Gist + JSON)
   ========================================================================== */

// Seamless one-time storage migration (lyra_mob_* -> attune_mob_*)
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

const APP_VERSION = '3.3.0';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s || '')
  .replace(/\\u0026/gi, '&').replace(/\\u0027/gi, "'").replace(/&amp;/gi, '&')
  .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const E = window.AttuneEngine || window.LyraEngine;
const Native = (window.Capacitor && window.Capacitor.Plugins && (window.Capacitor.Plugins.AttuneNative || window.Capacitor.Plugins.LyraNative)) || null;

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
  let h = 0; const s = String(seed || 'Attune');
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

let store = loadJSON('attune_mob_store_v1', {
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

function saveStore() { saveJSON('attune_mob_store_v1', store); }
function favPlaylist() { return store.playlists.find(p => p.id === 'favorites'); }
function trackKey(t) { return `${t.song_name || ''}::${t.singers || ''}`; }
function isFav(t) { return Boolean(t && favPlaylist().tracks.some(x => trackKey(x) === trackKey(t))); }
function isDownloaded(t) { return Boolean(t && store.downloads.some(x => trackKey(x) === trackKey(t))); }

// ---------------- App State ----------------
let activeTab = 'search';
let mobPlayQual = localStorage.getItem('attune_mob_play_qual') || 'high';
if (!['standard', 'high', 'lossless', 'hires'].includes(mobPlayQual)) mobPlayQual = 'high';
let mobPlazaPlatform = 'all';
let mobPlazaCat = '全部精选';
let activeChart = 'hot';
let chartCache = {};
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
let vinylMode = localStorage.getItem('attune_mob_vinyl') === '1';
let lrcLines = [];
let lrcActive = -1;
let lrcOffset = 0;
let lrcSize = Number(localStorage.getItem('attune_mob_lrc_size') || 19);
let lastCmtKey = '';
let lastPlayingState = null;
let mobTrackStartedAt = 0;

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
let curTheme = localStorage.getItem('attune_mob_theme') || 'dark';
function applyTheme(t) {
  curTheme = t;
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('attune_mob_theme', t);
  const mc = $('#metaThemeColor');
  if (mc) mc.setAttribute('content', THEME_META_COLOR[t] || '#1C1C1E');
  $$('.th-btn').forEach(b => b.classList.toggle('active', b.dataset.th === t));
}
$$('.th-btn').forEach(b => {
  b.onclick = () => { applyTheme(b.dataset.th); toast(`主题已切换：${b.textContent.trim()}`); };
});
applyTheme(curTheme);

// Adjustable Apple Liquid Glass Controls (Mobile)
const MOB_GLASS_PRESETS = {
  tahoe:   { alpha: 68, blur: 28, label: '液态玻璃' },
  crystal: { alpha: 44, blur: 20, label: '通透晶玻' },
  frosted: { alpha: 84, blur: 36, label: '柔雾磨砂' },
};
let mobGlassPreset = localStorage.getItem('attune_mob_glass_preset') || 'tahoe';
let mobGlassAlpha = Number(localStorage.getItem('attune_mob_glass_alpha') || 68);
let mobGlassBlur = Number(localStorage.getItem('attune_mob_glass_blur') || 28);
function applyMobGlass(notify = false) {
  mobGlassAlpha = Math.max(30, Math.min(92, Number(mobGlassAlpha) || 68));
  mobGlassBlur = Math.max(10, Math.min(44, Number(mobGlassBlur) || 28));
  document.documentElement.style.setProperty('--m-glass-alpha', (mobGlassAlpha / 100).toFixed(2));
  document.documentElement.style.setProperty('--m-glass-blur', `${mobGlassBlur}px`);
  if ($('#mobGlassAlphaRange')) { $('#mobGlassAlphaRange').value = mobGlassAlpha; $('#mobGlassAlphaVal').textContent = String(mobGlassAlpha); }
  if ($('#mobGlassBlurRange')) { $('#mobGlassBlurRange').value = mobGlassBlur; $('#mobGlassBlurVal').textContent = String(mobGlassBlur); }
  $$('#mobGlassPresetSeg [data-mgp]').forEach(b => b.classList.toggle('active', b.dataset.mgp === mobGlassPreset));
  if (notify && MOB_GLASS_PRESETS[mobGlassPreset]) toast(`玻璃质感已切换：${MOB_GLASS_PRESETS[mobGlassPreset].label}`);
}
$$('#mobGlassPresetSeg [data-mgp]').forEach(btn => {
  btn.onclick = () => {
    const p = MOB_GLASS_PRESETS[btn.dataset.mgp];
    if (!p) return;
    mobGlassPreset = btn.dataset.mgp;
    mobGlassAlpha = p.alpha; mobGlassBlur = p.blur;
    localStorage.setItem('attune_mob_glass_preset', mobGlassPreset);
    localStorage.setItem('attune_mob_glass_alpha', String(mobGlassAlpha));
    localStorage.setItem('attune_mob_glass_blur', String(mobGlassBlur));
    applyMobGlass(true);
  };
});
if ($('#mobGlassAlphaRange')) {
  $('#mobGlassAlphaRange').oninput = () => {
    mobGlassPreset = 'custom'; mobGlassAlpha = Number($('#mobGlassAlphaRange').value);
    localStorage.setItem('attune_mob_glass_preset', 'custom');
    localStorage.setItem('attune_mob_glass_alpha', String(mobGlassAlpha));
    applyMobGlass(false);
  };
}
if ($('#mobGlassBlurRange')) {
  $('#mobGlassBlurRange').oninput = () => {
    mobGlassPreset = 'custom'; mobGlassBlur = Number($('#mobGlassBlurRange').value);
    localStorage.setItem('attune_mob_glass_preset', 'custom');
    localStorage.setItem('attune_mob_glass_blur', String(mobGlassBlur));
    applyMobGlass(false);
  };
}
applyMobGlass(false);

let wpData = localStorage.getItem('attune_mob_wp') || '';
let wpBlur = Number(localStorage.getItem('attune_mob_wp_blur') ?? 10);
let wpDim = Number(localStorage.getItem('attune_mob_wp_dim') ?? 50);
function syncWallpaper() {
  document.documentElement.style.setProperty('--wp-blur', `${wpBlur}px`);
  document.documentElement.style.setProperty('--wp-dim', String((wpDim / 100).toFixed(2)));
  $('#wpBlurRange').value = wpBlur; $('#wpBlurVal').textContent = String(wpBlur);
  $('#wpDimRange').value = wpDim; $('#wpDimVal').textContent = String(wpDim);
  if (wpData) {
    $('#bgWallpaper').style.backgroundImage = `url("${wpData}")`;
    document.documentElement.classList.add('has-wp');
    $('#wpClearBtn').hidden = false; $('#wpSliders').hidden = false;
    $('#wpStatus').textContent = wpData.startsWith('./wallpapers/') ? '已启用内置高清摄影壁纸（可调节模糊与亮暗）' : '已启用自定义背景壁纸';
  } else {
    $('#bgWallpaper').style.backgroundImage = '';
    document.documentElement.classList.remove('has-wp');
    $('#wpClearBtn').hidden = true; $('#wpSliders').hidden = true;
    $('#wpStatus').textContent = '点击上方内置高清壁纸，或从相册选图';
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
  $('#mobBuiltinWpGrid').innerHTML = list.map(w => `
    <button type="button" class="pl-plaza-card" data-mwp="${esc(w.url)}" style="min-height:66px;padding:6px">
      <img src="${esc(w.url)}" alt="${esc(w.name)}" loading="lazy">
      <strong style="font-size:11px">${esc(w.name)}</strong>
    </button>`).join('');
  $$('#mobBuiltinWpGrid [data-mwp]').forEach(btn => {
    btn.style.outline = (btn.dataset.mwp === wpData) ? '2px solid var(--accent)' : 'none';
    btn.onclick = () => {
      wpData = btn.dataset.mwp;
      try { localStorage.setItem('attune_mob_wp', wpData); } catch {}
      syncWallpaper();
      toast(`已切换壁纸：${btn.textContent.trim()}`);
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

// ---------------- Adaptive Device Layout Engine (Phone / Tablet Split / Car Cockpit) ----------------
let layoutModePref = localStorage.getItem('attune_layout_mode') || 'auto';
if (!['auto', 'phone', 'tablet', 'car'].includes(layoutModePref)) layoutModePref = 'auto';
let carDeckTab = 'drive';
let carCockpitOpen = false;
let carClockTimer = null;
let carDriveCache = [];

function resolveEffectiveLayout() {
  if (layoutModePref === 'car') return 'car';
  if (layoutModePref === 'tablet') return 'tablet';
  if (layoutModePref === 'phone') return 'phone';
  return window.innerWidth >= 720 ? 'tablet' : 'phone';
}

function updateCarClock() {
  if (!$('#carClock')) return;
  const d = new Date();
  $('#carClock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function applyLayoutMode(announce = false) {
  const eff = resolveEffectiveLayout();
  document.documentElement.classList.toggle('layout-tablet', eff === 'tablet');
  document.documentElement.classList.toggle('layout-car', eff === 'car');
  $$('#layoutModeSeg [data-lmode]').forEach(b => b.classList.toggle('active', b.dataset.lmode === layoutModePref));
  const hints = {
    auto: `当前自动匹配为「${eff === 'tablet' ? '平板分栏' : '手机竖屏'}」布局（屏幕宽 ${window.innerWidth}px）；车机横屏可随时一键切换「车载大屏」。`,
    phone: '已锁定为手机紧凑单栏排版，底部导航更适合单手握持。',
    tablet: '已切换为平板分栏排版：左侧玻璃导航栏 + 多列歌单网格 + 播放页双栏同步歌词。',
    car: '已进入车载驾驶大屏：超大防误触按键 + 高对比度实时歌词 + 一键驾车歌单。',
  };
  if ($('#layoutModeHint')) $('#layoutModeHint').textContent = hints[layoutModePref] || hints.auto;

  const cockpit = $('#carCockpit');
  if (cockpit) {
    carCockpitOpen = (eff === 'car');
    cockpit.hidden = !carCockpitOpen;
    cockpit.setAttribute('aria-hidden', carCockpitOpen ? 'false' : 'true');
    if (carCockpitOpen) {
      updateCarClock();
      if (!carClockTimer) carClockTimer = setInterval(updateCarClock, 15000);
      syncCarDeck(carDeckTab);
      if (curTrack()) syncCarNowPlaying(curTrack());
    } else if (carClockTimer) {
      clearInterval(carClockTimer);
      carClockTimer = null;
    }
  }
  if (announce) toast({ auto: '已恢复自动适配形态', phone: '已切换为手机端排版', tablet: '已切换为平板分栏模式', car: '已进入车载驾驶大屏模式' }[layoutModePref]);
}

function setLayoutMode(mode, announce = true) {
  layoutModePref = mode;
  localStorage.setItem('attune_layout_mode', mode);
  applyLayoutMode(announce);
}
$$('#layoutModeSeg [data-lmode]').forEach(b => { b.onclick = () => setLayoutMode(b.dataset.lmode, true); });
if ($('#mobCarModeBtn')) $('#mobCarModeBtn').onclick = () => setLayoutMode('car', true);
if ($('#mobSearchCarBtn')) $('#mobSearchCarBtn').onclick = () => setLayoutMode('car', true);
if ($('#tbCarModeBtn')) $('#tbCarModeBtn').onclick = () => setLayoutMode('car', true);
if ($('#carExitBtn')) $('#carExitBtn').onclick = () => setLayoutMode('auto', true);
window.addEventListener('resize', () => { if (layoutModePref === 'auto') applyLayoutMode(false); });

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
      try { localStorage.setItem('attune_mob_wp', wpData); } catch {}
      syncWallpaper();
      toast('已应用手机相册壁纸');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});
$('#wpClearBtn').onclick = () => { wpData = ''; localStorage.removeItem('attune_mob_wp'); syncWallpaper(); toast('已清除自定义壁纸'); };
$('#wpBlurRange').oninput = () => { wpBlur = Number($('#wpBlurRange').value); localStorage.setItem('attune_mob_wp_blur', String(wpBlur)); syncWallpaper(); };
$('#wpDimRange').oninput = () => { wpDim = Number($('#wpDimRange').value); localStorage.setItem('attune_mob_wp_dim', String(wpDim)); syncWallpaper(); };

// ---------------- Horizontal Mobile Desktop Lyrics ----------------
let deskLrc = loadJSON('attune_mob_desklrc_v1', {
  enabled: false, doubleLine: true, locked: false, fontSize: 19, subScale: 82, lineSpacing: 5, color: '#66D9E8',
});
let deskLine1 = 'Attune · 知音';
let deskLine2 = '';

function saveDeskLrc() { saveJSON('attune_mob_desklrc_v1', deskLrc); }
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
        toast('请在系统设置中允许 Attune「显示在其他应用上层」后返回');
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
window.__attuneHandleBack = window.__lyraHandleBack = function () {
  if (carCockpitOpen) { setLayoutMode('auto', false); toast('已退出车载模式'); return true; }
  if ($('#mobAltSrcModal') && !$('#mobAltSrcModal').hidden) { $('#mobAltSrcModal').hidden = true; return true; }
  if ($('#mobPlayQualModal') && !$('#mobPlayQualModal').hidden) { $('#mobPlayQualModal').hidden = true; return true; }
  if ($('#mobDlQualModal') && !$('#mobDlQualModal').hidden) { $('#mobDlQualModal').hidden = true; return true; }
  if ($('#mobCoffeeModal') && !$('#mobCoffeeModal').hidden) { $('#mobCoffeeModal').hidden = true; return true; }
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

// ---------------- High-Speed Direct Native Download + Single-Track Quality Picker ----------------
let mobDlQuality = localStorage.getItem('attune_mob_dl_qual') || 'high';
let mobDlAskQuality = localStorage.getItem('attune_mob_dl_ask') !== 'false';
let pendingMobDl = null; // { track, btnEl }
const MOB_QUAL_LBL = { standard: '标准 128k', high: '极高 320k', lossless: '无损 FLAC', hires: 'Hi-Res 母带' };

function syncMobDlQualUI() {
  $$('#mobDlQualSeg button').forEach(b => b.classList.toggle('active', b.dataset.mdlq === mobDlQuality));
}
syncMobDlQualUI();
$$('#mobDlQualSeg button').forEach(b => {
  b.onclick = () => {
    mobDlQuality = b.dataset.mdlq;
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
    if (pct > 0 && pct < 100) {
      const spdStr = spd >= 1024 ? `${(spd / 1024).toFixed(1)} MB/s` : `${spd} KB/s`;
      toast(`高速下载中 ${pct}%${spd ? ' · ' + spdStr : ''}`);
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
    if (mobLoadedDlAlts.length) {
      const hasTier = mobLoadedDlAlts.some(a => !Array.isArray(a.availableTiers) || a.availableTiers.includes(q));
      b.classList.toggle('unavailable', !hasTier);
    } else {
      b.classList.remove('unavailable');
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
      const vtag = picked.versionTag || '正式原版';
      sumEl.textContent = `已选：${plat} · ${qTxt}（${vtag}）`;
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
  const metaEl = $('#mobDlSourcesMeta');
  if (!listEl || typeof E.findTrackAlternatives !== 'function') return;
  mobLoadedDlAlts = [];
  mobSelectedDlIdx = -1;
  mobManualRowLocked = false;
  if (metaEl) metaEl.textContent = '正在检索主流平台…';
  listEl.innerHTML = `<div class="top-sub" style="text-align:center;padding:10px">正在匹配 QQ / 网易云 / 酷狗 / 酷我正式原版…</div>`;
  renderMobDlSelectionUI();
  try {
    const alts = await E.findTrackAlternatives(t);
    if (seq !== mobDlPickSeq) return;
    mobLoadedDlAlts = alts || [];
    if (!mobLoadedDlAlts.length) {
      if (metaEl) metaEl.textContent = '自动优选原版';
      listEl.innerHTML = `<div class="top-sub" style="text-align:center;padding:10px">未发现额外分支版本，选好音质后点右下角「立即下载」即可</div>`;
      renderMobDlSelectionUI();
      return;
    }
    if (metaEl) metaEl.textContent = `共 ${mobLoadedDlAlts.length} 个正版音源（双击可秒下）`;
    autoPickBestMobAltForQual(mobSelectedDlQual);
    listEl.innerHTML = '';
    mobLoadedDlAlts.forEach((alt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mob-dl-src-item' + (idx === mobSelectedDlIdx ? ' selected' : '');
      const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || alt.source;
      const vtag = alt.versionTag || '正式原版';
      const subParts = [alt.album && alt.album !== '单曲' ? alt.album : '', alt.duration && alt.duration !== '—' ? alt.duration : '', vtag].filter(Boolean);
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
      let lastTap = 0;
      btn.onclick = () => {
        const now = Date.now();
        mobSelectedDlIdx = idx;
        mobManualRowLocked = true;
        renderMobDlSelectionUI();
        if (now - lastTap < 320 && $('#mobDlQualConfirmBtn')) {
          $('#mobDlQualConfirmBtn').click();
        }
        lastTap = now;
      };
      listEl.appendChild(btn);
    });
    renderMobDlSelectionUI();
  } catch {
    if (seq === mobDlPickSeq) {
      if (metaEl) metaEl.textContent = '支持直接下载';
      listEl.innerHTML = `<div class="top-sub" style="text-align:center;padding:10px">音源列表检索超时，选好上方音质后点「立即下载」即可</div>`;
    }
  }
}

function downloadMobileTrack(t, btnEl = null) {
  if (!t) return;
  const already = isDownloaded(t);
  if (!mobDlAskQuality && !already) {
    executeMobileDownload(t, btnEl, mobDlQuality, false);
    return;
  }
  pendingMobDl = { track: t, btnEl };
  mobSelectedDlQual = mobDlQuality;
  $('#mobDlQualTitle').textContent = already ? `替换本地版本 ·《${t.song_name}》` : `下载《${t.song_name}》`;
  if ($('#mobDlQualConfirmBtn')) $('#mobDlQualConfirmBtn').textContent = already ? '替换版本' : '立即下载';
  $('#mobDlRememberChk').checked = false;
  $('#mobDlQualModal').hidden = false;
  renderMobDlSelectionUI();
  loadMobDlSources(t, ++mobDlPickSeq);
}

if ($('#mobDlQualCancelBtn')) $('#mobDlQualCancelBtn').onclick = () => { $('#mobDlQualModal').hidden = true; pendingMobDl = null; };
if ($('#mobDlQualBg')) $('#mobDlQualBg').onclick = () => { $('#mobDlQualModal').hidden = true; pendingMobDl = null; };
$$('[data-pick-dlq]').forEach(btn => {
  btn.onclick = () => {
    mobSelectedDlQual = btn.dataset.pickDlq || 'high';
    if (!mobManualRowLocked) autoPickBestMobAltForQual(mobSelectedDlQual);
    renderMobDlSelectionUI();
  };
});
if ($('#mobDlQualConfirmBtn')) {
  $('#mobDlQualConfirmBtn').onclick = () => {
    const q = mobSelectedDlQual || mobDlQuality;
    if ($('#mobDlRememberChk') && $('#mobDlRememberChk').checked) {
      mobDlQuality = q; mobDlAskQuality = false;
      localStorage.setItem('attune_mob_dl_qual', mobDlQuality);
      localStorage.setItem('attune_mob_dl_ask', 'false');
      syncMobDlQualUI();
    }
    const target = pendingMobDl;
    const pickedAlt = (mobSelectedDlIdx >= 0 && mobLoadedDlAlts[mobSelectedDlIdx]) ? mobLoadedDlAlts[mobSelectedDlIdx] : null;
    $('#mobDlQualModal').hidden = true;
    pendingMobDl = null;
    if (pickedAlt) {
      executeMobileDownload(pickedAlt, target ? target.btnEl : null, q, true);
    } else if (target && target.track) {
      executeMobileDownload(target.track, target.btnEl, q, false);
    }
  };
}

async function executeMobileDownload(t, btnEl = null, quality = mobDlQuality, exactSource = false) {
  if (!t) return;
  if (btnEl) btnEl.classList.add('loading');
  toast(`正在极速下载《${t.song_name}》（${MOB_QUAL_LBL[quality] || '极高'}）…`);
  try {
    const stream = await E.resolvePlayable(t, { preferMp3: quality !== 'lossless' && quality !== 'hires', quality, exactSource });
    const ext = stream.ext || 'mp3';
    const safeTitle = `${t.song_name} - ${t.singers}`.replace(/[\\/:*?"<>|]/g, '_').trim();
    const filename = `${safeTitle}.${ext}`;
    let savedPath = `Downloads/Attune/${filename}`;
    if (Native && typeof Native.downloadTrack === 'function') {
      const res = await Native.downloadTrack({ url: stream.url, filename, title: t.song_name });
      if (!res || !res.ok) throw new Error((res && res.error) || '直连下载失败');
      if (res.path) savedPath = res.path;
      toast(`下载完成！《${t.song_name}》${stream.sourceLabel ? ' · ' + stream.sourceLabel : ''}${res.sizeMb ? ` (${res.sizeMb} MB)` : ''}`);
    } else {
      const a = document.createElement('a');
      a.href = stream.url; a.download = filename; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      toast(`已调起下载《${t.song_name}》`);
    }
    store.downloads = [
      { ...t, _resolvedSource: stream.sourceLabel || cleanMobSourceBadge(t), _alts: undefined, savedPath, savedAt: Date.now() },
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
  const srcBadge = cleanMobSourceBadge(t);
  li.innerHTML = `
    ${rankHtml}
    <div class="t-cov" style="--ph-grad:${grad}">${covHtml}</div>
    <div class="t-meta">
      <div class="t-name-row">
        <span class="t-name">${esc(t.song_name)}</span>
        ${t.lossless ? '<span class="badge-sq">无损</span>' : ''}
        ${srcBadge ? `<span class="badge-src">${esc(srcBadge)}</span>` : ''}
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
  if ($('#carFavBtn')) $('#carFavBtn').classList.toggle('on', isFav(cur));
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

// ---------------- Discover & Fixed-Grid Hot Charts ----------------
async function loadChart(id, force = false) {
  activeChart = id;
  $$('#chartTabs .seg-item').forEach(p => p.classList.toggle('active', p.dataset.chart === id));
  const meta = E.NETEASE_CHARTS[id] || E.NETEASE_CHARTS.hot;
  $('#chartTitle').textContent = meta.name;
  $('#chartDesc').textContent = meta.desc;

  if (!force && chartCache[id]) { renderChartTracks(chartCache[id]); return; }
  $('#chartList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在获取 ${esc(meta.name)}…</li>`;
  try {
    let tracks = [];
    if (id === 'taste' && E.buildPersonalizedTop100) {
      tracks = await E.buildPersonalizedTop100(favPlaylist().tracks || [], store.history || []);
    } else {
      const res = await E.fetchNetEasePlaylist(meta.id, 100);
      tracks = res.tracks || [];
    }
    chartCache[id] = tracks;
    if (activeChart === id) renderChartTracks(chartCache[id]);
  } catch {
    $('#chartList').innerHTML = `<li class="empty-box">榜单加载失败，请检查网络连接后点击「刷新」</li>`;
  }
}
function renderChartTracks(tracks) {
  const ul = $('#chartList');
  ul.innerHTML = '';
  if (!tracks.length) { ul.innerHTML = `<li class="empty-box">暂无榜单数据</li>`; return; }
  tracks.forEach((t, idx) => ul.appendChild(createRow(t, { showRank: true, onPlay: () => startQueue(tracks, idx) })));
}
$$('#chartTabs .seg-item').forEach(p => { p.onclick = () => loadChart(p.dataset.chart, false); });
$('#chartRefreshBtn').onclick = () => loadChart(activeChart, true);
$('#discoverPlayAllBtn').onclick = () => {
  const list = chartCache[activeChart] || [];
  if (list.length) startQueue(list, 0); else toast('榜单加载中，请稍候');
};

// ---------------- Search & Curated Popular Playlist Plaza ----------------
const QUICK_ARTISTS = ['周杰伦', '薛之谦', '林俊杰', '陈奕迅', '邓紫棋', '孙燕姿', '毛不易', '张杰', '纯音乐'];
$('#quickArtists').innerHTML = QUICK_ARTISTS.map(a => `<button type="button" class="tag-chip">${esc(a)}</button>`).join('');
$$('#quickArtists .tag-chip').forEach(b => {
  b.onclick = () => { $('#searchInput').value = b.textContent; $('#searchClearBtn').hidden = false; runSearch(); };
});

// ---------------- Editorial Scene Radios, Curated Plaza & Coffee Modal ----------------
const ICON_PLAY_MINI = `<svg class="sf-fill" viewBox="0 0 24 24" width="11" height="11"><polygon points="7,4.5 19.5,12 7,19.5"/></svg>`;

function renderSceneRadios() {
  const strip = $('#mobRadioStrip');
  if (!strip) return;
  strip.innerHTML = (E.SCENE_RADIOS || []).map((r, idx) => `
    <button type="button" class="radio-card" data-ridx="${idx}">
      <img src="${esc(r.cover)}" alt="" loading="lazy">
      <span class="radio-play-badge">${ICON_PLAY_MINI}</span>
      <strong>${esc(r.title)}</strong>
      <small>${esc(r.sub)}</small>
    </button>`).join('');
  strip.querySelectorAll('.radio-card').forEach(card => {
    card.onclick = () => startSceneRadio(E.SCENE_RADIOS[Number(card.dataset.ridx)]);
  });
}
renderSceneRadios();

async function startSceneRadio(radio) {
  if (!radio) return;
  toast(`正在开启「${radio.title}」场景电台…`);
  try {
    const tracks = await E.resolveCuratedPlaylist(radio);
    if (tracks.length) {
      startQueue(tracks, 0);
      return;
    }
    if (radio.neteaseId) {
      const res = await E.fetchNetEasePlaylist(radio.neteaseId, 30);
      if (res.tracks && res.tracks.length) { startQueue(res.tracks, 0); return; }
    }
    toast('电台暂时无法连接，请稍后重试');
  } catch {
    toast('电台加载失败，请检查网络');
  }
}

function renderCuratedCards(container, list) {
  if (!container) return;
  container.innerHTML = list.map(p => `
    <button type="button" class="pl-plaza-card" data-pid="${esc(p.id)}">
      <img src="${esc(p.cover)}" alt="" loading="lazy">
      <span class="pl-plaza-tag">${esc(p.tag || 'Attune 策展')}</span>
      <strong>${esc(p.title)}</strong>
      <small>${esc(p.sub)}</small>
    </button>`).join('');
  container.querySelectorAll('.pl-plaza-card').forEach(card => {
    const meta = (E.POPULAR_PLAYLISTS || []).find(x => x.id === card.dataset.pid);
    card.onclick = () => openPopularPlaylist(meta);
  });
}

function renderPopularPlaza() {
  const all = (E.getRankedCuratedPlaylists ? E.getRankedCuratedPlaylists() : E.POPULAR_PLAYLISTS) || [];
  renderCuratedCards($('#popPlaylistsGrid'), all);
  renderCuratedCards($('#discoverCuratedGrid'), all.slice(0, 4));
}
renderPopularPlaza();

let currentMobQuote = null;
async function loadMobQuote(refresh = false) {
  if (!E.fetchHourlyQuote) return;
  try {
    const q = await E.fetchHourlyQuote(refresh);
    if (!q) return;
    currentMobQuote = q;
    if ($('#mobQuoteZh')) $('#mobQuoteZh').textContent = q.zh || '';
    if ($('#mobQuoteEn')) $('#mobQuoteEn').textContent = q.en || '';
    if ($('#mobQuoteCat')) $('#mobQuoteCat').textContent = q.cat || '此刻一言';
    if ($('#mobQuoteCite')) $('#mobQuoteCite').textContent = `—— ${[q.author, q.source].filter(Boolean).join(' · ')}`;
  } catch {}
}
if ($('#mobQuoteNextBtn')) $('#mobQuoteNextBtn').onclick = () => loadMobQuote(true);
if ($('#mobQuotePlayBtn')) $('#mobQuotePlayBtn').onclick = () => {
  const kw = (currentMobQuote && currentMobQuote.mood) || (currentMobQuote && currentMobQuote.cat === '东方诗词' ? '高山流水 纯音乐' : '治愈 轻音乐');
  $('#searchInput').value = kw;
  $('#searchClearBtn').hidden = false;
  runSearch();
};
loadMobQuote(false);

// ---------------- Mobile Blind Box & Procedural Web Audio Ambient White Noise ----------------
const MOB_BB_SEEDS = {
  random: ['青花瓷 周杰伦', '富士山下 陈奕迅', '海阔天空 Beyond', '晴天 周杰伦', '红豆 方大同', '起风了 买辣椒也用券', '平凡之路 朴树', '夜曲 周杰伦'],
  midnight: ['消愁 毛不易', '斑马斑马 宋冬野', '成全 林宥嘉', '说谎 林宥嘉', '像我这样的人 毛不易', '安和桥 宋冬野'],
  canto: ['富士山下 陈奕迅', '海阔天空 Beyond', '千千阙歌 陈慧娴', '月半小夜曲 李克勤', '喜欢你 Beyond', '红日 李克勤'],
  focus: ['River Flows In You Yiruma', 'Kiss The Rain Yiruma', 'Summer 久石让', '高山流水 古琴', '城南花已开 三亩地', '卡农 钢琴'],
  drive: ['一路向北 周杰伦', '蓝莲花 许巍', '曾经的你 许巍', 'Blinding Lights The Weeknd', '夜空中最亮的星 逃跑计划', '光辉岁月 Beyond'],
};
let mobBbMood = 'random';
$$('#mobBbMoods [data-mbb]').forEach(btn => {
  btn.onclick = () => {
    mobBbMood = btn.dataset.mbb || 'random';
    $$('#mobBbMoods [data-mbb]').forEach(b => b.classList.toggle('active', b === btn));
    rollMobBlindBox();
  };
});
async function rollMobBlindBox() {
  const stage = $('#mobBbStage');
  const btn = $('#mobBbRollBtn');
  if (!stage) return;
  if (btn) { btn.disabled = true; btn.textContent = '拆盒中…'; }
  stage.innerHTML = `<span class="top-sub"><span class="spin"></span>正在寻觅知音曲目…</span>`;
  try {
    const pool = MOB_BB_SEEDS[mobBbMood] || MOB_BB_SEEDS.random;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const res = await E.unifiedSearch(pick, 'all');
    const tr = (res || []).find(t => !t.is_preview) || (res || [])[0];
    if (!tr) throw new Error('empty');
    stage.innerHTML = `
      <img class="mob-bb-cov" src="${esc(tr.cover_url || './icon.png')}" alt="" onerror="this.src='./icon.png'">
      <div class="mob-bb-info">
        <strong>${esc(tr.song_name)}</strong>
        <small>${esc(tr.singers)} · 知音盲盒</small>
      </div>
      <button type="button" class="btn-primary btn-xs" id="mobBbPlayBtn">播放</button>`;
    const pb = stage.querySelector('#mobBbPlayBtn');
    if (pb) pb.onclick = () => startQueue([tr], 0);
  } catch {
    stage.innerHTML = `<span class="top-sub">盲盒打盹了，再点一次试试</span>`;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '再拆一枚'; }
  }
}
if ($('#mobBbRollBtn')) $('#mobBbRollBtn').onclick = rollMobBlindBox;

const MobAmbient = (() => {
  let ctx = null;
  const active = {};
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function makeBuf(c, kind) {
    const sr = c.sampleRate || 44100;
    const len = sr * 3;
    const buf = c.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      const t = i / sr;
      if (kind === 'ocean' || kind === 'fire') {
        last = (last + 0.024 * w) / 1.024;
        const cr = (kind === 'fire' && Math.random() < 0.0005) ? ((Math.random() * 2 - 1) * 0.65) : 0;
        d[i] = Math.max(-1, Math.min(1, last * 3.8 + cr));
      } else if (kind === 'focus') {
        last = (last + 0.016 * w) / 1.016;
        d[i] = Math.max(-1, Math.min(1, last * 4.6 + Math.sin(2 * Math.PI * 138 * t) * 0.04));
      } else if (kind === 'night') {
        const pulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 2.2 * t)), 6);
        const trill = Math.sin(2 * Math.PI * 4180 * t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 25 * t));
        last = (last + 0.02 * w) / 1.02;
        d[i] = Math.max(-1, Math.min(1, trill * pulse * 0.22 + last * 1.4));
      } else if (kind === 'birds') {
        b0 = 0.996 * b0 + w * 0.04;
        const slot = t % 2.0;
        let chirp = 0;
        if (slot > 0.35 && slot < 0.56) {
          const p = (slot - 0.35) / 0.21;
          chirp = Math.sin(2 * Math.PI * (2200 + 900 * Math.sin(Math.PI * p)) * slot) * Math.sin(Math.PI * p) * 0.24;
        }
        d[i] = Math.max(-1, Math.min(1, b0 * 0.8 + chirp));
      } else if (kind === 'cafe') {
        b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
        const murmur = (b0 + b1 + b2) * (0.36 + 0.14 * Math.sin(2 * Math.PI * 0.5 * t));
        d[i] = Math.max(-1, Math.min(1, murmur));
      } else {
        b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
        d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.05) * 0.48));
      }
    }
    return buf;
  }
  function syncStop() { if ($('#mobAmbStopBtn')) $('#mobAmbStopBtn').hidden = Object.keys(active).length === 0; }
  function toggle(key) {
    const btn = document.querySelector(`[data-mamb="${key}"]`);
    if (active[key]) {
      try { active[key].src.stop(); } catch {}
      delete active[key];
      if (btn) btn.classList.remove('on');
      syncStop(); return;
    }
    const c = getCtx();
    const src = c.createBufferSource();
    src.buffer = makeBuf(c, key);
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = (key === 'rain' || key === 'cafe' || key === 'wind') ? 'bandpass' : ((key === 'birds' || key === 'night') ? 'highpass' : 'lowpass');
    flt.frequency.value = { rain: 1400, ocean: 460, fire: 680, wind: 620, birds: 280, night: 280, cafe: 700, focus: 340 }[key] || 700;
    const gain = c.createGain();
    gain.gain.value = 0.28;
    src.connect(flt); flt.connect(gain); gain.connect(c.destination);
    src.start();
    active[key] = { src, gain };
    if (btn) btn.classList.add('on');
    syncStop();
  }
  function stopAll() { Object.keys(active).forEach(k => toggle(k)); }
  return { toggle, stopAll };
})();
$$('#mobAmbGrid [data-mamb]').forEach(b => { b.onclick = () => MobAmbient.toggle(b.dataset.mamb); });
if ($('#mobAmbStopBtn')) $('#mobAmbStopBtn').onclick = () => MobAmbient.stopAll();
$$('#mobEraChips [data-mera]').forEach(b => {
  b.onclick = () => {
    const q = b.dataset.mera || '';
    if (!q) return;
    $('#searchInput').value = q;
    $('#searchClearBtn').hidden = false;
    runSearch(q);
  };
});

// Toggleable top coffee icon on mobile/tablet
function applyMobCoffeeVis(show) {
  const vis = show !== false;
  if ($('#mobSearchCoffeeBtn')) $('#mobSearchCoffeeBtn').hidden = !vis;
  if ($('#mobCoffeeBtn')) $('#mobCoffeeBtn').hidden = !vis;
  if ($('#mobShowCoffeeChk')) $('#mobShowCoffeeChk').checked = vis;
  if ($('#mobCoffeeToggleBtn')) $('#mobCoffeeToggleBtn').textContent = vis ? '隐藏顶部图标' : '显示顶部图标';
  localStorage.setItem('attune_mob_show_coffee', vis ? '1' : '0');
}
applyMobCoffeeVis(localStorage.getItem('attune_mob_show_coffee') !== '0');
if ($('#mobShowCoffeeChk')) {
  $('#mobShowCoffeeChk').onchange = () => {
    applyMobCoffeeVis($('#mobShowCoffeeChk').checked);
    toast($('#mobShowCoffeeChk').checked ? '已显示咖啡打赏图标' : '已隐藏顶部咖啡图标');
  };
}
if ($('#mobCoffeeToggleBtn')) {
  $('#mobCoffeeToggleBtn').onclick = () => {
    const next = localStorage.getItem('attune_mob_show_coffee') === '0';
    applyMobCoffeeVis(next);
    toast(next ? '已显示顶部咖啡打赏图标' : '已隐藏顶部咖啡图标（随时可在设置中恢复）');
  };
}

const MOB_PLAZA_CATS = ['全部精选', '华语', '经典老歌', '抖音热歌', '粤语', '欧美', '日韩ACG', '古风', 'R&B', '爵士', '纯音乐', '说唱电音', '民谣摇滚', '助眠白噪', '咖啡下午茶', '学习专注', '深夜治愈', '运动驾车'];
function renderMobPlazaCats() {
  const box = $('#mobPlazaCatChips');
  if (!box) return;
  box.innerHTML = MOB_PLAZA_CATS.map(c => `<button type="button" class="tag-chip${mobPlazaCat === c ? ' active' : ''}" data-mcat="${esc(c)}">${esc(c)}</button>`).join('');
  box.querySelectorAll('[data-mcat]').forEach(b => {
    b.onclick = () => { mobPlazaCat = b.dataset.mcat; renderMobPlazaCats(); loadMobilePublicPlaza(); };
  });
}
let mobPlazaPage = 1;
let mobPlazaItems = [];

async function loadMobilePublicPlaza(append = false) {
  const grid = $('#mobPublicPlazaGrid');
  const moreBtn = $('#mobPlazaMoreBtn');
  if (!grid || !E.browseMobilePlaza) return;
  if (!append) {
    mobPlazaPage = 1;
    mobPlazaItems = [];
    grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1;padding:18px 0"><span class="spin"></span>正在聚合全网公开歌单…</div>`;
    if (moreBtn) moreBtn.hidden = true;
  } else {
    mobPlazaPage += 1;
    if (moreBtn) { moreBtn.disabled = true; moreBtn.textContent = '加载中…'; }
  }
  const list = await E.browseMobilePlaza(mobPlazaPlatform, mobPlazaCat, mobPlazaPage);
  if (!append && !list.length) {
    grid.innerHTML = `<div class="empty-box" style="grid-column:1/-1;padding:14px 0">暂无相关歌单，换个分类试试</div>`;
    if (moreBtn) moreBtn.hidden = true;
    return;
  }
  const seen = new Set(mobPlazaItems.map(x => x.id));
  const fresh = list.filter(x => x && !seen.has(x.id));
  mobPlazaItems = append ? [...mobPlazaItems, ...fresh] : fresh;
  grid.innerHTML = mobPlazaItems.map((p, idx) => `
    <button type="button" class="pl-plaza-card" data-pubidx="${idx}">
      <img src="${esc(p.cover)}" alt="" loading="lazy">
      <span class="pl-plaza-tag">${esc(p.tag)}</span>
      <strong>${esc(p.title)}</strong>
      <small>${esc(p.sub)}</small>
    </button>`).join('');
  grid.querySelectorAll('[data-pubidx]').forEach(card => {
    const meta = mobPlazaItems[Number(card.dataset.pubidx)];
    card.onclick = () => openPopularPlaylist(meta, false);
  });
  if (moreBtn) {
    moreBtn.disabled = false;
    moreBtn.textContent = '加载更多全网歌单';
    moreBtn.hidden = fresh.length < 4;
  }
}
if ($('#mobPlazaMoreBtn')) $('#mobPlazaMoreBtn').onclick = () => loadMobilePublicPlaza(true);
$$('#mobPlazaPlatTabs [data-mp]').forEach(b => {
  b.onclick = () => {
    mobPlazaPlatform = b.dataset.mp || 'all';
    $$('#mobPlazaPlatTabs [data-mp]').forEach(x => x.classList.toggle('active', x === b));
    loadMobilePublicPlaza(false);
  };
});
renderMobPlazaCats();
loadMobilePublicPlaza(false);

if ($('#discoverMorePlazaBtn')) {
  $('#discoverMorePlazaBtn').onclick = () => {
    switchTab('search');
    showSearchExplore();
  };
}

// Prominent Coffee & Support Modal
if ($('#mobCoffeeBtn')) $('#mobCoffeeBtn').onclick = () => { $('#mobCoffeeModal').hidden = false; };
if ($('#mobSearchCoffeeBtn')) $('#mobSearchCoffeeBtn').onclick = () => { $('#mobCoffeeModal').hidden = false; };
if ($('#mobCoffeeCloseBtn')) $('#mobCoffeeCloseBtn').onclick = () => { $('#mobCoffeeModal').hidden = true; };
if ($('#mobCoffeeBg')) $('#mobCoffeeBg').onclick = () => { $('#mobCoffeeModal').hidden = true; };
if ($('#coffeeCheckUpdBtn')) $('#coffeeCheckUpdBtn').onclick = () => { $('#mobCoffeeModal').hidden = true; switchTab('settings'); checkMobileUpdates(true); };

const curatedCache = {};
const curatedManualSeeds = {};
let activeCuratedMeta = null;
async function openPopularPlaylist(meta, forceRefresh = false) {
  if (!meta) return;
  activeCuratedMeta = meta;
  const seed = forceRefresh ? ((curatedManualSeeds[meta.id] || 0) + 1) : (curatedManualSeeds[meta.id] || 0);
  curatedManualSeeds[meta.id] = seed;
  const cacheKey = `${meta.id}:${E.getCuratedTimeSlot ? E.getCuratedTimeSlot().slot : 0}:${seed}`;
  if ($('#plDetailRefreshBtn')) $('#plDetailRefreshBtn').hidden = !meta.queries;
  activePlazaData = { name: meta.title, tracks: [] };
  $('#plDetailTitle').textContent = meta.title;
  $('#plDetailSub').textContent = `${meta.sub} · 正在匹配高速无损音源…`;
  $('#plDetailList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在加载精选歌单…</li>`;
  $('#plDetailSheet').classList.add('open');
  $('#plDetailSheet').setAttribute('aria-hidden', 'false');
  try {
    let tracks = forceRefresh ? null : curatedCache[cacheKey];
    if (!tracks || !tracks.length) {
      if (meta.queries) {
        tracks = await E.resolveCuratedPlaylist(meta, seed);
      } else if (meta.platform === 'migu' && E.fetchMiguPlaylist) {
        tracks = ((await E.fetchMiguPlaylist(meta.rawId || String(meta.id).replace(/^mg:/, ''))).tracks) || [];
      } else if (meta.platform === 'deezer' && E.fetchDeezerPlaylist) {
        tracks = ((await E.fetchDeezerPlaylist(meta.rawId || String(meta.id).replace(/^dz:/, ''))).tracks) || [];
      } else {
        tracks = ((await E.fetchNetEasePlaylist(meta.id, 60)).tracks) || [];
      }
      if (tracks.length) curatedCache[cacheKey] = tracks;
    }
    activePlazaData = { name: meta.title, tracks };
    $('#plDetailSub').textContent = `${meta.periodBadge || '每4小时更新'} · 共 ${tracks.length} 首`;
    const ul = $('#plDetailList');
    ul.innerHTML = '';
    if (!tracks.length) {
      ul.innerHTML = `<li class="empty-box">歌单暂时为空</li>`;
      return;
    }
    tracks.forEach((t, idx) => ul.appendChild(createRow(t, { showRank: true, onPlay: () => startQueue(tracks, idx) })));
  } catch {
    $('#plDetailList').innerHTML = `<li class="empty-box">加载失败，请检查网络连接</li>`;
  }
}
if ($('#plDetailRefreshBtn')) $('#plDetailRefreshBtn').onclick = () => { if (activeCuratedMeta) openPopularPlaylist(activeCuratedMeta, true); };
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
  $('#searchCountTag').textContent = 'Attune: music that understands you.';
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

$$('#searchSourceTabs .seg-item').forEach(p => {
  p.onclick = () => {
    searchMode = p.dataset.src;
    $$('#searchSourceTabs .seg-item').forEach(x => x.classList.toggle('active', x === p));
    if ($('#searchInput').value.trim()) runSearch();
  };
});

function getVisibleSearch() { return showPreviews ? searchRaw : searchRaw.filter(t => !t.is_preview); }

function renderSearchList() {
  const pvCount = searchRaw.filter(t => t.is_preview).length;
  const pvBtn = $('#togglePreviewBtn');
  if (pvCount > 0) {
    pvBtn.hidden = false;
    pvBtn.textContent = showPreviews ? `隐藏 ${pvCount} 彩铃` : `折叠 ${pvCount} 彩铃`;
  } else { pvBtn.hidden = true; }
  const list = getVisibleSearch();
  $('#searchCountTag').textContent = `共 ${list.length} 首`;
  const ul = $('#searchList');
  ul.innerHTML = '';
  if (!list.length) { ul.innerHTML = `<li class="empty-box">未找到相关曲目，换个关键词或音源试试</li>`; return; }
  list.forEach((t, idx) => ul.appendChild(createRow(t, { onPlay: () => startQueue(list, idx) })));
}
$('#togglePreviewBtn').onclick = () => { showPreviews = !showPreviews; renderSearchList(); };
$('#searchPlayAllBtn').onclick = () => { const list = getVisibleSearch(); if (list.length) startQueue(list, 0); };

async function runSearch() {
  const q = $('#searchInput').value.trim();
  if (!q) { showSearchExplore(); return; }
  $('#searchInput').blur();
  store.searchHist = [q, ...store.searchHist.filter(x => x !== q)].slice(0, 12);
  saveStore(); renderSearchHistory();
  showPreviews = false;
  $('#searchExplore').hidden = true;
  $('#searchResultsArea').hidden = false;
  $('#searchList').innerHTML = `<li class="empty-box"><span class="spin"></span>正在跨平台搜索「${esc(q)}」…</li>`;
  try {
    searchRaw = await E.unifiedSearch(q, searchMode);
    if (searchRaw.length && !searchRaw.some(t => !t.is_preview)) showPreviews = true;
    renderSearchList();
  } catch {
    $('#searchList').innerHTML = `<li class="empty-box">搜索超时，请检查网络后重试</li>`;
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
    ? `共 ${tracks.length} 首 · 保存于手机「下载/Attune」`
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

// Real Glass Modal: All-Platform Playlist Importer
$('#openImportModalBtn').onclick = () => { $('#importPlModal').hidden = false; setTimeout(() => $('#importPlInput').focus(), 60); };
$('#importPlCancelBtn').onclick = () => { $('#importPlModal').hidden = true; };
$('#importPlBg').onclick = () => { $('#importPlModal').hidden = true; };
$('#importPlForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('#importPlInput').value.trim();
  if (!raw) { toast('请先粘贴歌单链接、ID 或曲目文本'); return; }
  $('#importPlBtn').disabled = true;
  $('#importPlBtn').textContent = '解析中…';
  try {
    const res = await E.importAnyPlaylist(raw);
    if (!res.tracks || !res.tracks.length) throw new Error('未解析到有效曲目');
    const id = 'pl_' + Date.now();
    store.playlists.push({ id, name: res.name || '导入歌单', system: false, tracks: res.tracks });
    saveStore();
    $('#importPlInput').value = '';
    $('#importPlModal').hidden = true;
    activeLibTab = 'playlists';
    openedCustomPlId = id;
    switchTab('library');
    toast(`已导入「${res.name}」共 ${res.tracks.length} 首`);
  } catch (err) {
    toast(err.message || '导入失败，请确认歌单为公开可见');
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
let playSpeed = Number(localStorage.getItem('attune_mob_spd') || 1) || 1;

function applySpeed(s) {
  playSpeed = s; audioDirect.playbackRate = s;
  localStorage.setItem('attune_mob_spd', String(s));
  $$('#speedBtns button').forEach(b => {
    const active = Number(b.dataset.spd) === s;
    b.style.background = active ? 'var(--accent)' : ''; b.style.color = active ? '#fff' : '';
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
  if (!reloadNow || !cur) { toast(`在线播放音质已设为：${MOB_PQ_LABELS[tier]}`); return; }
  const resumeAt = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
  const wasPlaying = !audioDirect.paused;
  toast(`正在切换为 ${MOB_PQ_LABELS[tier]} 音质…`);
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
    toast(`已切换至 ${stream.sourceLabel ? stream.sourceLabel + ' · ' : ''}${MOB_PQ_LABELS[stream.quality || tier]}`);
  } catch {
    toast('当前曲目暂不支持该档位，已保持原音质');
  }
}
syncMobPlayQualUI();
if ($('#npPlayQualBtn')) $('#npPlayQualBtn').onclick = () => { if ($('#mobPlayQualModal')) $('#mobPlayQualModal').hidden = false; };
if ($('#mobPlayQualBg')) $('#mobPlayQualBg').onclick = () => { $('#mobPlayQualModal').hidden = true; };
if ($('#mobPlayQualCancelBtn')) $('#mobPlayQualCancelBtn').onclick = () => { $('#mobPlayQualModal').hidden = true; };
$$('#mobPlayQualModal [data-pick-pq]').forEach(b => { b.onclick = () => setMobPlayQual(b.dataset.pickPq, true); });
$$('#mobPlayQualSeg [data-mpq]').forEach(b => { b.onclick = () => setMobPlayQual(b.dataset.mpq, true); });

// One-Click Audio Source Switcher Modal (Prevents Wrong-Song / Wrong-Edition Playback!)
let mobAltSrcSeq = 0;
async function openMobSwitchSourceModal() {
  const cur = curTrack();
  if (!cur) { toast('请先播放一首歌曲再切换音源'); return; }
  const modal = $('#mobAltSrcModal');
  const listEl = $('#mobAltSrcList');
  const titleEl = $('#mobAltSrcTitle');
  if (!modal || !listEl) return;
  if (titleEl) titleEl.textContent = `切换音源 · ${cur.song_name}`;
  listEl.innerHTML = `<div class="top-sub" style="text-align:center;padding:14px"><span class="spin"></span>正在检索 QQ音乐 / 网易云 / 酷狗 / 酷我正式原版…</div>`;
  modal.hidden = false;
  const seq = ++mobAltSrcSeq;
  try {
    const alts = await E.findTrackAlternatives(cur);
    if (seq !== mobAltSrcSeq) return;
    if (!alts || !alts.length) {
      listEl.innerHTML = `<div class="top-sub" style="text-align:center;padding:14px">暂未找到其他平台音源</div>`;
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
      const vtag = alt.versionTag || '正式原版';
      const subParts = [alt.album && alt.album !== '单曲' ? alt.album : '', alt.duration && alt.duration !== '—' ? alt.duration : '', vtag].filter(Boolean);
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
    if (seq === mobAltSrcSeq) listEl.innerHTML = `<div class="top-sub" style="text-align:center;padding:14px">检索超时，请稍后重试</div>`;
  }
}

async function switchMobileAudioSource(alt) {
  const cur = curTrack();
  if (!cur || !alt) return;
  if ($('#mobAltSrcModal')) $('#mobAltSrcModal').hidden = true;
  const plat = cleanMobSourceBadge(alt) || alt.sourceLabel || '新音源';
  const resumeAt = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
  toast(`正在切换至 ${plat} 音源…`);
  try {
    const stream = await E.resolvePlayable(alt, { quality: mobPlayQual, exactSource: true });
    cur._resolvedSource = stream.sourceLabel || plat;
    if (alt.qqMid) { cur.qqMid = alt.qqMid; cur.qqSongId = alt.qqSongId || cur.qqSongId; }
    if (alt.neteaseId) cur.neteaseId = alt.neteaseId;
    if (alt.kugouHash) { cur.kugouHash = alt.kugouHash; cur.kugou320Hash = alt.kugou320Hash; cur.kugouSqHash = alt.kugouSqHash; }
    if (alt.rid) cur.rid = alt.rid;
    if (!cur.cover_url && alt.cover_url) cur.cover_url = alt.cover_url;
    updateNowPlayingUI(cur);
    audioDirect.src = stream.url;
    audioDirect.playbackRate = playSpeed;
    audioDirect.addEventListener('loadedmetadata', () => {
      if (resumeAt > 1 && isFinite(audioDirect.duration) && Math.abs(audioDirect.duration - (cur.duration_sec || audioDirect.duration)) < 25 && resumeAt < audioDirect.duration - 2) {
        try { audioDirect.currentTime = resumeAt; } catch {}
      }
      audioDirect.play().catch(() => {});
    }, { once: true });
    loadLyrics(cur, playReq);
    toast(`已切换至 ${cur._resolvedSource}（${MOB_PQ_LABELS[stream.quality || mobPlayQual]}）`);
  } catch {
    toast(`${plat} 该版本暂不可播，请尝试列表中的其他平台音源`);
  }
}
if ($('#npSwitchSrcBtn')) $('#npSwitchSrcBtn').onclick = openMobSwitchSourceModal;
if ($('#carSwitchSrcBtn')) $('#carSwitchSrcBtn').onclick = openMobSwitchSourceModal;
if ($('#mobAltSrcBg')) $('#mobAltSrcBg').onclick = () => { $('#mobAltSrcModal').hidden = true; };
if ($('#mobAltSrcCloseBtn')) $('#mobAltSrcCloseBtn').onclick = () => { $('#mobAltSrcModal').hidden = true; };

function curTrack() { return (qIdx >= 0 && qIdx < queue.length) ? queue[qIdx] : null; }
function startQueue(list, idx) { queue = list.map(t => ({ ...t })); playAt(idx); }

async function playAt(idx) {
  if (idx < 0 || idx >= queue.length) return;
  qIdx = idx; lrcOffset = 0;
  mobTrackStartedAt = Date.now();
  const reqId = ++playReq;
  const t = queue[idx];
  audioDirect.pause();
  $('#mpSub').classList.remove('lyric');
  updateNowPlayingUI(t); syncRowHighlight(); renderQueueList();
  toast(`正在加载《${t.song_name}》…`);

  loadLyrics(t, reqId);
  if ($('#npSheet').classList.contains('open') && $('#npPaneComments').classList.contains('active')) loadComments(t);

  try {
    const stream = await E.resolvePlayable(t, { quality: mobPlayQual });
    if (reqId !== playReq) return;
    t._resolvedSource = stream.sourceLabel || cleanMobSourceBadge(t) || '在线';
    audioDirect.src = stream.url; audioDirect.playbackRate = playSpeed;
    await audioDirect.play();
    syncPlayButtons(true); notifyNativePlayback(t, true);
    store.history = [{ ...t, _alts: undefined }, ...store.history.filter(x => trackKey(x) !== trackKey(t))].slice(0, 100);
    saveStore(); updateMediaSession(t);
    updateNowPlayingUI(t);
  } catch {
    if (reqId !== playReq) return;
    toast(`《${t.song_name}》暂无法播放，自动尝试下一首`);
    if (queue.length > 1) setTimeout(() => playNext(true), 600);
  }
}

function notifyNativePlayback(t, playing) {
  if (!Native || typeof Native.updatePlayback !== 'function') return;
  const tr = t || curTrack();
  Native.updatePlayback({ title: tr ? tr.song_name : 'Attune · 知音', artist: tr ? tr.singers : '', playing: Boolean(playing) }).catch(() => {});
}

function syncCarNowPlaying(t) {
  if (!t) return;
  const srcTxt = t._resolvedSource || cleanMobSourceBadge(t);
  if ($('#carTitle')) $('#carTitle').textContent = t.song_name || 'Attune · 知音';
  if ($('#carArtist')) $('#carArtist').textContent = `${t.singers || ''}${srcTxt ? ' · ' + srcTxt : ''}${t.lossless ? ' · 无损' : ''}`;
  if ($('#carSwitchSrcBtn')) $('#carSwitchSrcBtn').textContent = srcTxt ? `音源:${srcTxt}` : '换源';
  if ($('#carLrc1')) $('#carLrc1').textContent = t.song_name || '';
  if ($('#carLrc2')) $('#carLrc2').textContent = t.singers || '';
  const covHTML = t.cover_url ? `<img src="${esc(t.cover_url)}">` : ICON_NOTE;
  if ($('#carCover')) $('#carCover').innerHTML = covHTML;
  if ($('#carBg')) $('#carBg').style.backgroundImage = t.cover_url ? `url("${t.cover_url}")` : '';
  if ($('#carDeskLrcBtn')) $('#carDeskLrcBtn').classList.toggle('on', deskLrc.enabled);
  const ck = trackKey(t);
  $$('#carTrackList .car-trow').forEach(r => r.classList.toggle('playing', r.dataset.tk === ck));
}

function updateNowPlayingUI(t) {
  const srcTxt = t._resolvedSource || cleanMobSourceBadge(t);
  $('#mpTitle').textContent = t.song_name;
  if (!$('#mpSub').classList.contains('lyric')) {
    $('#mpSub').textContent = `${t.singers}${srcTxt ? ' · ' + srcTxt : ''}`;
  }
  $('#npTitle').textContent = t.song_name;
  $('#npArtist').textContent = `${t.singers}${srcTxt ? ' · ' + srcTxt : ''}${t.lossless ? ' · 无损' : ''}`;
  if ($('#npSwitchSrcLbl')) $('#npSwitchSrcLbl').textContent = srcTxt || '换源';
  $('#npLrc1').textContent = t.song_name; $('#npLrc2').textContent = t.singers;
  deskLine1 = t.song_name; deskLine2 = t.singers;
  if (deskLrc.enabled) pushDeskLrcState();
  const covHTML = t.cover_url ? `<img src="${esc(t.cover_url)}">` : ICON_NOTE;
  $('#mpCov').innerHTML = covHTML; $('#npArtBox').innerHTML = covHTML;
  $('#npSheetBg').style.backgroundImage = t.cover_url ? `url("${t.cover_url}")` : '';
  syncCarNowPlaying(t);
  syncFavUI(); syncDlUI();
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
    $('#mpPlayBtn').innerHTML = p ? ICON_PAUSE_SM : ICON_PLAY_SM;
    $('#npPlayBtn').innerHTML = p ? ICON_PAUSE_LG : ICON_PLAY_LG;
    if ($('#carPlayBtn')) $('#carPlayBtn').innerHTML = p
      ? `<svg viewBox="0 0 24 24" width="34" height="34"><rect x="6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.5" fill="currentColor"/></svg>`
      : `<svg viewBox="0 0 24 24" width="34" height="34"><polygon points="7.5,4.5 20,12 7.5,19.5" fill="currentColor"/></svg>`;
    notifyNativePlayback(curTrack(), p);
  }
  $('#npArtBox').classList.toggle('spinning', p);
  if (p) startMobKaraokeLoop();
}
function togglePlayPause() {
  if (!curTrack()) { const list = chartCache[activeChart] || []; if (list.length) startQueue(list, 0); return; }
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
      title: t.song_name, artist: t.singers, album: t.album || 'Attune',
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
$('#npShuffleBtn').onclick = () => {
  shuffleOn = !shuffleOn;
  $('#npShuffleBtn').classList.toggle('on', shuffleOn);
  if ($('#carShuffleBtn')) $('#carShuffleBtn').classList.toggle('on', shuffleOn);
  toast(shuffleOn ? '随机播放：开' : '随机播放：关');
};
$('#npRepeatBtn').onclick = () => {
  const order = ['all', 'one', 'off'];
  repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
  $('#npRepeatBtn').classList.toggle('on', repeatMode !== 'off');
  toast(`循环模式：${{ all: '列表循环', one: '单曲循环', off: '顺序播放' }[repeatMode]}`);
};

// Car Cockpit Controls & Quick Driving Deck
async function syncCarDeck(deck) {
  carDeckTab = deck || 'drive';
  $$('#carDeckTabs [data-cdeck]').forEach(b => b.classList.toggle('active', b.dataset.cdeck === carDeckTab));
  const ul = $('#carTrackList');
  if (!ul) return;
  let tracks = [];
  if (carDeckTab === 'fav') {
    tracks = favPlaylist().tracks || [];
  } else if (carDeckTab === 'queue') {
    tracks = queue || [];
  } else if (carDeckTab === 'hot' || carDeckTab === 'taste') {
    if (chartCache[carDeckTab] && chartCache[carDeckTab].length) {
      tracks = chartCache[carDeckTab];
    } else {
      ul.innerHTML = `<li class="empty-box"><span class="spin"></span>加载中…</li>`;
      await loadChart(carDeckTab, false);
      tracks = chartCache[carDeckTab] || [];
    }
  } else {
    if (carDriveCache.length) {
      tracks = carDriveCache;
    } else {
      ul.innerHTML = `<li class="empty-box"><span class="spin"></span>正在准备驾车兜风歌单…</li>`;
      const driveMeta = (E.POPULAR_PLAYLISTS || []).find(p => p.id === 'attune_midnight_drive') || (E.POPULAR_PLAYLISTS || [])[0];
      try {
        tracks = driveMeta ? await E.resolveCuratedPlaylist(driveMeta) : [];
        carDriveCache = tracks;
      } catch { tracks = chartCache.hot || []; }
    }
  }
  if (!tracks.length) {
    ul.innerHTML = `<li class="empty-box">暂无曲目，请切换其他车载频道</li>`;
    return;
  }
  const ck = curTrack() ? trackKey(curTrack()) : '';
  ul.innerHTML = tracks.map((t, i) => `
    <li class="car-trow${ck && trackKey(t) === ck ? ' playing' : ''}" data-cidx="${i}" data-tk="${esc(trackKey(t))}">
      <img src="${esc(t.cover_url || './icon.png')}" alt="" loading="lazy" onerror="this.src='./icon.png'">
      <div class="car-trow-meta">
        <strong>${esc(t.song_name)}</strong>
        <small>${esc(t.singers)}${t.lossless ? ' · 无损' : ''}</small>
      </div>
    </li>`).join('');
  ul.querySelectorAll('.car-trow').forEach(li => {
    li.onclick = () => {
      const idx = Number(li.dataset.cidx);
      if (carDeckTab === 'queue') playAt(idx);
      else startQueue(tracks, idx);
    };
  });
}
$$('#carDeckTabs [data-cdeck]').forEach(b => { b.onclick = () => syncCarDeck(b.dataset.cdeck); });
if ($('#carPlayBtn')) $('#carPlayBtn').onclick = togglePlayPause;
if ($('#carPrevBtn')) $('#carPrevBtn').onclick = playPrev;
if ($('#carNextBtn')) $('#carNextBtn').onclick = () => playNext(false);
if ($('#carFavBtn')) $('#carFavBtn').onclick = () => toggleFavorite(curTrack());
if ($('#carShuffleBtn')) $('#carShuffleBtn').onclick = () => $('#npShuffleBtn').click();
if ($('#carQualBtn')) $('#carQualBtn').onclick = () => { if ($('#mobPlayQualModal')) $('#mobPlayQualModal').hidden = false; };
if ($('#carDeskLrcBtn')) $('#carDeskLrcBtn').onclick = async () => { await toggleMobileDeskLrc(); $('#carDeskLrcBtn').classList.toggle('on', deskLrc.enabled); };
if ($('#carSeek')) {
  $('#carSeek').addEventListener('input', () => { seeking = true; if (isFinite(activeAudio.duration) && $('#carCurTime')) $('#carCurTime').textContent = E.fmtSec((Number($('#carSeek').value) / 1000) * activeAudio.duration); });
  $('#carSeek').addEventListener('change', () => { if (isFinite(activeAudio.duration)) activeAudio.currentTime = (Number($('#carSeek').value) / 1000) * activeAudio.duration; seeking = false; });
}
if ($('#carSwipeArea')) {
  let csx = 0, csy = 0;
  $('#carSwipeArea').addEventListener('touchstart', (e) => { if (e.touches.length === 1) { csx = e.touches[0].clientX; csy = e.touches[0].clientY; } }, { passive: true });
  $('#carSwipeArea').addEventListener('touchend', (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - csx, dy = e.changedTouches[0].clientY - csy;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) { if (dx < 0) playNext(false); else playPrev(); }
  }, { passive: true });
}

let seeking = false;
audioDirect.addEventListener('play', () => syncPlayButtons(true));
audioDirect.addEventListener('playing', () => syncPlayButtons(true));
audioDirect.addEventListener('pause', () => syncPlayButtons(false));
audioDirect.addEventListener('ended', () => { syncPlayButtons(false); playNext(true); });
audioDirect.addEventListener('loadedmetadata', () => {
  const d = audioDirect.duration;
  $('#npDurTime').textContent = E.fmtSec(d);
  if ($('#carDurTime')) $('#carDurTime').textContent = E.fmtSec(d);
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
  if (!seeking) {
    const val = d ? String(Math.round((c / d) * 1000)) : '0';
    $('#npCurTime').textContent = E.fmtSec(c); $('#npSeek').value = val;
    if ($('#carCurTime')) $('#carCurTime').textContent = E.fmtSec(c);
    if ($('#carSeek')) $('#carSeek').value = val;
  }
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
  if (mode === 'comments') {
    if (mobCmtPlat === 'mine' && curTrack()) mobCmtPlat = 'all';
    if (curTrack()) loadComments(curTrack());
    else renderMobComments(null);
  }
}
$('#mpCov').onclick = () => openSheet('disc');
$('#mpOpenArea').onclick = () => openSheet('disc');
$('#npCloseBtn').onclick = closeSheet;
$$('#npSeg button').forEach(b => { b.onclick = () => switchNpTab(b.dataset.nptab); });
$('#npLiveLrc').onclick = () => switchNpTab('lyrics');
$('#npArtBox').classList.toggle('vinyl', vinylMode);
$('#npArtBox').onclick = () => { vinylMode = !vinylMode; localStorage.setItem('attune_mob_vinyl', vinylMode ? '1' : '0'); $('#npArtBox').classList.toggle('vinyl', vinylMode); toast(vinylMode ? '黑胶唱片样式' : '大专辑封面样式'); };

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

function applyLrcSize() { lrcSize = Math.min(28, Math.max(14, lrcSize)); document.documentElement.style.setProperty('--lrc-size', `${lrcSize}px`); localStorage.setItem('attune_mob_lrc_size', String(lrcSize)); }
applyLrcSize();
$('#lrcSizeDown').onclick = () => { lrcSize -= 2; applyLrcSize(); };
$('#lrcSizeUp').onclick = () => { lrcSize += 2; applyLrcSize(); };
$('#lrcOffsetMin').onclick = () => { lrcOffset = Math.round((lrcOffset - 0.5) * 10) / 10; toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`); };
$('#lrcOffsetPls').onclick = () => { lrcOffset = Math.round((lrcOffset + 0.5) * 10) / 10; toast(`歌词时间轴 ${lrcOffset >= 0 ? '+' : ''}${lrcOffset}s`); };

async function loadLyrics(track, reqId) {
  lrcLines = []; lrcActive = -1;
  $('#npLrcScroll').innerHTML = `<div class="empty-box"><span class="spin"></span>加载歌词…</div>`;
  const res = await E.fetchNetEaseLyrics(track).catch(() => ({ lrc: '', tlyric: '' }));
  if (reqId !== playReq) return;
  if (res.neteaseId && !track.neteaseId) track.neteaseId = res.neteaseId;
  lrcLines = E.parseLRC(res.lrc, res.tlyric);
  const box = $('#npLrcScroll');
  if (!lrcLines.length) { box.innerHTML = `<div class="empty-box">暂无同步歌词</div>`; return; }
  box.innerHTML = '';
  let lastLrcTapIdx = -1, lastLrcTapTs = 0;
  lrcLines.forEach((l, i) => {
    const d = document.createElement('div');
    d.className = 'np-lrc-line'; d.dataset.i = i;
    d.innerHTML = `<span class="ml-txt">${esc(l.text)}</span>` + (l.sub ? `<span class="sub">${esc(l.sub)}</span>` : '');
    // Require DOUBLE-TAP on a lyric line to seek (single tap never jumps!)
    d.onclick = () => {
      const now = Date.now();
      if (lastLrcTapIdx === i && (now - lastLrcTapTs) < 360) {
        lastLrcTapIdx = -1;
        lastLrcTapTs = 0;
        if (isFinite(activeAudio.duration)) {
          activeAudio.currentTime = Math.max(0, l.t - lrcOffset);
          toast('已跳转至该句歌词');
        }
      } else {
        lastLrcTapIdx = i;
        lastLrcTapTs = now;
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
    if ($('#carLrc1')) $('#carLrc1').textContent = l1;
    if ($('#carLrc2')) $('#carLrc2').textContent = l2;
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

let mobCmtData = null;
let mobCmtPlat = 'all';
let mobCmtLikes = new Set(loadJSON('attune_mob_cmt_likes', []));
let mobUserCmts = loadJSON('attune_mob_user_cmts', {});
let mobMyJournal = loadJSON('attune_mob_my_journal_v1', null);
if (!Array.isArray(mobMyJournal)) {
  mobMyJournal = [];
  for (const [k, list] of Object.entries(mobUserCmts || {})) {
    const [sn, sg] = String(k).split('::');
    for (const c of (Array.isArray(list) ? list : [])) {
      mobMyJournal.push({
        id: c.id || `mine:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
        song_name: c.song_name || sn || '未知歌曲',
        singers: c.singers || sg || '',
        cover_url: c.cover_url || '',
        content: c.content || '',
        timeStr: c.timeStr || '',
        listenSummary: c.listenSummary || (c.timeStr ? `${c.timeStr} 听歌时写下` : '本地听歌记录'),
        ts: c.ts || Date.now(),
        trackSnapshot: c.trackSnapshot || { song_name: c.song_name || sn || '', singers: c.singers || sg || '' },
      });
    }
  }
  saveJSON('attune_mob_my_journal_v1', mobMyJournal);
}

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
  if (h < 5) return '深夜';
  if (h < 9) return '清晨';
  if (h < 12) return '上午';
  if (h < 17) return '午后';
  if (h < 20) return '傍晚';
  return '夜晚';
}
function mobFmtDateTime(d, withSec = false) {
  const p = (n) => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  return withSec ? `${base}:${p(d.getSeconds())}` : base;
}

function renderMobComments(track) {
  const box = $('#npCmtList');
  if (!box) return;
  $$('#npCmtPlats [data-mcplat]').forEach(b => b.classList.toggle('active', b.dataset.mcplat === mobCmtPlat));
  if ($('#mobCmtTabMine')) {
    $('#mobCmtTabMine').textContent = mobMyJournal.length > 0 ? `我的评论 ${mobMyJournal.length}` : '我的评论';
  }

  // Independent "My Comments" Journal (click any card to jump & play that song!)
  if (mobCmtPlat === 'mine') {
    $('#npCmtMeta').textContent = `我的评论手札 · 共 ${mobMyJournal.length} 条（点击即刻跳转播放）`;
    if (!mobMyJournal.length) {
      box.innerHTML = `<div class="empty-box">还没有写下过个人听歌评论。<br>听歌时在下方写下感悟，会自动记录评论时间与听歌时刻，点此随时跳回那首歌。</div>`;
      return;
    }
    const curK = curTrack() ? trackKey(curTrack()) : '';
    box.innerHTML = mobMyJournal.map((c, idx) => {
      const ck = `${c.song_name || ''}::${c.singers || ''}`;
      const isNow = Boolean(curK && curK === ck);
      return `
        <article class="m-cmt is-mine" data-mjournal="${idx}">
          <div class="m-mine-song">
            <img src="${esc(c.cover_url || './icon.png')}" alt="" loading="lazy" onerror="this.src='./icon.png'">
            <div class="m-mine-song-txt">
              <strong>《${esc(c.song_name)}》</strong>
              <small>${esc(c.singers || '未知艺人')}</small>
            </div>
            <span class="m-mine-jump">${isNow ? '正在播放' : '播放此曲'}</span>
            <button type="button" class="m-cmt-del" data-mdel="${esc(c.id)}">删</button>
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
        const qHit = queue.findIndex(x => trackKey(x) === trackKey(snap));
        if (qHit >= 0) playAt(qHit);
        else startQueue([snap], 0);
        toast(`已跳转播放《${item.song_name}》`);
      };
    });
    box.querySelectorAll('[data-mdel]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const cid = btn.dataset.mdel;
        mobMyJournal = mobMyJournal.filter(x => x.id !== cid);
        saveMobMyJournal();
        renderMobComments(track);
        toast('已删除该条我的评论');
      };
    });
    return;
  }

  if (!track) {
    box.innerHTML = `<div class="empty-box">播放任意歌曲即可查看全网网友热评，或点击「我的评论」回看你的听歌记录</div>`;
    return;
  }

  // Strict Daily Separation: online tabs ('all' / 'netease' / 'qq') ONLY display online netizens' comments!
  const data = mobCmtData || { total: 0, hot: [], latest: [], by_platform: {} };
  let hot = [], latest = [];
  if (mobCmtPlat === 'all') {
    hot = data.hot || [];
    latest = data.latest || [];
    $('#npCmtMeta').textContent = `全网热评 · 共 ${(data.total || 0).toLocaleString()} 条`;
  } else {
    const bucket = (data.by_platform && data.by_platform[mobCmtPlat]) || {};
    hot = bucket.hot || [];
    latest = bucket.latest || [];
    $('#npCmtMeta').textContent = `${bucket.platform_label || mobCmtPlat} · 共 ${(bucket.total || 0).toLocaleString()} 条`;
  }

  const render = (c, showPlat) => {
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
          <button type="button" class="m-cmt-like-btn${liked ? ' liked' : ''}" data-mlike="${esc(cid)}" data-mbase="${Number(c.liked || 0)}">♥ <span>${cntTxt}</span></button>
        </div>
        <div class="m-cmt-body">${esc(c.content)}</div>
        ${c.replied ? `<div class="m-cmt-reply">@${esc(c.replied.user)}：${esc(c.replied.content)}</div>` : ''}
      </article>`;
  };

  let html = '';
  if (hot.length) html += `<div class="top-sub" style="padding:4px 4px 2px;color:var(--accent);font-weight:600">精选高赞热评 (${hot.length})</div>` + hot.map(c => render(c, mobCmtPlat === 'all')).join('');
  if (latest.length) html += `<div class="top-sub" style="padding:8px 4px 2px;color:var(--accent);font-weight:600">最新评论 (${latest.length})</div>` + latest.map(c => render(c, mobCmtPlat === 'all')).join('');
  if (!html) html = `<div class="empty-box">暂未匹配到网友评论，可在下方写下感悟归入「我的评论」</div>`;
  box.innerHTML = html;

  box.querySelectorAll('[data-mlike]').forEach(btn => {
    btn.onclick = () => {
      const cid = btn.dataset.mlike;
      const base = Number(btn.dataset.mbase || 0);
      const will = !mobCmtLikes.has(cid);
      if (will) mobCmtLikes.add(cid); else mobCmtLikes.delete(cid);
      saveMobCmtLikes();
      btn.classList.toggle('liked', will);
      const sp = btn.querySelector('span');
      const nv = base + (will ? 1 : 0);
      if (sp) sp.textContent = nv >= 10000 ? `${(nv / 10000).toFixed(1)}万` : String(nv);
    };
  });
}

$$('#npCmtPlats [data-mcplat]').forEach(btn => {
  btn.onclick = () => {
    mobCmtPlat = btn.dataset.mcplat || 'all';
    renderMobComments(curTrack());
  };
});

if ($('#npCmtComposerForm')) {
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
    const listenSummary = `${mobFmtDateTime(startD, false).slice(0, 10)} ${mobPeriodLabel(startD)} ${mobFmtDateTime(startD, false).slice(11)}${posTxt}`;
    const item = {
      id: `mine:${Date.now()}`,
      song_name: t.song_name,
      singers: t.singers || '',
      cover_url: t.cover_url || '',
      content: txt,
      timeStr: mobFmtDateTime(nowD, true),
      listenSummary,
      ts: Date.now(),
      trackSnapshot: { ...t, _alts: undefined },
    };
    mobMyJournal = [item, ...mobMyJournal].slice(0, 300);
    saveMobMyJournal();
    if (mobCmtPlat === 'mine') renderMobComments(t);
    toast('已记入「我的评论」（评论时间与听歌时刻已保存）');
  });
}

async function loadComments(track, force = false) {
  if (!track) return;
  const key = trackKey(track);
  const stayMine = mobCmtPlat === 'mine';
  if (stayMine) renderMobComments(track);
  if (!force && key === lastCmtKey && mobCmtData && $('#npCmtList').children.length > 0) {
    if (!stayMine) renderMobComments(track);
    return;
  }
  lastCmtKey = key;
  if (!stayMine) {
    mobCmtPlat = 'all';
    $('#npCmtMeta').textContent = `全网热评 · ${track.song_name}`;
    $('#npCmtList').innerHTML = `<div class="empty-box"><span class="spin"></span>正在聚合网易云与 QQ 音乐热评…</div>`;
  }
  const res = typeof E.fetchAllComments === 'function'
    ? await E.fetchAllComments(track)
    : await E.fetchNetEaseComments(track);
  if (key !== lastCmtKey) return;
  mobCmtData = res;
  renderMobComments(track);
}
$('#npCmtReload').onclick = () => {
  if (mobCmtPlat === 'mine') { renderMobComments(curTrack()); toast('已刷新我的评论'); return; }
  if (curTrack()) loadComments(curTrack(), true);
};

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

$('#lanUrlInp').value = localStorage.getItem('attune_mob_lan_url') || '';
$('#davUrlInp').value = localStorage.getItem('attune_mob_dav_url') || '';
$('#davUserInp').value = localStorage.getItem('attune_mob_dav_user') || '';
$('#davPassInp').value = localStorage.getItem('attune_mob_dav_pass') || '';
$('#gistTokenInp').value = localStorage.getItem('attune_mob_gist_token') || '';
$('#gistIdInp').value = localStorage.getItem('attune_mob_gist_id') || '';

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
    syncMobMyJournalTabUI();
  }
  saveStore(); syncFavUI();
  $('#syncNote').textContent = `${label}成功！共 ${store.playlists.length} 个歌单、${favPlaylist().tracks.length} 首喜欢、${mobMyJournal.length} 条我的评论。`;
  toast(`${label}成功`);
}

if ($('#autoScanLanBtn')) {
  $('#autoScanLanBtn').onclick = async () => {
    const btn = $('#autoScanLanBtn');
    btn.disabled = true;
    $('#syncNote').textContent = '正在扫描当前 Wi-Fi 局域网内的电脑端 Attune…';
    try {
      const hit = await E.discoverLanDesktop($('#lanUrlInp').value.trim());
      if (hit && hit.baseUrl) {
        $('#lanUrlInp').value = hit.baseUrl;
        localStorage.setItem('attune_mob_lan_url', hit.baseUrl);
        const res = await E.syncWithLan({ lanUrl: hit.baseUrl, localPayload: buildLocalSyncPayload() });
        applyMergedSync(res.merged, '自动发现电脑并同步');
      } else {
        $('#syncNote').textContent = '未自动扫到电脑端，请输入电脑「跨端同步」页显示的快连短码（如 1.8）或完整地址。';
        toast('未扫到电脑，请输入快连短码');
      }
    } catch (err) {
      $('#syncNote').textContent = err.message || '自动扫描失败，请手动输入电脑局域网地址';
    } finally { btn.disabled = false; }
  };
}

if ($('#handoffPullBtn')) {
  $('#handoffPullBtn').onclick = async () => {
    const raw = $('#lanUrlInp').value.trim();
    if (!raw) { toast('请先点击「自动发现」或填入电脑快连短码'); return; }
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
      startQueue([tr], 0);
      const pos = Number(ho.position_sec || 0);
      if (pos > 2) {
        audioDirect.addEventListener('loadedmetadata', () => {
          if (isFinite(audioDirect.duration) && pos < audioDirect.duration - 1) {
            try { audioDirect.currentTime = pos; } catch {}
          }
        }, { once: true });
      }
      toast(`已接力电脑播放：《${tr.song_name}》`);
    } catch (err) {
      toast(err.message || '接力失败，请确认电脑端正在播放歌曲');
    }
  };
}

if ($('#handoffPushBtn')) {
  $('#handoffPushBtn').onclick = async () => {
    const raw = $('#lanUrlInp').value.trim();
    if (!raw) { toast('请先点击「自动发现」或填入电脑快连短码'); return; }
    const cur = curTrack();
    if (!cur || !cur.song_name) { toast('手机端当前没有正在播放的歌曲'); return; }
    try {
      const pos = isFinite(audioDirect.currentTime) ? audioDirect.currentTime : 0;
      const res = await E.handoffPushToDesktop({ lanUrl: raw, track: cur, positionSec: pos });
      localStorage.setItem('attune_mob_lan_url', res.baseUrl);
      $('#lanUrlInp').value = res.baseUrl;
      toast(`已推送《${cur.song_name}》到电脑续播`);
    } catch (err) {
      toast(err.message || '推送失败，请确认电脑与手机在同一 Wi-Fi');
    }
  };
}

$('#syncLanForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const lanUrl = $('#lanUrlInp').value.trim();
  if (!lanUrl) { toast('请先填入电脑快连短码或点击「自动发现」'); return; }
  $('#syncLanBtn').disabled = true;
  $('#syncNote').textContent = '正在连接同一 Wi-Fi 下的电脑端 Attune…';
  try {
    const res = await E.syncWithLan({ lanUrl, localPayload: buildLocalSyncPayload() });
    if (res.baseUrl) {
      $('#lanUrlInp').value = res.baseUrl;
      localStorage.setItem('attune_mob_lan_url', res.baseUrl);
    }
    applyMergedSync(res.merged, '局域网闪连同步');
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
  localStorage.setItem('attune_mob_dav_url', url);
  localStorage.setItem('attune_mob_dav_user', username);
  localStorage.setItem('attune_mob_dav_pass', password);
  $('#syncDavBtn').disabled = true;
  $('#syncNote').textContent = '正在通过 WebDAV 双向同步…';
  try {
    const res = await E.syncWithWebDav({ url, username, password, localPayload: buildLocalSyncPayload() });
    applyMergedSync(res.merged, 'WebDAV 同步');
  } catch (err) {
    $('#syncNote').textContent = err.message || 'WebDAV 同步失败，请检查地址与专用应用密码。';
    toast('WebDAV 同步失败');
  } finally { $('#syncDavBtn').disabled = false; }
});

$('#syncForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = $('#gistTokenInp').value.trim(), gistId = $('#gistIdInp').value.trim();
  if (!token) { toast('请先填入 GitHub Token (gist 权限)'); return; }
  localStorage.setItem('attune_mob_gist_token', token);
  $('#syncNowBtn').disabled = true; $('#syncNote').textContent = '正在双向合并同步…';
  try {
    const res = await E.syncWithGist({ token, gistId, localPayload: buildLocalSyncPayload() });
    if (res.gistId) { $('#gistIdInp').value = res.gistId; localStorage.setItem('attune_mob_gist_id', res.gistId); }
    applyMergedSync(res.merged, 'GitHub 云同步');
  } catch {
    $('#syncNote').textContent = '同步失败，请检查 Token 是否勾选 gist 权限。';
    toast('云同步失败');
  } finally { $('#syncNowBtn').disabled = false; }
});

// Local JSON Backup Export / Restore
$('#mobExportJsonBtn').onclick = () => {
  const payload = JSON.stringify({ updated_at: Date.now(), playlists: store.playlists, history: store.history, user_comments: mobMyJournal }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'attune-backup.json';
  document.body.appendChild(a); a.click(); a.remove();
  toast('已导出歌单备份文件 attune-backup.json');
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
      const snooze = loadJSON('attune_mob_upd_snooze', {});
      const snoozed = !manual && snooze.ver === info.latestVersion && (Date.now() - (snooze.ts || 0) < 6 * 3600 * 1000);
      if (!snoozed) {
        $('#mobUpdateTitle').textContent = `Attune · 知音 v${info.latestVersion} 已发布`;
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
$('#mobUpdateDismissBtn').onclick = () => { $('#mobUpdateBanner').hidden = true; saveJSON('attune_mob_upd_snooze', { ver: latestUpdateVer, ts: Date.now() }); };

// ---------------- Boot Immediately (Default Home: Search + Adaptive Layout!) ----------------
applyLayoutMode(false);
loadChart('hot', false);
renderSearchHistory();
if (deskLrc.enabled) pushDeskLrcState();
setTimeout(() => checkMobileUpdates(false), 3500);
