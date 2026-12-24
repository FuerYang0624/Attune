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
  check:      `<svg class="sf" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>`,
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
  chinese_classic: { icon: SVG.disc,       bg: 'linear-gradient(135deg,#1D3461 0%,#3B5B8C 52%,#7E5A7B 100%)' },
  focus_study:     { icon: SVG.headphones, bg: 'linear-gradient(135deg,#0F4C5C 0%,#1E7A8C 55%,#3DA5A8 100%)' },
  night_chill:     { icon: SVG.moon,       bg: 'linear-gradient(135deg,#1E1B4B 0%,#3F3B89 54%,#6D55B3 100%)' },
  cantonese:       { icon: SVG.radio,      bg: 'linear-gradient(135deg,#4A2246 0%,#833B6B 52%,#B6647D 100%)' },
  workout:         { icon: SVG.bolt,       bg: 'linear-gradient(135deg,#0E4F3C 0%,#187B5E 54%,#31A57E 100%)' },
  global_pop:      { icon: SVG.globe,      bg: 'linear-gradient(135deg,#17376E 0%,#285DAE 54%,#4C84D6 100%)' },
};

/* ------------------------------------------------------------------ */
/* Seamless One-Time Storage Migration (lyra_* -> attune_*)            */
/* ------------------------------------------------------------------ */
try {
  if (!localStorage.getItem('attune_ls_migrated_v30')) {
    const legacyKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('lyra_')) legacyKeys.push(k);
    }
    legacyKeys.forEach(k => {
      const nk = 'attune_' + k.slice(5);
      if (localStorage.getItem(nk) === null) localStorage.setItem(nk, localStorage.getItem(k));
    });
    localStorage.setItem('attune_ls_migrated_v30', '1');
  }
} catch {}

/* ------------------------------------------------------------------ */
/* Native macOS App (Attune.app) WKWebView Bridge                      */
/* ------------------------------------------------------------------ */
const NATIVE_HANDLER = (window.webkit && window.webkit.messageHandlers && (window.webkit.messageHandlers.attune || window.webkit.messageHandlers.lyra)) || null;
const IS_NATIVE_MAC = Boolean(NATIVE_HANDLER);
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
let currentAppIcon = localStorage.getItem('attune_app_icon') || 'attune_zen_ink';
let currentUiFont = localStorage.getItem('attune_ui_font') || 'system';
let hasCustomWallpaper = false;
let wpBlur = Number(localStorage.getItem('attune_wp_blur') ?? 10);
let wpDim = Number(localStorage.getItem('attune_wp_dim') ?? 46);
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
    if (NATIVE_HANDLER) NATIVE_HANDLER.postMessage(payload);
  } catch {}
}

function pushNativeLyric(force = false) {
  if (!IS_NATIVE_MAC) return;
  const cur = currentTrack();
  const playing = Boolean(cur && !audio.paused);
  let main = cur ? stripSiteWm(cur.song_name) : 'Attune · 知音';
  let sub = cur ? stripSiteWm(cur.singers) : '选择一首歌开始播放';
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
  currentAppIcon = iconId || 'attune_zen_ink';
  localStorage.setItem('attune_app_icon', currentAppIcon);
  const src = `/static/assets/icons/${encodeURIComponent(currentAppIcon)}.png?v=30`;
  if ($('#brandIconImg')) $('#brandIconImg').src = src;
  if ($('#coffeeBrandIcon')) $('#coffeeBrandIcon').src = src;
  if ($('#dynamicFavicon')) $('#dynamicFavicon').href = src;
  $$('.icon-pick-card').forEach(c => c.classList.toggle('active', c.dataset.iconId === currentAppIcon));
  if (syncNative) postNative({ type: 'setAppIcon', iconId: currentAppIcon });
}

if (!localStorage.getItem('attune_icon_v25')) {
  localStorage.setItem('attune_icon_v25', '1');
  localStorage.setItem('attune_app_icon', 'attune_zen_ink');
}

function renderIconPicker() {
  const wrap = $('#iconPickerGrid');
  if (!wrap || !iconCatalog.length) return;
  wrap.innerHTML = '';
  const validIds = new Set(iconCatalog.map(ic => ic.id));
  if (!validIds.has(currentAppIcon)) applyAppIconUI(iconCatalog[0].id, false);

  const head = document.createElement('div');
  head.className = 'icon-tier-head';
  head.innerHTML = `<span>高山流水 · 统一单线极简系列（9 款配色）</span><span class="icon-tier-badge">Attune 知音</span>`;
  wrap.appendChild(head);
  const grid = document.createElement('div');
  grid.className = 'icon-picker-grid';
  iconCatalog.forEach(ic => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-pick-card' + (ic.id === currentAppIcon ? ' active' : '');
    btn.dataset.iconId = ic.id;
    btn.innerHTML = `<img src="${ic.preview}?v=25" alt="${esc(ic.name)}"><strong>${esc(ic.name)}</strong><small>${esc(ic.desc)}</small>`;
    btn.onclick = () => {
      applyAppIconUI(ic.id, true);
      toast(`已切换应用图标：${ic.name}`);
    };
    grid.appendChild(btn);
  });
  wrap.appendChild(grid);
}

window.__attuneNativeAction = window.__lyraNativeAction = (action, payload = {}) => {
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

const SOURCE_PRESETS = {
  cn_fast:     ['MiguMusicClient', 'KuwoMusicClient', 'NeteaseMusicClient'],
  cn_lossless: ['KuwoMusicClient', 'NeteaseMusicClient', 'MiguMusicClient', 'GDStudioMusicClient', 'TuneHubMusicClient'],
  global:      ['YouTubeMusicClient', 'QobuzMusicClient', 'JamendoMusicClient', 'SoundCloudMusicClient'],
  audio:       ['XimalayaMusicClient', 'QingtingMusicClient', 'LizhiMusicClient', 'LRTSMusicClient'],
  reset:       ['MiguMusicClient', 'KuwoMusicClient'],
};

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

let activeView = 'search';
let activePlaylistId = null;
let currentPlaylistDetail = null;

let playlists = [];
let favoriteIds = new Set();

let dailyData = null;
let dailySeed = 0;
let chartsData = null;
let chartsRendered = false;
let chartCategory = 'all';
let chartPlatformFilter = 'all';
let historyTracks = [];
let localTracks = [];
let plazaLoaded = false;
let plazaPlatform = 'all';
let plazaCategory = '全部精选';
let plazaKeyword = '';
let playQuality = localStorage.getItem('attune_play_quality') || 'high';
if (!['standard', 'high', 'lossless', 'hires'].includes(playQuality)) playQuality = 'high';
if (!localStorage.getItem('attune_icon_v25')) {
  localStorage.setItem('attune_icon_v25', '1');
  currentAppIcon = 'attune_zen_ink';
  localStorage.setItem('attune_app_icon', 'attune_zen_ink');
}
let uiPolarity = localStorage.getItem('attune_ui_polarity') || 'auto';
if (!['auto', 'light', 'dark'].includes(uiPolarity)) uiPolarity = 'auto';
let builtinWallpapers = [];
let activeBuiltinWp = localStorage.getItem('attune_builtin_wp') || '';
let activeWpCat = '全部';
let immZoom = Number(localStorage.getItem('attune_imm_zoom') || 100);
let lyricFetchedDuration = 0;
let lyricAutoRealignedKey = '';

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
  applyGlassTuning(false);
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

  try {
    const boot = await fetch('/api/bootstrap').then(r => r.json());
    allSources = boot.sources || [];
    categories = boot.categories || [];
    sourceMap = new Map(allSources.map(s => [s.id, s]));

    try {
      const DEFAULT_V26_SOURCES = ['QQMusicClient', 'NeteaseMusicClient', 'SodaMusicClient', 'KuwoMusicClient', 'KugouMusicClient'];
      if (!localStorage.getItem('attune_default_sources_v26')) {
        DEFAULT_V26_SOURCES.filter(id => sourceMap.has(id)).forEach(id => selectedSources.add(id));
        if (selectedSources.size) {
          localStorage.setItem('soundtrack_sources_v2', JSON.stringify([...selectedSources]));
          localStorage.setItem('attune_default_sources_v26', '1');
        }
      } else {
        const saved = JSON.parse(localStorage.getItem('soundtrack_sources_v2') || 'null');
        if (Array.isArray(saved) && saved.length) {
          saved.filter(id => sourceMap.has(id)).forEach(id => selectedSources.add(id));
        }
      }
    } catch {}
    if (!selectedSources.size) allSources.filter(s => s.default).forEach(s => selectedSources.add(s.id));
    if (!selectedSources.size && allSources.length) selectedSources.add(allSources[0].id);

    renderQuickChips();
    populateImportSources();

    playlists = boot.playlists || [];
    favoriteIds = new Set(boot.favorite_ids || []);
    renderSidebarPlaylists();
    syncAllFavButtons();

    if (boot.icons) { iconCatalog = boot.icons; renderIconPicker(); }
    if (Array.isArray(boot.wallpapers)) { builtinWallpapers = boot.wallpapers; renderBuiltinWallpapers(); }
    if (Array.isArray(boot.local_keys)) {
      downloadedTrackKeys = new Set(boot.local_keys.filter(Boolean));
    }
    applyAppIconUI(currentAppIcon, false);
    applyPolarity(uiPolarity, false);
    if (activeBuiltinWp) applyBuiltinWallpaper(activeBuiltinWp, false);
    else applyWallpaperUI(Boolean(boot.has_wallpaper), false);
    if (boot.taste) tasteProfile = boot.taste;
    if (boot.stats) renderStatsData(boot.stats);
    if (boot.radios) renderRadiosList(boot.radios);
    if (boot.daily) renderDailyData(boot.daily, 0);
    if (boot.charts) {
      chartsData = boot.charts;
      const topList = chartsData.top100 || chartsData.top50 || [];
      renderHotSearchChipsFromCharts(topList);
      renderHomeTrendingFromCharts(topList);
    }
    syncPlayQualityUI();
    syncNetworkStatus();
  } catch {
    const [srcList, catList] = await Promise.all([
      fetch('/api/sources').then(r => r.json()),
      fetch('/api/categories').then(r => r.json()),
    ]);
    allSources = srcList;
    categories = catList;
    sourceMap = new Map(allSources.map(s => [s.id, s]));
    if (!selectedSources.size) allSources.filter(s => s.default).forEach(s => selectedSources.add(s.id));
    renderQuickChips();
    populateImportSources();
    await refreshPlaylists();
    loadStats();
    loadRadios();
    loadDaily(0, false);
    loadHotSearchChips();
  }

  restoreSessionState();

  // Default landing page starts cleanly on Search ("开始是搜索，然后就是推荐，然后就是歌单广场")
  switchView('search');
  if ($('#searchInput')) setTimeout(() => $('#searchInput').focus(), 120);

  postNative({ type: 'ready', theme: currentTheme });
  if (localStorage.getItem('attune_auto_update_check') !== '0') {
    setTimeout(() => checkForUpdates(false), 3200);
  }
}

/* ------------------------------------------------------------------ */
/* Built-in All-Platform Automatic & Manual Update Checker             */
/* ------------------------------------------------------------------ */
let lastUpdateInfo = null;
let updatePollTimer = null;

if ($('#prefAutoUpdateChk')) {
  $('#prefAutoUpdateChk').checked = localStorage.getItem('attune_auto_update_check') !== '0';
  $('#prefAutoUpdateChk').onchange = () => {
    const on = $('#prefAutoUpdateChk').checked;
    localStorage.setItem('attune_auto_update_check', on ? '1' : '0');
    toast(on ? '已开启启动时自动检查新版本' : '已关闭启动自动检查（随时可手动点击检查更新）');
  };
}

async function startDesktopAutoUpdate() {
  if (!lastUpdateInfo || !lastUpdateInfo.latest_version) return;
  const autoBtn = $('#updateAutoInstallBtn');
  const aboutBtn = $('#aboutAutoUpdateBtn');
  const coffeeAutoBtn = $('#coffeeAutoUpdateBtn');
  [autoBtn, aboutBtn, coffeeAutoBtn].forEach(b => { if (b) { b.disabled = true; b.textContent = '更新中…'; } });
  $('#updateBanner').hidden = false;
  $('#updateBannerText').textContent = `正在启动自动更新至 Attune v${lastUpdateInfo.latest_version}…`;
  try {
    const res = await fetch('/api/update/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: lastUpdateInfo.latest_version, urls: lastUpdateInfo.download_urls || [] }),
    }).then(r => r.json());
    if (!res.ok) {
      toast(res.message || '自动更新不可用，请点击手动下载');
      [autoBtn, aboutBtn, coffeeAutoBtn].forEach(b => { if (b) { b.disabled = false; b.textContent = '一键自动更新'; } });
      return;
    }
    if (updatePollTimer) clearInterval(updatePollTimer);
    updatePollTimer = setInterval(async () => {
      try {
        const st = await fetch('/api/update/status').then(r => r.json());
        const job = st.job || {};
        const txt = job.message || `更新进度 ${job.progress || 0}%`;
        if ($('#updateBannerText')) $('#updateBannerText').textContent = txt;
        if ($('#updateStatusText')) $('#updateStatusText').textContent = txt;
        if (job.state === 'restarting') {
          clearInterval(updatePollTimer);
          updatePollTimer = null;
          toast(txt || `Attune v${job.version || lastUpdateInfo.latest_version} 安装完成，正在自动重启…`);
        } else if (job.state === 'error') {
          clearInterval(updatePollTimer);
          updatePollTimer = null;
          toast(txt);
          [autoBtn, aboutBtn, coffeeAutoBtn].forEach(b => { if (b) { b.disabled = false; b.textContent = '重试自动更新'; } });
        }
      } catch {
        clearInterval(updatePollTimer);
        updatePollTimer = null;
      }
    }, 750);
  } catch {
    toast('启动自动更新失败，请点击手动下载');
    [autoBtn, aboutBtn, coffeeAutoBtn].forEach(b => { if (b) { b.disabled = false; b.textContent = '一键自动更新'; } });
  }
}

async function checkForUpdates(manual = false) {
  if (!manual) {
    const snoozedVer = localStorage.getItem('attune_update_snooze_ver') || '';
    const snoozedAt = Number(localStorage.getItem('attune_update_snooze_at') || 0);
    if (snoozedVer && Date.now() - snoozedAt < 6 * 3600 * 1000) {
      // Still query lightly if user never saw a newer tag
    }
  } else {
    toast('正在检查最新版本…');
  }
  try {
    const d = await fetch('/api/check-update').then(r => r.json());
    if (!d.ok) {
      if (manual) toast(d.message || '检查更新失败，请稍后重试');
      return;
    }
    lastUpdateInfo = d;
    const statusEl = $('#updateStatusText');
    const autoBtn = $('#updateAutoInstallBtn');
    const aboutBtn = $('#aboutAutoUpdateBtn');
    const coffeeAutoBtn = $('#coffeeAutoUpdateBtn');
    const dlLink = $('#updateDownloadLink');
    if (d.has_update) {
      const snoozedVer = localStorage.getItem('attune_update_snooze_ver') || '';
      const snoozedAt = Number(localStorage.getItem('attune_update_snooze_at') || 0);
      const isSnoozedSame = !manual && snoozedVer === d.latest_version && (Date.now() - snoozedAt < 6 * 3600 * 1000);
      $('#updateBannerText').textContent = `发现新版本 Attune · 知音 v${d.latest_version}（当前 v${d.current_version}）`;
      if (dlLink) {
        dlLink.href = d.download_url || d.release_url;
        dlLink.textContent = d.can_auto_install ? '直连下载' : '立即下载更新';
        dlLink.className = d.can_auto_install ? 'btn-subtle btn-xs' : 'btn-accent btn-xs';
      }
      [autoBtn, aboutBtn, coffeeAutoBtn].forEach(b => { if (b) b.hidden = !d.can_auto_install; });
      if (!isSnoozedSame) $('#updateBanner').hidden = false;
      if (statusEl) statusEl.textContent = `发现新版 v${d.latest_version}（当前 v${d.current_version}）${d.can_auto_install ? ' · 支持应用内一键自动更新' : ''}`;
      if (manual) toast(`发现新版本 v${d.latest_version}！${d.can_auto_install ? '点击「一键自动更新」即可自动完成升级' : '已在顶部弹出下载链接'}`);
    } else {
      [autoBtn, aboutBtn, coffeeAutoBtn].forEach(b => { if (b) b.hidden = true; });
      if (statusEl) statusEl.textContent = `当前 v${d.current_version} 已是最新版本 · Created by Fuer Yang`;
      if (manual) toast(`当前 v${d.current_version} 已是最新版本`);
    }
  } catch {
    if (manual) toast('检查更新失败，请检查网络连接');
  }
}
if ($('#updateAutoInstallBtn')) $('#updateAutoInstallBtn').onclick = startDesktopAutoUpdate;
if ($('#coffeeAutoUpdateBtn')) $('#coffeeAutoUpdateBtn').onclick = startDesktopAutoUpdate;
if ($('#aboutAutoUpdateBtn')) $('#aboutAutoUpdateBtn').onclick = startDesktopAutoUpdate;
if ($('#checkUpdateBtn')) $('#checkUpdateBtn').onclick = () => checkForUpdates(true);
if ($('#coffeeCheckUpdateBtn')) $('#coffeeCheckUpdateBtn').onclick = () => checkForUpdates(true);
if ($('#updateDismissBtn')) $('#updateDismissBtn').onclick = () => {
  $('#updateBanner').hidden = true;
  localStorage.setItem('attune_update_snooze_at', String(Date.now()));
  if (lastUpdateInfo && lastUpdateInfo.latest_version) {
    localStorage.setItem('attune_update_snooze_ver', lastUpdateInfo.latest_version);
  }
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
const THEME_AUTO_FX = { cosmos: 'quantum_pulse', quantum: 'halo_hud', cyber_neon: 'matrix_wave', sakura_glass: 'sakura_petals' };

let lastLightTheme = localStorage.getItem('attune_last_light_theme') || 'light';
let lastDarkTheme = localStorage.getItem('attune_last_dark_theme') || 'dark';
if (!LIGHT_THEMES.has(lastLightTheme)) lastLightTheme = 'light';
if (!DARK_THEMES.has(lastDarkTheme)) lastDarkTheme = 'dark';

function syncFxUI() {
  if (!window.AttuneFX) return;
  const fm = window.AttuneFX.getMode();
  const fi = window.AttuneFX.getIntensity();
  $$('[data-fx-mode]').forEach(b => b.classList.toggle('active', b.dataset.fxMode === fm));
  $$('[data-fx-int]').forEach(b => b.classList.toggle('active', b.dataset.fxInt === fi));
  $$('#immFxGrid [data-imm-fx]').forEach(b => b.classList.toggle('active', b.dataset.immFx === fm));
  $$('#immFxIntTabs [data-imm-fxint]').forEach(b => b.classList.toggle('active', b.dataset.immFxint === fi));
  if ($('#immFxPickerBtn')) $('#immFxPickerBtn').classList.toggle('on', fm !== 'off');
}

function applyTheme(id, notify = true, fromQuickToggle = false) {
  currentTheme = THEME_NAMES[id] ? id : 'system';
  if (LIGHT_THEMES.has(currentTheme)) {
    lastLightTheme = currentTheme;
    localStorage.setItem('attune_last_light_theme', lastLightTheme);
  } else if (DARK_THEMES.has(currentTheme)) {
    lastDarkTheme = currentTheme;
    localStorage.setItem('attune_last_dark_theme', lastDarkTheme);
  }
  document.documentElement.setAttribute('data-theme', currentTheme);
  localStorage.setItem('musebox_theme_v2', currentTheme);
  $$('[data-set-theme]').forEach(c => c.classList.toggle('active', c.dataset.setTheme === currentTheme));

  // Harmoniously blend theme polarity & accent with any active wallpaper instead of clobbering it!
  const hasWp = document.documentElement.classList.contains('has-wallpaper');
  if (notify && !fromQuickToggle && hasWp) {
    applyPolarity('auto', false);
  }

  // Auto-enable matching live audio-reactive FX when user explicitly chooses a sci-fi FX theme
  if (!fromQuickToggle && window.AttuneFX && THEME_AUTO_FX[currentTheme]) {
    window.AttuneFX.setMode(THEME_AUTO_FX[currentTheme]);
    syncFxUI();
  }
  postNative({ type: 'theme', theme: currentTheme });
  if (notify) {
    toast(hasWp
      ? `已将「${THEME_NAMES[currentTheme]}」配色与质感融合至当前壁纸`
      : `已切换主题：${THEME_NAMES[currentTheme]}`);
  }
}

function applyPolarity(pol, notify = false) {
  uiPolarity = ['auto', 'light', 'dark'].includes(pol) ? pol : 'auto';
  localStorage.setItem('attune_ui_polarity', uiPolarity);
  if (uiPolarity === 'auto') document.documentElement.removeAttribute('data-polarity');
  else document.documentElement.setAttribute('data-polarity', uiPolarity);
  $$('#polarityTabs [data-polarity]').forEach(b => b.classList.toggle('active', b.dataset.polarity === uiPolarity));
  if (notify) {
    const names = { auto: '跟随主题默认', light: '亮色护眼模式', dark: '暗色深邃模式' };
    toast(`阅读模式已切换：${names[uiPolarity]}`);
  }
}
$$('#polarityTabs [data-polarity]').forEach(b => { b.onclick = () => applyPolarity(b.dataset.polarity, true); });

/* Apple macOS Tahoe Liquid Glass Studio (User-Adjustable Translucency, Blur & Specular Highlight) */
const GLASS_PRESETS = {
  tahoe:   { opacity: 58, blur: 32, sheen: 62, sat: 215, label: 'Apple 液态玻璃' },
  crystal: { opacity: 38, blur: 24, sheen: 82, sat: 230, label: '通透晶玻' },
  frosted: { opacity: 78, blur: 40, sheen: 32, sat: 175, label: '柔雾磨砂' },
};
let glassPreset = localStorage.getItem('attune_glass_preset') || 'tahoe';
let glassOpacity = Number(localStorage.getItem('attune_glass_opacity') || 58);
let glassBlur = Number(localStorage.getItem('attune_glass_blur') || 32);
let glassSheen = Number(localStorage.getItem('attune_glass_sheen') || 62);

function applyGlassTuning(notify = false) {
  glassOpacity = Math.max(20, Math.min(88, Number(glassOpacity) || 58));
  glassBlur = Math.max(10, Math.min(48, Number(glassBlur) || 32));
  glassSheen = Math.max(0, Math.min(100, Number(glassSheen) || 62));
  const sat = Math.round(165 + (glassSheen * 0.72));
  const r = document.documentElement.style;
  r.setProperty('--glass-alpha', (glassOpacity / 100).toFixed(2));
  r.setProperty('--glass-blur', `${glassBlur}px`);
  r.setProperty('--glass-sheen', (glassSheen / 100).toFixed(2));
  r.setProperty('--glass-sat', `${sat}%`);
  if ($('#glassOpacityRange')) { $('#glassOpacityRange').value = glassOpacity; $('#glassOpacityVal').textContent = `${glassOpacity}%`; }
  if ($('#glassBlurRange')) { $('#glassBlurRange').value = glassBlur; $('#glassBlurVal').textContent = `${glassBlur}px`; }
  if ($('#glassSheenRange')) { $('#glassSheenRange').value = glassSheen; $('#glassSheenVal').textContent = `${glassSheen}%`; }
  $$('#glassPresetTabs [data-gpreset]').forEach(b => b.classList.toggle('active', b.dataset.gpreset === glassPreset));
  if (notify && GLASS_PRESETS[glassPreset]) {
    toast(`已切换玻璃质感：${GLASS_PRESETS[glassPreset].label}`);
  }
}
$$('#glassPresetTabs [data-gpreset]').forEach(btn => {
  btn.onclick = () => {
    const p = GLASS_PRESETS[btn.dataset.gpreset];
    if (!p) return;
    glassPreset = btn.dataset.gpreset;
    glassOpacity = p.opacity;
    glassBlur = p.blur;
    glassSheen = p.sheen;
    localStorage.setItem('attune_glass_preset', glassPreset);
    localStorage.setItem('attune_glass_opacity', String(glassOpacity));
    localStorage.setItem('attune_glass_blur', String(glassBlur));
    localStorage.setItem('attune_glass_sheen', String(glassSheen));
    applyGlassTuning(true);
  };
});
if ($('#glassOpacityRange')) {
  $('#glassOpacityRange').oninput = () => {
    glassPreset = 'custom';
    glassOpacity = Number($('#glassOpacityRange').value);
    localStorage.setItem('attune_glass_preset', glassPreset);
    localStorage.setItem('attune_glass_opacity', String(glassOpacity));
    applyGlassTuning(false);
  };
}
if ($('#glassBlurRange')) {
  $('#glassBlurRange').oninput = () => {
    glassPreset = 'custom';
    glassBlur = Number($('#glassBlurRange').value);
    localStorage.setItem('attune_glass_preset', glassPreset);
    localStorage.setItem('attune_glass_blur', String(glassBlur));
    applyGlassTuning(false);
  };
}
if ($('#glassSheenRange')) {
  $('#glassSheenRange').oninput = () => {
    glassPreset = 'custom';
    glassSheen = Number($('#glassSheenRange').value);
    localStorage.setItem('attune_glass_preset', glassPreset);
    localStorage.setItem('attune_glass_sheen', String(glassSheen));
    applyGlassTuning(false);
  };
}

function applyBuiltinWallpaper(wpId, notify = false) {
  activeBuiltinWp = wpId || '';
  localStorage.setItem('attune_builtin_wp', activeBuiltinWp);
  const el = $('#appWallpaper');
  const item = builtinWallpapers.find(w => w.id === activeBuiltinWp);
  if (item && el) {
    el.style.backgroundImage = `url("${item.url}")`;
    document.documentElement.classList.add('has-wallpaper');
    if ($('#wallpaperClearBtn')) $('#wallpaperClearBtn').hidden = false;
    if ($('#wallpaperTuneRow')) $('#wallpaperTuneRow').hidden = false;
    if ($('#wallpaperStatusText')) $('#wallpaperStatusText').textContent = `当前壁纸：${item.name}（${item.cat}）· 支持上方切换亮色/暗色阅读`;
    $$('.wp-thumb-card').forEach(c => c.classList.toggle('active', c.dataset.wpid === activeBuiltinWp));
    if (notify) toast(`已启用壁纸：${item.name}`);
  } else if (!wpId) {
    $$('.wp-thumb-card').forEach(c => c.classList.remove('active'));
    applyWallpaperUI(false, false);
  }
}

function renderBuiltinWallpapers() {
  const grid = $('#builtinWallpaperGrid');
  if (!grid || !builtinWallpapers.length) return;
  const list = activeWpCat === '全部' ? builtinWallpapers : builtinWallpapers.filter(w => w.cat === activeWpCat);
  grid.innerHTML = '';
  list.forEach(w => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wp-thumb-card' + (activeBuiltinWp === w.id ? ' active' : '');
    btn.dataset.wpid = w.id;
    btn.innerHTML = `<img src="${esc(w.url)}" alt="${esc(w.name)}" loading="lazy"><span class="wp-thumb-label">${esc(w.name)}</span>`;
    btn.onclick = () => applyBuiltinWallpaper(w.id, true);
    grid.appendChild(btn);
  });
}
$$('#wpCatTabs [data-wpcat]').forEach(b => {
  b.onclick = () => {
    activeWpCat = b.dataset.wpcat || '全部';
    $$('#wpCatTabs [data-wpcat]').forEach(x => x.classList.toggle('active', x === b));
    renderBuiltinWallpapers();
  };
});

$('#quickThemeBtn').onclick = () => {
  if (document.documentElement.classList.contains('has-wallpaper')) {
    const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const effLight = uiPolarity === 'light' || (uiPolarity === 'auto' && (LIGHT_THEMES.has(currentTheme) || (currentTheme === 'system' && !sysDark)));
    applyPolarity(effLight ? 'dark' : 'light', true);
    return;
  }
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effectiveDark = uiPolarity === 'dark' || (uiPolarity === 'auto' && (DARK_THEMES.has(currentTheme) || (currentTheme === 'system' && sysDark)));
  applyPolarity('auto', false);
  const target = effectiveDark ? (lastLightTheme || 'light') : (lastDarkTheme || 'dark');
  applyTheme(target, true, true);
};
$$('[data-set-theme]').forEach(btn => { btn.onclick = () => applyTheme(btn.dataset.setTheme, true, false); });

if (window.AttuneFX) {
  const prefFxGrid = $('#fxModeGrid');
  if (prefFxGrid && !prefFxGrid.childElementCount) {
    window.AttuneFX.MODES.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fx-chip' + (m.stage ? ' is-stage' : '') + (m.scifi ? ' is-scifi' : '');
      b.dataset.fxMode = m.id;
      const badge = m.scifi
        ? `<span class="fx-scifi-tag">科幻律动</span>`
        : (m.stage ? `<span class="fx-stage-tag">全屏舞台</span>` : '');
      b.innerHTML = `<strong>${esc(m.name)}${badge}</strong><small>${esc(m.desc || '')}</small>`;
      prefFxGrid.appendChild(b);
    });
  }
  window.AttuneFX.init($('#fxCanvas'));
  syncFxUI();
  $$('[data-fx-mode]').forEach(btn => {
    btn.onclick = () => {
      window.AttuneFX.setMode(btn.dataset.fxMode);
      syncFxUI();
      const item = window.AttuneFX.MODES.find(m => m.id === btn.dataset.fxMode);
      toast(btn.dataset.fxMode === 'off' ? '已关闭视觉动效' : `已开启动效：${item ? item.name : btn.dataset.fxMode}`);
    };
  });
  $$('[data-fx-int]').forEach(btn => {
    btn.onclick = () => {
      window.AttuneFX.setIntensity(btn.dataset.fxInt);
      syncFxUI();
    };
  });
}

