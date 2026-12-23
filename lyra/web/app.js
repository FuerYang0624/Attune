'use strict';

/* ------------------------------------------------------------------ */
/* SF Symbols-style inline SVG icon library (zero emojis!)             */
/* ------------------------------------------------------------------ */
const SVG = {
  play:       `<svg class="sf-fill" viewBox="0 0 24 24" width="14" height="14"><polygon points="6,4 20,12 6,20"/></svg>`,
  playLg:     `<svg class="sf-fill" viewBox="0 0 24 24" width="16" height="16"><polygon points="6,4 20,12 6,20"/></svg>`,
  playMain:   `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="7.5,4.5 20,12 7.5,19.5" fill="currentColor"/></svg>`,
  pauseMain:  `<svg viewBox="0 0 24 24" width="18" height="18"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4" fill="currentColor"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" fill="currentColor"/></svg>`,
  miniWin:    `<svg class="sf" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><rect x="11" y="11" width="7" height="6" rx="1.2" fill="currentColor" stroke="none"/></svg>`,
  splitPane:  `<svg class="sf" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 12h18M7 8h6M7 16h9"/></svg>`,
  heart:      `<svg class="sf" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`,
  heartFill:  `<svg class="sf" viewBox="0 0 24 24" style="fill:currentColor"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`,
  more:       `<svg class="sf" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  queueNext:  `<svg class="sf" viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h6M16 14v6M13 17h6"/></svg>`,
  plus:       `<svg class="sf" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>`,
  swap:       `<svg class="sf" viewBox="0 0 24 24"><path d="M21 7H7m0 0l4-4M7 7l4 4M3 17h14m0 0l-4-4m4 4l-4 4"/></svg>`,
  download:   `<svg class="sf" viewBox="0 0 24 24"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16"/></svg>`,
  finder:     `<svg class="sf" viewBox="0 0 24 24"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>`,
  trash:      `<svg class="sf" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14"/></svg>`,
  search:     `<svg class="sf" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  list:       `<svg class="sf" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>`,
  moon:       `<svg class="sf" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>`,
  note:       `<svg class="sf" viewBox="0 0 24 24"><path d="M9 18V6l12-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  x:          `<svg class="sf" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  disc:       `<svg class="sf" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.8"/></svg>`,
  headphones: `<svg class="sf" viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>`,
  radio:      `<svg class="sf" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M8.5 15.5a5 5 0 010-7m7 0a5 5 0 010 7M5.5 18.5a9.2 9.2 0 010-13m13 0a9.2 9.2 0 010 13"/></svg>`,
  bolt:       `<svg class="sf" viewBox="0 0 24 24"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>`,
  globe:      `<svg class="sf" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>`,
  volHigh:    `<polygon points="11,5 6,9 2,9 2,15 6,15 11,19" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"/>`,
  volLow:     `<polygon points="11,5 6,9 2,9 2,15 6,15 11,19" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 010 7.07"/>`,
  volMute:    `<polygon points="11,5 6,9 2,9 2,15 6,15 11,19" fill="currentColor" stroke="none"/><path d="M22 9l-6 6M16 9l6 6"/>`,
  deskLrc:    `<svg class="sf" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 11h10M9 15h6"/></svg>`,
  lock:       `<svg class="sf" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>`,
  resetPos:   `<svg class="sf" viewBox="0 0 24 24"><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
  dislike:    `<svg class="sf" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>`,
  comment:    `<svg class="sf" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>`,
  mic:        `<svg class="sf" viewBox="0 0 24 24"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/></svg>`,
  sliders:    `<svg class="sf" viewBox="0 0 24 24"><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6"/></svg>`,
  clock:      `<svg class="sf" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
};

const RADIO_ART = {
  lofi:       { icon: SVG.headphones, bg: 'linear-gradient(135deg,#0F4C5C 0%,#1E7A8C 55%,#3DA5A8 100%)' },
  classical:  { icon: SVG.disc,       bg: 'linear-gradient(135deg,#1D3461 0%,#3B5B8C 52%,#7E5A7B 100%)' },
  jazz:       { icon: SVG.moon,       bg: 'linear-gradient(135deg,#1E1B4B 0%,#3F3B89 54%,#6D55B3 100%)' },
  ambient:    { icon: SVG.radio,      bg: 'linear-gradient(135deg,#4A2246 0%,#833B6B 52%,#B6647D 100%)' },
  electronic: { icon: SVG.bolt,       bg: 'linear-gradient(135deg,#0E4F3C 0%,#187B5E 54%,#31A57E 100%)' },
  pop:        { icon: SVG.globe,      bg: 'linear-gradient(135deg,#17376E 0%,#285DAE 54%,#4C84D6 100%)' },
};

/* ------------------------------------------------------------------ */
/* Native macOS App (Lyra.app) WKWebView Bridge                        */
/* ------------------------------------------------------------------ */
const IS_NATIVE_MAC = Boolean(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.lyra);
if (IS_NATIVE_MAC) document.documentElement.classList.add('is-native-mac');
if ('serviceWorker' in navigator && !IS_NATIVE_MAC) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

let desktopLyricsState = {
  visible: false, locked: false, layout: 'h_double', lineSpacing: 10, subScale: 62,
  fontFamily: 'system', fontWeight: 'bold', alignment: 'center', strokeLevel: 'medium',
  color: 'cover', karaoke: true, autoFade: true, fontSize: 28, opacity: 100,
};
let iconCatalog = [];
let currentAppIcon = localStorage.getItem('lyra_app_icon') || 'mac_classic';
let currentUiFont = localStorage.getItem('lyra_ui_font') || 'system';
let hasCustomWallpaper = false;
let wpBlur = Number(localStorage.getItem('lyra_wp_blur') ?? 10);
let wpDim = Number(localStorage.getItem('lyra_wp_dim') ?? 46);
let isMiniPlayerMode = false;
let lastNativeLyricKey = '';
let downloadedTrackKeys = new Set();
let lyricRequestId = 0;
let lyricIsTimed = true;
let lyricSourceLabel = '';
let lastCommentsTrackKey = '';
let currentSyncProvider = 'gist';
let showPreviewTracks = false;
let mergedDuplicateCount = 0;

function postNative(payload) {
  try {
    if (IS_NATIVE_MAC) window.webkit.messageHandlers.lyra.postMessage(payload);
  } catch {}
}

function pushNativeLyric(force = false) {
  if (!IS_NATIVE_MAC) return;
  const cur = currentTrack();
  const playing = Boolean(cur && !audio.paused);
  let main = cur ? cur.song_name : 'Lyra · 天琴';
  let sub = cur ? cur.singers : '选择一首歌开始播放';
  let lineStart = null;
  let lineEnd = null;
  const nowAdjusted = (audio.currentTime || 0) + lyricOffset;

  if (cur && lyricLines.length && lyricActive >= 0 && lyricLines[lyricActive]) {
    const line = lyricLines[lyricActive];
    main = line.text || cur.song_name;
    const nextLine = lyricLines[lyricActive + 1];
    sub = line.sub || (nextLine && nextLine.text ? nextLine.text : `${cur.song_name} · ${cur.singers}`);
    if (line.t != null) {
      lineStart = line.t;
      const rawEnd = (nextLine && nextLine.t != null && nextLine.t > line.t + 0.25)
        ? nextLine.t
        : (isFinite(audio.duration) && audio.duration > line.t + 0.5 ? Math.min(audio.duration, line.t + 5.5) : line.t + 4.5);
      lineEnd = Math.min(lineStart + 12.0, Math.max(lineStart + 0.8, rawEnd));
    }
  }
  const key = `${main}\n${sub}\n${playing ? 1 : 0}\n${lineStart}`;
  if (!force && key === lastNativeLyricKey) return;
  lastNativeLyricKey = key;
  const payload = {
    type: 'lyric',
    main, sub,
    title: cur ? cur.song_name : '',
    artist: cur ? cur.singers : '',
    album: cur ? (cur.album || '') : '',
    coverUrl: cur ? coverSrcFor(cur) : '',
    duration: isFinite(audio.duration) ? audio.duration : 0,
    currentTime: nowAdjusted,
    playing,
    rate: playbackSpeed || 1.0,
  };
  if (lineStart != null && lineEnd != null) {
    payload.lineStart = lineStart;
    payload.lineEnd = lineEnd;
  }
  postNative(payload);
}

function syncDesktopLyricsUI() {
  const st = desktopLyricsState;
  const btn = $('#desktopLyricsBtn');
  if (btn) {
    btn.classList.toggle('on', st.visible);
    btn.title = st.visible
      ? (st.locked ? '桌面歌词：已锁定穿透（鼠标移到歌词上方点小锁解锁）' : '无框桌面歌词：已开启')
      : '开启无框悬浮桌面歌词';
  }
  if ($('#prefToggleDesktopLyricsBtn')) $('#prefToggleDesktopLyricsBtn').textContent = st.visible ? '隐藏桌面歌词' : '显示桌面歌词';
  if ($('#prefLockDesktopLyricsBtn')) $('#prefLockDesktopLyricsBtn').textContent = st.locked ? '解锁移动' : '锁定穿透';
  if ($('#prefToggleKaraokeBtn')) $('#prefToggleKaraokeBtn').textContent = st.karaoke ? '卡拉OK：开' : '卡拉OK：关';
  if ($('#prefAutoFadeBtn')) $('#prefAutoFadeBtn').textContent = st.autoFade ? '暂停淡出：开' : '暂停淡出：关';
  if ($('#prefLrcFontFamSel')) $('#prefLrcFontFamSel').value = st.fontFamily;
  if ($('#prefLrcWeightSel')) $('#prefLrcWeightSel').value = st.fontWeight;
  if ($('#prefLrcSizeRange')) { $('#prefLrcSizeRange').value = st.fontSize; $('#prefLrcSizeVal').textContent = String(st.fontSize); }
  if ($('#prefLrcOpRange')) { $('#prefLrcOpRange').value = st.opacity; $('#prefLrcOpVal').textContent = String(st.opacity); }
  if ($('#prefLrcSpacingRange')) { $('#prefLrcSpacingRange').value = st.lineSpacing ?? 10; $('#prefLrcSpacingVal').textContent = String(st.lineSpacing ?? 10); }
  if ($('#prefLrcSubScaleRange')) { $('#prefLrcSubScaleRange').value = st.subScale ?? 62; $('#prefLrcSubScaleVal').textContent = String(st.subScale ?? 62); }
  $$('[data-lrc-layout]').forEach(b => b.classList.toggle('active', b.dataset.lrcLayout === st.layout));
  $$('[data-lrc-align]').forEach(b => b.classList.toggle('active', b.dataset.lrcAlign === st.alignment));
  $$('[data-lrc-stroke]').forEach(b => b.classList.toggle('active', b.dataset.lrcStroke === st.strokeLevel));
  $$('.lrc-swatch').forEach(el => el.classList.toggle('active', el.dataset.lrcColor === st.color));
}

function applyAppIconUI(iconId, syncNative = false) {
  currentAppIcon = iconId || 'mac_classic';
  localStorage.setItem('lyra_app_icon', currentAppIcon);
  const src = `/static/assets/icons/${encodeURIComponent(currentAppIcon)}.png`;
  if ($('#brandIconImg')) $('#brandIconImg').src = src;
  if ($('#aboutBrandIcon')) $('#aboutBrandIcon').src = src;
  if ($('#dynamicFavicon')) $('#dynamicFavicon').href = src;
  $$('.icon-pick-card').forEach(c => c.classList.toggle('active', c.dataset.iconId === currentAppIcon));
  if (syncNative) postNative({ type: 'setAppIcon', iconId: currentAppIcon });
}

function renderIconPicker() {
  const wrap = $('#iconPickerGrid');
  if (!wrap || !iconCatalog.length) return;
  wrap.innerHTML = '';
  const classicIcons = iconCatalog.filter(ic => ic.tier !== 'prestige');
  const prestigeIcons = iconCatalog.filter(ic => ic.tier === 'prestige');

  const appendSection = (title, badge, list, isPrestige) => {
    if (!list.length) return;
    const head = document.createElement('div');
    head.className = 'icon-tier-head' + (isPrestige ? ' prestige' : '');
    head.innerHTML = `<span>${esc(title)}</span>${badge ? `<span class="icon-tier-badge">${esc(badge)}</span>` : ''}`;
    wrap.appendChild(head);
    const grid = document.createElement('div');
    grid.className = 'icon-picker-grid';
    list.forEach(ic => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-pick-card' + (isPrestige ? ' prestige' : '') + (ic.id === currentAppIcon ? ' active' : '');
      btn.dataset.iconId = ic.id;
      btn.innerHTML = `${isPrestige ? '<span class="prestige-pill">典藏</span>' : ''}<img src="${ic.preview}" alt="${esc(ic.name)}"><strong>${esc(ic.name)}</strong><small>${esc(ic.desc)}</small>`;
      btn.onclick = () => {
        applyAppIconUI(ic.id, true);
        toast(`已切换应用图标：${ic.name}`);
      };
      grid.appendChild(btn);
    });
    wrap.appendChild(grid);
  };

  appendSection('经典原生系列', '', classicIcons, false);
  appendSection('尊贵典藏系列 · Collector Editions', '免费畅享', prestigeIcons, true);
}

window.__lyraNativeAction = (action, payload = {}) => {
  if (action === 'togglePlay') {
    $('#playBtn').click();
  } else if (action === 'play') {
    if (!currentTrack() || !audio.getAttribute('src')) $('#playBtn').click();
    else if (audio.paused) { if (audioCtx?.state === 'suspended') audioCtx.resume(); audio.play().catch(() => {}); }
  } else if (action === 'pause') {
    if (!audio.paused) audio.pause();
  } else if (action === 'seekTo' && typeof payload.time === 'number' && isFinite(audio.duration)) {
    audio.currentTime = Math.max(0, Math.min(audio.duration, payload.time));
    pushNativeLyric(true);
  } else if (action === 'prev') {
    $('#prevBtn').click();
  } else if (action === 'next') {
    $('#nextBtn').click();
  } else if (action === 'lrcMinus') {
    adjustLyricOffset(-0.5);
  } else if (action === 'lrcPlus') {
    adjustLyricOffset(0.5);
  } else if (action === 'miniMode') {
    isMiniPlayerMode = Boolean(payload.active);
    document.documentElement.classList.toggle('is-mini-player', isMiniPlayerMode);
  } else if (action === 'desktopLyricsState') {
    Object.assign(desktopLyricsState, payload);
    if (payload.appIcon && payload.appIcon !== currentAppIcon) applyAppIconUI(payload.appIcon, false);
    syncDesktopLyricsUI();
    if (desktopLyricsState.visible) pushNativeLyric(true);
  } else if (action === 'openPrefs') {
    openPreferences('appearance');
  } else if (action === 'openDesktopLyricsPrefs') {
    openPreferences('desktopLyrics');
  } else if (action === 'checkUpdate') {
    checkForUpdates(true);
  } else if (action === 'focusSearch') {
    switchView('search');
    $('#searchInput').focus();
    $('#searchInput').select();
  }
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const audio = $('#audio');
const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

let searchIncludeLocal = true;
let searchIncludeCloud = true;
let selectedPluginIds = new Set(); // empty = all enabled plugins
let cloudTracks = [];
let localViewTab = 'local'; // 'local' | 'cloud'
let pluginChartGroups = [];
let activeChartGroupIdx = 0;
let activeChartTracks = [];
let cloudPublicCfg = {};
let localExtraFolders = [];
let playQuality = localStorage.getItem('lyra_play_quality') || 'high';
if (!['standard', 'high', 'lossless', 'hires'].includes(playQuality)) playQuality = 'high';
const PLAY_QUAL_SHORT = { standard: '标准', high: '极高', lossless: '无损', hires: 'Hi-Res' };
const PLAY_QUAL_FULL = { standard: '标准音质 128k', high: '极高音质 320k', lossless: '无损音质 FLAC', hires: 'Hi-Res 臻品' };
let dailyTracks = [];
let curatedPlazaBuilt = false;
let activeCuratedMeta = null;
let curatedSeed = 0;

const EQ_BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const EQ_LABELS = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
const EQ_PRESETS = [
  { id: 'flat',      label: '原声平直', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass',      label: '重低音',   gains: [6, 5, 4, 2, 0, 0, 1, 2, 2, 1] },
  { id: 'vocal',     label: '清晰人声', gains: [-2, -1, 0, 2, 4, 5, 4, 2, 1, 0] },
  { id: 'vinyl',     label: '黑胶温暖', gains: [3, 4, 2, 1, 0, -1, -1, -2, -3, -4] },
  { id: 'pop',       label: '流行现场', gains: [2, 1, 0, 1, 3, 3, 2, 2, 3, 2] },
  { id: 'classical', label: '古典厅堂', gains: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4] },
  { id: 'night',     label: '深夜护耳', gains: [1, 2, 1, 0, 0, -1, -2, -3, -4, -5] },
];

/* ------------------------------------------------------------------ */
/* application state                                                   */
/* ------------------------------------------------------------------ */
let allSources = [];
let sourceMap = new Map();
let categories = [];
let selectedSources = new Set();
let activeSourceCat = 'all';

let activeView = 'discover';
let activePlaylistId = null;
let currentPlaylistDetail = null;

let playlists = [];
let favoriteIds = new Set();

let dailyData = null;
let dailySeed = 0;
let chartsData = null;
let chartsRendered = false;
let chartPlatformFilter = 'all';
let historyTracks = [];
let localTracks = [];
let plazaLoaded = false;

let searchResults = [];
let searchFilterMode = 'all';
let searchKbdIndex = -1;
let suggestItems = [];
let suggestActiveIdx = -1;
let suggestTimer = null;
let playlistViewMode = localStorage.getItem('musebox_pl_view') || 'list';
let tasteProfile = { onboarded: false, preferred_artists: [], preferred_styles: [] };
let playTrackStartedAt = 0;
let playTrackCompleteSent = false;
let activeSearchId = 0;
let searchES = null;
let searchHistory = [];

let importTab = 'plaza';
let importResults = [];
let importPlaylistMeta = null;
let activeImportId = 0;
let importAbortCtrl = null;

// Independent Play Queue & Apple-style Shuffle + Repeat controls
let playQueue = [];
let queueIndex = -1;
let queueContextId = null;
let shuffleOn = localStorage.getItem('soundtrack_shuffle') === 'true';
let repeatMode = localStorage.getItem('soundtrack_repeat') || 'all'; // 'all' | 'one' | 'off'
if (!['all', 'one', 'off'].includes(repeatMode)) repeatMode = 'all';
let shuffleHistory = [];
let playRequestId = 0;
let consecutiveErrors = 0;
let lastVolume = 0.78;
let prefetchTimer = null;
let prefetchedIds = new Set();
let isRoamMode = false;

// Theme, Vinyl & Lyrics customization (Authentic Native macOS Themes)
let currentTheme = localStorage.getItem('musebox_theme_v2') || 'system';
let vinylStyle = localStorage.getItem('soundtrack_vinyl_style') || 'vinyl';
let immFontSize = Number(localStorage.getItem('soundtrack_imm_font') || 22);
let lyricOffset = 0;

// EQ & Playback Speed
let eqEnabled = localStorage.getItem('soundtrack_eq_enabled') !== 'false';
let eqGains = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
try {
  const savedEq = JSON.parse(localStorage.getItem('soundtrack_eq_gains') || 'null');
  if (Array.isArray(savedEq) && savedEq.length === 10) eqGains = savedEq.map(Number);
} catch {}
let playbackSpeed = Number(localStorage.getItem('soundtrack_speed') || 1) || 1;
let eqFilters = [];

// Sleep Timer
let sleepMode = null;
let sleepEndAt = 0;
let sleepInterval = null;

// Independent Multi-Column Right Panels (Lyrics, Comments, Utility Queue/Downloads)
let openCols = { lyrics: false, comments: false, utility: false };
let utilityTab = 'queue';
let dockOpen = false;
let dockTab = 'lyrics';
let dlCount = 0;
let pendingAddTracks = [];
let pendingDefaultPlName = '';

/* ------------------------------------------------------------------ */
/* initialization (Single-Round-Trip /api/bootstrap + Session Memory)  */
/* ------------------------------------------------------------------ */
function saveSessionState() {
  try {
    const trimmed = playQueue.slice(0, 60).map(t => {
      const copy = { ...t };
      delete copy.token; // Tokens expire on server restart; resolve seamlessly on resume
      return copy;
    });
    const idx = queueIndex >= 0 && queueIndex < trimmed.length ? queueIndex : -1;
    localStorage.setItem('musebox_session_v1', JSON.stringify({ queue: trimmed, index: idx }));
  } catch {}
}

function restoreSessionState() {
  try {
    const raw = JSON.parse(localStorage.getItem('musebox_session_v1') || 'null');
    if (!raw || !Array.isArray(raw.queue) || !raw.queue.length) return;
    playQueue = raw.queue;
    queueIndex = (typeof raw.index === 'number' && raw.index >= 0 && raw.index < playQueue.length) ? raw.index : 0;
    const cur = currentTrack();
    if (cur) {
      updateNowPlayingUI(cur);
      renderQueue();
      syncRowHighlights();
      const rc = $('#resumeChipBtn');
      if (rc) {
        $('#resumeChipLabel').textContent = `继续收听：${cur.song_name}`;
        rc.hidden = false;
      }
    }
  } catch {}
}

function syncNetworkStatus() {
  const b = $('#offlineBanner');
  if (b) b.hidden = navigator.onLine !== false;
}
window.addEventListener('online', () => { syncNetworkStatus(); toast('网络已恢复'); });
window.addEventListener('offline', () => { syncNetworkStatus(); toast('当前网络已断开，可继续收听离线已下载曲库'); });
$('#offlineGoLocalBtn').onclick = () => switchView('local');
$('#resumeChipBtn').onclick = () => {
  $('#resumeChipBtn').hidden = true;
  if (currentTrack()) playAtIndex(queueIndex);
};

async function init() {
  applyTheme(currentTheme, false);
  applyUiFont(currentUiFont, false);
  applyWallpaperTuning();
  applyVinylStyle();
  applyImmFont();
  syncTransportModes();
  syncDesktopLyricsUI();
  updateDateCard();
  updateGreeting();
  initSearchHistory();
  initEqUI();
  audio.playbackRate = playbackSpeed;
  syncEqBtnState();

  const savedLimit = localStorage.getItem('soundtrack_search_limit');
  if (savedLimit && $('#searchLimit')) $('#searchLimit').value = savedLimit;

  if (window.LyraPlugins) {
    window.LyraPlugins.configure({ mode: 'desktop', apiBase: '' });
    window.LyraPlugins.onChange(() => {
      refreshPluginStatusUI();
      renderPluginsPanel();
      renderQuickChips();
      if (activeView === 'charts') loadCharts(false);
    });
    await window.LyraPlugins.init().catch(() => {});
  }

  try {
    const boot = await fetch('/api/bootstrap').then(r => r.json());
    playlists = boot.playlists || [];
    favoriteIds = new Set(boot.favorite_ids || []);
    localExtraFolders = boot.local_folders || [];
    cloudPublicCfg = boot.cloud_config || {};
    renderSidebarPlaylists();
    syncAllFavButtons();

    if (boot.icons) { iconCatalog = boot.icons; renderIconPicker(); }
    if (Array.isArray(boot.local_keys)) {
      downloadedTrackKeys = new Set(boot.local_keys.filter(Boolean));
    }
    applyAppIconUI(currentAppIcon, false);
    applyWallpaperUI(Boolean(boot.has_wallpaper), false);
    if (boot.stats) renderStatsData(boot.stats);
    if (boot.radios) renderRadiosList(boot.radios);
    localTracks = boot.recent_local || [];
    if (boot.taste) tasteProfile = boot.taste;
    renderTastePills();
    await loadDailyPicks(0);
    renderHotSearchChipsFromLocal();
    refreshPluginStatusUI();
    renderQuickChips();
    renderPrefFolders();
    syncPlayQualityUI();
    syncNetworkStatus();
  } catch (e) {
    console.warn('Bootstrap error:', e);
    await refreshPlaylists().catch(() => {});
    loadLocalLibrary().catch(() => {});
    loadRadios().catch(() => {});
  }

  restoreSessionState();

  try {
    const lastView = JSON.parse(localStorage.getItem('musebox_last_view') || 'null');
    if (lastView && lastView.view && lastView.view !== 'discover') {
      if (lastView.view === 'playlist' && lastView.playlistId && playlists.some(p => p.id === lastView.playlistId)) {
        openPlaylist(lastView.playlistId);
      } else if (['charts', 'search', 'import', 'history', 'local'].includes(lastView.view)) {
        switchView(lastView.view);
      }
    }
  } catch {}

  postNative({ type: 'ready', theme: currentTheme });
  setTimeout(() => checkForUpdates(false), 3500);
}

/* ------------------------------------------------------------------ */
/* Built-in Automatic & Manual Update Checker                          */
/* ------------------------------------------------------------------ */
async function checkForUpdates(manual = false) {
  if (!manual) {
    const snoozedAt = Number(localStorage.getItem('lyra_update_snooze_at') || 0);
    if (Date.now() - snoozedAt < 6 * 3600 * 1000) return;
  } else {
    toast('正在检查最新版本…');
  }
  try {
    const d = await fetch('/api/check-update').then(r => r.json());
    if (!d.ok) {
      if (manual) toast(d.message || '检查更新失败，请稍后重试');
      return;
    }
    const statusEl = $('#updateStatusText');
    if (d.has_update) {
      $('#updateBannerText').textContent = `发现新版本 Lyra v${d.latest_version}（当前 v${d.current_version}），建议更新体验最新功能`;
      $('#updateDownloadLink').href = d.download_url || d.release_url;
      $('#updateBanner').hidden = false;
      if (statusEl) statusEl.textContent = `发现新版 v${d.latest_version}（当前 v${d.current_version}）· 可前往 Releases 更新`;
      if (manual) toast(`发现新版本 v${d.latest_version}！已在页面顶部展示下载入口`);
    } else {
      if (statusEl) statusEl.textContent = `当前 v${d.current_version} 已是最新版本 · Created by Fuer Yang`;
      if (manual) toast(`当前 v${d.current_version} 已是最新版本`);
    }
  } catch {
    if (manual) toast('检查更新失败，请检查网络连接');
  }
}
if ($('#checkUpdateBtn')) $('#checkUpdateBtn').onclick = () => checkForUpdates(true);
if ($('#aboutCheckUpdateBtn')) $('#aboutCheckUpdateBtn').onclick = () => checkForUpdates(true);
if ($('#updateDismissBtn')) $('#updateDismissBtn').onclick = () => {
  $('#updateBanner').hidden = true;
  localStorage.setItem('lyra_update_snooze_at', String(Date.now()));
};

function updateDateCard() {
  const now = new Date();
  $('#dailyMonth').textContent = MONTHS_EN[now.getMonth()];
  $('#dailyDay').textContent = String(now.getDate()).padStart(2, '0');
}

function updateGreeting() {
  const h = new Date().getHours();
  let g = '现在就听';
  if (h < 5) g = '夜深了，静静听歌';
  else if (h < 11) g = '早上好';
  else if (h < 14) g = '午安，现在就听';
  else if (h < 18) g = '下午好';
  else g = '晚上好';
  $('#greetTitle').textContent = g;
}

function saveSelectedSources() {
  localStorage.setItem('soundtrack_sources_v2', JSON.stringify([...selectedSources]));
}

/* ------------------------------------------------------------------ */
/* 8 Curated Themes, Custom Local Wallpaper & 4 Global UI Fonts        */
/* ------------------------------------------------------------------ */
const THEME_NAMES = {
  system: '跟随系统', light: '云端瓷白', dark: '深空石墨', paper: '暖纸书房',
  cosmos: '宇宙微光', quantum: '琴键全息',
  mist_blue: '蔚蓝棱镜', sakura_glass: '霓虹樱梦', mint_dew: '翡翠晶波', lavender_frost: '幻紫星河',
  cyber_neon: '赛博脉冲', starlight_gold: '曜金星穹',
  aurora: '极光星幕', sunset: '熔岩暮光', kyoto: '秘境青岚', vinyl_noir: '暗夜黑胶',
};
const DARK_THEMES = new Set(['dark', 'cosmos', 'quantum', 'cyber_neon', 'starlight_gold', 'aurora', 'sunset', 'kyoto', 'vinyl_noir']);
const LIGHT_THEMES = new Set(['light', 'paper', 'mist_blue', 'sakura_glass', 'mint_dew', 'lavender_frost']);
const THEME_AUTO_FX = { cosmos: 'cosmos_mist', quantum: 'piano_keys', cyber_neon: 'silk_wave', sakura_glass: 'sakura_petals' };

let lastLightTheme = localStorage.getItem('lyra_last_light_theme') || 'light';
let lastDarkTheme = localStorage.getItem('lyra_last_dark_theme') || 'dark';
if (!LIGHT_THEMES.has(lastLightTheme)) lastLightTheme = 'light';
if (!DARK_THEMES.has(lastDarkTheme)) lastDarkTheme = 'dark';

function syncFxUI() {
  if (!window.LyraFX) return;
  const fm = window.LyraFX.getMode();
  const fi = window.LyraFX.getIntensity();
  $$('[data-fx-mode]').forEach(b => b.classList.toggle('active', b.dataset.fxMode === fm));
  $$('[data-fx-int]').forEach(b => b.classList.toggle('active', b.dataset.fxInt === fi));
}

function applyTheme(id, notify = true, fromQuickToggle = false) {
  currentTheme = THEME_NAMES[id] ? id : 'system';
  if (LIGHT_THEMES.has(currentTheme)) {
    lastLightTheme = currentTheme;
    localStorage.setItem('lyra_last_light_theme', lastLightTheme);
  } else if (DARK_THEMES.has(currentTheme)) {
    lastDarkTheme = currentTheme;
    localStorage.setItem('lyra_last_dark_theme', lastDarkTheme);
  }
  document.documentElement.setAttribute('data-theme', currentTheme);
  localStorage.setItem('musebox_theme_v2', currentTheme);
  $$('[data-set-theme]').forEach(c => c.classList.toggle('active', c.dataset.setTheme === currentTheme));

  // Auto-enable matching live audio-reactive FX when user explicitly chooses a sci-fi FX theme
  if (!fromQuickToggle && window.LyraFX && THEME_AUTO_FX[currentTheme]) {
    window.LyraFX.setMode(THEME_AUTO_FX[currentTheme]);
    syncFxUI();
  }
  postNative({ type: 'theme', theme: currentTheme });
  if (notify) toast(`已切换主题：${THEME_NAMES[currentTheme]}`);
}

$('#quickThemeBtn').onclick = () => {
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effectiveDark = DARK_THEMES.has(currentTheme) || (currentTheme === 'system' && sysDark);
  // Preserve your previously chosen favorite light/dark theme instead of wiping it!
  const target = effectiveDark ? (lastLightTheme || 'light') : (lastDarkTheme || 'dark');
  applyTheme(target, true, true);
};
$$('[data-set-theme]').forEach(btn => { btn.onclick = () => applyTheme(btn.dataset.setTheme, true, false); });

if (window.LyraFX) {
  window.LyraFX.init($('#fxCanvas'));
  syncFxUI();
  $$('[data-fx-mode]').forEach(btn => {
    btn.onclick = () => {
      window.LyraFX.setMode(btn.dataset.fxMode);
      syncFxUI();
      const item = window.LyraFX.MODES.find(m => m.id === btn.dataset.fxMode);
      toast(btn.dataset.fxMode === 'off' ? '已关闭科幻动效' : `已开启动效：${item ? item.name : btn.dataset.fxMode}`);
    };
  });
  $$('[data-fx-int]').forEach(btn => {
    btn.onclick = () => {
      window.LyraFX.setIntensity(btn.dataset.fxInt);
      syncFxUI();
    };
  });
}

function applyUiFont(font, notify = false) {
  currentUiFont = ['system', 'serif', 'rounded', 'kaiti'].includes(font) ? font : 'system';
  document.documentElement.setAttribute('data-font', currentUiFont);
  localStorage.setItem('lyra_ui_font', currentUiFont);
  $$('[data-ui-font]').forEach(b => b.classList.toggle('active', b.dataset.uiFont === currentUiFont));
  if (notify) {
    const names = { system: '苹果默认', serif: '典雅宋体', rounded: '温润圆体', kaiti: '文艺楷体' };
    toast(`全局字体已切换：${names[currentUiFont]}`);
  }
}
$$('[data-ui-font]').forEach(btn => { btn.onclick = () => applyUiFont(btn.dataset.uiFont, true); });

function applyWallpaperTuning() {
  const b = Math.min(24, Math.max(0, Number(wpBlur) || 0));
  const d = Math.min(82, Math.max(15, Number(wpDim) || 46));
  document.documentElement.style.setProperty('--wp-blur', `${b}px`);
  document.documentElement.style.setProperty('--wp-dim', String((d / 100).toFixed(2)));
  if ($('#wpBlurRange')) { $('#wpBlurRange').value = b; $('#wpBlurVal').textContent = String(b); }
  if ($('#wpDimRange')) { $('#wpDimRange').value = d; $('#wpDimVal').textContent = String(d); }
}

function applyWallpaperUI(active, bust = true) {
  hasCustomWallpaper = Boolean(active);
  const el = $('#appWallpaper');
  if (hasCustomWallpaper) {
    const ts = bust ? `?t=${Date.now()}` : '';
    if (el) el.style.backgroundImage = `url("/api/theme/wallpaper${ts}")`;
    document.documentElement.classList.add('has-wallpaper');
    if ($('#wallpaperClearBtn')) $('#wallpaperClearBtn').hidden = false;
    if ($('#wallpaperTuneRow')) $('#wallpaperTuneRow').hidden = false;
    if ($('#wallpaperStatusText')) $('#wallpaperStatusText').textContent = '已启用自定义背景壁纸，可实时微调模糊度与遮罩浓度';
  } else {
    if (el) el.style.backgroundImage = '';
    document.documentElement.classList.remove('has-wallpaper');
    if ($('#wallpaperClearBtn')) $('#wallpaperClearBtn').hidden = true;
    if ($('#wallpaperTuneRow')) $('#wallpaperTuneRow').hidden = true;
    if ($('#wallpaperStatusText')) $('#wallpaperStatusText').textContent = '上传任意本地写真、风景或插画作为应用底层玻璃背景';
  }
}

$('#wallpaperUploadBtn').onclick = () => $('#wallpaperFileInput').click();
$('#wallpaperFileInput').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const fd = new FormData();
  fd.append('file', file);
  toast('正在应用自定义壁纸…');
  try {
    const res = await fetch('/api/theme/wallpaper', { method: 'POST', body: fd }).then(r => r.json());
    if (!res.ok) { toast(res.error || '壁纸上传失败'); return; }
    applyWallpaperUI(true, true);
    applyWallpaperTuning();
    toast('已设为自定义背景壁纸');
  } catch {
    toast('壁纸上传失败，请重试');
  }
});
$('#wallpaperClearBtn').onclick = async () => {
  await fetch('/api/theme/wallpaper', { method: 'DELETE' }).catch(() => {});
  applyWallpaperUI(false, false);
  toast('已清除自定义背景壁纸');
};
$('#wpBlurRange').oninput = () => {
  wpBlur = Number($('#wpBlurRange').value);
  localStorage.setItem('lyra_wp_blur', String(wpBlur));
  applyWallpaperTuning();
};
$('#wpDimRange').oninput = () => {
  wpDim = Number($('#wpDimRange').value);
  localStorage.setItem('lyra_wp_dim', String(wpDim));
  applyWallpaperTuning();
};

function updateAmbientFromImage(img) {
  try {
    const c = document.createElement('canvas');
    c.width = 12; c.height = 12;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 12, 12);
    const data = ctx.getImageData(0, 0, 12, 12).data;
    const samples = [];
    let r = 0, g = 0, b = 0, wSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i], dg = data[i + 1], db = data[i + 2];
      const maxC = Math.max(dr, dg, db), minC = Math.min(dr, dg, db);
      const lum = dr * 0.299 + dg * 0.587 + db * 0.114;
      if (lum < 24 || lum > 236) continue;
      const satWeight = 0.45 + ((maxC - minC) / 255) * 2.0;
      r += dr * satWeight; g += dg * satWeight; b += db * satWeight; wSum += satWeight;
      samples.push([dr, dg, db, satWeight]);
    }
    if (wSum <= 0) return;
    r = Math.round(r / wSum); g = Math.round(g / wSum); b = Math.round(b / wSum);

    // Extract harmonious secondary cover color for dual-tone depth wash
    let r2 = 0, g2 = 0, b2 = 0, w2 = 0;
    for (const [dr, dg, db, sw] of samples) {
      const dist = Math.abs(dr - r) + Math.abs(dg - g) + Math.abs(db - b);
      if (dist >= 70) {
        const w = sw * (dist / 160);
        r2 += dr * w; g2 += dg * w; b2 += db * w; w2 += w;
      }
    }
    if (w2 > 0) {
      r2 = Math.round(r2 / w2); g2 = Math.round(g2 / w2); b2 = Math.round(b2 / w2);
    } else {
      r2 = Math.min(255, Math.round(r * 0.78 + 38));
      g2 = Math.min(255, Math.round(g * 0.84 + 28));
      b2 = Math.min(255, Math.round(b * 1.08 + 20));
    }

    document.documentElement.style.setProperty('--cover-rgb', `${r},${g},${b}`);
    document.documentElement.style.setProperty('--cover-rgb2', `${r2},${g2},${b2}`);
    postNative({ type: 'coverColor', r, g, b });
  } catch {}
}

/* ------------------------------------------------------------------ */
/* Browser-Style Back / Forward Navigation History Stack               */
/* ------------------------------------------------------------------ */
const VIEW_LABELS = {
  discover: '现在就听', charts: '插件榜单', search: '聚合检索',
  import: '歌单导入', history: '最近播放', local: '本地与云盘', playlist: '歌单',
};
let navHistory = [];
let navHistIdx = -1;
let _suppressNavPush = false;

function formatNavEntryLabel(entry) {
  if (!entry) return '现在就听';
  if (entry.view === 'search' && entry.query) return `搜索「${entry.query}」`;
  if (entry.view === 'playlist' && entry.playlistId) {
    const pl = playlists.find(p => p.id === entry.playlistId);
    return pl ? `歌单 · ${pl.name}` : '歌单详情';
  }
  return VIEW_LABELS[entry.view] || '现在就听';
}

function syncNavHistoryUI() {
  if ($('#navBackBtn')) $('#navBackBtn').disabled = navHistIdx <= 0;
  if ($('#navFwdBtn')) $('#navFwdBtn').disabled = navHistIdx < 0 || navHistIdx >= navHistory.length - 1;
  const crumb = $('#stageNavCrumb');
  if (!crumb) return;
  const cur = navHistory[navHistIdx];
  const prev = navHistIdx > 0 ? navHistory[navHistIdx - 1] : null;
  crumb.textContent = prev ? `${formatNavEntryLabel(prev)}  ›  ${formatNavEntryLabel(cur)}` : formatNavEntryLabel(cur);
}

function pushNavEntry(entry) {
  if (_suppressNavPush) return;
  const cur = navHistory[navHistIdx];
  if (cur && cur.view === entry.view && cur.playlistId === entry.playlistId && (cur.query || '') === (entry.query || '')) {
    syncNavHistoryUI();
    return;
  }
  if (navHistIdx < navHistory.length - 1) navHistory = navHistory.slice(0, navHistIdx + 1);
  navHistory.push(entry);
  if (navHistory.length > 40) navHistory.shift();
  navHistIdx = navHistory.length - 1;
  syncNavHistoryUI();
}

function restoreNavEntry(entry) {
  if (!entry) return;
  _suppressNavPush = true;
  try {
    if (entry.view === 'playlist' && entry.playlistId) {
      openPlaylist(entry.playlistId);
    } else if (entry.view === 'search') {
      switchView('search');
      if (entry.query != null && $('#searchInput')) {
        $('#searchInput').value = entry.query;
        $('#searchClearBtn').hidden = !entry.query;
        if (entry.query) runSearch(true);
      }
    } else {
      switchView(entry.view);
    }
  } finally {
    _suppressNavPush = false;
    syncNavHistoryUI();
  }
}

function navigateBack() {
  if (navHistIdx <= 0) return;
  navHistIdx -= 1;
  restoreNavEntry(navHistory[navHistIdx]);
}

function navigateForward() {
  if (navHistIdx >= navHistory.length - 1) return;
  navHistIdx += 1;
  restoreNavEntry(navHistory[navHistIdx]);
}

if ($('#navBackBtn')) $('#navBackBtn').onclick = navigateBack;
if ($('#navFwdBtn')) $('#navFwdBtn').onclick = navigateForward;

function switchView(view, playlistId = null) {
  closeAllMenus();
  exitBatchMode();
  activeView = view;
  activePlaylistId = playlistId;
  $$('.view').forEach(v => v.classList.remove('active'));
  const map = {
    discover: '#viewDiscover',
    charts:   '#viewCharts',
    search:   '#viewSearch',
    import:   '#viewImport',
    history:  '#viewHistory',
    local:    '#viewLocal',
    playlist: '#viewPlaylist',
  };
  if (map[view]) $(map[view]).classList.add('active');

  $$('.nav-item').forEach(el => el.classList.remove('active'));
  $('#cmdSearchTrigger').classList.toggle('active', view === 'search');
  if (view === 'playlist' && playlistId) {
    const el = $(`.nav-item[data-pid="${playlistId}"]`);
    if (el) el.classList.add('active');
  } else {
    const navEl = $(`.nav-item[data-view="${view}"]`);
    if (navEl) navEl.classList.add('active');
  }

  pushNavEntry({ view, playlistId: playlistId || null, query: view === 'search' ? ($('#searchInput')?.value.trim() || '') : '' });

  if (view === 'charts') loadCharts(false);
  if (view === 'history') loadHistory();
  if (view === 'local') {
    if (localViewTab === 'cloud') loadCloudLibrary(false);
    else loadLocalLibrary();
  }
  if (view === 'discover') {
    loadStats();
    refreshPluginStatusUI();
    if (!dailyTracks.length) loadDailyPicks(dailySeed);
  }
  if (view === 'import' && importTab === 'plaza') renderCuratedPlazaGrid();
  if (view === 'search') refreshPluginStatusUI();
  try { localStorage.setItem('musebox_last_view', JSON.stringify({ view, playlistId })); } catch {}
}

$('#navDiscover').onclick = () => switchView('discover');
$('#navCharts').onclick = () => switchView('charts');
$('#navImport').onclick = () => switchView('import');
$('#navHistory').onclick = () => switchView('history');
$('#navLocal').onclick = () => switchView('local');
$('#cmdSearchTrigger').onclick = () => { switchView('search'); $('#searchInput').focus(); $('#searchInput').select(); };
if ($('#mobNavSearch')) $('#mobNavSearch').onclick = () => { switchView('search'); $('#searchInput').focus(); };
if ($('#mobNavPrefs')) $('#mobNavPrefs').onclick = () => openPreferences('plugins');

/* ------------------------------------------------------------------ */
/* Unified macOS Preferences Modal                                     */
/* ------------------------------------------------------------------ */
function openPreferences(tab = 'plugins') {
  closeAllMenus();
  $('#prefsModal').hidden = false;
  switchPrefsTab(tab);
}

function switchPrefsTab(tab) {
  $$('.prefs-tab').forEach(b => b.classList.toggle('active', b.dataset.ptab === tab));
  const map = {
    plugins: '#ppPlugins',
    cloud: '#ppCloud',
    appearance: '#ppAppearance',
    desktopLyrics: '#ppDesktopLyrics',
    sync: '#ppSync',
    data: '#ppData',
    about: '#ppAbout',
  };
  $$('.prefs-pane').forEach(p => p.classList.remove('active'));
  if (map[tab]) $(map[tab]).classList.add('active');
  if (tab === 'plugins') renderPluginsPanel();
  if (tab === 'cloud') loadCloudPanel();
  if (tab === 'sync') loadSyncPanel();
  if (tab === 'data') renderPrefFolders();
  if (tab === 'appearance') renderIconPicker();
}

$('#prefsBtn').onclick = () => openPreferences('plugins');
$('#prefsModalClose').onclick = () => { $('#prefsModal').hidden = true; };
$('#prefsModal').addEventListener('click', (e) => { if (e.target.id === 'prefsModal') $('#prefsModal').hidden = true; });
if ($('#aboutBtn')) $('#aboutBtn').onclick = () => { closeAllMenus(); $('#aboutModal').hidden = false; };
if ($('#aboutModalClose')) $('#aboutModalClose').onclick = () => { $('#aboutModal').hidden = true; };
if ($('#aboutModal')) $('#aboutModal').addEventListener('click', (e) => { if (e.target.id === 'aboutModal') $('#aboutModal').hidden = true; });
$$('.prefs-tab').forEach(b => { b.onclick = () => switchPrefsTab(b.dataset.ptab); });
$$('[data-set-vinyl]').forEach(b => {
  b.onclick = () => {
    vinylStyle = b.dataset.setVinyl;
    localStorage.setItem('soundtrack_vinyl_style', vinylStyle);
    applyVinylStyle();
  };
});
$('#searchLimit').onchange = () => {
  localStorage.setItem('soundtrack_search_limit', $('#searchLimit').value);
};
$('#prefsOpenFinderBtn').onclick = () => revealInFinder('');

function toggleDesktopLyricsAction() {
  if (IS_NATIVE_MAC) {
    postNative({ type: 'toggleDesktopLyrics' });
  } else {
    toast('无框桌面歌词可在 Lyra.app 桌面客户端中开启，已为你展开分栏歌词');
    setDock(true, 'lyrics');
  }
}
$('#desktopLyricsBtn').onclick = toggleDesktopLyricsAction;
$('#prefToggleDesktopLyricsBtn').onclick = toggleDesktopLyricsAction;
$('#prefLockDesktopLyricsBtn').onclick = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'toggleDesktopLyricsLock' });
  else toast('请在 Lyra.app 客户端中使用桌面歌词锁定');
};
$('#prefResetDesktopLyricsBtn').onclick = () => {
  if (IS_NATIVE_MAC) { postNative({ type: 'resetDesktopLyricsPos' }); toast('已重置桌面歌词位置'); }
  else toast('请在 Lyra.app 客户端中使用桌面歌词');
};
$$('[data-lrc-layout]').forEach(btn => {
  btn.onclick = () => { if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsLayout', layout: btn.dataset.lrcLayout }); };
});
$$('[data-lrc-align]').forEach(btn => {
  btn.onclick = () => { if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsAlignment', alignment: btn.dataset.lrcAlign }); };
});
$$('[data-lrc-stroke]').forEach(btn => {
  btn.onclick = () => { if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsStroke', strokeLevel: btn.dataset.lrcStroke }); };
});
$('#prefLrcFontFamSel').onchange = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsFontFamily', fontFamily: $('#prefLrcFontFamSel').value });
};
$('#prefLrcWeightSel').onchange = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsFontWeight', fontWeight: $('#prefLrcWeightSel').value });
};
$$('.lrc-swatch').forEach(btn => {
  btn.onclick = () => { if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsColor', color: btn.dataset.lrcColor }); };
});
$('#prefLrcSizeRange').oninput = () => {
  const v = Number($('#prefLrcSizeRange').value) || 28;
  $('#prefLrcSizeVal').textContent = String(v);
  if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsFontSize', fontSize: v });
};
$('#prefLrcOpRange').oninput = () => {
  const v = Number($('#prefLrcOpRange').value) || 100;
  $('#prefLrcOpVal').textContent = String(v);
  if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsOpacity', opacity: v });
};
$('#prefLrcSpacingRange').oninput = () => {
  const v = Number($('#prefLrcSpacingRange').value) || 10;
  $('#prefLrcSpacingVal').textContent = String(v);
  if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsLineSpacing', lineSpacing: v });
};
$('#prefLrcSubScaleRange').oninput = () => {
  const v = Number($('#prefLrcSubScaleRange').value) || 62;
  $('#prefLrcSubScaleVal').textContent = String(v);
  if (IS_NATIVE_MAC) postNative({ type: 'setDesktopLyricsSubScale', subScale: v });
};
$('#prefToggleKaraokeBtn').onclick = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'toggleDesktopLyricsKaraoke' });
};
$('#prefAutoFadeBtn').onclick = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'toggleDesktopLyricsAutoFade' });
};
$('#miniExpandBtn').onclick = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'toggleMiniMode' });
};

/* ------------------------------------------------------------------ */
/* Universal Plugin Studio & Personal Cloud Panel (v2.0.0)             */
/* ------------------------------------------------------------------ */
function confirmPluginDisclaimerOnce() {
  if (localStorage.getItem('lyra_plugin_disclaimer_v2') === 'accepted') return true;
  const ok = confirm(
    '导入外部音源插件提示：\n\n' +
    'Lyra（天琴）是一款开源纯净播放器，本身不内置任何商业音乐平台的版权接口。\n' +
    '所有外部 .js 插件及 .json 订阅链接均由你自行选择并在本机运行，请仅导入可信来源并遵守当地著作权法规。\n\n' +
    '是否确认并继续导入？'
  );
  if (ok) localStorage.setItem('lyra_plugin_disclaimer_v2', 'accepted');
  return ok;
}

function refreshPluginStatusUI() {
  const list = window.LyraPlugins ? window.LyraPlugins.listPlugins() : [];
  const enabledCnt = list.filter(p => p.enabled && !p.error).length;
  if ($('#pluginStatusPill')) {
    $('#pluginStatusPill').textContent = enabledCnt > 0 ? `音源插件：${enabledCnt} 已启用` : '音源插件：未导入';
  }
  if ($('#searchPluginHint')) {
    $('#searchPluginHint').hidden = enabledCnt > 0;
  }
  if ($('#roamSub')) {
    const cloudCnt = (cloudPublicCfg.webdav_enabled ? 1 : 0) + (cloudPublicCfg.navidrome_enabled ? 1 : 0);
    $('#roamSub').textContent = enabledCnt > 0
      ? `已启用 ${enabledCnt} 个外部音源插件${cloudCnt ? ` · ${cloudCnt} 个私有云已连接` : ''}，可在顶部搜索与插件榜单畅听`
      : '兼容 MusicFree 标准 .js 插件与订阅链接，或直连你的 WebDAV / Navidrome 私有曲库';
  }
}

function renderPluginsPanel() {
  if (!window.LyraPlugins) return;
  const subs = window.LyraPlugins.listSubscriptions();
  const plugins = window.LyraPlugins.listPlugins();

  const subBox = $('#plgSubList');
  if (subBox) {
    if (!subs.length) {
      subBox.innerHTML = '<div class="plg-empty">暂无插件订阅链接（粘贴 .json 订阅地址后将自动记录，并可跨端同步至手机）</div>';
    } else {
      subBox.innerHTML = '';
      subs.forEach(s => {
        const div = document.createElement('div');
        div.className = 'plg-item';
        div.innerHTML = `
          <div class="plg-item-main">
            <div class="plg-item-title">${esc(s.name || '插件订阅源')} <span class="plg-cap-badge">${s.count || 0} 个插件</span></div>
            <div class="plg-item-sub">${esc(s.url)}</div>
          </div>
          <div class="plg-item-acts">
            <button type="button" class="btn-subtle btn-xs plg-sub-ref">更新</button>
            <button type="button" class="btn-subtle btn-xs danger plg-sub-del">移除</button>
          </div>`;
        div.querySelector('.plg-sub-ref').onclick = async () => {
          toast('正在更新订阅源…');
          try {
            const r = await window.LyraPlugins.installFromUrl(s.url);
            toast(`订阅更新完成：已加载 ${(r.installed || []).length} 个插件`);
          } catch (err) { toast('更新失败：' + (err.message || err)); }
        };
        div.querySelector('.plg-sub-del').onclick = async () => {
          await window.LyraPlugins.removeSubscription(s.url);
          toast('已移除订阅链接');
        };
        subBox.appendChild(div);
      });
    }
  }

  const listBox = $('#plgInstalledList');
  if (listBox) {
    if (!plugins.length) {
      listBox.innerHTML = '<div class="plg-empty">尚未安装任何音源插件，可先点击上方加载「官方开放电台示例插件」或粘贴你的订阅链接</div>';
    } else {
      listBox.innerHTML = '';
      plugins.forEach(p => {
        const caps = [];
        if (p.capabilities?.search) caps.push('搜索');
        if (p.capabilities?.media) caps.push('播放');
        if (p.capabilities?.lyric) caps.push('歌词');
        if (p.capabilities?.topLists) caps.push('榜单');
        if (p.capabilities?.importSheet) caps.push('歌单');
        if (p.capabilities?.comments) caps.push('乐评');
        const div = document.createElement('div');
        div.className = 'plg-item';
        div.innerHTML = `
          <div class="plg-item-main">
            <div class="plg-item-title">
              <span>${esc(p.platform)}</span>
              <span style="font-size:11px;color:var(--muted)">v${esc(p.version)}</span>
              ${caps.map(c => `<span class="plg-cap-badge">${c}</span>`).join('')}
              ${p.error ? `<span class="plg-cap-badge" style="color:#ff453a">加载异常</span>` : ''}
            </div>
            <div class="plg-item-sub">${esc(p.error || p.description || p.srcUrl || '本地导入插件')}</div>
          </div>
          <div class="plg-item-acts">
            <button type="button" class="btn-subtle btn-xs plg-test-btn">测速</button>
            <label class="switch-label"><input type="checkbox" class="plg-en-chk" ${p.enabled ? 'checked' : ''}><span>启用</span></label>
            <button type="button" class="btn-subtle btn-xs danger plg-del-btn">卸载</button>
          </div>`;
        div.querySelector('.plg-test-btn').onclick = async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true; btn.textContent = '测速中…';
          const r = await window.LyraPlugins.testPlugin(p.id);
          btn.disabled = false; btn.textContent = '测速';
          toast(r.ok ? `「${p.platform}」正常 · ${r.ms}ms (${r.detail})` : `「${p.platform}」异常：${r.error}`);
        };
        div.querySelector('.plg-en-chk').onchange = (e) => {
          window.LyraPlugins.setEnabled(p.id, e.target.checked);
        };
        div.querySelector('.plg-del-btn').onclick = async () => {
          await window.LyraPlugins.removePlugin(p.id);
          toast(`已卸载插件「${p.platform}」`);
        };
        listBox.appendChild(div);
      });
    }
  }
}

async function handleImportPluginUrl() {
  const url = ($('#plgUrlInput')?.value || '').trim();
  if (!url) { toast('请先粘贴 .json 订阅链接或 .js 插件地址'); return; }
  if (!confirmPluginDisclaimerOnce()) return;
  const btn = $('#plgImportUrlBtn');
  if (btn) btn.disabled = true;
  toast('正在解析并加载插件…');
  try {
    const res = await window.LyraPlugins.installFromUrl(url);
    $('#plgUrlInput').value = '';
    const okCnt = (res.installed || []).length;
    const failCnt = (res.failed || []).length;
    toast(failCnt ? `成功导入 ${okCnt} 个插件（${failCnt} 个跳过）` : `已成功导入 ${okCnt} 个音源插件！`);
  } catch (err) {
    toast('导入失败：' + (err.message || err));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleInstallExamplePlugin() {
  try {
    const installed = await window.LyraPlugins.installOfficialOpenPack();
    const names = Array.isArray(installed) ? installed.map(x => x.platform).join('、') : (installed?.platform || '开放音源');
    toast(`已装齐 ${Array.isArray(installed) ? installed.length : 1} 个官方开放插件：${names}`);
  } catch (err) {
    toast('加载官方开放插件包失败：' + (err.message || err));
  }
}

async function handlePluginFiles(files) {
  if (!files || !files.length) return;
  if (!confirmPluginDisclaimerOnce()) return;
  let count = 0;
  for (const file of files) {
    try {
      const text = await file.text();
      const trimmed = text.trim();
      if (file.name.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : (parsed.plugins || []);
        for (const it of list) {
          const u = typeof it === 'string' ? it : (it && it.url);
          if (u) { await window.LyraPlugins.installFromUrl(u); count++; }
        }
      } else {
        await window.LyraPlugins.installFromCode(text, { srcUrl: 'local://' + file.name });
        count++;
      }
    } catch (err) {
      toast(`导入 ${file.name} 失败：${err.message || err}`);
    }
  }
  if (count > 0) toast(`已成功导入 ${count} 个本地插件`);
}

if ($('#plgImportUrlBtn')) $('#plgImportUrlBtn').onclick = handleImportPluginUrl;
if ($('#plgUrlInput')) $('#plgUrlInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') handleImportPluginUrl(); });
if ($('#plgInstallExampleBtn')) $('#plgInstallExampleBtn').onclick = handleInstallExamplePlugin;
if ($('#plgRefreshSubsBtn')) $('#plgRefreshSubsBtn').onclick = async () => {
  toast('正在刷新全部插件订阅源…');
  const res = await window.LyraPlugins.refreshAllSubscriptions();
  const ok = res.filter(r => r.ok).length;
  toast(res.length ? `已刷新 ${ok}/${res.length} 个订阅源` : '暂无已保存的订阅源');
};
if ($('#plgDropZone')) {
  const dz = $('#plgDropZone');
  dz.onclick = () => $('#plgFileInput')?.click();
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    handlePluginFiles(e.dataTransfer?.files);
  });
}
if ($('#plgFileInput')) {
  $('#plgFileInput').onchange = async (e) => {
    await handlePluginFiles(e.target.files);
    e.target.value = '';
  };
}

async function loadCloudPanel() {
  try {
    const cfg = await fetch('/api/cloud/config').then(r => r.json());
    cloudPublicCfg = cfg;
    if ($('#cloudWebdavEnabled')) $('#cloudWebdavEnabled').checked = !!cfg.webdav_enabled;
    if ($('#cloudWebdavUrl')) $('#cloudWebdavUrl').value = cfg.webdav_url || '';
    if ($('#cloudWebdavUser')) $('#cloudWebdavUser').value = cfg.webdav_user || '';
    if ($('#cloudWebdavPass')) { $('#cloudWebdavPass').value = ''; $('#cloudWebdavPass').placeholder = cfg.webdav_has_pass ? '已安全保存密码（留空不变）' : '密码或应用授权码'; }
    if ($('#cloudNaviEnabled')) $('#cloudNaviEnabled').checked = !!cfg.navidrome_enabled;
    if ($('#cloudNaviUrl')) $('#cloudNaviUrl').value = cfg.navidrome_url || '';
    if ($('#cloudNaviUser')) $('#cloudNaviUser').value = cfg.navidrome_user || '';
    if ($('#cloudNaviPass')) { $('#cloudNaviPass').value = ''; $('#cloudNaviPass').placeholder = cfg.navidrome_has_pass ? '已安全保存密码（留空不变）' : '密码'; }
  } catch {}
}

async function saveCloudCfg(kind) {
  const payload = kind === 'webdav' ? {
    webdav_enabled: $('#cloudWebdavEnabled')?.checked,
    webdav_url: $('#cloudWebdavUrl')?.value.trim(),
    webdav_user: $('#cloudWebdavUser')?.value.trim(),
    webdav_pass: $('#cloudWebdavPass')?.value.trim(),
  } : {
    navidrome_enabled: $('#cloudNaviEnabled')?.checked,
    navidrome_url: $('#cloudNaviUrl')?.value.trim(),
    navidrome_user: $('#cloudNaviUser')?.value.trim(),
    navidrome_pass: $('#cloudNaviPass')?.value.trim(),
  };
  cloudPublicCfg = await fetch('/api/cloud/config', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(r => r.json());
  refreshPluginStatusUI();
  renderQuickChips();
}

if ($('#cloudWebdavSaveBtn')) $('#cloudWebdavSaveBtn').onclick = async () => { await saveCloudCfg('webdav'); toast('WebDAV 配置已保存'); };
if ($('#cloudNaviSaveBtn')) $('#cloudNaviSaveBtn').onclick = async () => { await saveCloudCfg('navidrome'); toast('Navidrome 配置已保存'); };
if ($('#cloudWebdavTestBtn')) $('#cloudWebdavTestBtn').onclick = async () => {
  await saveCloudCfg('webdav');
  toast('正在测试 WebDAV 连接…');
  const r = await fetch('/api/cloud/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'webdav' }) }).then(x => x.json());
  toast(r.ok ? r.message : (r.error || '连接失败'));
};
if ($('#cloudNaviTestBtn')) $('#cloudNaviTestBtn').onclick = async () => {
  await saveCloudCfg('navidrome');
  toast('正在测试 Navidrome / Subsonic 连接…');
  const r = await fetch('/api/cloud/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'navidrome' }) }).then(x => x.json());
  toast(r.ok ? r.message : (r.error || '连接失败'));
};

function renderPrefFolders() {
  const box = $('#prefFoldersList');
  if (!box) return;
  if (!localExtraFolders.length) {
    box.innerHTML = '<div class="plg-empty">暂未添加额外音乐文件夹（默认扫描 ~/.lyra/downloads）</div>';
    return;
  }
  box.innerHTML = '';
  localExtraFolders.forEach(fp => {
    const div = document.createElement('div');
    div.className = 'plg-item';
    div.innerHTML = `<div class="plg-item-main"><div class="plg-item-sub" style="color:var(--ink)">${esc(fp)}</div></div><button type="button" class="btn-subtle btn-xs danger">移除</button>`;
    div.querySelector('button').onclick = async () => {
      const r = await fetch('/api/local/folders', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: fp }) }).then(x => x.json());
      localExtraFolders = r.folders || [];
      renderPrefFolders();
      await loadLocalLibrary();
      toast('已移除关联目录');
    };
    box.appendChild(div);
  });
}

async function addLocalMusicFolder() {
  try {
    const res = await fetch('/api/local/folders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pick: true }),
    }).then(r => r.json());
    if (res.cancelled) return;
    if (!res.ok) {
      const manual = prompt('请输入本地音乐文件夹绝对路径（如 ~/Music）：');
      if (!manual || !manual.trim()) return;
      const r2 = await fetch('/api/local/folders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: manual.trim() }),
      }).then(x => x.json());
      if (!r2.ok) { toast(r2.error || '添加失败'); return; }
      localExtraFolders = r2.folders || [];
    } else {
      localExtraFolders = res.folders || [];
    }
    renderPrefFolders();
    await loadLocalLibrary();
    renderHomeLibraryTracks(localTracks);
    toast('已关联本地音乐文件夹并完成扫描');
  } catch {
    toast('添加音乐文件夹失败');
  }
}

if ($('#prefAddFolderBtn')) $('#prefAddFolderBtn').onclick = addLocalMusicFolder;
if ($('#localAddFolderBtn')) $('#localAddFolderBtn').onclick = addLocalMusicFolder;
if ($('#dailyAddFolderBtn')) $('#dailyAddFolderBtn').onclick = addLocalMusicFolder;
if ($('#pluginStatusPill')) $('#pluginStatusPill').onclick = () => openPreferences('plugins');
if ($('#roamPluginsBtn')) $('#roamPluginsBtn').onclick = () => openPreferences('plugins');
if ($('#openCloudBtn')) $('#openCloudBtn').onclick = () => openPreferences('cloud');
if ($('#roamCloudBtn')) $('#roamCloudBtn').onclick = () => openPreferences('cloud');
if ($('#cloudConfigBtn')) $('#cloudConfigBtn').onclick = () => openPreferences('cloud');
if ($('#chartsOpenPluginsBtn')) $('#chartsOpenPluginsBtn').onclick = () => openPreferences('plugins');
if ($('#chartsInstallExampleBtn')) $('#chartsInstallExampleBtn').onclick = handleInstallExamplePlugin;
if ($('#searchOpenPluginsBtn')) $('#searchOpenPluginsBtn').onclick = () => openPreferences('plugins');
if ($('#searchInstallExampleBtn')) $('#searchInstallExampleBtn').onclick = handleInstallExamplePlugin;
if ($('#importOpenPluginsBtn')) $('#importOpenPluginsBtn').onclick = () => openPreferences('plugins');

/* ------------------------------------------------------------------ */
/* Tri-Engine Cloud Sync & LAN Mobile Connect                          */
/* ------------------------------------------------------------------ */
function selectSyncProviderTab(prov) {
  currentSyncProvider = ['gist', 'webdav', 'supabase'].includes(prov) ? prov : 'gist';
  $$('#syncProviderTabs .seg-tab').forEach(b => b.classList.toggle('active', b.dataset.sprov === currentSyncProvider));
  $('#syncPaneGist').hidden = currentSyncProvider !== 'gist';
  $('#syncPaneWebdav').hidden = currentSyncProvider !== 'webdav';
  $('#syncPaneSupabase').hidden = currentSyncProvider !== 'supabase';
}
$$('#syncProviderTabs .seg-tab').forEach(b => { b.onclick = () => selectSyncProviderTab(b.dataset.sprov); });

let cachedLanUrl = '';
async function loadSyncPanel() {
  try {
    const [cfg, lan] = await Promise.all([
      fetch('/api/sync/config').then(r => r.json()),
      fetch('/api/sync/lan').then(r => r.json()),
    ]);
    selectSyncProviderTab(cfg.provider || 'gist');
    $('#syncGistId').value = cfg.gist_id || '';
    $('#syncGistToken').value = '';
    $('#syncGistToken').placeholder = cfg.gist_configured ? '已安全保存 Token（留空保持不变）' : 'ghp_xxxxxxxx...（需勾选 gist 权限）';
    $('#syncWebdavUrl').value = cfg.webdav_url || 'https://dav.jianguoyun.com/dav/Lyra/lyra-sync.json';
    $('#syncWebdavUser').value = cfg.webdav_user || '';
    $('#syncWebdavPass').value = '';
    $('#syncWebdavPass').placeholder = cfg.webdav_configured ? '已保存应用密码（留空保持不变）' : '应用授权码';
    $('#syncSupaUrl').value = cfg.supabase_url || '';
    $('#syncSupaEmail').value = cfg.supabase_email || '';
    $('#syncSupaKey').value = '';
    $('#syncSupaKey').placeholder = cfg.supabase_configured ? '已保存 Anon Key（留空不变）' : 'eyJhbGci...';
    if (cfg.last_sync_at) {
      const dt = new Date(cfg.last_sync_at * 1000).toLocaleString();
      $('#syncStatusLine').textContent = `${cfg.last_sync_status || '上次同步'} · ${dt}`;
    }
    cachedLanUrl = lan.lan_url || lan.local_url || '';
    $('#lanConnectInfo').innerHTML = `同 Wi-Fi 下以 <code>python run.py --lan</code> 启动后，手机浏览器访问 <code>${esc(cachedLanUrl)}</code> 即可作为原生 App 听歌同步`;
  } catch {}
}

async function saveSyncConfig() {
  const payload = {
    provider: currentSyncProvider,
    gist_token: $('#syncGistToken').value.trim(),
    gist_id: $('#syncGistId').value.trim(),
    webdav_url: $('#syncWebdavUrl').value.trim(),
    webdav_user: $('#syncWebdavUser').value.trim(),
    webdav_pass: $('#syncWebdavPass').value.trim(),
    supabase_url: $('#syncSupaUrl').value.trim(),
    supabase_anon_key: $('#syncSupaKey').value.trim(),
    supabase_email: $('#syncSupaEmail').value.trim(),
  };
  await fetch('/api/sync/config', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

$('#syncSaveCfgBtn').onclick = async () => {
  await saveSyncConfig();
  await loadSyncPanel();
  toast('云同步配置已保存');
};
$('#syncSupaLoginBtn').onclick = async () => {
  await saveSyncConfig();
  const res = await fetch('/api/sync/supabase/auth', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: $('#syncSupaEmail').value.trim(), password: $('#syncSupaPass').value }),
  }).then(r => r.json());
  if (res.error) toast(res.error);
  else toast(`已登录同步账号：${res.email}`);
};
async function executeCloudSync(direction) {
  await saveSyncConfig();
  toast('正在与云端合并歌单、听歌记录与品味…');
  const res = await fetch('/api/sync/run', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction }),
  }).then(r => r.json());
  if (res.error) { toast(res.error); return; }
  await refreshPlaylists();
  if (Array.isArray(res.plugin_subscriptions) && res.plugin_subscriptions.length && window.LyraPlugins) {
    await window.LyraPlugins.init().catch(() => {});
    const installedCount = window.LyraPlugins.listPlugins().length;
    if (installedCount === 0) {
      toast('检测到云端已同步插件订阅源，正在自动拉取插件…');
      await window.LyraPlugins.refreshAllSubscriptions().catch(() => {});
    }
  }
  loadStats();
  await loadSyncPanel();
  toast(`同步完成：${res.playlists} 个歌单、${res.history} 条播放记录`);
}
$('#syncRunMergeBtn').onclick = () => executeCloudSync('merge');
$('#syncRunPullBtn').onclick = () => executeCloudSync('pull');
$('#copyLanUrlBtn').onclick = () => {
  if (!cachedLanUrl) return;
  navigator.clipboard?.writeText(cachedLanUrl).then(() => toast(`已复制局域网地址：${cachedLanUrl}`)).catch(() => toast(cachedLanUrl));
};

/* ------------------------------------------------------------------ */
/* macOS Frosted Context Menu & Player More Menu                       */
/* ------------------------------------------------------------------ */
function closeAllMenus() {
  $('#ctxMenu').hidden = true;
  $('#playerMoreMenu').hidden = true;
  if ($('#immMoreMenu')) $('#immMoreMenu').hidden = true;
  if ($('#immTuningPop')) $('#immTuningPop').hidden = true;
  if ($('#dlQualityPop')) $('#dlQualityPop').hidden = true;
  if ($('#playQualPop')) $('#playQualPop').hidden = true;
}

function positionMenu(menuEl, x, y) {
  menuEl.hidden = false;
  menuEl.style.left = '0px';
  menuEl.style.top = '0px';
  const rect = menuEl.getBoundingClientRect();
  const left = Math.min(window.innerWidth - rect.width - 12, Math.max(12, x));
  const top = Math.min(window.innerHeight - rect.height - 12, Math.max(12, y));
  menuEl.style.left = `${left}px`;
  menuEl.style.top = `${top}px`;
}

function buildMenuHTML(items) {
  return items.map((it, idx) => {
    if (it.sep) return '<div class="ctx-sep"></div>';
    return `<button type="button" class="ctx-item ${it.danger ? 'danger' : ''}" data-midx="${idx}">
      ${it.icon || ''}<span>${esc(it.label)}</span>${it.hint ? `<span class="ctx-hint">${esc(it.hint)}</span>` : ''}
    </button>`;
  }).join('');
}

function openTrackMenu(track, x, y, opts = {}) {
  closeAllMenus();
  const isFav = favoriteIds.has(track.track_id);
  const primaryArtist = (track.singers || '').split('/')[0].split(',')[0].trim();
  const items = [
    { icon: SVG.play,      label: '立即播放', action: () => opts.onPlay && opts.onPlay() },
    { icon: SVG.queueNext, label: '下一首播放', action: () => enqueueNext(track) },
    { sep: true },
  ];
  if (!track.is_local) {
    items.push(
      { icon: isFav ? SVG.heartFill : SVG.heart, label: isFav ? '取消喜欢' : '喜欢', action: () => toggleFavorite(track) },
      { icon: SVG.plus, label: '添加到歌单…', action: () => openAddToPlaylistModal([track], `收藏《${track.song_name}》`) },
      { icon: SVG.comment, label: '查看曲目乐评', action: () => { setDock(true, 'comments'); loadCommentsForTrack(track); } },
      { icon: SVG.swap, label: '搜索其他插件版本', action: () => openAlternativesModal(track) },
    );
  }
  if (primaryArtist && primaryArtist !== '未知艺人' && primaryArtist !== '本地音乐') {
    items.push({ icon: SVG.search, label: `搜索艺人「${primaryArtist}」`, action: () => quickSearchKeyword(primaryArtist) });
  }
  items.push({ sep: true });
  if (track.is_local) {
    items.push({ icon: SVG.finder, label: '在访达中显示', action: () => revealInFinder(track.local_path, track.file_key) });
    if (track.writable !== false && track.local_path) {
      items.push({ icon: SVG.trash, label: '删除本地缓存文件', danger: true, action: () => deleteLocalTrack(track, opts.rowEl) });
    }
  } else if (!track.is_radio) {
    items.push({ icon: SVG.download, label: '缓存到本地（可选音质）', action: () => requestSingleDownload(track, null, { x, y }) });
  }
  if (opts.onRemove) {
    items.push({ icon: SVG.trash, label: '移出歌单', danger: true, action: () => opts.onRemove() });
  }

  const menu = $('#ctxMenu');
  menu.innerHTML = buildMenuHTML(items);
  menu.querySelectorAll('.ctx-item').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const it = items[Number(btn.dataset.midx)];
      closeAllMenus();
      it && it.action && it.action();
    };
  });
  positionMenu(menu, x, y);
}

function openPlayerMoreMenu(anchorEl) {
  const menu = $('#playerMoreMenu');
  if (!menu.hidden) { menu.hidden = true; return; }
  closeAllMenus();
  const cur = currentTrack();
  const sleepHint = sleepMode === 'track' ? '播完本首' : (sleepMode === 'time' ? `${Math.max(1, Math.ceil((sleepEndAt - Date.now()) / 60000))}m` : '关闭');
  const items = [];
  if (cur && !cur.is_local) {
    items.push(
      { icon: SVG.swap,     label: '切换音源 / 无损版本', action: () => openAlternativesModal(cur) },
      { icon: SVG.plus,     label: '添加到歌单…',        action: () => openAddToPlaylistModal([cur], `收藏《${cur.song_name}》`) },
      { icon: SVG.download, label: '下载当前歌曲（可选音质）', action: () => requestSingleDownload(cur, $('#npDlBtn')) },
      { sep: true },
    );
  }
  if (IS_NATIVE_MAC) {
    items.push(
      { icon: SVG.miniWin,  label: isMiniPlayerMode ? '恢复完整主窗口' : '切换悬浮迷你播放器', hint: '⌘⇧M', action: () => postNative({ type: 'toggleMiniMode' }) },
      { icon: SVG.deskLrc,  label: desktopLyricsState.visible ? '隐藏无框桌面歌词' : '显示无框桌面歌词', hint: desktopLyricsState.visible ? '开' : '关', action: () => postNative({ type: 'toggleDesktopLyrics' }) },
      { icon: SVG.lock,     label: desktopLyricsState.locked ? '解锁桌面歌词' : '锁定桌面歌词（穿透）', action: () => postNative({ type: 'toggleDesktopLyricsLock' }) },
      { icon: SVG.resetPos, label: '桌面歌词高级设置…', action: () => openPreferences('desktopLyrics') },
      { sep: true },
    );
  }
  items.push(
    { icon: SVG.splitPane, label: openCols.lyrics ? '隐藏侧栏歌词' : '展开侧栏歌词', action: () => toggleDockCol('lyrics') },
    { icon: SVG.comment,   label: openCols.comments ? '隐藏热评栏' : '展开热评栏', action: () => toggleDockCol('comments') },
    { icon: SVG.sliders,   label: '均衡器与倍速设置', hint: playbackSpeed !== 1 ? `${playbackSpeed}x` : '', action: () => { $('#eqModal').hidden = false; } },
    { icon: SVG.disc,      label: '切换全局诗意动效', hint: window.LyraFX ? (window.LyraFX.MODES.find(m => m.id === window.LyraFX.getMode())?.name || '关') : '', action: () => cyclePoeticFx() },
    { icon: SVG.download,  label: '下载管理列表', hint: dlCount ? `${dlCount}` : '', action: () => setDock(true, 'downloads') },
    { icon: SVG.moon,      label: '睡眠定时关闭', hint: sleepHint, action: () => { $('#sleepModal').hidden = false; } },
  );

  menu.innerHTML = buildMenuHTML(items);
  menu.querySelectorAll('.ctx-item').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const it = items[Number(btn.dataset.midx)];
      closeAllMenus();
      it && it.action && it.action();
    };
  });
  const rect = anchorEl.getBoundingClientRect();
  menu.hidden = false;
  const mRect = menu.getBoundingClientRect();
  positionMenu(menu, rect.right - mRect.width, rect.top - mRect.height - 10);
}

$('#playerMoreBtn').onclick = (e) => { e.stopPropagation(); openPlayerMoreMenu(e.currentTarget); };
document.addEventListener('click', (e) => {
  if (!e.target.closest('.ctx-menu') && !e.target.closest('.a-more') && !e.target.closest('#playerMoreBtn') && !e.target.closest('#immMoreBtn')) {
    closeAllMenus();
  }
});
window.addEventListener('resize', closeAllMenus);

/* ------------------------------------------------------------------ */
/* Stats, Home Local/Cloud Library, Listening Report & Open Radios     */
/* ------------------------------------------------------------------ */
function renderStatsData(st) {
  if (!st) return;
  $('#navLocalCount').textContent = String(st.local_count || 0);
}

async function loadStats() {
  try {
    const boot = await fetch('/api/bootstrap').then(r => r.json());
    if (boot.stats) renderStatsData(boot.stats);
  } catch {}
}

function sendTasteSignal(kind, track, extra = {}) {
  if (!track || !track.song_name) return;
  fetch('/api/taste/signal', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signal: kind, track }),
  }).catch(() => {});
}

async function openReportModal() {
  $('#reportModal').hidden = false;
  $('#reportBody').innerHTML = `<div class="loading-row"><span class="spin"></span> 正在整理你的听歌报告…</div>`;
  try {
    const rep = await fetch('/api/report').then(r => r.json());
    $('#reportSub').textContent = `${rep.month} 月度与累计听歌概览 · 数据仅保存在本机`;
    const maxAr = Math.max(1, ...(rep.top_artists || []).map(x => x.count));
    const maxHr = Math.max(1, ...(rep.hour_buckets || []).map(x => x.count));
    const arHtml = (rep.top_artists || []).length
      ? rep.top_artists.map(a => `
          <div class="rep-bar-row">
            <span class="rep-bar-label">${esc(a.name)}</span>
            <div class="rep-bar-track"><div class="rep-bar-fill" style="width:${Math.round(a.count / maxAr * 100)}%"></div></div>
            <span class="rep-bar-val">${a.count} 次</span>
          </div>`).join('')
      : '<div style="font-size:12px;color:var(--muted)">多听几首歌后，这里会生成你的常听歌手榜</div>';
    const hrHtml = (rep.hour_buckets || []).map(h => `
      <div class="rep-bar-row">
        <span class="rep-bar-label">${esc(h.label)}</span>
        <div class="rep-bar-track"><div class="rep-bar-fill" style="width:${Math.round(h.count / maxHr * 100)}%"></div></div>
        <span class="rep-bar-val">${h.count}</span>
      </div>`).join('');
    const songsHtml = (rep.top_songs || []).length
      ? rep.top_songs.map((s, i) => `
          <div class="sc-row">
            <span><b>${i + 1}.</b> ${esc(s.song_name)} <small style="color:var(--muted)">— ${esc(s.singers)}</small></span>
            <span style="font-family:var(--font-m);font-size:11px;color:var(--muted)">${s.count} 次</span>
          </div>`).join('')
      : '<div style="font-size:12px;color:var(--muted)">暂无单曲循环统计</div>';
    $('#reportBody').innerHTML = `
      <div class="report-grid">
        <div class="rep-stat"><b>${rep.month_plays}</b><span>本月播放</span></div>
        <div class="rep-stat"><b>${rep.total_minutes}m</b><span>累计聆听</span></div>
        <div class="rep-stat"><b>${rep.favorites_count}</b><span>收藏喜欢</span></div>
        <div class="rep-stat"><b>${rep.lossless_ratio}%</b><span>无损占比</span></div>
      </div>
      <div class="rep-section"><h4>常听歌手排行</h4>${arHtml}</div>
      <div class="rep-section"><h4>听歌时段分布（高峰：${esc(rep.peak_period)}）</h4>${hrHtml}</div>
      <div class="rep-section"><h4>单曲最常播放</h4>${songsHtml}</div>`;
  } catch {
    $('#reportBody').innerHTML = `<div class="loading-row">加载听歌报告失败，请稍后重试</div>`;
  }
}
$('#openReportBtn').onclick = openReportModal;
$('#reportModalClose').onclick = () => { $('#reportModal').hidden = true; };
$('#reportModal').addEventListener('click', (e) => { if (e.target.id === 'reportModal') $('#reportModal').hidden = true; });

/* ------------------------------------------------------------------ */
/* Live Playback Quality Switcher (Standard / High / Lossless / Hi-Res)*/
/* ------------------------------------------------------------------ */
function syncPlayQualityUI() {
  const btn = $('#npPlayQualBtn');
  if (btn) {
    btn.dataset.tier = playQuality;
    btn.title = `当前在线播放音质：${PLAY_QUAL_FULL[playQuality]}（点击实时切换）`;
  }
  if ($('#npPlayQualLbl')) $('#npPlayQualLbl').textContent = PLAY_QUAL_SHORT[playQuality] || '极高';
  $$('#playQualPop .pq-opt').forEach(b => b.classList.toggle('active', b.dataset.pq === playQuality));
  $$('#prefPlayQualityTabs [data-pref-pq]').forEach(b => b.classList.toggle('active', b.dataset.prefPq === playQuality));
}

async function setPlayQuality(tier, applyLive = true) {
  if (!PLAY_QUAL_SHORT[tier]) return;
  const changed = tier !== playQuality;
  playQuality = tier;
  localStorage.setItem('lyra_play_quality', tier);
  syncPlayQualityUI();
  if ($('#playQualPop')) $('#playQualPop').hidden = true;
  toast(`在线播放音质已切至：${PLAY_QUAL_FULL[tier]}`);

  const cur = currentTrack();
  if (applyLive && changed && cur && !cur.is_local && !cur.is_radio && cur.plugin_id && window.LyraPlugins) {
    const resumeAt = isFinite(audio.currentTime) ? audio.currentTime : 0;
    const wasPlaying = !audio.paused;
    cur._resolvedMedia = null;
    try {
      const m = await window.LyraPlugins.resolveMediaSource(cur, playQuality);
      if (m && m.url && currentTrack() && currentTrack().track_id === cur.track_id) {
        cur._resolvedMedia = m;
        cur.lossless = Boolean(m.lossless);
        cur.ext = m.ext || cur.ext;
        updateNowPlayingUI(cur);
        audio.src = buildProxyAudioUrl(m.url, m.headers || {});
        audio.playbackRate = playbackSpeed;
        const onLoaded = () => {
          if (resumeAt > 1 && isFinite(audio.duration) && resumeAt < audio.duration - 2) {
            audio.currentTime = resumeAt;
          }
          audio.removeEventListener('loadedmetadata', onLoaded);
        };
        audio.addEventListener('loadedmetadata', onLoaded);
        if (wasPlaying) audio.play().catch(() => {});
        toast(`已无缝切换至 ${m.qualityLabel || PLAY_QUAL_FULL[tier]}`);
      }
    } catch {}
  }
}

if ($('#npPlayQualBtn')) {
  $('#npPlayQualBtn').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#playQualPop');
    if (!pop) return;
    const wasHidden = pop.hidden;
    closeAllMenus();
    if (!wasHidden) return;
    syncPlayQualityUI();
    pop.hidden = false;
    const r = e.currentTarget.getBoundingClientRect();
    const pw = pop.offsetWidth || 268, ph = pop.offsetHeight || 256;
    pop.style.left = `${Math.max(12, Math.min(window.innerWidth - pw - 12, r.left + r.width / 2 - pw / 2))}px`;
    pop.style.top = `${Math.max(12, r.top - ph - 12)}px`;
  };
}
if ($('#playQualPop')) $('#playQualPop').addEventListener('click', (e) => e.stopPropagation());
if ($('#playQualCloseBtn')) $('#playQualCloseBtn').onclick = () => { $('#playQualPop').hidden = true; };
$$('#playQualPop .pq-opt').forEach(b => { b.onclick = () => setPlayQuality(b.dataset.pq, true); });
$$('#prefPlayQualityTabs [data-pref-pq]').forEach(b => { b.onclick = () => setPlayQuality(b.dataset.prefPq, true); });

/* ------------------------------------------------------------------ */
/* Daily Picks, Smart Roam FM & Taste Customizer (100% Clean Shell)    */
/* ------------------------------------------------------------------ */
const PRESET_TASTE_STYLES = ['Lo-Fi 专注', '古典钢琴', '深夜爵士', '氛围纯音', '独立流行', '电子律动', '华语经典', '民谣治愈'];
const PRESET_TASTE_ARTISTS = ['Piano', 'Lo-Fi', 'Jazz', 'Ambient', 'Classical', 'Acoustic', 'Indie', 'Electronic'];
let editingArtists = new Set();
let editingStyles = new Set();

function renderTastePills() {
  const wrap = $('#tastePills');
  if (!wrap) return;
  wrap.innerHTML = '';
  const tags = [...(tasteProfile.preferred_artists || []), ...(tasteProfile.preferred_styles || [])].slice(0, 3);
  tags.forEach(tag => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'taste-pill clickable';
    b.textContent = tag;
    b.title = `搜索「${tag}」`;
    b.onclick = () => quickSearchKeyword(tag);
    wrap.appendChild(b);
  });
}

function renderTastePicker() {
  const sWrap = $('#tasteStylePicks');
  if (sWrap) {
    sWrap.innerHTML = '';
    PRESET_TASTE_STYLES.forEach(st => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'taste-pick-btn' + (editingStyles.has(st) ? ' on' : '');
      b.textContent = st;
      b.onclick = () => { if (editingStyles.has(st)) editingStyles.delete(st); else editingStyles.add(st); renderTastePicker(); };
      sWrap.appendChild(b);
    });
  }
  const aWrap = $('#tasteArtistPicks');
  if (aWrap) {
    aWrap.innerHTML = '';
    [...new Set([...PRESET_TASTE_ARTISTS, ...editingArtists])].forEach(name => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'taste-pick-btn' + (editingArtists.has(name) ? ' on' : '');
      b.textContent = name;
      b.onclick = () => { if (editingArtists.has(name)) editingArtists.delete(name); else editingArtists.add(name); renderTastePicker(); };
      aWrap.appendChild(b);
    });
  }
  if ($('#tasteSelInfo')) $('#tasteSelInfo').textContent = `已选 ${editingStyles.size} 种风格 · ${editingArtists.size} 个关键词`;
}

if ($('#openTasteBtn')) $('#openTasteBtn').onclick = () => {
  editingArtists = new Set(tasteProfile.preferred_artists || []);
  editingStyles = new Set(tasteProfile.preferred_styles || []);
  renderTastePicker();
  $('#tasteModal').hidden = false;
};
if ($('#tasteModalClose')) $('#tasteModalClose').onclick = () => { $('#tasteModal').hidden = true; };
if ($('#tasteModal')) $('#tasteModal').addEventListener('click', (e) => { if (e.target.id === 'tasteModal') $('#tasteModal').hidden = true; });
if ($('#tasteCustomArtistForm')) $('#tasteCustomArtistForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#tasteCustomArtistInput').value.trim();
  if (!v) return;
  editingArtists.add(v);
  $('#tasteCustomArtistInput').value = '';
  renderTastePicker();
});
if ($('#tasteSaveBtn')) $('#tasteSaveBtn').onclick = async () => {
  const res = await fetch('/api/taste/profile', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferred_artists: [...editingArtists], preferred_styles: [...editingStyles], onboarded: true }),
  }).then(r => r.json());
  if (res.ok) {
    tasteProfile = res;
    renderTastePills();
    $('#tasteModal').hidden = true;
    await loadDailyPicks(dailySeed + 1);
    toast('已更新品味偏好并刷新今日精选');
  }
};

function seededShuffle(arr, seed) {
  const out = arr.slice();
  let s = (seed * 9301 + 49297) % 233280;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function loadDailyPicks(seed = 0) {
  dailySeed = seed;
  const ul = $('#dailyResults');
  if (!ul) return;
  const pool = [...localTracks];

  // Blend in tracks from enabled plugins' top lists cleanly
  if (window.LyraPlugins && window.LyraPlugins.getEnabledCount() > 0) {
    try {
      const groups = await window.LyraPlugins.getTopLists();
      const firstBoard = groups.find(g => (g.data || []).length)?.data?.[0];
      const firstPlg = groups.find(g => (g.data || []).length)?.pluginId;
      if (firstPlg && firstBoard) {
        const det = await window.LyraPlugins.getTopListDetail(firstPlg, firstBoard, 1);
        (det.tracks || []).slice(0, 18).forEach(t => pool.push(normalizeTrackMeta(t)));
      }
    } catch {}
  }

  // Score by taste preferences + shuffle deterministically per seed
  const kwList = [...(tasteProfile.preferred_artists || []), ...(tasteProfile.preferred_styles || [])].map(x => x.toLowerCase());
  const shuffled = seededShuffle(pool, seed + new Date().getDate());
  if (kwList.length) {
    shuffled.sort((a, b) => {
      const sa = kwList.some(k => `${a.song_name} ${a.singers} ${a.album}`.toLowerCase().includes(k)) ? 1 : 0;
      const sb = kwList.some(k => `${b.song_name} ${b.singers} ${b.album}`.toLowerCase().includes(k)) ? 1 : 0;
      return sb - sa;
    });
  }
  const seen = new Set();
  dailyTracks = [];
  for (const t of shuffled) {
    const k = trackDlKey(t) || t.track_id;
    if (!k || seen.has(k)) continue;
    seen.add(k);
    dailyTracks.push(t);
    if (dailyTracks.length >= 20) break;
  }

  if ($('#dailyCountHint')) $('#dailyCountHint').textContent = `${dailyTracks.length} 首`;
  if ($('#dailyHead')) $('#dailyHead').hidden = dailyTracks.length === 0;
  ul.innerHTML = '';
  if (!dailyTracks.length) {
    ul.innerHTML = `<li class="loading-row" style="padding:26px 14px">暂无本地或插件曲目 — 点击右侧开放网络电台可立即畅听，或前往「音源插件」一键装齐官方插件</li>`;
    return;
  }
  dailyTracks.forEach((t, idx) => {
    ul.appendChild(createTrackRow(t, {
      mode: t.is_local ? 'local' : 'daily',
      onPlay: () => { isRoamMode = false; startQueueFromList(dailyTracks, idx, `daily:${seed}`); },
    }));
  });
}

function renderHomeLibraryTracks(tracks) {
  localTracks = Array.isArray(tracks) ? tracks : localTracks;
  loadDailyPicks(dailySeed);
}

$('#dailyPlayAllBtn').onclick = () => {
  if (dailyTracks.length) { isRoamMode = false; startQueueFromList(dailyTracks, 0, `daily:${dailySeed}`); }
  else toast('今日精选为空，可先点击右侧开放电台或导入插件');
};
if ($('#dailyShuffleBtn')) $('#dailyShuffleBtn').onclick = () => {
  loadDailyPicks(dailySeed + 1);
  toast('已为你换一批今日精选');
};
if ($('#dailySaveBtn')) $('#dailySaveBtn').onclick = () => {
  if (!dailyTracks.length) { toast('当前暂无曲目可保存'); return; }
  openAddToPlaylistModal(dailyTracks, `保存今日精选 (${dailyTracks.length} 首)`, `今日精选 ${new Date().toISOString().slice(0, 10)}`);
};

async function startRoamFM() {
  const btn = $('#roamFmBtn');
  if (btn) btn.disabled = true;
  toast('正在为你编排私人漫游 FM…');
  try {
    const roamPool = [...dailyTracks, ...localTracks];
    if (roamPool.length < 10) {
      const rd = await fetch('/api/radios/lofi').then(r => r.json()).catch(() => ({ tracks: [] }));
      roamPool.push(...(rd.tracks || []));
    }
    const mixed = seededShuffle(roamPool, Date.now() % 10000).slice(0, 40);
    if (!mixed.length) { toast('暂未找到可漫游曲目'); return; }
    isRoamMode = true;
    startQueueFromList(mixed, 0, 'roam');
    setDock(true, 'queue');
    toast(`已开启私人漫游 FM（${mixed.length} 首连续播放）`);
  } finally {
    if (btn) btn.disabled = false;
  }
}
if ($('#roamFmBtn')) $('#roamFmBtn').onclick = startRoamFM;

function renderRadiosList(list) {
  const grid = $('#radioGrid');
  if (!grid) return;
  grid.innerHTML = '';
  (list || []).forEach(r => {
    const art = RADIO_ART[r.id] || { icon: SVG.radio, bg: 'linear-gradient(135deg,#243B55,#486E95)' };
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'radio-card';
    card.style.setProperty('--rc-bg', art.bg);
    const title = r.name || r.title || '开放电台';
    const desc = r.subtitle || r.desc || '全球公开音频流';
    const localCover = r.cover || `/static/assets/radios/${encodeURIComponent(r.id)}.png`;
    card.innerHTML = `
      <img class="radio-art-bg" src="${esc(localCover)}" alt="" loading="lazy" onerror="this.remove()">
      <div class="radio-scrim"></div>
      <div class="radio-top-row">
        <span class="radio-icon-badge">${art.icon}</span>
        <span class="radio-play-pill">${SVG.play}</span>
      </div>
      <div class="radio-text-wrap">
        <div class="radio-title">${esc(title)}</div>
        <div class="radio-desc">${esc(desc)}</div>
      </div>`;
    card.onclick = async () => {
      card.classList.add('loading');
      toast(`正在连接开放电台「${title}」…`);
      try {
        const data = await fetch(`/api/radios/${encodeURIComponent(r.id)}`).then(res => res.json());
        if (!(data.tracks || []).length) { toast('电台流暂时繁忙，请稍后再试'); return; }
        isRoamMode = false;
        startQueueFromList(data.tracks, 0, `radio:${r.id}`);
        setDock(true, 'queue');
        toast(`已开启「${title}」（${data.tracks.length} 个全球公开直播台）`);
      } catch {
        toast('电台连接失败，请检查网络');
      } finally {
        card.classList.remove('loading');
      }
    };
    grid.appendChild(card);
  });
}

async function loadRadios() {
  try {
    const list = await fetch('/api/radios').then(r => r.json());
    renderRadiosList(list);
  } catch {}
}

/* ------------------------------------------------------------------ */
/* Plugin-Powered Top Lists (Zero Built-in Commercial Charts)          */
/* ------------------------------------------------------------------ */
async function loadCharts(refresh = false) {
  const ul = $('#chartsResults');
  const pillsWrap = $('#chartPlatformPills');
  const emptyGuide = $('#chartsEmptyGuide');
  const head = $('#chartsHead');
  if (!window.LyraPlugins) return;

  if (refresh || !pluginChartGroups.length) {
    if (emptyGuide) emptyGuide.hidden = true;
    ul.innerHTML = `<li class="loading-row"><span class="spin"></span> 正在从已启用插件加载榜单…</li>`;
    try {
      pluginChartGroups = await window.LyraPlugins.getTopLists();
    } catch {
      pluginChartGroups = [];
    }
  }

  const flatBoards = [];
  pluginChartGroups.forEach(g => {
    (g.data || []).forEach(b => flatBoards.push({ pluginId: g.pluginId, pluginPlatform: g.pluginPlatform, groupTitle: g.title, item: b }));
  });

  pillsWrap.innerHTML = '';
  if (!flatBoards.length) {
    ul.innerHTML = '';
    if (head) head.hidden = true;
    if (emptyGuide) emptyGuide.hidden = false;
    $('#chartsSub').textContent = '尚未安装支持榜单功能的外部音源插件';
    return;
  }

  if (emptyGuide) emptyGuide.hidden = true;
  if (head) head.hidden = false;
  if (activeChartGroupIdx >= flatBoards.length) activeChartGroupIdx = 0;

  flatBoards.slice(0, 18).forEach((entry, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p-pill' + (idx === activeChartGroupIdx ? ' active' : '');
    btn.innerHTML = `${esc(entry.item.title || entry.groupTitle)} <span class="p-cnt">${esc(entry.pluginPlatform)}</span>`;
    btn.onclick = () => {
      activeChartGroupIdx = idx;
      $$('#chartPlatformPills .p-pill').forEach((n, i) => n.classList.toggle('active', i === idx));
      loadPluginTopListDetail(entry);
    };
    pillsWrap.appendChild(btn);
  });

  await loadPluginTopListDetail(flatBoards[activeChartGroupIdx]);
}

async function loadPluginTopListDetail(entry) {
  const ul = $('#chartsResults');
  ul.innerHTML = `<li class="loading-row"><span class="spin"></span> 正在加载「${esc(entry.item.title || entry.pluginPlatform)}」…</li>`;
  $('#chartsSub').textContent = `由已安装插件「${entry.pluginPlatform}」实时提供`;
  try {
    const detail = await window.LyraPlugins.getTopListDetail(entry.pluginId, entry.item, 1);
    activeChartTracks = (detail.tracks || []).map(normalizeTrackMeta);
    ul.innerHTML = '';
    if (!activeChartTracks.length) {
      ul.innerHTML = '<li class="loading-row">该榜单暂无曲目</li>';
      return;
    }
    activeChartTracks.forEach((t, idx) => {
      ul.appendChild(createTrackRow(t, {
        mode: 'chart',
        onPlay: () => { isRoamMode = false; startQueueFromList(activeChartTracks, idx, `plgchart:${entry.pluginId}:${idx}`); },
      }));
    });
  } catch (err) {
    ul.innerHTML = `<li class="loading-row">插件榜单加载失败：${esc(err.message || err)}</li>`;
  }
}

$('#chartsPlayAllBtn').onclick = () => {
  if (activeChartTracks.length) { isRoamMode = false; startQueueFromList(activeChartTracks, 0, 'plgchart'); }
};
$('#chartsSaveBtn').onclick = () => {
  if (activeChartTracks.length) openAddToPlaylistModal(activeChartTracks, `保存榜单 (${activeChartTracks.length} 首)`, '插件榜单精选');
};
$('#chartsRefreshBtn').onclick = () => loadCharts(true);

/* ------------------------------------------------------------------ */
/* Search, History & 57-Source Picker                                  */
/* ------------------------------------------------------------------ */
function initSearchHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem('soundtrack_search_hist') || '[]');
    if (Array.isArray(raw)) searchHistory = raw.slice(0, 12);
  } catch {}
  renderSearchHistory();
}

function addSearchHistory(kw) {
  kw = kw.trim();
  if (!kw) return;
  searchHistory = [kw, ...searchHistory.filter(x => x !== kw)].slice(0, 12);
  localStorage.setItem('soundtrack_search_hist', JSON.stringify(searchHistory));
  renderSearchHistory();
}

function renderSearchHistory() {
  const blk = $('#searchHistoryBlock');
  const wrap = $('#searchHistoryChips');
  blk.hidden = searchHistory.length === 0;
  wrap.innerHTML = '';
  searchHistory.forEach(kw => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tag-pill'; b.textContent = kw;
    b.onclick = () => quickSearchKeyword(kw);
    wrap.appendChild(b);
  });
}

$('#clearSearchHistBtn').onclick = () => {
  searchHistory = [];
  localStorage.removeItem('soundtrack_search_hist');
  renderSearchHistory();
};

function renderHotSearchChipsFromLocal() {
  const wrap = $('#hotSearchChips');
  if (!wrap) return;
  const words = [];
  const seen = new Set();
  const push = (w) => {
    const clean = (w || '').trim();
    if (!clean || clean === '本地音乐' || seen.has(clean) || words.length >= 10) return;
    seen.add(clean); words.push(clean);
  };
  localTracks.slice(0, 20).forEach(t => { push((t.singers || '').split('/')[0].trim()); push(t.song_name); });
  if (!words.length) ['Lo-Fi', 'Classical', 'Jazz', 'Ambient', 'Piano'].forEach(push);
  wrap.innerHTML = '';
  words.forEach(w => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tag-pill'; b.textContent = w;
    b.onclick = () => quickSearchKeyword(w);
    wrap.appendChild(b);
  });
}

function quickSearchKeyword(kw) {
  const q = String(kw || '').trim();
  if ($('#searchInput')) {
    $('#searchInput').value = q;
    $('#searchClearBtn').hidden = !q;
  }
  switchView('search');
  if (q) pushNavEntry({ view: 'search', playlistId: null, query: q });
  runSearch();
}

function hideSearchSuggest() {
  const pop = $('#searchSuggestPop');
  if (pop) pop.hidden = true;
  suggestItems = [];
  suggestActiveIdx = -1;
}

function renderSearchSuggest(items) {
  const pop = $('#searchSuggestPop');
  if (!pop) return;
  suggestItems = items || [];
  suggestActiveIdx = -1;
  if (!suggestItems.length) { pop.hidden = true; return; }
  pop.innerHTML = suggestItems.map((it, idx) => `
    <button type="button" class="sug-item" data-sidx="${idx}">
      <span class="sug-badge">本地</span>
      <span class="sug-title">${esc(it.title)}</span>
      <span class="sug-sub">${esc(it.subtitle || '')}</span>
    </button>`).join('');
  pop.querySelectorAll('.sug-item').forEach(btn => {
    btn.onmousedown = (e) => {
      e.preventDefault();
      const it = suggestItems[Number(btn.dataset.sidx)];
      if (!it) return;
      $('#searchInput').value = it.query;
      $('#searchClearBtn').hidden = false;
      hideSearchSuggest();
      runSearch();
    };
  });
  pop.hidden = false;
}

$('#searchInput').addEventListener('input', () => {
  const val = $('#searchInput').value.trim().toLowerCase();
  $('#searchClearBtn').hidden = !val;
  clearTimeout(suggestTimer);
  if (!val) { hideSearchSuggest(); return; }
  suggestTimer = setTimeout(() => {
    const localHits = localTracks
      .filter(t => `${t.song_name} ${t.singers} ${t.album}`.toLowerCase().includes(val))
      .slice(0, 6)
      .map(t => ({ title: t.song_name, subtitle: t.singers, query: t.song_name }));
    renderSearchSuggest(localHits);
  }, 120);
});

$('#searchInput').addEventListener('keydown', (e) => {
  const pop = $('#searchSuggestPop');
  if (pop && !pop.hidden && suggestItems.length) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      suggestActiveIdx = (suggestActiveIdx + 1) % suggestItems.length;
      pop.querySelectorAll('.sug-item').forEach((n, i) => n.classList.toggle('active', i === suggestActiveIdx));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      suggestActiveIdx = (suggestActiveIdx - 1 + suggestItems.length) % suggestItems.length;
      pop.querySelectorAll('.sug-item').forEach((n, i) => n.classList.toggle('active', i === suggestActiveIdx));
      return;
    }
    if (e.key === 'Enter' && suggestActiveIdx >= 0 && suggestItems[suggestActiveIdx]) {
      e.preventDefault();
      const it = suggestItems[suggestActiveIdx];
      $('#searchInput').value = it.query;
      hideSearchSuggest();
      runSearch();
      return;
    }
    if (e.key === 'Escape') { hideSearchSuggest(); return; }
  }
});
$('#searchInput').addEventListener('blur', () => setTimeout(hideSearchSuggest, 140));

$('#searchClearBtn').onclick = () => {
  $('#searchInput').value = '';
  $('#searchClearBtn').hidden = true;
  hideSearchSuggest();
  $('#searchInput').focus();
};

function renderQuickChips() {
  const lbl = $('#allSourcesLabel');
  if (!lbl) return;
  const enabledPlugins = window.LyraPlugins ? window.LyraPlugins.listPlugins().filter(p => p.enabled && !p.error) : [];
  const activePlgCount = selectedPluginIds.size ? [...selectedPluginIds].filter(id => enabledPlugins.some(p => p.id === id)).length : enabledPlugins.length;
  const parts = [];
  if (searchIncludeLocal) parts.push('本地');
  if (searchIncludeCloud && (cloudPublicCfg.webdav_enabled || cloudPublicCfg.navidrome_enabled)) parts.push('云盘');
  if (activePlgCount > 0) parts.push(`${activePlgCount}插件`);
  lbl.textContent = parts.length ? parts.join('·') : '检索范围';
}

function openSourcesModal() {
  $('#sourcesModal').hidden = false;
  renderSourceGrid();
}

function renderSourceGrid() {
  const grid = $('#sourceGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const enabledPlugins = window.LyraPlugins ? window.LyraPlugins.listPlugins().filter(p => p.enabled && !p.error && p.capabilities?.search) : [];
  const mkCard = (label, pill, active, onClick) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'src-card' + (active ? ' on' : '');
    card.innerHTML = `<span class="dot"></span><span class="src-name">${esc(label)}</span>${pill ? `<span class="pl-pill">${esc(pill)}</span>` : ''}`;
    card.onclick = () => { onClick(); renderSourceGrid(); renderQuickChips(); };
    grid.appendChild(card);
  };
  mkCard('本地 Hi-Fi 曲库', '离线', searchIncludeLocal, () => { searchIncludeLocal = !searchIncludeLocal; });
  mkCard('私有云盘 (WebDAV / Navidrome)', '私有云', searchIncludeCloud, () => { searchIncludeCloud = !searchIncludeCloud; });
  enabledPlugins.forEach(p => {
    const isOn = !selectedPluginIds.size || selectedPluginIds.has(p.id);
    mkCard(p.platform, '插件', isOn, () => {
      if (!selectedPluginIds.size) {
        enabledPlugins.forEach(x => { if (x.id !== p.id) selectedPluginIds.add(x.id); });
      } else if (selectedPluginIds.has(p.id)) {
        selectedPluginIds.delete(p.id);
      } else {
        selectedPluginIds.add(p.id);
        if (selectedPluginIds.size === enabledPlugins.length) selectedPluginIds.clear();
      }
    });
  });
  const totalActive = (searchIncludeLocal ? 1 : 0) + (searchIncludeCloud ? 1 : 0) + (selectedPluginIds.size || enabledPlugins.length);
  if ($('#sourcesSelectedInfo')) $('#sourcesSelectedInfo').textContent = `已启用 ${totalActive} 个检索源（${enabledPlugins.length} 个插件可用）`;
}

$('#allSourcesBtn').onclick = openSourcesModal;
$('#sourcesModalClose').onclick = () => { $('#sourcesModal').hidden = true; };
$('#sourcesModalDone').onclick = () => { $('#sourcesModal').hidden = true; };
if ($('#sourcesManagePluginsBtn')) $('#sourcesManagePluginsBtn').onclick = () => { $('#sourcesModal').hidden = true; openPreferences('plugins'); };
$('#sourcesModal').addEventListener('click', (e) => { if (e.target.id === 'sourcesModal') $('#sourcesModal').hidden = true; });

$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch(); });

/* ------------------------------------------------------------------ */
/* Metadata Sanitization, Deduplication & Ringtone/Preview Filter      */
/* ------------------------------------------------------------------ */
const COVER_GRADS = [
  'linear-gradient(135deg,#5E5CE6 0%,#8E8CF8 100%)',
  'linear-gradient(135deg,#3B82F6 0%,#6366F1 100%)',
  'linear-gradient(135deg,#6D28D9 0%,#A78BFA 100%)',
  'linear-gradient(135deg,#0EA5E9 0%,#6366F1 100%)',
  'linear-gradient(135deg,#475569 0%,#64748B 100%)',
  'linear-gradient(135deg,#4F46E5 0%,#9333EA 100%)',
];
function coverGradFor(seed) {
  let h = 0;
  const s = String(seed || 'Lyra');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COVER_GRADS[h % COVER_GRADS.length];
}
function cleanAlbum(raw) {
  const s = String(raw || '').trim();
  if (!s || ['null', 'none', 'nil', 'n/a', 'undefined', '-', '—', '未知专辑'].includes(s.toLowerCase())) return '单曲';
  return s;
}
function parseDurSecs(raw) {
  if (typeof raw === 'number' && isFinite(raw) && raw > 0) return Math.round(raw);
  const s = String(raw || '').trim();
  if (!s || s.toLowerCase() === 'null' || s === '—' || s === '-') return 0;
  const parts = s.split(':').map(x => Number(x));
  if (parts.some(x => Number.isNaN(x))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts.length === 1 ? parts[0] : 0;
}
function cleanDur(raw, secHint = 0) {
  const sec = secHint > 0 ? Math.round(secHint) : parseDurSecs(raw);
  if (sec > 0) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const r = sec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${m}:${String(r).padStart(2, '0')}`;
  }
  const s = String(raw || '').trim();
  if (!s || s === '0:00' || s === '00:00' || s === '00:00:00' || s.toLowerCase() === 'null') return '—';
  return s.replace(/^00:0?/, '');
}
function normalizeTrackMeta(t) {
  if (!t || typeof t !== 'object') return t;
  t.album = cleanAlbum(t.album);
  const sec = t.duration_sec > 0 ? t.duration_sec : parseDurSecs(t.duration);
  t.duration_sec = sec;
  t.duration = cleanDur(t.duration, sec);
  const titleL = String(t.song_name || '').toLowerCase();
  t.is_preview = Boolean(t.is_preview || (sec > 0 && sec < 62) || /(彩铃|铃声|片段|高潮版|30秒|试听版)/.test(titleL));
  return t;
}
function mergeKeyFor(t) {
  const norm = (x) => String(x || '').toLowerCase()
    .replace(/[\(\[（【].*?[\)\]）】]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
  const title = norm(t.song_name);
  const artist = norm(String(t.singers || '').split(/[\/,&、]/)[0]);
  return `${title}::${artist}`;
}

function renderSearchTopMatch() {
  const box = $('#searchTopMatch');
  if (!box) return;
  const visible = getFilteredSearchResults();
  if (!visible.length) { box.hidden = true; return; }
  const top = visible.find(t => t.lossless) || visible[0];
  const primaryArtist = (top.singers || '').split('/')[0].split(',')[0].trim();
  const csrc = coverSrcFor(top);
  const srcList = (top._merged_sources || [top]).map(x => x.source_label || x.source).filter(Boolean);
  const srcSummary = srcList.length > 1 ? `${srcList[0]} 等 ${srcList.length} 源` : (srcList[0] || '');
  box.innerHTML = `
    <div class="tm-cover" style="${csrc ? '' : `background:${coverGradFor(top.song_name)};color:#fff`}">${csrc ? `<img src="${csrc}">` : SVG.note}</div>
    <div class="tm-info">
      <div class="tm-eyebrow">最佳匹配${top.lossless ? ' · 无损音质' : ''}</div>
      <div class="tm-title">${esc(top.song_name)}</div>
      <div class="tm-sub">${esc(top.singers)}${top.album && top.album !== '单曲' ? ' · ' + esc(top.album) : ''}${srcSummary ? ' · ' + esc(srcSummary) : ''}</div>
    </div>
    <div class="tm-actions">
      <button type="button" class="btn-accent" id="tmPlayBtn">${SVG.play}<span>立即播放</span></button>
      ${primaryArtist && primaryArtist !== '未知艺人' ? `<button type="button" class="btn-subtle" id="tmArtistBtn">看歌手全部</button>` : ''}
    </div>`;
  box.hidden = false;
  box.querySelector('#tmPlayBtn').onclick = () => {
    const idx = visible.indexOf(top);
    isRoamMode = false;
    startQueueFromList(visible, Math.max(0, idx), `search:${activeSearchId}`);
  };
  const aBtn = box.querySelector('#tmArtistBtn');
  if (aBtn) aBtn.onclick = () => quickSearchKeyword(primaryArtist);
}

function getFilteredSearchResults() {
  let list = searchResults;
  if (!showPreviewTracks) list = list.filter(t => !t.is_preview);
  if (searchFilterMode === 'lossless') list = list.filter(t => t.lossless);
  return list;
}

function updateSearchToolbarSummary() {
  const previewCount = searchResults.filter(t => t.is_preview).length;
  const pvBtn = $('#togglePreviewFilterBtn');
  if (pvBtn) {
    if (previewCount > 0) {
      pvBtn.hidden = false;
      pvBtn.textContent = showPreviewTracks ? `隐藏 ${previewCount} 个彩铃片段` : `已折叠 ${previewCount} 个彩铃片段`;
    } else {
      pvBtn.hidden = true;
    }
  }
  const visible = getFilteredSearchResults();
  const parts = [];
  if (searchFilterMode === 'lossless') parts.push(`无损 ${visible.length} 首`);
  else parts.push(`共 ${visible.length} 首`);
  if (mergedDuplicateCount > 0) parts.push(`已合并 ${mergedDuplicateCount} 条重复`);
  $('#searchToolbarMeta').textContent = parts.join(' · ');
}

function rerenderSearchResults() {
  const list = getFilteredSearchResults();
  const ul = $('#results');
  ul.innerHTML = '';
  searchKbdIndex = -1;
  list.forEach((t, idx) => {
    ul.appendChild(createTrackRow(t, {
      onPlay: () => { isRoamMode = false; startQueueFromList(list, idx, `search:${activeSearchId}`); },
    }));
  });
  renderSearchTopMatch();
  updateSearchToolbarSummary();
}

$$('#searchFilterTabs .seg-tab').forEach(btn => {
  btn.onclick = () => {
    searchFilterMode = btn.dataset.sfilter;
    $$('#searchFilterTabs .seg-tab').forEach(b => b.classList.toggle('active', b === btn));
    rerenderSearchResults();
  };
});
$('#togglePreviewFilterBtn').onclick = () => {
  showPreviewTracks = !showPreviewTracks;
  rerenderSearchResults();
};

async function runSearch() {
  const q = $('#searchInput').value.trim();
  if (!q) return;
  hideSearchSuggest();
  addSearchHistory(q);

  activeSearchId += 1;
  const mySearchId = activeSearchId;
  searchResults = [];
  mergedDuplicateCount = 0;
  showPreviewTracks = true;
  searchKbdIndex = -1;
  searchFilterMode = 'all';
  $$('#searchFilterTabs .seg-tab').forEach(b => b.classList.toggle('active', b.dataset.sfilter === 'all'));

  $('#results').innerHTML = '';
  $('#searchTopMatch').hidden = true;
  $('#placeholder').hidden = true;
  $('#resultsHead').hidden = false;
  $('#searchToolbar').hidden = true;

  const mergeMap = new Map();
  const pushTrack = (raw) => {
    const t = normalizeTrackMeta({ ...raw });
    const key = mergeKeyFor(t);
    const existing = key && !key.startsWith('::') ? mergeMap.get(key) : null;
    if (existing && !t.is_local && !existing.is_local) {
      mergedDuplicateCount++;
      existing._merged_sources = existing._merged_sources || [{ ...existing }];
      existing._merged_sources.push(t);
      if (!existing.lossless && t.lossless) {
        const ref = existing._merged_sources;
        Object.assign(existing, t);
        existing._merged_sources = ref;
      }
    } else {
      t._merged_sources = [{ ...t }];
      if (key && !key.startsWith('::') && !t.is_local) mergeMap.set(key, t);
      searchResults.push(t);
    }
  };

  setStatus('#searchStatus', true, '正在检索本地、私有云与已启用插件…');

  // 1. Instant Local Hi-Fi Library search (0ms)
  if (searchIncludeLocal) {
    if (!localTracks.length) {
      try { const ld = await fetch('/api/downloads/local').then(r => r.json()); localTracks = ld.tracks || []; } catch {}
    }
    const ql = q.toLowerCase();
    localTracks
      .filter(t => `${t.song_name} ${t.singers} ${t.album}`.toLowerCase().includes(ql))
      .forEach(pushTrack);
    if (searchResults.length) {
      $('#searchToolbar').hidden = false;
      rerenderSearchResults();
    }
  }

  // 2. Parallel Personal Cloud + External Plugins search
  const tasks = [];
  if (searchIncludeCloud && (cloudPublicCfg.webdav_enabled || cloudPublicCfg.navidrome_enabled)) {
    tasks.push(
      fetch(`/api/cloud/search?q=${encodeURIComponent(q)}`).then(r => r.json()).then(d => {
        if (mySearchId !== activeSearchId) return;
        (d.tracks || []).forEach(pushTrack);
      }).catch(() => {})
    );
  }
  if (window.LyraPlugins) {
    const pluginIds = selectedPluginIds.size ? [...selectedPluginIds] : null;
    tasks.push(
      window.LyraPlugins.search(q, 1, 'music', { pluginIds }).then(res => {
        if (mySearchId !== activeSearchId) return;
        (res.items || []).forEach(pushTrack);
      }).catch(() => {})
    );
  }

  await Promise.all(tasks);
  if (mySearchId !== activeSearchId) return;

  setStatus('#searchStatus', false, '');
  if (!searchResults.length) {
    $('#resultsHead').hidden = true;
    $('#searchToolbar').hidden = true;
    $('#placeholder').hidden = false;
    const plgCount = window.LyraPlugins ? window.LyraPlugins.getEnabledCount() : 0;
    $('#placeholder').querySelector('h2').textContent = '没有找到匹配曲目';
    $('#placeholder').querySelector('p').textContent = plgCount > 0
      ? '换个关键词试试，或前往偏好设置添加更多音源插件。'
      : '本地曲库中未找到匹配项；点击下方导入外部音源插件或连接私有云即可检索更多曲目。';
    refreshPluginStatusUI();
  } else {
    $('#searchToolbar').hidden = false;
    rerenderSearchResults();
  }
}

$('#searchPlayAllBtn').onclick = () => {
  const list = getFilteredSearchResults();
  if (list.length) { isRoamMode = false; startQueueFromList(list, 0, `search:${activeSearchId}`); }
};
$('#searchSaveAllBtn').onclick = () => {
  const list = getFilteredSearchResults();
  const kw = $('#searchInput').value.trim();
  if (list.length) openAddToPlaylistModal(list, `保存 ${list.length} 首搜索结果`, kw ? `搜索：${kw}` : '');
};

function setStatus(selector, busy, text) {
  const el = $(selector);
  if (el) el.innerHTML = (busy ? '<span class="spin"></span>' : '') + esc(text || '');
}

/* ------------------------------------------------------------------ */
/* Time-Aware Curated Plaza, Plugin Sheet Import & Text Creator (v2.1) */
/* ------------------------------------------------------------------ */
const CURATED_PLAZA_ITEMS = [
  { id: 'focus',      name: '深度专注 · 论文与编码', desc: 'Lo-Fi 节拍与纯净器乐伴读', tag: '专注', radio: 'lofi',       query: 'lofi study',    cover: '/static/assets/radios/focus_study.jpg',     slots: [1, 2, 3] },
  { id: 'classical',  name: '古典钢琴 · 殿堂无损',   desc: '巴赫、肖邦与舒伯特公版名录', tag: '古典', radio: 'classical',  query: 'piano classical', cover: '/static/assets/radios/chinese_classic.jpg', slots: [0, 1, 2] },
  { id: 'night',      name: '深夜微醺 · 爵士治愈',   desc: '午夜爵士、人声轻叹与慢摇',   tag: '深夜', radio: 'jazz',       query: 'jazz chill',    cover: '/static/assets/radios/night_chill.jpg',     slots: [4, 5] },
  { id: 'ambient',    name: '纯净白噪 · 阅读冥想',   desc: '空灵氛围音景与自然呼吸感',   tag: '冥想', radio: 'ambient',    query: 'ambient',       cover: '/static/assets/radios/cantonese.jpg',       slots: [0, 4, 5] },
  { id: 'workout',    name: '律动充能 · 电子节拍',   desc: '高燃合成器与运动节拍精选',   tag: '动感', radio: 'electronic', query: 'electronic',    cover: '/static/assets/radios/workout.jpg',         slots: [2, 3] },
  { id: 'indie_pop',  name: '全球独立 · 新声发现',   desc: '来自开放流媒体的热播独立单曲', tag: '流行', radio: 'pop',        query: 'pop indie',     cover: '/static/assets/radios/global_pop.jpg',      slots: [1, 2, 3, 4] },
];

function getTimePeriodInfo() {
  const h = new Date().getHours();
  const slot = Math.floor(h / 4);
  const labels = ['凌晨静谧 (0-4时)', '清晨醒耳 (4-8时)', '上午高效 (8-12时)', '午后漫游 (12-16时)', '傍晚微风 (16-20时)', '深夜治愈 (20-24时)'];
  return { slot, label: labels[slot] || '时变推荐' };
}

function renderCuratedPlazaGrid() {
  const grid = $('#plazaCuratedGrid');
  if (!grid) return;
  const info = getTimePeriodInfo();
  if ($('#plazaCuratedPeriod')) $('#plazaCuratedPeriod').textContent = `${info.label} · 每 4 小时随时间自动轮换曲目`;
  const ranked = [...CURATED_PLAZA_ITEMS].sort((a, b) => (b.slots.includes(info.slot) ? 1 : 0) - (a.slots.includes(info.slot) ? 1 : 0));
  grid.innerHTML = '';
  ranked.forEach(pl => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'curated-card';
    const badge = pl.slots.includes(info.slot) ? `${pl.tag} · 此时推荐` : pl.tag;
    card.innerHTML = `
      <img class="curated-card-bg" src="${esc(pl.cover)}" alt="" loading="lazy">
      <span class="curated-tag">${esc(badge)}</span>
      <span class="curated-play">${SVG.playLg}</span>
      <div class="curated-meta">
        <strong>${esc(pl.name)}</strong>
        <small>${esc(pl.desc)}</small>
      </div>`;
    card.onclick = () => openCuratedPlazaItem(pl, false);
    grid.appendChild(card);
  });
}

async function openCuratedPlazaItem(pl, forceRefresh = false) {
  activeCuratedMeta = pl;
  if (forceRefresh) curatedSeed += 1;
  activeImportId += 1;
  const myId = activeImportId;
  $('#plazaGridWrap').hidden = true;
  $('#importResultsWrap').hidden = false;
  $('#importPlaceholder').hidden = true;
  $('#importHead').hidden = false;
  $('#importToolbar').hidden = false;
  if ($('#importBackPlazaBtn')) $('#importBackPlazaBtn').hidden = false;
  if ($('#importRefreshCuratedBtn')) $('#importRefreshCuratedBtn').hidden = false;
  $('#importPlName').textContent = pl.name;
  $('#importToolbarMeta').textContent = '正在汇聚开放电台与已启用插件曲目…';
  $('#importResults').innerHTML = `<li class="loading-row"><span class="spin"></span> 正在加载「${esc(pl.name)}」…</li>`;
  setStatus('#importStatus', true, `正在加载时变策展歌单「${pl.name}」…`);

  const pool = [];
  if (window.LyraPlugins && window.LyraPlugins.getEnabledCount() > 0) {
    try {
      const sr = await window.LyraPlugins.search(pl.query, 1, 'music', { timeoutMs: 8000 });
      (sr.items || []).forEach(t => pool.push(normalizeTrackMeta(t)));
    } catch {}
  }
  try {
    const rd = await fetch(`/api/radios/${encodeURIComponent(pl.radio)}`).then(r => r.json());
    (rd.tracks || []).slice(0, 10).forEach(t => pool.push(normalizeTrackMeta(t)));
  } catch {}
  if (myId !== activeImportId) return;

  const info = getTimePeriodInfo();
  importResults = seededShuffle(pool, info.slot * 17 + curatedSeed).slice(0, 30);
  importPlaylistMeta = { name: pl.name };
  renderImportedList(pl.name);
  $('#importToolbarMeta').textContent = `${importResults.length} 首 · ${info.label}`;
  setStatus('#importStatus', false, `已加载「${pl.name}」共 ${importResults.length} 首`);
}

if ($('#importBackPlazaBtn')) $('#importBackPlazaBtn').onclick = () => {
  if ($('#importBackPlazaBtn')) $('#importBackPlazaBtn').hidden = true;
  if ($('#importRefreshCuratedBtn')) $('#importRefreshCuratedBtn').hidden = true;
  setImportSubTab('plaza');
};
if ($('#importRefreshCuratedBtn')) $('#importRefreshCuratedBtn').onclick = () => {
  if (activeCuratedMeta) openCuratedPlazaItem(activeCuratedMeta, true);
};

function setImportSubTab(tab) {
  importTab = tab;
  $$('.seg-tab[data-itab]').forEach(b => b.classList.toggle('active', b.dataset.itab === tab));
  if ($('#importLinkBox')) $('#importLinkBox').hidden = tab !== 'link';
  if ($('#importTextBox')) $('#importTextBox').hidden = tab !== 'text';
  if ($('#plazaGridWrap')) $('#plazaGridWrap').hidden = tab !== 'plaza';
  if ($('#importResultsWrap')) $('#importResultsWrap').hidden = tab === 'plaza';
  if ($('#importToolbar')) $('#importToolbar').hidden = tab === 'plaza' || importResults.length === 0;
  if (tab === 'plaza') renderCuratedPlazaGrid();
}
if ($('#itabPlaza')) $('#itabPlaza').onclick = () => setImportSubTab('plaza');
if ($('#itabLink')) $('#itabLink').onclick = () => setImportSubTab('link');
if ($('#itabText')) $('#itabText').onclick = () => setImportSubTab('text');

if ($('#importForm')) {
  $('#importForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = ($('#importUrlInput')?.value || '').trim();
    if (!raw) { toast('请先粘贴歌单链接或 ID'); return; }
    if (!window.LyraPlugins || !window.LyraPlugins.getEnabledCount()) {
      toast('请先在「偏好设置 → 音源插件」中导入支持歌单解析的插件');
      openPreferences('plugins');
      return;
    }
    setStatus('#importStatus', true, '正在调用已启用插件解析歌单…');
    try {
      const res = await window.LyraPlugins.importMusicSheet(raw);
      if (!res || !(res.tracks || []).length) {
        setStatus('#importStatus', false, '当前插件未解析出歌单曲目');
        toast('未解析到曲目，请确认链接格式或导入对应插件');
        return;
      }
      importResults = res.tracks.map(normalizeTrackMeta);
      importPlaylistMeta = { name: `${res.pluginPlatform} 导入歌单` };
      renderImportedList(importPlaylistMeta.name);
      setStatus('#importStatus', false, `已通过插件「${res.pluginPlatform}」解析 ${importResults.length} 首曲目`);
    } catch (err) {
      setStatus('#importStatus', false, '');
      toast('歌单解析失败：' + (err.message || err));
    }
  });
}

function renderImportedList(title) {
  const ul = $('#importResults');
  ul.innerHTML = '';
  $('#importPlaceholder').hidden = importResults.length > 0;
  $('#importHead').hidden = importResults.length === 0;
  $('#importToolbar').hidden = importResults.length === 0;
  $('#importPlName').textContent = title || '导入歌单';
  $('#importToolbarMeta').textContent = `${importResults.length} 首`;
  importResults.forEach((t, idx) => {
    ul.appendChild(createTrackRow(t, {
      onPlay: () => { isRoamMode = false; startQueueFromList(importResults, idx, `import:${activeImportId}`); },
    }));
  });
}

if ($('#importTextRunBtn')) {
  $('#importTextRunBtn').onclick = async () => {
    const raw = ($('#importTextArea')?.value || '').trim();
    if (!raw) { toast('请先粘贴歌曲清单（每行一首：歌名 - 歌手）'); return; }
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 60);
    activeImportId += 1;
    importResults = [];
    setStatus('#importStatus', true, `正在匹配 ${lines.length} 首曲目…`);
    for (const line of lines) {
      const parts = line.split(/\s*[-—–]\s*/);
      const song = (parts[0] || line).trim();
      const artist = (parts[1] || '').trim();
      const localMatch = localTracks.find(t =>
        t.song_name.toLowerCase().includes(song.toLowerCase()) &&
        (!artist || t.singers.toLowerCase().includes(artist.toLowerCase()))
      );
      if (localMatch) {
        importResults.push(localMatch);
        continue;
      }
      let matched = null;
      if (window.LyraPlugins && window.LyraPlugins.getEnabledCount() > 0) {
        try {
          const r = await window.LyraPlugins.search(`${song} ${artist}`.trim(), 1, 'music', { timeoutMs: 5000 });
          if (r.items && r.items.length) matched = normalizeTrackMeta(r.items[0]);
        } catch {}
      }
      importResults.push(matched || normalizeTrackMeta({
        track_id: 'txt:' + Math.random().toString(36).slice(2, 10),
        song_name: song,
        singers: artist || '待匹配',
        album: '纯文本导入',
        duration: '',
        source_label: '待插件匹配',
      }));
    }
    const name = ($('#importTextPlName')?.value || '').trim() || `文本导入歌单 (${importResults.length} 首)`;
    importPlaylistMeta = { name };
    renderImportedList(name);
    setStatus('#importStatus', false, `已整理 ${importResults.length} 首曲目`);
  };
}

$('#importPlayAllBtn').onclick = () => {
  if (importResults.length) { isRoamMode = false; startQueueFromList(importResults, 0, `import:${activeImportId}`); }
};
$('#importSaveBtn').onclick = () => {
  if (!importResults.length) return;
  openAddToPlaylistModal(importResults, `保存 ${importResults.length} 首曲目到歌单`, importPlaylistMeta?.name || '');
};

/* ------------------------------------------------------------------ */
/* History & Local Offline Downloaded Library                          */
/* ------------------------------------------------------------------ */
async function loadHistory() {
  try {
    const data = await fetch('/api/history').then(r => r.json());
    historyTracks = data.tracks || [];
    $('#historyMeta').textContent = `${historyTracks.length} 首播放记录`;
    const ul = $('#historyResults');
    ul.innerHTML = '';
    $('#historyHead').hidden = historyTracks.length === 0;
    $('#historyPlaceholder').hidden = historyTracks.length > 0;
    historyTracks.forEach((t, idx) => {
      ul.appendChild(createTrackRow(t, {
        onPlay: () => { isRoamMode = false; startQueueFromList(historyTracks, idx, 'history'); },
      }));
    });
  } catch {}
}

function recordHistory(track) {
  if (!track || !track.track_id || track.is_local) return;
  fetch('/api/history', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: track.token || null, track_id: track.track_id, track }),
  }).catch(() => {});
}

$('#historyPlayAllBtn').onclick = () => {
  if (historyTracks.length) { isRoamMode = false; startQueueFromList(historyTracks, 0, 'history'); }
  else toast('暂无播放记录');
};
$('#historyClearBtn').onclick = async () => {
  if (!historyTracks.length) return;
  if (!confirm('确定清空最近播放记录吗？')) return;
  await fetch('/api/history', { method: 'DELETE' });
  await loadHistory();
  toast('已清空播放记录');
};

async function loadLocalLibrary() {
  localViewTab = 'local';
  syncLocalCloudTabsUI();
  try {
    const data = await fetch('/api/downloads/local').then(r => r.json());
    localTracks = data.tracks || [];
    localExtraFolders = data.folders || [];
    if (Array.isArray(data.local_keys)) {
      downloadedTrackKeys = new Set(data.local_keys.filter(Boolean));
    } else {
      downloadedTrackKeys = new Set(localTracks.map(t => t.dl_key || trackDlKey(t)).filter(Boolean));
    }
    syncNowPlayingDlBtn();
    const dupCnt = Number(data.duplicate_count || 0);
    $('#navLocalCount').textContent = String(localTracks.length);
    $('#localHeroTag').textContent = '本地 Hi-Fi 曲库';
    $('#localHeroTitle').textContent = '本地曲库';
    $('#localMeta').textContent = `${localTracks.length} 首本地音频 · 已关联 ${localExtraFolders.length + 1} 个目录${dupCnt > 0 ? `（检测到 ${dupCnt} 首重复缓存）` : ''}`;
    if ($('#localDedupBtn')) {
      $('#localDedupBtn').textContent = dupCnt > 0 ? `查重清理 (${dupCnt})` : '查重清理';
    }
    const ul = $('#localResults');
    ul.innerHTML = '';
    $('#localHead').hidden = localTracks.length === 0;
    $('#localPlaceholder').hidden = localTracks.length > 0;
    if ($('#localPlaceholderTitle')) $('#localPlaceholderTitle').textContent = '暂无本地曲目';
    if ($('#localPlaceholderDesc')) $('#localPlaceholderDesc').textContent = '点击上方「添加音乐文件夹」导入本机 FLAC/MP3 目录，或通过插件缓存曲目到本地。';
    localTracks.forEach((t, idx) => {
      ul.appendChild(createTrackRow(t, {
        mode: 'local',
        onPlay: () => { isRoamMode = false; startQueueFromList(localTracks, idx, 'local'); },
      }));
    });
    renderHomeLibraryTracks(localTracks.slice(0, 12));
  } catch {}
}

function syncLocalCloudTabsUI() {
  if ($('#localTabLocal')) $('#localTabLocal').classList.toggle('active', localViewTab === 'local');
  if ($('#localTabCloud')) $('#localTabCloud').classList.toggle('active', localViewTab === 'cloud');
  if ($('#localActionsBar')) $('#localActionsBar').hidden = localViewTab !== 'local';
  if ($('#cloudActionsBar')) $('#cloudActionsBar').hidden = localViewTab !== 'cloud';
}

async function loadCloudLibrary(forceRefresh = false) {
  localViewTab = 'cloud';
  syncLocalCloudTabsUI();
  $('#localHeroTag').textContent = '个人私有云盘';
  $('#localHeroTitle').textContent = 'WebDAV / Navidrome';
  $('#localMeta').textContent = '正在扫描你配置的个人私有云音乐库…';
  const ul = $('#localResults');
  ul.innerHTML = '<li class="loading-row"><span class="spin"></span> 正在连接私有云…</li>';
  $('#localPlaceholder').hidden = true;
  try {
    const data = await fetch(`/api/cloud/tracks${forceRefresh ? '?refresh=1' : ''}`).then(r => r.json());
    cloudTracks = data.tracks || [];
    ul.innerHTML = '';
    $('#localHead').hidden = cloudTracks.length === 0;
    $('#localPlaceholder').hidden = cloudTracks.length > 0;
    $('#localMeta').textContent = cloudTracks.length
      ? `共 ${cloudTracks.length} 首私有云曲目（Navidrome ${(data.navidrome || []).length} · WebDAV ${(data.webdav || []).length}）`
      : '尚未连接私有云或云端目录为空';
    if (!cloudTracks.length) {
      if ($('#localPlaceholderTitle')) $('#localPlaceholderTitle').textContent = '连接你的个人私有云盘';
      if ($('#localPlaceholderDesc')) $('#localPlaceholderDesc').textContent = '支持 Alist / 坚果云 / 群晖 NAS (WebDAV) 与 Navidrome / Subsonic，点击上方「配置 WebDAV / Navidrome」即可直连无损音乐。';
      return;
    }
    cloudTracks.forEach((t, idx) => {
      ul.appendChild(createTrackRow(t, {
        onPlay: () => { isRoamMode = false; startQueueFromList(cloudTracks, idx, 'cloud'); },
      }));
    });
  } catch {
    ul.innerHTML = '<li class="loading-row">私有云连接失败，请检查配置</li>';
  }
}

if ($('#localTabLocal')) $('#localTabLocal').onclick = () => loadLocalLibrary();
if ($('#localTabCloud')) $('#localTabCloud').onclick = () => loadCloudLibrary(false);
if ($('#cloudRefreshBtn')) $('#cloudRefreshBtn').onclick = () => loadCloudLibrary(true);
if ($('#cloudPlayAllBtn')) $('#cloudPlayAllBtn').onclick = () => {
  if (cloudTracks.length) { isRoamMode = false; startQueueFromList(cloudTracks, 0, 'cloud'); }
  else toast('私有云暂无可播曲目');
};

async function runLocalDeduplicate() {
  const btn = $('#localDedupBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/downloads/deduplicate', { method: 'POST' }).then(r => r.json());
    if (!res.ok) { toast(res.error || '查重失败'); return; }
    if (res.removed_count > 0) {
      toast(`已清理 ${res.removed_count} 首重复音频，释放 ${res.freed_mb} MB（自动保留最高音质版）`);
      await loadLocalLibrary();
      loadStats();
    } else {
      toast('本地曲库非常整洁，没有发现重复下载的歌曲');
    }
  } catch {
    toast('查重清理失败');
  } finally {
    if (btn) btn.disabled = false;
  }
}
if ($('#localDedupBtn')) $('#localDedupBtn').onclick = runLocalDeduplicate;

async function deleteLocalTrack(track, rowEl = null) {
  if (!track || !track.local_path) return;
  if (!confirm(`确定要从本机删除《${track.song_name}》的本地音频文件吗？此操作不可撤销。`)) return;
  try {
    const res = await fetch('/api/downloads/file', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ local_path: track.local_path }),
    }).then(r => r.json());
    if (!res.ok) { toast(res.error || '删除失败'); return; }
    if (rowEl && rowEl.parentNode) rowEl.remove();
    localTracks = localTracks.filter(x => x.local_path !== track.local_path);
    $('#navLocalCount').textContent = String(res.count ?? localTracks.length);
    $('#localMeta').textContent = `${localTracks.length} 首离线音频 · 无需联网秒播`;
    $('#localHead').hidden = localTracks.length === 0;
    $('#localPlaceholder').hidden = localTracks.length > 0;
    downloadedTrackKeys.delete(trackDlKey(track));
    syncNowPlayingDlBtn();
    toast(`已删除本地文件《${track.song_name}》`);
  } catch {
    toast('删除本地文件失败');
  }
}

async function revealInFinder(localPath = '', fileKey = '') {
  try {
    const res = await fetch('/api/downloads/reveal', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ local_path: localPath, file_key: fileKey }),
    }).then(r => r.json());
    if (res.error) toast(res.error);
    else toast('已在访达中打开');
  } catch {
    toast('打开访达失败');
  }
}

$('#localPlayAllBtn').onclick = () => {
  if (localTracks.length) { isRoamMode = false; startQueueFromList(localTracks, 0, 'local'); }
  else toast('本地曲库为空');
};
$('#localRefreshBtn').onclick = () => { loadLocalLibrary(); toast('已重新扫描本地目录'); };
$('#localOpenFolderBtn').onclick = () => revealInFinder('');
$('#dlOpenFinderBtn').onclick = () => revealInFinder('');

/* ------------------------------------------------------------------ */
/* Local Playlists, Mosaic Cover, Filtering, Batch DL & Backup         */
/* ------------------------------------------------------------------ */
async function refreshPlaylists() {
  const data = await fetch('/api/playlists').then(r => r.json());
  playlists = data.playlists || [];
  favoriteIds = new Set(data.favorite_ids || []);
  renderSidebarPlaylists();
  syncAllFavButtons();
}

function renderSidebarPlaylists() {
  const wrap = $('#playlistNavList');
  wrap.innerHTML = '';
  playlists.forEach(pl => {
    const btn = document.createElement('button');
    btn.className = 'nav-item' + (activeView === 'playlist' && activePlaylistId === pl.id ? ' active' : '');
    btn.dataset.pid = pl.id;
    const ico = pl.system ? SVG.heartFill : SVG.list;
    btn.innerHTML = `${ico}<span class="nav-title">${esc(pl.name)}</span><span class="nav-count">${pl.count}</span>`;
    btn.onclick = () => openPlaylist(pl.id);
    wrap.appendChild(btn);
  });
}

async function openPlaylist(pid) {
  switchView('playlist', pid);
  const pl = await fetch(`/api/playlists/${encodeURIComponent(pid)}`).then(r => r.json());
  if (pl.error) { toast(pl.error); return; }
  currentPlaylistDetail = pl;

  const heroIcon = $('#plHeroIcon');
  const covers = (pl.covers || []).filter(Boolean);
  if (covers.length >= 4) {
    heroIcon.innerHTML = `<div class="pl-mosaic">${covers.slice(0, 4).map(u => `<img src="${esc(u)}" loading="lazy" onerror="this.remove()">`).join('')}</div>`;
  } else if (covers.length >= 1) {
    heroIcon.innerHTML = `<img src="${esc(covers[0])}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">`;
  } else {
    heroIcon.innerHTML = pl.system
      ? `<svg class="sf" viewBox="0 0 24 24" width="38" height="38" style="fill:#fff;stroke:#fff"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`
      : `<svg class="sf" viewBox="0 0 24 24" width="38" height="38"><path d="M9 18V6l12-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
  }

  $('#plHeroTag').textContent = pl.system ? '默认收藏' : '我的歌单';
  $('#plHeroTitle').textContent = pl.name;
  $('#plHeroMeta').textContent = `${pl.count} 首歌曲`;
  $('#plRenameBtn').hidden = pl.system;
  $('#plDeleteBtn').hidden = pl.system;
  $('#plFilterInput').value = '';

  const tracks = (pl.tracks || []).map(t => ({ ...t, _playlist_id: pl.id }));
  currentPlaylistDetail._tracks = tracks;
  renderPlaylistRows(tracks);
}

