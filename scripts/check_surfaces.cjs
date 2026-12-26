// Isolated rendering checks for paired solid colors. Network access is mocked by launchApp.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

async function exercise(phone) {
  const root = document.documentElement;
  const choose = v => document.querySelector('[data-surface-choice=' + v + ']').click();
  const style = id => getComputedStyle(document.querySelector(id));
  const fg = () => root.style.getPropertyValue('--cover-rgb');
  const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const wall = document.querySelector(phone ? '#bgWallpaper' : '#appWallpaper');
  const fx = window.AttuneFX;
  const recall = document.querySelector('[data-surface-recall]');
  const grid = document.querySelector('.surface-choices');
  const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
  const luminance = color => {
    ctx.fillStyle = color;
    ctx.fillRect(0,0,1,1);
    const [r,g,b] = Array.from(ctx.getImageData(0,0,1,1).data, c=>{
      c /= 255;
      return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
    });
    return r*.2126+g*.7152+b*.0722;
  };
  const contrast = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  check(!AttuneSurface.flat, 'new installs still use glass');
  applyTheme('iris', false);
  if (phone) {
    openSettingsOverlay();
    applyPhoneGlass('clear');
    root.classList.add('has-wp');
  } else {
    openPreferences('appearance');
    applyPolarity('auto');
    document.querySelector('[data-theme-filter=dark]').click();
    applyGlassTuning();
    document.querySelector('[data-gpreset=prism]').click();
    root.classList.add('has-wallpaper', 'is-native-mac');
  }
  wall.style.backgroundImage = 'url("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==")';
  root.style.setProperty('--cover-rgb', '10,220,237');
  if (phone) check(!fx && !document.querySelector('#fxCanvas,#weatherCanvas'), 'mobile uses artwork only');
  else {
    fx.setMode('warp_gate');
    fx.setWeather(fx.WEATHER[1].id);
  }
  const saved = () => [root.dataset.glass, wall.style.backgroundImage, fg(), fx?.getWeather(), fx?.getMode(),
    localStorage.getItem('attune_glass_opacity'), localStorage.getItem('attune_ui_polarity'),
    localStorage.getItem(phone ? 'attune_mob_theme' : 'musebox_theme_v2')].join(';');
  const before = saved();
  const layers = Array.from(document.querySelectorAll('#fxCanvas,#weatherCanvas'));
  const running = () => layers.length === 2 && layers.every(c => !c.hidden && c.width > 1);
  await tick();
  if (!phone) check(running(), 'saved scene and foreground are active');
  const pairs = [
    [['paper','#ffffff'], ['ink','#101011']],
    [['linen','#f8f3e8'], ['umber','#211a18']],
    [['celadon','#eef5ef'], ['pine','#101f1d']],
    [['mist','#edf3fa'], ['indigo','#181c2c']],
    [['lotus','#fbf1f2'], ['garnet','#22141b']],
    [['wisteria','#f4f1fc'], ['violet','#1c1727']],
    [['apricot','#fcf8e6'], ['amber','#1c1b14']],
    [['salt','#ecf7f8'], ['cove','#0b1e27']],
  ];
  check(grid.hidden && recall.getAttribute('aria-pressed')==='false','glass in use');
  recall.click();
  check(root.dataset.surface==='ink' && grid.children.length===pairs.length*2, 'first choice respects dark glass');
  const emblems = new Set();
  const sample = id => grid.querySelector('[data-surface-sample='+id+']');
  const emblem = id => getComputedStyle(sample(id),'::after').maskImage;
  for (const [[day],[night]] of pairs) {
    check(emblem(day)!=='none' && emblem(day)===emblem(night),'day and night share an emblem');
    emblems.add(emblem(day));
    const d = sample(day).getBoundingClientRect(), n = sample(night).getBoundingClientRect();
    check(Math.abs(d.left - n.left) < 1 && d.top < n.top,'day sits above its night partner');
  }
  check(emblems.size===pairs.length,'each pair has a different emblem');
  for (const pair of pairs) for (const [index,[variant,color]] of pair.entries()) {
    const tone = index ? 'dark' : 'light';
    choose(variant);
    await tick();
    check(!grid.hidden && recall.getAttribute('aria-expanded')==='true', 'visible palettes');
    check(root.dataset.surface === variant && root.dataset.theme === tone, 'material and palette agree');
    check(phone ? document.querySelector('#metaThemeColor').content === color
                : root.dataset.polarity === tone && nativeThemeName() === 'solid_' + tone, 'window appearance');
    check(luminance(style('body').backgroundColor) === luminance(color) && style('html').colorScheme === tone, 'solid window');
    const level = key=>luminance(style('html').getPropertyValue('--flat-'+key).trim());
    for (const bg of ['bg','quiet','panel','side','hover','tint']) {
      for (const fg of ['text','muted','subtle','accent']) {
        check(contrast(level(bg),level(fg))>=4.5, variant+' contrast '+bg+' / '+fg);
      }
    }
    check(contrast(level('on'),level('accent'))>=4.5, variant+' button contrast');
    check(style('[data-surface-sample='+variant+']').color===style('[data-surface-choice='+variant+']').color, 'preview matches chosen accent');
    if (!phone) check(getComputedStyle(document.querySelector('.brand-sun'),'::before').maskImage===emblem(variant), 'wordmark follows palette');
    if (!phone) check(layers.every(c => c.hidden && c.width === 1), 'canvas memory released');
    check(getComputedStyle(wall).display === 'none', 'wallpaper hidden');
    check(style(phone ? '#themeGridClassic' : '.glass-studio-row').display === 'none', 'glass-only controls hidden');
    check(saved() === before, 'colors, wallpaper and effects retained');
    for (const button of document.querySelectorAll('[data-surface-choice]')) {
      check(button.getAttribute('aria-pressed') === String(button.dataset.surfaceChoice === variant), 'choice state');
      check(button.scrollWidth <= button.clientWidth + 1, 'choice label fits');
    }
    const controls = phone ? ['#settingsOverlay', '.discover-head', '#queueSheet .queue-panel'] :
      ['#sidebar', '#homeEraCard', '#player', '#prefsModal .modal', '#lyricsCol', '#immersiveOverlay'];
    for (const control of [...controls, 'dialog.ag']) {
      check(style(control).backdropFilter === 'none', 'no blur ' + control);
      check(style(control).backgroundImage === 'none', 'no texture ' + control);
      check(/^rgb\(/.test(style(control).backgroundColor), 'solid ' + control);
    }
    if (!phone) {
      document.querySelector('#quickThemeBtn').click();
      check(root.dataset.surface === pair[1-index][0] && AttuneSurface.tone !== tone, 'paired quick swap');
      document.querySelector('#quickThemeBtn').click();
      check(root.dataset.surface === variant && style('.palette-head').display==='none', 'restored paired palette');
    }
  }
  if (!phone) {
    const row = grid.closest('.surface-row');
    const original = row.style.width;
    for (const width of [272,310,340,380,420]) {
      row.style.width = width + 'px';
      await tick();
      for (const el of [row,grid,...row.querySelectorAll('button')]) {
        check(el.scrollWidth<=el.clientWidth+1,'palette controls fit inspector '+width);
      }
    }
    row.style.width = original;
  }
  if (phone) choose('glass');
  else document.querySelector('[data-restore-glass]').click();
  await tick();
  check((phone ? !window.AttuneFX : running()) && getComputedStyle(wall).display !== 'none', 'restored saved effects and wallpaper');
  check(!AttuneSurface.flat && root.dataset.theme === 'iris' && saved() === before, 'original palette restored');
  if (!phone) {
    check(document.querySelector('[data-theme-filter=dark]').getAttribute('aria-pressed')==='true'
      && document.querySelector('[data-set-theme=jade_tide]').hidden && !document.querySelector('[data-set-theme=iris]').hidden,
      'glass theme filter retained');
  }
  recall.click();
  check(root.dataset.surface==='cove','re-enter last solid color');
  AttuneSurface.select('__proto__');
  check(root.dataset.surface==='cove','unknown color ignored');
  choose('wisteria');
}
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for (const phone of [false,true]) {
      const page = await launchApp(browser, phone ? 'mobile/www' : 'attune/web');
      await page.setViewportSize(phone ? {width:320,height:640} : {width:1140,height:760});
      await page.addStyleTag({content:'*{transition:none!important;animation:none!important}'});
      await page.evaluate(exercise, phone);
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-surface'), 'wisteria');
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
      assert.equal(await page.locator('[data-surface-choice=wisteria]').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('#weatherCanvas').isVisible(), false);
      await page.evaluate(()=>AttuneSurface.select('glass'));
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-surface'),null);
      await page.evaluate(()=>document.querySelector('[data-surface-recall]').click());
      assert.equal(await page.locator('html').getAttribute('data-surface'),'wisteria');
      await page.close();
      console.log('PASS',phone ? 'phone (no FX)' : 'desktop (FX suspension)','16 solid palettes, contrast, emblems, day/night pairs, restored glass, controls and reload');
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