function applyUiFont(font, notify = false) {
  currentUiFont = ['system', 'serif', 'rounded', 'kaiti', 'sans_clean', 'editorial'].includes(font) ? font : 'system';
  document.documentElement.setAttribute('data-font', currentUiFont);
  localStorage.setItem('attune_ui_font', currentUiFont);
  $$('[data-ui-font]').forEach(b => b.classList.toggle('active', b.dataset.uiFont === currentUiFont));
  if (notify) {
    const names = {
      system: '苹果默认', serif: '典雅宋体', rounded: '温润圆体',
      kaiti: '文艺楷体', sans_clean: '极简黑体', editorial: '诗刊衬线',
    };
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
    activeBuiltinWp = '';
    localStorage.removeItem('attune_builtin_wp');
    $$('.wp-thumb-card').forEach(c => c.classList.remove('active'));
    const ts = bust ? `?t=${Date.now()}` : '';
    if (el) el.style.backgroundImage = `url("/api/theme/wallpaper${ts}")`;
    document.documentElement.classList.add('has-wallpaper');
    if ($('#wallpaperClearBtn')) $('#wallpaperClearBtn').hidden = false;
    if ($('#wallpaperTuneRow')) $('#wallpaperTuneRow').hidden = false;
    if ($('#wallpaperStatusText')) $('#wallpaperStatusText').textContent = '已启用自定义背景壁纸，可实时微调模糊度与亮/暗阅读模式';
  } else {
    activeBuiltinWp = '';
    localStorage.removeItem('attune_builtin_wp');
    $$('.wp-thumb-card').forEach(c => c.classList.remove('active'));
    if (el) el.style.backgroundImage = '';
    document.documentElement.classList.remove('has-wallpaper');
    if ($('#wallpaperClearBtn')) $('#wallpaperClearBtn').hidden = true;
    if ($('#wallpaperTuneRow')) $('#wallpaperTuneRow').hidden = true;
    if ($('#wallpaperStatusText')) $('#wallpaperStatusText').textContent = '点击下方内置高清壁纸秒换，或上传你自己的本地图片';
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
  localStorage.setItem('attune_wp_blur', String(wpBlur));
  applyWallpaperTuning();
};
$('#wpDimRange').oninput = () => {
  wpDim = Number($('#wpDimRange').value);
  localStorage.setItem('attune_wp_dim', String(wpDim));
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
/* Per-Tab Scoped Back / Forward Navigation History Stack              */
/* (< / > stays strictly inside the current sidebar section!)          */
/* ------------------------------------------------------------------ */
const VIEW_LABELS = {
  search: '搜索', discover: '为你推荐', charts: '热榜 Top 100',
  import: '歌单广场', history: '最近播放', local: '已下载', playlist: '歌单',
};
const tabStacks = {
  search:   { items: [{ view: 'search', kind: 'home', query: '', label: '搜索灵感主页' }], idx: 0 },
  discover: { items: [{ view: 'discover', kind: 'root', label: '为你推荐' }], idx: 0 },
  charts:   { items: [{ view: 'charts', kind: 'cat', category: 'all', platform: 'all', label: '全网热榜 Top 100' }], idx: 0 },
  import:   { items: [{ view: 'import', kind: 'plaza', subTab: 'plaza', label: '歌单广场' }], idx: 0 },
  history:  { items: [{ view: 'history', kind: 'root', label: '最近播放' }], idx: 0 },
  local:    { items: [{ view: 'local', kind: 'root', label: '已下载' }], idx: 0 },
  playlist: { items: [], idx: -1 },
};
let _suppressNavPush = false;

function getActiveTabStack() {
  const key = tabStacks[activeView] ? activeView : 'search';
  return tabStacks[key];
}

function formatNavEntryLabel(entry) {
  if (!entry) return VIEW_LABELS[activeView] || '现在就听';
  if (entry.label) return entry.label;
  if (entry.view === 'search') return entry.query ? `搜索「${entry.query}」` : '搜索灵感主页';
  if (entry.view === 'charts') {
    const cat = (DEFAULT_CHART_CATS.find(c => c.id === entry.category) || {}).label || '全网热榜 Top 100';
    return entry.platform && entry.platform !== 'all' ? `${cat} · ${entry.platform}` : cat;
  }
  if (entry.view === 'import') {
    if (entry.kind === 'curated' && entry.curatedPl) return `策展 · ${entry.curatedPl.name}`;
    if (entry.kind === 'url') return entry.title ? `歌单 · ${entry.title}` : '外部歌单';
    return entry.subTab === 'link' ? '歌单链接导入' : '歌单广场';
  }
  if (entry.view === 'playlist' && entry.playlistId) {
    const pl = playlists.find(p => p.id === entry.playlistId);
    return pl ? `歌单 · ${pl.name}` : '歌单详情';
  }
  return VIEW_LABELS[entry.view] || '现在就听';
}

function navEntryEquals(a, b) {
  if (!a || !b) return false;
  if (a.view !== b.view || (a.kind || '') !== (b.kind || '')) return false;
  if (a.view === 'search') return (a.query || '') === (b.query || '');
  if (a.view === 'charts') return (a.category || 'all') === (b.category || 'all') && (a.platform || 'all') === (b.platform || 'all');
  if (a.view === 'import') {
    return (a.subTab || '') === (b.subTab || '')
      && (a.url || '') === (b.url || '')
      && (a.curatedPl?.id || '') === (b.curatedPl?.id || '');
  }
  if (a.view === 'playlist') return (a.playlistId || '') === (b.playlistId || '');
  return true;
}

function syncNavHistoryUI() {
  const st = getActiveTabStack();
  if ($('#navBackBtn')) $('#navBackBtn').disabled = !st || st.idx <= 0;
  if ($('#navFwdBtn')) $('#navFwdBtn').disabled = !st || st.idx < 0 || st.idx >= st.items.length - 1;
  const crumb = $('#stageNavCrumb');
  if (!crumb) return;
  if (!st || st.idx < 0) {
    crumb.textContent = VIEW_LABELS[activeView] || 'Attune';
    return;
  }
  const cur = st.items[st.idx];
  const prev = st.idx > 0 ? st.items[st.idx - 1] : null;
  crumb.textContent = prev
    ? `${formatNavEntryLabel(prev)}  ›  ${formatNavEntryLabel(cur)}`
    : formatNavEntryLabel(cur);
}

function pushTabEntry(tabKey, entry) {
  if (_suppressNavPush) return;
  const st = tabStacks[tabKey];
  if (!st) return;
  const normalized = { ...entry, view: tabKey };
  // Guarantee search stack index 0 is ALWAYS the initial Search Inspiration Hub!
  if (tabKey === 'search' && (!st.items.length || st.items[0].query)) {
    st.items.unshift({ view: 'search', kind: 'home', query: '', label: '搜索灵感主页' });
    st.idx = Math.max(0, st.idx + 1);
  }
  const cur = st.items[st.idx];
  if (navEntryEquals(cur, normalized)) {
    if (tabKey === activeView) syncNavHistoryUI();
    return;
  }
  if (st.idx < st.items.length - 1) st.items = st.items.slice(0, st.idx + 1);
  st.items.push(normalized);
  if (st.items.length > 30) {
    if (tabKey === 'search' || tabKey === 'import' || tabKey === 'charts') {
      // Keep the home/root entry anchored at index 0!
      st.items.splice(1, 1);
    } else {
      st.items.shift();
    }
  }
  st.idx = st.items.length - 1;
  if (tabKey === activeView) syncNavHistoryUI();
}

function pushNavEntry(entry) {
  if (!entry || !entry.view) return;
  pushTabEntry(entry.view, entry);
}

function resetSearchHome(pushHistory = false) {
  if (searchES) { searchES.close(); searchES = null; }
  activeSearchId += 1;
  searchResults = [];
  mergedDuplicateCount = 0;
  showPreviewTracks = false;
  searchKbdIndex = -1;
  if ($('#searchInput')) $('#searchInput').value = '';
  if ($('#searchClearBtn')) $('#searchClearBtn').hidden = true;
  if ($('#searchToolbar')) $('#searchToolbar').hidden = true;
  if ($('#searchTopMatch')) $('#searchTopMatch').hidden = true;
  if ($('#resultsHead')) $('#resultsHead').hidden = true;
  if ($('#searchEmptyNotice')) $('#searchEmptyNotice').hidden = true;
  if ($('#results')) $('#results').innerHTML = '';
  if ($('#searchStatus')) $('#searchStatus').textContent = '';
  if ($('#placeholder')) $('#placeholder').hidden = false;
  hideSearchSuggest();
  if (pushHistory) {
    const st = tabStacks.search;
    if (st.idx > 0 && !st.items[st.idx]?.query) {
      // already at home
    } else if (st.items.length && !st.items[0].query && st.idx === 1) {
      st.idx = 0;
    } else {
      pushTabEntry('search', { kind: 'home', query: '', label: '搜索灵感主页' });
    }
  }
  if (activeView === 'search') syncNavHistoryUI();
}

function restoreTabEntry(entry) {
  if (!entry) return;
  _suppressNavPush = true;
  try {
    if (entry.view === 'search') {
      if (entry.query) {
        if ($('#searchInput')) $('#searchInput').value = entry.query;
        if ($('#searchClearBtn')) $('#searchClearBtn').hidden = false;
        runSearch(true);
      } else {
        resetSearchHome(false);
      }
    } else if (entry.view === 'charts') {
      const targetCat = entry.category || 'all';
      const targetPlat = entry.platform || 'all';
      if (chartCategory !== targetCat) {
        chartCategory = targetCat;
        chartPlatformFilter = targetPlat;
        loadCharts(false, targetCat, true);
      } else {
        chartPlatformFilter = targetPlat;
        renderChartPlatformPills();
        renderChartsList();
      }
    } else if (entry.view === 'import') {
      if (entry.kind === 'curated' && entry.curatedPl) {
        openCuratedPlaylist(entry.curatedPl, false, true);
      } else if (entry.kind === 'url' && entry.url) {
        if ($('#importUrlInput')) $('#importUrlInput').value = entry.url;
        if ($('#importSourceSelect')) $('#importSourceSelect').value = entry.source || 'auto';
        if ($('#importBackPlazaBtn')) $('#importBackPlazaBtn').hidden = false;
        runImportPlaylist(entry.url, entry.source || 'auto', true);
      } else if (entry.kind === 'plaza_search') {
        if ($('#importBackPlazaBtn')) $('#importBackPlazaBtn').hidden = true;
        setImportSubTab('plaza', true);
        plazaKeyword = entry.query || '';
        if ($('#plazaSearchInput')) $('#plazaSearchInput').value = plazaKeyword;
        syncPlazaSearchUI();
        browsePlazaPlaylists(false, false);
      } else {
        if ($('#importBackPlazaBtn')) $('#importBackPlazaBtn').hidden = true;
        const wasSearching = Boolean(plazaKeyword);
        plazaKeyword = '';
        if ($('#plazaSearchInput')) $('#plazaSearchInput').value = '';
        syncPlazaSearchUI();
        setImportSubTab(entry.subTab || 'plaza', true);
        if (wasSearching && (entry.subTab || 'plaza') === 'plaza') {
          browsePlazaPlaylists(false, false);
        }
      }
    } else if (entry.view === 'playlist' && entry.playlistId) {
      openPlaylist(entry.playlistId);
    }
  } finally {
    _suppressNavPush = false;
    syncNavHistoryUI();
  }
}

function navigateBack() {
  const st = getActiveTabStack();
  if (!st || st.idx <= 0) return;
  st.idx -= 1;
  restoreTabEntry(st.items[st.idx]);
}

function navigateForward() {
  const st = getActiveTabStack();
  if (!st || st.idx < 0 || st.idx >= st.items.length - 1) return;
  st.idx += 1;
  restoreTabEntry(st.items[st.idx]);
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
  if ($('#cmdSearchTrigger')) $('#cmdSearchTrigger').classList.toggle('active', view === 'search');
  if (view === 'playlist' && playlistId) {
    const el = $(`.nav-item[data-pid="${playlistId}"]`);
    if (el) el.classList.add('active');
    pushTabEntry('playlist', { kind: 'pl', playlistId });
  } else {
    const navEl = $(`.nav-item[data-view="${view}"]`);
    if (navEl) navEl.classList.add('active');
  }
  syncNavHistoryUI();

  if (view === 'charts') {
    if (chartsData && !chartsRendered) renderChartsView();
    else if (!chartsData) loadCharts(false, chartCategory);
  }
  if (view === 'history') loadHistory();
  if (view === 'local') loadLocalLibrary();
  if (view === 'discover') loadStats();
  if (view === 'import' && importTab === 'plaza') {
    loadCuratedPlaza();
    if (!plazaLoaded) browsePlazaPlaylists();
  }
  try { localStorage.setItem('musebox_last_view', JSON.stringify({ view, playlistId })); } catch {}
}

if ($('#navSearch')) $('#navSearch').onclick = () => {
  if (activeView === 'search' && $('#placeholder')?.hidden) {
    resetSearchHome(true);
  } else {
    switchView('search');
  }
  $('#searchInput')?.focus();
};
if ($('#searchBackHomeBtn')) $('#searchBackHomeBtn').onclick = () => resetSearchHome(true);
$('#navDiscover').onclick = () => switchView('discover');
$('#navCharts').onclick = () => switchView('charts');
$('#navImport').onclick = () => switchView('import');
$('#navHistory').onclick = () => switchView('history');
$('#navLocal').onclick = () => switchView('local');
$('#dailyGoChartsBtn').onclick = () => switchView('charts');
if ($('#cmdSearchTrigger')) $('#cmdSearchTrigger').onclick = () => { switchView('search'); $('#searchInput').focus(); $('#searchInput').select(); };
if ($('#mobNavSearch')) $('#mobNavSearch').onclick = () => { switchView('search'); $('#searchInput').focus(); };
if ($('#mobNavPrefs')) $('#mobNavPrefs').onclick = () => openPreferences('appearance');

/* ------------------------------------------------------------------ */
/* Unified macOS Preferences Modal                                     */
/* ------------------------------------------------------------------ */
function openPreferences(tab = 'appearance') {
  closeAllMenus();
  $('#prefsModal').hidden = false;
  switchPrefsTab(tab);
}

function switchPrefsTab(tab) {
  $$('.prefs-tab').forEach(b => b.classList.toggle('active', b.dataset.ptab === tab));
  const map = {
    appearance: '#ppAppearance',
    desktopLyrics: '#ppDesktopLyrics',
    sync: '#ppSync',
    data: '#ppData',
    cookies: '#ppCookies',
    about: '#ppAbout',
  };
  $$('.prefs-pane').forEach(p => p.classList.remove('active'));
  if (map[tab]) $(map[tab]).classList.add('active');
  if (tab === 'cookies') loadCookieFields();
  if (tab === 'sync') loadSyncPanel();
  if (tab === 'appearance') renderIconPicker();
}

$('#prefsBtn').onclick = () => openPreferences('appearance');
$('#prefsModalClose').onclick = () => { $('#prefsModal').hidden = true; };
$('#prefsModal').addEventListener('click', (e) => { if (e.target.id === 'prefsModal') $('#prefsModal').hidden = true; });
$('#coffeeBtn').onclick = () => { closeAllMenus(); $('#coffeeModal').hidden = false; };
$('#coffeeModalClose').onclick = () => { $('#coffeeModal').hidden = true; };
$('#coffeeModal').addEventListener('click', (e) => { if (e.target.id === 'coffeeModal') $('#coffeeModal').hidden = true; });
// Toggleable sidebar coffee button (synced across Appearance, About & Coffee Modal!)
function applyCoffeeVisibility(show) {
  const vis = show !== false;
  if ($('#coffeeBtn')) $('#coffeeBtn').hidden = !vis;
  if ($('#prefShowCoffeeChk')) $('#prefShowCoffeeChk').checked = vis;
  if ($('#aboutShowCoffeeChk')) $('#aboutShowCoffeeChk').checked = vis;
  if ($('#coffeeModalToggleBtn')) {
    $('#coffeeModalToggleBtn').textContent = vis ? '隐藏左下角咖啡图标' : '在左下角显示咖啡图标';
  }
  localStorage.setItem('attune_show_coffee', vis ? '1' : '0');
}
applyCoffeeVisibility(localStorage.getItem('attune_show_coffee') !== '0');
if ($('#prefShowCoffeeChk')) {
  $('#prefShowCoffeeChk').onchange = () => {
    const on = $('#prefShowCoffeeChk').checked;
    applyCoffeeVisibility(on);
    toast(on ? '已显示左下角咖啡打赏按钮' : '已隐藏左下角咖啡按钮（可在「设置 → 关于与赞助」随时恢复）');
  };
}
if ($('#aboutShowCoffeeChk')) {
  $('#aboutShowCoffeeChk').onchange = () => {
    const on = $('#aboutShowCoffeeChk').checked;
    applyCoffeeVisibility(on);
    toast(on ? '已显示左下角咖啡打赏按钮' : '已隐藏左下角咖啡按钮');
  };
}
if ($('#coffeeModalToggleBtn')) {
  $('#coffeeModalToggleBtn').onclick = () => {
    const next = localStorage.getItem('attune_show_coffee') === '0';
    applyCoffeeVisibility(next);
    toast(next ? '已在左下角显示咖啡打赏图标' : '已隐藏左下角咖啡图标（随时可在设置与赞助中恢复）');
  };
}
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
    toast('无框桌面歌词可在 Attune.app 桌面客户端中开启，已为你展开分栏歌词');
    setDock(true, 'lyrics');
  }
}
$('#desktopLyricsBtn').onclick = toggleDesktopLyricsAction;
$('#prefToggleDesktopLyricsBtn').onclick = toggleDesktopLyricsAction;
$('#prefLockDesktopLyricsBtn').onclick = () => {
  if (IS_NATIVE_MAC) postNative({ type: 'toggleDesktopLyricsLock' });
  else toast('请在 Attune.app 客户端中使用桌面歌词锁定');
};
$('#prefResetDesktopLyricsBtn').onclick = () => {
  if (IS_NATIVE_MAC) { postNative({ type: 'resetDesktopLyricsPos' }); toast('已重置桌面歌词位置'); }
  else toast('请在 Attune.app 客户端中使用桌面歌词');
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
$('#toggleSponsorBtn').onclick = () => {
  const p = $('#sponsorPanel');
  p.hidden = !p.hidden;
  if (!p.hidden) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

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
let autoCloudSyncEnabled = false;
let autoCloudSyncTimer = null;

function renderPairingMatrixSvg(seedText) {
  // Crisp offline deterministic finder-pattern pairing code SVG (zero external network dependency!)
  const N = 21;
  let hash = 2166136261 >>> 0;
  const s = String(seedText || 'http://127.0.0.1:5050');
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const inFinder = (r, c, fr, fc) => r >= fr && r < fr + 7 && c >= fc && c < fc + 7;
  const finderBit = (r, c, fr, fc) => {
    const dr = r - fr, dc = c - fc;
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
    return false;
  };
  let rects = '';
  let state = hash || 0x9E3779B9;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      let on = false;
      if (inFinder(r, c, 0, 0)) on = finderBit(r, c, 0, 0);
      else if (inFinder(r, c, 0, N - 7)) on = finderBit(r, c, 0, N - 7);
      else if (inFinder(r, c, N - 7, 0)) on = finderBit(r, c, N - 7, 0);
      else if ((r === 7 && (c < 8 || c >= N - 8)) || (c === 7 && (r < 8 || r >= N - 8)) || (r === N - 8 && c < 8)) on = false;
      else if (r >= 8 && r <= 12 && c >= 8 && c <= 12) {
        on = (r === 8 || r === 12 || c === 8 || c === 12 || (r === 10 && c === 10));
      } else {
        state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
        const ch = s.charCodeAt((r * N + c) % s.length);
        on = (((state >>> 0) + ch) & 3) !== 0 && (((r + c + (state & 7)) % 2) === 0);
      }
      if (on) rects += `<rect x="${c}" y="${r}" width="0.92" height="0.92" rx="0.22" fill="#18181F"/>`;
    }
  }
  return `<svg viewBox="-1 -1 23 23" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${rects}<circle cx="10.5" cy="10.5" r="1.45" fill="#5E5CE6"/></svg>`;
}

function scheduleAutoCloudSync() {
  if (!autoCloudSyncEnabled) return;
  clearTimeout(autoCloudSyncTimer);
  autoCloudSyncTimer = setTimeout(async () => {
    try {
      await fetch('/api/sync/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ direction: 'merge' }),
      });
    } catch {}
  }, 4200);
}

async function loadSyncPanel() {
  try {
    const [cfg, lan] = await Promise.all([
      fetch('/api/sync/config').then(r => r.json()),
      fetch('/api/sync/lan').then(r => r.json()),
    ]);
    selectSyncProviderTab(cfg.provider || 'gist');
    autoCloudSyncEnabled = Boolean(cfg.auto_sync);
    if ($('#syncAutoChk')) $('#syncAutoChk').checked = autoCloudSyncEnabled;
    $('#syncGistId').value = cfg.gist_id || '';
    $('#syncGistToken').value = '';
    $('#syncGistToken').placeholder = cfg.gist_configured ? '已安全保存 Token（留空保持不变）' : 'ghp_xxxxxxxx...（需勾选 gist 权限）';
    $('#syncWebdavUrl').value = cfg.webdav_url || 'https://dav.jianguoyun.com/dav/Attune/attune-sync.json';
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
    if ($('#lanUrlChip')) $('#lanUrlChip').textContent = cachedLanUrl;
    if ($('#lanShortCode')) $('#lanShortCode').textContent = lan.short_code || lan.lan_ip || '--';
    if ($('#lanQrBox')) $('#lanQrBox').innerHTML = renderPairingMatrixSvg(cachedLanUrl);
  } catch {}
}

async function saveSyncConfig() {
  autoCloudSyncEnabled = Boolean($('#syncAutoChk') && $('#syncAutoChk').checked);
  const payload = {
    provider: currentSyncProvider,
    auto_sync: autoCloudSyncEnabled,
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
  toast('多端同步配置已保存');
};
if ($('#syncAutoChk')) {
  $('#syncAutoChk').onchange = () => { saveSyncConfig().catch(() => {}); };
}
if ($('#refreshLanBtn')) {
  $('#refreshLanBtn').onclick = () => { loadSyncPanel(); toast('已刷新局域网闪连状态'); };
}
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
  toast('正在双向无损合并歌单、喜欢、历史、我的评论与品味画像…');
  const res = await fetch('/api/sync/run', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction }),
  }).then(r => r.json());
  if (res.error) { toast(res.error); return; }
  await refreshPlaylists();
  loadStats();
  if (openCols.comments && activeCommentPlatform === 'mine') loadAllMyCommentsJournal();
  await loadSyncPanel();
  toast(`同步完成：${res.playlists} 个歌单、${res.history} 条记录、${res.user_comments || 0} 条我的评论`);
}
$('#syncRunMergeBtn').onclick = () => executeCloudSync('merge');
$('#syncRunPullBtn').onclick = () => executeCloudSync('pull');
$('#copyLanUrlBtn').onclick = () => {
  if (!cachedLanUrl) return;
  navigator.clipboard?.writeText(cachedLanUrl).then(() => toast(`已复制局域网地址：${cachedLanUrl}`)).catch(() => toast(cachedLanUrl));
};

// Live Continuity Handoff Heartbeat (Phone <-> Mac Instant Song & Timestamp Handoff)
setInterval(async () => {
  try {
    const cur = currentTrack();
    if (cur && cur.song_name && !audio.paused) {
      fetch('/api/sync/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'desktop',
          track: {
            track_id: cur.track_id,
            song_name: cur.song_name,
            singers: cur.singers,
            album: cur.album || '',
            cover_url: cur.cover_url || '',
            source_id: cur.source_id || '',
            identifier: cur.identifier || '',
            duration: cur.duration || '',
          },
          position_sec: isFinite(audio.currentTime) ? audio.currentTime : 0,
          playing: !audio.paused,
        }),
      }).catch(() => {});
    }
    const poll = await fetch('/api/sync/handoff?consume_desktop=1').then(r => r.json());
    const cmd = poll && poll.pending_to_desktop;
    if (cmd && cmd.track && (cmd.track.song_name || cmd.track.title)) {
      const tr = normalizeTrackMeta({
        ...cmd.track,
        song_name: cmd.track.song_name || cmd.track.title,
        singers: cmd.track.singers || cmd.track.artist || '',
      });
      const seekSec = Number(cmd.position_sec || 0);
      isRoamMode = false;
      startQueueFromList([tr], 0, 'mobile_handoff');
      if (seekSec > 2) {
        const onLoaded = () => {
          if (isFinite(audio.duration) && seekSec < audio.duration - 1) {
            try { audio.currentTime = seekSec; } catch {}
          }
        };
        audio.addEventListener('loadedmetadata', onLoaded, { once: true });
      }
      toast(`已接力手机端播放：《${stripSiteWm(tr.song_name)}》`);
    }
  } catch {}
}, 4000);

/* ------------------------------------------------------------------ */
/* macOS Frosted Context Menu & Player More Menu                       */
/* ------------------------------------------------------------------ */
function closeAllMenus() {
  $('#ctxMenu').hidden = true;
  $('#playerMoreMenu').hidden = true;
  if ($('#immMoreMenu')) $('#immMoreMenu').hidden = true;
  if ($('#immTuningPop')) $('#immTuningPop').hidden = true;
  if ($('#immLyricPop')) $('#immLyricPop').hidden = true;
  if ($('#immFxPop')) $('#immFxPop').hidden = true;
  if ($('#playQualPop')) $('#playQualPop').hidden = true;
  if ($('#lrcToolsPop')) $('#lrcToolsPop').hidden = true;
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
    );
  }
  items.push(
    { icon: SVG.comment, label: '查看 / 下载全网热评', action: () => { setDock(true, 'comments'); loadCommentsForTrack(track); } },
    { icon: SVG.swap, label: '切换音源 / 无损版本', action: () => openAlternativesModal(track) },
  );
  if (primaryArtist && primaryArtist !== '未知艺人' && primaryArtist !== '本地音乐') {
    items.push({ icon: SVG.search, label: `搜索艺人「${primaryArtist}」`, action: () => quickSearchKeyword(primaryArtist) });
  }
  items.push({ sep: true });
  if (track.is_local) {
    items.push(
      { icon: SVG.download, label: '重新下载 / 替换音质版本…', action: () => requestSingleDownload(track, null, { x, y }) },
      { icon: SVG.finder, label: '在访达中显示', action: () => revealInFinder(track.local_path) },
      { icon: SVG.trash, label: '删除本地文件', danger: true, action: () => deleteLocalTrack(track, opts.rowEl) },
    );
  } else {
    items.push({ icon: SVG.download, label: '下载到本地（可选音质）', action: () => requestSingleDownload(track, null, { x, y }) });
  }
  if (opts.onRemove) {
    items.push({ icon: SVG.trash, label: '移出歌单', danger: true, action: () => opts.onRemove() });
  } else if (!track.is_local) {
    items.push({ icon: SVG.dislike, label: '不感兴趣（减少类似推荐）', action: () => markNotInterested(track, opts.rowEl) });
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
  if (cur) {
    items.push({ icon: SVG.swap, label: '切换音源 / 无损版本', action: () => openAlternativesModal(cur) });
    if (!cur.is_local) {
      items.push({ icon: SVG.plus, label: '添加到歌单…', action: () => openAddToPlaylistModal([cur], `收藏《${cur.song_name}》`) });
    }
    items.push(
      { icon: SVG.download, label: cur.is_local ? '重新下载 / 替换本地音质…' : '下载当前歌曲（可选音质）', action: () => requestSingleDownload(cur, $('#npDlBtn')) },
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
    { icon: SVG.disc,      label: '切换全局诗意动效', hint: window.AttuneFX ? (window.AttuneFX.MODES.find(m => m.id === window.AttuneFX.getMode())?.name || '关') : '', action: () => cyclePoeticFx() },
    { icon: SVG.download,  label: '下载管理列表', hint: dlCount ? `${dlCount}` : '', action: () => setDock(true, 'downloads') },
    { icon: SVG.moon,      label: '睡眠定时关闭', hint: sleepHint, action: () => { $('#sleepModal').hidden = false; } },
    { sep: true },
    { icon: SVG.sliders,   label: '偏好设置与外观…', action: () => openPreferences('appearance') },
    { icon: SVG.resetPos,  label: '检查并自动更新软件…', action: () => checkForUpdates(true) },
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
/* Stats, Private Roam FM, Daily 10 & Mood Radios                      */
/* ------------------------------------------------------------------ */
function renderStatsData(st) {
  if (!st) return;
  $('#navLocalCount').textContent = String(st.local_count || 0);
  if (typeof st.my_comments_count === 'number') {
    syncMyCommentsCountUI(st.my_comments_count);
  }
  const wrap = $('#tastePills');
  wrap.innerHTML = '';
  const topArtists = (st.top_artists || []).slice(0, 3);
  topArtists.forEach(a => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'taste-pill clickable';
    btn.textContent = a.name;
    btn.title = `搜索 ${a.name}`;
    btn.onclick = () => quickSearchKeyword(a.name);
    wrap.appendChild(btn);
  });
  if (topArtists.length) {
    $('#roamSub').textContent = `基于 ${topArtists.slice(0, 2).map(a => a.name).join('、')} 等常听曲风无限发现`;
  }
}

async function loadStats() {
  try {
    const st = await fetch('/api/stats').then(r => r.json());
    renderStatsData(st);
  } catch {}
}

async function startRoamFM() {
  const btn = $('#roamFmBtn');
  btn.disabled = true;
  toast('正在为你开启私人漫游…');
  try {
    const data = await fetch('/api/roam').then(r => r.json());
    const tracks = data.tracks || [];
    if (!tracks.length) { toast('漫游加载失败，请重试'); return; }
    isRoamMode = true;
    startQueueFromList(tracks, 0, 'roam');
    setDock(true, 'queue');
    toast(`已开启私人漫游（${tracks.length} 首连续发现）`);
  } catch {
    toast('开启私人漫游失败');
  } finally {
    btn.disabled = false;
  }
}

async function appendMoreRoamTracks() {
  try {
    const skip = playQueue.slice(-30).map(t => t.track_id).join(',');
    const data = await fetch(`/api/roam?skip=${encodeURIComponent(skip)}`).then(r => r.json());
    const extra = (data.tracks || []).filter(t => !playQueue.some(q => q.track_id === t.track_id));
    if (extra.length) { playQueue.push(...extra); renderQueue(); }
  } catch {}
}

$('#roamFmBtn').onclick = startRoamFM;

/* ------------------------------------------------------------------ */
/* Taste Signals, Cold-Start Customizer & Listening Report             */
/* ------------------------------------------------------------------ */
function sendTasteSignal(kind, track, extra = {}) {
  if (!track || !track.song_name) return;
  fetch('/api/taste/signal', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind,
      song_name: track.song_name,
      singers: track.singers || '',
      album: track.album || '',
      duration_sec: extra.durationSec || (isFinite(audio.duration) ? audio.duration : 210),
      lossless: Boolean(track.lossless),
    }),
  }).catch(() => {});
}

async function markNotInterested(track, rowEl = null) {
  if (!track) return;
  sendTasteSignal('dislike', track);
  if (rowEl && rowEl.parentNode) rowEl.remove();
  if (dailyData && Array.isArray(dailyData.tracks)) {
    dailyData.tracks = dailyData.tracks.filter(x => x.track_id !== track.track_id);
  }
  toast(`已标记「不感兴趣」：《${track.song_name}》，后续将减少类似推荐`);
}

const PRESET_TASTE_ARTISTS = ['周杰伦', '陈奕迅', '林俊杰', '邓紫棋', '周深', '五月天', '孙燕姿', '许嵩', '毛不易', '王菲', '陶喆', '方大同', '李荣浩', '赵雷', 'Taylor Swift', 'Coldplay', 'YOASOBI'];
const PRESET_TASTE_STYLES = ['华语流行', '民谣治愈', '粤语经典', '欧美流行', '纯音乐专注', '摇滚独立', '日韩ACG', '爵士蓝调'];
let editingArtists = new Set();
let editingStyles = new Set();

function openTasteModal() {
  editingArtists = new Set(tasteProfile.preferred_artists || []);
  editingStyles = new Set(tasteProfile.preferred_styles || []);
  renderTastePicker();
  $('#tasteModal').hidden = false;
}

function renderTastePicker() {
  const allAr = [...new Set([...PRESET_TASTE_ARTISTS, ...editingArtists])];
  const aWrap = $('#tasteArtistPicks');
  aWrap.innerHTML = '';
  allAr.forEach(name => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'taste-pick-btn' + (editingArtists.has(name) ? ' on' : '');
    b.textContent = name;
    b.onclick = () => {
      if (editingArtists.has(name)) editingArtists.delete(name); else editingArtists.add(name);
      renderTastePicker();
    };
    aWrap.appendChild(b);
  });
  const sWrap = $('#tasteStylePicks');
  sWrap.innerHTML = '';
  PRESET_TASTE_STYLES.forEach(st => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'taste-pick-btn' + (editingStyles.has(st) ? ' on' : '');
    b.textContent = st;
    b.onclick = () => {
      if (editingStyles.has(st)) editingStyles.delete(st); else editingStyles.add(st);
      renderTastePicker();
    };
    sWrap.appendChild(b);
  });
  $('#tasteSelInfo').textContent = `已选 ${editingArtists.size} 位歌手 · ${editingStyles.size} 种风格`;
}

$('#openTasteBtn').onclick = openTasteModal;
$('#tasteModalClose').onclick = () => { $('#tasteModal').hidden = true; };
$('#tasteModal').addEventListener('click', (e) => { if (e.target.id === 'tasteModal') $('#tasteModal').hidden = true; });
$('#tasteCustomArtistForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#tasteCustomArtistInput').value.trim();
  if (!v) return;
  editingArtists.add(v);
  $('#tasteCustomArtistInput').value = '';
  renderTastePicker();
});
$('#tasteSaveBtn').onclick = async () => {
  const res = await fetch('/api/taste/profile', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferred_artists: [...editingArtists], preferred_styles: [...editingStyles], onboarded: true }),
  }).then(r => r.json());
  if (res.ok) {
    tasteProfile = res;
    $('#tasteModal').hidden = true;
    await loadDaily(dailySeed + 1, false);
    toast('已更新品味偏好并刷新今日推荐');
  }
};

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
      : '<div style="font-size:12px;color:var(--muted)">多听几首歌后，这里会生成你的年度常听歌手榜</div>';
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
function syncSidebarQuickActives() {
  const syncOpen = Boolean($('#prefsModal') && !$('#prefsModal').hidden && $('#ppSync') && $('#ppSync').classList.contains('active'));
  if ($('#footSyncBtn')) $('#footSyncBtn').classList.toggle('active', syncOpen);
  if ($('#navQuickSync')) $('#navQuickSync').classList.toggle('active', syncOpen);
}

$('#openReportBtn').onclick = () => { openReportModal(); syncSidebarQuickActives(); };
$('#reportModalClose').onclick = () => { $('#reportModal').hidden = true; syncSidebarQuickActives(); };
$('#reportModal').addEventListener('click', (e) => { if (e.target.id === 'reportModal') { $('#reportModal').hidden = true; syncSidebarQuickActives(); } });
if ($('#footSyncBtn')) {
  $('#footSyncBtn').onclick = () => {
    const isSyncOpen = !$('#prefsModal').hidden && $('#ppSync') && $('#ppSync').classList.contains('active');
    if (isSyncOpen) {
      $('#prefsModal').hidden = true;
      syncSidebarQuickActives();
      return;
    }
    openPreferences('sync');
    loadSyncPanel();
    syncSidebarQuickActives();
  };
}
if ($('#prefsModalClose')) {
  $('#prefsModalClose').addEventListener('click', () => setTimeout(syncSidebarQuickActives, 10));
}
if ($('#prefsModal')) {
  $('#prefsModal').addEventListener('click', () => setTimeout(syncSidebarQuickActives, 10));
}

let activeRecMode = localStorage.getItem('attune_rec_mode') || 'balanced';
let rediscoverTracks = [];

function syncRecModeTabsUI() {
  $$('#recModeTabs [data-recmode]').forEach(b => b.classList.toggle('active', b.dataset.recmode === activeRecMode));
}
syncRecModeTabsUI();
$$('#recModeTabs [data-recmode]').forEach(btn => {
  btn.onclick = () => {
    const next = btn.dataset.recmode || 'balanced';
    if (next === activeRecMode) return;
    activeRecMode = next;
    localStorage.setItem('attune_rec_mode', activeRecMode);
    syncRecModeTabsUI();
    loadDaily(dailySeed, false);
  };
});

function renderDailyData(data, seed = 0) {
  dailySeed = seed;
  dailyData = data;
  const tracks = data.tracks || [];
  const modeLabels = {
    balanced: ['知音均衡', '融合挚爱歌手与同频曲风推荐'],
    familiar: ['挚爱深挖', '发掘常听与收藏歌手的经典与遗珠'],
    explore:  ['同频探索', '顺着曲风亲和图谱探索相似新声'],
  };
  const [badgeTxt, subTxt] = modeLabels[activeRecMode] || modeLabels.balanced;
  $('#dailyBadge').textContent = badgeTxt;
  $('#dailySub').textContent = subTxt;
  if ($('#dailyCountHint')) $('#dailyCountHint').textContent = `${tracks.length} 首`;

  // Render auto-learned Taste DNA strip
  const dnaBox = $('#tasteDnaStrip');
  if (dnaBox) {
    const ts = data.taste_summary || {};
    const styles = (ts.inferred_styles || []).slice(0, 3);
    const topArts = (ts.top_artists || []).slice(0, 4);
    const nbArts = (ts.neighbor_artists || []).slice(0, 3);
    const chips = [];
    styles.forEach(s => chips.push(`<span class="dna-chip style">${esc(s)}</span>`));
    if (topArts.length) chips.push(`<span class="dna-chip">挚爱：${esc(topArts.join(' · '))}</span>`);
    if (nbArts.length) chips.push(`<span class="dna-chip">同频拓展：${esc(nbArts.join(' · '))}</span>`);
    dnaBox.innerHTML = chips.join('');
    dnaBox.hidden = chips.length === 0;
  }

  // Render "岁月拾遗 · 久违重温" shelf from user's own Downloads / Favorites / Playlists
  rediscoverTracks = (data.rediscover || []).map(normalizeTrackMeta);
  const rdCard = $('#rediscoverCard');
  const rdList = $('#rediscoverList');
  if (rdCard && rdList) {
    if (rediscoverTracks.length >= 2) {
      rdCard.hidden = false;
      rdList.innerHTML = rediscoverTracks.slice(0, 5).map((tr, i) => {
        const cov = coverSrcFor(tr) || '/static/assets/icons/attune_zen_ink.png';
        return `
          <button type="button" class="redisc-row" data-rd-idx="${i}">
            <img class="redisc-cov" src="${esc(cov)}" alt="" loading="lazy" onerror="this.src='/static/assets/icons/attune_zen_ink.png'">
            <div class="redisc-txt">
              <div class="redisc-name">${esc(stripSiteWm(tr.song_name))}</div>
              <div class="redisc-sub">${esc(stripSiteWm(tr.singers))}</div>
            </div>
            <span class="redisc-tag">${esc(tr.rediscover_tag || '曲库拾遗')}</span>
          </button>`;
      }).join('');
      rdList.querySelectorAll('[data-rd-idx]').forEach(btn => {
        btn.onclick = () => {
          isRoamMode = false;
          startQueueFromList(rediscoverTracks, Number(btn.dataset.rdIdx), 'rediscover');
        };
      });
    } else {
      rdCard.hidden = true;
    }
  }

  const ul = $('#dailyResults');
  ul.innerHTML = '';
  if (!tracks.length) {
    ul.innerHTML = '<li class="loading-row">暂时无法获取推荐数据，请检查网络后重试</li>';
    return;
  }
  tracks.forEach((t, idx) => {
    ul.appendChild(createTrackRow(t, {
      mode: 'daily',
      onPlay: () => { isRoamMode = false; startQueueFromList(tracks, idx, `daily:${data.date}:${seed}:${activeRecMode}`); },
    }));
  });
}
if ($('#rediscoverPlayAllBtn')) {
  $('#rediscoverPlayAllBtn').onclick = () => {
    if (rediscoverTracks.length) { isRoamMode = false; startQueueFromList(rediscoverTracks, 0, 'rediscover'); }
  };
}

