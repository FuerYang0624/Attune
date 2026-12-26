// All URLs below are handled by in-memory stubs. No music or external service is needed.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function resolver() {
  const t={id:'netease_direct:12',source:'netease_direct',neteaseId:'12',song_name:'Fixture',singers:'Lab',duration:'03:40',qqMid:'mock'};
  const full='https://offline.invalid/full.mp3';
  let lookups=0, probes=0, flac=false, waitForLink;
  window.Capacitor={Plugins:{
    AttuneNative:{async probeAudioUrl({url}) {
      probes++;
      if (flac) return {ok:true,codec:'flac',sampleRate:48000,frames:48000*60};
      return {ok:true,finalUrl:url,codec:'mp3',bitrateKbps:320,totalBytes:(url===full?220:30)*40000};
    }},
    CapacitorHttp:{async request({url}){
      lookups++;
      if (url.includes('/music/tencent/song/link')) {
        if (waitForLink) await waitForLink;
        return {status:200,data:{data:{url:full}}};
      }
      if (url.includes('types=url')) return {status:200,data:{url:'https://offline.invalid/short.mp3'}};

      return {status:404,data:{}};
    }},
  }};
  check(E.truncatedAudio(t,90) && !E.truncatedAudio(t,219), 'formatted duration decoded');
  check(!E.truncatedAudio({...t,duration:'00:30'},30), 'known short recording preserved');
  check(E.truncatedAudio({},30) && !E.truncatedAudio({},28), 'unknown duration needs an exact cut');
  const stream=await E.resolvePlayable(t);
  check(stream.url===full && stream.recording.qqMid==='mock','clip rejected before starting playback');
  const ctrl=new AbortController();
  probes=lookups=0;
  for (const track of [t, {source:'kugou',kugouHash:'test'}, {source:'kuwo',rid:1},
    {source:'migu',miguContentId:'test',miguCopyrightId:'10'}]) {
    const ticket=E.prepareAddress(track,'high',ctrl.signal);
    await ticket.result;
  }
  check(lookups===3 && !probes,'one metadata query per provider, no audio header or alternate requests');
  const qq={...t,source:'qq',qqMid:'id',neteaseId:null};
  let release;
  waitForLink=new Promise(done=>{release=done;});
  const ticket=E.prepareAddress(qq,'high',ctrl.signal);
  const request=E.resolvePlayable(qq,{ticket,quality:'high'});
  await flush();
  check(lookups===4 && probes===0,'foreground joins pending address');
  release();
  const played=await request;
  check(played.url===full && played.prepared && lookups===4 && probes===1,'only selected recording gets validated');
  let code;
  flac=true;
  try { await E.resolvePlayable(t,{exactSource:true}); code=''; } catch (error) { code=error.code; }
  check(code==='PREVIEW','FLAC duration overrides requested quality');
}

