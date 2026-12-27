// Offline rendering: equal time & equal seed, different spectrum. Then
// feed short, non-musical bursts of muted test noise into a real analyser.
const {chromium, webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const sources=['space','voyage','weather','fx'].map(name=>
  fs.readFileSync(path.resolve(__dirname,'../attune/web/'+name+'.js'),'utf8'));

async function frames(browser) {
  const page=await browser.newPage({viewport:{width:624,height:406}});
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',
    body:'<body class="immersive-active"><canvas id="fxCanvas"></canvas><canvas id="weatherCanvas"></canvas><audio id="audio"></audio></body>'}));
  await page.goto('https://offline.invalid/');
  const report=await page.evaluate(scripts=>{
    const audio=document.querySelector('audio');
    Object.defineProperty(audio,'paused',{value:false});
    let cb;
    window.requestAnimationFrame=fn=>{ cb=fn;return 1; };
    window.cancelAnimationFrame=()=>{cb=null;};
    for(const name of ['space','voyage','weather']) (0,eval)(scripts.shift());
    const script=scripts[0];
    let reads;
    function layer(id,weather,loud) {
      localStorage.clear();
      reads=0;
      let seed=92867;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      window.__attuneAnalyser={frequencyBinCount:256,context:{sampleRate:48000},
        getByteFrequencyData(bins){
          ++reads; bins.fill(0);
          if (loud && reads>=2) {bins.fill(219,0,6);bins.fill(122,6,48);bins.fill(76,48,108);}
        }};
      (0,eval)(script);
      const fx=window.AttuneFX;
      if (weather) fx.setWeather(id); else fx.setMode(id);
      const canvas=document.querySelector(weather?'#weatherCanvas':'#fxCanvas');
      for (let i=0;i<4;i++) cb(100+i*36);
      if (!reads || canvas.hidden) throw Error('No live spectrum in '+id);
      const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      return new Uint32Array(data.buffer);
    }
    (0,eval)(script);
    const fx=window.AttuneFX, counts={};
    for (const [items,weather] of [[fx.MODES,false],[fx.WEATHER,true]]) {
      for (const {id} of items) {
        if (id==='off') continue;
        const a=layer(id,weather,false),b=layer(id,weather,true);
        let changed=0;
        for (let i=0;i<a.length;i++) if (a[i]!==b[i]) ++changed;
        counts[id]=changed;
      }
    }
    const a=layer('winter_snow',true,false),b=layer('winter_snow',true,false);
    if (a.some((v,i)=>v!==b[i])) throw Error('Unstable control');
    return counts;
  },sources.slice());
  assert.equal(Object.keys(report).length,36);
  assert.deepEqual(Object.entries(report).filter(([,v])=>v<40),[]);
  console.log('Responsive layers',Object.keys(report).length,'minimum changed pixels',Math.min(...Object.values(report)));
  await page.close();
}

async function live(){
  document.documentElement.removeAttribute('data-surface');
  localStorage.removeItem('attune_live_spectrum');
  const fx=window.AttuneFX;
  fx.setMode('off');
  fx.setWeather('winter_snow');
  syncFxUI();
  prepareAudioOutput();
  check(liveSpectrum && spectrumTap && !filtering,'foreground alone enables the analysis tap');
  // No audio output. Only the analyser sees the test buffer.
  const mute=audioCtx.createGain();
  mute.gain.value=0;
  mute.connect(audioCtx.destination);
  spectrumTap.connect(mute);
  await audioCtx.resume();
  const size=Math.floor(audioCtx.sampleRate*.9);
  const sample=audioCtx.createBuffer(1,size,audioCtx.sampleRate);
  const a=sample.getChannelData(0);
  let seed=413,paused=false;
  for(let i=0;i<size;i++){
    const s=i/audioCtx.sampleRate;
    if (s>.2 && s<.39 || s>.58 && s<.74) {
      seed=Math.imul(seed,1664525)+1013904223>>>0;
      a[i]=.4*(seed/4294967296-.5);
    }
  }
  const test=audioCtx.createBufferSource();
  test.buffer=sample;
  test.connect(spectrumTap);
  Object.defineProperty(audio,'paused',{get:()=>paused});
  const values=[],draw=AttuneWeather.draw;
  AttuneWeather.draw=(id,x)=>{values.push([audioCtx.currentTime,x.beat,x.mid,x.high]);draw(id,x);};
  const t=audioCtx.currentTime;
  test.start();
  await new Promise(done=>setTimeout(done,1040));
  paused=true;
  await new Promise(done=>setTimeout(done,160));
  const pulse=(from,to)=>values.some(v=>v[0]-t>=from && v[0]-t<=to && v[1]>.26 && v[2]>.02);
  check(pulse(.18,.45) && pulse(.55,.83),'two audio onsets reach foreground on the correct clock');
  check(values.at(-1)[1]===0 && !values.some(v=>v[0]-t<.16 && v[1]>.01),'no onset during silence or pause');
  $('#liveSpectrum').click();
  check(!spectrumTap && !liveSpectrum,'explicit opt-out');
  fx.setWeather('rain_ripples');syncFxUI();
  check(!spectrumTap,'switching weather respects opt-out');
  fx.setWeather('off');
  test.disconnect();mute.disconnect();
  return values.length;
}

(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium ? {channel:'chrome',args:['--disable-background-networking','--mute-audio']} : {});
    try {
      if (engine===chromium) await frames(browser);
      const page=await launchApp(browser,'attune/web');
      console.log(engine.name(),'live samples',await page.evaluate(live));
    } finally {await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