async function loadDaily(seed = 0, refresh = false) {
  dailySeed = seed;
  syncRecModeTabsUI();
  $('#dailyResults').innerHTML = `<li class="loading-row"><span class="spin"></span> 正在融合你的收藏、已下载曲库、歌单与品味亲和图谱甄选好歌…</li>`;
  try {
    const data = await fetch(`/api/daily?seed=${seed}&mode=${encodeURIComponent(activeRecMode)}&refresh=${refresh ? 1 : 0}`).then(r => r.json());
    renderDailyData(data, seed);
  } catch {
    $('#dailyResults').innerHTML = '<li class="loading-row">加载每日推荐失败，请稍后重试</li>';
  }
}

$('#dailyPlayAllBtn').onclick = () => {
  const ts = dailyData?.tracks || [];
  if (ts.length) { isRoamMode = false; startQueueFromList(ts, 0, `daily:${dailyData.date}:${dailySeed}`); }
};
$('#dailyShuffleBtn').onclick = () => { loadDaily(dailySeed + 1, false); toast('已为你换一批推荐'); };
$('#dailySaveBtn').onclick = () => {
  const ts = dailyData?.tracks || [];
  if (!ts.length) return;
  openAddToPlaylistModal(ts, '保存今日推荐 10 首', `每日推荐 ${dailyData.date || ''}`);
};

function renderRadiosList(list) {
  const grid = $('#radioGrid');
  grid.innerHTML = '';
  (list || []).forEach(r => {
    const art = RADIO_ART[r.id] || { icon: SVG.radio, bg: 'linear-gradient(135deg,#243B55,#486E95)' };
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'radio-card';
    card.style.setProperty('--rc-bg', art.bg);
    const localCover = `/static/assets/radios/${encodeURIComponent(r.id)}.jpg`;
    card.innerHTML = `
      <img class="radio-art-bg" src="${localCover}" alt="" loading="lazy" onerror="this.remove()">
      <div class="radio-scrim"></div>
      <div class="radio-top-row">
        <span class="radio-icon-badge">${art.icon}</span>
        <span class="radio-play-pill">${SVG.play}</span>
      </div>
      <div class="radio-text-wrap">
        <div class="radio-title">${esc(r.title)}</div>
        <div class="radio-desc">${esc(r.desc)}</div>
      </div>`;
    card.onclick = async () => {
      card.classList.add('loading');
      toast(`正在开启「${r.title}」电台…`);
      try {
        const data = await fetch(`/api/radios/${encodeURIComponent(r.id)}`).then(res => res.json());
        if (data.error || !(data.tracks || []).length) { toast(data.error || '电台加载失败'); return; }
        isRoamMode = false;
        startQueueFromList(data.tracks, 0, `radio:${r.id}`);
        setDock(true, 'queue');
        toast(`已开启「${r.title}」（${data.tracks.length} 首连播）`);
      } catch {
        toast('电台加载失败，请重试');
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
/* Cross-Platform Hot Charts Top 100 & 11-Style Recommendations        */
/* ------------------------------------------------------------------ */
const DEFAULT_CHART_CATS = [
  { id: 'all', label: '综合热榜 Top 100' },
  { id: 'personalized', label: '猜你喜欢' },
  { id: 'new', label: '华语新歌' },
  { id: 'classic', label: '经典老歌' },
  { id: 'soar', label: '抖音 · 飙升' },
  { id: 'cantonese', label: '粤语金曲' },
  { id: 'western', label: '欧美流行' },
  { id: 'jpkr', label: '日韩 · ACG' },
  { id: 'rap', label: '说唱 · 电音' },
  { id: 'folk', label: '民谣 · 独立' },
  { id: 'healing', label: '治愈 · 纯音乐' },
];

function getChartListData() {
  return (chartsData && (chartsData.top100 || chartsData.top50)) || [];
}

function renderChartCatPills() {
  const wrap = $('#chartCatPills');
  if (!wrap) return;
  const cats = (chartsData && Array.isArray(chartsData.categories) && chartsData.categories.length)
    ? chartsData.categories : DEFAULT_CHART_CATS;
  wrap.innerHTML = '';
  cats.forEach(c => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'c-cat-pill' + (chartCategory === c.id ? ' active' : '');
    btn.textContent = c.label;
    btn.onclick = () => {
      if (chartCategory === c.id) return;
      chartCategory = c.id;
      loadCharts(false, c.id);
    };
    wrap.appendChild(btn);
  });
}

function renderChartsView() {
  if (!chartsData) return;
  chartsRendered = true;
  const list = getChartListData();
  const okCount = (chartsData.platform_stats || []).filter(s => s.ok).length;
  if ($('#chartsHeading')) $('#chartsHeading').textContent = chartsData.category_label || '全网热榜 Top 100';
  $('#chartsSub').textContent = chartsData.category_desc
    ? `${chartsData.category_desc} · 共 ${list.length} 首 · 更新于 ${chartsData.updated_str || '刚刚'}`
    : `已聚合 ${okCount} 个实时榜单共 ${chartsData.total_candidates || list.length} 首候选曲目 · 更新于 ${chartsData.updated_str || '刚刚'}`;
  renderChartCatPills();
  renderChartPlatformPills();
  renderChartsList();
  if (chartCategory === 'all') {
    renderHotSearchChipsFromCharts(list);
    renderHomeTrendingFromCharts(list);
  }
}

async function loadCharts(refresh = false, category = chartCategory, fromNav = false) {
  chartCategory = category || 'all';
  if (!fromNav) {
    const label = (DEFAULT_CHART_CATS.find(c => c.id === chartCategory) || {}).label || '全网热榜 Top 100';
    pushTabEntry('charts', { kind: 'cat', category: chartCategory, platform: 'all', label });
  }
  renderChartCatPills();
  $('#chartsResults').innerHTML = `<li class="loading-row"><span class="spin"></span> 正在加载「${esc((DEFAULT_CHART_CATS.find(c => c.id === chartCategory) || {}).label || '全网热榜 Top 100')}」…</li>`;
  $('#chartsRefreshBtn').disabled = true;
  try {
    const data = await fetch(`/api/charts?refresh=${refresh ? 1 : 0}&category=${encodeURIComponent(chartCategory)}`).then(r => r.json());
    chartsData = data;
    if (!fromNav) chartPlatformFilter = 'all';
    renderChartsView();
    if (refresh) toast(`${data.category_label || '全网热榜 Top 100'} 已刷新`);
  } catch {
    $('#chartsResults').innerHTML = '<li class="loading-row">热榜加载失败，请点击刷新重试</li>';
  } finally {
    $('#chartsRefreshBtn').disabled = false;
  }
}

function renderChartPlatformPills() {
  const wrap = $('#chartPlatformPills');
  wrap.innerHTML = '';
  const allTracks = getChartListData();
  const stats = (chartsData?.platform_stats || []).filter(s => s.ok);
  const pills = [{ id: 'all', label: `全部 ${allTracks.length} 首`, count: allTracks.length }];
  const seenBase = new Set();
  const labelMap = { netease: '网易云', qq: 'QQ音乐', kugou: '酷狗', kuwo: '酷我', migu: '咪咕', apple: 'Apple Music' };
  stats.forEach(s => {
    const base = s.id.split('_')[0];
    if (seenBase.has(base)) return;
    seenBase.add(base);
    const matched = allTracks.filter(t => (t.platforms || []).some(p => p.base === base)).length;
    if (matched > 0) pills.push({ id: base, label: labelMap[base] || s.label, count: matched });
  });
  wrap.hidden = pills.length <= 1;
  pills.forEach(p => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p-pill' + (chartPlatformFilter === p.id ? ' active' : '');
    btn.innerHTML = `${esc(p.label)} <span class="p-cnt">${p.count}</span>`;
    btn.onclick = () => {
      if (chartPlatformFilter === p.id) return;
      chartPlatformFilter = p.id;
      const catLbl = (DEFAULT_CHART_CATS.find(c => c.id === chartCategory) || {}).label || '全网热榜 Top 100';
      pushTabEntry('charts', {
        kind: 'cat', category: chartCategory, platform: p.id,
        label: p.id === 'all' ? catLbl : `${catLbl} · ${p.label}`,
      });
      renderChartPlatformPills();
      renderChartsList();
    };
    wrap.appendChild(btn);
  });
}

let chartOnlyUnheard = false;
let chartOnlyConsensus = false;
let chorusSamplerOn = false;
let chorusSamplerSkipCurrent = false;
let chorusWindowStartSec = 0;

function syncChartFeatureBtnsUI() {
  if ($('#chartsChorusBtn')) $('#chartsChorusBtn').classList.toggle('active', chorusSamplerOn);
  if ($('#chartsUnheardBtn')) $('#chartsUnheardBtn').classList.toggle('active', chartOnlyUnheard);
  if ($('#chartsConsensusBtn')) $('#chartsConsensusBtn').classList.toggle('active', chartOnlyConsensus);
  if ($('#chorusPreviewBanner')) $('#chorusPreviewBanner').hidden = !chorusSamplerOn;
}

function renderChartsSpotlight(allTracks) {
  const strip = $('#chartsSpotlightStrip');
  if (!strip) return;
  if (!Array.isArray(allTracks) || allTracks.length < 4) {
    strip.hidden = true;
    return;
  }
  // 1. Multi-platform consensus king
  const consensusKing = [...allTracks].sort((a, b) => (b.platform_count || 1) - (a.platform_count || 1) || (a.rank || 99) - (b.rank || 99))[0];
  // 2. Fastest soaring dark horse
  const darkHorse = allTracks.find(t => t !== consensusKing && (t.soaring || (t.platforms || []).some(p => p.soaring)))
    || allTracks.find(t => t !== consensusKing) || allTracks[1];
  // 3. Highest affinity match with user's downloaded/favorited/history artists!
  const myArtists = new Set();
  [...(localTracks || []), ...(historyTracks || []).slice(0, 35)].forEach(t => {
    const p = (t.singers || '').split('/')[0].split(',')[0].trim();
    if (p && p !== '未知艺人' && p !== '本地音乐') myArtists.add(p.toLowerCase());
  });
  (tasteProfile?.preferred_artists || []).forEach(a => myArtists.add(String(a).trim().toLowerCase()));
  const tasteHit = allTracks.find(t => t !== consensusKing && t !== darkHorse && myArtists.has((t.singers || '').split('/')[0].trim().toLowerCase()))
    || allTracks.find(t => t !== consensusKing && t !== darkHorse) || allTracks[2];

  const cards = [
    { tag: `全网霸榜王 · ${consensusKing.platform_count || 2} 大平台同登`, tr: consensusKing },
    { tag: '今日黑马 · 实时飙升焦点', tr: darkHorse },
    { tag: myArtists.size ? '知音契合 · 最懂你的上榜曲' : '口碑精选 · 高赞必听', tr: tasteHit },
  ].filter(c => c.tr);

  strip.hidden = false;
  strip.innerHTML = cards.map((c, idx) => {
    const cov = coverSrcFor(c.tr) || '/static/assets/icons/attune_zen_ink.png';
    return `
      <button type="button" class="chart-spot-card" data-spot-idx="${idx}" title="点击立即播放《${esc(c.tr.song_name)}》">
        <img class="chart-spot-cov" src="${esc(cov)}" alt="" loading="lazy" onerror="this.src='/static/assets/icons/attune_zen_ink.png'">
        <div class="chart-spot-meta">
          <div class="chart-spot-tag">${esc(c.tag)}</div>
          <div class="chart-spot-title">${esc(stripSiteWm(c.tr.song_name))}</div>
          <div class="chart-spot-artist">${esc(stripSiteWm(c.tr.singers))}</div>
        </div>
      </button>`;
  }).join('');
  strip.querySelectorAll('[data-spot-idx]').forEach(btn => {
    btn.onclick = () => {
      const target = cards[Number(btn.dataset.spotIdx)].tr;
      const fullList = getFilteredChartTracks();
      const hitIdx = fullList.findIndex(x => x.track_id === target.track_id);
      isRoamMode = false;
      if (hitIdx >= 0) startQueueFromList(fullList, hitIdx, `charts:${chartCategory}:${chartPlatformFilter}`);
      else startQueueFromList([target, ...fullList], 0, `charts:${chartCategory}:${chartPlatformFilter}`);
    };
  });
}

function getFilteredChartTracks() {
  let list = getChartListData();
  if (chartPlatformFilter !== 'all') {
    list = list.filter(t => (t.platforms || []).some(p => p.base === chartPlatformFilter));
  }
  if (chartOnlyConsensus) {
    const minPlats = chartCategory === 'all' ? 3 : 2;
    const consensus = list.filter(t => (t.platform_count || (t.platforms || []).length || 1) >= minPlats);
    list = consensus.length ? consensus : list.filter(t => (t.platform_count || 1) >= 2);
  }
  if (chartOnlyUnheard) {
    const heardKeys = new Set([
      ...downloadedTrackKeys,
      ...(historyTracks || []).map(h => trackDlKey(h)).filter(Boolean),
    ]);
    list = list.filter(t => !heardKeys.has(trackDlKey(t)));
  }
  return list;
}

function renderChartsList() {
  syncChartFeatureBtnsUI();
  renderChartsSpotlight(getChartListData());
  const list = getFilteredChartTracks();
  const ul = $('#chartsResults');
  ul.innerHTML = '';
  if (!list.length) {
    ul.innerHTML = '<li class="loading-row">当前筛选条件下暂无曲目，可取消「只看未听」或「多榜共识」查看全部</li>';
    return;
  }
  list.forEach((t, idx) => {
    ul.appendChild(createTrackRow(t, {
      mode: 'chart',
      onPlay: () => { isRoamMode = false; startQueueFromList(list, idx, `charts:${chartCategory}:${chartPlatformFilter}`); },
    }));
  });
}

if ($('#chartsUnheardBtn')) {
  $('#chartsUnheardBtn').onclick = () => {
    chartOnlyUnheard = !chartOnlyUnheard;
    renderChartsList();
    toast(chartOnlyUnheard ? '已隐藏听过与已下载曲目，只看新鲜好歌' : '已恢复显示全部上榜曲目');
  };
}
if ($('#chartsConsensusBtn')) {
  $('#chartsConsensusBtn').onclick = () => {
    chartOnlyConsensus = !chartOnlyConsensus;
    renderChartsList();
    toast(chartOnlyConsensus ? '已筛选多平台同时上榜的共识热歌' : '已显示全部榜单曲目');
  };
}
if ($('#chartsChorusBtn')) {
  $('#chartsChorusBtn').onclick = () => {
    chorusSamplerOn = !chorusSamplerOn;
    chorusSamplerSkipCurrent = false;
    syncChartFeatureBtnsUI();
    if (chorusSamplerOn) {
      const list = getFilteredChartTracks();
      if ((!currentTrack() || audio.paused) && list.length) {
        isRoamMode = false;
        startQueueFromList(list, 0, `charts:${chartCategory}:${chartPlatformFilter}`);
      } else if (isFinite(audio.duration) && audio.duration > 70) {
        chorusWindowStartSec = Math.max(38, Math.min(82, Math.round(audio.duration * 0.34)));
        try { audio.currentTime = chorusWindowStartSec; } catch {}
      }
      toast('已开启 25 秒副歌高潮速听：遇到喜欢的点「留听整首」或红心即可');
    } else {
      toast('已退出高潮速听，恢复完整播放');
    }
  };
}
if ($('#chorusKeepFullBtn')) {
  $('#chorusKeepFullBtn').onclick = () => {
    chorusSamplerSkipCurrent = true;
    if ($('#chorusPreviewText') && currentTrack()) {
      $('#chorusPreviewText').textContent = `已留听《${stripSiteWm(currentTrack().song_name)}》完整全曲（下一首继续高潮速听）`;
    }
    toast('本首将完整播放到底');
  };
}
if ($('#chorusStopModeBtn')) {
  $('#chorusStopModeBtn').onclick = () => {
    chorusSamplerOn = false;
    syncChartFeatureBtnsUI();
    toast('已退出高潮速听模式');
  };
}
audio.addEventListener('loadedmetadata', () => {
  chorusSamplerSkipCurrent = false;
  if (chorusSamplerOn && isFinite(audio.duration) && audio.duration > 72) {
    chorusWindowStartSec = Math.max(38, Math.min(85, Math.round(audio.duration * 0.34)));
    try { audio.currentTime = chorusWindowStartSec; } catch {}
  } else {
    chorusWindowStartSec = 0;
  }
});
audio.addEventListener('timeupdate', () => {
  if (!chorusSamplerOn || chorusSamplerSkipCurrent || audio.paused || !isFinite(audio.duration)) return;
  const startAt = chorusWindowStartSec || Math.max(38, Math.round(audio.duration * 0.34));
  const elapsed = audio.currentTime - startAt;
  const rem = Math.max(0, Math.ceil(25 - elapsed));
  if ($('#chorusPreviewText') && currentTrack()) {
    $('#chorusPreviewText').textContent = `正在副歌高潮速听《${stripSiteWm(currentTrack().song_name)}》· ${rem}s 后自动试听下一首`;
  }
  if (elapsed >= 25) {
    chorusWindowStartSec = 0;
    playNext(true);
  }
});

$('#chartsPlayAllBtn').onclick = () => {
  const list = getFilteredChartTracks();
  if (list.length) { isRoamMode = false; startQueueFromList(list, 0, `charts:${chartCategory}:${chartPlatformFilter}`); }
};
$('#chartsSaveBtn').onclick = () => {
  const list = getFilteredChartTracks();
  if (list.length) openAddToPlaylistModal(list, `保存榜单 (${list.length} 首)`, `${chartsData?.category_label || '全网热榜 Top 100'} (${chartsData?.date || ''})`);
};
$('#chartsRefreshBtn').onclick = () => loadCharts(true, chartCategory);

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

async function loadHotSearchChips() {
  try {
    const data = chartsData || await fetch('/api/charts').then(r => r.json());
    chartsData = data;
    const list = data.top100 || data.top50 || [];
    renderHotSearchChipsFromCharts(list);
    renderHomeTrendingFromCharts(list);
  } catch {}
}

function renderHotSearchChipsFromCharts(top50) {
  const wrap = $('#hotSearchChips');
  if (!wrap) return;
  const words = [];
  const seen = new Set();
  const push = (w) => {
    const clean = (w || '').trim();
    if (!clean || seen.has(clean) || words.length >= 12) return;
    seen.add(clean); words.push(clean);
  };
  top50.slice(0, 12).forEach(t => { push(t.song_name); push((t.singers || '').split('/')[0].trim()); });
  if (!words.length) ['周杰伦', '陈奕迅', '林俊杰', '孙燕姿', '周深', '晴天'].forEach(push);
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
  const badgeMap = { artist: '歌手', song: '歌曲', album: '专辑', playlist: '歌单', keyword: '联想' };
  pop.innerHTML = suggestItems.map((it, idx) => `
    <button type="button" class="sug-item" data-sidx="${idx}">
      <span class="sug-badge">${badgeMap[it.type] || '推荐'}</span>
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
  const val = $('#searchInput').value.trim();
  $('#searchClearBtn').hidden = !val;
  clearTimeout(suggestTimer);
  if (!val) { hideSearchSuggest(); return; }
  suggestTimer = setTimeout(async () => {
    try {
      const data = await fetch(`/api/search/suggest?q=${encodeURIComponent(val)}`).then(r => r.json());
      if ($('#searchInput').value.trim() === val) renderSearchSuggest(data.items || []);
    } catch {}
  }, 210);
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
  resetSearchHome(true);
  $('#searchInput')?.focus();
};

function renderQuickChips() {
  const lbl = $('#allSourcesLabel');
  if (!lbl) return;
  const chosenNames = [...selectedSources].map(id => sourceMap.get(id)?.short).filter(Boolean);
  if (chosenNames.length > 0 && chosenNames.length <= 2) {
    lbl.textContent = `音源：${chosenNames.join(' · ')}`;
  } else {
    lbl.textContent = `音源 (${selectedSources.size}/${allSources.length})`;
  }
}

function openSourcesModal() {
  $('#sourcesModal').hidden = false;
  $('#sourcesModalSub').textContent = `已接入 musicdl 全部 ${allSources.length} 个音乐源（含 24 个歌单平台），建议同时勾选 2–5 个以保证响应速度`;
  renderSourceCatTabs();
  renderSourceGrid();
  $('#sourceFilterInput').value = '';
  $('#sourceFilterInput').focus();
}

function renderSourceCatTabs() {
  const wrap = $('#sourceCatTabs');
  wrap.innerHTML = '';
  const tabs = [{ id: 'all', label: `全部 (${allSources.length})` }].concat(
    categories.map(c => ({ id: c.id, label: `${c.label} (${allSources.filter(s => s.cat === c.id).length})` }))
  );
  tabs.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-tab' + (activeSourceCat === t.id ? ' active' : '');
    btn.textContent = t.label;
    btn.onclick = () => { activeSourceCat = t.id; renderSourceCatTabs(); renderSourceGrid(); };
    wrap.appendChild(btn);
  });
}

function renderSourceGrid() {
  const q = ($('#sourceFilterInput').value || '').trim().toLowerCase();
  const grid = $('#sourceGrid');
  grid.innerHTML = '';
  const list = allSources.filter(s => {
    if (activeSourceCat !== 'all' && s.cat !== activeSourceCat) return false;
    if (q && !`${s.label} ${s.short} ${s.id}`.toLowerCase().includes(q)) return false;
    return true;
  });
  list.forEach(s => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'src-card' + (selectedSources.has(s.id) ? ' on' : '');
    card.innerHTML = `
      <span class="dot"></span>
      <span class="src-name" title="${esc(s.label)}">${esc(s.label)}</span>
      ${s.supports_playlist ? '<span class="pl-pill">歌单</span>' : ''}`;
    card.onclick = () => {
      if (selectedSources.has(s.id)) {
        if (selectedSources.size === 1) { toast('至少保留一个音乐源'); return; }
        selectedSources.delete(s.id);
      } else {
        selectedSources.add(s.id);
      }
      saveSelectedSources();
      card.classList.toggle('on', selectedSources.has(s.id));
      $('#sourcesSelectedInfo').textContent = `已选 ${selectedSources.size} / ${allSources.length} 个音源`;
      renderQuickChips();
    };
    grid.appendChild(card);
  });
  $('#sourcesSelectedInfo').textContent = `已选 ${selectedSources.size} / ${allSources.length} 个音源`;
}

$('#allSourcesBtn').onclick = openSourcesModal;
$('#sourcesModalClose').onclick = () => { $('#sourcesModal').hidden = true; };
$('#sourcesModalDone').onclick = () => { $('#sourcesModal').hidden = true; };
$('#sourcesModal').addEventListener('click', (e) => { if (e.target.id === 'sourcesModal') $('#sourcesModal').hidden = true; });
$('#sourceFilterInput').addEventListener('input', renderSourceGrid);
$$('[data-preset]').forEach(btn => {
  btn.onclick = () => {
    const list = (SOURCE_PRESETS[btn.dataset.preset] || []).filter(id => sourceMap.has(id));
    if (!list.length) return;
    selectedSources = new Set(list);
    saveSelectedSources();
    renderSourceGrid();
    renderQuickChips();
    toast(`已切换音源预设：${btn.textContent}`);
  };
});

$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch(); });

// Smart External Playlist Link Detection inside Search Box + Unified Inspiration Hub Tabs
const _EXT_PL_RE = /https?:\/\/[^\s]*(music\.163\.com|163cn\.tv|y\.qq\.com|qishui\.douyin\.com|music\.douyin\.com|kugou\.com|kuwo\.cn|music\.migu\.cn|music\.apple\.com|spotify\.com|deezer\.com)/i;
if ($('#searchInput')) {
  $('#searchInput').addEventListener('input', () => {
    const val = $('#searchInput').value.trim();
    if ($('#searchLinkDetectBar')) {
      $('#searchLinkDetectBar').hidden = !_EXT_PL_RE.test(val);
    }
  });
}
if ($('#searchLinkImportNowBtn')) {
  $('#searchLinkImportNowBtn').onclick = () => {
    const raw = $('#searchInput').value.trim();
    if (!raw) return;
    if ($('#searchLinkDetectBar')) $('#searchLinkDetectBar').hidden = true;
    switchView('import');
    if ($('#itabLink')) $('#itabLink').click();
    if ($('#importUrlInput')) $('#importUrlInput').value = raw;
    if ($('#importForm')) $('#importForm').requestSubmit();
  };
}
const INSPO_ORDER = ['comment', 'blindbox', 'quiz'];
let activeInspoTab = 'comment';
let inspoPinned = localStorage.getItem('attune_inspo_pinned') === '1';
let inspoHovering = false;
let inspoBlindboxAutoRolled = false;

function switchInspoTab(target) {
  if (!INSPO_ORDER.includes(target)) target = 'comment';
  activeInspoTab = target;
  $$('#homeInspoTabs [data-inspo]').forEach(b => b.classList.toggle('active', b.dataset.inspo === target));
  $$('#homeInspoHub [data-inspo-pane]').forEach(p => { p.hidden = p.dataset.inspoPane !== target; });
  if (target === 'blindbox' && !inspoBlindboxAutoRolled) {
    inspoBlindboxAutoRolled = true;
    setTimeout(() => {
      if ($('#blindboxStage') && !$('#blindboxStage .bb-result')) rollBlindBox();
    }, 60);
  }
}

function syncInspoPinUI() {
  const btn = $('#inspoPinBtn');
  const txt = $('#inspoPinTxt');
  if (!btn || !txt) return;
  btn.classList.toggle('pinned', inspoPinned);
  txt.textContent = inspoPinned ? '已固定' : '轮播';
  btn.title = inspoPinned ? '已固定当前卡片，点击开启三栏自动轮播' : '三栏自动轮播中，点击可固定灵魂热评签或当前卡片';
}

$$('#homeInspoTabs [data-inspo]').forEach(tab => {
  tab.onclick = () => switchInspoTab(tab.dataset.inspo);
});
if ($('#homeInspoHub')) {
  $('#homeInspoHub').addEventListener('mouseenter', () => { inspoHovering = true; });
  $('#homeInspoHub').addEventListener('mouseleave', () => { inspoHovering = false; });
}
if ($('#inspoPinBtn')) {
  $('#inspoPinBtn').onclick = () => {
    inspoPinned = !inspoPinned;
    localStorage.setItem('attune_inspo_pinned', inspoPinned ? '1' : '0');
    syncInspoPinUI();
    const tabNames = { comment: '灵魂热评签', blindbox: '知音盲盒', quiz: '听词猜歌' };
    toast(inspoPinned ? `已固定「${tabNames[activeInspoTab] || '灵魂热评签'}」` : '已开启灵感卡片自动轮播');
  };
}
syncInspoPinUI();
setInterval(() => {
  if (inspoPinned || inspoHovering || document.hidden) return;
  if (activeView !== 'search' || !$('#placeholder') || $('#placeholder').hidden) return;
  const idx = INSPO_ORDER.indexOf(activeInspoTab);
  const next = INSPO_ORDER[(idx + 1) % INSPO_ORDER.length];
  switchInspoTab(next);
}, 9500);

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
  const s = String(seed || 'Attune');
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

function runSearch(fromNav = false) {
  const q = $('#searchInput').value.trim();
  if (!q) { resetSearchHome(false); return; }
  if (!fromNav) {
    pushTabEntry('search', { kind: 'query', query: q, label: `搜索「${q}」` });
  }
  hideSearchSuggest();
  addSearchHistory(q);
  if (searchES) { searchES.close(); searchES = null; }

  activeSearchId += 1;
  const mySearchId = activeSearchId;
  searchResults = [];
  mergedDuplicateCount = 0;
  showPreviewTracks = false;
  searchKbdIndex = -1;
  searchFilterMode = 'all';
  $$('#searchFilterTabs .seg-tab').forEach(b => b.classList.toggle('active', b.dataset.sfilter === 'all'));

  $('#results').innerHTML = '';
  $('#searchTopMatch').hidden = true;
  $('#placeholder').hidden = true;
  $('#resultsHead').hidden = false;
  $('#searchToolbar').hidden = true;

  const srcs = [...selectedSources];
  const limit = $('#searchLimit')?.value || '12';
  const mergeMap = new Map();
  let rawCount = 0;
  let finished = false;
  let renderScheduled = false;
  const scheduleRender = () => {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(() => {
      renderScheduled = false;
      if (mySearchId === activeSearchId) rerenderSearchResults();
    });
  };

  setStatus('#searchStatus', true, `正在检索 ${srcs.length} 个音源…`);

  const url = `/api/search?q=${encodeURIComponent(q)}&sources=${encodeURIComponent(srcs.join(','))}&limit=${limit}`;
  const es = new EventSource(url);
  searchES = es;

  es.addEventListener('result', (ev) => {
    if (mySearchId !== activeSearchId) return;
    const t = normalizeTrackMeta(JSON.parse(ev.data));
    rawCount++;
    const key = mergeKeyFor(t);
    const existing = key && !key.startsWith('::') ? mergeMap.get(key) : null;
    if (existing) {
      mergedDuplicateCount++;
      existing._merged_sources = existing._merged_sources || [{ ...existing }];
      if (!existing._merged_sources.some(x => x.source_id === t.source_id && x.ext === t.ext)) {
        existing._merged_sources.push(t);
      }
      // Upgrade primary track if incoming has lossless/longer full version over preview
      const shouldUpgrade = (existing.is_preview && !t.is_preview)
        || (!existing.lossless && t.lossless && !t.is_preview)
        || (!existing.cover_url && t.cover_url && existing.lossless === t.lossless && !t.is_preview);
      if (shouldUpgrade) {
        const mergedRef = existing._merged_sources;
        Object.assign(existing, t);
        existing._merged_sources = mergedRef;
      }
    } else {
      t._merged_sources = [{ ...t }];
      if (key && !key.startsWith('::')) mergeMap.set(key, t);
      searchResults.push(t);
    }

    $('#searchToolbar').hidden = false;
    scheduleRender();

    if (queueContextId === `search:${mySearchId}` && !t.is_preview && !playQueue.some(qItem => qItem.token && qItem.token === t.token)) {
      playQueue.push(t);
      renderQueue();
    }
  });

  es.addEventListener('done', () => {
    if (mySearchId !== activeSearchId) return;
    finished = true;
    es.close(); searchES = null;
    setStatus('#searchStatus', false, '');
    if (rawCount === 0) {
      $('#resultsHead').hidden = true;
      $('#searchToolbar').hidden = true;
      $('#placeholder').hidden = false;
      if ($('#searchEmptyNotice')) $('#searchEmptyNotice').hidden = false;
    } else {
      if ($('#searchEmptyNotice')) $('#searchEmptyNotice').hidden = true;
      // If all results happened to be short previews, auto-expand so user never sees an empty list
      if (!searchResults.some(t => !t.is_preview)) showPreviewTracks = true;
      rerenderSearchResults();
    }
  });

  es.onerror = () => {
    if (finished || mySearchId !== activeSearchId) return;
    es.close(); searchES = null;
    setStatus('#searchStatus', false, '');
    if (rawCount === 0) toast('搜索连接中断，请重试');
    else rerenderSearchResults();
  };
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
  el.innerHTML = (busy ? '<span class="spin"></span>' : '') + esc(text || '');
}

/* ------------------------------------------------------------------ */
/* Playlist Plaza & Fast External Playlist Import                      */
/* ------------------------------------------------------------------ */
function populateImportSources() {
  const sel = $('#importSourceSelect');
  sel.innerHTML = '<option value="auto">自动识别</option>';
  allSources.filter(s => s.supports_playlist).forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id; opt.textContent = s.label;
    sel.appendChild(opt);
  });
}

let curatedPlazaLoaded = false;
let activeCuratedPl = null;

async function loadCuratedPlaza(force = false) {
  if (curatedPlazaLoaded && !force) return;
  curatedPlazaLoaded = true;
  const grid = $('#plazaCuratedGrid');
  if (!grid) return;
  try {
    const data = await fetch('/api/plaza/curated').then(r => r.json());
    const list = data.playlists || [];
    if ($('#plazaCuratedPeriod') && data.period_badge) {
      $('#plazaCuratedPeriod').textContent = `${data.period_badge} · 每 4 小时随清晨/午后/深夜自动轮换曲目`;
    }
    grid.innerHTML = '';
    list.forEach(pl => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'curated-card';
      const badge = pl.time_match ? `${pl.tag} · ${pl.period_badge || '此时推荐'}` : (pl.tag || 'Attune 策展');
      card.innerHTML = `
        <img class="curated-card-bg" src="${esc(pl.cover)}" alt="" loading="lazy">
        <span class="curated-tag">${esc(badge)}</span>
        <span class="curated-play">${SVG.playLg}</span>
        <div class="curated-meta">
          <strong>${esc(pl.name)}</strong>
          <small>${esc(pl.desc || '')}</small>
        </div>`;
      card.onclick = () => openCuratedPlaylist(pl, false);
      grid.appendChild(card);
    });
  } catch {
    curatedPlazaLoaded = false;
  }
}

async function openCuratedPlaylist(pl, forceRefresh = false, fromNav = false) {
  if (!pl || !pl.id) return;
  if (!fromNav) {
    pushTabEntry('import', { kind: 'curated', subTab: 'plaza', curatedPl: pl, label: `策展 · ${pl.name}` });
  }
  activeCuratedPl = pl;
  activeImportId += 1;
  const myId = activeImportId;
  importResults = [];
  importPlaylistMeta = { name: pl.name, creator: 'Attune 策展', source_label: 'Attune 精选' };
  $('#plazaGridWrap').hidden = true;
  $('#importResultsWrap').hidden = false;
  $('#importPlaceholder').hidden = true;
  $('#importHead').hidden = false;
  $('#importToolbar').hidden = false;
  $('#importBackPlazaBtn').hidden = false;
  if ($('#importRefreshCuratedBtn')) $('#importRefreshCuratedBtn').hidden = false;
  $('#importPlName').textContent = pl.name;
  $('#importToolbarMeta').textContent = forceRefresh ? '正在换一批新鲜曲目…' : '正在匹配高速无损音源…';
  $('#importResults').innerHTML = `<li class="loading-row"><span class="spin"></span> 正在为你加载「${esc(pl.name)}」曲目…</li>`;
  setStatus('#importStatus', true, `正在加载策展歌单「${pl.name}」…`);
  try {
    const resp = await fetch(`/api/plaza/curated/${encodeURIComponent(pl.id)}${forceRefresh ? '?refresh=1' : ''}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const res = await resp.json();
    if (myId !== activeImportId) return;
    importResults = (res.tracks || []).map(normalizeTrackMeta);
    const ul = $('#importResults');
    ul.innerHTML = '';
    if (!importResults.length) {
      ul.innerHTML = `<li class="loading-row">暂时未匹配到曲目，点击上方「换一批」重试</li>`;
      $('#importToolbarMeta').textContent = '0 首';
      setStatus('#importStatus', false, '暂未获取到曲目');
      return;
    }
    importResults.forEach((tr, i) => ul.appendChild(createTrackRow(tr, {
      onPlay: () => { isRoamMode = false; startQueueFromList(importResults, i, `curated:${pl.id}`); },
    })));
    $('#importToolbarMeta').textContent = `${importResults.length} 首 · ${res.period_badge || '每4小时自动更新'}`;
    setStatus('#importStatus', false, `已加载「${pl.name}」共 ${importResults.length} 首（每 4 小时自动轮换）`);
  } catch {
    if (myId !== activeImportId) return;
    $('#importResults').innerHTML = `<li class="loading-row">策展歌单加载失败，请点击「换一批」重试</li>`;
    $('#importToolbarMeta').textContent = '加载失败';
    setStatus('#importStatus', false, '加载失败');
  }
}
if ($('#importRefreshCuratedBtn')) {
  $('#importRefreshCuratedBtn').onclick = () => { if (activeCuratedPl) openCuratedPlaylist(activeCuratedPl, true); };
}

function setImportSubTab(tab, fromNav = false) {
  importTab = tab;
  $$('.seg-tab[data-itab]').forEach(b => b.classList.toggle('active', b.dataset.itab === tab));
  $('#importLinkBox').hidden = tab !== 'link';
  $('#importPlazaBox').hidden = tab !== 'plaza';

  if (tab === 'plaza') {
    $('#plazaGridWrap').hidden = false;
    $('#importResultsWrap').hidden = true;
    $('#importToolbar').hidden = true;
    loadCuratedPlaza();
    if (!plazaLoaded) browsePlazaPlaylists();
  } else {
    $('#plazaGridWrap').hidden = true;
    $('#importResultsWrap').hidden = false;
    $('#importToolbar').hidden = importResults.length === 0;
  }
  if (!fromNav) {
    pushTabEntry('import', { kind: 'plaza', subTab: tab, label: tab === 'link' ? '歌单链接导入' : '歌单广场' });
  }
}

$('#itabLink').onclick = () => setImportSubTab('link');
$('#itabPlaza').onclick = () => setImportSubTab('plaza');

function syncPlazaSearchUI() {
  const inp = $('#plazaSearchInput');
  const hasInput = Boolean((inp && inp.value.trim()) || plazaKeyword);
  if ($('#plazaSearchClearBtn')) $('#plazaSearchClearBtn').hidden = !hasInput;
  if ($('#plazaClearSearchBtn')) $('#plazaClearSearchBtn').hidden = !plazaKeyword;
}

function clearPlazaSearch(pushNav = false) {
  const hadKw = Boolean(plazaKeyword);
  plazaKeyword = '';
  if ($('#plazaSearchInput')) $('#plazaSearchInput').value = '';
  syncPlazaSearchUI();
  if ($('#plazaCuratedSec')) $('#plazaCuratedSec').hidden = false;
  if ($('#plazaToggleCuratedBtn')) $('#plazaToggleCuratedBtn').hidden = true;
  if (pushNav && hadKw) {
    pushTabEntry('import', { kind: 'plaza', subTab: 'plaza', label: '歌单广场' });
  }
  browsePlazaPlaylists(false, false);
}

if ($('#plazaSearchInput')) {
  $('#plazaSearchInput').addEventListener('input', () => syncPlazaSearchUI());
  $('#plazaSearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ($('#plazaSearchInput').value || plazaKeyword)) {
      e.preventDefault();
      e.stopPropagation();
      clearPlazaSearch(true);
    }
  });
}
if ($('#plazaSearchClearBtn')) {
  $('#plazaSearchClearBtn').onclick = () => clearPlazaSearch(true);
}
if ($('#plazaClearSearchBtn')) {
  $('#plazaClearSearchBtn').onclick = () => clearPlazaSearch(true);
}
if ($('#plazaRefreshBtn')) {
  $('#plazaRefreshBtn').onclick = () => {
    const hadKw = Boolean(plazaKeyword);
    plazaKeyword = '';
    if ($('#plazaSearchInput')) $('#plazaSearchInput').value = '';
    syncPlazaSearchUI();
    loadCuratedPlaza(true);
    browsePlazaPlaylists(false, false);
    toast(hadKw ? '已退出歌单搜索并刷新全部精选' : '已刷新歌单广场');
  };
}

$('#plazaSearchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const kw = $('#plazaSearchInput').value.trim();
  if (!kw) {
    clearPlazaSearch(true);
    return;
  }
  plazaKeyword = kw;
  syncPlazaSearchUI();
  pushTabEntry('import', { kind: 'plaza_search', subTab: 'plaza', query: plazaKeyword, label: `歌单搜索 · ${plazaKeyword}` });
  browsePlazaPlaylists(false, true);
});
if ($('#plazaToggleCuratedBtn')) {
  $('#plazaToggleCuratedBtn').onclick = () => {
    const sec = $('#plazaCuratedSec');
    if (!sec) return;
    sec.hidden = !sec.hidden;
    $('#plazaToggleCuratedBtn').textContent = sec.hidden ? '展开策展歌单' : '收起策展歌单';
  };
}
$$('#plazaPlatformTabs [data-pplat]').forEach(btn => {
  btn.onclick = () => {
    plazaPlatform = btn.dataset.pplat || 'all';
    $$('#plazaPlatformTabs [data-pplat]').forEach(b => b.classList.toggle('active', b === btn));
    browsePlazaPlaylists(false, Boolean(plazaKeyword));
  };
});
$$('#plazaTags .tag-pill').forEach(btn => {
  btn.onclick = () => {
    plazaCategory = btn.dataset.pq || '全部精选';
    plazaKeyword = '';
    if ($('#plazaSearchInput')) $('#plazaSearchInput').value = '';
    syncPlazaSearchUI();
    if ($('#plazaCuratedSec')) $('#plazaCuratedSec').hidden = false;
    if ($('#plazaToggleCuratedBtn')) $('#plazaToggleCuratedBtn').hidden = true;
    $$('#plazaTags .tag-pill').forEach(b => b.classList.toggle('active', b === btn));
    browsePlazaPlaylists();
  };
});

