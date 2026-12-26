// Isolate the player state machine from the network, OS audio and user profile.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function desktop() {
  const t={song_name:'Test',singers:'Lab',token:'initial',source_id:'example',identifier:'A',track_id:'one',ext:'mp3',quality_tier:'high',sample_rate:44100,quality_basis:'header'};
  const ll={...t,verified_lossless:true,lossless:true,bit_depth:16,ext:'flac',quality_tier:'lossless',token:'cd'};
  const hi={...ll,sample_rate:96000,bit_depth:24,quality_tier:'hires',token:'studio'};
  let src='/api/stream/initial', candidate=hi, body, calls=0;
  playQueue=[t]; queueIndex=0; mediaTrack=t;
  Object.defineProperties(audio,{src:{get:()=>src,set:v=>src=v}, duration:{get:()=>170}, currentTime:{get:()=>42,set:v=>check(v===42,'seek')}, readyState:{get:()=>2}});
  audio.getAttribute=k=>k==='src'?src:null;
  audio.load=()=>{};
  updateStreamBadges(t);
  playbackEvidence.set(t,t.token);
  $('#compareLock').checked=true;
  const log=()=>$('#qualityCompare .qc-table').textContent;
  window.fetch=async (url,opts)=>{
    if (url==='/api/resolve') {
      body=JSON.parse(opts.body);calls++;
      return Response.json(candidate);
    }
    if (url.includes('/quality')) {
      check(url.includes('?compare='),'previous playback stream identified');
      return Response.json(src.endsWith('/cd') ? ll : {...hi,different_audio:true});
    }
    return Response.json({});
  };
  candidate={...ll,identifier:'B'};
  await setPlayQuality('lossless');
  check(body.exact_source && !pendingSwitch && log().includes('未切换'),'different ID refused');
  candidate={...hi,same_audio:true};
  await setPlayQuality('hires');
  check(t.token==='initial' && log().includes('标识相同'),'duplicate FLAC not played');
  candidate=ll;
  await setPlayQuality('lossless');
  check(pendingSwitch?.locked,'locked switch started');
  candidate=hi;
  const next=setPlayQuality('hires');
  check(calls===3,'second selection waits for the active seek');
  audio.dispatchEvent(new Event('loadedmetadata'));
  await next;
  check(t.token==='cd' && calls===4 && pendingSwitch?.newStream.token==='studio','compare the accepted token');
  audio.dispatchEvent(new Event('loadedmetadata'));
  await flush();
  check(!pendingSwitch && log().includes('96 kHz') && log().includes('标识不同') && !log().includes('studio'),'observed formats, no tokens');
  check(comparison.relation('mp3','mp3',true,true,{same_prefix:true}).includes('待确认'),'prefix is not a recording identity');
  $('#npPlayQualBtn').click();
  $('#qualityCompare details').open=true;
  await flush();
  const pop=$('#playQualPop').getBoundingClientRect();
  check(pop.top>=0 && pop.bottom<=innerHeight && pop.right<=innerWidth,'reachable desktop card');
  comparison.reset();
  check(!comparison.locked && !log().includes('96 kHz'),'independent next track');
}

async function mobile() {
  const a=audioDirect;
  let src='',playing=false,position=0;
  Object.defineProperties(a,{
    src:{get:()=>src,set:v=>{src=v;position=0;}},
    currentTime:{get:()=>position,set:v=>position=v},
    duration:{get:()=>160},paused:{get:()=>!playing},ended:{get:()=>false}
  });
  a.pause=()=>playing=false; a.play=async()=>playing=true;
  a.load=()=>{if(src)queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));};
  a.removeAttribute=()=>src='';
  const track={id:'qq:fixture',source:'qq',qqMid:'fixture',singers:'Test',song_name:'Demo'};
  let different=false, last;
  E.fetchNetEaseLyrics=async()=>({lrc:''});
  E.resolvePlayable=async (candidate,opts)=>{
    last={candidate,opts};
    const ll=opts.quality==='lossless';
    return {url:'uri-'+opts.quality,quality:opts.quality,codec:ll?'flac':'mp3',sampleRate:44100,bitDepth:ll?16:0,verifiedLossless:ll,
      recording:{...track,id:different?'qq:alternate':track.id},sourceLabel:'Fixture'};
  };
  queue=[track,{...track,id:'two'}];mobPlayQual='high';
  await playAt(0,true);
  position=9;
  $('#compareLock').checked=true; different=true;
  await setMobPlayQual('lossless');
  check(last.candidate.id===track.id && last.opts.exactSource && src==='uri-high','same-version switch refuses another mobile recording');
  different=false;
  await setMobPlayQual('lossless');
  check(src==='uri-lossless' && position===9 && playing,'verified switch resumes');
  $('#npPlayQualBtn').click();
  $('#qualityCompare details').open=true;
  await flush();
  const box=$('#qualityCompare');
  check(box.textContent.includes('16 bit') && box.getBoundingClientRect().right<=innerWidth,'narrow phone record');
  await playAt(1,false);
  check(!AttuneComparison.locked && !box.textContent.includes('16 bit'),'switching tracks clears comparisons');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--mute-audio']});
  try {
    for(const [dir,test,width,height] of [['attune/web',desktop,1024,610],['mobile/www',mobile,320,600]]) {
      const page=await launchApp(browser,dir);
      await page.setViewportSize({width,height});
      await page.evaluate(test);
      await page.close();
      console.log('PASS',dir,'quality comparison, recording lock and fast switches');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
