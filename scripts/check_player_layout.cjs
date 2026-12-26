// Offline geometry and gesture regression tests for the desktop player.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

async function measure(side) {
  document.documentElement.style.setProperty('--sidebar-w', side+'px');
  const rect = s => document.querySelector(s).getBoundingClientRect();
  const title = rect('.brand-lockup'), tagline = rect('.brand-motto');
  const where = ' @ ' + innerWidth + '/' + side;
  check(Math.abs(title.right-tagline.right)<1 && title.right<=rect('.sidebar').right, 'brand'+where);
  check(rect('.np-center').left >= rect('#npPlayQualBtn').right,'quality position'+where);
  check(rect('#npSourceSwitchBtn').left >= rect('.np-center').right,'source overlaps transport'+where);
  const buttons = Array.from(document.querySelectorAll('#player button, #player .vol-track')).map(b=>[b.id || b.className, b.getBoundingClientRect()]).filter(x=>x[1].width);
  for (let i=0; i<buttons.length; i++) {
    const [name,a] = buttons[i];
    check(a.left >= rect('#player').left && a.right <= rect('#player').right, 'bounds '+name+where);
    for (const [other,b] of buttons.slice(i+1)) {
      const overlap = Math.min(a.right,b.right)-Math.max(a.left,b.left) > 1 &&
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) > 1;
      check(!overlap, name+' overlaps '+other+where);
    }
  }
  check(rect('#npTitle').width > 34,'title invisible'+where);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const p = await launchApp(browser,'attune/web');
    p.setDefaultTimeout(3500);
    await p.addStyleTag({content:'* { transition: none !important; animation: none !important }'});
    await p.evaluate(() => {
      const t={song_name:'晴空之下的漫长一日（现场版）',singers:'林间的风与雨',track_id:'demo',
        source:'Apple Music',source_id:'AppleMusicClient',token:'file',quality_basis:'header',
        lossless:true,verified_lossless:true,sample_rate:96000,bit_depth:24};
      playQueue=[t];queueIndex=0;
      updateNowPlayingUI(t);
      $('#queueBadge').textContent='100';
      $('#queueBadge').hidden=false;
      check($('#npPlayQualBtn').dataset.quality==='hires','actual quality');
      const names = ['网易云','QQ 音乐','酷狗','酷我','汽水','咪咕','Apple Music','本地'];
      check(new Set(names.map(sourceEmblem)).size===names.length, 'distinct source artwork');
      check(!sourceEmblem('<script>test').includes('<script>'), 'unsafe source');
    });
    await p.evaluate(()=>{
      const marks = new Set();
      for (const name of ['网易云','QQ 音乐','酷狗','酷我','汽水','咪咕','Apple Music','波点','千千','Deezer','Audius','Spotify','SoundCloud','哔哩哔哩','抖音','YouTube Music']) {
        const wrapper=document.createElement('span');
        wrapper.innerHTML=sourceEmblem(name);
        const svg=wrapper.querySelector('svg.source-emblem');
        check(svg && !wrapper.querySelector('img,image,use'), 'self-contained vector for '+name);
        const path=svg.querySelector('path');
        check(path && path.getTotalLength()>8,'visible artwork for '+name);
        marks.add(path.getAttribute('d'));
      }
      check(marks.size===16, 'all provider symbols have distinct silhouettes');
      check(sourceEmblem('未知音源',false)==='' && sourceEmblem('本地').startsWith('<svg'), 'no unrelated provider artwork');
    });
    for (const width of [721,820,821,880,940,941,960,1001,1024,1081,1180,1181,1280,1281,1320,1440,1728,2144,2560]) {
      await p.setViewportSize({width,height:Math.max(640,Math.floor(width*.67))});
      for (const side of [176,212,320]) await p.evaluate(measure,side);
    }
    await p.locator('#npPlayQualBtn').click();
    assert.ok(await p.locator('#playQualPop').isVisible());
    await p.evaluate(()=>{
      window.__attuneNativeAction('playbackOutput',{rate:44100,route:'蓝牙'});
      const details=$('#playQualPop .pqp-head small').textContent;
      check(details.includes('44.1 kHz') && details.includes('96 kHz'),'separate source and output rates');
      check($('#qualityOutputNote').textContent.includes('蓝牙'),'Bluetooth caveat');
      const device={route:'USB',rate:48000,rates:[[44100,48000],[96000,96000]]};
      check(outputAdvice(device,96000).includes('手动选择'),'matching settings available');
      check(outputAdvice(device,88200).includes('未列出'),'do not assume continuous rate support');
      check(!outputAdvice({...device,rates:[]},96000).includes('未列出'),'unavailable device capabilities');
      const wheel = id => $(id).dispatchEvent(new WheelEvent('wheel',{deltaY:-80,bubbles:true,cancelable:true}));
      setVolume(.45); wheel('#volTrack');
      check(Math.round(audio.volume*100)===48,'volume wheel');
      let time=4;
      Object.defineProperties(audio,{
        duration:{configurable:true,get:()=>120},currentTime:{configurable:true,get:()=>time,set:t=>time=t}
      });
      wheel('#seekTrack');
      check(time===9, 'seek wheel');
      delete audio.duration;delete audio.currentTime;
    });
    await p.locator('#npPlayQualBtn').click();
    await p.evaluate(()=>{
      $('#viewSearch').classList.add('active');
      $('#placeholder').hidden=false;
      const wrap=$('#searchResultsWrap');
      check(wrap.scrollHeight <= wrap.clientHeight + 1, 'requires tall canvas');
    });
    const wheel = () => p.locator('#placeholder').dispatchEvent('wheel',{deltaY:100});
    await wheel();
    await p.waitForFunction(()=>document.querySelector('#searchResultsWrap').style.transform!=='');
    await p.waitForFunction(()=>document.querySelector('#searchResultsWrap').style.transform==='');
    for (const origin of ['#homeEraList','.era-dial']) {
      await p.locator(origin).dispatchEvent('wheel',{deltaY:80});
      await p.waitForTimeout(50);
      assert.equal(await p.locator('#searchResultsWrap').evaluate(el=>el.style.transform),'');
    }
    await p.emulateMedia({reducedMotion:'reduce'});
    await wheel();
    await p.waitForTimeout(50);
    assert.equal(await p.locator('#searchResultsWrap').evaluate(el=>el.style.transform),'');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.setViewportSize({width:1024,height:610});
    await p.mouse.move(540,295);await p.mouse.wheel(0,164);
    await p.waitForFunction(()=>document.querySelector('#searchResultsWrap').scrollTop>0);
    assert.equal(await p.locator('#searchResultsWrap').evaluate(el=>el.style.transform),'');
    await p.locator('#searchResultsWrap').evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await wheel();
    await p.waitForFunction(()=>document.querySelector('#searchResultsWrap').style.transform!=='');
    await p.waitForFunction(()=>document.querySelector('#searchResultsWrap').style.transform==='');
    await p.evaluate(()=>{
      $('#clearQueueBtn').click();
      check(!$('#npPlayQualBtn').dataset.quality && $('#npSourceSwitchBtn').disabled, 'stale quality/source');
    });
    console.log('PASS wordmark and player in 57 layouts, source art, quality, empty queue, native scroll, bounded wheel feedback and reduced motion');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
