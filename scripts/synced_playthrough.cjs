// Driven by check_synced_playthrough.py. Only the network boundary is simulated.
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright-core');
const site = process.argv[2];
assert.match(site, /^http:\/\/127\.0\.0\.1:\d+$/);

async function test(type) {
  const browser = await type.launch(type===chromium ? {channel:'chrome', args:['--autoplay-policy=no-user-gesture-required']} : {});
  const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true, serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*', r=>r.request().url().startsWith(site+'/') ? r.continue() : r.abort());
  await page.addInitScript(()=>{
    localStorage.setItem('attune_mob_last_queue_v1',JSON.stringify({cleared:true,tracks:[]}));
    window.events = {terms:[], probes:[], routes:[], starts:[], ends:[], faults:[], lan:[], sources:0};
    const titles = ['北岸回声','沿路信号'];
    const bridge = 'http://fixture.local:5050';
    window.Capacitor = {Plugins:{
      AttuneNative:{
        async lanHttpRequest({url,method,body}) {
          const u = new URL(url);
          if (u.origin!==bridge) throw Error('Unexpected LAN origin');
          const response = await fetch(u.pathname,{method,body,headers:{'Content-Type':'application/json'}});
          const text = await response.text();
          events.lan.push([u.pathname,response.status]);
          if (u.pathname==='/api/sync/lan-merge') {
            if (text.includes('desktop-secret') || text.includes('/fixture/')) events.faults.push('Leaked connection details');
            events.sources = JSON.parse(text).catalogue_sources.length;
          }
          return {ok:response.ok,text};
        },
        async openAudioRoute({url}) {
          const u = new URL(url);
          if (u.origin!==bridge || !/^\/api\/stream\/[a-f0-9]{16}$/.test(u.pathname) || u.searchParams.get('handoff')!=='1') {
            events.faults.push('Unexpected route '+url);
            throw Error('Unverified route');
          }
          events.routes.push(u.pathname);
          return {url:location.origin+u.pathname+u.search};
        },
        async probeAudioUrl({url}) {
          const id = new URL(url).searchParams.get('id')?.split('.')[0];
          if (!['61','62'].includes(id)) return {ok:false};
          events.probes.push(id);
          return {ok:true, codec:'mp3', bitrateKbps:320, totalBytes:30*40000, finalUrl:url};
        }
      },
      CapacitorHttp:{async request({url}) {
        if (/\/api\/(search\/get\/web|cloudsearch\/pc)\?/.test(url)) {
          const q = new URL(url).searchParams.get('s');
          events.terms.push(q);
          const idx = titles.indexOf(q);
          return {status:200, data:{result:{songs:idx>=0 ? [
            {id:61+idx,name:q,duration:(46+idx)*1000,artists:[{name:'测试歌手'}]}
          ] : []}}};
        }
        return {status:404,data:{}};
      }}
    }};
  });
  try {
    await page.goto(site+'/phone/index.html');
    await page.evaluate(async()=>{
      E.fetchNetEaseLyrics = async()=>({lrc:'[00:00.00]测试'});
      E.fetchAllComments = async()=>({ok:true,hot:[],latest:[]});
      if (mobPlayQual!=='hires') throw Error('Use the default highest available preference');
      if (!await connectAndSyncLanHost('http://fixture.local:5050')) throw Error('LAN merge failed');
      const list = store.playlists.find(pl=>pl.id==='lanfixture')?.tracks;
      if (list?.length!==2 || list.some(t=>!t._syncTitle || t.token || t.download_url || t.cookies)) throw Error('Invalid sync');
      if (desktopSession()) throw Error('Library sync must not implicitly pair desktop sources');
      // This separate test exercises the explicitly enabled LAN option.
      $('#lanUrlInp').value='http://fixture.local:5050';
      await $('#hubPair').onclick();
      if (desktopSession()?.sources?.length!==events.sources) throw Error('Inconsistent search scope');
      repeatMode='off';
      audioDirect.addEventListener('playing',()=>events.starts.push([qIdx,audioDirect.currentTime,performance.now(),audioDirect.duration]));
      audioDirect.addEventListener('error',()=>events.faults.push(audioDirect.error?.code));
      audioDirect.addEventListener('ended',()=>events.ends.push([qIdx,audioDirect.currentTime,performance.now()]),true);
      switchTab('library');
      switchLibTab('playlists');
    });
    await page.locator('[data-open-pl="lanfixture"] .spr-info').click();
    await page.locator('#libPlayAllBtn').click();
    await page.waitForFunction(()=>events.starts.length && !audioDirect.paused && audioDirect.currentTime>.25,null,{timeout:12000});
    console.log(type.name(),'playing',await page.evaluate(()=>events));
    await page.waitForFunction(()=>events.ends.length===2,null,{timeout:102000,polling:300});
    const data = await page.evaluate(()=>events);
    assert.equal(data.sources,57);
    assert.equal(data.starts.length,2);
    assert.equal(new Set(data.routes).size,2);
    for (let i=0;i<2;i++) {
      assert.equal(data.starts[i][0],i);
      assert(data.starts[i][1]<1);
      assert.equal(data.starts[i][3],46+i);
      assert.equal(data.ends[i][0],i);
      assert(Math.abs(data.ends[i][1]-(46+i))<.1);
      assert(data.ends[i][2]-data.starts[i][2]>(45+i)*1000);
      assert(data.probes.includes(String(61+i)));
    }
    assert(data.terms.includes('北岸回声') && data.terms.includes('沿路信号'));
    assert.deepEqual(data.faults,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS',type.name(),'complete playlist; switch (ms)',data.starts[1][2]-data.ends[0][2],JSON.stringify(data));
  } catch (err) {
    console.error(type.name(),await page.evaluate(()=>({events,note:document.querySelector('#syncNote')?.textContent,
      src:document.querySelector('#audioDirect')?.currentSrc,notice:document.querySelector('#playbackReason')?.textContent})).catch(()=>null),errors);
    throw err;
  } finally { await browser.close(); }
}

Promise.all([chromium,webkit].map(test)).catch(e=>{ console.error(e); process.exitCode=1; });