function syncPlaylistViewToggle() {
  $('#plViewListBtn').classList.toggle('active', playlistViewMode === 'list');
  $('#plViewGridBtn').classList.toggle('active', playlistViewMode === 'grid');
}
$('#plViewListBtn').onclick = () => {
  playlistViewMode = 'list';
  localStorage.setItem('musebox_pl_view', 'list');
  syncPlaylistViewToggle();
  if (currentPlaylistDetail) renderPlaylistRows(currentPlaylistDetail._filtered || currentPlaylistDetail._tracks || []);
};
$('#plViewGridBtn').onclick = () => {
  playlistViewMode = 'grid';
  localStorage.setItem('musebox_pl_view', 'grid');
  syncPlaylistViewToggle();
  if (currentPlaylistDetail) renderPlaylistRows(currentPlaylistDetail._filtered || currentPlaylistDetail._tracks || []);
};

function renderPlaylistRows(tracks) {
  const pid = currentPlaylistDetail?.id;
  if (currentPlaylistDetail) currentPlaylistDetail._filtered = tracks;
  syncPlaylistViewToggle();
  const listEl = $('#plResults');
  const gridEl = $('#plGrid');
  listEl.innerHTML = '';
  gridEl.innerHTML = '';
  $('#plPlaceholder').hidden = tracks.length > 0;
  if (!tracks.length) {
    $('#plHead').hidden = true;
    listEl.hidden = true;
    gridEl.hidden = true;
    return;
  }
  const isGrid = playlistViewMode === 'grid';
  $('#plHead').hidden = isGrid;
  listEl.hidden = isGrid;
  gridEl.hidden = !isGrid;

  if (isGrid) {
    const cur = currentTrack();
    tracks.forEach((t, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cg-card' + (cur && cur.track_id === t.track_id ? ' playing' : '');
      const csrc = coverSrcFor(t);
      card.innerHTML = `
        <div class="cg-art">
          ${csrc ? `<img src="${csrc}" loading="lazy">` : SVG.note}
          <span class="cg-play">${SVG.playLg}</span>
        </div>
        <div class="cg-title">${esc(t.song_name)}</div>
        <div class="cg-artist">${esc(t.singers)}</div>`;
      card.onclick = () => { isRoamMode = false; startQueueFromList(tracks, idx, `playlist:${pid}`); };
      card.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openTrackMenu(t, e.clientX, e.clientY, {
          onPlay: () => { isRoamMode = false; startQueueFromList(tracks, idx, `playlist:${pid}`); },
          onRemove: async () => {
            await fetch(`/api/playlists/${encodeURIComponent(pid)}/tracks/${encodeURIComponent(t.track_id)}`, { method: 'DELETE' });
            toast('已移出歌单');
            await refreshPlaylists();
            await openPlaylist(pid);
          },
        });
      });
      gridEl.appendChild(card);
    });
    return;
  }

  tracks.forEach((t, idx) => {
    listEl.appendChild(createTrackRow(t, {
      playlistId: pid,
      onPlay: () => { isRoamMode = false; startQueueFromList(tracks, idx, `playlist:${pid}`); },
      onRemove: async () => {
        await fetch(`/api/playlists/${encodeURIComponent(pid)}/tracks/${encodeURIComponent(t.track_id)}`, { method: 'DELETE' });
        toast('已移出歌单');
        await refreshPlaylists();
        await openPlaylist(pid);
      },
    }));
  });
}

