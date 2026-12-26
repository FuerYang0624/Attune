// Browser fixtures only. Neither an Internet connection nor user data is used.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const p=await launchApp(browser,'mobile/www');
    await p.setViewportSize({width:320,height:640});
    await p.evaluate(async()=>{
      E.buildPersonalizedTop100=async()=>[];
      await fillFirstQueue(false);
      check(!curTrack() && !$('#playbackNotice').hidden && $('#playbackSource').hidden,'fresh installation offers retry without a phantom recording');
      E.fetchNetEaseLyrics=async()=>({lrc:''});
      E.buildPersonalizedTop100=async()=>[{id:'recovered',song_name:'First',singers:'Test'}];
      window.dispatchEvent(new Event('online'));
      await new Promise(resolve=>setTimeout(resolve,550));
      check(curTrack()?.id==='recovered' && audioDirect.paused && $('#playbackNotice').hidden,'no sound on late first-start recovery');
      localStorage.clear();
    });
    await p.reload();
    await p.evaluate(async()=>{
      const item={song_name:'Offline',singers:'Test',id:'qq:demo',source:'qq',qqMid:'demo',
        token:'private',url:'secret',localUri:'private',_alts:[{cookie:'private'}]};
      E.buildPersonalizedTop100=async()=>[item];
      await loadChart('taste');
      E.browseMobilePlaza=async()=>[{id:'3',title:'Fixture',platform:'qq',cookie:'private'}];
      await loadMobilePublicPlaza();
      const data=localStorage.getItem('attune_mob_discovery_v1');
      check(data.includes('Offline') && data.includes('Fixture') && !/private|secret/.test(data),'only cache discovery fields');
    });
    await p.reload();
    await p.evaluate(async()=>{
      activeTab='discover';
      $('#dsecRec').hidden=false;
      $('#discoverHomeArea').hidden=false;
      let reject;
      E.buildPersonalizedTop100=()=>new Promise((_,fail)=>{reject=fail;});
      const list=await Promise.race([showChart(),new Promise(resolve=>setTimeout(resolve,300))]);
      check(list?.[0]?.qqMid==='demo' && !$('#chartStatus').hidden,'return cached items immediately');
      reject(Error('offline'));
      await flush();
      check($('#chartStatus').textContent.includes('上次') && $('#chartList').textContent.includes('Offline'),'visible stale state');
      E.buildPersonalizedTop100=async()=>[{song_name:'New',singers:'B'}];
      window.dispatchEvent(new Event('online'));
      await new Promise(resolve=>setTimeout(resolve,520));
      check($('#chartStatus').hidden && chartCache.taste[0].song_name==='New','recover on network change');
      E.browseMobilePlaza=async()=>{throw Error('offline');};
      await loadMobilePublicPlaza();
      check($('#mobPublicPlazaGrid').textContent.includes('Fixture') && !mobPlazaPage,'previous front page only');
      playlistQuery='NoMatch';
      await loadMobilePublicPlaza();
      check(!$('#mobPublicPlazaGrid').textContent.includes('Fixture'),'no stale unrelated search results');
      E.checkConnectivity=async()=>[{label:'test1',ok:true,ms:145},{label:'test2',ok:false,reason:'超时'}];
      await $('#testNetwork').onclick();
      check(/145 ms.*超时/.test($('#connectionResult').textContent) && !$('#testNetwork').disabled,'per-provider retryable diagnostics');
      const signed='https://p1.music.126.net/album.jpg?token=xyz';
      check(coverVariant(signed,180)===signed,'keep signed CDN URLs');
      check(coverVariant('https://p1.music.126.net/album.jpg',180).includes('180y180'),'bounded cover size');
    });
    console.log('PASS discovery metadata cache, offline fallback, network recovery, cover sizing and diagnostics');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
