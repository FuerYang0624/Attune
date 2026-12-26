// Reproduce a slow connection using only in-page test doubles.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(async()=>{
      const primary='https://offline.invalid/primary.wav';
      const backup='https://offline.invalid/backup.wav';
      const song={song_name:'Fixture',singers:'Example',duration_sec:196};
      const item={...song,neteaseId:'234',source:'netease_direct'};
      let scenario='probe-timeout';
      const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      window.Capacitor={Plugins:{
        AttuneNative:{async probeAudioUrl({url}){
          const basic = url.includes('outer/url');
          if (basic && scenario==='probe-timeout') return {ok:false,network:true};
          return {ok:true,finalUrl:basic?backup:url,totalBytes:7800000,codec:'mp3'};
        }},
        CapacitorHttp:{async request({url}){
          if (scenario==='offline') throw Error('offline');
          if (url.includes('types=url')) {
            if (scenario==='probe-timeout') await pause(1100);
            return {status:200,data:{url:primary,br:320}};
          }
          if (scenario==='imported' && url.includes('/api/search/get/web')) {
            await pause(2180);
            return {status:200,data:{result:{songs:[{
              id:234,name:'Fixture',artists:[{name:'Example'}],duration:196000
            }]}}};
          }
          return {status:404,data:{}};
        }},
      }};
      const first=await E.resolvePlayable(item);
      check(first.url===primary,'an unverified address must not cancel a slow verified address');
      scenario='retry';
      const second=await E.resolvePlayable(item,{excludeUrls:[primary]});
      check(second.url===backup,'same recording via other link');
      scenario='imported';
      const mapped=await E.resolvePlayable({...song,source:'soda_import'});
      check(mapped.recording.neteaseId==='234','late exact recording still available for shared playlist');
      scenario='offline';
      let failed=false;
      try { await E.unifiedSearch('Fixture'); } catch { failed=true; }
      check(failed,'network errors distinguished from an empty result');
    });
    console.log('PASS late primary, same-source retry, slow imported-song match, offline errors');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
