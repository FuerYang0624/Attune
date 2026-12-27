// Offline recording/quality/recovery checks. Uses the same local-only harness as check_lyrics.cjs.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function webProbe() {
  const address = 'https://offline.invalid/split';
  window.Capacitor = {Plugins:{CapacitorHttp:{request:async()=>({status:200,data:{data:{url:address}}})}}};
  // Only synthetic metadata. A 200-byte ID3 tag spans multiple network chunks.
  const header = new Uint8Array(256);
  header.set([73,68,51,4,0,0,0,0,1,72]);
  header.set([102,76,97,67,128,0,0,34],210);
  new DataView(header.buffer).setBigUint64(228, (96000n<<44n) | (1n<<41n) | (23n<<36n));
  let error = false;
  window.fetch = async url => {
    check(url === address,'use fixture only');
    if (error) return new Response('\ufeff  \n<HTML>expired</HTML>', {headers:{'Content-Type':'application/octet-stream'}});
    return new Response(new ReadableStream({start(controller) {
      controller.enqueue(header.slice(0,2));
      controller.enqueue(header.slice(2,128));
      controller.enqueue(header.slice(128));
      controller.close();
    }}));
  };
  const raw = await E.resolveQQStream('fixture','hires');
  const stream = E.describeStream(raw,180);
  check(stream.quality==='hires' && stream.sampleRate===96000 && stream.channels===2, 'tagged FLAC header across chunks');
  header.fill(0);
  // 24-bit stereo PCM following an odd-sized JUNK chunk and its pad.
  header.set([82,73,70,70,0,0,1,0,87,65,86,69,74,85,78,75,1,0,0,0,0,0,102,109,116,32,
    16,0,0,0,1,0,2,0,0,119,1,0,0,202,8,0,6,0,24,0]);
  const pcm=E.describeStream(await E.resolveQQStream('wave','hires'),180);
  check(pcm.quality==='hires' && pcm.codec==='wav' && pcm.channels===2 && pcm.sampleRate===96000,'PCM after padding');
  header[30]=85;
  check(E.describeStream(await E.resolveQQStream('compressed','hires'),180).quality==='unknown','WAV may contain compressed audio');
  error = true;
  check(!await E.resolveQQStream('fixture'), 'an HTML error page cannot become an audio candidate');
}