$('#plFilterInput').addEventListener('input', () => {
  const all = currentPlaylistDetail?._tracks || [];
  const q = $('#plFilterInput').value.trim().toLowerCase();
  if (!q) { renderPlaylistRows(all); return; }
  renderPlaylistRows(all.filter(t => `${t.song_name} ${t.singers} ${t.album || ''}`.toLowerCase().includes(q)));
});

$('#plPlayAllBtn').onclick = () => {
  const ts = currentPlaylistDetail?._tracks || [];
  if (!ts.length) { toast('歌单还是空的'); return; }
  isRoamMode = false;
  startQueueFromList(ts, 0, `playlist:${currentPlaylistDetail.id}`);
};

$('#plShuffleBtn').onclick = () => {
  const ts = currentPlaylistDetail?._tracks || [];
  if (!ts.length) { toast('歌单还是空的'); return; }
  isRoamMode = false;
  shuffleOn = true;
  localStorage.setItem('soundtrack_shuffle', 'true');
  syncTransportModes();
  startQueueFromList(ts, Math.floor(Math.random() * ts.length), `playlist:${currentPlaylistDetail.id}`);
};

$('#plBatchDlBtn').onclick = async () => {
  const ts = currentPlaylistDetail?._tracks || [];
  if (!ts.length) { toast('歌单为空'); return; }
  await queueSmartBatchDownloads(ts, currentPlaylistDetail?.name || '歌单');
};

