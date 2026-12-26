// Offline HTMLMediaElement smoke test. Requires playwright-core and Chrome.
// Every request is intercepted. Only media supplied is zero-filled 16-bit PCM.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

const wav = Buffer.alloc(44 + 2 * 16000 * 2);
wav.write('RIFF');
wav.writeUInt32LE(wav.length - 8, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(16000, 24);
wav.writeUInt32LE(32000, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(wav.length - 44, 40);

async function respond(route) {
  const req = route.request();
  if (req.url().includes('/fail/')) return route.fulfill({status:503, body:''});
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers().range || '');
  const start = range ? Number(range[1]) : 0;
  const end = Math.min(wav.length - 1, Number(range?.[2] || wav.length - 1));
  if (start > end) return route.fulfill({status:416, headers:{'Content-Range':'bytes */'+wav.length}});
  const headers = {'Accept-Ranges':'bytes', 'Cache-Control':'no-store'};
  if (range) headers['Content-Range'] = 'bytes '+start+'-'+end+'/'+wav.length;
  return route.fulfill({status:range ? 206 : 200, headers, contentType:'audio/wav',
    body:wav.subarray(start,end+1)});
}

function installBridge(bytes) {
  const test = window.testAudio = {mode:'native', probes:[], routes:[], files:[], played:0};
  const file = name => location.origin+'/test-audio/'+name+'.wav';
  const native = {
    async probeAudioUrl({url}) {
      test.probes.push(url);
      return {ok:true, codec:'wav', contentType:'audio/wav', sampleRate:16000, bitDepth:16,
        totalBytes:bytes, finalUrl:url};
    },
    async openAudioRoute({url,diagnostic}) {
      test.routes.push(diagnostic ? 'diagnostic' : url);
      if (diagnostic) return {url:file('diagnostic')};
      if (test.mode === 'reject') throw new Error('bridge unavailable');
      return {url:file(test.mode === 'native' ? 'native' : 'fail/native')};
    },
  };
  // Keep the actual engine resolver and stub only the provider's JSON response.
  const http = {async request({url}) {
    const mid = new URL(url).searchParams.get('mid');
    if (!['fixture', 'alternate'].includes(mid)) return {status:404, data:{}};
    const prefix = test.mode === 'fail' ? 'fail/' : '';
    return {status:200, data:{data:{url:file(prefix+'direct-'+mid)}}};
  }};
  window.Capacitor = {
    Plugins:{AttuneNative:native, CapacitorHttp:http},
    convertFileSrc(uri) {
      test.files.push(uri);
      return file(test.mode === 'missing-file' ? 'fail/local' : 'local');
    },
  };
}

async function checkStarted(page, name) {
  await page.waitForFunction(() => !mediaOperation && !audioDirect.paused &&
    audioDirect.currentTime > .12, null, {timeout:4000});
  await page.evaluate(expected => {
    check(audioDirect instanceof HTMLAudioElement && testAudio.played > 0, 'real playing event');
    check(!audioDirect.error && Math.abs(audioDirect.duration - 2) < .01, 'two seconds PCM');
    check(qIdx === 0 && audioDirect.currentSrc.endsWith('/'+expected+'.wav'), 'route '+expected);
    audioDirect.pause();
    testAudio.played = 0;
  }, name);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',
    args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required']});
  try {
    const page = await launchApp(browser, 'mobile/www');
    await page.setViewportSize({width:390, height:844});
    await page.route('https://offline.invalid/test-audio/**', respond);
    await page.addInitScript(installBridge, wav.length);
    await page.reload();
    await page.evaluate(() => {
      E.fetchNetEaseLyrics = async () => ({lrc:''});
      E.fetchAllComments = E.fetchNetEaseComments = async () => ({comments:[]});
      mobPlayQual = 'high';
      const track = mid => ({id:'qq:'+mid, source:'qq', qqMid:mid,
        song_name:'Silence', singers:'Fixture', duration_sec:2});
      queue = [{...track('fixture'), _alts:[track('alternate')]}, track('next')];
      audioDirect.addEventListener('playing', () => testAudio.played++);
    });
    const start = mode => page.evaluate(mode => {
      testAudio.mode = mode;
      return playAt(0,true);
    }, mode);
    await start('native');
    await checkStarted(page,'native');
    assert.ok(await page.evaluate(() => testAudio.probes[0] === testAudio.routes[0] && !!testAudio.probes[0]));
    for (const mode of ['reject','bad-route']) {
      await start(mode);
      await checkStarted(page,'direct-fixture');
    }
    assert.equal(await page.evaluate(() => testAudio.routes.length),3);
    console.log('PASS real media clock, native route, direct fallback on bridge rejection and HTTP error');

    await start('fail');
    await page.evaluate(() => {
      check(!mediaOperation && !currentStream && audioDirect.paused && qIdx === 0, 'bounded same-track failure');
      check(testAudio.routes.at(-1).includes('alternate'), 'alternate attempted for same recording');
      check($('#playbackNotice') && !$('#playbackNotice').hidden && $('#playbackReason').textContent,
        'visible failure notice with reason');
      testAudio.mode = 'native';
    });
    await page.locator('#playbackRetry').click({timeout:2500});
    await checkStarted(page,'native');
    assert.ok(await page.locator('#playbackNotice').isHidden());
    console.log('PASS both routes fail, retry button restarts same item');

    const before = await page.evaluate(() => {
      store.downloads = [{...curTrack(), localUri:'content://media/external/downloads/71',
        downloadSpec:{quality:'standard'}}];
      return [testAudio.probes.length,testAudio.routes.length];
    });
    await start('fail');
    await checkStarted(page,'local');
    assert.deepEqual(await page.evaluate(() => [testAudio.probes.length,testAudio.routes.length]),before);
    assert.ok(await page.evaluate(() => currentStream.local && testAudio.files[0] === store.downloads[0].localUri));
    console.log('PASS downloaded recording takes priority without network resolution');

    await start('missing-file');
    await checkStarted(page,'direct-fixture');
    assert.ok(await page.evaluate(() => !currentStream.local && testAudio.files.length === 2));
    console.log('PASS missing downloaded file falls back to the same online recording');

    await page.evaluate(() => openSettingsOverlay());
    await page.locator('#playbackTest').click({timeout:2500});
    await page.waitForFunction(() => $('#playbackTestResult')?.textContent.includes('播放自检通过'),
      null, {timeout:5000});
    assert.equal(await page.evaluate(() => testAudio.routes.at(-1)),'diagnostic');
    console.log('PASS diagnostic playback through native route');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