let plazaPage = 1;
let plazaShownIds = new Set();

function renderPlazaCards(list, grid, append = false) {
  if (!append) {
    grid.innerHTML = '';
    plazaShownIds.clear();
  }
  let added = 0;
  list.forEach(pl => {
    const uid = pl.id || pl.url || pl.name;
    if (uid && plazaShownIds.has(uid)) return;
    if (uid) plazaShownIds.add(uid);
    added++;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'plaza-card';
    const csrc = pl.cover_url ? `/api/cover-url?u=${encodeURIComponent(pl.cover_url)}` : '';
    const playStr = pl.play_count >= 10000 ? `${(pl.play_count / 10000).toFixed(1)}万` : (pl.play_count ? String(pl.play_count) : '');
    const countStr = pl.track_count ? `${pl.track_count}首` : '';
    const badgeTxt = [countStr, playStr].filter(Boolean).join(' · ');
    const platCls = `plat-${pl.platform || 'netease'}`;
    card.innerHTML = `
      <div class="plaza-cover">
        ${csrc ? `<img src="${csrc}" loading="lazy">` : ''}
        <span class="plaza-plat-badge ${platCls}">${esc(pl.source_label || '歌单')}</span>
        ${badgeTxt ? `<span class="plaza-count">${esc(badgeTxt)}</span>` : ''}
        <span class="plaza-play-ov">${SVG.playLg}</span>
      </div>
      <div class="plaza-info">
        <div class="plaza-title">${esc(pl.name)}</div>
        <div class="plaza-creator">${esc(pl.creator || pl.source_label || '公开歌单')}</div>
      </div>`;
    card.onclick = () => {
      $('#importUrlInput').value = pl.url;
      if ($('#importSourceSelect')) $('#importSourceSelect').value = pl.source || 'auto';
      $('#plazaGridWrap').hidden = true;
      $('#importResultsWrap').hidden = false;
      $('#importBackPlazaBtn').hidden = false;
      if ($('#importRefreshCuratedBtn')) $('#importRefreshCuratedBtn').hidden = true;
      pushTabEntry('import', { kind: 'url', subTab: 'plaza', url: pl.url, source: pl.source || 'auto', title: pl.name, label: `歌单 · ${pl.name}` });
      runImportPlaylist(pl.url, pl.source || 'auto', true);
    };
    grid.appendChild(card);
  });
  return added;
}

async function browsePlazaPlaylists(append = false, focusPublic = false) {
  plazaLoaded = true;
  if (!append) plazaPage = 1;
  else plazaPage += 1;

  // When user searches for public playlists, collapse Curated section & smoothly jump straight to Public Playlists!
  if (!append) {
    syncPlazaSearchUI();
    const curSec = $('#plazaCuratedSec');
    const togBtn = $('#plazaToggleCuratedBtn');
    if (plazaKeyword) {
      if (curSec) curSec.hidden = true;
      if (togBtn) { togBtn.hidden = false; togBtn.textContent = '展开策展歌单'; }
    } else {
      if (curSec) curSec.hidden = false;
      if (togBtn) togBtn.hidden = true;
    }
    if (focusPublic && $('#plazaPublicHead')) {
      requestAnimationFrame(() => {
        $('#plazaPublicHead')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  const platLabels = {
    all: '全网精选', hq: '口碑精品', netease: '网易云音乐',
    qq: 'QQ 音乐', migu: '咪咕音乐', kugou: '酷狗音乐', kuwo: '酷我音乐',
    soda: '汽水 / 抖音', global: '海外全球',
  };
  const scope = plazaKeyword ? `搜索「${plazaKeyword}」` : `${platLabels[plazaPlatform] || '全网精选'} · ${plazaCategory}`;
  const loadWrap = $('#plazaLoadMoreWrap');
  const loadBtn = $('#plazaLoadMoreBtn');
  if (append && loadBtn) { loadBtn.disabled = true; loadBtn.textContent = '正在加载更多歌单…'; }
  else {
    setStatus('#importStatus', true, `正在加载 ${scope}…`);
    $('#plazaGridWrap').hidden = false;
    $('#importResultsWrap').hidden = true;
    $('#importToolbar').hidden = true;
    if ($('#plazaPublicHint')) $('#plazaPublicHint').textContent = scope;
    $('#plazaGrid').innerHTML = `<div class="loading-row" style="grid-column:1/-1"><span class="spin"></span> 正在同步公开歌单…</div>`;
    if (loadWrap) loadWrap.hidden = true;
  }
  try {
    const qs = new URLSearchParams({
      platform: plazaPlatform,
      category: plazaCategory,
      q: plazaKeyword,
      limit: '36',
      page: String(plazaPage),
    });
    const data = await fetch(`/api/plaza/browse?${qs.toString()}`).then(r => r.json());
    const list = data.playlists || [];
    const grid = $('#plazaGrid');
    if (!append && !list.length) {
      grid.innerHTML = `<div class="loading-row" style="grid-column:1/-1">当前筛选下暂未找到歌单，换个分类或关键词试试</div>`;
      setStatus('#importStatus', false, '');
      if (loadWrap) loadWrap.hidden = true;
      return;
    }
    const added = renderPlazaCards(list, grid, append);
    setStatus('#importStatus', false, `${scope} · 已展示 ${plazaShownIds.size} 张全网精选歌单`);
    if (loadWrap && loadBtn) {
      loadBtn.disabled = false;
      loadBtn.textContent = '加载更多全网公开歌单';
      loadWrap.hidden = !(data.has_more && added > 0);
    }
  } catch {
    if (loadBtn) { loadBtn.disabled = false; loadBtn.textContent = '重试加载更多'; }
    if (!append) setStatus('#importStatus', false, '歌单广场加载失败');
  }
}

if ($('#plazaLoadMoreBtn')) {
  $('#plazaLoadMoreBtn').onclick = () => browsePlazaPlaylists(true);
}

function searchPublicPlaylists(query) {
  plazaKeyword = (query || '').trim();
  browsePlazaPlaylists(false, Boolean(plazaKeyword));
}

$('#importBackPlazaBtn').onclick = () => { $('#importBackPlazaBtn').hidden = true; setImportSubTab('plaza'); };
$('#importForm').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#importBackPlazaBtn').hidden = true;
  runImportPlaylist($('#importUrlInput').value.trim(), $('#importSourceSelect').value || 'auto');
});
$('#importCancelBtn').onclick = () => {
  if (importAbortCtrl) { importAbortCtrl.abort(); importAbortCtrl = null; }
  $('#importBtn').disabled = false;
  $('#importCancelBtn').hidden = true;
  setStatus('#importStatus', false, '已取消解析');
};

function runImportPlaylist(rawInput, src = 'auto', fromNav = false) {
  if (!rawInput) { toast('请先粘贴歌单链接或分享文案'); return; }
  if (!fromNav) {
    pushTabEntry('import', { kind: 'url', subTab: importTab, url: rawInput, source: src, title: '外部歌单', label: '外部歌单导入' });
  }
  if (importAbortCtrl) { importAbortCtrl.abort(); importAbortCtrl = null; }

  activeImportId += 1;
  const myImportId = activeImportId;
  importResults = [];
  importPlaylistMeta = null;

  $('#plazaGridWrap').hidden = true;
  $('#importResultsWrap').hidden = false;
  $('#importResults').innerHTML = '';
  $('#importPlaceholder').hidden = true;
  $('#importHead').hidden = false;
  $('#importToolbar').hidden = true;
  $('#importBtn').disabled = true;
  $('#importCancelBtn').hidden = false;
  setStatus('#importStatus', true, '正在极速读取歌单曲目…');

  const ctrl = new AbortController();
  importAbortCtrl = ctrl;
  const url = `/api/playlist/parse?url=${encodeURIComponent(rawInput)}&source=${encodeURIComponent(src)}`;

  fetch(url, { headers: { Accept: 'text/event-stream' }, signal: ctrl.signal }).then(async resp => {
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: '解析失败' }));
      throw new Error(err.error || '解析失败');
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let count = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (myImportId !== activeImportId) break;
      buf += decoder.decode(value, { stream: true });
      const chunks = buf.split('\n\n');
      buf = chunks.pop();
      for (const block of chunks) {
        let ev = 'message', dataStr = '';
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) ev = line.slice(6).trim();
          else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
        }
        if (!dataStr) continue;
        const data = JSON.parse(dataStr);
        if (ev === 'start') {
          setStatus('#importStatus', true, `正在连接 ${data.label || '目标平台'}…`);
        } else if (ev === 'playlist_meta') {
          importPlaylistMeta = data;
          $('#importPlName').textContent = data.name;
          $('#importToolbar').hidden = false;
        } else if (ev === 'progress') {
          setStatus('#importStatus', true, `正在从 ${data.label} 逐首解析（已用时 ${data.elapsed}s）…`);
        } else if (ev === 'result') {
          importResults.push(data);
          const idx = importResults.length - 1;
          $('#importResults').appendChild(createTrackRow(data, {
            onPlay: () => { isRoamMode = false; startQueueFromList(importResults, idx, `import:${myImportId}`); },
          }));
          count++;
          $('#importToolbar').hidden = false;
          $('#importToolbarMeta').textContent = `${count} 首`;
          if (queueContextId === `import:${myImportId}`) { playQueue.push(data); renderQueue(); }
        } else if (ev === 'done') {
          const titleTip = data.name ? `《${data.name}》` : '';
          setStatus('#importStatus', false, `${data.label} ${titleTip} · 共 ${data.count} 首`);
          if (data.count === 0) {
            $('#importHead').hidden = true;
            $('#importPlaceholder').hidden = false;
            toast('未解析到曲目（如是私密歌单请先设为公开或配置 Cookie）');
          } else {
            toast(`已导入 ${titleTip} 共 ${data.count} 首歌曲`);
          }
        } else if (ev === 'parse_error') {
          throw new Error(data.message || '歌单解析失败');
        }
      }
    }
  }).catch(err => {
    if (err.name === 'AbortError') return;
    setStatus('#importStatus', false, '');
    $('#importHead').hidden = importResults.length === 0;
    $('#importPlaceholder').hidden = importResults.length > 0;
    toast(err.message || '歌单解析失败');
  }).finally(() => {
    if (importAbortCtrl === ctrl) importAbortCtrl = null;
    $('#importBtn').disabled = false;
    $('#importCancelBtn').hidden = true;
  });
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
  try {
    const data = await fetch('/api/downloads/local').then(r => r.json());
    localTracks = data.tracks || [];
    if (Array.isArray(data.local_keys)) {
      downloadedTrackKeys = new Set(data.local_keys.filter(Boolean));
    } else {
      downloadedTrackKeys = new Set(localTracks.map(t => t.dl_key || trackDlKey(t)).filter(Boolean));
    }
    syncNowPlayingDlBtn();
    const dupCnt = Number(data.duplicate_count || 0);
    const sizeMb = Number(data.total_size_mb || 0);
    const sizeStr = sizeMb >= 1024 ? `${(sizeMb / 1024).toFixed(2)} GB` : `${Math.round(sizeMb)} MB`;
    $('#navLocalCount').textContent = String(localTracks.length);
    const rawDir = String(data.dir || '~/.attune/downloads');
    const shortDir = data.nas_unmounted
      ? `NAS 未挂载 (${data.unmounted_volume || '临时回退默认目录'})`
      : (data.is_custom_dir ? rawDir.replace(/^\/Users\/[^/]+/, '~') : '本机默认目录');
    const metaParts = [`${localTracks.length} 首`, sizeStr, shortDir];
    if (dupCnt > 0) metaParts.push(`${dupCnt} 首重复`);
    $('#localMeta').textContent = metaParts.join(' · ');
    if ($('#prefsCurrentDlDir')) {
      $('#prefsCurrentDlDir').textContent = `当前目录：${rawDir}（${localTracks.length} 首 · ${sizeStr}）`;
    }
    if ($('#localDedupBtn')) {
      $('#localDedupBtn').textContent = dupCnt > 0 ? `查重清理 (${dupCnt})` : '查重清理';
    }
    const ul = $('#localResults');
    ul.innerHTML = '';
    $('#localHead').hidden = localTracks.length === 0;
    $('#localPlaceholder').hidden = localTracks.length > 0;
    localTracks.forEach((t, idx) => {
      ul.appendChild(createTrackRow(t, {
        mode: 'local',
        onPlay: () => { isRoamMode = false; startQueueFromList(localTracks, idx, 'local'); },
      }));
    });
  } catch {}
}

/* Custom Download Directory & NAS Library Migration Controller */
let currentStorageInfo = null;

window.__attuneOnPickedFolder = (pickedPath) => {
  if (pickedPath && $('#storageTargetInput')) {
    $('#storageTargetInput').value = pickedPath;
    $$('#storageCandChips .storage-cand-chip').forEach(c => c.classList.toggle('active', c.dataset.path === pickedPath));
  }
};

async function openStorageDirModal() {
  const modal = $('#storageDirModal');
  if (!modal) return;
  if ($('#storageMigProgBox')) $('#storageMigProgBox').hidden = true;
  modal.hidden = false;
  try {
    const info = await fetch('/api/downloads/dir').then(r => r.json());
    currentStorageInfo = info;
    if ($('#storageCurPathTxt')) $('#storageCurPathTxt').textContent = info.dir || info.default_dir;
    if ($('#storageDiskInfoTxt')) {
      const sz = info.total_size_mb >= 1024 ? `${(info.total_size_mb / 1024).toFixed(2)} GB` : `${Math.round(info.total_size_mb || 0)} MB`;
      $('#storageDiskInfoTxt').textContent = `${info.track_count || 0} 首 (${sz}) · 磁盘可用 ${info.free_gb || 0} GB`;
    }
    if ($('#storageTargetInput')) $('#storageTargetInput').value = info.configured_dir || info.dir || '';
    const warn = $('#storageNasWarn');
    if (warn) {
      if (info.nas_unmounted) {
        warn.hidden = false;
        warn.textContent = `提示：你之前配置的存储卷 ${info.unmounted_volume || info.configured_dir} 当前未挂载，已在访达挂载 NAS 后点击「重新扫描」即可恢复读取。`;
      } else {
        warn.hidden = true;
      }
    }
    const chipsBox = $('#storageCandChips');
    if (chipsBox) {
      chipsBox.innerHTML = (info.candidates || []).map(c => `
        <button type="button" class="storage-cand-chip${c.kind === 'nas' ? ' is-nas' : ''}${c.path === (info.configured_dir || info.dir) ? ' active' : ''}" data-path="${esc(c.path)}">
          <span>${esc(c.label)}</span>
        </button>`).join('');
      chipsBox.querySelectorAll('.storage-cand-chip').forEach(btn => {
        btn.onclick = () => {
          $('#storageTargetInput').value = btn.dataset.path;
          chipsBox.querySelectorAll('.storage-cand-chip').forEach(x => x.classList.toggle('active', x === btn));
        };
      });
    }
  } catch {
    toast('读取存储目录信息失败');
  }
}

if ($('#localDirBadge')) $('#localDirBadge').onclick = openStorageDirModal;
if ($('#localStorageCfgBtn')) $('#localStorageCfgBtn').onclick = openStorageDirModal;
if ($('#prefsChangeDirBtn')) $('#prefsChangeDirBtn').onclick = openStorageDirModal;
if ($('#storageModalClose')) $('#storageModalClose').onclick = () => { $('#storageDirModal').hidden = true; };
if ($('#storageCancelBtn')) $('#storageCancelBtn').onclick = () => { $('#storageDirModal').hidden = true; };
if ($('#storageDirModal')) {
  $('#storageDirModal').addEventListener('click', (e) => { if (e.target.id === 'storageDirModal') $('#storageDirModal').hidden = true; });
}
$$('#storageMigModes .storage-mig-opt').forEach(lbl => {
  lbl.onclick = () => {
    $$('#storageMigModes .storage-mig-opt').forEach(x => x.classList.remove('active'));
    lbl.classList.add('active');
    const r = lbl.querySelector('input[type="radio"]');
    if (r) r.checked = true;
  };
});
if ($('#storageBrowseBtn')) {
  $('#storageBrowseBtn').onclick = async () => {
    const curDir = ($('#storageTargetInput') && $('#storageTargetInput').value.trim()) || (currentStorageInfo && currentStorageInfo.dir) || '';
    if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.attune) {
      postNative({ type: 'pickDownloadFolder', currentDir: curDir });
      return;
    }
    try {
      const res = await fetch('/api/downloads/dir/pick', { method: 'POST' }).then(r => r.json());
      if (res && res.ok && res.dir) {
        window.__attuneOnPickedFolder(res.dir);
      } else if (res && res.error) {
        toast(res.error);
      }
    } catch {
      toast('请在输入框中直接填入目标目录或 NAS 路径');
    }
  };
}
if ($('#storageResetDefaultBtn')) {
  $('#storageResetDefaultBtn').onclick = () => {
    if (currentStorageInfo && currentStorageInfo.default_dir && $('#storageTargetInput')) {
      $('#storageTargetInput').value = currentStorageInfo.default_dir;
      toast('已填入默认目录，点击「应用并执行」即可生效或迁回');
    }
  };
}
if ($('#storageApplyBtn')) {
  $('#storageApplyBtn').onclick = async () => {
    const targetDir = ($('#storageTargetInput') && $('#storageTargetInput').value || '').trim();
    if (!targetDir) { toast('请先选择或填写目标存储目录'); return; }
    const checkedRadio = document.querySelector('input[name="storageMigMode"]:checked');
    const migrateMode = checkedRadio ? checkedRadio.value : 'move';
    const btn = $('#storageApplyBtn');
    const progBox = $('#storageMigProgBox');
    const progTxt = $('#storageMigProgTxt');
    const progPct = $('#storageMigProgPct');
    const progFill = $('#storageMigProgFill');
    btn.disabled = true;
    const origTxt = btn.textContent;
    btn.textContent = migrateMode === 'none' ? '正在切换目录…' : '正在迁移并校验曲库…';
    let migPoll = null;
    if (migrateMode !== 'none' && progBox) {
      progBox.hidden = false;
      if (progTxt) progTxt.textContent = '正在扫描曲库并准备迁移…';
      if (progPct) progPct.textContent = '0%';
      if (progFill) progFill.style.width = '4%';
      migPoll = setInterval(async () => {
        try {
          const p = await fetch('/api/downloads/migrate-progress').then(r => r.json());
          if (p && p.total > 0) {
            const pct = Math.max(4, Math.min(100, Number(p.percent || 0)));
            if (progFill) progFill.style.width = `${pct}%`;
            if (progPct) progPct.textContent = `${pct}%`;
            if (progTxt) progTxt.textContent = `已搬移 ${p.done}/${p.total} 个文件（${p.mb || 0} MB）${p.current ? ' · ' + p.current : ''}`;
          }
        } catch {}
      }, 240);
    }
    try {
      const res = await fetch('/api/downloads/dir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dir: targetDir, migrate_mode: migrateMode }),
      }).then(r => r.json());
      if (!res || !res.ok) {
        toast((res && res.error) || '切换存储目录失败');
        return;
      }
      if (progFill) progFill.style.width = '100%';
      if (progPct) progPct.textContent = '100%';
      $('#storageDirModal').hidden = true;
      await loadLocalLibrary();
      loadStats();
      const migTip = res.migrated_count > 0
        ? `已安全${migrateMode === 'copy' ? '复制' : '迁移'} ${res.migrated_count} 个文件（${res.migrated_mb} MB）`
        : `共识别 ${res.track_count} 首离线曲目`;
      toast(`存储位置已更新为 ${res.dir} · ${migTip}`);
    } catch {
      toast('存储目录迁移请求失败，请检查 NAS 连接或磁盘权限');
    } finally {
      if (migPoll) clearInterval(migPoll);
      if (progBox) progBox.hidden = true;
      btn.disabled = false;
      btn.textContent = origTxt;
    }
  };
}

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

async function revealInFinder(localPath = '') {
  try {
    const res = await fetch('/api/downloads/reveal', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ local_path: localPath }),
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
    heroIcon.innerHTML = `<div class="pl-mosaic">${covers.slice(0, 4).map(u => `<img src="/api/cover-url?u=${encodeURIComponent(u)}" loading="lazy">`).join('')}</div>`;
  } else if (covers.length >= 1) {
    heroIcon.innerHTML = `<img src="/api/cover-url?u=${encodeURIComponent(covers[0])}" style="width:100%;height:100%;object-fit:cover">`;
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
  const ts = chartPlatformFilter === 'all'
    ? (chartsData?.top50 || [])
    : ((chartsData?.platform_lists || {})[chartPlatformFilter] || []);
  enterBatchMode({ view: 'charts', listEl: $('#chartsResults'), headEl: $('#chartsHead'), tracks: ts, btnEl: $('#chartsSelectBtn') });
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
  let u = String(t.cover_url || '');
  if (u.startsWith('/api/') || u.startsWith('/static/')) return u;
  if (u) {
    if (t.token) return `/api/cover/${t.token}`;
    if (u.includes('music.126.net')) u = u.replace(/\?param=\d+y\d+/i, '') + '?param=500y500';
    return `/api/cover-url?u=${encodeURIComponent(u)}`;
  }
  if (t.song_name) {
    return `/api/cover/lookup?song=${encodeURIComponent(t.song_name)}&artist=${encodeURIComponent(t.singers || '')}`;
  }
  return '';
}

function cleanPlatformShort(t) {
  if (!t) return '';
  if (t.is_local) return '本地';
  const byId = {
    QQMusicClient: 'QQ音乐',
    NeteaseMusicClient: '网易云',
    KugouMusicClient: '酷狗',
    KuwoMusicClient: '酷我',
    SodaMusicClient: '汽水',
    BodianMusicClient: '波点',
    MiguMusicClient: '咪咕',
    QianqianMusicClient: '千千',
    DeezerMusicClient: 'Deezer',
    AudiusMusicClient: 'Audius',
  }[t.source_id];
  if (byId && (!String(t.track_id || '').startsWith('chart:') || t.token)) return byId;
  const raw = String(t.source || t.source_label || '').replace(/MusicClient$/i, '').trim();
  if (!raw || /平台热榜|#\d+|今日漫游/.test(raw)) return t.token ? (byId || '多源优选') : '智能优选';
  return raw.split('·')[0].trim();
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
    <div class="r-cover" title="单击播放 · 双击进入全屏沉浸播放">
      ${cover}
      <span class="cov-play">${SVG.play}</span>
      <span class="eq"><i></i><i></i><i></i></span>
    </div>`;

  const cleanTitleDisp = stripSiteWm(t.song_name);
  const cleanSingerDisp = stripSiteWm(t.singers);
  const titleHtml = `
    <div class="r-title">
      <div class="name">${esc(cleanTitleDisp)}</div>
      <button type="button" class="artist-link" title="搜索 ${esc(primaryArtist)}">${esc(cleanSingerDisp)}</button>
    </div>`;

  const dlIcon = isDlAlready ? SVG.check : SVG.download;
  const dlTitle = isDlAlready ? '已下载到本地曲库' : '下载到本地';
  const actionsHtml = mode === 'local'
    ? `<div class="r-act">
         <button class="row-icon-btn a-del-local" title="删除本地文件">${SVG.trash}</button>
         <button class="row-icon-btn a-more" title="更多操作">${SVG.more}</button>
       </div>`
    : (mode === 'daily'
      ? `<div class="r-act">
           <button class="row-icon-btn a-fav ${isFav ? 'on' : ''}" data-tid="${esc(t.track_id)}" title="喜欢">${SVG.heart}</button>
           <button class="row-icon-btn a-dl ${isDlAlready ? 'done' : ''}" title="${dlTitle}">${dlIcon}</button>
           <button class="row-icon-btn a-dislike" title="不感兴趣（减少类似推荐）">${SVG.dislike}</button>
           <button class="row-icon-btn a-more" title="更多操作（右键也可打开）">${SVG.more}</button>
         </div>`
      : `<div class="r-act">
           <button class="row-icon-btn a-fav ${isFav ? 'on' : ''}" data-tid="${esc(t.track_id)}" title="喜欢">${SVG.heart}</button>
           <button class="row-icon-btn a-dl ${isDlAlready ? 'done' : ''}" title="${dlTitle}">${dlIcon}</button>
           <button class="row-icon-btn a-more" title="更多操作（右键也可打开）">${SVG.more}</button>
         </div>`);

  if (mode === 'chart') {
    const rankCls = t.rank === 1 ? 'top1' : (t.rank === 2 ? 'top2' : (t.rank === 3 ? 'top3' : ''));
    const badges = (t.platforms || []).slice(0, 4).map(p =>
      `<span class="plat-badge ${p.soaring ? 'soar' : (t.platform_count >= 2 ? 'multi' : '')}">${esc(p.label)}<b class="pb-rank">#${p.rank}</b></span>`
    ).join('');
    li.innerHTML = `
      <div class="r-rank ${rankCls}">${t.rank}</div>
      ${coverHtml}
      ${titleHtml}
      <div class="r-album plat-badges" title="${esc(t.source_label)}">${badges}</div>
      <div class="r-dur">${esc(durDisp)}</div>
      ${actionsHtml}`;
  } else if (mode === 'daily') {
    const reasonTxt = (t.recommend_reason || '').trim();
    const cleanMeta = albumDisp && albumDisp !== '单曲' ? albumDisp : (t.source_label || '精选单曲');
    const platShort = cleanPlatformShort(t);
    li.innerHTML = `
      ${coverHtml}
      ${titleHtml}
      <div class="r-album" title="${esc(reasonTxt ? `${reasonTxt} · ${cleanMeta}` : cleanMeta)}">${reasonTxt ? `<span class="reason-pill">${esc(reasonTxt)}</span>` : esc(cleanMeta)}</div>
      <div class="r-dur">${esc(durDisp)}</div>
      <div class="r-src">
        ${platShort ? `<span class="tag src-plat">${esc(platShort.replace(/音乐$/, ''))}</span>` : ''}
        ${t.lossless ? `<span class="tag lossless" title="${esc(srcHoverTip)}">无损</span>` : ''}
      </div>
      ${actionsHtml}`;
  } else {
    const platShort = cleanPlatformShort(t);
    const platChip = (platShort && mode !== 'local')
      ? `<span class="tag src-plat">${esc(platShort.replace(/音乐$/, ''))}</span>`
      : '';
    const srcCell = mode === 'local'
      ? `<span class="tag ${t.lossless ? 'lossless' : ''}">${esc((t.ext || '').toUpperCase())}</span>${t.source && t.source !== '本地' ? `<span class="tag src-plat">${esc(t.source)}</span>` : ''}`
      : `${platChip}${isDlAlready ? `<span class="tag downloaded" title="已在本地曲库">已下载</span>` : (t.lossless ? `<span class="tag lossless" title="${esc(srcHoverTip)}">无损</span>` : '')}`;
    li.innerHTML = `
      ${coverHtml}
      ${titleHtml}
      <div class="r-album" title="${esc(albumDisp)}">${esc(albumDisp)}</div>
      <div class="r-dur">${esc(durDisp)}</div>
      <div class="r-src" title="${esc(srcHoverTip)}">${srcCell}</div>
      ${actionsHtml}`;
  }

  const rCoverEl = li.querySelector('.r-cover');
  rCoverEl.onclick = (e) => {
    e.stopPropagation();
    if (batchCtx && li.parentElement === batchCtx.listEl) {
      const idx = [...batchCtx.listEl.children].indexOf(li);
      toggleBatchRowIdx(idx, e.shiftKey);
      return;
    }
    if (e.detail >= 2) return;
    opts.onPlay && opts.onPlay();
  };
  rCoverEl.ondblclick = (e) => {
    e.stopPropagation();
    if (batchCtx && li.parentElement === batchCtx.listEl) return;
    const cur = currentTrack();
    if (!cur || cur.track_id !== t.track_id) {
      opts.onPlay && opts.onPlay();
    }
    openImmersive();
  };
  li.addEventListener('click', (e) => {
    if (!batchCtx || li.parentElement !== batchCtx.listEl) return;
    if (e.target.closest('button')) return;
    const idx = [...batchCtx.listEl.children].indexOf(li);
    toggleBatchRowIdx(idx, e.shiftKey);
  });
  const nameEl = li.querySelector('.r-title .name');
  if (nameEl) {
    nameEl.title = '单击立即播放';
    nameEl.onclick = (e) => {
      if (batchCtx && li.parentElement === batchCtx.listEl) return;
      e.stopPropagation();
      if (e.detail >= 2) return;
      opts.onPlay && opts.onPlay();
    };
  }
  li.querySelector('.artist-link').onclick = (e) => {
    e.stopPropagation();
    if (primaryArtist && primaryArtist !== '未知艺人' && primaryArtist !== '本地音乐') quickSearchKeyword(primaryArtist);
  };
  const favBtn = li.querySelector('.a-fav');
  if (favBtn) favBtn.onclick = (e) => { e.stopPropagation(); toggleFavorite(t); };
  const dlBtn = li.querySelector('.a-dl');
  if (dlBtn) dlBtn.onclick = (e) => { e.stopPropagation(); requestSingleDownload(t, dlBtn); };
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
  li.ondblclick = () => {
    if (batchCtx && li.parentElement === batchCtx.listEl) return;
    const cur = currentTrack();
    if (cur && cur.track_id === t.track_id && (Date.now() - playTrackStartedAt < 750)) return;
    opts.onPlay && opts.onPlay();
  };
  return li;
}

