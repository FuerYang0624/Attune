// Offline UI, pairing and queue contracts. Real AVAudioFile / WKWebView are
// exercised in the iPhone and iPad simulator job, not mocked by this test.
const {chromium,webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function desktopFlow() {
  const item=i=>({song_name:'本地演示 '+i,track_id:'i'+i,source_id:'Fixture',singers:'演示',
    identifier:'n'+i,duration_sec:180,needs_resolve:true});
  const old=[item(0),item(1),item(2)];
  const list=[item(10),item(11),item(12)];
  const order=()=>playQueue.map(t=>t.track_id).join(' ');
  let count=0;
  playAtIndex=index=>{
    check(index>=0 && index<playQueue.length,'bad index');
    queueIndex=index;
    delete playQueue[index]._queuedNext;
    plannedShuffle=[];
    count++;
  };
  schedulePrefetchNext=()=>{};
  resolveStream=async row=>({...row,token:'fixture-'+row.track_id});
  await selectDesktopTrack(list,2,'search:3');
  check(order()==='i12' && queueContextId!=='search:3','first search must not subscribe to later pages');
  startQueueFromList(old,1,'playlist:demo');
  const previous=playQueue.slice();
  await selectDesktopTrack(list,1,'search:4');
  check(order()==='i0 i1 i11 i2' && queueIndex===2 && playQueue[1]===previous[1] &&
    currentTrack().token==='fixture-i11' && queueContextId==='playlist:demo','lost queue after single search');
  shuffleOn=true;
  repeatMode='one';
  enqueueNext(item(2));enqueueNext(item(12));enqueueNext(item(12));
  check(order()==='i0 i1 i11 i12 i2','future track should move only once');
  const saved=JSON.parse(localStorage.getItem('musebox_session_v1'));
  check(saved.queue[3]._queuedNext && saved.queue[4]._queuedNext && !saved.queue[2].token,'priority or credentials persisted incorrectly');
  check(upcomingTracks().slice(0,2).map(t=>t.track_id).join()==='i12,i2','shuffle must respect both selections');
  playNext(true);playNext(true);
  check(currentTrack().track_id==='i2','repeat overrode explicit next');
  enqueueNext(item(1));
  check(order()==='i0 i1 i11 i12 i2 i1' && queueIndex===4,'moved history before active resolver');
  playPrev();
  check(currentTrack().track_id==='i12','lost shuffle history after insertion');
  $('#clearQueueBtn').click();
  const n=count;
  enqueueNext(item(18));
  check(count===n && order()==='i18','adding to empty queue started audio');
  $('#prefsBtn').click();
  $('[data-ptab="sync"]').click();
  await flush();
  const pair={lan_ip:'192.168.42.4',lan_url:'http://192.168.42.4:8000',short_code:'1234'};
  renderLanPairing(pair);
  check($('#lanQrBox svg') && !$('#phonePair').hidden && $('#phoneInstall').hidden,'pair mode');
  $('[data-phone-view="ios"]').click();
  check($('#phoneInstallQR svg') && $('#phonePair').hidden && !$('#phoneInstall').hidden,'iPhone mode');
  const qr=$('#phoneInstallQR').innerHTML;
  renderLanPairing({});
  check($('#phoneInstallQR').innerHTML===qr && $('#copyMobileInstall').dataset.url==='https://github.com/FuerYang0624/Attune/blob/main/mobile/IOS.md' &&
    !$('#phoneIOSGuide').hidden && $('#phoneIOSGuide').href.endsWith('/Attune-iOS-Xcode.zip'),'lost public URL on LAN error');
  $('[data-phone-view="android"]').click();
  check($('#copyMobileInstall').dataset.url.endsWith('/Attune-Android.apk') && $('#phoneIOSGuide').hidden &&
    $('#phoneInstallQR').innerHTML!==qr,'Android target');
  renderLanPairing(pair);
  $('[data-phone-view="pair"]').click();
  check($('#lanUrlChip').textContent===pair.lan_url && !$('#phonePair').hidden && $('#phoneInstall').hidden,'lost local address');
  $('[data-phone-view="ios"]').click();
}

function fakeIOS() {
  Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari/605.1'});
  window.iosItems=[];
  window.iconCalls=[];
  window.guideVersion=null;
  window.cacheCalls=[];
  const sample=(key,title)=>({file:'file:///private/var/test/Documents/Music/'+encodeURIComponent(title)+'.wav',
    key:key.repeat(64),title,artist:'演示',seconds:30});
  window.Capacitor={
    isNativePlatform:()=>true,getPlatform:()=>'ios',
    convertFileSrc:url=>url.replace('file:///','capacitor://localhost/_capacitor_file_/'),
    Plugins:{AttuneLyrics:{
      setLauncherIcon:async op=>{window.iconCalls.push(op);return op.checkOnly?{matches:false}:{changed:true};},
      configurePlayback:async()=>{},setLyricsAwake:async()=>{},getAudioState:async()=>({active:false}),
      addListener:()=>({remove(){}}),
      queueAudio:async args=>{
        window.cacheCalls.push(args);
        const complete=args.ticket==='full';
        return {ticket:args.ticket||'active',pending:!complete,complete,bytes:complete?9000000:256,
          totalBytes:9000000,ttlMs:60000,file:'file:///private/var/mobile/Library/Caches/AttunePlaybackV1/a113-b21.wav'};
      },
      listMusic:async()=>({tracks:window.iosItems}),
      importMusic:async()=>{
        window.iosItems=[sample('a','01 测试 #1'),sample('b','02 远方 & 城市'),
          {...sample('c','03 错误路径'),file:'file:///tmp/private.mp3'},sample('x','04 错误标识'),
          {...sample('d','05 非本地'),file:'https://example.invalid/Documents/Music/test.mp3'}];
        return {tracks:window.iosItems,added:2,skipped:1};
      },
      openInstallGuide:async({version})=>{window.guideVersion=version;},
    }}
  };
}
async function mobileFlow(){
  saveJSON('attune_mob_last_queue_v1',{cleared:true,tracks:[]});
  await bootAttuneMobile();
  $('#stbMine').click();$('#libTabs [data-lib="downloads"]').click();await flush();
  check(!$('#iosLibrary').hidden && !$('#iosHelp').hidden,'missing iOS actions');
  check(iconCalls.length===1 && iconCalls[0].checkOnly && !$('#mobIconRetry').hidden,'iOS startup must not prompt');
  $('#mobIconRetry').click();await flush();
  check(!iconCalls[1].checkOnly && $('#mobIconRetry').hidden,'explicit restore of launcher icon');
  const icons=$$('#mobIconGrid input');
  icons[1].click();await flush();icons[0].click();await flush();
  check(iconCalls[2].id===icons[1].value && iconCalls[3].id===icons[0].value,'iOS alternate and primary icon');
  $('#iosImport').click();await flush();
  check(store.downloads.length===2 && $$('#libTrackList .t-row').length===2,'import list or filtering');
  const [a,b]=store.downloads;
  check(localStream(a).url.endsWith('%231.wav') && !localStream({...a,song_name:'spoof'}),'local URL allowlist');
  check(!localStorage.getItem('attune_mob_store_v1').includes('/private/'),'saved container URL');
  check(!E.portableTrack(a).localUri,'sync leaked local handle');
  $('#iosInstallGuide').click();await flush();
  check(window.guideVersion===APP_VERSION,'help version');
  const address='https://fixture.invalid/queue.wav';
  const opened=await AudioCache.openAudioRoute({url:address});
  check(opened.ticket==='active' && !opened.url,'a partial iOS file must never go to the decoder');
  const slot={track:b,tier:mobPlayQual,controller:new AbortController(),ticket:{}};
  await requestPrefix(slot,address);
  check(slot.disk && !slot.complete && window.cacheCalls.some(c=>c.action==='warm'),'iOS not prefetching a future recording');
  slot.controller.abort();
  check(window.cacheCalls.some(c=>c.action==='discard'),'stale iOS request was not cancelled');
  const stream={url:address,prefixId:'full'};
  keepActiveTicket(a,stream);
  const cached=await findOfflineAudio(a,true);
  check(cached?.cacheOnly && cached.prefixId==='full','forgot completed iOS recording');
  const route=await AudioCache.openAudioRoute({url:address,ticket:cached.prefixId,cacheOnly:true});
  check(route.url.startsWith('capacitor://localhost/') && route.url.endsWith('a113-b21.wav'),'offline iOS file route');
  recentAudio=[];
  window.fetch=async url=>url.includes('api.github.com') ? Response.json({tag_name:'v9.3.0',
    assets:['Attune-Android.apk','Attune-iOS-Unsigned.ipa','Attune-iOS-Xcode.zip'].map(name=>
      ({name,state:'uploaded',browser_download_url:'https://github.com/FuerYang0624/Attune/releases/download/v9.3.0/'+name}))}) : new Response('');
  const info=await E.checkAppUpdate(APP_VERSION);
  check(info.downloadUrl?.endsWith('/Attune-iOS-Xcode.zip') && info.downloadUrls.length===2,'iPad desktop UA got wrong update');
  let starts=0;
  playAt=i=>{qIdx=i;starts++;persistQueueSnapshot();};
  const first=$('#libTrackList .t-name');
  first.click();await flush();
  check(starts===1 && curTrack().localUri===a.localUri && activeTab==='library','title tap should stay');
  $$('#libTrackList .play-next')[1].click();
  check(starts===1 && queue[1].localUri===b.localUri,'queue local next');
  window.iosItems=window.iosItems.slice(1);
  await refreshIOSMusic();
  check(!localStream(a) && !restoreMobileTrack(a) && localStream(b),'removed document reused or sent to catalogue');
}
(async()=>{
  for (const type of [chromium,webkit]) {
    const browser=await type.launch(type===chromium?{channel:'chrome',args:['--disable-background-networking']}:{});
    try {
      const desk=await launchApp(browser,'attune/web');
      await desk.setViewportSize({width:1360,height:820});
      await desk.evaluate(desktopFlow);
      if (process.env.ATTUNE_SHOTS) await desk.locator('#prefsModal').screenshot({path:process.env.ATTUNE_SHOTS+'/pair-'+type.name()+'.png'});
      for(const [width,height] of [[375,750],[820,1180]]){
        const page=await launchApp(browser,'mobile/www');
        await page.setViewportSize({width,height});
        await page.addInitScript(fakeIOS);
        await page.reload();
        await page.evaluate(mobileFlow);
        await page.waitForTimeout(350);
        await page.evaluate(()=>check(document.documentElement.scrollWidth<=innerWidth &&
          $('#iosImport').getBoundingClientRect().right<=innerWidth,'library extends outside viewport'));
        if (process.env.ATTUNE_SHOTS) await page.screenshot({path:process.env.ATTUNE_SHOTS+'/lib-'+type.name()+width+'.png'});
        await page.close();
      }
      console.log('PASS',type.name(),'single-track queue, explicit next, QR modes, iOS library, deleted files, iPad update');
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
