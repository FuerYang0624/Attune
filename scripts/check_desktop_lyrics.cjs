// Test desktop lyrics only in clients with their native bridge present.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page = await launchApp(browser, 'attune/web');
    await page.setViewportSize({width:960, height:640});
    await page.evaluate(async () => {
      const tab = document.querySelector('[data-ptab="desktopLyrics"]');
      check(tab.hidden && !hasDesktopLyrics, 'No desktop overlay for web visitors');
      const log = [];
      window.pywebview = {api:{attune_lyrics: async packet => log.push(packet)}};
      window.dispatchEvent(new Event('pywebviewready'));
      await lyricsMessages;
      check(!tab.hidden && log[0].type === 'initDesktopLyrics', 'Qt bridge attached');
      openPreferences('desktopLyrics');
      check($('#ppDesktopLyrics').scrollWidth <= $('#ppDesktopLyrics').clientWidth + 1, 'Pane overflow');
      $('#desktopLyricsBtn').click();
      await lyricsMessages;
      check(log.at(-1).type === 'toggleDesktopLyrics','Transport toggles window');
      for (const gap of [0,-16,3]) {
        $('#prefLrcSpacingRange').value = gap;
        $('#prefLrcSpacingRange').dispatchEvent(new Event('input'));
        await lyricsMessages;
        check(log.at(-1).lineSpacing === gap, 'Bridge must preserve zero and negative gaps');
      }
      $('#prefLrcSpacingRange').dispatchEvent(new WheelEvent('wheel',{deltaY:-120}));
      await lyricsMessages;
      check(log.at(-1).lineSpacing === 4, 'Wheel adjustment');
      for (const [key,value] of Object.entries({prevScale:72,prevOpacity:30,nextOpacity:92})) {
        const el = document.querySelector('[data-lrc-neighbor="'+key+'"]');
        el.value = value;
        el.dispatchEvent(new Event('input'));
        await lyricsMessages;
        const msg = log.at(-1);
        check(msg.type === 'setDesktopLyricsNeighbor' && msg.key === key && msg.value === value, 'Style to native');
      }
      window.__attuneNativeAction('desktopLyricsState', {
        visible:true,layout:'h_triple',alignment:'right',lineSpacing:0,prevScale:98,prevOpacity:55,nextOpacity:70,
      });
      await lyricsMessages;
      check($('#prefLrcSpacingVal').textContent === '0' && $('#prefLrcPrevScaleRange').value === '98' &&
        $('#prefLrcPrevOpacityRange').value === '55' && $('#prefLrcNextOpacityRange').value === '70', 'Overlay to prefs');
      check($('[data-lrc-align=right]').classList.contains('active') &&
        $('[data-lrc-layout=h_triple]').classList.contains('active'), 'Toolbar selection');
      check(log.at(-1).type === 'lyric', 'Current line on opening');
    });
    if (process.env.ATTUNE_LRC_SHOT) await page.screenshot({path:process.env.ATTUNE_LRC_SHOT});
    console.log('PASS desktop lyric bridge, settings, independent neighbors, toolbar reflection, wheel, zero and negative gaps');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
