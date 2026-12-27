// Replay the Android bridge contract in an isolated WebView stand-in. No external requests.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function resolveFixture() {
  const row = {song_name:'Example',singers:'Lab',duration_sec:210,source:'soda_import'};
  const signal = new AbortController().signal;
  let fail = '', addresses = 0, numeric=false;
  window.Capacitor={Plugins:{
    AttuneNative:{async probeAudioUrl({url}) {
      return fail==='invalid' ? {ok:false,status:200} :
        {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:8400000,finalUrl:url};
    }},
    CapacitorHttp:{async request({url}){
      if (url.includes('song/link?id=987&')) numeric=true;
      if (url.includes('search/get/web')) return {status:200,data:{result:{songs:[
        ['Example (Live)','Lab',210],['Example','Other',210],['Example','Lab',140],['Example','Lab',211],
      ].map(([name,artist,s],i)=>({id:i+1,name,artists:[{name:artist}],duration:1000*s}))}}};
      if (url.includes('types=url')) {
        addresses++;
        return {status:200,data:{url:'https://offline.invalid/selected'}};
      }
      if (fail==='dns') throw Error('unknownhost');
      if (fail==='denied') return {status:403};
      if (fail==='empty') return {status:200,data:{}};
      return {status:200,data:{data:{url:'https://offline.invalid/q'}}};
    }},
  }};
  const ticket=await E.prepareAlternateAddress(row,'high',signal);
  await ticket.result;
  check(ticket.id==='netease_direct:4' && ticket.prefixUrl,'only same edition with compatible artist and duration');
  const result=await E.resolvePlayable(row,{ticket});
  check(result.prepared && result.recording.neteaseId==='4' && addresses===1,'reuse alternate for ID-less imports');
  const numbered = await E.resolvePlayable({...row,source:'qq',qqSongId:'987'},{exactSource:true});
  check(numeric && numbered.recording.qqSongId==='987' && !numbered.recording.qqMid,'preserve QQ numeric IDs without inventing a mid');
  for (const [cause,code] of [['dns','NETWORK'],['denied','RESTRICTED'],['empty','NO_MATCH'],['invalid','BAD_AUDIO']]) {
    fail=cause;
    const error=await E.resolvePlayable({...row,source:'qq',qqMid:'123'},{ticket,exactSource:true}).catch(e=>e);
    check(error.code===code,'failed to classify '+cause);
    check(addresses===1,'an explicit source must not use a different prepared provider');
  }
}

function bridge(){
  const events=window.events={warm:[],lookups:[]};
  window.Capacitor={Plugins:{
    AttuneNative:{
      async warmAudioPrefix({url}) { events.warm.push(url.split('/').pop()); },
      async discardAudioPrefix() {},
      async openAudioRoute() { return {url:'mock:route'}; },
      async probeAudioUrl(){return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:8000000};},
    },
    CapacitorHttp:{async request({url}){
      if (events.slow && url.includes('/api/search/get/web'))
        return {status:200,data:{result:{songs:[{id:812,name:'Test 1',artists:[{name:'Lab'}],duration:200000}]}}};
      const id=new URL(url).searchParams.get('mid');
      if (!id) return {status:404};
      events.lookups.push(id);
      if (id==='1') await new Promise(done=>events.unblock=done);
      return {status:200,data:{data:{url:'https://offline.invalid/'+id}}};
    }},
  }};
}