/* ------------------------------------------------------------------ */
/* Independent Multi-Column Right Panels (Lyrics + Comments + Utility) */
/* Both Lyrics & Comments can stay open side-by-side simultaneously!   */
/* ------------------------------------------------------------------ */
function syncDockColumnsUI() {
  const openCount = Number(openCols.lyrics) + Number(openCols.comments) + Number(openCols.utility);
  const isSingleLyrics = openCols.lyrics && !openCols.comments && !openCols.utility;
  dockOpen = openCount > 0;

  const wrap = $('#sideDock');
  if (wrap) {
    wrap.classList.toggle('has-open', openCount > 0);
    wrap.classList.toggle('single-lyrics', isSingleLyrics);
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
  if (openCols.comments) {
    if (activeCommentPlatform === 'mine') loadAllMyCommentsJournal();
    else if (currentTrack()) loadCommentsForTrack(currentTrack());
  }
}

/* ---------- Draggable Left Sidebar & Right Lyrics/Comments Resizers ---------- */
(function initSplitResizers() {
  const root = document.documentElement.style;
  // One-time v2.3.1 migration: reset oversized v2.3.0 wide single-lyrics width to sleek default!
  if (!localStorage.getItem('attune_dock_w_v231')) {
    const oldW = Number(localStorage.getItem('attune_dock_single_w') || 0);
    if (oldW > 420) localStorage.removeItem('attune_dock_single_w');
    localStorage.setItem('attune_dock_w_v231', '1');
  }
  const savedSb = Number(localStorage.getItem('attune_sidebar_w') || 0);
  if (savedSb >= 176 && savedSb <= 320) root.setProperty('--sidebar-w', `${savedSb}px`);
  const savedSingle = Number(localStorage.getItem('attune_dock_single_w') || 0);
  if (savedSingle >= 268 && savedSingle <= 520) root.setProperty('--dock-single-w', `${savedSingle}px`);
  const savedMulti = Number(localStorage.getItem('attune_dock_multi_w') || 0);
  if (savedMulti >= 220 && savedMulti <= 400) root.setProperty('--dock-multi-w', `${savedMulti}px`);

  const sbHandle = $('#sidebarResizer');
  if (sbHandle) {
    sbHandle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      sbHandle.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      const onMove = (ev) => {
        const w = Math.max(176, Math.min(320, Math.round(ev.clientX)));
        root.setProperty('--sidebar-w', `${w}px`);
        localStorage.setItem('attune_sidebar_w', String(w));
      };
      const onUp = () => {
        sbHandle.classList.remove('dragging');
        document.body.style.cursor = '';
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }

  const dkHandle = $('#dockResizer');
  if (dkHandle) {
    dkHandle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const wrap = $('#sideDock');
      if (!wrap) return;
      dkHandle.classList.add('dragging');
      wrap.classList.add('resizing');
      document.body.style.cursor = 'col-resize';
      const openCount = Number(openCols.lyrics) + Number(openCols.comments) + Number(openCols.utility);
      const isSingleLyrics = openCols.lyrics && openCount === 1;
      const onMove = (ev) => {
        const totalRight = Math.max(250, window.innerWidth - ev.clientX - 18);
        if (isSingleLyrics) {
          const w = Math.max(268, Math.min(Math.min(520, window.innerWidth - 520), Math.round(totalRight)));
          root.setProperty('--dock-single-w', `${w}px`);
          localStorage.setItem('attune_dock_single_w', String(w));
        } else if (openCount >= 2) {
          const per = Math.max(220, Math.min(400, Math.round((totalRight - (openCount - 1) * 10) / openCount)));
          root.setProperty('--dock-multi-w', `${per}px`);
          localStorage.setItem('attune_dock_multi_w', String(per));
        } else {
          const w = Math.max(250, Math.min(480, Math.round(totalRight)));
          root.setProperty('--dock-col-w', `${w}px`);
        }
      };
      const onUp = () => {
        dkHandle.classList.remove('dragging');
        wrap.classList.remove('resizing');
        document.body.style.cursor = '';
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }
})();

if ($('#lrcToolsBtn')) {
  $('#lrcToolsBtn').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#lrcToolsPop');
    if (!pop) return;
    const wasOpen = !pop.hidden;
    closeAllMenus();
    if (!wasOpen) pop.hidden = false;
  };
}
if ($('#lrcToolsPop')) $('#lrcToolsPop').addEventListener('click', (e) => e.stopPropagation());
// Right-Side Lyrics Panel Resizable Font Size (A- / A+)
let sideLrcFontSize = Number(localStorage.getItem('attune_side_lrc_size') || 14.5);
function applySideLrcFontSize(notify = false) {
  sideLrcFontSize = Math.max(12, Math.min(22, Math.round(sideLrcFontSize * 2) / 2));
  document.documentElement.style.setProperty('--side-lrc-size', `${sideLrcFontSize}px`);
  localStorage.setItem('attune_side_lrc_size', String(sideLrcFontSize));
  if (notify) toast(`侧栏歌词字号：${sideLrcFontSize}px`);
}
applySideLrcFontSize(false);
if ($('#sideLrcFontDown')) $('#sideLrcFontDown').onclick = () => { sideLrcFontSize -= 1; applySideLrcFontSize(true); };
if ($('#sideLrcFontUp')) $('#sideLrcFontUp').onclick = () => { sideLrcFontSize += 1; applySideLrcFontSize(true); };
if ($('#lyricOffsetReset')) {
  $('#lyricOffsetReset').onclick = () => {
    lyricOffset = 0;
    const cur = currentTrack();
    if (cur) saveLyricOffset(cur, 0);
    syncLyric(getRealPlaybackTime(), true);
    toast('歌词时间轴偏移已重置为 0.0s');
  };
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
if ($('#commentsToggle')) {
  $('#commentsToggle').onclick = () => {
    // Daily default: opening Hot Comments from bottom bar always shows online netizens' comments!
    if (!openCols.comments) activeCommentPlatform = 'all';
    toggleDockCol('comments');
  };
}
if ($('#navMyComments')) {
  $('#navMyComments').onclick = () => {
    // Toggle off cleanly when clicking left-sidebar "我的评论" a second time!
    if (openCols.comments && activeCommentPlatform === 'mine') {
      openCols.comments = false;
      syncDockColumnsUI();
      updateCommentPlatformTabs();
      return;
    }
    openMyCommentsJournal();
  };
}
$('#queueToggle').onclick = () => toggleDockCol('queue');

let activeCommentsTrack = null;
let activeCommentsData = null;
let activeCommentPlatform = 'all';
let likedCommentIds = new Set();
let myCommentsJournalItems = [];
let myCommentsTotalCount = 0;
let mineScopeFilter = 'all';
let mineSearchKeyword = '';

function syncMyCommentsCountUI(cnt) {
  myCommentsTotalCount = Math.max(0, Number(cnt) || 0);
  if ($('#navMyCommentsCount')) $('#navMyCommentsCount').textContent = String(myCommentsTotalCount);
  if ($('#cmtTabMine')) {
    $('#cmtTabMine').textContent = myCommentsTotalCount > 0 ? `我的评论 ${myCommentsTotalCount}` : '我的评论';
  }
}

function fmtLikeNum(n) {
  const num = Number(n || 0);
  return num >= 10000 ? `${(num / 10000).toFixed(1)}万` : String(num);
}

function updateCommentPlatformTabs() {
  const isMine = activeCommentPlatform === 'mine';
  if ($('#commentsColTitle')) {
    $('#commentsColTitle').textContent = isMine ? '我的评论 · 听歌随笔' : '热评';
  }
  if ($('#mineFilterBar')) {
    $('#mineFilterBar').hidden = !isMine;
  }
  const plats = (activeCommentsData && activeCommentsData.platforms) || [];
  const byId = Object.fromEntries(plats.map(p => [p.id, p]));
  $$('#cmtPlatTabs [data-cplat]').forEach(btn => {
    const pid = btn.dataset.cplat;
    btn.classList.toggle('active', pid === activeCommentPlatform);
    if (pid === 'all') {
      btn.textContent = '全网热评';
    } else if (pid === 'mine') {
      btn.textContent = myCommentsTotalCount > 0 ? `我的评论 ${myCommentsTotalCount}` : '我的评论';
    } else if (byId[pid]) {
      const cnt = Number(byId[pid].hot_count || 0);
      btn.textContent = cnt > 0 ? `${byId[pid].label.replace(/音乐$/, '')} ${cnt}` : byId[pid].label.replace(/音乐$/, '');
    }
  });
  if ($('#navMyComments')) {
    $('#navMyComments').classList.toggle('active', Boolean(openCols.comments && isMine));
  }
}

function jumpAndPlayMyCommentSong(item) {
  if (!item || !item.song_name) return;
  const targetKey = trackDlKey({ song_name: item.song_name, singers: item.singers });
  // 1. If already in current playQueue, jump straight to that index!
  const qHit = playQueue.findIndex(t => (targetKey && trackDlKey(t) === targetKey) || (item.track_id && t.track_id === item.track_id));
  if (qHit >= 0) {
    consecutiveErrors = 0;
    playAtIndex(qHit);
    toast(`正在重温《${stripSiteWm(item.song_name)}》`);
    return;
  }
  // 2. Use enriched playable_track snapshot from backend (auto-prefers offline local file or exact platform ID!)
  const rawTr = item.playable_track || {
    track_id: item.track_id || `mycmt:${item.id}`,
    song_name: item.song_name,
    singers: item.singers || '',
    album: item.album || '',
    cover_url: item.cover_url || '',
    source_id: item.source_id || '',
    identifier: item.identifier || '',
    local_path: item.local_path || '',
    is_local: Boolean(item.is_local && item.local_path),
    duration: item.duration || '',
    duration_sec: Number(item.duration_sec || 0),
  };
  isRoamMode = false;
  startQueueFromList([normalizeTrackMeta(rawTr)], 0, 'my_comments');
  toast(`已跳转播放《${stripSiteWm(item.song_name)}》`);
}

function renderMyCommentsJournal() {
  const box = $('#commentsList');
  if (!box) return;
  updateCommentPlatformTabs();
  const cur = currentTrack();
  const curKey = cur ? trackDlKey(cur) : '';
  let visible = myCommentsJournalItems;
  if (mineScopeFilter === 'current' && curKey) {
    visible = visible.filter(c => trackDlKey({ song_name: c.song_name, singers: c.singers }) === curKey);
  }
  if (mineSearchKeyword) {
    const kw = mineSearchKeyword.toLowerCase();
    visible = visible.filter(c =>
      `${c.song_name || ''} ${c.singers || ''} ${c.content || ''} ${c.time_str || ''}`.toLowerCase().includes(kw)
    );
  }
  $('#commentsMeta').textContent = mineScopeFilter === 'current' && cur
    ? `《${stripSiteWm(cur.song_name)}》随笔 · ${visible.length} 条`
    : `听歌随笔时光轴 · 共 ${myCommentsJournalItems.length} 条（点击卡片即刻回听）`;

  if (!visible.length) {
    box.innerHTML = myCommentsJournalItems.length
      ? `<div class="dl-empty">当前筛选下暂无随笔，可切换「全部随笔」查看全部记录。</div>`
      : `<div class="dl-empty">还没有写下过个人听歌随笔。<br>听歌时在下方写下感悟（或点「摘词」引用当前歌词），将自动记录评论时间与听歌时刻，点击即可随时回到那首歌。</div>`;
    return;
  }

  box.innerHTML = visible.map((c) => {
    const origIdx = myCommentsJournalItems.indexOf(c);
    const cid = String(c.id || '');
    const cKey = trackDlKey({ song_name: c.song_name, singers: c.singers });
    const isNowPlaying = Boolean(curKey && cKey && curKey === cKey);
    const cov = coverSrcFor(c.playable_track || c) || '/static/assets/icons/attune_zen_ink.png';
    const commentTime = c.time_str || '';
    const listenSummary = c.listen_summary || (c.listen_started_str ? `${c.listen_started_str} 听歌时记录` : commentTime);
    return `
      <article class="comment-card is-mine mine-journal-card" data-mine-idx="${origIdx}" data-cid="${esc(cid)}" title="点击跳转到《${esc(c.song_name)}》并立即播放">
        <div class="mine-song-bar">
          <img class="mine-song-cov" src="${esc(cov)}" alt="" loading="lazy" onerror="this.src='/static/assets/icons/attune_zen_ink.png'">
          <div class="mine-song-txt">
            <div class="mine-song-title">《${esc(stripSiteWm(c.song_name))}》</div>
            <div class="mine-song-artist">${esc(stripSiteWm(c.singers || '未知艺人'))}${c.album && c.album !== '单曲' ? ' · ' + esc(c.album) : ''}</div>
          </div>
          <span class="mine-jump-pill${isNowPlaying ? ' is-playing' : ''}">
            ${isNowPlaying ? '正在播放' : '回听此曲'}
          </span>
          <button type="button" class="cmt-del-btn" data-del-cid="${esc(cid)}" title="删除这条随笔">
            <svg class="sf" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="cmt-body">${esc(c.content)}</div>
        <div class="mine-time-foot">
          <div class="mine-time-row">
            <svg class="sf" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>
            <span>评论时间：${esc(commentTime)}</span>
          </div>
          <div class="mine-time-row">
            <svg class="sf" viewBox="0 0 24 24"><path d="M9 18V6l12-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
            <span>听歌时刻：${esc(listenSummary)}</span>
          </div>
        </div>
      </article>`;
  }).join('');

  box.querySelectorAll('.mine-journal-card').forEach(card => {
    card.onclick = (e) => {
      if (e.target.closest('[data-del-cid]')) return;
      const item = myCommentsJournalItems[Number(card.dataset.mineIdx)];
      if (item) jumpAndPlayMyCommentSong(item);
    };
  });
  box.querySelectorAll('[data-del-cid]').forEach(btn => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const cid = btn.dataset.delCid;
      try {
        const res = await fetch(`/api/comments/user/${encodeURIComponent(cid)}`, { method: 'DELETE' }).then(r => r.json());
        if (res.ok) {
          myCommentsJournalItems = myCommentsJournalItems.filter(x => x.id !== cid);
          if (activeCommentsData) {
            activeCommentsData.user_comments = (activeCommentsData.user_comments || []).filter(x => x.id !== cid);
          }
          syncMyCommentsCountUI(typeof res.total_mine_count === 'number' ? res.total_mine_count : myCommentsJournalItems.length);
          renderMyCommentsJournal();
          toast('已删除该条我的评论');
        }
      } catch {}
    };
  });
}

async function loadAllMyCommentsJournal() {
  const box = $('#commentsList');
  activeCommentPlatform = 'mine';
  updateCommentPlatformTabs();
  if (box && !myCommentsJournalItems.length) {
    box.innerHTML = `<div class="loading-row"><span class="spin"></span> 正在读取我的评论与听歌时刻记录…</div>`;
  }
  try {
    const d = await fetch('/api/comments/user/all').then(r => r.json());
    if (d && d.ok) {
      myCommentsJournalItems = Array.isArray(d.items) ? d.items : [];
      syncMyCommentsCountUI(myCommentsJournalItems.length);
    }
  } catch {}
  if (activeCommentPlatform === 'mine') {
    renderMyCommentsJournal();
  }
}

function openMyCommentsJournal() {
  activeCommentPlatform = 'mine';
  if (!openCols.comments) {
    openCols.comments = true;
    syncDockColumnsUI();
  } else {
    loadAllMyCommentsJournal();
  }
}

function renderActiveComments() {
  const box = $('#commentsList');
  if (!box) return;
  if (activeCommentPlatform === 'mine') {
    renderMyCommentsJournal();
    return;
  }
  const data = activeCommentsData;
  updateCommentPlatformTabs();
  if (!data) {
    box.innerHTML = `<div class="dl-empty">播放任意歌曲即可查看全网网友热评，或点击右上「我的评论」回看你的听歌记录</div>`;
    return;
  }
  // Strict Daily Separation: online tabs ('all' / 'netease' / 'qq' / 'kugou') ONLY display online netizens' comments!
  let hot = [];
  let latest = [];
  if (activeCommentPlatform === 'all') {
    hot = data.hot_comments || [];
    latest = data.latest_comments || [];
    $('#commentsMeta').textContent = `${data.platform || '全网热评'} · 共 ${(data.total || 0).toLocaleString()} 条`;
  } else {
    const bucket = (data.by_platform && data.by_platform[activeCommentPlatform]) || {};
    hot = bucket.hot_comments || [];
    latest = bucket.latest_comments || [];
    const lbl = bucket.platform_label || activeCommentPlatform;
    $('#commentsMeta').textContent = `${lbl} · 共 ${(bucket.total || 0).toLocaleString()} 条`;
  }

  const renderCard = (c, showPlatformBadge) => {
    const cid = String(c.id || '');
    const isLiked = likedCommentIds.has(cid);
    const displayLikes = Number(c.liked_count || 0) + (isLiked ? 1 : 0);
    const platId = c.platform_id || 'netease';
    const platLabel = c.platform_label || '热评';
    const badgeHtml = showPlatformBadge
      ? `<span class="cmt-plat-badge plat-${esc(platId)}">${esc(platLabel)}</span>`
      : '';
    return `
      <article class="comment-card" data-cid="${esc(cid)}">
        <div class="cmt-head">
          ${c.avatar ? `<img class="cmt-avatar" src="/api/cover-url?u=${encodeURIComponent(c.avatar)}" loading="lazy">` : `<div class="cmt-avatar">${esc((c.user || '听').slice(0, 1))}</div>`}
          <div class="cmt-user-meta">
            <div class="cmt-user-row">
              <div class="cmt-user">${esc(c.user)}</div>
              ${badgeHtml}
            </div>
            <div class="cmt-time">${esc(c.time_str || '')}${c.location ? ' · ' + esc(c.location) : ''}</div>
          </div>
          <button type="button" class="cmt-like-btn${isLiked ? ' liked' : ''}" data-like-cid="${esc(cid)}" data-base-likes="${Number(c.liked_count || 0)}" title="${isLiked ? '取消赞' : '赞这条评论'}">
            ${SVG.heart}<span>${fmtLikeNum(displayLikes)}</span>
          </button>
        </div>
        <div class="cmt-body">${esc(c.content)}</div>
        ${c.replied ? `<div class="cmt-reply">@${esc(c.replied.user)}：${esc(c.replied.content)}</div>` : ''}
      </article>`;
  };

  let html = '';
  if (hot.length) {
    const title = activeCommentPlatform === 'all' ? `全网高赞热评 (${hot.length})` : `平台精选热评 (${hot.length})`;
    html += `<div class="cmt-section-label"><span>${title}</span></div>` + hot.map(c => renderCard(c, activeCommentPlatform === 'all')).join('');
  }
  if (latest.length) {
    html += `<div class="cmt-section-label" style="margin-top:6px"><span>最新评论 (${latest.length})</span></div>` + latest.map(c => renderCard(c, activeCommentPlatform === 'all')).join('');
  }
  if (!html) {
    html = `<div class="dl-empty">${esc(activeCommentPlatform === 'all' ? (data.message || '暂未匹配到该曲目网友热评') : '该平台暂未匹配到评论，可切换「全网热评」查看其他平台')}</div>`;
  }
  box.innerHTML = html;

  box.querySelectorAll('[data-like-cid]').forEach(btn => {
    btn.onclick = async () => {
      const cid = btn.dataset.likeCid;
      const base = Number(btn.dataset.baseLikes || 0);
      const willLike = !likedCommentIds.has(cid);
      if (willLike) likedCommentIds.add(cid);
      else likedCommentIds.delete(cid);
      btn.classList.toggle('liked', willLike);
      const span = btn.querySelector('span');
      if (span) span.textContent = fmtLikeNum(base + (willLike ? 1 : 0));
      try {
        await fetch('/api/comments/like', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ comment_id: cid }),
        });
      } catch {}
    };
  });
}

$$('#cmtPlatTabs [data-cplat]').forEach(btn => {
  btn.onclick = () => {
    const targetPlat = btn.dataset.cplat || 'all';
    // Clicking "我的评论" tab a second time toggles smoothly back to online Hot Comments!
    if (targetPlat === 'mine' && activeCommentPlatform === 'mine') {
      activeCommentPlatform = 'all';
      if ($('#navMyComments')) $('#navMyComments').classList.remove('active');
      if (!activeCommentsData && currentTrack()) loadCommentsForTrack(currentTrack(), true);
      else renderActiveComments();
      return;
    }
    activeCommentPlatform = targetPlat;
    if (targetPlat === 'mine') {
      loadAllMyCommentsJournal();
    } else {
      if ($('#navMyComments')) $('#navMyComments').classList.remove('active');
      if (!activeCommentsData && currentTrack()) loadCommentsForTrack(currentTrack(), true);
      else renderActiveComments();
    }
  };
});
$$('#mineScopeTabs [data-mscope]').forEach(btn => {
  btn.onclick = () => {
    mineScopeFilter = btn.dataset.mscope || 'all';
    $$('#mineScopeTabs [data-mscope]').forEach(b => b.classList.toggle('active', b === btn));
    renderMyCommentsJournal();
  };
});
if ($('#mineSearchInput')) {
  $('#mineSearchInput').addEventListener('input', () => {
    mineSearchKeyword = $('#mineSearchInput').value.trim();
    renderMyCommentsJournal();
  });
}
if ($('#cmtQuoteLyricBtn')) {
  $('#cmtQuoteLyricBtn').onclick = () => {
    const inp = $('#cmtComposerInput');
    if (!inp) return;
    const curLrcEl = document.querySelector('#lyricsScroll .lrc-line.active .lrc-main')
      || document.querySelector('#lyricsScroll .lrc-line.active');
    const lineTxt = (curLrcEl && curLrcEl.textContent || $('#npMiniLyric')?.textContent || '').trim();
    if (!lineTxt) {
      toast('当前暂无正在滚动的歌词句，可直接输入听歌感悟');
      inp.focus();
      return;
    }
    const quoteStr = `「${lineTxt}」 `;
    if (!inp.value.includes(quoteStr.trim())) {
      inp.value = quoteStr + inp.value;
    }
    inp.focus();
  };
}

async function submitPersonalListeningComment(t, txt) {
  const startedSec = playTrackStartedAt > 0 ? Math.floor(playTrackStartedAt / 1000) : Math.floor(Date.now() / 1000);
  const posSec = (currentTrack() && currentTrack().song_name === t.song_name && isFinite(audio.currentTime)) ? Math.floor(audio.currentTime) : 0;
  const res = await fetch('/api/comments/user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      song_name: t.song_name,
      singers: t.singers || '',
      album: t.album || '',
      cover_url: t.cover_url || '',
      source_id: t.source_id || '',
      identifier: t.identifier || '',
      track_id: t.track_id || '',
      local_path: t.local_path || '',
      is_local: Boolean(t.is_local),
      duration: t.duration || '',
      duration_sec: Number(t.duration_sec || 0),
      listen_pos_sec: posSec,
      listen_started_ts: startedSec,
      content: txt,
    }),
  }).then(r => r.json());
  if (res && res.ok && res.comment) {
    myCommentsJournalItems = [res.comment, ...myCommentsJournalItems.filter(x => x.id !== res.comment.id)];
    if (typeof res.total_mine_count === 'number') syncMyCommentsCountUI(res.total_mine_count);
    else syncMyCommentsCountUI(myCommentsJournalItems.length);
    if (activeCommentsData && activeCommentsTrack && activeCommentsTrack.song_name === t.song_name) {
      activeCommentsData.user_comments = res.user_comments || activeCommentsData.user_comments;
    }
    if (activeCommentPlatform === 'mine') renderMyCommentsJournal();
    else updateCommentPlatformTabs();
    scheduleAutoCloudSync();
  }
  return res;
}

if ($('#cmtComposerForm')) {
  $('#cmtComposerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = $('#cmtComposerInput');
    const txt = (inp && inp.value || '').trim();
    const t = currentTrack() || activeCommentsTrack;
    if (!t || !t.song_name) { toast('请先播放一首歌曲再写评论'); return; }
    if (!txt) return;
    inp.value = '';
    try {
      const res = await submitPersonalListeningComment(t, txt);
      if (res && res.ok) {
        toast('已记入「我的评论」（评论时间与听歌时刻已归档，点击「我的评论」可随时回听）');
      }
    } catch {
      toast('保存评论失败，请重试');
    }
  });
}

async function loadCommentsForTrack(track, force = false) {
  if (!track || !track.song_name) return;
  activeCommentsTrack = track;
  const key = `${track.song_name}::${track.singers}`;
  const stayOnMine = activeCommentPlatform === 'mine';
  if (stayOnMine) renderMyCommentsJournal();
  if (!force && key === lastCommentsTrackKey && activeCommentsData && ($('#commentsList').children.length > 0)) {
    if (!stayOnMine) renderActiveComments();
    return;
  }
  lastCommentsTrackKey = key;
  if (!stayOnMine) {
    activeCommentPlatform = 'all';
    $('#commentsMeta').textContent = `全网热评 · ${track.song_name}`;
    $('#commentsList').innerHTML = `<div class="loading-row"><span class="spin"></span> 正在并发聚合网易云 / QQ音乐 / 酷狗热评…</div>`;
  }
  try {
    const qs = new URLSearchParams({
      song: track.song_name || '',
      artist: track.singers || '',
      source_id: track.source_id || '',
      identifier: track.identifier || '',
    });
    const data = await fetch(`/api/comments?${qs.toString()}`).then(r => r.json());
    if (key !== lastCommentsTrackKey) return;
    activeCommentsData = data;
    if (typeof data.total_mine_count === 'number') syncMyCommentsCountUI(data.total_mine_count);
    likedCommentIds = new Set(data.liked_ids || []);
    if (activeCommentPlatform === 'mine') renderMyCommentsJournal();
    else renderActiveComments();
  } catch {
    if (!stayOnMine) $('#commentsList').innerHTML = `<div class="dl-empty">加载热评失败，请稍后重试</div>`;
  }
}

function downloadCommentsArchive(fmt = 'md') {
  const t = activeCommentsTrack || currentTrack();
  if (!t || !t.song_name) { toast('请先选择一首歌曲'); return; }
  const qs = new URLSearchParams({
    song: t.song_name || '', artist: t.singers || '',
    source_id: t.source_id || '', identifier: t.identifier || '', format: fmt,
  });
  window.location.href = `/api/comments/export?${qs.toString()}`;
  toast(`正在保存《${t.song_name}》热评 (.${fmt})，同时已备份至 ~/.attune/downloads/comments`);
}
function openCommentsExportMenu(anchorEl) {
  closeAllMenus();
  const items = [
    { icon: SVG.download, label: '保存为 Markdown (.md)', action: () => downloadCommentsArchive('md') },
    { icon: SVG.download, label: '保存为纯文本 (.txt)', action: () => downloadCommentsArchive('txt') },
    { sep: true },
    {
      icon: SVG.comment, label: '复制当前精选热评', action: () => {
        const lines = [...$$('#commentsList .comment-card')].slice(0, 10).map(card => {
          const u = card.querySelector('.cmt-user')?.textContent || '';
          const b = card.querySelector('.cmt-body')?.textContent || '';
          return `${u}：${b}`;
        });
        if (!lines.length) { toast('暂无可复制的热评'); return; }
        navigator.clipboard?.writeText(lines.join('\n\n')).then(() => toast('已复制精选热评到剪贴板')).catch(() => toast('复制失败'));
      },
    },
  ];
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
  const r = anchorEl.getBoundingClientRect();
  positionMenu(menu, r.right - 205, r.bottom + 6);
}
if ($('#commentsExportMenuBtn')) $('#commentsExportMenuBtn').onclick = (e) => { e.stopPropagation(); openCommentsExportMenu(e.currentTarget); };
if ($('#commentsReloadBtn')) {
  $('#commentsReloadBtn').onclick = () => {
    if (activeCommentPlatform === 'mine') {
      toast('正在刷新我的评论与听歌时刻记录…');
      loadAllMyCommentsJournal();
      return;
    }
    const t = activeCommentsTrack || currentTrack();
    if (!t) { toast('请先播放一首歌曲'); return; }
    toast('正在重新聚合全网高赞热评…');
    loadCommentsForTrack(t, true);
  };
}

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
    if (!$('#immMoreMenu').hidden || !$('#immTuningPop').hidden
        || ($('#immLyricPop') && !$('#immLyricPop').hidden)
        || ($('#immFxPop') && !$('#immFxPop').hidden)
        || $('#player').matches(':hover')) return;
    setImmersiveHud(false, false);
  }, 2100);
}

/* Full-Screen Quick Lyric Sync Popover & Live 18-FX Switcher */
if ($('#immLyricSyncBtn')) {
  $('#immLyricSyncBtn').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#immLyricPop');
    if (!pop) return;
    const wasOpen = !pop.hidden;
    closeAllMenus();
    if (!wasOpen) {
      if ($('#immLyricSrcMeta')) {
        $('#immLyricSrcMeta').textContent = lyricLines.length
          ? `${lyricSourceLabel || '同步歌词'} · 偏移 ${lyricOffset >= 0 ? '+' : ''}${lyricOffset.toFixed(1)}s`
          : '暂未匹配到同步歌词，可点击右上「多源重搜」';
      }
      if ($('#immLrcCycleAltBtn')) {
        $('#immLrcCycleAltBtn').hidden = lyricAlts.length < 2;
        $('#immLrcCycleAltBtn').textContent = `切换备用时间轴 (${lyricAltIdx + 1}/${lyricAlts.length})`;
      }
      pop.hidden = false;
    }
  };
}
if ($('#immLyricPop')) $('#immLyricPop').addEventListener('click', (e) => e.stopPropagation());
if ($('#immLyricRetryBtn')) {
  $('#immLyricRetryBtn').onclick = () => {
    const cur = currentTrack();
    if (!cur) return;
    toast('正在并发检索 QQ / 网易云 / 酷狗 / LRCLIB 简体歌词…');
    loadLyrics(cur, true);
  };
}
if ($('#immLrcOffDown')) $('#immLrcOffDown').onclick = () => {
  adjustLyricOffset(-0.5);
  if ($('#immLyricSrcMeta')) $('#immLyricSrcMeta').textContent = `${lyricSourceLabel || '同步歌词'} · 偏移 ${lyricOffset >= 0 ? '+' : ''}${lyricOffset.toFixed(1)}s`;
};
if ($('#immLrcOffUp')) $('#immLrcOffUp').onclick = () => {
  adjustLyricOffset(0.5);
  if ($('#immLyricSrcMeta')) $('#immLyricSrcMeta').textContent = `${lyricSourceLabel || '同步歌词'} · 偏移 ${lyricOffset >= 0 ? '+' : ''}${lyricOffset.toFixed(1)}s`;
};
if ($('#immLrcOffReset')) $('#immLrcOffReset').onclick = () => {
  lyricOffset = 0;
  const cur = currentTrack();
  if (cur) saveLyricOffset(cur, 0);
  syncLyric(getRealPlaybackTime(), true);
  if ($('#immLyricSrcMeta')) $('#immLyricSrcMeta').textContent = `${lyricSourceLabel || '同步歌词'} · 偏移 +0.0s`;
  toast('歌词时间轴偏移已归零');
};
if ($('#immLrcCycleAltBtn')) {
  $('#immLrcCycleAltBtn').onclick = () => {
    if (lyricAlts.length < 2) return;
    lyricAltIdx = (lyricAltIdx + 1) % lyricAlts.length;
    const cand = lyricAlts[lyricAltIdx];
    renderLyricCandidate(cand.lyric, cand.source);
    toast(`已切换歌词版本：${cand.source}`);
  };
}

function buildImmFxGrid() {
  const grid = $('#immFxGrid');
  if (!grid || !window.AttuneFX || grid.childElementCount) return;
  const curMode = window.AttuneFX.getMode();
  window.AttuneFX.MODES.forEach(m => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'imm-fx-item' + (m.stage ? ' is-stage' : '') + (m.scifi ? ' is-scifi' : '') + (m.id === curMode ? ' active' : '');
    b.dataset.immFx = m.id;
    const badge = m.scifi ? `<span class="fx-scifi-tag">科幻</span>` : (m.stage ? `<span class="fx-stage-tag">舞台</span>` : '');
    b.innerHTML = `<strong>${esc(m.name)}${badge}</strong><small>${esc(m.desc || '')}</small>`;
    b.onclick = () => {
      window.AttuneFX.setMode(m.id);
      syncFxUI();
      toast(m.id === 'off' ? '已关闭氛围动效' : `已切换全屏动效：${m.name}`);
    };
    grid.appendChild(b);
  });
}
if ($('#immFxPickerBtn')) {
  $('#immFxPickerBtn').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#immFxPop');
    if (!pop) return;
    const wasOpen = !pop.hidden;
    closeAllMenus();
    if (!wasOpen) {
      buildImmFxGrid();
      syncFxUI();
      pop.hidden = false;
    }
  };
}
if ($('#immFxPop')) $('#immFxPop').addEventListener('click', (e) => e.stopPropagation());
$$('#immFxIntTabs [data-imm-fxint]').forEach(btn => {
  btn.onclick = () => {
    if (!window.AttuneFX) return;
    window.AttuneFX.setIntensity(btn.dataset.immFxint);
    syncFxUI();
  };
});

/* ---------------- Advanced Immersion Layout Tuning ---------------- */
let immScale = Number(localStorage.getItem('attune_imm_scale') || 100);
let immLineGap = Number(localStorage.getItem('attune_imm_gap') || 12);
let immActScale = Number(localStorage.getItem('attune_imm_act_scale') || 118);
let immAlign = localStorage.getItem('attune_imm_align') || 'left';

