// Offline recording/quality/recovery checks. Uses the same local-only harness as check_lyrics.cjs.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function mobile() {
  const info = (probe, ext='flac') => E.describeStream({probe, ext}, 180);
  const gold = info({codec:'flac',bitDepth:24,sampleRate:96000});
  const low = info({codec:'mp3',totalBytes:2880000});
  check(gold.verifiedLossless && gold.quality === 'hires', 'verified depth');
  check(low.quality === 'standard' && !low.verifiedLossless, 'MP3 under FLAC extension');
  for (const probe of [{codec:'flac'}, {contentType:'audio/flac'}, {codec:'ape',bitDepth:99,sampleRate:96000}]) {
    check(!info(probe).verifiedLossless && info(probe).quality === 'unknown', 'unverified');
  }

  let paused=true, time=0, src='', ended=false, duration=180;
  const a=audioDirect;
  Object.defineProperties(a, {
    currentTime:{get:()=>time,set:v=>time=v}, src:{get:()=>src,set:v=>{src=v;time=0;ended=false;}},
    duration:{get:()=>duration}, paused:{get:()=>paused}, ended:{get:()=>ended},
  });
  a.load=()=>{ if (src) queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata'))); };
  a.play=async()=>{ paused=false; };
  a.pause=()=>{ paused=true; };
  a.removeAttribute=()=>{src='';};
  E.fetchNetEaseLyrics=async()=>({lrc:''});
  const requests=[];
  E.resolvePlayable=async (t,opts)=>{
    requests.push(opts);
    return {...(opts.quality==='hires'?gold:low),sourceLabel:'Fixture',url:'uri-'+requests.length,
      recording:{...t,id:'provider-'+requests.length}};
  };
  queue=[{song_name:'Test',singers:'Lab',duration_sec:180},{song_name:'Second',singers:'Lab'}];
  mobPlayQual='standard';
  await playAt(0,true);
  time=35;
  await setMobPlayQual('hires');
  check(time===35 && !paused && $('#npPlayQualBtn').classList.contains('is-hires'),'seek after verified switch');
  a.dispatchEvent(new Event('ended'));
  check(qIdx===0,'stale ended event');
  // Compress only the watchdog deadlines, not general UI timers.
  const delay=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>delay(fn,ms===8000?20:ms,...args);
  a.dispatchEvent(new Event('waiting'));
  await new Promise(done=>delay(done,80));
  check(qIdx===0 && time===35 && src==='uri-3' && requests.at(-1).excludeIds[0]==='provider-2','interruption keeps queue/position');
  a.dispatchEvent(new Event('stalled'));
  await new Promise(done=>delay(done,80));
  check(qIdx===0 && paused && requests.length===3,'no repeated recovery loop');
  duration=30;
  await playAt(0,true);
  check(src==='' && !currentStream && requests.length===5 && qIdx===0,'short clips rejected once then stop');
  duration=180;
  const play=a.play;
  a.play=()=>new Promise(()=>{});
  await playAt(0,true);
  check(!mediaOperation && !currentStream && qIdx===0 && requests.length===7,'hung play promise bounded');
  a.play=play;
  await playAt(0,true);
  time=duration;ended=true;
  a.dispatchEvent(new Event('ended'));
  await flush();
  check(qIdx===1,'natural end advances');
}
async function desktop() {
  const t={song_name:'Fixture',singers:'Lab',token:'one',track_id:'one',quality_tier:'hires',lossless:true,ext:'flac',sample_rate:96000,bit_depth:24};
  playQueue=[t,{...t,track_id:'two'}];queueIndex=0;
  updateStreamBadges(t);
  const gold=()=>$('#npPlayQualBtn').classList.contains('is-hires');
  check(!gold() && $('#npQuality').hidden,'stale declaration never gold');
  Object.assign(t,{verified_lossless:true,quality_basis:'header'});
  updateStreamBadges(t);
  check(gold() && !$('#npQuality').hidden,'verified header');
  mediaTrack=t;
  handlePlaybackFailure(t,'fixture offline');
  await new Promise(done=>setTimeout(done,430));
  check(queueIndex===0 && !canUseToken(t,'hires'),'failure invalidates token and stays on item');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for(const [dir,test] of [['mobile/www',mobile],['attune/web',desktop]]) {
      const page=await launchApp(browser,dir);
      await page.evaluate(test);await page.close();
      console.log('PASS',dir,'verified quality and playback recovery');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
