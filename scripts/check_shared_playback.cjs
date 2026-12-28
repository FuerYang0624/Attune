// Run offline with the same media contract in Chromium and WebKit. No
// real recording, external audio, system settings or account access.
const { chromium, webkit }=require('playwright-core');
const { launchApp }=require('./check_lyrics.cjs');

async function recordingCases() {
  let player={paused:false,ended:false,pause(){this.paused=true;}}, version=1, resumed=0;
  const input=AttunePlayback.recording({
    delay:12,media:()=>player,identity:()=>version,
    resume:()=>{resumed++;player.paused=false;input.started();}
  });
  const begin=()=>input.change({active:true});
  const end=async(canResume=true)=>{input.change({active:false,canResume});await flush();await flush();};
  const start=()=>{player.paused=false;input.started();};
  begin();begin();
  check(player.paused && input.pending,'capture did not pause in-progress playback');
  await end();await end();
  check(!player.paused && resumed===1,'resume once at end');
  begin();input.cancel();await end();
  check(player.paused && resumed===1,'manual pause overridden');
  begin();await end();
  check(player.paused && resumed===1,'never start music that was already paused');
  start();begin();version++;await end();
  check(resumed===1,'resume applied to different song');
  start();begin();player={...player};await end();
  check(resumed===1,'resume applied to new decoder');
  start();begin();await end(false);
  check(resumed===1 && player.paused,'system veto ignored');
  start();begin();input.change({active:false});begin();await flush();await flush();
  check(resumed===1 && player.paused,'brief transition between recording clients');
  await end();
  check(resumed===2 && !player.paused,'second recording did not release playback');
  player.paused=true;input.paused();input.change({active:true,interrupted:true});await end();
  check(resumed===3 && !player.paused,'early WebKit interruption pause missed');
  input.cancel();player.paused=true;input.paused();
  input.change({active:true,interrupted:true});await end();
  check(resumed===3 && player.paused,'explicit pause mistaken for WebKit interruption');
  begin();start();await end();
  check(player.paused && resumed===3,'no new autoplay during active recording');
  start();begin();input.change({active:false});input.cancel();await flush();await flush();
  check(resumed===3 && player.paused,'pause during debounce must win');
}

async function androidCases() {
  const calls=[],events=[];
  let receive,webStarts=0;
  const native={
    async addListener(name,handler){ if(name==='sharedAudioState') receive=handler; },
    async getAudioState(){return {shared:true};},
    async sharedPlayback(event){calls.push(event);}
  };
  const html=document.createElement('audio');
  html.load=()=>{webStarts++;};
  const player=AttuneSharedAudio(html,native);
  const load=async name=>{
    player.src='https://offline.invalid/_attune_media/'+name;
    player.load();
    await flush();
    return calls.at(-1).id;
  };
  const msg=(id,type,ms=0)=>receive({id,type,positionMs:ms,durationMs:210000});
  for(const event of ['play','playing','error','pause','ended','loadedmetadata','seeked'])
    player.addEventListener(event,()=>events.push(event));
  const id=await load('aaaa');
  msg(id,'ready');
  check(player.duration===210 && player.paused && player.shared && !webStarts,'must prepare without focus');
  const play=player.play();
  msg(id,'playing');await play;
  player.currentTime=66;
  msg(id,'timeupdate',5000);
  check(player.currentTime===66 && calls.at(-1).positionMs===66000,'stale timeupdate during seek');
  msg(id,'seeked',66000);player.pause();player.playbackRate=1.3;
  check(player.paused && calls.at(-1).action==='rate','rate resumed music');
  const pending=player.play().catch(e=>e.name);
  const second=await load('bbbb');
  msg(id,'playing');msg(id,'error');msg(id,'ended');
  check((await pending)==='AbortError' && player.paused && !player.error && !player.ended,'previous track stole the session');
  msg(second,'ready');
  const order=[];
  player.addEventListener('ended',()=>order.push('next'));
  player.addEventListener('ended',()=>order.push('measure'),true);
  const next=player.play();msg(second,'playing');await next;
  msg(second,'ended',210000);msg(second,'ended',210000);
  check(events.filter(e=>e==='ended').length===1 && player.ended && player.paused,'advance exactly once');
  check(order.join()==='measure,next','the field tester must observe the correct track before advance');
  const third=await load('cccc');
  msg(third,'error');
  check(!player.shared && html.src.endsWith('cccc') && webStarts===1,'unsupported codec did not fall back');
  const toggle=document.getElementById('mixPlayback');
  openSettingsOverlay('audio');
  await flush();
  const label=toggle.closest('label');
  const rect=toggle.getBoundingClientRect(), text=label.querySelector('span').getBoundingClientRect();
  check(!label.hidden && rect.width>=40 && text.right<=rect.left &&
    rect.bottom>text.top && rect.top<text.bottom,'mix switch dropped below its text');
  toggle.checked=false;toggle.onchange();
  await load('dddd');
  check(!player.shared && html.src.endsWith('dddd') && webStarts===2,'setting ignored');
}

async function longList() {
  const rows=Array.from({length:288},(_,i)=>({song_name:'fixture'+i,source:'a',id:i+1,duration_sec:210}));
  const counts=new Map();
  const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
  const saved=window.setTimeout;
  let advance=0;
  const real=Date.now.bind(Date);
  try {
    window.setTimeout=(fn,ms,...args)=>saved(fn,ms===35?0:ms,...args);
    Date.now=()=>real()+advance;
    const checks=AttunePlayback.checks({
      rows:()=>rows,render(){},tier:()=>'hires',
      async resolve(t){
        counts.set(t.id,(counts.get(t.id)||0)+1);
        if (t.id%3===0) throw Error('synthetic failure');
        return {id:t.id,verifiedLossless:true,quality:'hires'};
      }
    });
    const button=document.getElementById('checkAudio');
    button.disabled=false;button.click();
    for(let i=0;i<500&&counts.size<rows.length;i++) await wait(10);
    await wait(80);
    check(counts.size===rows.length && checks.visible(rows).length===192,'long result set never settles');
    const last=rows.at(-2);
    advance=61000;
    const node=document.body.appendChild(document.createElement('div'));
    let label;
    checks.watch(node,last,v=>label=v);
    check(label==='Hi-Res' && !checks.take(last),'old address reused or measured label lost');
    await wait(400);
    check([...counts.values()].every(n=>n===1),'unbounded background loop');
    const t=await checks.select(last,new AbortController().signal);
    check(t.id===last.id && counts.get(last.id)===2,'foreground tap must refresh expired address');
    node.remove();checks.cancel();
  } finally {Date.now=real;window.setTimeout=saved;}
}

(async()=>{
  for (const type of [chromium,webkit]) {
    const browser=await type.launch(type===chromium?{channel:'chrome',args:['--disable-background-networking']}:{});
    try {
      for (const dir of ['mobile/www','attune/web']) {
        const page=await launchApp(browser,dir);
        await page.evaluate(recordingCases);
        if (dir==='mobile/www') {
          await page.setViewportSize({width:340,height:730});
          await page.evaluate(androidCases);
          await page.evaluate(longList);
        }
        await page.close();
        console.log('PASS',type.name(),dir,'interruptions, user intent and playback lifecycle');
      }
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
