// Mobile page + mock Android bridge. No external connections or media files.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

function bridge() {
  const full=76745024;
  const state=window.testState={routes:[],calls:[],resumes:[],disk:new Map(),online:true,lan:[],rejected:[]};
  const complete=url=>({bytes:full,totalBytes:full,complete:true,finished:true,ttlMs:7100000,url});
  Object.defineProperty(navigator,'onLine',{get:()=>state.online,configurable:true});
  Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g'},configurable:true});
  window.Capacitor={Plugins:{AttuneNative:{
    async warmAudioPrefix({url,ticket}) {
      state.disk.set(ticket,complete(url));
      return {...complete(url),bytes:32768,complete:false,finished:false};
    },
    async discardAudioPrefix({ticket,keepComplete}) {
      if (ticket!==state.playing && !(keepComplete && state.disk.get(ticket)?.complete))
        state.disk.delete(ticket);
    },
    async audioPrefixStatus({ticket,url,resume}) {
      if (resume) state.resumes.push(ticket);
      const entry=state.disk.get(ticket);
      return entry?.url===url ? entry : {bytes:0,totalBytes:0,complete:false};
    },
    async openAudioRoute(call) {
      const {url,cacheOnly}=call;
      if (!state.online && !cacheOnly) state.rejected.push(call);
      const ticket=call.ticket || 'cold-'+state.routes.length;
      if (cacheOnly && !state.disk.get(ticket)?.complete) throw Error('partial');
      state.routes.push({...call,ticket});
      if (!cacheOnly) state.disk.set(ticket,complete(url));
      state.playing=ticket;
      return {url:'mock:'+url,ticket};
    },
    async lanHttpRequest({url,body}) {
      state.lan.push({url,body});
      if (url.endsWith('/api/sync/handoff')) return {ok:true,text:JSON.stringify({
        ok:true,desktop_now_playing:{track:state.song,updated_at:Date.now()/1000,position_sec:35}})};
      if (url.endsWith('/api/resolve')) return {ok:true,text:JSON.stringify({
        ...state.song,stream_duration:317,token:'1234567890abcdef',...state.bad})};
      throw Error('unexpected LAN call');
    }
  }}};
}

