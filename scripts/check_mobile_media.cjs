// Exercise the Capacitor media session contract without network access or audio.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
function bridge() {
  window.updates=[];
  window.Capacitor={Plugins:{
    AttuneNative:{
      addListener(key,callback){ if(key==='mediaControl') window.control=callback; },
      async updatePlayback(state){updates.push(state);}
    },
    CapacitorHttp:{request(){return new Promise(resolve=>window.coverReply=resolve);}}
  }};
}
async function checkControls() {
  let paused=true, position=30, plays=0, pauses=0;
  const audio=audioDirect;
  Object.defineProperties(audio,{
    src:{get:()=> 'mock:audio'},paused:{get:()=>paused},ended:{value:false},
    readyState:{value:4},duration:{value:210},playbackRate:{value:1.25},
    currentTime:{get:()=>position,set:s=>{position=s;}}
  });
  audio.pause=()=>{ pauses++; paused=true; };
  audio.play=async()=>{ plays++; paused=false; syncPlayButtons(true); };
  audio.load=()=>{};
  Object.defineProperty(navigator,'connection',{value:{saveData:true},configurable:true});
  queue=[{song_name:'First',singers:'Studio',album:'Fixture',cover_url:'https://p1.music.126.net/one.jpg'},
    {song_name:'Second',singers:'Sample',cover_url:'data:image/jpeg;base64,/9j/CA=='}];
  qIdx=0;
  syncPlayButtons(false);
  check(!updates.length,'cold launch never posts a fake playback notification');
  currentStream={recording:queue[0]};
  await audio.play();
  check(updates.at(-1).title==='First' && updates.at(-1).artist==='Studio' && updates.at(-1).album==='Fixture' &&
    updates.at(-1).positionMs===30000 && updates.at(-1).durationMs===210000 && updates.at(-1).rate===1.25,
    'native metadata and clock');
  syncPlayButtons(true);
  check(updates.length===1,'no duplicate state when play and playing fire together');
  control({action:'play'});
  check(plays===1 && !pauses,'play is idempotent');
  control({action:'pause'});
  check(paused && !updates.at(-1).playing,'remote pause');
  control({action:'seek',positionMs:49250});
  audio.dispatchEvent(new Event('seeked'));
  check(paused && position===49.25 && updates.at(-1).positionMs===49250,'seek while paused');
  control({action:'play'});
  check(!paused && plays===2,'remote play');
  audio.dispatchEvent(new Event('waiting'));
  check(updates.at(-1).buffering,'freeze system clock while buffering');
  audio.dispatchEvent(new Event('playing'));
  check(!updates.at(-1).buffering,'resume the clock');
  ++playReq;
  qIdx=1;
  currentStream={recording:queue[1]};
  updateMediaSession(curTrack());
  check(updates.at(-1).title==='Second' && updates.at(-1).artwork==='/9j/CA==','seamless selection replaces title and artwork');
  coverReply({status:200,data:'/9j/AA=='});
  await flush();
  check(updates.at(-1).artwork==='/9j/CA==','late cover cannot replace another album');
  const switches=[];
  playAt=(idx,auto)=>switches.push([idx,auto]);
  control({action:'previous'});
  qIdx=0;
  control({action:'next'});
  check(JSON.stringify(switches)==='[[0,true],[1,true]]','skip buttons move tracks even after five seconds');
  control({action:'stop'});
  check(paused && updates.at(-1).stop,'system stop removes media session');
  await audio.play();
  queue=[]; qIdx=-1; currentStream=null;
  syncPlayButtons(false);
  check(updates.at(-1).stop,'empty queue releases controls');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.addInitScript(bridge);
    await page.reload();
    await page.evaluate(checkControls);
    console.log('PASS Android media bridge, controls, clock, artwork isolation and cleanup');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