/* ------------------------------------------------------------------ */
/* Universal Multi-Select Batch Mode + Smart Throttled Deduplicated DL */
/* ------------------------------------------------------------------ */
let batchCtx = null;

function enterBatchMode(cfg) {
  if (batchCtx && batchCtx.view === cfg.view) { exitBatchMode(); return; }
  exitBatchMode();
  if (!cfg.tracks || !cfg.tracks.length) { toast('当前列表为空'); return; }
  batchCtx = { ...cfg, selectedIdx: new Set(), lastIdx: -1 };
  if (cfg.listEl) cfg.listEl.classList.add('batch-active');
  if (cfg.headEl) cfg.headEl.classList.add('batch-active');
  if (cfg.btnEl) cfg.btnEl.classList.add('active');
  $('#batchActionBar').hidden = false;
  $('#batchDlBtn').hidden = Boolean(cfg.isLocal);
  if ($('#batchQualitySel')) {
    $('#batchQualitySel').hidden = Boolean(cfg.isLocal);
    $('#batchQualitySel').value = defaultDlQuality;
  }
  $('#batchSelUndlBtn').hidden = Boolean(cfg.isLocal);
  $('#batchAddPlBtn').hidden = Boolean(cfg.isLocal);
  const rmBtn = $('#batchRemoveBtn');
  if (cfg.isLocal) { rmBtn.hidden = false; rmBtn.textContent = '批量删除本地文件'; }
  else if (cfg.playlistId) { rmBtn.hidden = false; rmBtn.textContent = '移出歌单'; }
  else { rmBtn.hidden = true; }
  syncBatchBarUI();
}

