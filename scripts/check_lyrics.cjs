// Offline lifecycle checks. Requires playwright-core and an installed Chrome.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function launchApp(browser, dir) {
  const base = path.resolve(__dirname, '..', dir);
  const page = await browser.newPage({serviceWorkers:'block'});
  page.on('pageerror', err => { throw err; });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.host !== 'offline.invalid') return route.abort();
    const file = url.pathname.replace(/^\/(?:static\/)?/, '') || 'index.html';
    const src = path.resolve(base, file);
    if (!src.startsWith(base + path.sep) || !fs.existsSync(src)) return route.abort();
    if (file !== 'app.js') return route.fulfill({path:src});
    const code = fs.readFileSync(src,'utf8').replace(/^(init|bootAttuneMobile)\(\);$/m, '');
    return route.fulfill({body:code,contentType:'application/javascript'});
  });
  await page.addInitScript(() => {
    window.fetch = async () => Response.json({});
    window.check = (ok, message) => { if (!ok) throw new Error(message); };
    window.stub = name => '[00:03]' + name + '-start\n[00:20]' + name + '-mid\n[00:29]' + name + '-end';
    window.flush = () => new Promise(done => setTimeout(done, 10));
  });
  await page.goto('https://offline.invalid/');
  return page;
}

async function desktop() {
  let sec = 47, dur = 331, src = 'previous';
  Object.defineProperties(audio, {
    src:{get:()=>src,set:v=>{src=v; sec=0;}},
    duration:{get:()=>dur}, currentTime:{get:()=>sec,set:v=>{sec=v;}},
  });
  audio.getAttribute = n => n === 'src' ? src : null;
  audio.load = () => {};
  const calls = [];
  window.fetch = async url => url.startsWith('/api/lyric/') ?
    new Promise(resolve=>calls.push({url, send:name=>resolve(Response.json({lyric:stub(name)}))})) : Response.json({});
  const t = {song_name:'T', singers:'A', source_id:'QQMusicClient', identifier:'one',
             track_id:'queue', duration_sec:170, token:'A'};
  playQueue = [t]; queueIndex = 0; mediaTrack = null;
  const old = loadLyrics(t);
  check(calls[0].url.includes('duration=170'), 'must not inherit previous duration');
  saveLyricOffset(t, 3);
  mediaTrack = t; dur = 170;
  switchStream(t, {...t,token:'B',identifier:'two'});
  audio.dispatchEvent(new Event('loadedmetadata'));
  check(calls[1]?.url.startsWith('/api/lyric/B'), 'same length quality fallback must rebind lyrics');
  check(lyricOffset === 0, 'different edition starts without the old adjustment');
  calls[1].send('second'); await flush();
  calls[0].send('first'); await old;
  check($('#npMiniLyric').textContent === 'second-end', 'late previous response ignored');
  sec = 19.99; audio.dispatchEvent(new Event('seeked'));
  check(lyricActive === 0, 'no early change');
  sec = 20; audio.dispatchEvent(new Event('seeked'));
  check(lyricActive === 1, 'paused seek synchronized');
  sec = 0; audio.dispatchEvent(new Event('seeked'));
  check(lyricActive === -1 && !$('#npMiniLyric').textContent, 'intro cleared');
  dur = 173; audio.dispatchEvent(new Event('loadedmetadata'));
  check(calls[2].url.includes('duration=173'), 'duration correction');
  $('#clearQueueBtn').click(); calls[2].send('expired'); await flush();
  check(!lyricLines.length && !$('#npMiniLyric').textContent, 'queue reset invalidates fetch');
  check(parseLRC(stub('offset')+'\n[offset:500]').lines[0].t === 2.5, 'global offset');
}

