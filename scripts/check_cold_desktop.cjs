// Native bridge, offline CDN and decoder failures, without a live music service.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function startupAndInput() {
  window.fetch = async url => {
    if (url === '/api/bootstrap') return Response.json({error:'broken'}, {status:503});
    if (url === '/api/sources') return Response.json([{id:'Fixture',name:'Fixture'}]);
    if (url === '/api/categories') return Response.json([]);
    return Response.json({});
  };
  await init();
  check(document.documentElement.dataset.playerReady==='1' && selectedSources.has('Fixture'),
        'independent catalogue fallback');
  __attuneInputPreference();
  check(!$('#pauseForInput').checked && !$('#pauseForInputRow').hidden, 'recording monitoring opt-in');
  let paused=false, plays=0;
  const t={track_id:'test:1',is_local:true,local_path:'fixture.mp3',song_name:'test'};
  playQueue=[t];queueIndex=0;mediaTrack=t;
  Object.defineProperty(audio,'paused',{get:()=>paused});
  audio.getAttribute=key=>key==='src' ? 'fixture.mp3' : null;
  audio.pause=()=>{paused=true;};
  audio.play=async()=>{paused=false;++plays;};
  __attuneInputChanged(true);
  check(!paused && !inputPause.active, 'ignore input by default');
  $('#pauseForInput').click();
  __attuneInputChanged(true);
  check(paused && inputPause.pending,'explicit opt-in');
  $('#playBtn').click();
  check(!paused && !inputPause.active && plays===1, 'manual play always wins');
  __attuneInputChanged(false);
  __attuneInputChanged(true);
  __attuneInputChanged(false);
  await new Promise(r=>setTimeout(r,540));
  check(plays===2 && !paused,'resume once after input stops');
  __attuneInputChanged(true);
  $('#pauseForInput').click();
  await new Promise(r=>setTimeout(r,540));
  check(plays===3 && !paused && !inputPause.active,'disabling monitoring releases pause');
}

async function wallpapers() {
  builtinWallpapers=[{id:'old',url:'/static/photos/sample.jpg',name:'old'},
                     {id:'new',url:'/static/photos/other.jpg',name:'new'}];
  const pending=[];
  window.Image=class {set src(url){pending.push(this);}};
  const bg=()=>$('#appWallpaper').style.backgroundImage;
  const old=applyBuiltinWallpaper('old',false,true);
  check(bg().includes('/thumbs/'), 'instant offline thumbnail');
  pending.shift().onload();
  check(await old && bg().includes('/photos/sample.jpg'), 'first selection');
  const next=applyBuiltinWallpaper('new');
  pending.shift().onerror();
  check(!await next && bg().includes('/photos/sample.jpg') && localStorage.attune_builtin_wp==='old',
        'failed download must leave previous wallpaper intact');
  const slow=applyBuiltinWallpaper('new');
  applyWallpaperUI(false);
  pending.shift().onload();
  check(!await slow && !bg() && !activeBuiltinWp, 'stale load after clear');
}

async function recovery() {
  const song={song_name:'Fixture',singers:'Test',track_id:'fixture:1',token:'old',
              duration_sec:180,quality_tier:'high',ext:'mp3'};
  playQueue=[song];queueIndex=0;mediaTrack=song;
  let src='/api/stream/old', time=24, loads=0, plays=0;
  Object.defineProperties(audio,{
    src:{get:()=>src,set:url=>{src=url;time=0;}},
    currentTime:{get:()=>time,set:t=>{time=t;}},
    duration:{get:()=>180},
  });
  audio.getAttribute=n=>n==='src'?src:null;
  audio.pause=audio.load=()=>{};
  audio.play=async()=>{++plays;audio.dispatchEvent(new Event('loadedmetadata'));};
  window.fetch=async(url,options)=>{
    if(url!=='/api/resolve')return Response.json({});
    ++loads;
    const data=JSON.parse(options.body);
    check(data.force_quality && data.failed_stream && data.track.token==='old','failed token');
    return Response.json({token:'fresh',needs_resolve:false,quality_tier:'high',ext:'mp3'});
  };
  audio.dispatchEvent(new Event('error'));
  await flush();await flush();
  check(plays===1 && loads===1 && src==='/api/stream/fresh' && time===24 && queueIndex===0,
        'retry a single failed stream and retain position');
  audio.dispatchEvent(new Event('error'));
  await flush();
  check(plays===1 && loads===1 && mediaTrack===null,'never loop through failures');
  ++playRequestId;
  mediaTrack=song;
  song._manualSource=true;
  audio.dispatchEvent(new Event('error'));
  await flush();
  check(loads===1 && mediaTrack===null,'respect manual pin');
}

async function concurrent() {
  const song={track_id:'fixture:2',song_name:'isolated',singers:'Test'};
  let count=0;
  window.fetch=(_url,options)=>new Promise((resolve,reject)=>{
    ++count;
    options.signal.addEventListener('abort',()=>reject(new DOMException('cancelled','AbortError')));
    setTimeout(()=>resolve(Response.json({token:'second'})),20);
  });
  const owner=new AbortController();
  const background=resolveStream(song,'high',false,false,true,true,owner.signal).catch(e=>e.name);
  const active=resolveStream(song,'high',false,false,false,true);
  owner.abort();
  check(await background==='AbortError' && (await active).token==='second' && count===2,
        'a disappearing row must not cancel playback');
  song._merged_sources=[{track_id:'one'}];
  const x=resolveStream(song,'high');
  song._merged_sources.push({track_id:'two'});
  const y=resolveStream(song,'high');
  check(x!==y,'new source ID must not reuse old single-source job');
  await Promise.all([x,y]);
}

async function coverCapacity() {
  const list=document.createElement('ul');
  list.style.cssText='position:fixed;inset:0;background:white;z-index:10000';
  document.body.appendChild(list);
  for (let i=0;i<9;i++) list.appendChild(createTrackRow({
    track_id:'local:'+i, song_name:'Test '+i, singers:'Fixture', cover_url:'/api/slow/'+i,
  }));
  await new Promise(resolve=>setTimeout(resolve,220));
  const started=list.querySelectorAll('img[src^="/api/slow/"]').length;
  check(started===2,'reserve sockets even with a page full of slow covers, saw '+started);
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for(const test of [startupAndInput,wallpapers,recovery,concurrent,coverCapacity]) {
      const page=await launchApp(browser,'attune/web');
      if (test===startupAndInput) {
        await page.addInitScript(()=>{window.webkit={messageHandlers:{attune:{postMessage(){}}}};});
        await page.reload();
      }
      if (test===coverCapacity) await page.route('**/api/slow/*',async route=>{
        await new Promise(resolve=>setTimeout(resolve,850));
        await route.abort().catch(()=>{});
      });
      await page.evaluate(test);
      console.log('PASS',test.name);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
