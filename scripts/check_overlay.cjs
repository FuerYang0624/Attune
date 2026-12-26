// Offline Android bridge regression. Requires playwright-core and an installed Chrome.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

function installBridge() {
  const listeners = {};
  const mock = window.overlay = {
    granted: true, requests: 0, calls: [],
    last: () => mock.calls.at(-1),
    send: fields => listeners.desktopLyricsChanged({...mock.last(), ...fields}),
  };
  window.Capacitor = {Plugins: {AttuneNative: {
    addListener(name, fn) { listeners[name] = fn; return Promise.resolve({remove() {}}); },
    async checkOverlayPermission() { return {granted: mock.granted}; },
    async requestOverlayPermission() { mock.requests++; },
    async setDesktopLyrics(state) {
      mock.calls.push(state);
      const reply = mock.reply;
      mock.reply = null;
      return reply || {...state, ok: true};
    },
  }}};
}

async function exercise() {
  const {last, send} = overlay;
  const enable = () => $('#mobDeskLrcToggle').onclick();
  const lock = () => $('#npDeskLrcLockBtn').click();
  const save = () => JSON.parse(localStorage.getItem('attune_mob_desklrc_v1'));
  overlay.granted = false;
  await enable();
  check(!deskLrc.enabled && overlay.requests === 1 && !last(), 'permission before first open');
  overlay.granted = true;
  Object.defineProperty(activeAudio, 'currentTime', {get: () => 19.75});
  E.fetchNetEaseLyrics = async t => ({lrc: stub(t.qqMid)});
  const song = qqMid => ({song_name: 'A', singers: 'B', source:'qq', qqMid, duration_sec:120});
  queue = [song('one'), song('two')]; qIdx = 0;
  const select = index => { qIdx = index; return loadLyrics(curTrack(), playReq); };
  await select(0);
  await enable();
  check(last().revision === 0 && last().visible && last().recordingKey === 'qq:one', 'initial state');
  check(last().line1 === 'one-start' && last().line2 === 'one-mid', 'send both lines');
  send({revision:1, offsetSeconds:.5, locked:true, fontSize:25, lineSpacing:11,
    doubleLine:false, subScale:.75, color:'#FFFFFF'});
  check(save().locked && save().subScale === 75 && save().color === '#FFFFFF', 'persist native style');
  check(last().line1 === 'one-mid' && last().line2 === 'one-end' && !last().doubleLine,
    'offset immediately applied, second line available even in single mode');
  check($('#mobDeskLrcSize').value === '25' && $('#mobDeskLrcGap').value === '11',
    'app reflects native controls');
  lock();
  check(!save().locked && !last().locked && last().revision === 1, 'app unlock');
  const count = overlay.calls.length;
  for (const revision of [0, 1]) send({revision, locked:true, offsetSeconds:-5});
  check(overlay.calls.length === count && !deskLrc.locked && lrcOffset === .5,
    'stale or repeated events ignored');
  lock();
  check(last().locked && save().locked, 'app lock');
  send({revision:2, locked:false});
  check(!save().locked && !last().locked, 'edge handle unlock');
  await select(1);
  check(last().recordingKey === 'qq:two' && last().offsetSeconds === 0, 'new recording reset');
  send({revision:3, recordingKey:'qq:one', offsetSeconds:7});
  check(lrcOffset === 0 && last().line1 === 'two-start', 'old recording offset ignored');
  $('#lrcOffsetMin').click();
  check(last().offsetSeconds === -.5, 'app offset sent to native');
  await select(0);
  check(last().offsetSeconds === .5 && last().line1 === 'one-mid', 'restore first recording');
  // A bridge reply can deliver an edit before the async notification does.
  overlay.reply = {...last(), ok:true, revision:4, locked:true};
  await pushDeskLrcState();
  check(deskLrc.locked && save().revision === 4, 'adopt newer bridge snapshot');
  send({revision:5, visible:false, locked:false});
  check(!deskLrc.enabled && !save().enabled && !last().visible, 'native close persists');
  send({revision:4, visible:true, locked:true});
  check(!deskLrc.enabled, 'late tick cannot reopen window');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--disable-background-networking']});
  try {
    const page = await launchApp(browser, 'mobile/www');
    await page.addInitScript(installBridge);
    await page.reload();
    await page.evaluate(exercise);
    await page.reload();
    await page.evaluate(async () => {
      check(!deskLrc.enabled && deskLrc.revision === 5 && deskLrc.fontSize === 25, 'restore settings');
      check(lyricOffsets.get('qq:one') === .5 && lyricOffsets.get('qq:two') === -.5, 'restore offsets');
      overlay.reply = {ok:false, needPermission:true};
      await toggleMobileDeskLrc();
      check(!deskLrc.enabled, 'permission revoked while opening');
    });
    console.log('PASS Android overlay bridge, lock, revision, per-recording offset and settings restore');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