async function mobile() {
  // Exact IDs have priority. A valid response on the other provider should
  // still render if the first one hangs. These are generated timing labels.
  const sample=Array.from({length:7},(_,i)=>`[00:0${i}]fixture-${i}`).join('\n');
  const queries=[];
  let release;
  window.fetch=async url=>{
    const u=new URL(url);
    queries.push(u.pathname);
    if (u.hostname==='c.y.qq.com') return new Promise(resolve=>{release=()=>resolve(Response.json({lyric:sample}))});
    if (u.pathname==='/api/song/lyric') return Response.json({lrc:{lyric:sample}});
    return Response.json({result:{songs:[{id:77,name:'Fixture',artists:[{name:'Example'}],duration:180000}]}});
  };
  const exact={song_name:'Fixture',singers:'Example',source:'netease_chart',neteaseId:'77',duration_sec:0};
  await requestMobileLyrics(exact);
  await requestMobileLyrics({...exact,source:'netease_direct',duration_sec:180.2});
  check(queries.length===1,'same provider ID survives unknown playlist duration and decoder correction');
  const delayed=E.fetchNetEaseLyrics({...exact,source:'qq',qqMid:'qq-test',duration_sec:180});
  const first=await Promise.race([delayed,new Promise(resolve=>setTimeout(resolve,1500))]);
  release();
  check(first?.lrc===sample && first.neteaseId==='77' && queries.includes('/api/search/get/web'),
    'verified secondary lyrics arrive before slow exact lookup finishes');
  const imported={song_name:'Fixture',singers:'Example',source:'migu_import',id:'migu:copyright',miguContentId:'track'};
  check(lyricRecordingKey(imported)===lyricRecordingKey({...imported,source:'migu',id:'migu:track'}),
    'Migu imported and resolved IDs share the same recording');

  let sec = 27, dur = 160;
  Object.defineProperties(activeAudio,{
    duration:{get:()=>dur}, currentTime:{get:()=>sec,set:v=>{sec=v;}},
  });
  const calls = [];
  E.fetchNetEaseLyrics = async t=>new Promise(resolve=>calls.push({t,send:name=>resolve({lrc:stub(name)})}));
  queue=[{song_name:'T', singers:'A', source:'qq', qqMid:'first', duration_sec:160}]; qIdx=0;
  const old=loadLyrics(curTrack(),playReq);
  currentStream={recording:{song_name:'T',singers:'A',source:'netease_direct',neteaseId:'2'}};
  followPlayingRecording();
  check(calls[1].t.neteaseId === '2' && calls[1].t.duration_sec===160, 'bind actual mobile source');
  calls[1].send('new'); await flush(); calls[0].send('old'); await old;
  check($('#npLrc1').textContent==='new-mid' && deskLine1==='new-mid', 'late reply ignored');
  sec=19.75; activeAudio.dispatchEvent(new Event('seeked'));
  check(lrcActive===0 && deskLine1==='new-start','seek and overlay in sync');
  $('#lrcOffsetPls').click();
  check(lrcActive===1, 'paused offset reacts immediately');
  sec=0; activeAudio.dispatchEvent(new Event('seeked'));
  check(lrcActive===-1 && deskLine1==='T' && !$('#npLrc1').textContent,'title shown once during intro');
  showListenPage(1);
  const row=$('#npLrcScroll .np-lrc-line[data-i="1"] .ml-txt');
  row.click();check(sec===0,'single tap leaves playback alone');
  row.click();check(sec===19.5,'double tap seeks with timing offset');
  showListenPage(0);
  $('#lrcReloadBtn').click();
  check(calls[2].t.neteaseId==='2', 'retry uses active recording');
  $('#queueClearBtn').click(); calls[2].send('stale'); await flush();
  check(!lrcLines.length && !$('#npLrc1').textContent,'mobile queue reset');
  check(E.parseLRC(stub('offset')+'\n[offset:500]')[0].t===2.5,'mobile global offset');
}

module.exports = { launchApp };
if (require.main === module) (async()=>{
  const browser=await chromium.launch({channel:'chrome', args:['--disable-background-networking']});
  try {
    for (const [dir,test] of [['attune/web',desktop],['mobile/www',mobile]]) {
      const page=await launchApp(browser,dir);
      await page.evaluate(test);
      await page.close();
      console.log('PASS',dir,'recording switch, late response, seek, offset and queue reset');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