function exitBatchMode() {
  if (!batchCtx) return;
  if (batchCtx.listEl) {
    batchCtx.listEl.classList.remove('batch-active');
    batchCtx.listEl.querySelectorAll('.row.selected').forEach(r => r.classList.remove('selected'));
  }
  if (batchCtx.headEl) batchCtx.headEl.classList.remove('batch-active');
  if (batchCtx.btnEl) batchCtx.btnEl.classList.remove('active');
  batchCtx = null;
  if ($('#batchActionBar')) $('#batchActionBar').hidden = true;
}

function syncBatchBarUI() {
  if (!batchCtx) return;
  const rows = [...batchCtx.listEl.querySelectorAll('.row')];
  rows.forEach((r, idx) => r.classList.toggle('selected', batchCtx.selectedIdx.has(idx)));
  const selTracks = [...batchCtx.selectedIdx].map(i => batchCtx.tracks[i]).filter(Boolean);
  const alreadyCnt = batchCtx.isLocal ? 0 : selTracks.filter(t => isTrackDownloaded(t)).length;
  $('#batchSelCount').textContent = `已选 ${selTracks.length} / ${batchCtx.tracks.length} 首`;
  $('#batchSelHint').textContent = alreadyCnt > 0 ? `（含 ${alreadyCnt} 首本地已下载，下载时自动跳过）` : '';
  $('#batchDlBtn').disabled = selTracks.length === 0;
  $('#batchAddPlBtn').disabled = selTracks.length === 0;
  $('#batchRemoveBtn').disabled = selTracks.length === 0;
}

function toggleBatchRowIdx(idx, shiftKey = false) {
  if (!batchCtx || idx < 0 || idx >= batchCtx.tracks.length) return;
  if (shiftKey && batchCtx.lastIdx >= 0) {
    const [a, b] = idx >= batchCtx.lastIdx ? [batchCtx.lastIdx, idx] : [idx, batchCtx.lastIdx];
    const shouldAdd = !batchCtx.selectedIdx.has(idx);
    for (let i = a; i <= b; i++) {
      if (shouldAdd) batchCtx.selectedIdx.add(i); else batchCtx.selectedIdx.delete(i);
    }
  } else {
    if (batchCtx.selectedIdx.has(idx)) batchCtx.selectedIdx.delete(idx);
    else batchCtx.selectedIdx.add(idx);
  }
  batchCtx.lastIdx = idx;
  syncBatchBarUI();
}

$('#batchSelAllBtn').onclick = () => {
  if (!batchCtx) return;
  if (batchCtx.selectedIdx.size === batchCtx.tracks.length) batchCtx.selectedIdx.clear();
  else batchCtx.tracks.forEach((_, i) => batchCtx.selectedIdx.add(i));
  syncBatchBarUI();
};
$('#batchSelUndlBtn').onclick = () => {
  if (!batchCtx) return;
  batchCtx.selectedIdx.clear();
  batchCtx.tracks.forEach((t, i) => { if (!isTrackDownloaded(t)) batchCtx.selectedIdx.add(i); });
  syncBatchBarUI();
  toast(batchCtx.selectedIdx.size ? `已勾选 ${batchCtx.selectedIdx.size} 首尚未下载的曲目` : '当前列表所有曲目均已在本地曲库中');
};
$('#batchSelInvBtn').onclick = () => {
  if (!batchCtx) return;
  batchCtx.tracks.forEach((_, i) => {
    if (batchCtx.selectedIdx.has(i)) batchCtx.selectedIdx.delete(i);
    else batchCtx.selectedIdx.add(i);
  });
  syncBatchBarUI();
};
$('#batchDoneBtn').onclick = exitBatchMode;

$('#batchDlBtn').onclick = async () => {
  if (!batchCtx) return;
  const sel = [...batchCtx.selectedIdx].sort((a, b) => a - b).map(i => batchCtx.tracks[i]).filter(Boolean);
  if (!sel.length) return;
  const q = ($('#batchQualitySel') && $('#batchQualitySel').value) || defaultDlQuality;
  exitBatchMode();
  await queueSmartBatchDownloads(sel, '所选曲目', q);
};
$('#batchAddPlBtn').onclick = () => {
  if (!batchCtx) return;
  const sel = [...batchCtx.selectedIdx].sort((a, b) => a - b).map(i => batchCtx.tracks[i]).filter(Boolean);
  if (!sel.length) return;
  openAddToPlaylistModal(sel, `收藏所选 ${sel.length} 首曲目`);
  exitBatchMode();
};
$('#batchRemoveBtn').onclick = async () => {
  if (!batchCtx) return;
  const sel = [...batchCtx.selectedIdx].sort((a, b) => a - b).map(i => batchCtx.tracks[i]).filter(Boolean);
  if (!sel.length) return;
  if (batchCtx.isLocal) {
    if (!confirm(`确定永久删除所选的 ${sel.length} 个本地音频文件吗？此操作不可撤销。`)) return;
    const paths = sel.map(t => t.local_path).filter(Boolean);
    const res = await fetch('/api/downloads/batch-delete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ local_paths: paths }),
    }).then(r => r.json()).catch(() => ({ ok: false }));
    exitBatchMode();
    if (res.ok) { toast(`已批量删除 ${res.removed} 个本地文件`); await loadLocalLibrary(); loadStats(); }
    else toast(res.error || '批量删除失败');
    return;
  }
  if (batchCtx.playlistId) {
    const pid = batchCtx.playlistId;
    if (!confirm(`确定将所选的 ${sel.length} 首歌曲移出当前歌单吗？`)) return;
    for (const t of sel) {
      await fetch(`/api/playlists/${encodeURIComponent(pid)}/tracks/${encodeURIComponent(t.track_id)}`, { method: 'DELETE' }).catch(() => {});
    }
    exitBatchMode();
    await refreshPlaylists();
    await openPlaylist(pid);
    toast(`已移出 ${sel.length} 首歌曲`);
  }
};

if ($('#plSelectBtn')) $('#plSelectBtn').onclick = () => {
  if (playlistViewMode === 'grid') { $('#plViewListBtn').click(); }
  const ts = currentPlaylistDetail?._filtered || currentPlaylistDetail?._tracks || [];
  enterBatchMode({ view: 'playlist', listEl: $('#plResults'), headEl: $('#plHead'), tracks: ts, playlistId: currentPlaylistDetail?.id, btnEl: $('#plSelectBtn') });
};
if ($('#chartsSelectBtn')) $('#chartsSelectBtn').onclick = () => {
  enterBatchMode({ view: 'charts', listEl: $('#chartsResults'), headEl: $('#chartsHead'), tracks: activeChartTracks, btnEl: $('#chartsSelectBtn') });
};
if ($('#searchSelectBtn')) $('#searchSelectBtn').onclick = () => {
  const ts = getFilteredSearchResults();
  enterBatchMode({ view: 'search', listEl: $('#results'), headEl: $('#resultsHead'), tracks: ts, btnEl: $('#searchSelectBtn') });
};
if ($('#importSelectBtn')) $('#importSelectBtn').onclick = () => {
  enterBatchMode({ view: 'import', listEl: $('#importResults'), headEl: $('#importHead'), tracks: importResults, btnEl: $('#importSelectBtn') });
};
if ($('#historySelectBtn')) $('#historySelectBtn').onclick = () => {
  enterBatchMode({ view: 'history', listEl: $('#historyResults'), headEl: $('#historyHead'), tracks: historyTracks, btnEl: $('#historySelectBtn') });
};
if ($('#localSelectBtn')) $('#localSelectBtn').onclick = () => {
  enterBatchMode({ view: 'local', listEl: $('#localResults'), headEl: $('#localHead'), tracks: localTracks, isLocal: true, btnEl: $('#localSelectBtn') });
};

let batchDlQueue = [];
let batchDlActive = 0;
async function pumpBatchDlQueue() {
  while (batchDlActive < 2 && batchDlQueue.length > 0) {
    const job = batchDlQueue.shift();
    if (!job || !job.track || isTrackDownloaded(job.track)) continue;
    batchDlActive++;
    startDownload(job.track, null, true, job.quality || defaultDlQuality).finally(() => {
      batchDlActive = Math.max(0, batchDlActive - 1);
      setTimeout(pumpBatchDlQueue, 320);
    });
  }
}

async function queueSmartBatchDownloads(tracks, label = '曲目', quality = defaultDlQuality) {
  const seenBatch = new Set();
  const pending = [];
  let skippedExisting = 0;
  let skippedInListDup = 0;
  for (const t of tracks) {
    if (!t || t.is_local) { skippedExisting++; continue; }
    const k = trackDlKey(t);
    if (k && downloadedTrackKeys.has(k)) { skippedExisting++; continue; }
    if (k && seenBatch.has(k)) { skippedInListDup++; continue; }
    if (k) seenBatch.add(k);
    pending.push({ track: t, quality });
  }
  if (!pending.length) {
    toast(`${label}全部 ${tracks.length} 首均已在本地曲库，自动跳过重复下载`);
    return;
  }
  setDock(true, 'downloads');
  const qLbl = DL_QUALITY_LABELS[quality] || '高品质';
  const skipTotal = skippedExisting + skippedInListDup;
  toast(skipTotal > 0
    ? `已查重跳过 ${skipTotal} 首，正按「${qLbl}」批量下载其余 ${pending.length} 首`
    : `已按「${qLbl}」加入批量下载队列（共 ${pending.length} 首）`);
  batchDlQueue.push(...pending);
  pumpBatchDlQueue();
}

$('#newPlaylistBtn').onclick = async () => {
  const name = prompt('新建歌单名称：');
  if (!name || !name.trim()) return;
  const res = await fetch('/api/playlists', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: name.trim() }),
  }).then(r => r.json());
  if (res.error) { toast(res.error); return; }
  await refreshPlaylists();
  openPlaylist(res.id);
  toast(`已创建歌单「${res.name}」`);
};