function applyImmTuning() {
  immScale = Math.max(75, Math.min(130, immScale));
  immZoom = Math.max(75, Math.min(135, immZoom));
  immFontSize = Math.max(16, Math.min(36, immFontSize));
  immLineGap = Math.max(4, Math.min(28, immLineGap));
  immActScale = Math.max(100, Math.min(135, immActScale));
  const r = document.documentElement.style;
  r.setProperty('--imm-zoom', (immZoom / 100).toFixed(2));
  r.setProperty('--imm-scale', (immScale / 100).toFixed(2));
  r.setProperty('--imm-font', `${immFontSize}px`);
  r.setProperty('--imm-line-gap', `${immLineGap}px`);
  r.setProperty('--imm-active-scale', (immActScale / 100).toFixed(2));
  r.setProperty('--imm-align', immAlign);
  localStorage.setItem('attune_imm_zoom', String(immZoom));
  localStorage.setItem('attune_imm_scale', String(immScale));
  localStorage.setItem('soundtrack_imm_font', String(immFontSize));
  localStorage.setItem('attune_imm_gap', String(immLineGap));
  localStorage.setItem('attune_imm_act_scale', String(immActScale));
  localStorage.setItem('attune_imm_align', immAlign);
  if ($('#immZoomRange')) { $('#immZoomRange').value = immZoom; $('#immZoomVal').textContent = `${immZoom}%`; }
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
if ($('#immZoomRange')) $('#immZoomRange').oninput = () => { immZoom = Number($('#immZoomRange').value); applyImmTuning(); };
if ($('#immScaleRange')) $('#immScaleRange').oninput = () => { immScale = Number($('#immScaleRange').value); applyImmTuning(); };
if ($('#immFontRange')) $('#immFontRange').oninput = () => { immFontSize = Number($('#immFontRange').value); applyImmTuning(); };
if ($('#immGapRange')) $('#immGapRange').oninput = () => { immLineGap = Number($('#immGapRange').value); applyImmTuning(); };
if ($('#immActScaleRange')) $('#immActScaleRange').oninput = () => { immActScale = Number($('#immActScaleRange').value); applyImmTuning(); };
$$('#immAlignTabs [data-imm-align]').forEach(b => { b.onclick = () => { immAlign = b.dataset.immAlign; applyImmTuning(); }; });
$$('#immStyleTabs [data-imm-style]').forEach(b => { b.onclick = () => { vinylStyle = b.dataset.immStyle; localStorage.setItem('soundtrack_vinyl_style', vinylStyle); applyVinylStyle(); applyImmTuning(); }; });
if ($('#immTuneBubblesChk')) $('#immTuneBubblesChk').onchange = () => { if ($('#immTuneBubblesChk').checked !== immBubblesOn) toggleImmBubbles(); };
if ($('#immTuneResetBtn')) {
  $('#immTuneResetBtn').onclick = () => {
    immZoom = 100; immScale = 100; immFontSize = 22; immLineGap = 12; immActScale = 118; immAlign = 'left';
    applyImmTuning(); toast('沉浸排版已恢复默认');
  };
}

/* ---------------- Silky Slow-Drift Floating Hot-Comment Bubbles ---------------- */
let immBubblesOn = localStorage.getItem('attune_imm_bubbles') !== 'false';
let immBubbleSpeed = localStorage.getItem('attune_imm_bubble_speed') || 'calm';
if (!['slow', 'calm', 'normal'].includes(immBubbleSpeed)) immBubbleSpeed = 'calm';
let immBubblePool = [];
let immBubbleCursor = 0;
let immBubbleTimer = null;
let immBubbleTrackKey = '';
let immBubbleHovered = false;
const immCommentsCache = new Map();
let fakeLikedBubbles = new Set();
try { fakeLikedBubbles = new Set(JSON.parse(localStorage.getItem('attune_fake_likes') || '[]')); } catch {}
let userLocalBubbles = {};
try { userLocalBubbles = JSON.parse(localStorage.getItem('attune_user_bubbles') || '{}') || {}; } catch {}

function applyImmBubblesState() {
  const ov = $('#immersiveOverlay');
  if (ov) ov.setAttribute('data-bubbles', immBubblesOn ? 'on' : 'off');
  const btn = $('#immBubblesBtn');
  if (btn) {
    btn.classList.toggle('on', immBubblesOn);
    btn.title = immBubblesOn ? '关闭高赞热评浮现气泡（歌词将居中右移）' : '开启高赞热评浮现气泡';
  }
  if ($('#immTuneBubblesChk')) $('#immTuneBubblesChk').checked = immBubblesOn;
  $$('#immBubbleSpeedTabs [data-bspeed]').forEach(b => b.classList.toggle('active', b.dataset.bspeed === immBubbleSpeed));
}
applyImmBubblesState();
applyImmTuning();

$$('#immBubbleSpeedTabs [data-bspeed]').forEach(b => {
  b.onclick = () => {
    immBubbleSpeed = b.dataset.bspeed || 'calm';
    localStorage.setItem('attune_imm_bubble_speed', immBubbleSpeed);
    applyImmBubblesState();
    const labels = { slow: '慢读（约 11 秒/条）', calm: '舒缓（约 8 秒/条）', normal: '标准（约 5.5 秒/条）' };
    toast(`热评浮现速度：${labels[immBubbleSpeed] || '舒缓'}`);
    if (immBubblesOn && !$('#immersiveOverlay').hidden) scheduleNextImmBubble(2200);
  };
});

function stopImmBubbleCycle() {
  if (immBubbleTimer) { clearTimeout(immBubbleTimer); immBubbleTimer = null; }
}

function computeBubbleDwellMs(item) {
  const baseMap = { slow: 10500, calm: 7500, normal: 5200 };
  const base = baseMap[immBubbleSpeed] || 7500;
  const len = String((item && item.content) || '').length;
  // Dynamically add reading time for longer comments so nothing ever flashes past unreadable!
  return Math.min(16500, base + Math.min(5000, Math.round(len * 85)));
}

function bubbleIdFor(c) {
  return `${c.user || ''}::${String(c.content || '').slice(0, 28)}`;
}

function createImmBubbleSlot(c, isSelf = false) {
  const bid = bubbleIdFor(c);
  const isLiked = fakeLikedBubbles.has(bid);
  const baseLikes = Number(c.liked_count || 0) + (isLiked ? 1 : 0);
  const fmtLikes = (n) => n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n);
  const av = c.avatar ? `<img src="/api/cover-url?u=${encodeURIComponent(c.avatar)}" alt="" loading="lazy">` : '';
  const slot = document.createElement('div');
  slot.className = 'imm-bubble-slot entering';
  const el = document.createElement('div');
  el.className = 'imm-bubble' + (isSelf ? ' self-bubble' : '');
  el.innerHTML = `
    <div class="imm-b-text" title="轻点点赞热评">${esc(c.content)}</div>
    <div class="imm-b-meta">
      <span class="imm-b-user">${av}<span>${esc(c.user || '此刻听歌')}</span></span>
      <button type="button" class="imm-b-like-btn ${isLiked ? 'liked' : ''}" title="点个赞">
        ${SVG.heart}<span class="like-num">${fmtLikes(baseLikes)}</span>
      </button>
    </div>`;
  const likeBtn = el.querySelector('.imm-b-like-btn');
  const triggerBubbleLike = (ev) => {
    ev.stopPropagation();
    const nowLiked = !fakeLikedBubbles.has(bid);
    if (nowLiked) fakeLikedBubbles.add(bid); else fakeLikedBubbles.delete(bid);
    try { localStorage.setItem('attune_fake_likes', JSON.stringify([...fakeLikedBubbles].slice(-200))); } catch {}
    likeBtn.classList.toggle('liked', nowLiked);
    likeBtn.querySelector('.like-num').textContent = fmtLikes(Number(c.liked_count || 0) + (nowLiked ? 1 : 0));
    // Tactile jiggle + heart pulse right in place (NEVER exits fullscreen!)
    el.classList.remove('jiggle-like');
    void el.offsetWidth;
    el.classList.add('jiggle-like');
    if (nowLiked) {
      const sp = document.createElement('span');
      sp.className = 'imm-like-spark';
      sp.textContent = '+1';
      likeBtn.appendChild(sp);
      setTimeout(() => sp.remove(), 750);
      const hb = document.createElement('span');
      hb.className = 'imm-heart-burst';
      hb.innerHTML = SVG.heartFill;
      el.appendChild(hb);
      setTimeout(() => hb.remove(), 760);
    }
  };
  el.onclick = triggerBubbleLike;
  likeBtn.onclick = triggerBubbleLike;
  slot.appendChild(el);
  return slot;
}

function pushPrevImmBubble() {
  const track = $('#immBubblesTrack');
  const ov = $('#immersiveOverlay');
  if (!track || !ov || !immBubblesOn || !immBubblePool.length) return null;
  const n = immBubblePool.length;
  immBubbleCursor = ((immBubbleCursor - 4) % n + n) % n;
  const item = immBubblePool[immBubbleCursor];
  immBubbleCursor = (immBubbleCursor + 3) % n;
  if (!item) return null;
  const existing = [...track.querySelectorAll('.imm-bubble-slot:not(.leaving)')];
  if (existing.length >= 3) {
    const last = existing[existing.length - 1];
    const h = last.getBoundingClientRect().height;
    last.style.height = `${h}px`;
    void last.offsetHeight;
    last.classList.add('leaving');
    setTimeout(() => last.remove(), 940);
  }
  const slot = createImmBubbleSlot(item, false);
  track.insertBefore(slot, track.firstChild);
  requestAnimationFrame(() => requestAnimationFrame(() => slot.classList.remove('entering')));
  return item;
}

function pushOneImmBubble(customComment = null, isSelf = false) {
  const track = $('#immBubblesTrack');
  const ov = $('#immersiveOverlay');
  if (!track || !ov || !immBubblesOn) return null;
  const item = customComment || (immBubblePool.length ? immBubblePool[immBubbleCursor++ % immBubblePool.length] : null);
  if (!item) return null;
  ov.setAttribute('data-bubbles-empty', 'false');

  // Zero-jump silky collapse of oldest bubble before removal!
  const existing = [...track.querySelectorAll('.imm-bubble-slot:not(.leaving)')];
  if (existing.length >= 3) {
    const oldest = existing[0];
    const h = oldest.getBoundingClientRect().height;
    oldest.style.height = `${h}px`;
    void oldest.offsetHeight;
    oldest.classList.add('leaving');
    setTimeout(() => oldest.remove(), 980);
  }

  const slot = createImmBubbleSlot(item, isSelf);
  track.appendChild(slot);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => slot.classList.remove('entering'));
  });
  return item;
}

function scheduleNextImmBubble(delayMs) {
  stopImmBubbleCycle();
  if (!immBubblePool.length || immBubblePool.length <= 1) return;
  const expectedKey = immBubbleTrackKey;
  immBubbleTimer = setTimeout(() => {
    if (immBubbleTrackKey !== expectedKey || $('#immersiveOverlay').hidden || !immBubblesOn) return;
    if (immBubbleHovered) {
      scheduleNextImmBubble(1600);
      return;
    }
    const pushed = pushOneImmBubble();
    scheduleNextImmBubble(computeBubbleDwellMs(pushed));
  }, delayMs);
}

if ($('#immQuickCmtForm')) {
  $('#immQuickCmtForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = $('#immQuickCmtInput');
    const txt = (inp && inp.value || '').trim();
    if (!txt) return;
    const cur = currentTrack();
    if (!cur || !cur.song_name) { toast('请先播放一首歌曲再写评论'); return; }
    inp.value = '';
    try {
      await submitPersonalListeningComment(cur, txt);
      toast('已归入「我的评论」手札（评论时间与听歌时刻已记录）');
    } catch {
      toast('保存评论失败，请重试');
    }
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
      const qs = new URLSearchParams({
        song: track.song_name || '',
        artist: track.singers || '',
        source_id: track.source_id || '',
        identifier: track.identifier || '',
      });
      const data = await fetch(`/api/comments?${qs.toString()}`).then(r => r.json());
      if (immBubbleTrackKey !== key) return;
      hot = [...(data.hot_comments || []), ...(data.latest_comments || [])]
        .filter(c => c && c.content && String(c.content).trim().length >= 4)
        .sort((a, b) => (b.liked_count || 0) - (a.liked_count || 0))
        .slice(0, 24);
      immCommentsCache.set(key, hot);
    } catch {
      hot = [];
    }
  }
  if (immBubbleTrackKey !== key) return;
  // Strict Daily Separation: Immersive floating bubbles show ONLY online netizens' hot comments!
  immBubblePool = [...(hot || [])];
  immBubbleCursor = 0;
  if (!immBubblePool.length) {
    ov.setAttribute('data-bubbles-empty', 'true');
    return;
  }
  ov.setAttribute('data-bubbles-empty', 'false');
  const first = pushOneImmBubble(null, false);
  if (immBubblePool.length > 1) {
    scheduleNextImmBubble(Math.min(5200, Math.round(computeBubbleDwellMs(first) * 0.55)));
  }
}

if ($('#immBubblesStage')) {
  $('#immBubblesStage').addEventListener('mouseenter', () => { immBubbleHovered = true; });
  $('#immBubblesStage').addEventListener('mouseleave', () => {
    immBubbleHovered = false;
    if (immBubblesOn && !$('#immersiveOverlay').hidden && immBubblePool.length > 1 && !immBubbleTimer) {
      scheduleNextImmBubble(2600);
    }
  });
  let bubbleWheelCool = 0;
  $('#immBubblesStage').addEventListener('wheel', (e) => {
    if (!immBubblesOn || immBubblePool.length <= 1) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 12) {
      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      if (now - bubbleWheelCool < 360) return;
      bubbleWheelCool = now;
      stopImmBubbleCycle();
      if (e.deltaY > 0) pushOneImmBubble();
      else pushPrevImmBubble();
      scheduleNextImmBubble(computeBubbleDwellMs(null));
    }
  }, { passive: false });
}

function toggleImmBubbles() {
  immBubblesOn = !immBubblesOn;
  localStorage.setItem('attune_imm_bubbles', String(immBubblesOn));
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
  const ov = $('#immersiveOverlay');
  const fx = $('#fxCanvas');
  if (fx && ov && fx.parentElement !== ov) {
    ov.insertBefore(fx, $('#immersiveTopbar'));
  }
  ov.hidden = false;
  document.body.classList.add('immersive-active');
  if (window.AttuneFX && typeof window.AttuneFX.setImmersiveAutoStage === 'function') {
    window.AttuneFX.setImmersiveAutoStage(true);
    syncFxUI();
  }
  applyImmBubblesState();
  applyImmTuning();
  setImmersiveHud(false, false);
  syncLyricScroll(true);
  refreshImmBubblesForTrack(currentTrack());
}

function closeImmersive() {
  clearTimeout(immIdleTimer);
  stopImmBubbleCycle();
  const ov = $('#immersiveOverlay');
  const fx = $('#fxCanvas');
  const wp = $('#appWallpaper');
  if (fx && wp && fx.parentElement === ov) {
    wp.insertAdjacentElement('afterend', fx);
  }
  ov.hidden = true;
  document.body.classList.remove('immersive-active', 'immersive-player-hidden');
  if (window.AttuneFX && typeof window.AttuneFX.setImmersiveAutoStage === 'function') {
    window.AttuneFX.setImmersiveAutoStage(false);
    syncFxUI();
  }
  closeAllMenus();
}

$('#immersiveBtn').onclick = openImmersive;
// Bottom player bar cover: SINGLE-CLICK opens Full-Screen Immersive Player!
// Side dock cover & song list covers: DOUBLE-CLICK opens Full-Screen Immersive Player!
$('#npCover').onclick = () => {
  if (isMiniPlayerMode) { postNative({ type: 'toggleMiniMode' }); return; }
  if (!$('#immersiveOverlay').hidden) { closeImmersive(); return; }
  openImmersive();
};
if ($('#dockNowCover')) {
  $('#dockNowCover').title = '双击进入全屏沉浸播放 (F)';
  $('#dockNowCover').ondblclick = () => openImmersive();
}
$('#immersiveClose').onclick = closeImmersive;
if ($('#immersiveCollapseBtn')) $('#immersiveCollapseBtn').onclick = closeImmersive;

document.addEventListener('mousemove', (e) => {
  if ($('#immersiveOverlay').hidden) return;
  const nearTop = e.clientY <= 115;
  const nearBottom = e.clientY >= window.innerHeight - 130;
  setImmersiveHud(nearTop || !nearBottom, nearBottom);
  scheduleImmersiveAutoHide();
});

// Require TRIPLE-CLICK on blank area to exit Full-Screen Immersive Player (zero accidental exits!)
let immBlankTapCount = 0;
let immBlankTapTimer = null;
$('#immersiveOverlay').addEventListener('click', (e) => {
  if (e.target.closest('button, input, form, .lr, .ctx-menu, .imm-tuning-pop, .vinyl-stage, .imm-bubble')) return;
  if (!$('#immTuningPop').hidden || ($('#immLyricPop') && !$('#immLyricPop').hidden) || ($('#immFxPop') && !$('#immFxPop').hidden)) {
    closeAllMenus();
    return;
  }
  immBlankTapCount += 1;
  clearTimeout(immBlankTapTimer);
  if (immBlankTapCount >= 3) {
    immBlankTapCount = 0;
    closeImmersive();
    return;
  }
  immBlankTapTimer = setTimeout(() => {
    if (immBlankTapCount === 1) {
      const anyVisible = immHudVisible || immPlayerVisible;
      setImmersiveHud(!anyVisible, !anyVisible);
      if (!anyVisible) scheduleImmersiveAutoHide();
    }
    immBlankTapCount = 0;
  }, 420);
});

function cyclePoeticFx() {
  if (!window.AttuneFX) return;
  const modes = window.AttuneFX.MODES;
  const curIdx = modes.findIndex(m => m.id === window.AttuneFX.getMode());
  const next = modes[(curIdx + 1) % modes.length];
  window.AttuneFX.setMode(next.id);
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
  const fxCur = window.AttuneFX ? window.AttuneFX.MODES.find(m => m.id === window.AttuneFX.getMode()) : null;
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
    { icon: SVG.sliders, label: '偏好设置与外观…', action: () => { closeImmersive(); openPreferences('appearance'); } },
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
/* Alternate Source Switcher                                           */
/* ------------------------------------------------------------------ */
async function openAlternativesModal(targetTrack = null) {
  const target = targetTrack || currentTrack();
  if (!target) { toast('请先选择一首歌曲'); return; }
  const isCurrent = currentTrack() && currentTrack().track_id === target.track_id;

  $('#altModalTitle').textContent = `切换音源 · ${target.song_name}`;
  $('#altModalSub').textContent = `艺人：${target.singers} · 正在跨平台搜寻可用无损与高清版本…`;
  $('#altModalList').innerHTML = `<div class="loading-row"><span class="spin"></span> 检索中…</div>`;
  $('#altModal').hidden = false;

  try {
    const data = await fetch('/api/alternatives', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        song_name: target.song_name,
        singers: target.singers,
        duration_sec: target.duration_sec || 0,
        duration: target.duration || '',
        track_id: target.track_id,
      }),
    }).then(r => r.json());
    const alts = data.alternatives || [];
    const mergedPre = (target._merged_sources || []).filter(m => m && m.token && !alts.some(a => a.source_id === m.source_id && a.ext === m.ext));
    const combinedAlts = [...mergedPre, ...alts];
    const wrap = $('#altModalList');
    wrap.innerHTML = '';
    if (!combinedAlts.length) {
      wrap.innerHTML = '<div class="loading-row">暂未找到其他可用版本</div>';
      return;
    }
    $('#altModalSub').textContent = `已按 QQ / 网易云正式原版优先排序，共 ${combinedAlts.length} 个可播版本`;
    combinedAlts.forEach(alt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alt-item';
      const vtag = alt.version_tag && alt.version_tag !== '正式原版'
        ? `<span class="alt-tag">${esc(alt.version_tag)}</span>`
        : '';
      btn.innerHTML = `
        <div class="alt-main">
          <div class="alt-title">${esc(alt.song_name)} — ${esc(alt.singers)}</div>
          <div class="alt-meta">${esc(cleanAlbum(alt.album))} · ${esc(cleanDur(alt.duration, alt.duration_sec))}</div>
        </div>
        <div class="alt-badges">
          ${vtag}
          <span class="alt-tag ${alt.lossless ? 'lossless' : ''}">${esc((alt.ext || 'mp3').toUpperCase())}${alt.lossless ? ' 无损' : ''}</span>
          ${alt.file_size ? `<span class="alt-tag">${esc(alt.file_size)}</span>` : ''}
          <span class="alt-tag">${esc(alt.source_label || alt.source)}</span>
        </div>`;
      btn.onclick = () => {
        $('#altModal').hidden = true;
        if (isCurrent) {
          const cur = currentTrack();
          const resumeAt = audio.currentTime || 0;
          const keepTid = cur.track_id;
          Object.assign(cur, alt, { track_id: keepTid, is_local: false, local_path: '' });
          updateNowPlayingUI(cur);
          renderQueue();
          try {
            ensureAudioGraph();
            if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
          } catch {}
          audio.src = `/api/stream/${cur.token}`;
          audio.playbackRate = playbackSpeed;
          loadLyrics(cur);
          const onMeta = () => {
            if (resumeAt > 2 && isFinite(audio.duration) && resumeAt < audio.duration - 5) audio.currentTime = resumeAt;
            audio.removeEventListener('loadedmetadata', onMeta);
          };
          audio.addEventListener('loadedmetadata', onMeta);
          audio.play().catch(() => {});
        } else {
          startQueueFromList([alt], 0, null);
        }
        toast(`已切换至 ${alt.source} · ${(alt.ext || '').toUpperCase()} ${alt.file_size || ''}`);
      };
      wrap.appendChild(btn);
    });
  } catch {
    $('#altModalList').innerHTML = '<div class="loading-row">检索备用音源失败，请重试</div>';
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

let queueOrigin = null;

function captureImportSnapshot(contextId) {
  if (activeView !== 'import' || $('#importResultsWrap')?.hidden || !importResults.length) return null;
  return {
    tracks: importResults.map(x => ({ ...x })),
    plName: $('#importPlName')?.textContent || (importPlaylistMeta && importPlaylistMeta.name) || '歌单详情',
    toolbarMeta: $('#importToolbarMeta')?.textContent || `${importResults.length} 首`,
    isCurated: Boolean(activeCuratedPl && String(contextId || '').startsWith('curated:')),
    curatedPl: activeCuratedPl ? { ...activeCuratedPl } : null,
    contextId: contextId || 'import',
  };
}

function startQueueFromList(list, index, contextId = null) {
  playQueue = list.map(t => ({ ...t }));
  queueContextId = contextId;
  queueOrigin = {
    view: activeView,
    playlistId: activePlaylistId,
    curatedPl: activeCuratedPl ? { ...activeCuratedPl } : null,
    importSnapshot: captureImportSnapshot(contextId),
    chartCategory,
    chartPlatformFilter,
    searchQuery: $('#searchInput')?.value.trim() || '',
    contextId,
  };
  shuffleHistory = [];
  consecutiveErrors = 0;
  playAtIndex(index);
}

async function locateCurrentPlayingInMain() {
  const cur = currentTrack();
  if (!cur) { toast('当前没有正在播放的歌曲'); return; }
  if (!$('#immersiveOverlay').hidden) closeImmersive();
  const curDlKey = trackDlKey(cur);

  const findRowInContainer = (root) => {
    if (!root) return null;
    let r = root.querySelector(`.row[data-tid="${CSS.escape(cur.track_id)}"]`);
    if (!r && curDlKey) r = root.querySelector(`.row[data-dlkey="${CSS.escape(curDlKey)}"]`);
    return r;
  };

  const highlightRow = (attempts = 0) => {
    const activeViewEl = $('.view.active');
    let row = findRowInContainer(activeViewEl);
    // Do not match a row inside a hidden wrapper (e.g. #importResultsWrap when #plazaGridWrap is showing)
    if (row && row.closest('[hidden]')) row = null;
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row.classList.remove('locate-pulse');
      void row.offsetWidth;
      row.classList.add('locate-pulse');
      setTimeout(() => row.classList.remove('locate-pulse'), 1600);
      toast(`已精准定位：《${stripSiteWm(cur.song_name)}》`);
      return;
    }
    if (attempts < 10) {
      setTimeout(() => highlightRow(attempts + 1), 140);
    } else {
      setDock(true, 'queue');
      const qEl = $('#queueList .q-item.playing');
      if (qEl) qEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast(`已在待播队列定位：《${stripSiteWm(cur.song_name)}》`);
    }
  };

  // Fast path: if the song row is already visible right in the current open view, scroll straight to it!
  const visibleNow = findRowInContainer($('.view.active'));
  if (visibleNow && !visibleNow.closest('[hidden]')) {
    highlightRow(10);
    return;
  }

  const orig = queueOrigin;
  if (orig && orig.view === 'playlist' && orig.playlistId) {
    await openPlaylist(orig.playlistId);
    requestAnimationFrame(() => highlightRow(0));
    return;
  }
  if (cur.is_local) {
    switchView('local');
    setTimeout(() => highlightRow(0), 140);
    return;
  }
  // Deep Locate into Playlist Square / Imported Playlist (opens INSIDE the playlist tracklist, never stuck outside!)
  if (orig && orig.view === 'import' && (orig.importSnapshot || orig.curatedPl)) {
    switchView('import');
    const snap = orig.importSnapshot;
    if (snap && snap.tracks && snap.tracks.length) {
      $('#plazaGridWrap').hidden = true;
      $('#importResultsWrap').hidden = false;
      $('#importPlaceholder').hidden = true;
      $('#importHead').hidden = false;
      $('#importToolbar').hidden = false;
      $('#importBackPlazaBtn').hidden = false;
      if ($('#importRefreshCuratedBtn')) $('#importRefreshCuratedBtn').hidden = !snap.isCurated;
      if ($('#importPlName')) $('#importPlName').textContent = snap.plName;
      if ($('#importToolbarMeta')) $('#importToolbarMeta').textContent = snap.toolbarMeta;
      if (!findRowInContainer($('#importResults'))) {
        importResults = snap.tracks.map(x => ({ ...x }));
        const ul = $('#importResults');
        ul.innerHTML = '';
        importResults.forEach((tr, i) => ul.appendChild(createTrackRow(tr, {
          onPlay: () => { isRoamMode = false; startQueueFromList(importResults, i, snap.contextId); },
        })));
      }
      requestAnimationFrame(() => highlightRow(0));
      return;
    }
    if (orig.curatedPl) {
      await openCuratedPlaylist(orig.curatedPl, false);
      requestAnimationFrame(() => highlightRow(0));
      return;
    }
  }
  if (orig && orig.view === 'charts') {
    switchView('charts');
    if (orig.chartCategory && chartCategory !== orig.chartCategory) {
      await loadCharts(false, orig.chartCategory);
    }
    requestAnimationFrame(() => highlightRow(0));
    return;
  }
  if (orig && orig.view) {
    switchView(orig.view, orig.playlistId || null);
    setTimeout(() => highlightRow(0), 120);
    return;
  }
  const pl = playlists.find(p => (p.tracks || []).some(t => t.track_id === cur.track_id || (curDlKey && trackDlKey(t) === curDlKey)));
  if (pl) {
    await openPlaylist(pl.id);
    requestAnimationFrame(() => highlightRow(0));
  } else {
    switchView('history');
    setTimeout(() => highlightRow(0), 180);
  }
}
if ($('#locatePlayingBtn')) $('#locatePlayingBtn').onclick = locateCurrentPlayingInMain;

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
    if (!audio.getAttribute('src')) { playAtIndex(0); return; }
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
  if (playQueue.length === 1 && !audio.getAttribute('src')) { playAtIndex(0); return; }
  if (audio.currentTime > 4 && playQueue.length === 1) { audio.currentTime = 0; return; }
  if (shuffleOn && shuffleHistory.length) {
    const prevIdx = shuffleHistory.pop();
    if (prevIdx >= 0 && prevIdx < playQueue.length) { playAtIndex(prevIdx); return; }
  }
  playAtIndex((queueIndex - 1 + playQueue.length) % playQueue.length);
}

const prefetchedLyrics = new Map();

function schedulePrefetchNext() {
  clearTimeout(prefetchTimer);
  if (playQueue.length <= 1 || repeatMode === 'one') return;
  const nextIdx = (queueIndex + 1) % playQueue.length;
  const nextTrack = playQueue[nextIdx];
  if (!nextTrack) return;
  prefetchTimer = setTimeout(async () => {
    if (!nextTrack) return;
    if (!nextTrack.token && !nextTrack.is_local && !prefetchedIds.has(nextTrack.track_id)) {
      prefetchedIds.add(nextTrack.track_id);
      try {
        const res = await fetch('/api/resolve', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ track_id: nextTrack.track_id, playlist_id: nextTrack._playlist_id || null, track: nextTrack, quality: playQuality }),
        }).then(r => r.json());
        if (res && res.token) Object.assign(nextTrack, res);
      } catch {}
    }
    // Silent turbo lyric pre-warm for next track -> 0ms instant lyrics on track switch!
    if (nextTrack.track_id && nextTrack.song_name && !prefetchedLyrics.has(nextTrack.track_id)) {
      try {
        const durVal = Number(nextTrack.duration_sec) || parseDurSecs(nextTrack.duration) || 0;
        const lrcUrl = (nextTrack.token && !nextTrack.is_local)
          ? `/api/lyric/${encodeURIComponent(nextTrack.token)}?refresh=0&duration=${encodeURIComponent(Math.round(durVal))}`
          : `/api/lyric/lookup?${new URLSearchParams({
              song: nextTrack.song_name || '',
              artist: nextTrack.singers || '',
              source_id: nextTrack.source_id || '',
              identifier: nextTrack.identifier || '',
              local_path: nextTrack.local_path || '',
              duration: String(Math.round(durVal)),
              refresh: '0',
            }).toString()}`;
        const lrcData = await fetch(lrcUrl).then(r => r.json());
        if (lrcData && lrcData.lyric) {
          if (prefetchedLyrics.size > 40) prefetchedLyrics.delete(prefetchedLyrics.keys().next().value);
          prefetchedLyrics.set(nextTrack.track_id, lrcData);
        }
      } catch {}
    }
  }, 650);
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

  // Real-time 512-FFT AnalyserNode driving AttuneFX full-screen choreography & beat transients
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.56;
  eqOut.connect(analyser);
  analyser.connect(audioCtx.destination);
  window.__attuneAnalyser = analyser;
  window.__lyraAnalyser = analyser;
}

const PLAY_QUAL_LABELS = { standard: '标准', high: '极高', lossless: '无损', hires: 'Hi-Res' };

function syncPlayQualityUI() {
  const btn = $('#npPlayQualBtn');
  if (btn) {
    btn.textContent = PLAY_QUAL_LABELS[playQuality] || '极高';
    btn.classList.toggle('is-hires', playQuality === 'hires' || playQuality === 'lossless');
    btn.title = `当前在线播放音质：${PLAY_QUAL_LABELS[playQuality] || '极高'}（点击切换）`;
  }
  $$('#playQualPop [data-pq]').forEach(el => el.classList.toggle('active', el.dataset.pq === playQuality));
  $$('#prefPlayQualityTabs [data-pref-pq]').forEach(el => el.classList.toggle('active', el.dataset.prefPq === playQuality));
}

async function setPlayQuality(tier, reloadCurrent = true) {
  if (!['standard', 'high', 'lossless', 'hires'].includes(tier)) return;
  playQuality = tier;
  localStorage.setItem('attune_play_quality', tier);
  syncPlayQualityUI();
  closeAllMenus();
  const cur = currentTrack();
  if (!reloadCurrent || !cur || cur.is_local) {
    toast(`默认在线播放音质已设为：${PLAY_QUAL_LABELS[tier]}`);
    return;
  }
  const resumeAt = isFinite(audio.currentTime) ? audio.currentTime : 0;
  const wasPlaying = !audio.paused;
  toast(`正在切换《${cur.song_name}》为 ${PLAY_QUAL_LABELS[tier]} 音质…`);
  try {
    const res = await fetch('/api/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        track_id: cur.track_id,
        playlist_id: cur._playlist_id || null,
        track: cur,
        quality: tier,
        force_quality: true,
      }),
    }).then(r => r.json());
    if (res && res.token) {
      Object.assign(cur, res);
      updateNowPlayingUI(cur);
      audio.src = `/api/stream/${cur.token}`;
      audio.playbackRate = playbackSpeed;
      const restorePos = () => {
        if (resumeAt > 1 && isFinite(audio.duration) && resumeAt < audio.duration - 1) {
          try { audio.currentTime = resumeAt; } catch {}
        }
        if (wasPlaying) audio.play().catch(() => {});
      };
      audio.addEventListener('loadedmetadata', restorePos, { once: true });
      const actual = PLAY_QUAL_LABELS[res.quality_tier || (res.lossless ? 'lossless' : tier)] || PLAY_QUAL_LABELS[tier];
      toast(`已无感切换至 ${actual}（${(res.ext || 'mp3').toUpperCase()}）`);
    } else {
      toast('当前曲目暂未提供该档位，已保持原音质');
    }
  } catch {
    toast('切换音质失败，已保持原播放流');
  }
}

if ($('#npPlayQualBtn')) {
  $('#npPlayQualBtn').onclick = (e) => {
    e.stopPropagation();
    const pop = $('#playQualPop');
    if (!pop) return;
    const wasOpen = !pop.hidden;
    closeAllMenus();
    if (!wasOpen) {
      syncPlayQualityUI();
      pop.hidden = false;
      const rect = $('#npPlayQualBtn').getBoundingClientRect();
      const pw = pop.offsetWidth || 244;
      const ph = pop.offsetHeight || 220;
      pop.style.left = `${Math.max(12, Math.min(window.innerWidth - pw - 12, rect.left + rect.width / 2 - pw / 2))}px`;
      pop.style.top = `${Math.max(12, rect.top - ph - 12)}px`;
    }
  };
}
if ($('#playQualPop')) $('#playQualPop').addEventListener('click', (e) => e.stopPropagation());
$$('#playQualPop [data-pq]').forEach(btn => {
  btn.onclick = () => setPlayQuality(btn.dataset.pq, true);
});
$$('#prefPlayQualityTabs [data-pref-pq]').forEach(btn => {
  btn.onclick = () => setPlayQuality(btn.dataset.prefPq, true);
});

async function ensureLiveToken(track) {
  if (track.is_local || track.token) return track;
  toast(`正在匹配《${track.song_name}》${PLAY_QUAL_LABELS[playQuality] || ''}音源…`);
  const res = await fetch('/api/resolve', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ track_id: track.track_id, playlist_id: track._playlist_id || null, track, quality: playQuality }),
  }).then(r => r.json());
  if (res.error || !res.token) throw new Error(res.error || '无法解析音源');
  Object.assign(track, res);
  return track;
}