async function recovery(){
  let src='',paused=true,online=true;
  Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>online});
  const a=audioDirect;
  Object.defineProperties(a,{
    src:{get:()=>src,set:v=>{src=v;}},paused:{get:()=>paused},duration:{value:200},
    readyState:{get:()=>src?4:0},ended:{value:false},
  });
  a.removeAttribute=n=>{if(n==='src')src='';};
  a.load=()=>{if(src)queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));};
  a.pause=()=>{paused=true;};
  a.play=async()=>{paused=false;a.dispatchEvent(new Event('playing'));};
  E.fetchNetEaseLyrics=async()=>({lrc:''});
  E.fetchAllComments=async()=>({comments:[]});
  const tick=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  queue=Array.from({length:5},(_,i)=>({song_name:'Test '+i,singers:'Lab',id:'qq:'+i,qqMid:String(i),source:'qq',duration_sec:200}));
  mobPlayQual='high';
  await playAt(0,false);
  await tick(300);
  check(paused && events.warm.join()==='0,2,3,4' && !store.history.length,'quiet launch primes the selected song and four successors without starting playback');
  await playAt(0,true);
  await tick(725);
  check(events.lookups.join()==='0,1,2,3,4' && events.warm.join()==='0,2,3,4','the remaining three prepare first when the next address stalls');
  events.unblock();
  await tick(60);
  check(events.warm.join()==='0,2,3,4,1','slow first track eventually ready');
  online=false;
  window.dispatchEvent(new Event('offline'));
  await playAt(3,true);
  check(paused && $('#playbackReason').textContent.includes('离线') && events.lookups.length===5,'no network wait while offline');
  online=true;
  window.dispatchEvent(new Event('online'));
  window.dispatchEvent(new Event('online'));
  await tick(360);
  check(!paused && qIdx===3 && $('#playbackNotice').hidden && events.lookups.filter(i=>i==='3').length===2,'one reconnect, no skip');
  online=false;
  const previous=events.lookups.filter(i=>i==='4').length;
  await playAt(4,true);
  online=true;
  window.dispatchEvent(new Event('online'));
  await playAt(0,false);
  await tick(390);
  check(paused && qIdx===0 && !currentStream && events.lookups.filter(i=>i==='4').length===previous+1 &&
    nextAddresses.some(s=>s.track.qqMid==='4'),'one speculative lookup only, stale reconnect must not take over');
  discardNextAudio();
  // The address service remains blocked even while another matching
  // catalogue can supply the same recording. No foreground tap required.
  events.slow=true;
  const start=events.lookups.length;
  await playAt(0,true);
  await tick(1550);
  const first=nextAddresses.find(s=>s.track.qqMid==='1');
  check(first?.stream?.recording?.neteaseId==='812' && first.ticket.prefixId,
    'backup validated and cached before primary timeout');
  const prefix=first.ticket.prefixId;
  events.unblock();
  await tick(80);
  prepareNextAddress();
  check(first.ticket.prefixId===prefix && first.ticket.prefixUrl===(first.stream.effectiveUrl || first.stream.url) &&
    events.lookups.slice(start).filter(id=>id==='1').length===1,
    'late primary cannot replace a working prefix or cause a second lookup');
  await playAt(1,true);
  check(currentStream?.prefixId===prefix,'next playback uses the backup prepared while the primary was blocked');
  discardNextAudio();
  const rows=Array.from({length:500},(_,i)=>({song_name:'Track '+i,singers:'Demo',id:'t'+i}));
  const list=$('#plDetailList');
  $('#plDetailSheet').classList.add('open');
  showTrackList(list,rows,()=>{});
  check(list.querySelectorAll('.t-row').length===32,'large playlist renders incrementally');
  await tick(300);
  for (let i=0;i<25 && list.querySelector('.list-tail');i++){
    list.scrollTop=list.scrollHeight;
    await tick(60);
  }
  check(list.querySelectorAll('.t-row').length===500,'can scroll to last song');
  showTrackList(list,queue,()=>{});
  await tick(100);
  check(list.children.length===5,'no stale page after replacing playlist');
}
async function interrupted() {
  const rawTimer=window.setTimeout;
  const wait=ms=>new Promise(done=>rawTimer(done,ms));
  // Exercise the real retry handlers without spending seconds on every stall.
  const short={450:20,700:30,600:12,1900:40,2500:50};
  window.setTimeout=(fn,ms,...args)=>rawTimer(fn,short[ms] ?? ms,...args);
  const until=async (ready,why)=>{
    for(let tries=0;tries<100;tries++){if(ready())return;await wait(10);}
    throw Error(why);
  };
  let online=true,src='',seconds=0,paused=true;
  const a=audioDirect;
  Object.defineProperties(a,{
    src:{get:()=>src,set:v=>{src=v;}},paused:{get:()=>paused},duration:{value:200},
    currentTime:{get:()=>seconds,set:v=>{seconds=v;}},readyState:{get:()=>src?4:0},ended:{value:false}
  });
  Object.defineProperty(navigator,'onLine',{get:()=>online,configurable:true});
  const net={effectiveType:'2g',saveData:true};
  Object.defineProperty(navigator,'connection',{value:net,configurable:true});
  a.removeAttribute=n=>{if(n==='src')src='';};
  a.load=()=>{seconds=0;if(src)queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));};
  a.pause=()=>{paused=true;a.dispatchEvent(new Event('pause'));};
  a.play=async()=>{paused=false;a.dispatchEvent(new Event('playing'));};
  let mode='missing', route=1;
  const calls=[];
  const rows=Array.from({length:9},(_,i)=>({song_name:'R'+i,singers:'Lab',source:'qq',
    id:'qq:'+i,qqMid:String(i),duration_sec:200}));
  E.fetchNetEaseLyrics=async()=>({lrc:''});
  E.fetchAllComments=async()=>({comments:[]});
  E.prepareAlternateAddress=async(t,quality)=>({id:'other',quality,alternate:{...t},result:Promise.resolve({})});
  Native.networkStatus=async()=>({networkId:route,transport:'Wi-Fi',vpn:route===2});
  await checkPlaybackRoute();
  E.resolvePlayable=async(t,opts)=>{
    calls.push({id:t.id,opts});
    if(mode==='handover'){
      route++;mode='ok';
      throw Object.assign(Error('network'),{code:'NETWORK'});
    }
    if(mode==='missing' || mode==='network' || mode==='one' && t.id==='qq:0')
      throw Object.assign(Error('failure'),{code:mode==='network'?'NETWORK':'NO_MATCH'});
    return {url:'mock:'+calls.length,recording:t,quality:'high',sourceLabel:'Test'};
  };
  queue=rows.slice(0,3);
  await playAt(0);
  await until(()=>calls.length===3 && !advanceTimer,'loop guard');
  check(calls.map(c=>c.id).join()==='qq:0,qq:1,qq:2' && paused,'no repeat after all rows fail');
  queue=rows;
  calls.length=0;
  await playAt(0);
  await until(()=>calls.length===5 && !advanceTimer,'five-item guard');
  check(qIdx===4 && paused,'do not sweep the entire library');
  calls.length=0;
  mode='network';
  await playAt(0);
  await until(()=>calls.length===2 && !advanceTimer,'network guard');
  check(qIdx===0 && paused && reconnectSong && calls.every(c=>c.id===rows[0].id),
    'connection failure retries the same song instead of walking the queue');
  pauseListening();
  check(!reconnectSong,'pause cancels scheduled reconnect');
  shuffleOn=true;
  await playAt(0,true,38);
  const draw=upcomingTracks().map(t=>t.id).join();
  check($('#playbackNotice').hidden && !advanceTimer,'no transient error or skip during automatic retry');
  mode='ok';
  await until(()=>!paused && !mediaOperation,'network recovery without a route event');
  check(qIdx===0 && seconds===38 && calls.length===4 && !reconnectSong,'keep the requested song and progress');
  check(draw===upcomingTracks().map(t=>t.id).join(),'same-song retry preserves shuffle and warm order');
  shuffleOn=false;
  calls.length=0;
  online=false;
  await playAt(0);
  await wait(75);
  check(!calls.length && !advanceTimer && qIdx===0,'offline keeps queue position');
  online=true;
  mode='one';
  await playAt(0);
  togglePlayPause();
  await wait(65);
  check(paused && qIdx===0 && !advanceTimer,'explicit pause wins');
  await playAt(0);
  await playAt(5);
  await wait(65);
  check(!paused && qIdx===5,'manual selection wins');
  await playAt(0);
  await until(()=>qIdx===1 && !paused,'skip unavailable song');
  check($('#playbackNotice').hidden,'skip clears previous failure');
  mode='handover';
  const prev=calls.length;
  await playAt(3);
  check(calls.length===prev+2 && !paused && qIdx===3,'VPN changed while resolving: retry same track once');
  net.saveData=false;
  queue=[rows[3]];
  await playAt(0);
  await until(()=>standby?.ticket,'preparing backup even under a misleading WebView RTT');
  let before=calls.length;
  seconds=40;
  a.dispatchEvent(new Event('stalled'));
  seconds=41;
  await wait(90);
  check(calls.length===before,'a moving clock never triggers recovery');
  selectedSource={...curTrack()};
  const manual=selectedSource;
  a.dispatchEvent(new Event('waiting'));
  await until(()=>calls.length>before && !mediaOperation,'resume stalled recording');
  check(!paused && seconds===41 && calls.at(-1).opts.ticket?.id==='other' &&
    calls.at(-1).opts.excludeIds.includes(manual.id),'use standby to resume manual recording at current position');
  before=calls.length;
  route++;
  await checkPlaybackRoute();
  seconds=43;
  a.dispatchEvent(new Event('waiting'));
  await until(()=>calls.length>before && !mediaOperation,'new route gets its own recovery opportunity');
  check(!paused && seconds===43 && qIdx===0,'second route preserves position');
  seconds=53;
  a.dispatchEvent(new Event('timeupdate'));
  check(!recoveredOnce,'actual progress clears one-shot recovery guard');
  before=calls.length;
  Object.defineProperty(a,'error',{configurable:true,value:{code:2}});
  a.pause(); // Android can queue this event immediately before an error.
  a.dispatchEvent(new Event('error'));
  delete a.error;
  await until(()=>calls.length>before && !mediaOperation,'recover after decoder pause + error');
  check(!paused && seconds===53,'keep progress after transport error');
  before=calls.length;
  a.dispatchEvent(new Event('waiting'));
  togglePlayPause();
  await wait(90);
  check(paused && calls.length===before && !stallTimer,'no unexpected playback after pause');
  let hidden=true;
  Object.defineProperty(document,'hidden',{get:()=>hidden,configurable:true});
  online=false;
  await playAt(0,true,49);
  online=true;
  window.dispatchEvent(new Event('online'));
  await until(()=>!paused && seconds===49,'native lock-screen reconnect keeps position');
  const routeMethod=Native.openAudioRoute;
  Native.openAudioRoute=null;
  online=false;
  await playAt(0,true,52);
  online=true;
  window.dispatchEvent(new Event('online'));
  await until(()=>reconnectSong?.foreground,'visibility-limited browser defers resume');
  check(paused && retryPosition===52,'hidden browser retains the pending intent');
  hidden=false;
  document.dispatchEvent(new Event('visibilitychange'));
  await until(()=>!paused && seconds===52,'browser resumes only in foreground');
  Native.openAudioRoute=routeMethod;
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.setViewportSize({width:360,height:740});
    await page.evaluate(resolveFixture);
    await page.addInitScript(bridge);
    await page.reload();
    await page.evaluate(recovery);
    await page.reload();
    await page.evaluate(interrupted);
    console.log('PASS unavailable-song skips, outage guard, pause, route changes, standby and decoder stalls');
    console.log('PASS imported recordings, failure reasons, quiet launch, concurrent warmup, reconnect and 500-row list');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
