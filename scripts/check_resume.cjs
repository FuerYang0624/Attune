// Mobile session restore, without network access or a real media file.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function mockPlayer() {
  let src = '', seconds = 0;
  window.plays = [];
  window.resolutions = [];
  window.recommendations = 0;
  E.fetchNetEaseLyrics = async () => ({ lrc:stub('mock') });
  E.fetchAllComments = async () => ({ ok:true, comments:[] });
  E.buildPersonalizedTop100 = async () => { ++window.recommendations; return []; };
  E.resolvePlayable = async (track, options) => {
    resolutions.push(options.quality);
    return { url:'fixture:' + track.id, quality:options.quality, recording:track, sourceLabel:'test' };
  };
  Object.defineProperties(audioDirect, {
    src:{ get:()=>src, set:v=>{ src = v; } },
    readyState:{ get:()=>src ? 4 : 0 },
    currentTime:{ get:()=>seconds, set:v=>{ seconds = v; } },
    duration:{ get:()=>src ? 180 : NaN },
  });
  audioDirect.removeAttribute = name => { if (name === 'src') src = ''; };
  audioDirect.pause = () => {};
  audioDirect.load = () => {
    seconds = 0;
    if (src) queueMicrotask(()=>audioDirect.dispatchEvent(new Event('loadedmetadata')));
  };
  audioDirect.play = async () => { plays.push([curTrack().id, seconds]); };
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--disable-background-networking']});
  try {
    const page = await launchApp(browser, 'mobile/www');
    const reopen = async step => {
      await page.goto('https://offline.invalid/?' + step);
      await page.evaluate(mockPlayer);
    };
    await page.evaluate(() => {
      const tracks = ['one','two'].map(id=>({ id, song_name:id, singers:'A', source:'qq', duration_sec:180 }));
      saveJSON('attune_mob_last_queue_v1', { idx:1, tracks });
      saveJSON('attune_last_position_v1', [JSON.stringify(['two','A','two',null]), 67]);
      localStorage.setItem('attune_launch_play_v1', '0');
    });
    await reopen('manual');
    await page.evaluate(async () => {
      await bootAttuneMobile();
      await flush();
      check(!launch.enabled() && curTrack()?.id === 'two' && !resolutions.length, 'quiet launch must not resolve');
      check(lrcActive === 2, 'restored selection must display correct line');
      audioDirect.dispatchEvent(new Event('timeupdate'));
      check($('#npCurTime').textContent === '1:07' && $('#npSeek').value === '372', 'quiet progress survived empty media');
      $('#lrcOffsetPls').click();
      check(lrcActive === 2, 'offset edits must use the restored timestamp');
      togglePlayPause(); await flush();
      check(JSON.stringify(plays) === '[["two",67]]', 'play after quiet launch must resume');
      localStorage.setItem('attune_launch_play_v1','1');
    });
    await reopen('cancel');
    await page.evaluate(async () => {
      const normal = E.resolvePlayable;
      let finish;
      E.resolvePlayable = () => new Promise(resolve => { finish = resolve; });
      await bootAttuneMobile();
      togglePlayPause();
      finish({url:'fixture:cancelled'}); await flush();
      check(!mediaOperation && !plays.length && !audioDirect.src, 'cancellation must invalidate old callback');
      E.resolvePlayable = normal;
      togglePlayPause(); await flush();
      check(JSON.stringify(plays) === '[["two",67]]', 'manual retry after cancellation must resume');
    });
    await reopen('quality');
    await page.evaluate(async () => {
      const normal = E.resolvePlayable;
      let finish;
      E.resolvePlayable = () => new Promise(resolve => { finish = resolve; });
      await bootAttuneMobile();
      check(launch.enabled() && finish && !plays.length, 'autoplay resolving');
      E.resolvePlayable = normal;
      await setMobPlayQual('lossless');
      finish({ url:'fixture:stale' }); await flush();
      check(resolutions[0] === 'lossless' && JSON.stringify(plays) === '[["two",67]]', 'replacement must resume once');
      await playAt(0);
      check(JSON.stringify(plays[1]) === '["one",0]', 'next track must not reuse the old position');
      audioDirect.currentTime = 42;
      audioDirect.dispatchEvent(new Event('seeked'));
      check(launch.position(curTrack()) === 42, 'save position before clearing');
      $('#queueClearBtn').click();
      check(!curTrack() && !localStorage.getItem('attune_last_position_v1'), 'clear must forget position');
      check($('#npTitle').textContent === '待播清单为空' && $('#npSeek').value === '0', 'clear must reset UI');
    });
    await reopen('cleared');
    await page.evaluate(async () => {
      await bootAttuneMobile(); await flush();
      check(launch.enabled() && store.history.length && !curTrack() && !resolutions.length && !recommendations,
        'explicit clear must survive restart despite history and autoplay');
      startQueue(store.history, 0, true); await flush();
      check(plays[0][1] === 0 && !loadJSON('attune_mob_last_queue_v1').cleared, 'new selection replaces clear marker');
      localStorage.removeItem('attune_mob_last_queue_v1');
    });
    await reopen('upgrade');
    await page.evaluate(async () => {
      await bootAttuneMobile(); await flush();
      check(plays.length === 1 && curTrack().id === store.history[0].id, 'older installs still restore history');
    });
    console.log('PASS mobile manual and automatic resume, quality change, explicit clear, upgrade');
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode = 1; });