async function playAtIndex(idx) {
  if (idx < 0 || idx >= playQueue.length) return;
  // Record negative quick-skip signal if user skipped previous track early (2s–18s)
  const prevTrack = currentTrack();
  if (prevTrack && playTrackStartedAt > 0 && !playTrackCompleteSent && !audio.paused) {
    const playedSec = (Date.now() - playTrackStartedAt) / 1000;
    if (playedSec >= 2 && playedSec <= 18 && (!isFinite(audio.duration) || audio.currentTime < audio.duration * 0.25)) {
      sendTasteSignal('skip', prevTrack);
    }
  }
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

  // Start concurrent lyric lookup IMMEDIATELY in parallel with audio stream resolution!
  lyricAutoRealignedKey = '';
  loadLyrics(track);

  try {
    await ensureLiveToken(track);
    if (myReq !== playRequestId) return;
    updateNowPlayingUI(track);
    renderQueue();
  } catch (err) {
    if (myReq !== playRequestId) return;
    handlePlaybackFailure(track, err.message);
    return;
  }

  try {
    ensureAudioGraph();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  } catch {}

  audio.src = track.is_local
    ? `/api/downloads/stream/${encodeURIComponent(track.local_path)}`
    : `/api/stream/${track.token}`;
  audio.playbackRate = playbackSpeed;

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

if ($('#npSourceSwitchBtn')) {
  $('#npSourceSwitchBtn').onclick = (e) => {
    e.stopPropagation();
    const cur = currentTrack();
    if (!cur) { toast('请先播放一首歌曲'); return; }
    closeAllMenus();
    openAlternativesModal(cur);
  };
}

function updateNowPlayingUI(t) {
  $('#player').dataset.empty = 'false';
  const cleanNm = stripSiteWm(t.song_name);
  const cleanSg = stripSiteWm(t.singers);
  $('#npTitle').textContent = cleanNm;
  $('#npArtist').textContent = cleanSg;
  $('#npMiniLyric').textContent = '';

  const activePlat = cleanPlatformShort(t);
  if ($('#npSourceSwitchLbl')) {
    $('#npSourceSwitchLbl').textContent = activePlat && activePlat !== '智能优选' ? activePlat : '换源';
  }
  if ($('#npSourceSwitchBtn')) {
    $('#npSourceSwitchBtn').title = activePlat
      ? `当前音源：${activePlat} · 点击一键切换平台/无损版本`
      : '点击一键切换音源版本（防止货不对版）';
  }

  const qTag = $('#npQuality');
  if (t.lossless) { qTag.textContent = (t.quality_tier === 'hires' || (t.file_size_bytes || 0) >= 42 * 1024 * 1024) ? 'Hi-Res' : '无损'; qTag.title = `${(t.ext || 'FLAC').toUpperCase()} · ${activePlat || t.source_label || ''}`; qTag.hidden = false; }
  else { qTag.hidden = true; }

  $('#dockNow').hidden = false;
  $('#dockNowTitle').textContent = cleanNm;
  $('#dockNowArtist').textContent = activePlat ? `${cleanSg} · ${activePlat}` : cleanSg;

  $('#immersiveTitle').textContent = cleanNm;
  $('#immersiveArtist').textContent = cleanSg;
  const badges = [];
  // Refined quality badge (no ugly raw "MP3" or noisy "QQ音乐 #39 · Apple #41"!)
  const extLow = String(t.ext || '').toLowerCase();
  const tierVal = t.quality_tier || (t.lossless ? 'lossless' : (extLow === 'flac' || extLow === 'wav' ? 'lossless' : (playQuality || 'high')));
  if (tierVal === 'hires' || (t.lossless && (t.file_size_bytes || 0) > 36 * 1024 * 1024)) {
    badges.push(`<span class="tier-hires">Hi-Res 母带</span>`);
  } else if (t.lossless || extLow === 'flac' || extLow === 'wav' || extLow === 'ape') {
    badges.push(`<span class="lossless">FLAC 无损</span>`);
  } else if (tierVal === 'high' || (t.file_size_bytes || 0) > 5 * 1024 * 1024) {
    badges.push(`<span class="tier-hq">HQ 极高</span>`);
  } else if (!t.is_local) {
    badges.push(`<span>SQ 标准</span>`);
  }
  const cleanSrc = t.is_local
    ? '本地曲库'
    : (sourceMap.get(t.source_id)?.short || String(t.source || '').replace(/Client$/i, '').trim() || '');
  if (cleanSrc && !/#\d+/.test(cleanSrc)) {
    badges.push(`<span>${esc(cleanSrc)}</span>`);
  } else if (t.source_label && !/#\d+/.test(t.source_label)) {
    badges.push(`<span>${esc(t.source_label.split('·')[0].trim())}</span>`);
  }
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
      album: t.album || t.source_label || 'Attune',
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
  return String(v || '')
    .replace(/\\u0026/gi, '&')
    .replace(/\\u0027/gi, "'")
    .replace(/\\u003d/gi, '=')
    .replace(/&amp;/gi, '&')
    .replace(/\s*[\[\(【（]\s*(?:music\.migu\.cn|migu\.cn|migu\s*music|kuwo\.cn|kugou\.com|music\.163\.com|y\.qq\.com)\s*[\]\)】）]\s*/ig, '')
    .trim();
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
    const dlBtn = row.querySelector('.a-dl');
    if (dlBtn) {
      dlBtn.classList.remove('busy');
      dlBtn.classList.add('done');
      dlBtn.innerHTML = SVG.check;
      dlBtn.title = '已下载到本地曲库';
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
    return;
  }
  // Duration-locked auto-realignment: if actual audio duration differs from lyric lookup duration by >8s, snap cleanly ONCE!
  if (cur && isFinite(d) && d > 30) {
    const rkey = `${cur.track_id || cur.song_name}::${Math.round(d)}`;
    const maxLrcT = lyricLines.length ? (lyricLines[lyricLines.length - 1].t || 0) : 0;
    const durMismatch = (lyricFetchedDuration <= 20 && lyricLines.length > 0 && (maxLrcT > d + 9 || maxLrcT < d * 0.48))
      || (lyricFetchedDuration > 20 && Math.abs(lyricFetchedDuration - d) > 8);
    if (durMismatch && lyricAutoRealignedKey !== rkey) {
      lyricAutoRealignedKey = rkey;
      loadLyrics(cur, false, d);
    }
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

function syncSleepQuickUI(shortTxt = '') {
  const btn = $('#sleepQuickBtn');
  const tag = $('#sleepMiniTag');
  if (btn) btn.classList.toggle('on', Boolean(sleepMode));
  if (tag) {
    tag.textContent = shortTxt;
    tag.hidden = !shortTxt;
  }
  if ($('#sbSleepPill')) {
    $('#sbSleepPill').hidden = !shortTxt;
    if ($('#sbSleepPillTxt')) $('#sbSleepPillTxt').textContent = shortTxt ? `睡眠定时 · ${shortTxt}` : '';
  }
  syncSidebarLiveContainer();
}

function syncSidebarLiveContainer() {
  const box = $('#sidebarLiveStatus');
  if (!box) return;
  const anyVisible = ($('#sbAmbPill') && !$('#sbAmbPill').hidden) || ($('#sbSleepPill') && !$('#sbSleepPill').hidden);
  box.hidden = !anyVisible;
}
if ($('#sbSleepPill')) {
  $('#sbSleepPill').onclick = () => { closeAllMenus(); $('#sleepModal').hidden = false; };
}

function clearSleepTimer() {
  sleepMode = null; sleepEndAt = 0;
  if (sleepInterval) { clearInterval(sleepInterval); sleepInterval = null; }
  $('#sleepStatusText').textContent = '当前未开启定时';
  syncSleepQuickUI('');
  updateMoreDot();
}

function setSleepTimer(val) {
  clearSleepTimer();
  if (val === '0') { toast('已关闭睡眠定时'); return; }
  if (val === 'track') {
    sleepMode = 'track';
    $('#sleepStatusText').textContent = '播完当前曲目后自动暂停';
    syncSleepQuickUI('1首');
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
      const remMin = Math.ceil(remMs / 60000);
      $('#sleepStatusText').textContent = `将在约 ${remMin} 分钟后暂停播放`;
      syncSleepQuickUI(`${remMin}m`);
    };
    tick();
    sleepInterval = setInterval(tick, 10000);
    updateMoreDot();
    toast(`已开启 ${mins} 分钟睡眠定时`);
  }
}

if ($('#sleepQuickBtn')) $('#sleepQuickBtn').onclick = () => { closeAllMenus(); $('#sleepModal').hidden = false; };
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
    const map = JSON.parse(localStorage.getItem('attune_lrc_offsets') || '{}');
    const v = Number(map[track.track_id]);
    return isFinite(v) ? v : 0;
  } catch { return 0; }
}
function saveLyricOffset(track, off) {
  if (!track || !track.track_id) return;
  try {
    const map = JSON.parse(localStorage.getItem('attune_lrc_offsets') || '{}');
    if (Math.abs(off) < 0.05) delete map[track.track_id];
    else map[track.track_id] = off;
    const keys = Object.keys(map);
    if (keys.length > 200) delete map[keys[0]];
    localStorage.setItem('attune_lrc_offsets', JSON.stringify(map));
  } catch {}
}

function renderLyricCandidate(lrcText, srcLabel) {
  const targets = [$('#lyricsScroll'), $('#immersiveLyricsScroll')];
  const parsed = parseLRC(lrcText || '');
  lyricLines = parsed.lines;
  lyricIsTimed = parsed.timed;
  lyricSourceLabel = srcLabel || (parsed.timed ? '同步歌词' : '纯文本歌词');

  if ($('#lyricSourceTag')) {
    $('#lyricSourceTag').textContent = lyricLines.length
      ? (lyricIsTimed ? lyricSourceLabel : `${lyricSourceLabel} · 跟随进度滚动`)
      : '暂未匹配到歌词';
  }
  if ($('#immLyricSrcMeta')) {
    $('#immLyricSrcMeta').textContent = lyricLines.length
      ? `${lyricSourceLabel} · 偏移 ${lyricOffset >= 0 ? '+' : ''}${lyricOffset.toFixed(1)}s`
      : '暂未匹配到歌词，可点击「多源重搜」';
  }
  if ($('#lyricCycleAltBtn')) {
    $('#lyricCycleAltBtn').hidden = lyricAlts.length < 2;
    $('#lyricCycleAltBtn').textContent = `切换时间轴版本 (${lyricAltIdx + 1}/${lyricAlts.length})`;
  }
  if ($('#immLrcCycleAltBtn')) {
    $('#immLrcCycleAltBtn').hidden = lyricAlts.length < 2;
    $('#immLrcCycleAltBtn').textContent = `切换备用时间轴 (${lyricAltIdx + 1}/${lyricAlts.length})`;
  }
  if (!lyricLines.length) {
    targets.forEach(s => { s.innerHTML = '<div class="empty">暂未找到同步歌词，可点右上角时钟图标重搜</div>'; });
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
        d.title = '双击跳转到此句';
        d.ondblclick = (ev) => {
          ev.stopPropagation();
          if (isFinite(audio.duration)) audio.currentTime = Math.max(0, l.t - lyricOffset);
        };
      }
      scroll.appendChild(d);
    });
  });
  syncLyric(getRealPlaybackTime(), true);
  pushNativeLyric(true);
}

async function loadLyrics(trackOrToken, forceRefresh = false, exactDurOverride = 0) {
  const reqId = ++lyricRequestId;
  lyricLines = []; lyricActive = -1; lyricIsTimed = true; lyricSourceLabel = '';
  lyricAlts = []; lyricAltIdx = 0;
  const targets = [$('#lyricsScroll'), $('#immersiveLyricsScroll')];
  targets.forEach(s => { s.innerHTML = '<div class="empty">正在并发匹配精确时间轴歌词…</div>'; s.scrollTop = 0; });
  $('#npMiniLyric').textContent = '';

  const track = (typeof trackOrToken === 'object' && trackOrToken) ? trackOrToken : currentTrack();
  lyricOffset = loadSavedLyricOffset(track);
  const token = typeof trackOrToken === 'string' ? trackOrToken : (track && track.token);
  const refreshQ = forceRefresh ? '1' : '0';
  const durVal = exactDurOverride > 20
    ? exactDurOverride
    : ((isFinite(audio.duration) && audio.duration > 20 && currentTrack() === track) ? audio.duration : (Number(track && track.duration_sec) || parseDurSecs(track && track.duration) || 0));
  lyricFetchedDuration = durVal;

  // Instant 0ms render when next-track silent lyric prefetch already warmed this song!
  if (!forceRefresh && !exactDurOverride && track && track.track_id && prefetchedLyrics.has(track.track_id)) {
    const data = prefetchedLyrics.get(track.track_id);
    if (data && data.lyric) {
      lyricAlts = Array.isArray(data.alternatives) && data.alternatives.length
        ? data.alternatives
        : [{ lyric: data.lyric, source: data.source || '同步歌词' }];
      lyricAltIdx = 0;
      renderLyricCandidate(data.lyric, data.source || '');
      return;
    }
  }

  let url = '';
  if (token && !(track && track.is_local)) {
    url = `/api/lyric/${encodeURIComponent(token)}?refresh=${refreshQ}&duration=${encodeURIComponent(Math.round(durVal))}`;
  } else if (track && track.song_name) {
    const p = new URLSearchParams({
      song: track.song_name || '',
      artist: track.singers || '',
      source_id: track.source_id || '',
      identifier: track.identifier || '',
      local_path: track.local_path || '',
      duration: String(Math.round(durVal)),
      refresh: refreshQ,
    });
    url = `/api/lyric/lookup?${p.toString()}`;
  } else {
    targets.forEach(s => { s.innerHTML = '<div class="empty">暂无歌词</div>'; });
    return;
  }

  try {
    const data = await fetch(url).then(r => r.json());
    if (reqId !== lyricRequestId) return;
    lyricAlts = Array.isArray(data.alternatives) && data.alternatives.length
      ? data.alternatives
      : (data.lyric ? [{ lyric: data.lyric, source: data.source || '同步歌词' }] : []);
    lyricAltIdx = 0;
    renderLyricCandidate(data.lyric || '', data.source || '');
  } catch {
    if (reqId !== lyricRequestId) return;
    targets.forEach(s => { s.innerHTML = '<div class="empty">歌词加载失败，可点右上角时钟图标重试</div>'; });
    if ($('#lyricSourceTag')) $('#lyricSourceTag').textContent = '歌词加载失败';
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
  const WATERMARK = /^(@migu\s*music@|migu\s*music|qq音乐|酷我音乐|酷狗音乐|网易云音乐)$/i;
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
/* Downloads & Two-Step Select-Then-Confirm Multi-Source Quality Picker */
/* ------------------------------------------------------------------ */
const DL_QUALITY_LABELS = { standard: '标准 128k', high: '极高 320k', lossless: '无损 FLAC', hires: 'Hi-Res 母带' };
const DL_TIER_ORDER = ['standard', 'high', 'lossless', 'hires'];
let defaultDlQuality = localStorage.getItem('attune_dl_quality') || 'high';
if (!DL_QUALITY_LABELS[defaultDlQuality]) defaultDlQuality = 'high';
let dlAskSingleQuality = localStorage.getItem('attune_dl_ask_single') !== 'false';
let pendingSingleDl = null; // { track, btn, replaceExisting }
let dlPickerReqId = 0;
let dlSelectedTier = defaultDlQuality;
let dlLoadedAlts = [];
let dlAvailableTiers = [];
let dlSelectedAltIdx = -1;

function syncDlQualityPrefsUI() {
  $$('#prefDlQualityTabs [data-pref-dlq]').forEach(b => b.classList.toggle('active', b.dataset.prefDlq === defaultDlQuality));
  if ($('#prefDlAskSingleChk')) $('#prefDlAskSingleChk').checked = dlAskSingleQuality;
  if ($('#batchQualitySel')) $('#batchQualitySel').value = defaultDlQuality;
}
syncDlQualityPrefsUI();
$$('#prefDlQualityTabs [data-pref-dlq]').forEach(b => {
  b.onclick = () => {
    defaultDlQuality = b.dataset.prefDlq;
    localStorage.setItem('attune_dl_quality', defaultDlQuality);
    syncDlQualityPrefsUI();
    toast(`默认下载音质已设为：${DL_QUALITY_LABELS[defaultDlQuality]}`);
  };
});
if ($('#prefDlAskSingleChk')) {
  $('#prefDlAskSingleChk').onchange = () => {
    dlAskSingleQuality = $('#prefDlAskSingleChk').checked;
    localStorage.setItem('attune_dl_ask_single', String(dlAskSingleQuality));
  };
}

function inferAltTier(alt) {
  if (!alt) return 'high';
  if (alt.quality_tier && DL_QUALITY_LABELS[alt.quality_tier]) return alt.quality_tier;
  const sz = Number(alt.file_size_bytes || 0);
  if (alt.lossless || ['flac', 'wav', 'ape'].includes(String(alt.ext || '').toLowerCase())) {
    return sz >= 42 * 1024 * 1024 ? 'hires' : 'lossless';
  }
  return (sz > 0 && sz < 5.5 * 1024 * 1024) ? 'standard' : 'high';
}

function pickBestAltIndexForTier(alts, tier) {
  if (!alts || !alts.length) return -1;
  const isStudio = (a) => !a.version_tag || a.version_tag === '正式原版';
  // 1. Exact tier match among Official Studio Releases
  let idx = alts.findIndex(a => isStudio(a) && inferAltTier(a) === tier);
  if (idx >= 0) return idx;
  // 2. If user clicked 'lossless' and a platform offers 'hires' FLAC (24-bit lossless!), match it
  if (tier === 'lossless') {
    idx = alts.findIndex(a => isStudio(a) && inferAltTier(a) === 'hires');
    if (idx >= 0) return idx;
  }
  if (tier === 'hires') {
    idx = alts.findIndex(a => isStudio(a) && inferAltTier(a) === 'lossless');
    if (idx >= 0) return idx;
  }
  // 3. Exact tier match including Live
  idx = alts.findIndex(a => inferAltTier(a) === tier);
  if (idx >= 0) return idx;
  // 4. Highest available Official Studio Release
  const wantRank = DL_TIER_ORDER.indexOf(tier);
  let bestIdx = 0, bestDist = 99;
  alts.forEach((a, i) => {
    const r = DL_TIER_ORDER.indexOf(inferAltTier(a));
    const dist = Math.abs(r - wantRank) + (isStudio(a) ? 0 : 4);
    if (dist < bestDist) { bestDist = dist; bestIdx = i; }
  });
  return bestIdx;
}

function syncDlPickerSelectionUI() {
  $$('.dlq-opt').forEach(btn => {
    const q = btn.dataset.dlq;
    btn.classList.toggle('active', q === dlSelectedTier);
    const hasExact = dlAvailableTiers.includes(q) || (q === 'lossless' && dlAvailableTiers.includes('hires'));
    btn.classList.toggle('has-tier', dlLoadedAlts.length > 0 && hasExact);
    btn.classList.toggle('unavailable', dlLoadedAlts.length > 0 && !hasExact);
    const em = btn.querySelector('.dlq-avail');
    if (em) {
      em.textContent = !dlLoadedAlts.length ? '' : (hasExact ? '有源' : '无此档');
    }
  });

  $$('#dlqSourcesList .dlq-src-item').forEach(el => {
    el.classList.toggle('selected', Number(el.dataset.altIdx) === dlSelectedAltIdx);
  });

  const sumEl = $('#dlqSelSummary');
  const cfmBtn = $('#dlqConfirmBtn');
  const isReplace = Boolean(pendingSingleDl && pendingSingleDl.replaceExisting);
  if (dlSelectedAltIdx >= 0 && dlLoadedAlts[dlSelectedAltIdx]) {
    const alt = dlLoadedAlts[dlSelectedAltIdx];
    const altTier = inferAltTier(alt);
    const tierLbl = alt.quality_label || DL_QUALITY_LABELS[altTier] || '极高 320k';
    const platLbl = alt.source_label || alt.source || '官方音源';
    const vLbl = alt.version_tag || '正式原版';
    const szStr = alt.file_size ? ` · ${alt.file_size}` : '';
    const fallbackNote = (altTier !== dlSelectedTier && !(dlSelectedTier === 'lossless' && altTier === 'hires'))
      ? `（当前最高可下 ${tierLbl}）`
      : '';
    if (sumEl) sumEl.textContent = `已选：${platLbl} · ${vLbl} · ${tierLbl}${szStr}${fallbackNote}`;
    if (cfmBtn) cfmBtn.textContent = `${isReplace ? '替换版本' : '立即下载'} · ${platLbl.replace(/音乐$/, '')} ${(alt.ext || 'mp3').toUpperCase()}`;
  } else {
    if (sumEl) sumEl.textContent = `已选：优先匹配正式原版 · ${DL_QUALITY_LABELS[dlSelectedTier] || '极高 320k'}`;
    if (cfmBtn) cfmBtn.textContent = isReplace ? '替换本地版本' : `立即下载 (${DL_QUALITY_LABELS[dlSelectedTier] || '极高'})`;
  }
}

function renderDlPickerList() {
  const listEl = $('#dlqSourcesList');
  const cntEl = $('#dlqSrcCount');
  if (!listEl) return;
  if (!dlLoadedAlts.length) {
    if (cntEl) cntEl.textContent = '智能匹配';
    listEl.innerHTML = `<div class="dlq-loading">未检索到多平台明细，点击右下角「立即下载」将自动匹配最佳音源</div>`;
    syncDlPickerSelectionUI();
    return;
  }
  if (cntEl) cntEl.textContent = `${dlLoadedAlts.length} 个正式/可选音源`;
  listEl.innerHTML = '';

  // Order rows so candidates matching active quality tier appear right at the top while keeping all platforms selectable!
  const orderedIndices = dlLoadedAlts.map((_, i) => i).sort((ia, ib) => {
    const a = dlLoadedAlts[ia], b = dlLoadedAlts[ib];
    const ta = inferAltTier(a), tb = inferAltTier(b);
    const matchA = ta === dlSelectedTier || (dlSelectedTier === 'lossless' && ta === 'hires');
    const matchB = tb === dlSelectedTier || (dlSelectedTier === 'lossless' && tb === 'hires');
    if (matchA !== matchB) return matchA ? -1 : 1;
    return ia - ib;
  });

  orderedIndices.forEach(idx => {
    const alt = dlLoadedAlts[idx];
    const tier = inferAltTier(alt);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dlq-src-item' + (idx === dlSelectedAltIdx ? ' selected' : '');
    btn.dataset.altIdx = String(idx);
    btn.title = '单击选中此音源版本 · 双击直接开始下载';
    const isStudio = !alt.version_tag || alt.version_tag === '正式原版';
    const vtagHtml = isStudio
      ? `<span class="dlq-pill studio">正式原版</span>`
      : `<span class="dlq-pill">${esc(alt.version_tag)}</span>`;
    const qualCls = tier === 'hires' ? 'hires' : (alt.lossless ? 'll' : '');
    const qualTxt = tier === 'hires' ? 'Hi-Res' : (alt.lossless ? 'FLAC' : (tier === 'standard' ? '128k MP3' : '320k MP3'));
    btn.innerHTML = `
      <span class="dlq-radio" aria-hidden="true"></span>
      <div class="dlq-src-main">
        <div class="dlq-src-title">${esc(alt.song_name)} · ${esc(alt.singers)}</div>
        <div class="dlq-src-sub">${esc(cleanAlbum(alt.album))} · ${esc(cleanDur(alt.duration, alt.duration_sec))}${alt.file_size ? ' · ' + esc(alt.file_size) : ''}</div>
      </div>
      <div class="dlq-src-badges">
        ${vtagHtml}
        <span class="dlq-pill ${qualCls}">${esc(qualTxt)}</span>
        <span class="dlq-pill plat">${esc(alt.source_label || alt.source)}</span>
      </div>`;
    btn.onclick = () => {
      dlSelectedAltIdx = idx;
      dlSelectedTier = tier;
      syncDlPickerSelectionUI();
    };
    btn.ondblclick = () => {
      dlSelectedAltIdx = idx;
      dlSelectedTier = tier;
      confirmSingleDownloadSelection();
    };
    listEl.appendChild(btn);
  });
  syncDlPickerSelectionUI();
  const selEl = listEl.querySelector('.dlq-src-item.selected');
  if (selEl) selEl.scrollIntoView({ block: 'nearest' });
}

async function loadDownloadSourcePicker(track, reqId) {
  const listEl = $('#dlqSourcesList');
  const cntEl = $('#dlqSrcCount');
  if (!listEl) return;
  dlLoadedAlts = [];
  dlAvailableTiers = [];
  dlSelectedAltIdx = -1;
  listEl.innerHTML = `<div class="dlq-loading"><span class="spin"></span> 正在并发探测 QQ / 网易云 / 酷狗 / 酷我 / 汽水正式原版…</div>`;
  if (cntEl) cntEl.textContent = '检索中…';
  syncDlPickerSelectionUI();
  try {
    const data = await fetch('/api/alternatives', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        song_name: track.song_name,
        singers: track.singers,
        duration_sec: track.duration_sec || 0,
        duration: track.duration || '',
        track_id: track.track_id,
      }),
    }).then(r => r.json());
    if (reqId !== dlPickerReqId) return;
    dlLoadedAlts = data.alternatives || [];
    dlAvailableTiers = Array.isArray(data.available_tiers) && data.available_tiers.length
      ? data.available_tiers
      : [...new Set(dlLoadedAlts.map(inferAltTier))];
    dlSelectedAltIdx = pickBestAltIndexForTier(dlLoadedAlts, dlSelectedTier);
    renderDlPickerList();
  } catch {
    if (reqId !== dlPickerReqId) return;
    if (cntEl) cntEl.textContent = '检索超时';
    listEl.innerHTML = `<div class="dlq-loading">检索超时，点击右下角「立即下载」将按所选音质直接下载</div>`;
    syncDlPickerSelectionUI();
  }
}

function closeDlQualityModal() {
  if ($('#dlQualityBackdrop')) $('#dlQualityBackdrop').hidden = true;
  pendingSingleDl = null;
}

function confirmSingleDownloadSelection() {
  const target = pendingSingleDl;
  const remember = $('#dlqSkipNextChk') && $('#dlqSkipNextChk').checked;
  if (remember) {
    defaultDlQuality = dlSelectedTier;
    dlAskSingleQuality = false;
    localStorage.setItem('attune_dl_quality', defaultDlQuality);
    localStorage.setItem('attune_dl_ask_single', 'false');
    syncDlQualityPrefsUI();
  }
  closeDlQualityModal();
  if (!target || !target.track) return;
  if (dlSelectedAltIdx >= 0 && dlLoadedAlts[dlSelectedAltIdx]) {
    const chosenAlt = dlLoadedAlts[dlSelectedAltIdx];
    const chosenTier = inferAltTier(chosenAlt);
    startDownload(chosenAlt, target.btn, false, chosenTier, {
      exactSource: true,
      forceReplace: Boolean(target.replaceExisting),
    });
  } else {
    startDownload(target.track, target.btn, false, dlSelectedTier, {
      forceReplace: Boolean(target.replaceExisting),
    });
  }
}

function requestSingleDownload(track, anchorBtn = null, pt = null) {
  if (!track) return;
  const already = Boolean(track.is_local || isTrackDownloaded(track));
  const dlTargetTrack = track.is_local
    ? {
        song_name: track.song_name,
        singers: track.singers,
        album: track.album || '',
        duration: track.duration || '',
        duration_sec: track.duration_sec || 0,
        track_id: `redl:${trackDlKey(track) || Date.now()}`,
        is_local: false,
      }
    : track;
  if (!dlAskSingleQuality && !already) {
    startDownload(dlTargetTrack, anchorBtn, false, defaultDlQuality);
    return;
  }
  closeAllMenus();
  pendingSingleDl = { track: dlTargetTrack, btn: anchorBtn, replaceExisting: already };
  dlSelectedTier = defaultDlQuality;
  dlLoadedAlts = [];
  dlAvailableTiers = [];
  dlSelectedAltIdx = -1;
  const pop = $('#dlQualityPop');
  $('#dlqTrackTitle').textContent = already
    ? `替换本地版本 ·《${stripSiteWm(track.song_name)}》`
    : `下载《${stripSiteWm(track.song_name)}》`;
  if ($('#dlqConfirmBtn')) $('#dlqConfirmBtn').textContent = already ? '确认替换' : '立即下载';
  if ($('#dlqSkipNextChk')) $('#dlqSkipNextChk').checked = false;
  syncDlPickerSelectionUI();
  if (pop) {
    pop.style.left = '';
    pop.style.top = '';
    pop.hidden = false;
  }
  if ($('#dlQualityBackdrop')) $('#dlQualityBackdrop').hidden = false;
  loadDownloadSourcePicker(track, ++dlPickerReqId);
}

if ($('#dlQualityPop')) $('#dlQualityPop').addEventListener('click', (e) => e.stopPropagation());
if ($('#dlQualityBackdrop')) {
  $('#dlQualityBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'dlQualityBackdrop') {
      const pop = $('#dlQualityPop');
      if (pop) {
        pop.classList.remove('shake-lock');
        void pop.offsetWidth;
        pop.classList.add('shake-lock');
      }
    }
  });
}
if ($('#dlqCloseBtn')) $('#dlqCloseBtn').onclick = closeDlQualityModal;
if ($('#dlqCancelBtn')) $('#dlqCancelBtn').onclick = closeDlQualityModal;
if ($('#dlqConfirmBtn')) $('#dlqConfirmBtn').onclick = () => confirmSingleDownloadSelection();
$$('.dlq-opt').forEach(btn => {
  btn.onclick = () => {
    dlSelectedTier = btn.dataset.dlq || defaultDlQuality;
    if (dlLoadedAlts.length) {
      dlSelectedAltIdx = pickBestAltIndexForTier(dlLoadedAlts, dlSelectedTier);
      renderDlPickerList();
    } else {
      syncDlPickerSelectionUI();
    }
  };
});

/* Floating Live Visual Download Progress Capsule State */
const activeLiveDls = new Map();
let liveDlHideDismissed = false;
let liveDlDoneTimer = null;

function renderLiveDlCapsule(finishedTitle = '', isError = false, errMsg = '') {
  const cap = $('#liveDlCapsule');
  if (!cap) return;
  const ring = $('#liveDlRingFg');
  const pctEl = $('#liveDlPctTxt');
  const titleEl = $('#liveDlTitleTxt');
  const tagEl = $('#liveDlQueueTag');
  const barEl = $('#liveDlBarFill');
  const metaEl = $('#liveDlMetaTxt');
  const CIRC = 94.25;

  if (activeLiveDls.size > 0) {
    clearTimeout(liveDlDoneTimer);
    cap.classList.remove('is-done');
    if (!liveDlHideDismissed) cap.hidden = false;
    const entries = [...activeLiveDls.values()];
    const cur = entries[entries.length - 1];
    const pct = Math.max(2, Math.min(99, Math.round(cur.pct || 0)));
    if (ring) ring.style.strokeDashoffset = (CIRC * (1 - pct / 100)).toFixed(2);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (titleEl) titleEl.textContent = `正在下载《${cur.title}》`;
    if (tagEl) {
      tagEl.hidden = activeLiveDls.size <= 1;
      if (activeLiveDls.size > 1) tagEl.textContent = `队列 ${activeLiveDls.size} 首`;
    }
    const sizePart = cur.total > 0 ? `${mb(cur.done)} / ${mb(cur.total)}` : (cur.done > 0 ? mb(cur.done) : '正在连接音源…');
    const spdPart = cur.speed > 0 ? ` · ${mb(cur.speed)}/s` : '';
    if (metaEl) metaEl.textContent = `${cur.meta ? cur.meta + ' · ' : ''}${sizePart}${spdPart}`;
    return;
  }

  if (finishedTitle) {
    cap.classList.toggle('is-done', !isError);
    if (!liveDlHideDismissed) cap.hidden = false;
    const pct = isError ? 0 : 100;
    if (ring) ring.style.strokeDashoffset = (CIRC * (1 - pct / 100)).toFixed(2);
    if (pctEl) pctEl.textContent = isError ? '!' : '100%';
    if (barEl) barEl.style.width = isError ? '0%' : '100%';
    if (tagEl) tagEl.hidden = true;
    if (titleEl) titleEl.textContent = isError ? `下载失败：《${finishedTitle}》` : `下载完成：《${finishedTitle}》`;
    if (metaEl) metaEl.textContent = isError ? (errMsg || '音源连接异常') : '已写入本地 / NAS 离线曲库';
    clearTimeout(liveDlDoneTimer);
    liveDlDoneTimer = setTimeout(() => {
      if (activeLiveDls.size === 0) cap.hidden = true;
    }, 3200);
  } else {
    cap.hidden = true;
  }
}

if ($('#liveDlOpenListBtn')) {
  $('#liveDlOpenListBtn').onclick = () => { setDock(true, 'downloads'); };
}
if ($('#liveDlHideBtn')) {
  $('#liveDlHideBtn').onclick = () => {
    liveDlHideDismissed = true;
    if ($('#liveDlCapsule')) $('#liveDlCapsule').hidden = true;
  };
}

async function startDownload(t, btn, silent = false, quality = defaultDlQuality, opts = {}) {
  if (!t || t.is_local) return;
  const exactSource = Boolean(opts && opts.exactSource);
  const forceReplace = Boolean(opts && opts.forceReplace);
  const dk = trackDlKey(t);
  if (!forceReplace && dk && downloadedTrackKeys.has(dk)) {
    if (!silent) toast(`《${stripSiteWm(t.song_name)}》已在本地曲库，再次点击下载图标可换源/升级无损`);
    return;
  }
  if (btn) btn.classList.add('busy');
  try {
    const res = await fetch('/api/download', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: t.token || null,
        track_id: t.track_id,
        track: t,
        quality,
        exact_source: exactSource,
        force: forceReplace,
      }),
    }).then(r => r.json());
    if (res.skipped || res.already_exists) {
      if (btn) btn.classList.remove('busy');
      const k = res.dl_key || dk;
      if (k) { downloadedTrackKeys.add(k); markRowDownloadedInDOM(k); }
      syncNowPlayingDlBtn();
      if (!silent) toast(res.message || `《${stripSiteWm(t.song_name)}》已在本地曲库中，自动跳过重复下载`);
      return;
    }
    if (res.error) { if (!silent) toast(res.error); if (btn) btn.classList.remove('busy'); return; }
    if (activeLiveDls.size === 0) liveDlHideDismissed = false;
    const srcLabel = res.source || cleanPlatformShort(t) || '';
    const qualLabel = DL_QUALITY_LABELS[quality] || '极高';
    const metaLabel = [srcLabel, qualLabel].filter(Boolean).join(' · ');
    const item = addDlItem(t, srcLabel, qualLabel);
    await new Promise((resolve) => trackDownload(res.download_id, item, btn, t, resolve, metaLabel));
  } catch {
    if (!silent) toast('下载启动失败'); if (btn) btn.classList.remove('busy');
  }
}

function addDlItem(t, srcName = '', qualLabel = '') {
  const list = $('#dlList');
  const empty = list.querySelector('.dl-empty'); if (empty) empty.remove();
  const li = document.createElement('li');
  li.className = 'dl-item';
  const metaBadge = [srcName, qualLabel].filter(Boolean).join(' · ');
  li.innerHTML = `
    <div class="dl-name">${esc(t.song_name)} · ${esc(t.singers)}</div>
    ${metaBadge ? `<div style="font-size:10.5px;color:var(--muted);margin-top:2px">${esc(metaBadge)}</div>` : ''}
    <div class="dl-bar"><i></i></div>
    <div class="dl-stat"><span class="prog">准备中…</span><span class="s"></span></div>`;
  list.prepend(li);
  dlCount++;
  $('#tabDlCount').textContent = String(dlCount);
  updateMoreDot();
  return li;
}

