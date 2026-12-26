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
      const searches = {qq:0, netease:0};
      const failedLinks = [];
      let releaseSlowSearch;
      const slowSearch = new Promise(resolve=>{releaseSlowSearch=resolve;});
      const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      window.Capacitor={Plugins:{
        AttuneNative:{async probeAudioUrl({url}){
          const basic = url.includes('outer/url');
          if (scenario==='upgrade' && url===backup) return {ok:true,finalUrl:backup,codec:'flac',sampleRate:96000,bitDepth:24};
          if (basic && scenario==='probe-timeout') return {ok:false,network:true};
          return {ok:true,finalUrl:basic?backup:url,totalBytes:7800000,codec:'mp3'};
        }},
        CapacitorHttp:{async request({url}){
          if (scenario==='offline') throw Error('offline');
          if (scenario==='late-backup' || scenario==='fast-match' || scenario==='upgrade') {
            if (url.includes('client_search_cp')) {
              searches.qq++;
              return {status:200,data:{data:{song:{list:[{
                songmid:'fixture',songname:'Fixture',singer:[{name:'Example'}],interval:196,
              }]}}}};
            }
            if (url.includes('/music/tencent/song/link')) {
              if (scenario==='late-backup') failedLinks.push(url);
              return scenario==='late-backup' ? {status:404,data:{}} :
                {status:200,data:{data:{url:scenario==='upgrade'?backup:primary}}};
            }
            if (url.includes('/api/search/get/web')) {
              searches.netease++;
              if (scenario==='fast-match') {
                await slowSearch;
                throw Error('late search failure');
              }
              await pause(280);
              return {status:200,data:{result:{songs:[{
                id:345,name:'Fixture',artists:[{name:'Example'}],duration:196000,
              }]}}};
            }
          }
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
      scenario='late-backup';
      const imported={...song,source:'hitfm'};
      const alternate=await E.resolvePlayable(imported);
      check(alternate.recording.neteaseId==='345','later valid link survives the first invalid match');
      check(failedLinks.length && failedLinks.length===new Set(failedLinks).size,'failed links tried only once');
      check(searches.qq===1 && searches.netease===1,'reuse a single provider search');
      scenario='fast-match';
      const quick=await Promise.race([E.resolvePlayable(imported),pause(1600).then(()=>null)]);
      releaseSlowSearch();
      check(quick?.recording.qqMid==='fixture','first playable link does not wait on slower searches');
      await pause(25);
      scenario='upgrade';
      const upgraded=await E.resolvePlayable(item,{quality:'hires'});
      check(upgraded.quality==='hires' && upgraded.recording.qqMid==='fixture','compressed primary must not hide higher resolution original');
      scenario='offline';
      let failed=false;
      try { await E.unifiedSearch('Fixture'); } catch { failed=true; }
      check(failed,'network errors distinguished from an empty result');
    });
    console.log('PASS late primary, same-source retry, slow imported-song match, late backup, fast match, offline errors');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
