// No media is requested. Hold each fake resolution open to expose races.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function testQueue() {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const track = i => ({track_id:String(i),identifier:String(i),source_id:'QQMusicClient',
    song_name:'Fixture '+i,singers:'Offline',duration_sec:180,needs_resolve:true});
  const net = {effectiveType:'4g',saveData:false};
  Object.defineProperty(navigator,'connection',{value:net});
  Object.defineProperties(audio, {
    paused:{get:()=>false},readyState:{get:()=>4},seeking:{get:()=>false},
  });
  const calls = [], other = [], plans = [];
  queueMetadata.schedule = (items,i) => plans.push(items.slice(i+1,i+3).map(t=>t.track_id));
  window.fetch = async (path,opts) => {
    if (path !== '/api/resolve') { if (path.includes('/stream/')) other.push(path); return Response.json({}); }
    const {track_id:id, quality} = JSON.parse(opts.body);
    return new Promise(done => calls.push({id,quality,priority:opts.priority,send:()=>done(
      Response.json({token:'hot'+id,needs_resolve:false,quality_tier:quality,requested_quality:quality})
    )}));
  };
  async function expectCall(number,id) {
    for (let i=0; i<150 && calls.length<number; ++i) await wait(20);
    const call = calls[number-1];
    check(calls.length===number && call?.id===id && call.priority==='low' && call.quality===playQuality,
      'unexpected prefetch '+JSON.stringify(calls));
    return call;
  }
  playQueue=Array.from({length:7},(_,i)=>track(i));
  queueIndex=0; repeatMode='off'; shuffleOn=false;
  schedulePrefetchNext(); schedulePrefetchNext();
  const first = await expectCall(1,'1');
  check(plans.length===1 && plans[0].join()==='1,2','metadata delayed by resolution');
  const foreground = resolveStream(playQueue[1],playQuality);
  check(calls.length===1,'duplicate foreground request');
  first.send();
  check((await foreground).token==='hot1','foreground did not reuse prefetch');
  const second = await expectCall(2,'2');
  check(canUseToken(playQueue[1],playQuality),'prepared token was discarded');
  const obsolete = playQueue[2];
  enqueueNext(track(8));
  await wait(400);
  check(calls.length===2,'overlapping background resolutions');
  second.send();
  const next = await expectCall(3,'8');
  check(!obsolete.token,'outdated result committed to queue');
  next.send();
  await wait(1650);
  check(playQueue[1].token==='hot8' && calls.length===3 && !other.length,'unnecessary requests '+other);
  shuffleOn=true;
  let selected;
  playAtIndex = i => { selected=playQueue[i]; };
  playNext();
  check(selected===playQueue[1],'play next ignored explicit selection');
  queuedNext=null; plannedShuffle=[];
  const random = Math.random;
  Math.random=()=>0.75;
  const ahead=upcomingTracks().slice();
  Math.random=()=>0;
  playNext();
  Math.random=random;
  check(selected===ahead[0] && ahead[0]!==ahead[1] && !ahead.includes(currentTrack()),'random queue changed');
  shuffleOn=false; queueIndex=playQueue.length-1;
  check(upcomingTracks().length===0,'end of non-repeating queue');
  repeatMode='all';
  check(upcomingTracks()[0]===playQueue[0],'repeat all did not wrap');
  const count=plans.length;
  repeatMode='one'; schedulePrefetchNext(); await wait(320);
  repeatMode='off'; queueIndex=2;
  net.saveData=true; schedulePrefetchNext(); await wait(320);
  net.saveData=false; schedulePrefetchNext(); audio.dispatchEvent(new Event('waiting')); await wait(320);
  check(plans.length===count && calls.length===3,'prefetch during buffering, metered data or single repeat');
  queueIndex=0;
  playQueue=[track(20)];
  appendQueuedTracks([track(21)]);
  appendQueuedTracks([track(22)]);
  const appended=await expectCall(4,'21');
  check(plans.at(-1).join()==='21,22','late imported songs were not scheduled');
  stopQueuePrefetch();
  appended.send();
  await flush();
  check(!playQueue[1].token,'canceled response changed the queue');
  openCols.utility=false; playQueue=Array.from({length:500},(_,i)=>track(i)); renderQueue();
  check(queueListDirty && !$('#queueList').children.length,'rendered hidden rows');
  openCols.utility=true; utilityTab='queue'; syncDockColumnsUI(true);
  check(!queueListDirty && $('#queueList').children.length===500,'queue not rendered on demand');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    await (await launchApp(browser,'attune/web')).evaluate(testQueue);
    console.log('desktop queue prefetch and deferred rendering OK');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