async function mobile() {
  const info = (probe, ext='flac') => E.describeStream({probe, ext}, 180);
  const gold = info({codec:'flac',bitDepth:24,sampleRate:96000,frames:96000*120,channels:2,pcmTag:'01'.repeat(16),totalBytes:30000000});
  const low = info({codec:'mp3',totalBytes:2880000});
  check(gold.verifiedLossless && gold.quality === 'hires', 'verified depth');
  check(gold.bitrate === 2000 && gold.estimated && qualityDescription(gold).includes('双声道'), 'STREAMINFO duration beats catalog estimate');
  check(low.quality === 'standard' && !low.verifiedLossless, 'MP3 under FLAC extension');
  for (const probe of [{codec:'wav',bitDepth:24,sampleRate:96000},{codec:'flac'}, {contentType:'audio/flac'}, {codec:'ape',bitDepth:99,sampleRate:96000}]) {
    check(!info(probe).verifiedLossless && info(probe).quality === 'unknown', 'unverified');
  }

  const advertised = E.describeStream({bitrate:320000,ext:'mp3',probe:{unverified:true}},180);
  check(!matchesQuality(advertised,'high') && advertised.quality==='unknown' &&
    qualityDescription(advertised).includes('标称 320 kbps'), 'provider metadata cannot prove a quality tier');
  const substitute = E.describeStream({bitrate:320,ext:'mp3',probe:{codec:'mp3',totalBytes:2880000}},180);
  check(substitute.quality==='standard' && substitute.bitrate===128, 'measured stream overrides provider label');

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
  const local = {...low, local:true}, ctrl = new AbortController();
  const resolve = E.resolvePlayable;
  E.resolvePlayable = async () => ({...gold,url:'new-cdn'});
  const previous=currentStream;
  await switchStream();
  check(currentStream===previous && lastQualityChange.includes('音频标识相同') && time===35 && src==='uri-2','duplicate audio does not interrupt playback');
  E.resolvePlayable = async () => gold;
  check(await upgradeCachedAudio(curTrack(),local,ctrl.signal)===gold,'implicit low quality cache upgrade');
  E.resolvePlayable = async () => { throw Error('offline'); };
  check(await upgradeCachedAudio(curTrack(),local,ctrl.signal)===local,'keep offline download after failure');
  E.resolvePlayable = resolve;
  a.dispatchEvent(new Event('ended'));
  check(qIdx===0,'stale ended event');
  // Compress only the watchdog deadlines, not general UI timers.
  const delay=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>delay(fn,[1900,2500,8000].includes(ms)?20:ms,...args);
  a.dispatchEvent(new Event('waiting'));
  await new Promise(done=>delay(done,80));
  check(qIdx===0 && time===35 && src==='uri-3' && requests.at(-1).excludeIds[0]==='provider-2','interruption keeps queue/position');
  a.dispatchEvent(new Event('stalled'));
  await new Promise(done=>delay(done,80));
  check(qIdx===0 && paused && requests.length===3,'no repeated recovery loop');
  duration=30;
  await playAt(0,true);
  check(src==='' && !currentStream && requests.length===6 && qIdx===0 &&
    requests.at(-1).excludeUrls.join()==='uri-4,uri-5','three distinct short clips rejected without replaying any URL');
  duration=180;
  const play=a.play;
  a.play=()=>new Promise(()=>{});
  await playAt(0,true);
  check(!mediaOperation && !currentStream && qIdx===0 && requests.length===8 && reconnectSong && !advanceTimer,'hung play promise bounded without a skip');
  a.play=play;
  await playAt(0,true);
  time=duration;ended=true;
  a.dispatchEvent(new Event('ended'));
  await flush();
  check(qIdx===1,'natural end advances');
}
async function gestureRetry() {
  const a = audioDirect;
  let paused=true, src='', resolved=0;
  Object.defineProperties(a,{
    paused:{get:()=>paused}, src:{get:()=>src,set:value=>{src=value;}},
    duration:{get:()=>160}, currentTime:{get:()=>0},
  });
  a.load=()=>{ if (src) queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata'))); };
  a.pause=()=>{ paused=true; };
  a.removeAttribute=()=>{ src=''; };
  const blocked=async()=>{ throw new DOMException('gesture required','NotAllowedError'); };
  const play=async()=>{ paused=false; a.dispatchEvent(new Event('playing')); };
  E.fetchNetEaseLyrics=async()=>({lrc:''});
  E.resolvePlayable=async t=>({
    url:'test-'+(++resolved), sourceLabel:'Synthetic', quality:'hires', verifiedLossless:true,
    recording:{...t,source:'qq',qqMid:'recording-'+t.id},
  });
  queue=['A','B','C'].map(id=>({id,song_name:id,singers:'Unit',duration_sec:160}));
  a.play=blocked;
  await playAt(0,true);
  togglePlayPause();
  await flush();
  check(resolved===1 && !store.history.length && !store.artistStats.Unit,'no retries or history on denied gesture');
  a.play=play;
  togglePlayPause();
  await flush();
  check(lyricRecording==='qq:recording-A' && $('#npPlayQualBtn').classList.contains('is-hires') &&
    $('#npSwitchSrcLbl').textContent==='Synthetic','resume follows actual source and verified quality');
  check(store.history[0].id==='A' && store.artistStats.Unit===1 && resolved===1,'one successful start');
  togglePlayPause(); togglePlayPause(); await flush();
  check(store.artistStats.Unit===1,'ordinary resume not counted twice');

  a.play=blocked;
  await playAt(1,true);
  let late;
  a.play=()=>new Promise(resolve=>{late=resolve;});
  togglePlayPause();
  a.play=blocked;
  await playAt(2,true);
  late(); await flush();
  check(qIdx===2 && store.history.length===1 && store.artistStats.Unit===1,'late resume cannot commit another selection');
  a.play=play;
  togglePlayPause(); await flush();
  check(store.history[0].id==='C' && store.artistStats.Unit===2 && lyricRecording==='qq:recording-C',
    'active selection retains its own gesture retry');
}
async function selectedScene() {
  const until = async (test,label) => {
    for (let i=0;i<80;i++) {
      if (test()) return;
      await new Promise(requestAnimationFrame);
    }
    check(false,label);
  };
  const fx=window.AttuneFX;
  mediaTrack={track_id:'display',song_name:'Lab',singers:'Test'};
  document.documentElement.removeAttribute('data-surface');
  document.body.classList.add('immersive-active');
  fx.setScope('player');
  buildFxGallery(true);
  localStorage.removeItem('attune_live_spectrum');
  $('[data-imm-fx=sound_orbit]').click();
  prepareAudioOutput();
  check(fx.getMode()==='sound_orbit' && spectrumTap && !filtering && $('#liveSpectrum').checked,
    'selecting a scene activates the analysis side tap only');
  const element=audio;
  let pulse=false,frames=0,paused=false;
  Object.defineProperty(element,'paused',{get:()=>paused});
  const stage=$('#vinylStage');
  spectrumTap.getByteFrequencyData=bins=>{
    frames++;
    bins.fill(0);
    if (pulse) bins.fill(240,0,4);
  };
  await until(()=>frames>=5,'read frequency data while playing');
  const scale=()=>Number((/scale\(([\d.]+)\)/.exec(stage.style.transform)||[])[1]||1);
  const quiet=scale();
  pulse=true;
  await until(()=>scale()>quiet+.005,'vinyl follows the low-frequency onset');
  paused=true;
  await until(()=>!stage.style.transform,'pause clears the pulse');
  $('#liveSpectrum').click();
  $('[data-imm-fx=warp_gate]').click();
  check(!liveSpectrum && !spectrumTap && audio===element,'switches keep explicit opt-out and the original element');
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
  window.AttuneFX.setMode('warp_gate');
  prepareAudioOutput();
  check(!audioCtx && !liveSpectrum && !eqEnabled,'default playback with a scene leaves the media pipeline alone');
  const original = audio;
  audio.volume=.37;
  $('#liveSpectrum').click();
  check(spectrumTap && !filtering && window.__attuneAnalyser,'live visualizer opt-in');
  $('#liveSpectrum').click();
  check(!spectrumTap && !window.__attuneAnalyser && audio===original,'stop analysis without restarting media');
  releaseIdleAudioGraph();
  check(!audioCtx && audio!==original && audio.volume===.37 && audio===$('#audio'),'system playback at next source');
  window.AttuneFX.setMode('off');
  eqEnabled=true;
  eqGains=[0,0,0,0,0,0,9,9,0,0];
  applyEqToFilters();
  check(filtering && eqTrim.gain.value < .35 && eqTrim.gain.value > .1, 'combined EQ boost has headroom');
  check($('#npPlayQualBtn').title.includes('96 kHz') && $('#npPlayQualBtn').title.includes('EQ 已开启'),'output and source distinguished');
  // One second, no live output. Check headroom with a full-scale sinusoid
  // at a boosted frequency, where the old curve exceeded full scale.
  const ctx = new OfflineAudioContext(1,48000,48000);
  const tone = ctx.createOscillator(), trim = ctx.createGain();
  tone.frequency.value = 2000;
  let node = tone.connect(trim);
  const filters = eqFilters.map(orig => {
    const f = ctx.createBiquadFilter();
    f.type = orig.type;
    for (const key of ['Q','frequency','gain']) f[key].value = orig[key].value;
    node = node.connect(f);
    return f;
  });
  trim.gain.value = eqHeadroom(ctx,filters);
  node.connect(ctx.destination);
  tone.start();
  const samples = (await ctx.startRendering()).getChannelData(0);
  const peak = samples.reduce((max,v) => Math.max(max,Math.abs(v)),0);
  check(peak > .8 && peak <= 1 && peak/trim.gain.value > 3,'prevent overload on boosted 2kHz signal');
  $('#playOriginalBtn').click();
  check(!filtering && !eqEnabled && playbackSpeed===1 && eqGains[6]===9,'bypass preserves EQ preset');
  releaseIdleAudioGraph();
  check(!audioCtx && !srcNode && !spectrumTap,'EQ bypass returns to system playback');
  Object.defineProperties(audio,{readyState:{get:()=>2},currentTime:{get:()=>42}});
  audio.dispatchEvent(new Event('seeked'));
  check(launch.position(t)===42,'new media keeps resume listener');
  window.fetch=async()=>Response.json({token:'alias',same_audio:true});
  await setPlayQuality('lossless');
  check(!pendingSwitch && t.token==='one' && $('#playQualPop .pqp-head small').textContent.includes('音频标识相同'),'same audio reported without reload');
  let src='/api/stream/one';
  Object.defineProperties(audio,{src:{get:()=>src,set:value=>{src=value;}},duration:{get:()=>150}});
  audio.getAttribute=n=>n==='src'?src:null;
  audio.load=()=>{};
  window.fetch=async url=>Response.json(url.includes('/two/quality') ?
    {quality_tier:'standard',ext:'mp3',bitrate_kbps:128} : {});
  switchStream(t,{...t,token:'two'},'hires');
  audio.dispatchEvent(new Event('loadedmetadata'));
  await flush();
  check(pendingSwitch?.restoring && src.endsWith('/one') && t.token==='one', 'actual playback downgrade restores previous media');
  audio.dispatchEvent(new Event('loadedmetadata'));
  await flush();
  check(!pendingSwitch && gold(), 'rollback keeps verified original');
  handlePlaybackFailure(t,'fixture offline');
  await new Promise(done=>setTimeout(done,430));
  check(queueIndex===0 && !canUseToken(t,'hires'),'failure invalidates token and stays on item');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for(const [dir,test] of [['mobile/www',webProbe],['mobile/www',mobile],['mobile/www',gestureRetry],['attune/web',desktop],['attune/web',selectedScene]]) {
      const page=await launchApp(browser,dir);
      await page.evaluate(test);await page.close();
      console.log('PASS',dir,test.name,'verified quality and playback recovery');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