function trackDownload(id, item, btn, trackObj = null, onFinish = null, metaLabel = '') {
  let settled = false;
  const songTitle = stripSiteWm((trackObj && trackObj.song_name) || '音频');
  activeLiveDls.set(id, { title: songTitle, meta: metaLabel, done: 0, total: 0, speed: 0, pct: 4 });
  renderLiveDlCapsule();
  const doneCb = () => { if (!settled) { settled = true; onFinish && onFinish(); } };
  const es = new EventSource(`/api/download/${id}/progress`);
  es.addEventListener('progress', (ev) => {
    const d = JSON.parse(ev.data);
    const bar = item.querySelector('.dl-bar i');
    const prog = item.querySelector('.prog');
    const s = item.querySelector('.s');
    if (d.status === 'error') {
      item.classList.add('error'); prog.textContent = '失败';
      const msg = (d.message || '').slice(0, 28);
      s.textContent = msg;
      activeLiveDls.delete(id);
      renderLiveDlCapsule(songTitle, true, msg);
      es.close(); if (btn) btn.classList.remove('busy'); doneCb(); return;
    }
    const total = d.total || 0, done = d.downloaded || 0;
    const pct = total ? Math.min(100, done / total * 100) : 16;
    bar.style.width = pct + '%';
    prog.textContent = mb(done) + (total ? ' / ' + mb(total) : '');
    if (d.status === 'downloading' && d.speed) s.textContent = mb(d.speed) + '/s';
    if (activeLiveDls.has(id)) {
      activeLiveDls.set(id, { title: songTitle, meta: metaLabel, done, total, speed: d.speed || 0, pct });
      renderLiveDlCapsule();
    }
    if (d.status === 'done') {
      item.classList.add('done'); bar.style.width = '100%';
      prog.textContent = mb(d.total || done); s.textContent = '完成';
      const a = document.createElement('a');
      a.className = 'dl-save'; a.href = `/api/file/${id}`; a.textContent = '浏览器另存';
      a.setAttribute('download', '');
      item.appendChild(a);
      activeLiveDls.delete(id);
      renderLiveDlCapsule(songTitle, false);
      es.close(); if (btn) btn.classList.remove('busy'); doneCb();
      if (trackObj) {
        const dk = trackDlKey(trackObj);
        if (dk) { downloadedTrackKeys.add(dk); markRowDownloadedInDOM(dk); }
        syncNowPlayingDlBtn();
      }
      loadStats();
      if (activeView === 'local') loadLocalLibrary();
    }
  });
  es.onerror = () => {
    activeLiveDls.delete(id);
    renderLiveDlCapsule();
    es.close(); if (btn) btn.classList.remove('busy'); doneCb();
  };
}
function mb(b) { return (b / 1048576).toFixed(1) + 'MB'; }

/* ------------------------------------------------------------------ */
/* Cookies inside Preferences                                          */
/* ------------------------------------------------------------------ */
const COOKIE_SOURCES = [
  { id: 'QQMusicClient',      label: 'QQ音乐 (QQMusicClient)' },
  { id: 'NeteaseMusicClient', label: '网易云音乐 (NeteaseMusicClient)' },
  { id: 'KugouMusicClient',   label: '酷狗音乐 (KugouMusicClient)' },
  { id: 'SodaMusicClient',    label: '汽水音乐 (SodaMusicClient)' },
  { id: 'AppleMusicClient',   label: 'Apple Music (AppleMusicClient)' },
];

async function loadCookieFields() {
  try {
    const { cookies } = await fetch('/api/settings/cookies').then(r => r.json());
    const wrap = $('#cookieFields');
    wrap.innerHTML = '';
    COOKIE_SOURCES.forEach(s => {
      const div = document.createElement('div');
      div.className = 'cookie-field';
      div.innerHTML = `<label>${esc(s.label)}</label><textarea data-sid="${esc(s.id)}" placeholder="留空则使用默认无登录态">${esc((cookies || {})[s.id] || '')}</textarea>`;
      wrap.appendChild(div);
    });
  } catch {}
}

$('#cookieSaveBtn').onclick = async () => {
  const mapping = {};
  $$('#cookieFields textarea').forEach(ta => { const v = ta.value.trim(); if (v) mapping[ta.dataset.sid] = v; });
  await fetch('/api/settings/cookies', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cookies: mapping }),
  });
  toast('音源 Cookie 设置已保存');
};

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
    if ($('#dlQualityBackdrop') && !$('#dlQualityBackdrop').hidden) { closeDlQualityModal(); return; }
    const modals = ['#storageDirModal', '#coffeeModal', '#prefsModal', '#eqModal', '#altModal', '#sourcesModal', '#addToPlModal', '#sleepModal', '#reportModal', '#tasteModal'];
    for (const sel of modals) {
      if ($(sel) && !$(sel).hidden) { $(sel).hidden = true; syncSidebarQuickActives(); return; }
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

/* ------------------------------------------------------------------ */
/* Attune 知音 · Search Landing Inspiration Hub                        */
/* (Hourly Bilingual Quote + Blind Box + Web Audio Ambient + Quiz + Hot Comment) */
/* ------------------------------------------------------------------ */
let currentQuoteData = null;
let quoteLastHourKey = '';
let homeQuizPool = [];
let homeQuizIdx = 0;
let homeQuizStreak = Number(localStorage.getItem('attune_quiz_streak') || 0);
let homeQuizAnswered = false;
let blindboxMood = 'random';
let activeHomeComment = null;

function renderAttuneQuote(q) {
  if (!q) return;
  currentQuoteData = q;
  if ($('#aqZh')) $('#aqZh').textContent = q.zh || '';
  if ($('#aqEn')) $('#aqEn').textContent = q.en || '';
  if ($('#aqCatPill')) $('#aqCatPill').textContent = q.cat || '此刻一言';
  if ($('#aqHourTag')) $('#aqHourTag').textContent = q.hour_label || '每小时更新';
  const citeParts = [q.author, q.source].filter(Boolean);
  if ($('#aqCite')) $('#aqCite').textContent = citeParts.length ? `—— ${citeParts.join(' · ')}` : '';
}

async function fetchAttuneQuote(refresh = false) {
  const btn = $('#aqRefreshBtn');
  if (btn && refresh) btn.disabled = true;
  try {
    const q = await fetch(`/api/quote${refresh ? '?refresh=1' : ''}`).then(r => r.json());
    if (q && q.ok) renderAttuneQuote(q);
  } catch {}
  if (btn) btn.disabled = false;
}

if ($('#aqRefreshBtn')) $('#aqRefreshBtn').onclick = () => fetchAttuneQuote(true);
if ($('#aqCopyBtn')) {
  $('#aqCopyBtn').onclick = () => {
    if (!currentQuoteData) return;
    const text = `${currentQuoteData.zh}\n${currentQuoteData.en}\n—— ${[currentQuoteData.author, currentQuoteData.source].filter(Boolean).join(' · ')}`;
    navigator.clipboard?.writeText(text).then(() => toast('已复制中英双语名句与出处')).catch(() => toast('复制失败'));
  };
}
if ($('#aqMoodPlayBtn')) {
  $('#aqMoodPlayBtn').onclick = () => {
    const q = (currentQuoteData && currentQuoteData.mood) || '高山流水 纯音乐';
    quickSearchKeyword(q);
  };
}

// Auto-update quote on the hour while app is open!
setInterval(() => {
  const hk = `${new Date().getFullYear()}-${new Date().getMonth()}-${new Date().getDate()}-${new Date().getHours()}`;
  if (quoteLastHourKey && quoteLastHourKey !== hk) {
    quoteLastHourKey = hk;
    fetchAttuneQuote(false);
  }
}, 60 * 1000);

/* --- Card 1: Lucky Sonic Blind Box --- */
$$('#blindboxMoods [data-bbmood]').forEach(btn => {
  btn.onclick = () => {
    blindboxMood = btn.dataset.bbmood || 'random';
    $$('#blindboxMoods [data-bbmood]').forEach(b => b.classList.toggle('active', b === btn));
    rollBlindBox();
  };
});

async function rollBlindBox() {
  const stage = $('#blindboxStage');
  const btn = $('#blindboxRollBtn');
  if (!stage) return;
  if (btn) { btn.disabled = true; btn.textContent = '开启中…'; }
  stage.innerHTML = `<div class="bb-empty"><span class="spin"></span> 正在从全网为你寻觅知音曲目…</div>`;
  try {
    const res = await fetch(`/api/discovery/blindbox?mood=${encodeURIComponent(blindboxMood)}`).then(r => r.json());
    if (!res.ok || !res.track) throw new Error('empty');
    const tr = normalizeTrackMeta(res.track);
    const cov = tr.cover_url ? `/api/cover-url?u=${encodeURIComponent(tr.cover_url)}` : '/static/assets/icons/attune_zen_ink.png';
    stage.innerHTML = `
      <div class="bb-result">
        <img class="bb-cov" src="${esc(cov)}" alt="" onerror="this.src='/static/assets/icons/attune_zen_ink.png'">
        <div class="bb-info">
          <strong>${esc(tr.song_name)}</strong>
          <small>${esc(tr.singers)} · ${esc(res.mood_label || '知音盲盒')}</small>
          <div class="bb-whisper">${esc(res.whisper || '')}</div>
        </div>
        <button type="button" class="btn-accent btn-xs" id="bbPlayNowBtn">播放</button>
      </div>`;
    const pb = stage.querySelector('#bbPlayNowBtn');
    if (pb) pb.onclick = () => { isRoamMode = false; startQueueFromList([tr], 0, `blindbox:${Date.now()}`); };
  } catch {
    stage.innerHTML = `<div class="bb-empty">盲盒暂时打盹，再点一次试试</div>`;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '再拆一枚'; }
  }
}
if ($('#blindboxRollBtn')) $('#blindboxRollBtn').onclick = rollBlindBox;

/* --- Card 2: Dynamic 12-Soundscape Web Audio Ambient Mixer (Gentle Default Gain + Master Volume + 6 Curated Scene Presets) --- */
const AMB_CATALOG = [
  { id: 'rain',        name: '细雨落窗', defVol: 32 },
  { id: 'cafe',        name: '街角咖啡', defVol: 30 },
  { id: 'fire',        name: '松木篝火', defVol: 28 },
  { id: 'ocean',       name: '深海潮汐', defVol: 30 },
  { id: 'wind',        name: '山间竹风', defVol: 28 },
  { id: 'stream',      name: '清泉溪流', defVol: 30 },
  { id: 'thunder',     name: '远山闷雷', defVol: 26 },
  { id: 'night',       name: '夏夜虫鸣', defVol: 26 },
  { id: 'birds',       name: '林间晨鸟', defVol: 28 },
  { id: 'vinyl_noise', name: '黑胶暖噪', defVol: 25 },
  { id: 'chime',       name: '古刹风铃', defVol: 25 },
  { id: 'focus',       name: '深潜冥想', defVol: 26 },
];
const AMB_NAMES = Object.fromEntries(AMB_CATALOG.map(x => [x.id, x.name]));
const AMB_PRESETS = {
  rain_study: { label: '雨夜书房', spec: { rain: 34, thunder: 22, fire: 26 } },
  cafe_noon:  { label: '午后咖啡馆', spec: { cafe: 32, rain: 22, vinyl_noise: 20 } },
  cabin_fire: { label: '木屋篝火', spec: { fire: 34, wind: 24, night: 20 } },
  bamboo_zen: { label: '竹林听泉', spec: { wind: 28, stream: 32, chime: 20 } },
  deep_sea:   { label: '深海冥想', spec: { ocean: 34, focus: 26 } },
};
const ambSavedVols = Object.fromEntries(AMB_CATALOG.map(x => [x.id, x.defVol]));
let ambMasterVol = Math.max(5, Math.min(100, Number(localStorage.getItem('attune_amb_master_vol') || 38)));
let ambPoolOffset = (() => {
  const h = new Date().getHours();
  if (h >= 6 && h < 11) return 4;   // Morning: bamboo wind, stream, birds...
  if (h >= 11 && h < 18) return 1;  // Afternoon: cafe, stream, ocean...
  return 0;                         // Evening/Night: rain, fire, thunder, night...
})();
let activeAmbPresetId = '';

const AttuneAmbient = (() => {
  let actx = null;
  const active = {}; // key -> { gain, kind, stop() }

  function ensureCtx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('Web Audio 不可用');
      actx = new AC();
    }
    if (actx.state === 'suspended') {
      actx.resume().catch(() => {});
    }
    return actx;
  }

  function makeSoundBuffer(ctx, kind) {
    const sr = ctx.sampleRate || 44100;
    const len = sr * 4;
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        const t = i / sr;
        if (kind === 'ocean') {
          last = (last + 0.025 * w) / 1.025;
          out[i] = Math.max(-1, Math.min(1, last * 4.5));
        } else if (kind === 'fire') {
          last = (last + 0.03 * w) / 1.03;
          const crackle = (Math.random() < 0.00055) ? ((Math.random() * 2 - 1) * 0.72) : 0;
          out[i] = Math.max(-1, Math.min(1, last * 4.2 + crackle));
        } else if (kind === 'thunder') {
          last = (last + 0.012 * w) / 1.012;
          const swell = 0.38 + 0.62 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (0.25 * t + ch * 0.17)), 2.4);
          out[i] = Math.max(-1, Math.min(1, last * 6.4 * swell));
        } else if (kind === 'stream') {
          b0 = 0.992 * b0 + w * 0.075;
          b1 = 0.945 * b1 + w * 0.165;
          const ripple = 0.58 + 0.42 * Math.sin(2 * Math.PI * (2.5 + ch * 0.4) * t) * Math.sin(2 * Math.PI * 5.25 * t);
          const bubble = (Math.random() < 0.00042) ? (Math.sin(2 * Math.PI * (900 + Math.random() * 500) * t) * 0.28) : 0;
          out[i] = Math.max(-1, Math.min(1, (b0 + b1) * 0.55 * ripple + bubble));
        } else if (kind === 'vinyl_noise') {
          last = (last + 0.055 * w) / 1.055;
          const dust = (Math.random() < 0.00032) ? ((Math.random() * 2 - 1) * 0.42) : 0;
          const wow = Math.sin(2 * Math.PI * 0.55 * t) * 0.03;
          out[i] = Math.max(-1, Math.min(1, last * 2.8 + dust + wow));
        } else if (kind === 'chime') {
          b0 = 0.996 * b0 + w * 0.036;
          const slot1 = (t + ch * 0.8) % 2.0;
          const slot2 = (t + 1.0 + ch * 0.4) % 4.0;
          const tone1 = slot1 < 0.95 ? Math.sin(2 * Math.PI * (ch === 0 ? 528 : 660) * slot1) * Math.exp(-slot1 * 4.4) * 0.20 : 0;
          const tone2 = slot2 < 1.1 ? Math.sin(2 * Math.PI * (ch === 0 ? 792 : 990) * slot2) * Math.exp(-slot2 * 3.8) * 0.16 : 0;
          out[i] = Math.max(-1, Math.min(1, b0 * 0.72 + tone1 + tone2));
        } else if (kind === 'focus') {
          last = (last + 0.016 * w) / 1.016;
          const hum = Math.sin(2 * Math.PI * (ch === 0 ? 136 : 140) * t) * 0.045;
          out[i] = Math.max(-1, Math.min(1, last * 5.2 + hum));
        } else if (kind === 'night') {
          const pulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * (ch === 0 ? 2.1 : 2.35) * t)), 6);
          const trill = Math.sin(2 * Math.PI * (ch === 0 ? 4150 : 4280) * t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 26 * t));
          last = (last + 0.02 * w) / 1.02;
          out[i] = Math.max(-1, Math.min(1, trill * pulse * 0.24 + last * 1.6));
        } else if (kind === 'birds') {
          b0 = 0.996 * b0 + w * 0.04;
          const slot = (t + ch * 1.1) % 2.0;
          let chirp = 0;
          if (slot > 0.35 && slot < 0.56) {
            const p = (slot - 0.35) / 0.21;
            const env = Math.sin(Math.PI * p);
            const f = 2200 + 950 * Math.sin(Math.PI * p * 1.3);
            chirp = Math.sin(2 * Math.PI * f * slot) * env * 0.26;
          } else if (slot > 0.62 && slot < 0.78) {
            const p = (slot - 0.62) / 0.16;
            const env = Math.sin(Math.PI * p);
            const f = 2750 - 600 * p;
            chirp = Math.sin(2 * Math.PI * f * slot) * env * 0.22;
          }
          out[i] = Math.max(-1, Math.min(1, b0 * 0.85 + chirp));
        } else if (kind === 'cafe') {
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          const murmur = (b0 + b1 + b2) * (0.28 + 0.14 * Math.sin(2 * Math.PI * (0.45 + ch * 0.18) * t));
          const clinkSlot = (t + ch * 1.7) % 3.2;
          const clink = (clinkSlot < 0.09) ? Math.sin(2 * Math.PI * 3180 * clinkSlot) * Math.exp(-clinkSlot * 42) * 0.22 : 0;
          out[i] = Math.max(-1, Math.min(1, murmur + clink));
        } else {
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.22;
          b6 = w * 0.115926;
          const drop = (kind === 'rain' && Math.random() < 0.00035) ? (Math.random() * 0.35) : 0;
          out[i] = Math.max(-1, Math.min(1, pink + drop));
        }
      }
      const xf = Math.min(4096, Math.floor(len / 8));
      for (let i = 0; i < xf; i++) {
        const alpha = i / xf;
        out[len - xf + i] = out[len - xf + i] * (1 - alpha) + out[i] * alpha;
      }
    }
    return buf;
  }

  function gainScale(kind) {
    return {
      rain: 0.28, ocean: 0.32, fire: 0.34, wind: 0.26,
      birds: 0.24, night: 0.20, cafe: 0.30, focus: 0.30,
      stream: 0.28, thunder: 0.34, vinyl_noise: 0.22, chime: 0.24,
    }[kind] || 0.28;
  }

  function computeEffectiveGain(kind, volPct) {
    const chCurve = Math.pow(Math.max(0, Math.min(100, Number(volPct) || 0)) / 100, 1.32);
    const masterCurve = Math.pow(Math.max(5, Math.min(100, ambMasterVol)) / 100, 1.18);
    return Math.max(0.002, chCurve * masterCurve * gainScale(kind));
  }

  function startSound(kind, volPct = 30) {
    const ctx = ensureCtx();
    const src = ctx.createBufferSource();
    src.buffer = makeSoundBuffer(ctx, kind);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    let lfo = null;
    const targetGain = computeEffectiveGain(kind, volPct);
    gain.gain.value = targetGain;

    if (kind === 'rain') {
      filter.type = 'bandpass'; filter.frequency.value = 1450; filter.Q.value = 0.45;
    } else if (kind === 'ocean') {
      filter.type = 'lowpass'; filter.frequency.value = 520;
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12; lfoGain.gain.value = 280;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
    } else if (kind === 'thunder') {
      filter.type = 'lowpass'; filter.frequency.value = 145;
    } else if (kind === 'stream') {
      filter.type = 'bandpass'; filter.frequency.value = 1120; filter.Q.value = 0.72;
    } else if (kind === 'vinyl_noise') {
      filter.type = 'bandpass'; filter.frequency.value = 920; filter.Q.value = 0.55;
    } else if (kind === 'fire') {
      filter.type = 'lowpass'; filter.frequency.value = 780;
    } else if (kind === 'cafe') {
      filter.type = 'bandpass'; filter.frequency.value = 680; filter.Q.value = 0.7;
    } else if (kind === 'focus') {
      filter.type = 'lowpass'; filter.frequency.value = 360;
    } else if (kind === 'birds' || kind === 'night' || kind === 'chime') {
      filter.type = 'highpass'; filter.frequency.value = 250;
    } else {
      filter.type = 'bandpass'; filter.frequency.value = 580; filter.Q.value = 1.25;
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.16; lfoGain.gain.value = 260;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
    }

    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(0);
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    active[kind] = {
      gain, kind, volPct,
      stop: () => {
        try {
          gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
          setTimeout(() => { try { src.stop(); src.disconnect(); if (lfo) { lfo.stop(); lfo.disconnect(); } } catch {} }, 320);
        } catch {}
      },
    };
  }

  function syncUI() {
    const names = Object.keys(active).map(k => AMB_NAMES[k] || k);
    const anyOn = names.length > 0;
    if ($('#ambStopAllBtn')) $('#ambStopAllBtn').hidden = !anyOn;
    $$('[data-amb-btn]').forEach(b => b.classList.toggle('on', Boolean(active[b.dataset.ambBtn])));
    $$('[data-amb-preset]').forEach(b => b.classList.toggle('active', anyOn && b.dataset.ambPreset === activeAmbPresetId));
    if ($('#sbAmbPill')) {
      $('#sbAmbPill').hidden = !anyOn;
      const sp = $('#sbAmbPill span');
      if (sp) sp.textContent = anyOn ? `声景：${names.slice(0, 2).join('+')} · 静音` : '';
    }
    syncSidebarLiveContainer();
  }

  return {
    isActive(kind) { return Boolean(active[kind]); },
    activeKeys() { return Object.keys(active); },
    syncUI,
    toggle(kind) {
      try {
        activeAmbPresetId = '';
        if (active[kind]) {
          active[kind].stop();
          delete active[kind];
          syncUI();
          toast(`已关闭伴听声景：${AMB_NAMES[kind] || kind}`);
        } else {
          const sl = $(`[data-amb-vol="${kind}"]`);
          const v = sl ? Math.max(15, Number(sl.value) || 42) : (ambSavedVols[kind] || 42);
          ambSavedVols[kind] = v;
          if (sl && Number(sl.value) < 15) sl.value = String(v);
          startSound(kind, v);
          syncUI();
          toast(`已开启伴听声景：${AMB_NAMES[kind] || kind}`);
        }
      } catch (err) {
        toast(`伴听声景启动失败：${err?.message || '请重试'}`);
      }
    },
    applyPreset(presetId, spec, label) {
      this.stopAll();
      activeAmbPresetId = presetId || '';
      Object.entries(spec).forEach(([k, v]) => {
        ambSavedVols[k] = v;
        const sl = $(`[data-amb-vol="${k}"]`);
        if (sl) sl.value = String(v);
        startSound(k, v);
      });
      renderAmbientPool(false);
if ($('#ambMasterVolRange')) {
  $('#ambMasterVolRange').value = String(ambMasterVol);
  if ($('#ambMasterVolVal')) $('#ambMasterVolVal').textContent = `${ambMasterVol}%`;
  $('#ambMasterVolRange').oninput = () => {
    const v = Number($('#ambMasterVolRange').value) || 38;
    if ($('#ambMasterVolVal')) $('#ambMasterVolVal').textContent = `${v}%`;
    AttuneAmbient.setMasterVol(v);
  };
}
      syncUI();
      toast(`已开启声景组合：${label}`);
    },
    setVol(kind, pct) {
      try {
        ambSavedVols[kind] = pct;
        if (pct <= 0) {
          if (active[kind]) { active[kind].stop(); delete active[kind]; syncUI(); }
          return;
        }
        if (!active[kind]) {
          startSound(kind, pct);
          syncUI();
          return;
        }
        active[kind].volPct = pct;
        if (!actx) return;
        if (actx.state === 'suspended') actx.resume().catch(() => {});
        active[kind].gain.gain.setTargetAtTime(computeEffectiveGain(kind, pct), actx.currentTime, 0.06);
      } catch {}
    },
    setMasterVol(masterPct) {
      ambMasterVol = Math.max(5, Math.min(100, Number(masterPct) || 38));
      localStorage.setItem('attune_amb_master_vol', String(ambMasterVol));
      if (!actx) return;
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      Object.values(active).forEach(node => {
        try {
          const vp = node.volPct ?? ambSavedVols[node.kind] ?? 30;
          node.gain.gain.setTargetAtTime(computeEffectiveGain(node.kind, vp), actx.currentTime, 0.05);
        } catch {}
      });
    },
    stopAll() {
      activeAmbPresetId = '';
      Object.keys(active).forEach(k => { active[k].stop(); delete active[k]; });
      syncUI();
    },
  };
})();

function renderAmbientPool(rotate = false) {
  const box = $('#ambientMixerList');
  if (!box) return;
  if (rotate) {
    ambPoolOffset = (ambPoolOffset + 4) % AMB_CATALOG.length;
  }
  const chosen = [];
  const seen = new Set();
  // Always keep currently playing soundscapes visible so user can adjust or mute them immediately
  AttuneAmbient.activeKeys().forEach(k => {
    const item = AMB_CATALOG.find(x => x.id === k);
    if (item && !seen.has(item.id) && chosen.length < 8) {
      seen.add(item.id);
      chosen.push(item);
    }
  });
  for (let i = 0; i < AMB_CATALOG.length && chosen.length < 8; i++) {
    const item = AMB_CATALOG[(ambPoolOffset + i) % AMB_CATALOG.length];
    if (!seen.has(item.id)) {
      seen.add(item.id);
      chosen.push(item);
    }
  }
  box.innerHTML = chosen.map(it => {
    const vol = ambSavedVols[it.id] ?? it.defVol;
    const isOn = AttuneAmbient.isActive(it.id);
    return `
      <div class="amb-row" data-amb="${esc(it.id)}">
        <button type="button" class="amb-toggle${isOn ? ' on' : ''}" data-amb-btn="${esc(it.id)}"><span class="amb-eq"><i></i><i></i><i></i></span><span>${esc(it.name)}</span></button>
        <input type="range" class="mac-range mac-range-sm amb-vol" data-amb-vol="${esc(it.id)}" min="0" max="100" value="${vol}">
      </div>`;
  }).join('');
  box.querySelectorAll('[data-amb-btn]').forEach(b => {
    b.onclick = () => AttuneAmbient.toggle(b.dataset.ambBtn);
  });
  box.querySelectorAll('[data-amb-vol]').forEach(sl => {
    sl.oninput = () => AttuneAmbient.setVol(sl.dataset.ambVol, Number(sl.value));
  });
}

renderAmbientPool(false);
if ($('#ambMasterVolRange')) {
  $('#ambMasterVolRange').value = String(ambMasterVol);
  if ($('#ambMasterVolVal')) $('#ambMasterVolVal').textContent = `${ambMasterVol}%`;
  $('#ambMasterVolRange').oninput = () => {
    const v = Number($('#ambMasterVolRange').value) || 38;
    if ($('#ambMasterVolVal')) $('#ambMasterVolVal').textContent = `${v}%`;
    AttuneAmbient.setMasterVol(v);
  };
}
$$('[data-amb-preset]').forEach(btn => {
  btn.onclick = () => {
    const pid = btn.dataset.ambPreset;
    const p = AMB_PRESETS[pid];
    if (!p) return;
    if (activeAmbPresetId === pid && AttuneAmbient.activeKeys().length > 0) {
      AttuneAmbient.stopAll();
      toast('已关闭当前伴听声景');
      return;
    }
    AttuneAmbient.applyPreset(pid, p.spec, p.label);
  };
});
if ($('#ambRotateBtn')) {
  $('#ambRotateBtn').onclick = () => {
    renderAmbientPool(true);
    AttuneAmbient.syncUI();
    toast('已轮换一批自然伴听白噪音');
  };
}
if ($('#ambStopAllBtn')) $('#ambStopAllBtn').onclick = () => { AttuneAmbient.stopAll(); toast('已关闭所有伴听声景'); };
if ($('#sbAmbPill')) $('#sbAmbPill').onclick = () => { AttuneAmbient.stopAll(); toast('已静音伴听白噪音'); };

/* --- Card 3: Interactive Lyric Trivia Mini-Game --- */
function renderHomeQuiz() {
  if (!homeQuizPool.length) return;
  const q = homeQuizPool[homeQuizIdx % homeQuizPool.length];
  homeQuizAnswered = false;
  if ($('#quizStreakTag')) $('#quizStreakTag').textContent = `连胜 ${homeQuizStreak}`;
  if ($('#quizLyricText')) $('#quizLyricText').textContent = `“${q.lyric}”`;
  if ($('#quizFoot')) $('#quizFoot').hidden = true;
  const box = $('#quizChoices');
  if (!box) return;
  box.innerHTML = '';
  (q.choices || []).forEach(ch => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-opt';
    btn.textContent = ch;
    btn.onclick = () => {
      if (homeQuizAnswered) return;
      homeQuizAnswered = true;
      const ok = ch === q.answer;
      box.querySelectorAll('.quiz-opt').forEach(b => {
        b.disabled = true;
        if (b.textContent === q.answer) b.classList.add('correct');
        else if (b === btn && !ok) b.classList.add('wrong');
      });
      if (ok) {
        homeQuizStreak += 1;
        if ($('#quizFeedback')) $('#quizFeedback').textContent = `答对了！《${q.answer}》— ${q.artist}`;
      } else {
        homeQuizStreak = 0;
        if ($('#quizFeedback')) $('#quizFeedback').textContent = `正确答案是《${q.answer}》— ${q.artist}`;
      }
      localStorage.setItem('attune_quiz_streak', String(homeQuizStreak));
      if ($('#quizStreakTag')) $('#quizStreakTag').textContent = `连胜 ${homeQuizStreak}`;
      if ($('#quizFoot')) $('#quizFoot').hidden = false;
      if ($('#quizListenBtn')) $('#quizListenBtn').onclick = () => quickSearchKeyword(`${q.answer} ${q.artist}`);
    };
    box.appendChild(btn);
  });
}
if ($('#quizNextBtn')) $('#quizNextBtn').onclick = () => { homeQuizIdx += 1; renderHomeQuiz(); };

/* --- Card 4: Real Song Hot Comment Spotlight --- */
function renderHomeComment(c) {
  if (!c) return;
  activeHomeComment = c;
  if ($('#homeCmtText')) $('#homeCmtText').textContent = `“${c.content}”`;
  if ($('#homeCmtSong')) $('#homeCmtSong').textContent = `${c.song_name} · ${c.singers}`;
  const likes = c.liked_count >= 10000 ? `${(c.liked_count / 10000).toFixed(1)}万赞` : `${c.liked_count || 0} 赞`;
  if ($('#homeCmtUser')) $('#homeCmtUser').textContent = `${c.user || '知音乐迷'} · ${likes}`;
  const cov = $('#homeCmtCover');
  if (cov) {
    if (c.cover_url) { cov.src = c.cover_url; cov.hidden = false; }
    else cov.hidden = true;
  }
}
if ($('#homeCmtNextBtn')) {
  $('#homeCmtNextBtn').onclick = async () => {
    const btn = $('#homeCmtNextBtn');
    btn.disabled = true;
    try {
      const d = await fetch('/api/home-fun?refresh_cmt=1').then(r => r.json());
      if (d && d.hot_comment) renderHomeComment(d.hot_comment);
    } catch {}
    btn.disabled = false;
  };
}
if ($('#homeCmtPlayBtn')) {
  $('#homeCmtPlayBtn').onclick = () => {
    if (!activeHomeComment) return;
    quickSearchKeyword(`${activeHomeComment.song_name} ${activeHomeComment.singers}`);
  };
}

/* --- Card 5: Instant Playable Trending Tracks (Search Home) --- */
let homeTrendTracks = [];
function renderHomeTrendingFromCharts(list) {
  const box = $('#homeTrendList');
  if (!box) return;
  homeTrendTracks = (list || []).slice(0, 6);
  if (!homeTrendTracks.length) return;
  box.innerHTML = '';
  homeTrendTracks.forEach((tr, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hm-item';
    const cov = coverSrcFor(tr) || '/static/assets/icons/attune_zen_ink.png';
    btn.innerHTML = `
      <span class="hm-rank ${i < 3 ? 'top' : ''}">${i + 1}</span>
      <img class="hm-cov" src="${esc(cov)}" alt="" loading="lazy" onerror="this.src='/static/assets/icons/attune_zen_ink.png'">
      <div class="hm-meta">
        <strong>${esc(stripSiteWm(tr.song_name))}</strong>
        <small>${esc(stripSiteWm(tr.singers))}</small>
      </div>
      <span class="hm-play">${SVG.play}</span>`;
    btn.onclick = () => { isRoamMode = false; startQueueFromList(homeTrendTracks, i, 'home_trend'); };
    box.appendChild(btn);
  });
}
if ($('#homeTrendPlayAllBtn')) {
  $('#homeTrendPlayAllBtn').onclick = () => {
    if (homeTrendTracks.length) { isRoamMode = false; startQueueFromList(homeTrendTracks, 0, 'home_trend'); }
  };
}

/* --- Card 6: Music Time Machine (Golden Era Instant Explorer) --- */
let homeEraActive = '00s';
let homeEraTracks = [];
let homeEraReqId = 0;

async function loadHomeEra(era = homeEraActive, refresh = false) {
  homeEraActive = era || '00s';
  $$('#homeEraTabs [data-era]').forEach(b => b.classList.toggle('active', b.dataset.era === homeEraActive));
  const box = $('#homeEraList');
  const btn = $('#homeEraRefreshBtn');
  if (!box) return;
  const req = ++homeEraReqId;
  if (btn) btn.disabled = true;
  box.innerHTML = `<div class="bb-empty" style="grid-column:1/-1"><span class="spin"></span> 正在开启时光机经典曲库…</div>`;
  try {
    const d = await fetch(`/api/home-era?era=${encodeURIComponent(homeEraActive)}&refresh=${refresh ? 1 : 0}`).then(r => r.json());
    if (req !== homeEraReqId) return;
    homeEraTracks = (d.tracks || []).map(normalizeTrackMeta);
    box.innerHTML = '';
    if (!homeEraTracks.length) {
      box.innerHTML = `<div class="bb-empty" style="grid-column:1/-1">时光机暂时未匹配到曲目，点击「换一批」重试</div>`;
    } else {
      homeEraTracks.forEach((tr, i) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'hm-item';
        const cov = coverSrcFor(tr) || '/static/assets/icons/attune_zen_ink.png';
        item.innerHTML = `
          <img class="hm-cov" src="${esc(cov)}" alt="" loading="lazy" onerror="this.src='/static/assets/icons/attune_zen_ink.png'">
          <div class="hm-meta">
            <strong>${esc(stripSiteWm(tr.song_name))}</strong>
            <small>${esc(stripSiteWm(tr.singers))}</small>
          </div>
          <span class="hm-play">${SVG.play}</span>`;
        item.onclick = () => { isRoamMode = false; startQueueFromList(homeEraTracks, i, `home_era:${homeEraActive}`); };
        box.appendChild(item);
      });
    }
  } catch {
    if (req === homeEraReqId) box.innerHTML = `<div class="bb-empty" style="grid-column:1/-1">加载失败，请点击「换一批」重试</div>`;
  } finally {
    if (btn) btn.disabled = false;
  }
}
$$('#homeEraTabs [data-era]').forEach(b => {
  b.onclick = () => { if (b.dataset.era !== homeEraActive) loadHomeEra(b.dataset.era, false); };
});
if ($('#homeEraRefreshBtn')) $('#homeEraRefreshBtn').onclick = () => loadHomeEra(homeEraActive, true);

async function initAttuneHomeFun() {
  quoteLastHourKey = `${new Date().getFullYear()}-${new Date().getMonth()}-${new Date().getDate()}-${new Date().getHours()}`;
  loadHomeEra('00s', false);
  try {
    const d = await fetch('/api/home-fun').then(r => r.json());
    if (d && d.quote) renderAttuneQuote(d.quote);
    if (d && Array.isArray(d.quiz) && d.quiz.length) { homeQuizPool = d.quiz; renderHomeQuiz(); }
    if (d && d.hot_comment) renderHomeComment(d.hot_comment);
  } catch {}
}

init();
initAttuneHomeFun();