$('#plRenameBtn').onclick = async () => {
  if (!currentPlaylistDetail || currentPlaylistDetail.system) return;
  const name = prompt('输入新的歌单名称：', currentPlaylistDetail.name);
  if (!name || !name.trim()) return;
  const res = await fetch(`/api/playlists/${encodeURIComponent(currentPlaylistDetail.id)}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: name.trim() }),
  }).then(r => r.json());
  if (res.error) { toast(res.error); return; }
  await refreshPlaylists();
  await openPlaylist(currentPlaylistDetail.id);
  toast('歌单已重命名');
};

$('#plDeleteBtn').onclick = async () => {
  if (!currentPlaylistDetail || currentPlaylistDetail.system) return;
  if (!confirm(`确定删除歌单「${currentPlaylistDetail.name}」吗？`)) return;
  await fetch(`/api/playlists/${encodeURIComponent(currentPlaylistDetail.id)}`, { method: 'DELETE' });
  await refreshPlaylists();
  switchView('discover');
  toast('已删除歌单');
};

$('#exportBackupBtn').onclick = () => { window.location.href = '/api/playlists/export'; toast('正在导出歌单备份 JSON'); };
$('#importBackupBtn').onclick = () => $('#backupFileInput').click();
$('#backupFileInput').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const json = JSON.parse(await file.text());
    const res = await fetch('/api/playlists/import-json', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(json),
    }).then(r => r.json());
    if (res.error) { toast(res.error); return; }
    await refreshPlaylists();
    toast(`已恢复 ${res.imported_playlists} 个歌单、${res.imported_tracks} 首曲目`);
  } catch {
    toast('无效的备份 JSON 文件');
  }
});

async function toggleFavorite(track) {
  if (!track || track.is_local) return;
  const res = await fetch('/api/favorites/toggle', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: track.token || null, track_id: track.track_id, track }),
  }).then(r => r.json());
  if (res.error) { toast(res.error); return; }
  favoriteIds = new Set(res.favorite_ids || []);
  syncAllFavButtons();
  await refreshPlaylists();
  if (activeView === 'playlist' && activePlaylistId === 'favorites') await openPlaylist('favorites');
  toast(res.favorited ? `已喜欢《${track.song_name}》` : `已取消喜欢《${track.song_name}》`);
}

function syncAllFavButtons() {
  $$('.a-fav[data-tid]').forEach(btn => {
    btn.classList.toggle('on', favoriteIds.has(btn.dataset.tid));
  });
  const cur = currentTrack();
  $('#npFavBtn').classList.toggle('on', Boolean(cur && favoriteIds.has(cur.track_id)));
}

function buildSavePayload(tracksArr) {
  return {
    tokens: tracksArr.map(t => t.token).filter(Boolean),
    track_ids: tracksArr.filter(t => !t.token).map(t => t.track_id).filter(Boolean),
    tracks: tracksArr.filter(t => !t.token),
  };
}

function openAddToPlaylistModal(tracksArr, title = '添加到歌单', defaultNewName = '') {
  pendingAddTracks = tracksArr.filter(t => t && !t.is_local);
  pendingDefaultPlName = defaultNewName || '';
  if (!pendingAddTracks.length) return;
  $('#addToPlTitle').textContent = title;
  const list = $('#plPickList');
  list.innerHTML = '';
  playlists.forEach(pl => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pl-pick-item';
    btn.innerHTML = `<span style="display:flex;align-items:center;gap:8px">${pl.system ? SVG.heartFill : SVG.list}${esc(pl.name)}</span><span>${pl.count} 首</span>`;
    btn.onclick = async () => {
      const res = await fetch(`/api/playlists/${encodeURIComponent(pl.id)}/tracks`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSavePayload(pendingAddTracks)),
      }).then(r => r.json());
      if (res.error) { toast(res.error); return; }
      $('#addToPlModal').hidden = true;
      await refreshPlaylists();
      if (activeView === 'playlist' && activePlaylistId === pl.id) await openPlaylist(pl.id);
      toast(res.added ? `已添加 ${res.added} 首到「${pl.name}」` : `曲目已在「${pl.name}」中`);
    };
    list.appendChild(btn);
  });
  $('#quickCreatePlInput').value = pendingDefaultPlName;
  $('#addToPlModal').hidden = false;
}

$('#addToPlClose').onclick = () => { $('#addToPlModal').hidden = true; };
$('#addToPlModal').addEventListener('click', (e) => { if (e.target.id === 'addToPlModal') $('#addToPlModal').hidden = true; });
$('#quickCreatePlForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#quickCreatePlInput').value.trim();
  if (!name) return;
  const res = await fetch('/api/playlists', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, ...buildSavePayload(pendingAddTracks) }),
  }).then(r => r.json());
  if (res.error) { toast(res.error); return; }
  $('#addToPlModal').hidden = true;
  await refreshPlaylists();
  toast(`已创建歌单「${res.name}」（${res.count} 首）`);
});

/* ------------------------------------------------------------------ */
/* Calm, Breathable Apple Music Song Row Renderer                      */
/* ------------------------------------------------------------------ */
function coverSrcFor(t) {
  if (!t) return '';
  const u = String(t.cover_url || '').trim();
  if (u.startsWith('/api/') || u.startsWith('/static/') || u.startsWith('http://') || u.startsWith('https://')) return u;
  return '';
}

function createTrackRow(t, opts = {}) {
  const mode = opts.mode || 'default';
  const li = document.createElement('li');
  li.className = 'row' + (mode === 'chart' ? ' chart-cols' : '');
  li.dataset.tid = t.track_id;
  const cur = currentTrack();
  if (cur && cur.track_id === t.track_id) li.classList.add('playing');

  const csrc = coverSrcFor(t);
  const grad = coverGradFor(`${t.song_name}${t.singers}`);
  const cover = csrc
    ? `<img src="${csrc}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><span class="ph" style="display:none;--ph-grad:${grad}">${SVG.note}</span>`
    : `<span class="ph" style="--ph-grad:${grad}">${SVG.note}</span>`;
  const isFav = favoriteIds.has(t.track_id);
  const primaryArtist = (t.singers || '').split('/')[0].split(',')[0].trim();
  const durDisp = cleanDur(t.duration, t.duration_sec);
  const albumDisp = cleanAlbum(t.album);
  const mergedSrcs = (t._merged_sources || []).map(x => x.source_label || x.source).filter(Boolean);
  const srcHoverTip = mergedSrcs.length > 1
    ? `可用音源：${[...new Set(mergedSrcs)].join(' / ')}`
    : `来源：${t.source_label || t.source || '全网音源'}`;
  li.title = srcHoverTip;

  const chkHtml = `<span class="row-chk" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></span>`;
  const isDlAlready = mode !== 'local' && isTrackDownloaded(t);
  li.dataset.dlkey = trackDlKey(t);

  const coverHtml = `
    ${chkHtml}
    <div class="r-cover" title="点击播放">
      ${cover}
      <span class="cov-play">${SVG.play}</span>
      <span class="eq"><i></i><i></i><i></i></span>
    </div>`;

  const titleHtml = `
    <div class="r-title">
      <div class="name">${esc(t.song_name)}</div>
      <button type="button" class="artist-link" title="搜索 ${esc(primaryArtist)}">${esc(t.singers)}</button>
    </div>`;

  const actionsHtml = mode === 'local'
    ? `<div class="r-act">
         <button class="row-icon-btn a-del-local" title="删除本地文件">${SVG.trash}</button>
         <button class="row-icon-btn a-more" title="更多操作">${SVG.more}</button>
       </div>`
    : (mode === 'daily'
      ? `<div class="r-act">
           <button class="row-icon-btn a-fav ${isFav ? 'on' : ''}" data-tid="${esc(t.track_id)}" title="喜欢">${SVG.heart}</button>
           <button class="row-icon-btn a-dislike" title="不感兴趣（减少类似推荐）">${SVG.dislike}</button>
           <button class="row-icon-btn a-more" title="更多操作（右键也可打开）">${SVG.more}</button>
         </div>`
      : `<div class="r-act">
           <button class="row-icon-btn a-fav ${isFav ? 'on' : ''}" data-tid="${esc(t.track_id)}" title="喜欢">${SVG.heart}</button>
           <button class="row-icon-btn a-more" title="更多操作（右键也可打开）">${SVG.more}</button>
         </div>`);

  if (mode === 'chart') {
    const rankCls = t.rank === 1 ? 'top1' : (t.rank === 2 ? 'top2' : (t.rank === 3 ? 'top3' : ''));
    const badges = (t.platforms || []).slice(0, 4).map(p =>
      `<span class="plat-badge ${p.soaring ? 'soar' : (t.platform_count >= 2 ? 'multi' : '')}">${esc(p.label)} #${p.rank}</span>`
    ).join('');
    li.innerHTML = `
      <div class="r-rank ${rankCls}">${t.rank}</div>
      ${coverHtml}
      ${titleHtml}
      <div class="r-album plat-badges" title="${esc(t.source_label)}">${badges}</div>
      <div class="r-dur">${esc(durDisp)}</div>
      ${actionsHtml}`;
  } else if (mode === 'daily') {
    const cleanMeta = albumDisp && albumDisp !== '单曲' ? albumDisp : (t.source_label || '精选单曲');
    const isExplore = /探索|飙升|新歌/.test(t.recommend_reason || '');
    li.innerHTML = `
      ${coverHtml}
      ${titleHtml}
      <div class="r-album" title="${esc(cleanMeta)}">${isExplore ? `<span class="reason-pill">新声发现</span>` : esc(cleanMeta)}</div>
      <div class="r-dur">${esc(durDisp)}</div>
      <div class="r-src">${t.lossless ? `<span class="tag lossless" title="${esc(srcHoverTip)}">无损</span>` : ''}</div>
      ${actionsHtml}`;
  } else {
    const srcCell = mode === 'local'
      ? `<span class="tag ${t.lossless ? 'lossless' : ''}">${esc((t.ext || '').toUpperCase())}</span>`
      : `${isDlAlready ? `<span class="tag downloaded" title="已在本地曲库">已下载</span>` : (t.lossless ? `<span class="tag lossless" title="${esc(srcHoverTip)}">无损</span>` : '')}`;
    li.innerHTML = `
      ${coverHtml}
      ${titleHtml}
      <div class="r-album" title="${esc(albumDisp)}">${esc(albumDisp)}</div>
      <div class="r-dur">${esc(durDisp)}</div>
      <div class="r-src" title="${esc(srcHoverTip)}">${srcCell}</div>
      ${actionsHtml}`;
  }

  li.querySelector('.r-cover').onclick = (e) => {
    e.stopPropagation();
    if (batchCtx && li.parentElement === batchCtx.listEl) {
      const idx = [...batchCtx.listEl.children].indexOf(li);
      toggleBatchRowIdx(idx, e.shiftKey);
      return;
    }
    opts.onPlay && opts.onPlay();
  };
  li.addEventListener('click', (e) => {
    if (!batchCtx || li.parentElement !== batchCtx.listEl) return;
    if (e.target.closest('button')) return;
    const idx = [...batchCtx.listEl.children].indexOf(li);
    toggleBatchRowIdx(idx, e.shiftKey);
  });
  li.querySelector('.artist-link').onclick = (e) => {
    e.stopPropagation();
    if (primaryArtist && primaryArtist !== '未知艺人' && primaryArtist !== '本地音乐') quickSearchKeyword(primaryArtist);
  };
  const favBtn = li.querySelector('.a-fav');
  if (favBtn) favBtn.onclick = (e) => { e.stopPropagation(); toggleFavorite(t); };
  const disBtn = li.querySelector('.a-dislike');
  if (disBtn) disBtn.onclick = (e) => { e.stopPropagation(); markNotInterested(t, li); };
  const delLocalBtn = li.querySelector('.a-del-local');
  if (delLocalBtn) delLocalBtn.onclick = (e) => { e.stopPropagation(); deleteLocalTrack(t, li); };

  const menuOpts = { ...opts, rowEl: li };
  li.querySelector('.a-more').onclick = (e) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    openTrackMenu(t, r.right - 206, r.bottom + 6, menuOpts);
  };
  li.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    openTrackMenu(t, e.clientX, e.clientY, menuOpts);
  });
  li.ondblclick = () => { opts.onPlay && opts.onPlay(); };
  return li;
}

/* ------------------------------------------------------------------ */
/* Independent Multi-Column Right Panels (Lyrics + Comments + Utility) */
/* Both Lyrics & Comments can stay open side-by-side simultaneously!   */
/* ------------------------------------------------------------------ */
function syncDockColumnsUI() {
  const openCount = Number(openCols.lyrics) + Number(openCols.comments) + Number(openCols.utility);
  dockOpen = openCount > 0;

  const wrap = $('#sideDock');
  if (wrap) {
    wrap.classList.toggle('has-open', openCount > 0);
    wrap.classList.toggle('multi-open', openCount === 2);
    wrap.classList.toggle('triple-open', openCount >= 3);
  }
  $('#workspace').classList.toggle('dock-open', dockOpen);
  document.body.classList.toggle('dock-open', dockOpen);

  if ($('#lyricsCol')) $('#lyricsCol').classList.toggle('open', openCols.lyrics);
  if ($('#commentsCol')) $('#commentsCol').classList.toggle('open', openCols.comments);
  if ($('#utilityCol')) $('#utilityCol').classList.toggle('open', openCols.utility);

  $$('#utilityCol .dock-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === utilityTab));
  if ($('#paneQueue')) $('#paneQueue').classList.toggle('active', utilityTab === 'queue');
  if ($('#paneDownloads')) $('#paneDownloads').classList.toggle('active', utilityTab === 'downloads');

  $('#dockSplitToggle').classList.toggle('on', openCols.lyrics);
  if ($('#commentsToggle')) $('#commentsToggle').classList.toggle('on', openCols.comments);
  $('#queueToggle').classList.toggle('on', openCols.utility && utilityTab === 'queue');

  if (openCols.lyrics) {
    setTimeout(() => syncLyricScroll(true), 60);
    if (!audio.paused) startKaraokeSweepLoop();
  }
  if (openCols.comments && currentTrack()) loadCommentsForTrack(currentTrack());
}

function setDock(open, tab = null) {
  if (!open) {
    if (!tab) {
      openCols = { lyrics: false, comments: false, utility: false };
    } else if (tab === 'lyrics') {
      openCols.lyrics = false;
    } else if (tab === 'comments') {
      openCols.comments = false;
    } else if (tab === 'queue' || tab === 'downloads' || tab === 'utility') {
      openCols.utility = false;
    }
    syncDockColumnsUI();
    return;
  }

  const target = tab || 'lyrics';
  if (target === 'both') {
    openCols.lyrics = true;
    openCols.comments = true;
    dockTab = 'lyrics';
  } else if (target === 'lyrics') {
    openCols.lyrics = true;
    dockTab = 'lyrics';
  } else if (target === 'comments') {
    openCols.comments = true;
    dockTab = 'comments';
  } else if (target === 'queue' || target === 'downloads') {
    openCols.utility = true;
    utilityTab = target;
    dockTab = target;
    // On narrow windows (<1260px), keep main stage comfortable when opening queue alongside 2 open panels
    if (window.innerWidth < 1260 && openCols.lyrics && openCols.comments) {
      openCols.comments = false;
    }
  }
  syncDockColumnsUI();
}

function toggleDockCol(col) {
  if (col === 'lyrics') {
    openCols.lyrics = !openCols.lyrics;
    if (openCols.lyrics) dockTab = 'lyrics';
  } else if (col === 'comments') {
    openCols.comments = !openCols.comments;
    if (openCols.comments) dockTab = 'comments';
  } else if (col === 'queue' || col === 'downloads') {
    if (openCols.utility && utilityTab === col) {
      openCols.utility = false;
    } else {
      openCols.utility = true;
      utilityTab = col;
      dockTab = col;
      if (window.innerWidth < 1260 && openCols.lyrics && openCols.comments) {
        openCols.comments = false;
      }
    }
  }
  syncDockColumnsUI();
}

function toggleDockTab(tab) {
  toggleDockCol(tab === 'both' ? 'lyrics' : tab);
}

$$('#utilityCol .dock-tab').forEach(btn => {
  btn.onclick = () => { utilityTab = btn.dataset.tab; openCols.utility = true; syncDockColumnsUI(); };
});
if ($('#lyricsColClose')) $('#lyricsColClose').onclick = () => setDock(false, 'lyrics');
if ($('#commentsColClose')) $('#commentsColClose').onclick = () => setDock(false, 'comments');
if ($('#dockCloseBtn')) $('#dockCloseBtn').onclick = () => setDock(false, 'utility');
$('#dockSplitToggle').onclick = () => toggleDockCol('lyrics');
if ($('#commentsToggle')) $('#commentsToggle').onclick = () => toggleDockCol('comments');
$('#queueToggle').onclick = () => toggleDockCol('queue');

let activeCommentsTrack = null;
async function loadCommentsForTrack(track) {
  if (!track || !track.song_name) return;
  activeCommentsTrack = track;
  const key = `${track.song_name}::${track.singers}`;
  if (key === lastCommentsTrackKey && $('#commentsList').children.length > 1) return;
  lastCommentsTrackKey = key;
  $('#commentsMeta').textContent = `乐评 · ${track.song_name}`;
  const box = $('#commentsList');
  box.innerHTML = `<div class="loading-row"><span class="spin"></span> 正在检查插件乐评…</div>`;
  try {
    const res = window.LyraPlugins ? await window.LyraPlugins.getComments(track) : { comments: [], total: 0 };
    const list = res.comments || [];
    if (!list.length) {
      box.innerHTML = `<div class="dl-empty">当前音源未提供评论接口（仅由用户自行导入的支持 <code>getComments</code> 的插件提供）</div>`;
      return;
    }
    $('#commentsMeta').textContent = `${track.source_label || '插件'} · 共 ${Number(res.total || list.length).toLocaleString()} 条`;
    box.innerHTML = list.map(c => `
      <article class="comment-card">
        <div class="cmt-head">
          ${c.avatar ? `<img class="cmt-avatar" src="${esc(c.avatar)}" loading="lazy" onerror="this.remove()">` : `<div class="cmt-avatar"></div>`}
          <div class="cmt-user-meta">
            <div class="cmt-user">${esc(c.user || '听众')}</div>
            <div class="cmt-time">${esc(c.time_str || '')}</div>
          </div>
          <span class="cmt-like">${SVG.heart}${Number(c.likes || c.liked_count || 0)}</span>
        </div>
        <div class="cmt-body">${esc(c.content || '')}</div>
      </article>`).join('');
  } catch {
    box.innerHTML = `<div class="dl-empty">暂无可用乐评</div>`;
  }
}

function openCommentsExportMenu(anchorEl) {
  closeAllMenus();
  const lines = [...$$('#commentsList .comment-card')].slice(0, 12).map(card => {
    const u = card.querySelector('.cmt-user')?.textContent || '';
    const b = card.querySelector('.cmt-body')?.textContent || '';
    return `${u}：${b}`;
  });
  if (!lines.length) { toast('暂无可复制的乐评'); return; }
  navigator.clipboard?.writeText(lines.join('\n\n')).then(() => toast('已复制乐评到剪贴板')).catch(() => toast('复制失败'));
}
if ($('#commentsExportMenuBtn')) $('#commentsExportMenuBtn').onclick = (e) => { e.stopPropagation(); openCommentsExportMenu(e.currentTarget); };

function applyVinylStyle() {
  $('#vinylStage').dataset.style = vinylStyle;
  $$('[data-set-vinyl]').forEach(b => b.classList.toggle('active', b.dataset.setVinyl === vinylStyle));
}
function applyImmFont() {
  immFontSize = Math.max(16, Math.min(32, immFontSize));
  document.documentElement.style.setProperty('--imm-font', `${immFontSize}px`);
  localStorage.setItem('soundtrack_imm_font', String(immFontSize));
}
function adjustLyricOffset(delta) {
  lyricOffset = Math.round((lyricOffset + delta) * 10) / 10;
  saveLyricOffset(currentTrack(), lyricOffset);
  toast(`歌词时间轴：${lyricOffset >= 0 ? '+' : ''}${lyricOffset.toFixed(1)}s（已为本曲记住）`);
  syncLyric(getRealPlaybackTime());
  pushNativeLyric(true);
}

let immIdleTimer = null;
let immHudVisible = true;
let immPlayerVisible = true;

function setImmersiveHud(showTop, showPlayer) {
  immHudVisible = showTop;
  immPlayerVisible = showPlayer;
  $('#immersiveOverlay').classList.toggle('hud-hidden', !showTop);
  document.body.classList.toggle('immersive-player-hidden', !showPlayer);
}

function scheduleImmersiveAutoHide() {
  clearTimeout(immIdleTimer);
  if ($('#immersiveOverlay').hidden) return;
  immIdleTimer = setTimeout(() => {
    if (!$('#immMoreMenu').hidden || !$('#immTuningPop').hidden || $('#player').matches(':hover')) return;
    setImmersiveHud(false, false);
  }, 2100);
}

/* ---------------- Advanced Immersion Layout Tuning ---------------- */
let immScale = Number(localStorage.getItem('lyra_imm_scale') || 100);
let immLineGap = Number(localStorage.getItem('lyra_imm_gap') || 12);
let immActScale = Number(localStorage.getItem('lyra_imm_act_scale') || 118);
let immAlign = localStorage.getItem('lyra_imm_align') || 'left';

function applyImmTuning() {
  immScale = Math.max(75, Math.min(130, immScale));
  immFontSize = Math.max(16, Math.min(36, immFontSize));
  immLineGap = Math.max(4, Math.min(28, immLineGap));
  immActScale = Math.max(100, Math.min(135, immActScale));
  const r = document.documentElement.style;
  r.setProperty('--imm-scale', (immScale / 100).toFixed(2));
  r.setProperty('--imm-font', `${immFontSize}px`);
  r.setProperty('--imm-line-gap', `${immLineGap}px`);
  r.setProperty('--imm-active-scale', (immActScale / 100).toFixed(2));
  r.setProperty('--imm-align', immAlign);
  localStorage.setItem('lyra_imm_scale', String(immScale));
  localStorage.setItem('soundtrack_imm_font', String(immFontSize));
  localStorage.setItem('lyra_imm_gap', String(immLineGap));
  localStorage.setItem('lyra_imm_act_scale', String(immActScale));
  localStorage.setItem('lyra_imm_align', immAlign);
  if ($('#immScaleRange')) { $('#immScaleRange').value = immScale; $('#immScaleVal').textContent = `${immScale}%`; }
  if ($('#immFontRange')) { $('#immFontRange').value = immFontSize; $('#immFontVal').textContent = `${immFontSize}px`; }
  if ($('#immGapRange')) { $('#immGapRange').value = immLineGap; $('#immGapVal').textContent = `${immLineGap}px`; }
  if ($('#immActScaleRange')) { $('#immActScaleRange').value = immActScale; $('#immActScaleVal').textContent = `${(immActScale / 100).toFixed(2)}x`; }
  $$('#immAlignTabs [data-imm-align]').forEach(b => b.classList.toggle('active', b.dataset.immAlign === immAlign));
  $$('#immStyleTabs [data-imm-style]').forEach(b => b.classList.toggle('active', b.dataset.immStyle === vinylStyle));
  if ($('#immTuneBubblesChk')) $('#immTuneBubblesChk').checked = immBubblesOn;
}

if ($('#immTuneBtn')) {
  $('#immTuneBtn').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#immTuningPop');
    const wasOpen = !pop.hidden;
    closeAllMenus();
    if (!wasOpen) { applyImmTuning(); pop.hidden = false; }
  };
}
if ($('#immTuningPop')) $('#immTuningPop').addEventListener('click', (e) => e.stopPropagation());
if ($('#immScaleRange')) $('#immScaleRange').oninput = () => { immScale = Number($('#immScaleRange').value); applyImmTuning(); };
if ($('#immFontRange')) $('#immFontRange').oninput = () => { immFontSize = Number($('#immFontRange').value); applyImmTuning(); };
if ($('#immGapRange')) $('#immGapRange').oninput = () => { immLineGap = Number($('#immGapRange').value); applyImmTuning(); };
if ($('#immActScaleRange')) $('#immActScaleRange').oninput = () => { immActScale = Number($('#immActScaleRange').value); applyImmTuning(); };
$$('#immAlignTabs [data-imm-align]').forEach(b => { b.onclick = () => { immAlign = b.dataset.immAlign; applyImmTuning(); }; });
$$('#immStyleTabs [data-imm-style]').forEach(b => { b.onclick = () => { vinylStyle = b.dataset.immStyle; localStorage.setItem('soundtrack_vinyl_style', vinylStyle); applyVinylStyle(); applyImmTuning(); }; });
if ($('#immTuneBubblesChk')) $('#immTuneBubblesChk').onchange = () => { if ($('#immTuneBubblesChk').checked !== immBubblesOn) toggleImmBubbles(); };
if ($('#immTuneResetBtn')) {
  $('#immTuneResetBtn').onclick = () => {
    immScale = 100; immFontSize = 22; immLineGap = 12; immActScale = 118; immAlign = 'left';
    applyImmTuning(); toast('沉浸排版已恢复默认');
  };
}

/* ---------------- Cover-Blended One-by-One Floating Hot-Comment Bubbles ---------------- */
let immBubblesOn = localStorage.getItem('lyra_imm_bubbles') !== 'false';
let immBubblePool = [];
let immBubbleCursor = 0;
let immBubbleTimer = null;
let immBubbleTrackKey = '';
let immBubbleHovered = false;
const immCommentsCache = new Map();
let fakeLikedBubbles = new Set();
try { fakeLikedBubbles = new Set(JSON.parse(localStorage.getItem('lyra_fake_likes') || '[]')); } catch {}
let userLocalBubbles = {};
try { userLocalBubbles = JSON.parse(localStorage.getItem('lyra_user_bubbles') || '{}') || {}; } catch {}

function applyImmBubblesState() {
  const ov = $('#immersiveOverlay');
  if (ov) ov.setAttribute('data-bubbles', immBubblesOn ? 'on' : 'off');
  const btn = $('#immBubblesBtn');
  if (btn) {
    btn.classList.toggle('on', immBubblesOn);
    btn.title = immBubblesOn ? '关闭高赞热评浮现气泡（歌词将居中右移）' : '开启高赞热评浮现气泡';
  }
  if ($('#immTuneBubblesChk')) $('#immTuneBubblesChk').checked = immBubblesOn;
}
applyImmBubblesState();
applyImmTuning();

function stopImmBubbleCycle() {
  if (immBubbleTimer) { clearInterval(immBubbleTimer); immBubbleTimer = null; }
}

function bubbleIdFor(c) {
  return `${c.user || ''}::${String(c.content || '').slice(0, 28)}`;
}

