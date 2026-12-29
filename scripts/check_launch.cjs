// Start from real HTML in an isolated, offline renderer. Only the media element,
// native host and network responses are faked.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

function prepare() {
  let src = '', time = 0;
  window.started = [];
  Object.defineProperties(audio,{
    src:{get:()=>src,set:v=>{src=v;time=0;}},
    currentTime:{get:()=>time,set:v=>{time=v;}},
    readyState:{get:()=>src ? 4 : 0},
    duration:{get:()=>src ? 180 : NaN},
  });
  audio.getAttribute = name=>name==='src' ? src : null;
  audio.play = async()=>{
    audio.dispatchEvent(new Event('loadedmetadata'));
    started.push([currentTrack().track_id, time]);
  };
  audio.pause = audio.load = () => {};
  ensureAudioGraph = () => {};
  window.fetch = async url=> url==='/api/bootstrap'
    ? await new Promise(resolve=>window.completeBoot=tracks=>resolve(Response.json({sources:[{id:'Fixture',name:'Fixture'}],daily:{tracks},charts:{}})))
    : Response.json({});
  window.songs = Array.from({length:100},(_,i)=>({
    song_name:'T'+i,singers:'A',track_id:'id'+i,is_local:true,local_path:'mock'+i,duration_sec:180,
  }));
}

(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const p=await launchApp(b,'attune/web');
    await p.evaluate(()=>{
      check(!launch.enabled(),'LAN visitors do not automatically play');
      const rows = [{t:0},{t:1},{t:1},{t:12}];
      check(attuneLyricIndex(rows,-2,1)===-1 && attuneLyricIndex(rows,1,1)===2 &&
            attuneLyricIndex(rows,19,2)===3 && attuneLyricIndex(rows,0,3)===0,'lyric timing boundaries');
    });
    await p.addInitScript(()=>{
      window.lyricPackets=[];
      window.webkit={messageHandlers:{attune:{postMessage(v){if (v.type==='lyric') lyricPackets.push(v);
        if (v.type==='titlebar') window.dragRegion=v;}}}};
      if (location.search==='?quiet') window.__attuneQuietLaunch=true;
    });
    const open = async name=>{
      await p.goto('https://offline.invalid/?'+name);
      await p.evaluate(prepare);
    };
    await open('first');
    await p.waitForFunction(()=>window.dragRegion?.depth>0 && dragRegion.start >= document.querySelector('.stage-nav-btns').getBoundingClientRect().right && dragRegion.end <= innerWidth && dragRegion.end>dragRegion.start,null,{timeout:3000});
    await p.evaluate(async()=>{
      check(launch.enabled(),'installed app defaults to play');
      const job=init();completeBoot(songs);await job;await flush();
      check(started.length===1 && started[0][0]==='id0','first song starts only once');
      await playAtIndex(83);await flush();
      audio.currentTime=67;audio.dispatchEvent(new Event('seeked'));
      check(launch.position(songs[83])===67 && launch.position(songs[82])===0,'cursor by track');
      setVolume(.34);$('#volMuteBtn').click();
      check(audio.volume===0 && $('#volTrack').getAttribute('aria-valuenow')==='0','mute');
      saveVolume();
    });
    await open('again');
    await p.evaluate(async()=>{
      const job=init();await flush();
      check(started.length===1 && started[0][0]==='id83' && started[0][1]===67,'resume before bootstrap');
      completeBoot(songs);await job;
      check(started.length===1 && playQueue.length<=60, 'keep restored item');
      check(audio.volume===0,'preserve mute');
      $('#volMuteBtn').click();
      check(Math.abs(audio.volume-.34)<.001,'restore audible level');
      $('#volTrack').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
      check(Math.abs(audio.volume-.29)<.001,'keyboard volume');
      lyricLines=[{text:'before',t:10},{text:'active',sub:'subtitle',t:20},{text:'after',t:30}];
      for(const i of [0,1,2,0]) {
        lyricActive=i;pushNativeLyric(true);
        const packet=lyricPackets.at(-1);
        check(packet.previous===(lyricLines[i-1]?.text||'') && packet.next===(lyricLines[i+1]?.text||'') &&
              packet.main===lyricLines[i].text,'Mac three lines on seek');
        if(i===1) check(packet.sub==='subtitle','two-line mode keeps translation');
      }
    });
    await open('quiet');
    await p.evaluate(async()=>{
      const job=init();completeBoot(songs);await job;
      check(!launch.enabled() && $('#launchPlay').checked && !started.length,'one silent launch');
      $('#playBtn').click();await flush();
      check(started.length===1 && started[0][1]===67,'manual continuation');
      $('#launchPlay').click();
    });
    await open('off');
    await p.evaluate(async()=>{
      check(!launch.enabled(),'opt out persists');restoreSessionState();
      check(!started.length && !$('#resumeChipBtn').hidden,'manual launch');
      $('#launchPlay').click();$('#clearQueueBtn').click();
      check(!launch.position(songs[83]),'clear cursor');
    });
    await open('empty');
    await p.evaluate(async()=>{
      const job=init();completeBoot(songs);await job;
      check(!started.length && !currentTrack(),'clear means silent until a new choice');
    });
    console.log('PASS native launch, resume before bootstrap, mute, volume keys, 3-line seek, quiet start and clear');
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