async function player() {
  const a=audioDirect;
  let src='', paused=true, duration=200, seconds=0, ended=false, ready=4;
  Object.defineProperties(a,{
    src:{get:()=>src,set:v=>{src=v;}}, paused:{get:()=>paused},
    currentTime:{get:()=>seconds,set:v=>{seconds=v;}}, duration:{get:()=>duration},
    readyState:{get:()=>src?ready:0}, ended:{get:()=>ended},
  });
  a.removeAttribute=n=>{if(n==='src')src='';};
  a.load=()=>{seconds=0;ended=false;if(src)queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));};
  a.pause=()=>{paused=true;};
  a.play=async()=>{paused=false;a.dispatchEvent(new Event('playing'));};
  E.fetchNetEaseLyrics=async()=>({lrc:''});
  E.fetchAllComments=async()=>({comments:[]});
  const conn={type:'cellular',effectiveType:'4g',saveData:false};
  Object.defineProperty(navigator,'connection',{configurable:true,value:conn});
  const delay=window.setTimeout, settle=()=>new Promise(done=>delay(done,60));
  window.setTimeout=(f,ms,...p)=>delay(f,ms===420?20:ms,...p);
  const calls=[],prepared=[];
  let active=0,peak=0,release;
  E.prepareAddress=(t,q,signal)=>{
    prepared.push(t.id);
    peak=Math.max(peak,++active);
    const result=(t.id==='qq:1' && !release ? new Promise(done=>{release=done;}) : Promise.resolve(true))
      .finally(()=>{active--;});
    return {id:t.id,result};
  };
  E.resolvePlayable=async(t,o)=>{
    calls.push([t.id,o]);
    if(o.ticket) await o.ticket.result;
    return {url:'mock:'+t.id,quality:o.quality,recording:{...t},sourceLabel:'mock'};
  };
  queue=Array.from({length:180},(_,i)=>({song_name:'Test '+i,singers:'Lab',id:'qq:'+i,qqMid:String(i),source:'qq',duration:'03:20'}));
  mobPlayQual='high';
  await playAt(0,true);
  scheduleNextAudio();
  await settle();
  check(calls.length===1 && prepared.join()==='qq:1' && store.history.length===1,'pending first address blocks later background work');
  const started=playAt(1,true);
  check(calls.length===2 && calls.at(-1)[1].ticket?.id==='qq:1','immediate handoff without 700ms waiting');
  release(true);
  await started;
  check(src==='mock:qq:1' && store.history.length===2,'consume in-flight query');
  await settle();
  check(peak===1 && prepared.join()==='qq:1,qq:2,qq:3' && nextAddresses.length===2,'cellular prepares next two in order, no parallel requests');
  await playAt(2,true);
  await settle();
  check(prepared.join()==='qq:1,qq:2,qq:3,qq:4' && calls.at(-1)[1].ticket.id==='qq:2','sliding window preserves the next address');
  conn.saveData=true; refreshWarmup();
  conn.effectiveType='2g'; conn.saveData=false; refreshWarmup();
  await settle();
  check(!nextAddresses.length && prepared.length===4,'skip data saver and slow links');
  conn.effectiveType='3g';
  window.dispatchEvent(new Event('online'));
  await settle();
  check(nextAddresses.length===2 && prepared.length===6,'resume after network recovery');
  ready=2;
  a.dispatchEvent(new Event('waiting'));
  await settle();
  check(!nextAddresses.length && prepared.length===6,'pause during buffering');
  ready=4;
  a.dispatchEvent(new Event('playing'));
  await settle();
  check(nextAddresses.length===2 && prepared.length===8,'retry after buffering');
  repeatMode='one';
  resetUpcoming();
  await settle();
  check(!nextAddresses.length && prepared.length===8,'skip single repeat');
  repeatMode='all';shuffleOn=true;resetUpcoming();
  const at=upcomingQueueIndex();
  await settle();
  check(nextAddresses.length===1 && nextAddresses[0].track===queue[at] && at!==2,'shuffle follows prefetch decision');
  playNext(false);
  await flush();
  check(qIdx===at && calls.length===4 && src==='mock:qq:'+at && calls.at(-1)[1].ticket.id===queue[at].id,'shuffle consumes prepared item');
  discardNextAudio();
  // Some players report a correct duration initially, then emit ended for a
  // truncated response after updating duration to match the partial data.
  ended=true;seconds=duration=90;
  a.dispatchEvent(new Event('ended'));
  await flush();
  check(qIdx===at && !currentStream && !$('#playbackNotice').hidden && calls.length===5,'short end retries once without advancing');
  check(calls.at(-1)[1].excludeIds[0]===queue[at].id,'do not repeat clipped source');
  duration=200; shuffleOn=false;
  await playAt(2,true);
  await settle();
  const before=prepared.length;
  duration=240;
  seconds=220;
  nextAddresses[0].started -= NEXT_AUDIO_TTL-9000;
  nextAddresses[1].started -= NEXT_AUDIO_TTL+1000;
  for (let i=0;i<10;i++) a.dispatchEvent(new Event('timeupdate'));
  await settle();
  a.dispatchEvent(new Event('timeupdate'));
  await settle();
  check(prepared.slice(before).join()==='qq:3,qq:4' && nextAddresses.every(slot=>freshAddress(slot,20000)),
    'one renewal near natural end for expired and expiring addresses');
  duration=200;
  nextAddresses[0].started -= NEXT_AUDIO_TTL;
  await playAt(3,true);
  check(!calls.at(-1)[1].ticket && calls.at(-1)[0]==='qq:3','expired links resolve again');
  await settle();
  queue[4]={...queue[4],id:'qq:999',qqMid:'999'};
  await playAt(4,true);
  check(src==='mock:qq:999' && !calls.at(-1)[1].ticket,'same title, different recording cannot reuse a prepared URL');
  discardNextAudio();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(resolver);
    await page.reload();
    await page.evaluate(player);
    console.log('PASS mobile clip detection, bounded next-track prefetch, data saver and shuffle');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