function createImmBubbleNode(c, isSelf = false) {
  const bid = bubbleIdFor(c);
  const isLiked = fakeLikedBubbles.has(bid);
  const baseLikes = Number(c.liked_count || 0) + (isLiked ? 1 : 0);
  const fmtLikes = (n) => n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n);
  const av = c.avatar ? `<img src="${esc(c.avatar)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  const el = document.createElement('div');
  el.className = 'imm-bubble' + (isSelf ? ' self-bubble' : '');
  el.innerHTML = `
    <div class="imm-b-text" title="点击查看全部热评">${esc(c.content)}</div>
    <div class="imm-b-meta">
      <span class="imm-b-user">${av}<span>${esc(c.user || '此刻听歌')}</span></span>
      <button type="button" class="imm-b-like-btn ${isLiked ? 'liked' : ''}" title="点个赞">
        ${SVG.heart}<span class="like-num">${fmtLikes(baseLikes)}</span>
      </button>
    </div>`;
  el.querySelector('.imm-b-text').onclick = (ev) => {
    ev.stopPropagation();
    const cur = currentTrack();
    closeImmersive();
    setDock(true, 'comments');
    if (cur) loadCommentsForTrack(cur);
  };
  const likeBtn = el.querySelector('.imm-b-like-btn');
  likeBtn.onclick = (ev) => {
    ev.stopPropagation();
    const nowLiked = !fakeLikedBubbles.has(bid);
    if (nowLiked) fakeLikedBubbles.add(bid); else fakeLikedBubbles.delete(bid);
    try { localStorage.setItem('lyra_fake_likes', JSON.stringify([...fakeLikedBubbles].slice(-200))); } catch {}
    likeBtn.classList.toggle('liked', nowLiked);
    likeBtn.querySelector('.like-num').textContent = fmtLikes(Number(c.liked_count || 0) + (nowLiked ? 1 : 0));
    if (nowLiked) {
      const sp = document.createElement('span');
      sp.className = 'imm-like-spark';
      sp.textContent = '+1';
      likeBtn.appendChild(sp);
      setTimeout(() => sp.remove(), 750);
    }
  };
  return el;
}

function pushOneImmBubble(customComment = null, isSelf = false) {
  const track = $('#immBubblesTrack');
  const ov = $('#immersiveOverlay');
  if (!track || !ov || !immBubblesOn) return;
  const item = customComment || (immBubblePool.length ? immBubblePool[immBubbleCursor++ % immBubblePool.length] : null);
  if (!item) return;
  ov.setAttribute('data-bubbles-empty', 'false');
  const existing = [...track.querySelectorAll('.imm-bubble:not(.leaving)')];
  if (existing.length >= 3) {
    const oldest = existing[0];
    oldest.classList.add('leaving');
    setTimeout(() => oldest.remove(), 520);
  }
  track.appendChild(createImmBubbleNode(item, isSelf));
}

if ($('#immQuickCmtForm')) {
  $('#immQuickCmtForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#immQuickCmtInput');
    const txt = (inp && inp.value || '').trim();
    if (!txt) return;
    inp.value = '';
    const cur = currentTrack();
    const key = cur ? (trackDlKey(cur) || `${cur.song_name}::${cur.singers}`) : 'global';
    const c = { user: '此刻 · 我', content: txt, liked_count: 1, avatar: '' };
    userLocalBubbles[key] = [c, ...(userLocalBubbles[key] || [])].slice(0, 10);
    try { localStorage.setItem('lyra_user_bubbles', JSON.stringify(userLocalBubbles)); } catch {}
    immBubblePool.unshift(c);
    pushOneImmBubble(c, true);
    toast('你的心情气泡已浮现');
  });
  $('#immQuickCmtForm').addEventListener('click', (e) => e.stopPropagation());
}

async function refreshImmBubblesForTrack(track) {
  stopImmBubbleCycle();
  const ov = $('#immersiveOverlay');
  const box = $('#immBubblesTrack');
  if (box) box.innerHTML = '';
  if (!track || !track.song_name || !immBubblesOn || !ov || ov.hidden) {
    if (ov && !immBubblesOn) ov.setAttribute('data-bubbles-empty', 'false');
    return;
  }
  const key = trackDlKey(track) || `${track.song_name}::${track.singers}`;
  immBubbleTrackKey = key;
  let hot = immCommentsCache.get(key);
  if (!hot) {
    ov.setAttribute('data-bubbles-empty', 'true');
    try {
      const res = window.LyraPlugins ? await window.LyraPlugins.getComments(track) : { comments: [] };
      if (immBubbleTrackKey !== key) return;
      hot = (res.comments || [])
        .filter(c => c && c.content && String(c.content).trim().length >= 3)
        .slice(0, 18);
      immCommentsCache.set(key, hot);
    } catch {
      hot = [];
    }
  }
  if (immBubbleTrackKey !== key) return;
  const mine = userLocalBubbles[key] || [];
  immBubblePool = [...mine, ...(hot || [])];
  immBubbleCursor = 0;
  if (!immBubblePool.length) {
    ov.setAttribute('data-bubbles-empty', 'true');
    return;
  }
  ov.setAttribute('data-bubbles-empty', 'false');
  // Spawn gently ONE BY ONE (first immediately, second after 2.4s, then steady 3.6s cadence!)
  pushOneImmBubble(null, mine.length > 0);
  if (immBubblePool.length > 1) {
    setTimeout(() => {
      if (immBubbleTrackKey === key && !$('#immersiveOverlay').hidden && immBubblesOn) pushOneImmBubble();
    }, 2400);
    immBubbleTimer = setInterval(() => {
      if (immBubbleHovered || $('#immersiveOverlay').hidden || !immBubblesOn) return;
      pushOneImmBubble();
    }, 4200);
  }
}

if ($('#immBubblesStage')) {
  $('#immBubblesStage').addEventListener('mouseenter', () => { immBubbleHovered = true; });
  $('#immBubblesStage').addEventListener('mouseleave', () => { immBubbleHovered = false; });
}

function toggleImmBubbles() {
  immBubblesOn = !immBubblesOn;
  localStorage.setItem('lyra_imm_bubbles', String(immBubblesOn));
  applyImmBubblesState();
  if (immBubblesOn) {
    refreshImmBubblesForTrack(currentTrack());
    toast('已开启高赞热评浮现气泡');
  } else {
    stopImmBubbleCycle();
    toast('已关闭热评气泡，歌词已自动居中舒展');
  }
}
if ($('#immBubblesBtn')) $('#immBubblesBtn').onclick = (e) => { e.stopPropagation(); toggleImmBubbles(); };

function triggerImmSwipeVisual(dir) {
  const leftEl = $('.immersive-left');
  if (!leftEl) return;
  const cls = dir === 'next' ? 'swipe-next' : 'swipe-prev';
  leftEl.classList.remove('swipe-next', 'swipe-prev');
  void leftEl.offsetWidth;
  leftEl.classList.add(cls);
}

// Trackpad horizontal swipe & Touch swipe in Immersive Mode to switch Prev / Next track!
let immWheelCool = 0;
$('#immersiveOverlay').addEventListener('wheel', (e) => {
  if ($('#immersiveOverlay').hidden) return;
  if (Math.abs(e.deltaX) > 38 && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.6) {
    const now = Date.now();
    if (now - immWheelCool < 750) return;
    immWheelCool = now;
    e.preventDefault();
    consecutiveErrors = 0;
    if (e.deltaX > 0) { triggerImmSwipeVisual('next'); playNext(false); }
    else { triggerImmSwipeVisual('prev'); playPrev(); }
  }
}, { passive: false });

let immTouchX = 0, immTouchY = 0;
$('#immersiveOverlay').addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) { immTouchX = e.touches[0].clientX; immTouchY = e.touches[0].clientY; }
}, { passive: true });
$('#immersiveOverlay').addEventListener('touchend', (e) => {
  if (!e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - immTouchX;
  const dy = e.changedTouches[0].clientY - immTouchY;
  if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    consecutiveErrors = 0;
    if (dx < 0) { triggerImmSwipeVisual('next'); playNext(false); }
    else { triggerImmSwipeVisual('prev'); playPrev(); }
  }
}, { passive: true });

function openImmersive() {
  if (!currentTrack()) { toast('请先播放一首歌曲'); return; }
  $('#immersiveOverlay').hidden = false;
  document.body.classList.add('immersive-active');
  applyImmBubblesState();
  applyImmTuning();
  setImmersiveHud(false, false);
  syncLyricScroll(true);
  refreshImmBubblesForTrack(currentTrack());
}

function closeImmersive() {
  clearTimeout(immIdleTimer);
  stopImmBubbleCycle();
  $('#immersiveOverlay').hidden = true;
  document.body.classList.remove('immersive-active', 'immersive-player-hidden');
  closeAllMenus();
}

$('#immersiveBtn').onclick = openImmersive;
$('#npCover').onclick = () => {
  if (isMiniPlayerMode) { postNative({ type: 'toggleMiniMode' }); return; }
  if (!$('#immersiveOverlay').hidden) { closeImmersive(); return; }
  openImmersive();
};
$('#immersiveClose').onclick = closeImmersive;
if ($('#immersiveCollapseBtn')) $('#immersiveCollapseBtn').onclick = closeImmersive;

document.addEventListener('mousemove', (e) => {
  if ($('#immersiveOverlay').hidden) return;
  const nearTop = e.clientY <= 115;
  const nearBottom = e.clientY >= window.innerHeight - 130;
  setImmersiveHud(nearTop || !nearBottom, nearBottom);
  scheduleImmersiveAutoHide();
});

$('#immersiveOverlay').addEventListener('dblclick', (e) => {
  if (e.target.closest('button, input, form, .lr, .ctx-menu, .imm-tuning-pop, .vinyl-stage, .imm-bubble')) return;
  closeImmersive();
});

$('#immersiveOverlay').addEventListener('click', (e) => {
  if (e.target.closest('button, input, form, .lr, .ctx-menu, .imm-tuning-pop, .vinyl-stage, .imm-bubble')) return;
  if (!$('#immTuningPop').hidden) { $('#immTuningPop').hidden = true; return; }
  const anyVisible = immHudVisible || immPlayerVisible;
  setImmersiveHud(!anyVisible, !anyVisible);
  if (!anyVisible) scheduleImmersiveAutoHide();
});

function cyclePoeticFx() {
  if (!window.LyraFX) return;
  const modes = window.LyraFX.MODES;
  const curIdx = modes.findIndex(m => m.id === window.LyraFX.getMode());
  const next = modes[(curIdx + 1) % modes.length];
  window.LyraFX.setMode(next.id);
  syncFxUI();
  toast(next.id === 'off' ? '已关闭全局诗意动效' : `全局动效：${next.name}`);
}

$('#vinylStage').onclick = (e) => {
  e.stopPropagation();
  $('#playBtn').click();
};

$('#immMoreBtn').onclick = (e) => {
  e.stopPropagation();
  const menu = $('#immMoreMenu');
  if (!menu.hidden) { menu.hidden = true; return; }
  closeAllMenus();
  const cur = currentTrack();
  const fxCur = window.LyraFX ? window.LyraFX.MODES.find(m => m.id === window.LyraFX.getMode()) : null;
  const items = [
    { icon: SVG.sliders, label: '沉浸视觉排版高级设置…', action: () => { applyImmTuning(); $('#immTuningPop').hidden = false; } },
    { icon: SVG.comment, label: immBubblesOn ? '关闭高赞热评气泡（居中歌词）' : '开启高赞热评气泡', action: () => toggleImmBubbles() },
    { icon: SVG.disc,    label: vinylStyle === 'vinyl' ? '切换为大专辑封面' : '切换为旋转黑胶唱片', action: () => { vinylStyle = vinylStyle === 'vinyl' ? 'cover' : 'vinyl'; localStorage.setItem('soundtrack_vinyl_style', vinylStyle); applyVinylStyle(); } },
    { icon: SVG.sliders, label: `切换全局动效（${fxCur ? fxCur.name : '关'}）`, action: () => cyclePoeticFx() },
    { sep: true },
    { icon: SVG.plus,    label: `放大歌词字号 (${immFontSize}px)`, action: () => { immFontSize += 2; applyImmFont(); } },
    { icon: SVG.x,       label: `缩小歌词字号 (${immFontSize}px)`, action: () => { immFontSize -= 2; applyImmFont(); } },
    { icon: SVG.clock,   label: '歌词提前 0.5 秒', action: () => adjustLyricOffset(-0.5) },
    { icon: SVG.clock,   label: '歌词延后 0.5 秒', action: () => adjustLyricOffset(0.5) },
    { sep: true },
    { icon: SVG.comment, label: '查看 / 下载歌曲热评', action: () => { closeImmersive(); setDock(true, 'comments'); if (cur) loadCommentsForTrack(cur); } },
    { icon: SVG.swap,    label: '切换音源 / 无损版本', action: () => openAlternativesModal() },
    { icon: SVG.sliders, label: '均衡器与倍速设置', action: () => { $('#eqModal').hidden = false; } },
  ];
  menu.innerHTML = buildMenuHTML(items);
  menu.querySelectorAll('.ctx-item').forEach(btn => {
    btn.onclick = (ev) => {
      ev.stopPropagation();
      const it = items[Number(btn.dataset.midx)];
      closeAllMenus();
      it && it.action && it.action();
    };
  });
  const r = e.currentTarget.getBoundingClientRect();
  menu.hidden = false;
  const mRect = menu.getBoundingClientRect();
  positionMenu(menu, r.right - mRect.width, r.bottom + 8);
};

/* ------------------------------------------------------------------ */
/* 10-Band Web Audio Equalizer & Playback Speed                        */
/* ------------------------------------------------------------------ */
function initEqUI() {
  const presetsWrap = $('#eqPresets');
  presetsWrap.innerHTML = '';
  EQ_PRESETS.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'eq-preset-btn'; b.dataset.preset = p.id; b.textContent = p.label;
    b.onclick = () => {
      eqGains = p.gains.slice(); eqEnabled = true; $('#eqEnableChk').checked = true;
      applyEqToFilters(); syncEqSlidersUI(); saveEqState();
      toast(`已应用音效：${p.label}`);
    };
    presetsWrap.appendChild(b);
  });

  const slidersWrap = $('#eqSliders');
  slidersWrap.innerHTML = '';
  EQ_BANDS.forEach((_, i) => {
    const col = document.createElement('div');
    col.className = 'eq-band';
    col.innerHTML = `
      <span class="eq-db" id="eqDb${i}">0</span>
      <input type="range" class="eq-range" id="eqRange${i}" min="-12" max="12" step="1" value="${eqGains[i]}">
      <span class="eq-freq">${EQ_LABELS[i]}</span>`;
    col.querySelector('input').addEventListener('input', (e) => {
      eqGains[i] = Number(e.target.value);
      applyEqToFilters(); syncEqSlidersUI(); saveEqState();
    });
    slidersWrap.appendChild(col);
  });

  $('#eqEnableChk').checked = eqEnabled;
  $('#eqEnableChk').onchange = () => { eqEnabled = $('#eqEnableChk').checked; applyEqToFilters(); saveEqState(); syncEqBtnState(); };
  $$('.speed-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.speed) === playbackSpeed);
    btn.onclick = () => {
      playbackSpeed = Number(btn.dataset.speed);
      audio.playbackRate = playbackSpeed;
      localStorage.setItem('soundtrack_speed', String(playbackSpeed));
      $$('.speed-btn').forEach(b => b.classList.toggle('active', b === btn));
      syncEqBtnState();
      pushNativeLyric(true);
      toast(`播放倍速：${playbackSpeed}x`);
    };
  });
  syncEqSlidersUI();
}

function syncEqSlidersUI() {
  EQ_BANDS.forEach((_, i) => {
    const v = eqGains[i] || 0;
    const inp = $(`#eqRange${i}`), lbl = $(`#eqDb${i}`);
    if (inp) inp.value = v;
    if (lbl) lbl.textContent = v > 0 ? `+${v}` : String(v);
  });
  $$('.eq-preset-btn').forEach(btn => {
    const p = EQ_PRESETS.find(x => x.id === btn.dataset.preset);
    btn.classList.toggle('active', Boolean(p && p.gains.every((g, idx) => g === eqGains[idx])));
  });
  syncEqBtnState();
}

function syncEqBtnState() {
  updateMoreDot();
}
function saveEqState() {
  localStorage.setItem('soundtrack_eq_enabled', String(eqEnabled));
  localStorage.setItem('soundtrack_eq_gains', JSON.stringify(eqGains));
}
function applyEqToFilters() {
  eqFilters.forEach((f, i) => { f.gain.value = eqEnabled ? (eqGains[i] || 0) : 0; });
}

function getRealPlaybackTime() {
  return audio.currentTime || 0;
}

$('#eqModalClose').onclick = () => { $('#eqModal').hidden = true; };
$('#eqModalDone').onclick = () => { $('#eqModal').hidden = true; };
$('#eqModal').addEventListener('click', (e) => { if (e.target.id === 'eqModal') $('#eqModal').hidden = true; });
$('#eqResetBtn').onclick = () => {
  eqGains = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  applyEqToFilters(); syncEqSlidersUI(); saveEqState();
  toast('均衡器已重置为原声平直');
};

/* ------------------------------------------------------------------ */
/* Alternate Version Switcher (Across Installed Plugins)               */
/* ------------------------------------------------------------------ */
async function openAlternativesModal(targetTrack = null) {
  const target = targetTrack || currentTrack();
  if (!target) { toast('请先选择一首歌曲'); return; }
  const isCurrent = currentTrack() && currentTrack().track_id === target.track_id;

  $('#altModalTitle').textContent = `切换插件版本 · ${target.song_name}`;
  $('#altModalSub').textContent = `艺人：${target.singers} · 正在已启用插件中搜寻匹配版本…`;
  $('#altModalList').innerHTML = `<div class="loading-row"><span class="spin"></span> 检索中…</div>`;
  $('#altModal').hidden = false;

  try {
    const res = window.LyraPlugins
      ? await window.LyraPlugins.search(`${target.song_name} ${target.singers || ''}`.trim(), 1, 'music', { timeoutMs: 8000 })
      : { items: [] };
    const alts = (res.items || []).map(normalizeTrackMeta).slice(0, 16);
    const wrap = $('#altModalList');
    wrap.innerHTML = '';
    if (!alts.length) {
      wrap.innerHTML = '<div class="loading-row">已启用插件中暂未找到其他版本</div>';
      return;
    }
    $('#altModalSub').textContent = `共找到 ${alts.length} 个插件版本，点选即可无缝播放`;
    alts.forEach(alt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alt-item';
      btn.innerHTML = `
        <div class="alt-main">
          <div class="alt-title">${esc(alt.song_name)} — ${esc(alt.singers)}</div>
          <div class="alt-meta">${esc(cleanAlbum(alt.album))} · ${esc(cleanDur(alt.duration, alt.duration_sec))}</div>
        </div>
        <div class="alt-badges">
          <span class="alt-tag">${esc(alt.source_label || '插件')}</span>
        </div>`;
      btn.onclick = () => {
        $('#altModal').hidden = true;
        if (isCurrent) {
          playQueue[queueIndex] = alt;
          playAtIndex(queueIndex);
        } else {
          startQueueFromList([alt], 0, null);
        }
        toast(`已切换至「${alt.source_label || '插件'}」版本`);
      };
      wrap.appendChild(btn);
    });
  } catch {
    $('#altModalList').innerHTML = '<div class="loading-row">检索备用版本失败，请重试</div>';
  }
}

$('#altModalClose').onclick = () => { $('#altModal').hidden = true; };
$('#altModal').addEventListener('click', (e) => { if (e.target.id === 'altModal') $('#altModal').hidden = true; });

/* ------------------------------------------------------------------ */
/* Independent Play Queue & Separate Shuffle / Repeat Controls         */
/* ------------------------------------------------------------------ */
function currentTrack() {
  if (queueIndex < 0 || queueIndex >= playQueue.length) return null;
  return playQueue[queueIndex];
}

function startQueueFromList(list, index, contextId = null) {
  playQueue = list.map(t => ({ ...t }));
  queueContextId = contextId;
  shuffleHistory = [];
  consecutiveErrors = 0;
  playAtIndex(index);
}

function enqueueNext(track) {
  if (!playQueue.length || queueIndex < 0) {
    startQueueFromList([track], 0, null);
    toast(`开始播放《${track.song_name}》`);
    return;
  }
  const existingIdx = playQueue.findIndex(t => t.track_id === track.track_id);
  if (existingIdx === queueIndex) { toast(`正在播放《${track.song_name}》`); return; }
  if (existingIdx > -1) {
    playQueue.splice(existingIdx, 1);
    if (existingIdx < queueIndex) queueIndex--;
  }
  playQueue.splice(queueIndex + 1, 0, { ...track });
  renderQueue();
  saveSessionState();
  toast(`已设为下一首播放：《${track.song_name}》`);
}

function syncTransportModes() {
  $('#shuffleBtn').classList.toggle('active', shuffleOn);
  $('#shuffleBtn').title = shuffleOn ? '随机播放：已开启' : '随机播放：已关闭';

  const repBtn = $('#repeatBtn');
  repBtn.classList.toggle('active', repeatMode !== 'off');
  $('#repeatOneTag').hidden = repeatMode !== 'one';
  const repLabels = { all: '列表循环', one: '单曲循环', off: '顺序播放' };
  repBtn.title = `循环模式：${repLabels[repeatMode]}`;
  renderQueue();
}

$('#shuffleBtn').onclick = () => {
  shuffleOn = !shuffleOn;
  localStorage.setItem('soundtrack_shuffle', String(shuffleOn));
  syncTransportModes();
  toast(shuffleOn ? '已开启随机播放' : '已关闭随机播放');
};

$('#repeatBtn').onclick = () => {
  const order = ['all', 'one', 'off'];
  repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
  localStorage.setItem('soundtrack_repeat', repeatMode);
  syncTransportModes();
  const labels = { all: '列表循环', one: '单曲循环', off: '顺序播放（播完停止）' };
  toast(`循环模式：${labels[repeatMode]}`);
};

function renderQueue() {
  const repLabels = { all: '列表循环', one: '单曲循环', off: '顺序播放' };
  const modeStr = `${isRoamMode ? '私人漫游 · ' : ''}${shuffleOn ? '随机 · ' : ''}${repLabels[repeatMode]}`;
  $('#queueModeSummary').textContent = `${modeStr} · ${playQueue.length} 首`;
  $('#tabQueueCount').textContent = String(playQueue.length);
  const badge = $('#queueBadge');
  badge.textContent = String(playQueue.length);
  badge.hidden = playQueue.length === 0;

  const list = $('#queueList');
  list.innerHTML = '';
  if (!playQueue.length) {
    list.innerHTML = '<li class="dl-empty">待播队列为空</li>';
    return;
  }
  playQueue.forEach((t, i) => {
    const li = document.createElement('li');
    li.className = 'q-item' + (i === queueIndex ? ' playing' : '');
    li.innerHTML = `
      <span class="q-idx">${i === queueIndex ? '▸' : i + 1}</span>
      <div class="q-meta">
        <div class="q-name">${esc(t.song_name)}</div>
        <div class="q-artist">${esc(t.singers)} · ${esc(t.source)}</div>
      </div>
      <button class="q-rm" title="移除">${SVG.x}</button>`;
    li.onclick = () => { consecutiveErrors = 0; playAtIndex(i); };
    li.querySelector('.q-rm').onclick = (e) => {
      e.stopPropagation();
      playQueue.splice(i, 1);
      if (i < queueIndex) queueIndex--;
      else if (i === queueIndex) {
        if (!playQueue.length) { queueIndex = -1; audio.pause(); }
        else playAtIndex(Math.min(queueIndex, playQueue.length - 1));
      }
      renderQueue();
    };
    list.appendChild(li);
  });
}

$('#clearQueueBtn').onclick = () => {
  playQueue = []; queueIndex = -1; queueContextId = null; isRoamMode = false;
  audio.pause(); audio.removeAttribute('src');
  $('#player').dataset.empty = 'true';
  renderQueue(); syncRowHighlights();
  saveSessionState();
  pushNativeLyric(true);
  toast('已清空待播队列');
};

function playNext(isAuto = false) {
  if (isAuto && sleepMode === 'track') {
    clearSleepTimer(); audio.pause();
    toast('已播完当前曲目并按定时暂停');
    return;
  }
  if (!playQueue.length) return;
  if (isAuto && repeatMode === 'one') {
    audio.currentTime = 0;
    audio.play().catch(() => {});
    return;
  }
  if (playQueue.length === 1) {
    if (isAuto && repeatMode === 'off') { toast('待播队列已播完'); return; }
    audio.currentTime = 0;
    audio.play().catch(() => {});
    if (!isAuto) toast('当前队列仅 1 首曲目');
    return;
  }

  let nextIdx;
  if (shuffleOn) {
    if (queueIndex >= 0) shuffleHistory.push(queueIndex);
    if (shuffleHistory.length > 80) shuffleHistory.shift();
    do { nextIdx = Math.floor(Math.random() * playQueue.length); } while (nextIdx === queueIndex);
  } else if (repeatMode === 'off' && isAuto) {
    if (queueIndex + 1 >= playQueue.length) { toast('待播队列已播完'); return; }
    nextIdx = queueIndex + 1;
  } else {
    nextIdx = (queueIndex + 1) % playQueue.length;
  }
  if (isRoamMode && nextIdx >= playQueue.length - 3) appendMoreRoamTracks();
  playAtIndex(nextIdx);
}

function playPrev() {
  if (!playQueue.length) return;
  if (audio.currentTime > 4 && playQueue.length === 1) { audio.currentTime = 0; return; }
  if (shuffleOn && shuffleHistory.length) {
    const prevIdx = shuffleHistory.pop();
    if (prevIdx >= 0 && prevIdx < playQueue.length) { playAtIndex(prevIdx); return; }
  }
  playAtIndex((queueIndex - 1 + playQueue.length) % playQueue.length);
}

function schedulePrefetchNext() {
  clearTimeout(prefetchTimer);
  if (playQueue.length <= 1 || repeatMode === 'one') return;
  const nextIdx = (queueIndex + 1) % playQueue.length;
  const nextTrack = playQueue[nextIdx];
  if (!nextTrack || nextTrack.is_local || nextTrack.stream_url || nextTrack._resolvedMedia || prefetchedIds.has(nextTrack.track_id)) return;
  prefetchTimer = setTimeout(async () => {
    if (!nextTrack || !nextTrack.plugin_id || !window.LyraPlugins) return;
    prefetchedIds.add(nextTrack.track_id);
    try {
      const m = await window.LyraPlugins.resolveMediaSource(nextTrack, defaultDlQuality);
      if (m && m.url) nextTrack._resolvedMedia = m;
    } catch {}
  }, 900);
}

/* ------------------------------------------------------------------ */
/* Web Audio Graph (10-Band EQ) & MediaSession                         */
/* ------------------------------------------------------------------ */
let audioCtx = null, srcNode = null;

function ensureAudioGraph() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AC();
  srcNode = audioCtx.createMediaElementSource(audio);
  eqFilters = EQ_BANDS.map((freq, idx) => {
    const f = audioCtx.createBiquadFilter();
    f.type = idx === 0 ? 'lowshelf' : (idx === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking');
    f.frequency.value = freq;
    f.Q.value = 1.4;
    f.gain.value = eqEnabled ? (eqGains[idx] || 0) : 0;
    return f;
  });
  let eqOut = srcNode;
  eqFilters.forEach(f => { eqOut.connect(f); eqOut = f; });

  // Real-time FFT AnalyserNode driving LyraFX top-layer poetic visuals
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.80;
  eqOut.connect(analyser);
  analyser.connect(audioCtx.destination);
  window.__lyraAnalyser = analyser;
}

function buildProxyAudioUrl(url, headers) {
  let q = `/api/proxy/audio?u=${encodeURIComponent(url)}`;
  if (headers && Object.keys(headers).length) {
    try {
      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(headers))))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      q += `&h=${encodeURIComponent(b64)}`;
    } catch {}
  }
  return q;
}

async function resolvePlayableUrl(track) {
  if (!track) throw new Error('无效曲目');
  // 1. Local Hi-Fi file or Personal Cloud backend stream
  if (track.stream_url && String(track.stream_url).startsWith('/api/')) {
    return track.stream_url;
  }
  if (track.is_local && track.file_key) {
    return `/api/local/stream/${encodeURIComponent(track.file_key)}`;
  }
  if (track.is_local && track.local_path) {
    return `/api/downloads/stream/${encodeURIComponent(track.local_path)}`;
  }
  // 2. Open Radio or direct stream URL without plugin
  if (track.is_radio && track.direct_url) {
    return buildProxyAudioUrl(track.direct_url, {});
  }
  // 3. Installed Plugin resolution with live playback quality & cross-plugin auto-fallback
  if (track.plugin_id && window.LyraPlugins) {
    const media = (track._resolvedMedia && track._resolvedQuality === playQuality)
      ? track._resolvedMedia
      : await window.LyraPlugins.resolveWithAutoFallback(track, playQuality);
    if (media && media.url) {
      track._resolvedMedia = media;
      track._resolvedQuality = playQuality;
      if (media.lossless) track.lossless = true;
      if (media.ext) track.ext = media.ext;
      return buildProxyAudioUrl(media.url, media.headers || {});
    }
  }
  // 4. Fallback: search enabled plugins by song + artist (e.g. saved playlist tracks!)
  if (window.LyraPlugins && window.LyraPlugins.getEnabledCount() > 0 && track.song_name) {
    toast(`正在通过已启用插件按「${PLAY_QUAL_SHORT[playQuality]}」音质匹配《${track.song_name}》…`);
    const found = await window.LyraPlugins.search(`${track.song_name} ${track.singers || ''}`.trim(), 1, 'music', { timeoutMs: 7000 });
    if (found.items && found.items.length) {
      const media = await window.LyraPlugins.resolveMediaSource(found.items[0], playQuality);
      if (media && media.url) {
        track._resolvedMedia = media;
        track._resolvedQuality = playQuality;
        return buildProxyAudioUrl(media.url, media.headers || {});
      }
    }
  }
  if (track.direct_url) return buildProxyAudioUrl(track.direct_url, {});
  throw new Error('未找到可播放音源，请确认已启用对应插件或本地文件存在');
}

async function playAtIndex(idx) {
  if (idx < 0 || idx >= playQueue.length) return;
  playTrackStartedAt = Date.now();
  playTrackCompleteSent = false;
  const rc = $('#resumeChipBtn');
  if (rc) rc.hidden = true;

  queueIndex = idx;
  lyricOffset = 0;
  const myReq = ++playRequestId;
  const track = playQueue[idx];

  updateNowPlayingUI(track);
  syncRowHighlights();
  renderQueue();
  saveSessionState();

  let srcUrl = '';
  try {
    srcUrl = await resolvePlayableUrl(track);
    if (myReq !== playRequestId) return;
  } catch (err) {
    if (myReq !== playRequestId) return;
    handlePlaybackFailure(track, err.message);
    return;
  }

  ensureAudioGraph();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  audio.src = srcUrl;
  audio.playbackRate = playbackSpeed;

  loadLyrics(track);
  updateMediaSession(track);

  audio.play().then(() => {
    if (myReq !== playRequestId) return;
    syncPlayIcon(true);
    recordHistory(track);
    schedulePrefetchNext();
  }).catch((err) => {
    if (myReq !== playRequestId) return;
    if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return;
    handlePlaybackFailure(track, '音频流加载失败');
  });
}

function handlePlaybackFailure(track, reason) {
  consecutiveErrors += 1;
  if (playQueue.length > 1 && consecutiveErrors < Math.min(playQueue.length, 6)) {
    toast(`《${track.song_name}》暂无法播放，自动切换下一首`);
    setTimeout(() => playNext(true), 350);
  } else {
    toast(`无法播放《${track.song_name}》：${reason || '可在更多菜单中尝试切换音源'}`);
  }
}

function updateNowPlayingUI(t) {
  $('#player').dataset.empty = 'false';
  const cleanNm = stripSiteWm(t.song_name);
  const cleanSg = stripSiteWm(t.singers);
  $('#npTitle').textContent = cleanNm;
  $('#npArtist').textContent = cleanSg;
  $('#npMiniLyric').textContent = '';

  const qTag = $('#npQuality');
  if (t.lossless) { qTag.textContent = '无损'; qTag.title = `${(t.ext || 'FLAC').toUpperCase()} · ${t.source_label || t.source || ''}`; qTag.hidden = false; }
  else { qTag.hidden = true; }

  $('#dockNow').hidden = false;
  $('#dockNowTitle').textContent = cleanNm;
  $('#dockNowArtist').textContent = `${cleanSg} · ${t.source}`;

  $('#immersiveTitle').textContent = cleanNm;
  $('#immersiveArtist').textContent = cleanSg;
  const badges = [];
  if (t.source_label) badges.push(`<span>${esc(t.source_label)}</span>`);
  if (t.ext) badges.push(`<span class="${t.lossless ? 'lossless' : ''}">${esc(t.ext.toUpperCase())}${t.lossless ? ' 无损' : ''}</span>`);
  if (t.file_size) badges.push(`<span>${esc(t.file_size)}</span>`);
  $('#immersiveBadges').innerHTML = badges.join('');

  const csrc = coverSrcFor(t);
  const fallback = `<div class="np-cover-fallback">${SVG.note}</div>`;
  const targets = [$('#npCover'), $('#dockNowCover'), $('#immersiveCover'), $('#vinylLabel')];
  targets.forEach(el => { el.innerHTML = fallback; });
  $('#immersiveBg').style.backgroundImage = '';
  if (csrc) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      targets.forEach(el => { el.innerHTML = ''; el.appendChild(img.cloneNode()); });
      $('#immersiveBg').style.backgroundImage = `url("${csrc}")`;
      updateAmbientFromImage(img);
    };
    img.src = csrc;
  }
  syncAllFavButtons();
  syncNowPlayingDlBtn();
  pushNativeLyric(true);
  if (openCols.comments) loadCommentsForTrack(t);
  if (!$('#immersiveOverlay').hidden && immBubblesOn) refreshImmBubblesForTrack(t);
}