async function verify() {
  const s=testState;
  const wait=async (fn,msg)=>{
    for (let n=0;n<250;n++) {if (fn()) return;await flush();}
    throw Error(msg+' '+$('#playbackReason').textContent);
  };
  let src='',seconds=0,paused=true;
  const a=audioDirect;
  Object.defineProperties(a,{
    src:{get:()=>src,set:v=>{src=v;}},paused:{get:()=>paused},
    duration:{get:()=>src.endsWith('/clip')?30:src.includes('/api/stream/')?317:210},
    currentTime:{get:()=>seconds,set:v=>{seconds=v;}},readyState:{get:()=>src?4:0},ended:{value:false}
  });
  a.removeAttribute=n=>{if(n==='src')src='';};
  a.load=()=>{seconds=0;if(src)queueMicrotask(()=>a.dispatchEvent(new Event('loadedmetadata')));};
  a.pause=()=>{paused=true;};
  a.play=async()=>{paused=false;a.dispatchEvent(new Event('playing'));};
  E.fetchNetEaseLyrics=async()=>({lrc:stub('Lab')});
  E.fetchAllComments=async()=>({ok:true,hot:[],latest:[]});
  E.prepareAlternateAddress=async()=>null;
  const addr=row=>'https://offline.invalid/'+row.id;
  E.prepareAddress=row=>({prefixUrl:addr(row),result:Promise.resolve({})});
  E.resolvePlayable=async(row,opts)=>{
    s.calls.push(row.id);
    return {url:addr(row),recording:row};
  };
  const rows=Array.from({length:6},(_,i)=>({song_name:'Lab '+i,singers:'Lab',source:'qq',
    id:'qq:fixture'+i,qqMid:'fixture'+i,duration_sec:210}));
  mobPlayQual='hires';
  repeatMode='off';
  startQueue(rows);
  await wait(()=>!mediaOperation && nextAddresses.length===5 && nextAddresses.every(t=>t.stream?.prefixId),'queue preparation');
  check(s.disk.size===6 && s.routes.length===1,'full window, one active decoder');
  openSettingsOverlay();
  $('#settingsIndex [data-pref="network"]').click();
  await wait(()=>$('#queueWarmResult').textContent.includes('后续整曲 5/5'),'ready counts');
  check($('#queueWarmResult').textContent.includes('当前曲 · 已完整缓存'),'foreground bytes');
  closeSettingsOverlay();
  // Incomplete writes must be resumable after a handover. A read-only
  // status query while offline must not put the ticket out of circulation.
  const interrupted=nextAddresses[0];
  const ticket=interrupted.stream.prefixId;
  const fileOnDisk=s.disk.get(ticket);
  s.disk.set(ticket,{...fileOnDisk,complete:false,bytes:32768,finished:true});
  interrupted.complete=false;
  s.online=false;
  lastDiskCheck=0;
  s.resumes=[];
  await checkDiskWindow();
  await flush();
  check(!s.resumes.length && interrupted.disk,'offline status is read-only and keeps interrupted ticket');
  s.online=true;
  await checkPlaybackRoute({type:'online'});
  await flush();
  check(s.resumes.includes(ticket) && s.resumes.includes(s.playing),'route recovery resumes active and upcoming writes');
  s.disk.set(ticket,fileOnDisk);
  // Simulate an Android lock screen without timeupdate for longer than the
  // short signed-address timeout. The complete disk copies are still fresh.
  nextAddresses.forEach(t=>t.started-=245000);
  const calls=s.calls.length;
  // A playlist sync can replace rows and their provider IDs. The queue
  // gets rebuilt before the WebView has learned that Wi-Fi just dropped.
  const retained=nextAddresses.at(-1);
  nextAddresses=nextAddresses.slice(0,4);
  retained.controller.abort();
  queue[5]={...rows[5],source:'netease_direct',id:'other:123',neteaseId:'123',qqMid:null};
  check(s.disk.has(retained.stream.prefixId),'verified file survives queue rebuild');
  s.online=false;
  window.dispatchEvent(new Event('offline'));
  for (let i=1;i<6;i++) {
    if (i===5) mobPlayQual='standard';
    await playAt(i,true);
    check(currentStream?.cacheOnly && s.routes.at(-1).url===addr(rows[i]) && !paused,'offline song '+i);
  }
  check(s.calls.length===calls && !s.rejected.length,'offline transitions avoid resolver and network');
  s.disk.get(s.playing).complete=false;
  await playAt(5);
  check(!currentStream && !advanceTimer && reconnectSong && s.routes.length===6,'partial is not offline');
  pauseListening();
  // Device downloads may use a different catalogue ID and spelling. A
  // provider alias is enough only if the edition and duration also match.
  window.Capacitor.convertFileSrc=uri=>'mock:'+uri;
  const file={...rows[1],singers:'GALA',song_name:'Lab',localUri:'content://media/external/downloads/89'};
  store.downloads=[file];
  const alias={source:'netease_direct',id:'netease_direct:123',singers:'GALA乐队',song_name:'Lab',duration_sec:211};
  for (const change of [{singers:'Other'},{singers:'未知艺人'},{song_name:'Lab (Live)'},{duration_sec:37}])
    check(!deviceDownloadFor({...alias,...change},true),'reject false offline matches');
  queue=[alias];
  await playAt(0,true,57);
  check(currentStream?.local && seconds===57 && !paused && s.calls.length===calls,'cross-ID downloaded copy offline');
  store.downloads=[];
  s.online=true;
  let count=0,fail=false;
  E.resolvePlayable=async(row,opts)=>{
    if (count++) {
      check(!opts.excludeIds.length && opts.excludeUrls[0].endsWith('/clip'),'preview excludes one address only');
      if (fail) throw Object.assign(Error('no full track'),{code:'PREVIEW'});
      return {url:'https://offline.invalid/full',recording:row};
    }
    return {url:'https://offline.invalid/clip',recording:row};
  };
  queue=[{...rows[0],id:'qq:new',song_name:'Short vs full'}];
  await playAt(0,true,35);
  check(seconds===35 && src.endsWith('/full') && count===2 && !paused,'same ID resumes at original position');
  count=0; fail=true;
  queue=[{...queue[0],song_name:'No full result'}];
  await playAt(0,true,35);
  check(!currentStream && $('#npDurTime').textContent==='3:30' && $('#npCurTime').textContent==='0:35','no 35s / 30s preview clock');

  // A provider may issue multiple URLs that all pass the metadata
  // probe but get clipped by the decoder. The third full URL must win.
  const seen=[];
  E.resolvePlayable=async(row,opts)=>{
    check(JSON.stringify(opts.excludeUrls)===JSON.stringify(seen),'accumulate bad URLs');
    const url='https://offline.invalid/'+seen.length+(seen.length<2?'/clip':'/complete');
    seen.push(url);
    return {url,recording:row};
  };
  queue=[{...rows[0],id:'qq:another',song_name:'More than two candidates'}];
  await playAt(0,true,36);
  check(seen.length===3 && !paused && seconds===36 && src.endsWith('/complete') &&
    !advanceTimer && $('#playbackNotice').hidden,'two decoder previews, then full version without a skip');
  // Loss of connectivity can precede the Android network callback. If
  // bytes are already on disk, recover without a resolver round trip.
  seconds=71;
  await recoverInterruptedTrack();
  check(currentStream.cacheOnly && seconds===71 && !paused && seen.length===3,'resume from disk before offline event');
  const title='追梦赤子心';
  const imported={id:'soda:abc',track_id:'soda:abc',song_name:title,source:'soda_import',singers:'GALA乐队',duration_sec:149};
  s.song={song_name:title,singers:'GALA',source_id:'NeteaseMusicClient',identifier:'355992',
    track_id:'NeteaseMusicClient:355992',duration_sec:317,quality_tier:'hires',album:'追梦痴子心'};
  const desktop=E.portableTrack(s.song);
  const brief=E.portableTrack({...s.song,track_id:'untimed',duration_sec:0});
  check(joinSearchRows([imported],[brief,desktop])[0].duration_sec===317,'full recording ahead of untimed result');
  store.playlists=[{id:'favorites',tracks:[]},{id:'fixture',tracks:[imported,rows[0]]}];
  store.history=[];
  E.unifiedSearch=async()=>[desktop,{...desktop,singers:'其他人',id:'other'}];
  searchMode='all';
  await runSongSearch(title);
  check(searchRaw[0].neteaseId==='355992' && searchRaw[0].duration_sec===317 && searchRaw.length===2,
    'library import no longer hides online full result');
  E.resolvePlayable=async()=>{throw Object.assign(Error('preview'),{code:'PREVIEW'});};
  $('#lanUrlInp').value='http://192.168.1.12:5050';
  linkDesktop($('#lanUrlInp').value,[],null,['NeteaseMusicClient']);
  $('#playerDesktopBtn').click();
  await wait(()=>!handoffBusy && !mediaOperation && currentStream?.desktop,'desktop pull');
  check(s.lan.length===2 && JSON.parse(s.lan[1].body).handoff && JSON.parse(s.lan[1].body).quality==='hires' &&
    src.endsWith('/api/stream/1234567890abcdef?handoff=1') && seconds===35 && !paused,'resume computer stream');
  check(queue.length===2 && qIdx===0 && queue[1].song_name===rows[0].song_name,'keep next song');
  check(!JSON.stringify(localStorage).includes('1234567890abcdef'),'no registered audio token stored');
  const link=desktopCandidate(imported);
  const signal=new AbortController().signal;
  const stream=await fromDesktop(link,imported,'high',signal);
  check(stream.desktop && JSON.parse(s.lan.at(-1).body).track_id===s.song.track_id,'map a different library ID');
  for (const bad of [{singers:'Other'},{stream_duration:30},{stream_duration:399},{duration_sec:380,stream_duration:380},{token:'../other'}]) {
    s.bad=bad;
    check(!await fromDesktop(link,imported,'high',signal),'reject mismatched or short stream');
  }
  let unblock;
  const pull=E.handoffPullFromDesktop;
  E.handoffPullFromDesktop=()=>new Promise(done=>{unblock=done;});
  const request=playReq;
  const late=pullDesktopPlayback();
  pauseListening();
  unblock({baseUrl:link.base,handoff:{track:desktop}});
  await late;
  check(playReq===request && paused,'late handoff cannot undo manual pause');
  E.handoffPullFromDesktop=pull;
  discardNextAudio();
  const relay=(id,complete)=>{
    const url=stream.url+id;
    s.disk.set(id,{bytes:complete?12000:200,totalBytes:12000,ttlMs:60000,complete,url});
    return {track:imported,tier:mobPlayQual,stream:{...stream,url,prefixId:id},started:Date.now(),
      prefix:{bytes:200},controller:new AbortController()};
  };
  const whole=relay('whole',true),partial=relay('partial',false);
  nextAddresses=[whole,partial];
  await checkPlaybackRoute({type:'online'});
  check(whole.stream.cacheOnly && nextAddresses.includes(whole) && partial.controller.signal.aborted,
    'network switch retains only full copies of desktop media');
  check(!desktopCandidate(imported),'LAN association ends on route change');
  discardNextAudio(); stopMetadataWarmup();releaseStandby();
  const playing=queue[0];
  queue=[playing,imported];qIdx=0;
  applyMergedSync({playlists:[{id:'fixture',tracks:[desktop]}]},'fixture');
  check(queue[0]===playing && queue[1].neteaseId==='355992' && queue[1].duration_sec===317,
    'repair pending queue alias without replacing playing row');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try{
    const page=await launchApp(browser,'mobile/www');
    await page.addInitScript(bridge);
    await page.reload();
    await page.evaluate(verify);
    console.log('PASS disk window, offline skips, preview clock, search, LAN handoff and recording validation');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
