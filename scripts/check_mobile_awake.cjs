// Offline. A slow wake lock must be released even after rapidly leaving lyrics.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(async()=>{
      const events=[];
      window.Capacitor={Plugins:{AttuneLyrics:{async setLyricsAwake({enabled}){events.push(enabled);}}}};
      showListenPage(1);
      window.dispatchEvent(new Event('pagehide'));
      window.dispatchEvent(new Event('pageshow'));
      showListenPage(2);
      showListenPage(0);
      check(String(events)==='true,false,true,false','native foreground and exit');
      window.Capacitor.getPlatform=()=>'ios';
      queue=[{id:'1'},{id:'2'},{id:'3'},{id:'4'}];
      qIdx=0;
      const slots=queue.slice(1).map(track=>({track,controller:new AbortController(),
        ticket:{prefixUrl:'https://offline.invalid/synthetic'}}));
      slots.forEach(warmPrefix);
      check(slots[0].iosMedia?.paused && slots[1].iosMedia?.paused && !slots[2].iosMedia,
        'WebKit warms only two silent media resources');
      slots.forEach(s=>s.controller.abort());
      check(slots.every(s=>!s.iosMedia),'release speculative WebKit media');
      queue=[];qIdx=-1;
      delete window.Capacitor;
      const pending=[];
      let released=0;
      Object.defineProperty(navigator,'wakeLock',{value:{
        request:type=>new Promise(resolve=>pending.push(()=>resolve({
          async release(){released++;},addEventListener(){}
        }))) }});
      showListenPage(1);
      showListenPage(0);
      pending.shift()();
      await flush();
      check(released===1 && !lyricScreen,'late permission');
      showListenPage(1);
      pending.shift()();
      await flush();
      check(!!lyricScreen,'read lyrics even while paused');
      switchTab('library');
      await flush();
      check(released===2 && !lyricScreen,'release on tab change');
    });
    console.log('PASS foreground-only lyrics keep-awake, rapid transition and delayed browser grant');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