function updateMediaSession(t) {
  if (!('mediaSession' in navigator)) return;
  try {
    const csrc = coverSrcFor(t);
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.song_name,
      artist: t.singers,
      album: t.album || t.source_label || 'Lyra',
      artwork: csrc ? [{ src: new URL(csrc, location.origin).href, sizes: '512x512', type: 'image/jpeg' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => { consecutiveErrors = 0; playPrev(); });
    navigator.mediaSession.setActionHandler('nexttrack', () => { consecutiveErrors = 0; playNext(false); });
    navigator.mediaSession.setActionHandler('seekto', (d) => {
      if (d.seekTime != null && isFinite(audio.duration)) audio.currentTime = d.seekTime;
    });
  } catch {}
}

function syncRowHighlights() {
  const cur = currentTrack();
  $$('.row.playing').forEach(r => r.classList.remove('playing'));
  if (!cur) return;
  $$(`.row[data-tid="${CSS.escape(cur.track_id)}"]`).forEach(r => r.classList.add('playing'));
}

$('#playBtn').onclick = () => {
  if (!currentTrack()) {
    if (playQueue.length) playAtIndex(0);
    else if ((dailyData?.tracks || []).length) startQueueFromList(dailyData.tracks, 0, `daily:${dailyData.date}:${dailySeed}`);
    else if (searchResults.length) startQueueFromList(searchResults, 0, `search:${activeSearchId}`);
    return;
  }
  if (!audio.getAttribute('src')) {
    playAtIndex(queueIndex);
    return;
  }
  if (audio.paused) {
    if (audioCtx?.state === 'suspended') audioCtx.resume();
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
};
$('#prevBtn').onclick = () => { consecutiveErrors = 0; playPrev(); };
$('#nextBtn').onclick = () => { consecutiveErrors = 0; playNext(false); };
$('#npFavBtn').onclick = () => { const cur = currentTrack(); if (cur) toggleFavorite(cur); };
function stripSiteWm(v) {
  return String(v || '').replace(/\s*[\[\(【（]\s*(?:https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}\s*[\]\)】）]\s*/ig, '').trim();
}
function trackDlKey(t) {
  if (!t) return '';
  if (t.dl_key) return String(t.dl_key);
  const s = stripSiteWm(t.song_name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const aFirst = stripSiteWm(t.singers).toLowerCase().split(/[/,&、，]+/)[0] || '';
  const a = aFirst.replace(/[^\p{L}\p{N}]+/gu, '');
  return s ? `${s}::${a}` : '';
}
function isTrackDownloaded(t) {
  if (!t) return false;
  if (t.is_local) return true;
  const k = trackDlKey(t);
  return Boolean(k && downloadedTrackKeys.has(k));
}
function markRowDownloadedInDOM(dk) {
  if (!dk) return;
  $$(`.row[data-dlkey="${CSS.escape(dk)}"]`).forEach(row => {
    const srcEl = row.querySelector('.r-src');
    if (srcEl && !srcEl.querySelector('.tag.downloaded')) {
      srcEl.innerHTML = `<span class="tag downloaded" title="已在本地曲库">已下载</span>`;
    }
  });
}
function syncNowPlayingDlBtn() {
  const btn = $('#npDlBtn');
  if (!btn) return;
  const cur = currentTrack();
  const done = isTrackDownloaded(cur);
  btn.classList.toggle('done', done);
  btn.innerHTML = done
    ? '<svg class="sf" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>'
    : '<svg class="sf" viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.2-4.2M12 15l4.2-4.2M5 19h14"/></svg>';
  btn.title = done ? '已下载到本地曲库（点击可重新下载）' : '下载当前歌曲到本地';
}
if ($('#npDlBtn')) {
  $('#npDlBtn').onclick = (e) => {
    e.stopPropagation();
    const cur = currentTrack();
    if (!cur) return;
    if (cur.is_local) { toast('该歌曲已在本地曲库中'); return; }
    requestSingleDownload(cur, $('#npDlBtn'));
  };
}
$('#npArtist').onclick = () => {
  const cur = currentTrack();
  if (!cur) return;
  const primary = (cur.singers || '').split('/')[0].split(',')[0].trim();
  if (primary && primary !== '未知艺人' && primary !== '本地音乐') quickSearchKeyword(primary);
};

audio.addEventListener('playing', () => { consecutiveErrors = 0; syncPlayIcon(true); });
audio.addEventListener('play', () => { syncPlayIcon(true); });
audio.addEventListener('pause', () => { syncPlayIcon(false); });
audio.addEventListener('seeked', () => { pushNativeLyric(true); });
audio.addEventListener('ended', () => { syncPlayIcon(false); playNext(true); });
audio.addEventListener('error', () => {
  const cur = currentTrack();
  if (!cur || !audio.getAttribute('src')) return;
  handlePlaybackFailure(cur, '音频流加载失败');
});

let lastPlayIconState = null;
function syncPlayIcon(playing) {
  const isPlaying = Boolean(playing);
  if (lastPlayIconState !== isPlaying) {
    lastPlayIconState = isPlaying;
    const btn = $('#playBtn');
    if (btn) {
      btn.innerHTML = isPlaying ? SVG.pauseMain : SVG.playMain;
      btn.classList.toggle('is-playing', isPlaying);
      btn.setAttribute('aria-label', isPlaying ? '暂停' : '播放');
    }
  }
  $('#vinylStage').classList.toggle('spinning', isPlaying);
  pushNativeLyric(true);
}

/* time, seek hover tooltip & volume */
audio.addEventListener('loadedmetadata', () => {
  const d = audio.duration;
  $('#durTime').textContent = fmt(d);
  // Guard against expired-account / voice-error short clips (<20s when track is >=90s)
  const cur = currentTrack();
  if (cur && !cur.is_local && (cur.duration_sec || 0) >= 90 && isFinite(d) && d > 0 && d < 20) {
    audio.pause();
    handlePlaybackFailure(cur, '检测到异常语音提示片段，已自动切换下一曲');
  }
});
audio.addEventListener('timeupdate', () => {
  if (lastPlayIconState !== !audio.paused) syncPlayIcon(!audio.paused);
  const d = audio.duration || 0;
  const c = getRealPlaybackTime();
  $('#curTime').textContent = fmt(c);
  const p = d ? Math.min(100, (c / d) * 100) : 0;
  $('#seekFill').style.width = p + '%';
  $('#seekKnob').style.left = p + '%';
  syncLyric(c);
  if (!playTrackCompleteSent && d > 25 && (c / d >= 0.72 || c >= 90)) {
    playTrackCompleteSent = true;
    const cur = currentTrack();
    if (cur) sendTasteSignal('complete', cur, { durationSec: d });
  }
});
function fmt(s) {
  if (!isFinite(s) || s < 0) return '0:00';
  s = Math.floor(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const seekTrack = $('#seekTrack'), seekTip = $('#seekTip');
seekTrack.addEventListener('mousemove', (e) => {
  if (!audio.duration || !isFinite(audio.duration)) { seekTip.classList.remove('show'); return; }
  const rect = seekTrack.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  seekTip.textContent = fmt(ratio * audio.duration);
  seekTip.style.left = `${ratio * 100}%`;
  seekTip.classList.add('show');
});
seekTrack.addEventListener('mouseleave', () => seekTip.classList.remove('show'));

dragControl(seekTrack, (ratio) => { if (audio.duration) audio.currentTime = ratio * audio.duration; });
const volFill = $('#volFill');
function setVolume(ratio) {
  const r = Math.min(1, Math.max(0, ratio));
  audio.volume = r;
  if (r > 0) lastVolume = r;
  volFill.style.width = (r * 100) + '%';
  $('#volIcon').innerHTML = r === 0 ? SVG.volMute : (r < 0.45 ? SVG.volLow : SVG.volHigh);
}
setVolume(lastVolume);
dragControl($('#volTrack'), setVolume);
$('#volMuteBtn').onclick = () => {
  if (audio.volume > 0) { lastVolume = audio.volume; setVolume(0); }
  else setVolume(lastVolume || 0.75);
};

function dragControl(track, onSet) {
  const handle = (e) => {
    const rect = track.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    onSet(Math.min(1, Math.max(0, x / rect.width)));
  };
  let dragging = false;
  const down = (e) => { dragging = true; handle(e); e.preventDefault(); };
  track.addEventListener('mousedown', down);
  track.addEventListener('touchstart', down, { passive: false });
  window.addEventListener('mousemove', (e) => dragging && handle(e));
  window.addEventListener('touchmove', (e) => dragging && handle(e), { passive: false });
  window.addEventListener('mouseup', () => dragging = false);
  window.addEventListener('touchend', () => dragging = false);
}

/* ------------------------------------------------------------------ */
/* Sleep Timer                                                         */
/* ------------------------------------------------------------------ */
function updateMoreDot() {
  const eqActive = (eqEnabled && eqGains.some(g => g !== 0)) || playbackSpeed !== 1;
  $('#moreActiveDot').hidden = !(sleepMode || dlCount > 0 || eqActive);
}

function clearSleepTimer() {
  sleepMode = null; sleepEndAt = 0;
  if (sleepInterval) { clearInterval(sleepInterval); sleepInterval = null; }
  $('#sleepStatusText').textContent = '当前未开启定时';
  updateMoreDot();
}

function setSleepTimer(val) {
  clearSleepTimer();
  if (val === '0') { toast('已关闭睡眠定时'); return; }
  if (val === 'track') {
    sleepMode = 'track';
    $('#sleepStatusText').textContent = '播完当前曲目后自动暂停';
    updateMoreDot();
    toast('已设为播完当前曲目后暂停');
    return;
  }
  const mins = Number(val);
  if (mins > 0) {
    sleepMode = 'time';
    sleepEndAt = Date.now() + mins * 60 * 1000;
    const tick = () => {
      const remMs = sleepEndAt - Date.now();
      if (remMs <= 0) { clearSleepTimer(); audio.pause(); toast('睡眠定时已到，已暂停播放'); return; }
      $('#sleepStatusText').textContent = `将在约 ${Math.ceil(remMs / 60000)} 分钟后暂停播放`;
    };
    tick();
    sleepInterval = setInterval(tick, 10000);
    updateMoreDot();
    toast(`已开启 ${mins} 分钟睡眠定时`);
  }
}

$('#sleepModalClose').onclick = () => { $('#sleepModal').hidden = true; };
$('#sleepModal').addEventListener('click', (e) => { if (e.target.id === 'sleepModal') $('#sleepModal').hidden = true; });
$$('[data-sleep]').forEach(btn => { btn.onclick = () => { setSleepTimer(btn.dataset.sleep); $('#sleepModal').hidden = true; }; });

/* ------------------------------------------------------------------ */
/* Precision Multi-Source Synced Lyrics & Guaranteed Smooth Scroll     */
/* ------------------------------------------------------------------ */
let lyricLines = [];
let lyricActive = -1;
let lyricAlts = [];
let lyricAltIdx = 0;

function loadSavedLyricOffset(track) {
  if (!track || !track.track_id) return 0;
  try {
    const map = JSON.parse(localStorage.getItem('lyra_lrc_offsets') || '{}');
    const v = Number(map[track.track_id]);
    return isFinite(v) ? v : 0;
  } catch { return 0; }
}
function saveLyricOffset(track, off) {
  if (!track || !track.track_id) return;
  try {
    const map = JSON.parse(localStorage.getItem('lyra_lrc_offsets') || '{}');
    if (Math.abs(off) < 0.05) delete map[track.track_id];
    else map[track.track_id] = off;
    const keys = Object.keys(map);
    if (keys.length > 200) delete map[keys[0]];
    localStorage.setItem('lyra_lrc_offsets', JSON.stringify(map));
  } catch {}
}

function renderLyricCandidate(lrcText, srcLabel) {
  const targets = [$('#lyricsScroll'), $('#immersiveLyricsScroll')];
  const parsed = parseLRC(lrcText || '');
  lyricLines = parsed.lines;
  lyricIsTimed = parsed.timed;
  lyricSourceLabel = srcLabel || (parsed.timed ? '同步歌词' : '纯文本歌词');

  if ($('#lyricMetaBar')) {
    $('#lyricMetaBar').hidden = false;
    $('#lyricSourceTag').textContent = lyricLines.length
      ? (lyricIsTimed ? lyricSourceLabel : `${lyricSourceLabel} · 跟随进度滚动`)
      : '暂未匹配到歌词';
  }
  if ($('#lyricCycleAltBtn')) {
    $('#lyricCycleAltBtn').hidden = lyricAlts.length < 2;
    $('#lyricCycleAltBtn').textContent = `换轴 (${lyricAltIdx + 1}/${lyricAlts.length})`;
  }
  if (!lyricLines.length) {
    targets.forEach(s => { s.innerHTML = '<div class="empty">暂未找到同步歌词，可点击上方「重搜」</div>'; });
    pushNativeLyric(true);
    return;
  }
  targets.forEach(scroll => {
    scroll.innerHTML = '';
    lyricLines.forEach((l, i) => {
      const d = document.createElement('div');
      d.className = 'lr' + (l.t == null ? ' plain' : '');
      d.dataset.i = i;
      d.innerHTML = `<span class="lr-txt">${esc(l.text)}</span>` + (l.sub ? `<span class="lr-sub">${esc(l.sub)}</span>` : '');
      if (l.t != null) {
        d.onclick = () => { if (isFinite(audio.duration)) audio.currentTime = Math.max(0, l.t - lyricOffset); };
      }
      scroll.appendChild(d);
    });
  });
  syncLyric(getRealPlaybackTime(), true);
  pushNativeLyric(true);
}

async function loadLyrics(trackOrToken, forceRefresh = false) {
  const reqId = ++lyricRequestId;
  lyricLines = []; lyricActive = -1; lyricIsTimed = true; lyricSourceLabel = '';
  lyricAlts = []; lyricAltIdx = 0;
  const targets = [$('#lyricsScroll'), $('#immersiveLyricsScroll')];
  targets.forEach(s => { s.innerHTML = '<div class="empty">正在匹配同步歌词…</div>'; s.scrollTop = 0; });
  $('#npMiniLyric').textContent = '';
  if ($('#lyricMetaBar')) $('#lyricMetaBar').hidden = true;

  const track = (typeof trackOrToken === 'object' && trackOrToken) ? trackOrToken : currentTrack();
  if (!track || !track.song_name) {
    targets.forEach(s => { s.innerHTML = '<div class="empty">暂无歌词</div>'; });
    return;
  }
  lyricOffset = loadSavedLyricOffset(track);

  // 1. Try installed plugin's getLyric() first
  if (track.plugin_id && window.LyraPlugins) {
    try {
      const plgLrc = await window.LyraPlugins.getLyric(track);
      if (reqId !== lyricRequestId) return;
      if (plgLrc && plgLrc.rawLrc) {
        lyricAlts = [{ lyric: plgLrc.rawLrc, source: track.source_label || '插件歌词' }];
        renderLyricCandidate(plgLrc.rawLrc, track.source_label || '插件歌词');
        return;
      }
    } catch {}
  }

  // 2. Fallback to local sidecar .lrc -> open lrclib.net
  try {
    const p = new URLSearchParams({
      song: track.song_name || '',
      artist: track.singers || '',
      file_key: track.file_key || '',
    });
    const data = await fetch(`/api/lyric/lookup?${p.toString()}`).then(r => r.json());
    if (reqId !== lyricRequestId) return;
    lyricAlts = data.lyric ? [{ lyric: data.lyric, source: data.source || 'LRCLIB' }] : [];
    renderLyricCandidate(data.lyric || '', data.source || 'LRCLIB');
  } catch {
    if (reqId !== lyricRequestId) return;
    targets.forEach(s => { s.innerHTML = '<div class="empty">暂无同步歌词</div>'; });
    pushNativeLyric(true);
  }
}

if ($('#lyricCycleAltBtn')) {
  $('#lyricCycleAltBtn').onclick = () => {
    if (lyricAlts.length < 2) return;
    lyricAltIdx = (lyricAltIdx + 1) % lyricAlts.length;
    const cand = lyricAlts[lyricAltIdx];
    renderLyricCandidate(cand.lyric, cand.source);
    toast(`已切换歌词版本：${cand.source}`);
  };
}

if ($('#lyricRetryBtn')) {
  $('#lyricRetryBtn').onclick = () => {
    const cur = currentTrack();
    if (!cur) return;
    toast('正在跨平台重新匹配同步歌词…');
    loadLyrics(cur, true);
  };
}
if ($('#lyricOffsetDown')) $('#lyricOffsetDown').onclick = () => adjustLyricOffset(-0.5);
if ($('#lyricOffsetUp')) $('#lyricOffsetUp').onclick = () => adjustLyricOffset(0.5);

function parseLRC(text) {
  if (!text || !text.trim()) return { lines: [], timed: false };
  const WATERMARK = /^$/;
  const timed = [], plain = [];
  let embeddedOffsetSec = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const offMatch = line.match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
    if (offMatch) {
      embeddedOffsetSec = Number(offMatch[1]) / 1000;
      continue;
    }
    const times = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    const content = line.replace(/\[[^\]]*\]/g, '').trim();
    if (!content || WATERMARK.test(content)) continue;
    if (times.length) {
      for (const m of times) {
        const ms = m[3] ? Number('0.' + m[3]) : 0;
        const sec = Math.max(0, Number(m[1]) * 60 + Number(m[2]) + ms - embeddedOffsetSec);
        timed.push({ t: sec, text: content });
      }
    } else if (!/^\[(ti|ar|al|by|offset):/i.test(line)) {
      plain.push({ t: null, text: content, sub: '' });
    }
  }
  if (!timed.length) return { lines: plain, timed: false };
  timed.sort((a, b) => a.t - b.t);
  const merged = [];
  for (const item of timed) {
    const prev = merged[merged.length - 1];
    if (prev && Math.abs(prev.t - item.t) <= 0.14 && !prev.sub && prev.text !== item.text) prev.sub = item.text;
    else merged.push({ t: item.t, text: item.text, sub: '' });
  }
  return { lines: merged, timed: true };
}

function syncLyric(c, forceScroll = false) {
  if (!lyricLines.length) return;
  let idx = -1;
  if (lyricIsTimed && lyricLines[0].t != null) {
    const adjusted = c + lyricOffset;
    for (let i = 0; i < lyricLines.length; i++) {
      if (lyricLines[i].t <= adjusted + 0.22) idx = i;
      else break;
    }
  } else if (isFinite(audio.duration) && audio.duration > 10) {
    // Graceful proportional scrolling when a rare track only has untimed plain-text lyrics
    const ratio = Math.min(0.999, Math.max(0, c / audio.duration));
    idx = Math.floor(ratio * lyricLines.length);
  }
  if (idx === lyricActive && !forceScroll) return;
  lyricActive = idx;
  $('#npMiniLyric').textContent = idx >= 0 ? lyricLines[idx].text : '';
  syncLyricScroll(forceScroll);
  pushNativeLyric(false);
}

function updateSubtleKaraokeSweep(c) {
  if (!lyricIsTimed || lyricActive < 0 || !lyricLines[lyricActive]) return;
  const curL = lyricLines[lyricActive];
  const nextL = lyricLines[lyricActive + 1];
  const startT = curL.t;
  const endT = nextL && nextL.t > startT ? nextL.t : (startT + 4.5);
  const dur = Math.max(0.6, Math.min(10, endT - startT));
  const pct = Math.max(0, Math.min(100, ((c + lyricOffset - startT) / dur) * 100));
  const val = pct.toFixed(1) + '%';
  const sideAct = $('#lyricsScroll .lr.active');
  if (sideAct) sideAct.style.setProperty('--k-pct', val);
  const immAct = $('#immersiveLyricsScroll .lr.active');
  if (immAct) immAct.style.setProperty('--k-pct', val);
}

let karaokeRafId = 0;
function startKaraokeSweepLoop() {
  if (karaokeRafId) return;
  const tick = () => {
    if (audio.paused || !lyricLines.length) { karaokeRafId = 0; return; }
    if (openCols.lyrics || !$('#immersiveOverlay').hidden) {
      updateSubtleKaraokeSweep(audio.currentTime || 0);
    }
    karaokeRafId = requestAnimationFrame(tick);
  };
  karaokeRafId = requestAnimationFrame(tick);
}
audio.addEventListener('play', startKaraokeSweepLoop);
audio.addEventListener('playing', startKaraokeSweepLoop);

function syncLyricScroll(instant) {
  const idx = lyricActive;
  const targets = [
    { el: $('#lyricsScroll'), visible: openCols.lyrics },
    { el: $('#immersiveLyricsScroll'), visible: !$('#immersiveOverlay').hidden },
  ];
  targets.forEach(({ el, visible }) => {
    if (!el) return;
    el.querySelectorAll('.lr.active').forEach(n => { n.classList.remove('active'); n.style.removeProperty('--k-pct'); });
    if (idx < 0) return;
    const node = el.querySelector(`.lr[data-i="${idx}"]`);
    if (node) {
      node.classList.add('active');
      if (visible) {
        const elRect = el.getBoundingClientRect();
        const nodeRect = node.getBoundingClientRect();
        const delta = (nodeRect.top - elRect.top) - (el.clientHeight * 0.42) + (nodeRect.height / 2);
        const top = Math.max(0, el.scrollTop + delta);
        el.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' });
      }
    }
  });
  updateSubtleKaraokeSweep(audio.currentTime || 0);
}

/* ------------------------------------------------------------------ */
/* Downloads & Single-Track Quality Picker (Default: High 320k)        */
/* ------------------------------------------------------------------ */
const DL_QUALITY_LABELS = { standard: '标准 128k', high: '高品质 320k', lossless: '无损 FLAC' };
let defaultDlQuality = localStorage.getItem('lyra_dl_quality') || 'high';
if (!DL_QUALITY_LABELS[defaultDlQuality]) defaultDlQuality = 'high';
let dlAskSingleQuality = localStorage.getItem('lyra_dl_ask_single') !== 'false';
let pendingSingleDl = null; // { track, btn }

function syncDlQualityPrefsUI() {
  $$('#prefDlQualityTabs [data-pref-dlq]').forEach(b => b.classList.toggle('active', b.dataset.prefDlq === defaultDlQuality));
  if ($('#prefDlAskSingleChk')) $('#prefDlAskSingleChk').checked = dlAskSingleQuality;
  if ($('#batchQualitySel')) $('#batchQualitySel').value = defaultDlQuality;
}
syncDlQualityPrefsUI();
$$('#prefDlQualityTabs [data-pref-dlq]').forEach(b => {
  b.onclick = () => {
    defaultDlQuality = b.dataset.prefDlq;
    localStorage.setItem('lyra_dl_quality', defaultDlQuality);
    syncDlQualityPrefsUI();
    toast(`默认下载音质已设为：${DL_QUALITY_LABELS[defaultDlQuality]}`);
  };
});
if ($('#prefDlAskSingleChk')) {
  $('#prefDlAskSingleChk').onchange = () => {
    dlAskSingleQuality = $('#prefDlAskSingleChk').checked;
    localStorage.setItem('lyra_dl_ask_single', String(dlAskSingleQuality));
  };
}

function requestSingleDownload(track, anchorBtn = null, pt = null) {
  if (!track || track.is_local) return;
  if (isTrackDownloaded(track)) {
    toast(`《${stripSiteWm(track.song_name)}》已在本地曲库，无需重复下载`);
    return;
  }
  if (!dlAskSingleQuality || !$('#dlQualityPop')) {
    startDownload(track, anchorBtn, false, defaultDlQuality);
    return;
  }
  closeAllMenus();
  pendingSingleDl = { track, btn: anchorBtn };
  const pop = $('#dlQualityPop');
  $('#dlqTrackTitle').textContent = `下载《${stripSiteWm(track.song_name)}》`;
  if ($('#dlqSkipNextChk')) $('#dlqSkipNextChk').checked = false;
  $$('.dlq-opt').forEach(b => b.classList.toggle('recommended', b.dataset.dlq === defaultDlQuality));
  pop.hidden = false;
  const pw = pop.offsetWidth || 274, ph = pop.offsetHeight || 225;
  let left = window.innerWidth / 2 - pw / 2, top = window.innerHeight - ph - 110;
  if (anchorBtn && anchorBtn.getBoundingClientRect) {
    const r = anchorBtn.getBoundingClientRect();
    left = r.left + r.width / 2 - pw / 2;
    top = r.top - ph - 12;
  } else if (pt && pt.x) {
    left = pt.x - pw / 2;
    top = pt.y - ph / 2;
  }
  pop.style.left = `${Math.max(12, Math.min(window.innerWidth - pw - 12, left))}px`;
  pop.style.top = `${Math.max(12, Math.min(window.innerHeight - ph - 12, top))}px`;
}

if ($('#dlQualityPop')) $('#dlQualityPop').addEventListener('click', (e) => e.stopPropagation());
if ($('#dlqCloseBtn')) $('#dlqCloseBtn').onclick = () => { $('#dlQualityPop').hidden = true; pendingSingleDl = null; };
$$('.dlq-opt').forEach(btn => {
  btn.onclick = () => {
    const q = btn.dataset.dlq || defaultDlQuality;
    const remember = $('#dlqSkipNextChk') && $('#dlqSkipNextChk').checked;
    if (remember) {
      defaultDlQuality = q;
      dlAskSingleQuality = false;
      localStorage.setItem('lyra_dl_quality', defaultDlQuality);
      localStorage.setItem('lyra_dl_ask_single', 'false');
      syncDlQualityPrefsUI();
    }
    const target = pendingSingleDl;
    $('#dlQualityPop').hidden = true;
    pendingSingleDl = null;
    if (target && target.track) startDownload(target.track, target.btn, false, q);
  };
});

async function startDownload(t, btn, silent = false, quality = defaultDlQuality) {
  if (!t || t.is_local || t.is_radio) return;
  const dk = trackDlKey(t);
  if (dk && downloadedTrackKeys.has(dk)) {
    if (!silent) toast(`《${stripSiteWm(t.song_name)}》已在本地曲库，无需重复缓存`);
    return;
  }
  if (btn) btn.classList.add('busy');
  try {
    let mediaUrl = t.direct_url || t.cloud_url || '';
    let mediaHeaders = {};
    let ext = t.ext || 'mp3';
    if (t.plugin_id && window.LyraPlugins) {
      const m = await window.LyraPlugins.resolveMediaSource(t, quality);
      if (m && m.url) {
        mediaUrl = m.url;
        mediaHeaders = m.headers || {};
        ext = m.ext || ext;
      }
    }
    if (!mediaUrl) {
      if (!silent) toast('当前插件未返回可缓存的音频流地址');
      if (btn) btn.classList.remove('busy');
      return;
    }
    const res = await fetch('/api/cache/download', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: mediaUrl,
        headers: mediaHeaders,
        song_name: t.song_name,
        singers: t.singers,
        album: t.album,
        ext,
      }),
    }).then(r => r.json());
    if (res.already_downloaded) {
      if (btn) btn.classList.remove('busy');
      if (dk) { downloadedTrackKeys.add(dk); markRowDownloadedInDOM(dk); }
      syncNowPlayingDlBtn();
      if (!silent) toast(`《${stripSiteWm(t.song_name)}》已在本地曲库中，自动跳过重复缓存`);
      return;
    }
    if (res.error) { if (!silent) toast(res.error); if (btn) btn.classList.remove('busy'); return; }
    const item = addDlItem(t);
    if (!silent) toast(`开始缓存《${stripSiteWm(t.song_name)}》（${DL_QUALITY_LABELS[quality] || '高品质'}）`);
    await new Promise((resolve) => trackDownload(res.download_id, item, btn, t, resolve));
  } catch {
    if (!silent) toast('缓存启动失败'); if (btn) btn.classList.remove('busy');
  }
}

function addDlItem(t) {
  const list = $('#dlList');
  const empty = list.querySelector('.dl-empty'); if (empty) empty.remove();
  const li = document.createElement('li');
  li.className = 'dl-item';
  li.innerHTML = `
    <div class="dl-name">${esc(t.song_name)} · ${esc(t.singers)}</div>
    <div class="dl-bar"><i></i></div>
    <div class="dl-stat"><span class="prog">准备中…</span><span class="s"></span></div>`;
  list.prepend(li);
  dlCount++;
  $('#tabDlCount').textContent = String(dlCount);
  updateMoreDot();
  return li;
}

function trackDownload(id, item, btn, trackObj = null, onFinish = null) {
  let settled = false;
  const doneCb = () => { if (!settled) { settled = true; onFinish && onFinish(); } };
  const es = new EventSource(`/api/download/${id}/progress`);
  es.onmessage = (ev) => {
    const d = JSON.parse(ev.data);
    const bar = item.querySelector('.dl-bar i');
    const prog = item.querySelector('.prog');
    const s = item.querySelector('.s');
    if (d.status === 'error') {
      item.classList.add('error'); prog.textContent = '失败';
      s.textContent = (d.error || '').slice(0, 28);
      es.close(); if (btn) btn.classList.remove('busy'); doneCb(); return;
    }
    const pct = Number(d.percent || 15);
    bar.style.width = pct + '%';
    prog.textContent = d.got ? mb(d.got) + (d.total ? ' / ' + mb(d.total) : '') : (pct + '%');
    if (d.status === 'done') {
      item.classList.add('done'); bar.style.width = '100%';
      prog.textContent = d.size_mb ? `${d.size_mb}MB` : '完成'; s.textContent = '完成';
      es.close(); if (btn) btn.classList.remove('busy'); doneCb();
      if (trackObj) {
        const dk = trackDlKey(trackObj);
        if (dk) { downloadedTrackKeys.add(dk); markRowDownloadedInDOM(dk); }
        syncNowPlayingDlBtn();
      }
      loadStats();
      if (activeView === 'local') loadLocalLibrary();
      toast(`已缓存至本地曲库：${d.filename || ''}`);
    }
  };
  es.onerror = () => { es.close(); if (btn) btn.classList.remove('busy'); doneCb(); };
}
function mb(b) { return (b / 1048576).toFixed(1) + 'MB'; }

/* ------------------------------------------------------------------ */
/* Toast & Mac Keyboard Shortcuts                                      */
/* ------------------------------------------------------------------ */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === '[') { e.preventDefault(); navigateBack(); return; }
  if ((e.metaKey || e.ctrlKey) && e.key === ']') { e.preventDefault(); navigateForward(); return; }
  if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'f')) {
    e.preventDefault();
    switchView('search');
    $('#searchInput').focus();
    $('#searchInput').select();
    return;
  }
  if (e.code === 'Escape') {
    closeAllMenus();
    hideSearchSuggest();
    const modals = ['#aboutModal', '#prefsModal', '#eqModal', '#altModal', '#sourcesModal', '#addToPlModal', '#sleepModal', '#reportModal', '#tasteModal'];
    for (const sel of modals) {
      if ($(sel) && !$(sel).hidden) { $(sel).hidden = true; return; }
    }
    if (!$('#immersiveOverlay').hidden) { closeImmersive(); return; }
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

  // Keyboard navigation across Search Results (↑ / ↓ + Enter to play)
  if (activeView === 'search' && searchResults.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') && !e.altKey) {
    const rows = $$('#results .row');
    if (rows.length && (e.key === 'ArrowDown' || (e.key === 'ArrowUp' && searchKbdIndex >= 0))) {
      e.preventDefault();
      rows.forEach(r => r.classList.remove('kbd-focus'));
      searchKbdIndex = e.key === 'ArrowDown'
        ? (searchKbdIndex + 1) % rows.length
        : (searchKbdIndex - 1 + rows.length) % rows.length;
      rows[searchKbdIndex].classList.add('kbd-focus');
      rows[searchKbdIndex].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter' && searchKbdIndex >= 0 && rows[searchKbdIndex]) {
      e.preventDefault();
      rows[searchKbdIndex].ondblclick && rows[searchKbdIndex].ondblclick();
      return;
    }
  }

  if (e.key === '/') { e.preventDefault(); switchView('search'); $('#searchInput').focus(); return; }
  if (e.key === '?') { e.preventDefault(); openPreferences('about'); return; }
  if (e.code === 'Space') { e.preventDefault(); $('#playBtn').click(); }
  else if (e.code === 'ArrowRight' && (e.altKey || !$('#immersiveOverlay').hidden)) { e.preventDefault(); consecutiveErrors = 0; triggerImmSwipeVisual('next'); playNext(false); }
  else if (e.code === 'ArrowLeft' && (e.altKey || !$('#immersiveOverlay').hidden)) { e.preventDefault(); consecutiveErrors = 0; triggerImmSwipeVisual('prev'); playPrev(); }
  else if (e.code === 'ArrowUp') { e.preventDefault(); setVolume(audio.volume + 0.08); toast(`音量 ${Math.round(audio.volume * 100)}%`); }
  else if (e.code === 'ArrowDown') { e.preventDefault(); setVolume(audio.volume - 0.08); toast(`音量 ${Math.round(audio.volume * 100)}%`); }
  else if (e.key.toLowerCase() === 'm') { $('#volMuteBtn').click(); }
  else if (e.key.toLowerCase() === 'h') { const cur = currentTrack(); if (cur) toggleFavorite(cur); }
  else if (e.key.toLowerCase() === 'l') { toggleDockCol('lyrics'); }
  else if (e.key.toLowerCase() === 'f') {
    if ($('#immersiveOverlay').hidden) openImmersive();
    else closeImmersive();
  }
});

init();
