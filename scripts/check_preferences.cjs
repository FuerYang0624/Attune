// Run with playwright-core and Chrome. All media and network access is stubbed.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

async function desktop(browser) {
  const page = await launchApp(browser, 'attune/web');
  await page.addStyleTag({content:'* {animation:none!important;transition:none!important}'});
  await page.evaluate(() => {
    document.documentElement.classList.add('is-native-mac');
    $('#appIconSettings').hidden = false;
    $('#appIconSettings').open = true;
    $('[data-ptab=desktopLyrics]').hidden = false;
    $('#prefsBtn').click();
  });
  for (const width of [1760, 1260, 1050, 810, 724, 550, 320]) {
    await page.setViewportSize({width, height:790});
    await page.evaluate(() => {
      const settings = $('#prefsModal');
      const rect = settings.getBoundingClientRect();
      const stage = $('.main-stage').getBoundingClientRect();
      check(rect.right <= stage.left+1 || rect.top >= stage.bottom-1, 'stage covered at ' + innerWidth);
      check(!$('#stageFxBtn') && !$('#stageGalleryBtn') && !$('#stageThemeBtn'), 'duplicate controls');
      check(rect.width <= innerWidth && rect.height <= innerHeight, 'bounds');
      for(const tab of settings.querySelectorAll('.prefs-tab')) {
        tab.click();
        const pane = settings.querySelector('.prefs-pane.active');
        check(pane && tab.getAttribute('aria-controls') === pane.id, tab.title);
        const body = settings.querySelector('.modal-body');
        check(body.scrollWidth <= body.clientWidth + 1, pane.id + ' overflow ' + innerWidth);
      }
    });
  }
  await page.setViewportSize({width:1360,height:800});
  await page.evaluate(() => {
    switchPrefsTab('effects');
    const fx = AttuneFX;
    $('#ppEffects [data-fx-mode="crimson_cranes"]').click();
    $('#ppEffects [data-weather=winter_snow]').click();
    $('#ppEffects [data-fx-int=soft]').click();
    $('#ppEffects [data-weather-level=soft]').click();
    $('[data-fx-scope=player]').click();
    $('#ppEffects [data-fx-mode=river_fireworks]').click();
    $('#ppEffects [data-weather=off]').click();
    $('#ppEffects [data-fx-int=vivid]').click();
    check(fx.getScope()==='player' && fx.getWeather()==='off', 'preview');
  });
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const fx = AttuneFX;
    check($('#prefsModal').hidden && fx.getScope()==='app', 'Escape restores app scope');
    check(fx.getMode()==='crimson_cranes' && fx.getWeather()==='winter_snow' &&
      fx.getIntensity()==='soft' && fx.getWeatherIntensity()==='soft', 'global profile');
    playQueue = [{song_name:'fixture',track_id:'fixture'}]; queueIndex=0;
    openImmersive();
    check(fx.getMode()==='river_fireworks' && fx.getIntensity()==='vivid', 'independent player');
    $('#immFxPickerBtn').click();
    $('#immFxPop .fx-clear').click();
    closeImmersive();
    check(fx.getMode()==='crimson_cranes', 'clear only player');
  });
  await page.reload();
  await page.evaluate(() => {
    const fx=AttuneFX;
    check(fx.getMode()==='crimson_cranes','global reload');
    openPreferences('effects');
    $('[data-fx-scope=player]').click();
    check(fx.getMode()==='off' && fx.getWeather()==='off','player explicit off reload');
    AttuneSurface.select('linen');
    fx.setMode('moonlit_bay');
    check($('#fxCanvas').hidden, 'paused in flat');
    $('#ppEffects [data-solid-player]').click();
    check(!$('#fxCanvas').hidden && getComputedStyle($('#fxCanvas')).display==='block','optional solid preview');
    switchPrefsTab('appearance');
    check($('#fxCanvas').hidden && fx.getScope()==='app', 'flat main remains static');
    closePreferences();
  });
  await page.close();
}

async function mobile(browser) {
  const page = await launchApp(browser,'mobile/www');
  await page.setViewportSize({width:350,height:680});
  await page.evaluate(async () => {
    const fx = AttuneFX;
    check(fx.getScope()==='player','starts in player');
    fx.setMode('moonlit_bay');
    switchTab('library');
    check(fx.getMode()==='off','legacy mobile FX stay in player');
    openSettingsOverlay();
    $('#appFxBtn').click();
    check($('#settingsOverlay').hidden && $('#mobFxSheet').open,'live library preview');
    $('#mobFxSheet [data-fx-id="ink_ripples"]').click();
    $('#mobFxDone').click();
    await new Promise(r=>setTimeout(r,80));
    check(!$('#settingsOverlay').hidden, 'return from global FX to settings');
    closeSettingsOverlay();
    switchTab('discover');
    check(fx.getMode()==='ink_ripples' && !$('#fxCanvas').hidden, 'discovery scope');
    switchTab('player');
    check(fx.getMode()==='moonlit_bay','player independent');
    $('#playerFxBtn').click();
    $('#mobFxClear').click();
    $('#mobFxDone').click();
  });
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>{
    const before = AttuneFX.getMode();
    switchTab('library');
    return [before,AttuneFX.getMode()];
  }),['off','ink_ripples']);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome', args:['--disable-background-networking']});
  try {
    await desktop(browser); await mobile(browser);
    console.log('PASS live preferences at 7 widths, desktop and mobile effects isolation, solid opt-in, close and reload');
  } finally {await browser.close();}
})().catch(e=>{console.error(e); process.exitCode=1;});
