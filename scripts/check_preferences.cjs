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
      const layout = () => ['.main-stage','#workspace','#sidebar','#player'].map(sel=>{
        const r=$(sel).getBoundingClientRect();
        return [r.x,r.y,r.width,r.height].join(',');
      }).join('|');
      const original = layout();
      settings.hidden=true;
      check(layout()===original,'settings shifted the stage at '+innerWidth);
      settings.hidden=false;
      check(rect.left>=0 && rect.top>=0 && rect.right<=innerWidth+1 && rect.bottom<=innerHeight+1,'window offscreen');
      check(getComputedStyle(settings).backdropFilter==='none', 'workspace is not blurred');
      if (innerWidth>720) check(rect.left>stage.left && rect.bottom<=$('#player').getBoundingClientRect().top,'initial position');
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
  const drag = async (x,y) => {
    const head = await page.locator('#prefsHandle').boundingBox();
    await page.mouse.move(head.x+44,head.y+18);
    await page.mouse.down();
    await page.mouse.move(x,y,{steps:8});
    await page.mouse.up();
  };
  await drag(148,109);
  const moved = await page.locator('#prefsWindow').boundingBox();
  assert.ok(Math.abs(moved.x-104)<2 && Math.abs(moved.y-91)<2,'move preferences');
  await drag(1355,790);
  await page.setViewportSize({width:764,height:536});
  const clamped=await page.locator('#prefsWindow').boundingBox();
  assert.ok(clamped.x>=0 && clamped.y>=0 && clamped.x+clamped.width<=765 && clamped.y+clamped.height<=537,'clamp on resize');
  await page.setViewportSize({width:1360,height:800});
  await page.locator('#prefsHandle h3').dblclick();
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
  const scrolled=await page.evaluate(()=>{const body=$('#prefsWindow .modal-body');body.scrollTop=135;return body.scrollTop});
  await page.locator('#prefsPeek').click();
  await page.evaluate(()=>{
    check(AttuneFX.getScope()==='player' && !$('#prefsResume').hidden,'preserve preview');
    const rect=$('#prefsWindow').getBoundingClientRect();
    check(!$('#prefsModal').contains(document.elementFromPoint(rect.x+25,rect.y+60)),'full page is interactive');
    check(getComputedStyle($('#prefsWindow')).visibility==='hidden','hide the whole inspector');
  });
  await page.locator('#prefsResume').click();
  assert.equal(await page.locator('#prefsWindow .modal-body').evaluate(el=>el.scrollTop),scrolled,'restore scroll');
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
