// Offline regression. Use the real mobile catalogue, sync, resolver and queue.
// Only the HTTP/native boundaries and the media element have fixture responses.
// NODE_PATH=$PWD/.runtime/node_modules node scripts/check_sync_title_playback.cjs
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

function fixtures(mode) {
  const title='北岸回声', original=title+' - 电影《浮标》主题曲', resume=57;
  const base='http://fixture.local:5050', cloud='https://offline.invalid/dav';
  const artist='试音甲';
  const desktop={
    track_id:'NeteaseMusicClient:900',source_id:'NeteaseMusicClient',identifier:'900',
    song_name:original,singers:mode==='rank' ? artist : '旧目录署名',duration:mode==='cloud' ? '4:55' : '3:30',
    token:'desktop-only',url:'https://offline.invalid/desktop-only',is_preview:true,
  };
  if (mode==='warm') desktop.singers='未知艺人';
  if (mode==='cloud' || mode==='warm') Object.assign(desktop,{
    track_id:'SodaMusicClient:700',source_id:'SodaMusicClient',identifier:'700',
  });
  return {mode,title,original,resume,base,cloud,artist,desktop};
}

async function exercise({mode,title,original,resume,base,cloud,artist,desktop}) {
  const payload={playlists:[{id:'desk',name:'试音',tracks:[desktop]}]};
  const hit=(id,name=title,singer=artist,seconds=210)=>({
    id,name,artists:[{name:singer}],duration:seconds*1000,
  });
  const hits=[hit(41,title+' (Live)'),hit(42,title,artist,30),hit(43,title+'续集')];
  if (mode==='rank') hits.push(hit(44,title,'另一位艺人'));
  // The catalogue advertises a full-length result but the audio is a preview.
  if (mode==='lan') hits.push(hit(900));
  if (mode!=='guard') {
    const best=hit(45,mode==='notes' ? title+' (2025 Remastered)' : title);
    if (mode==='album') best.album={name:'试音专辑 · 现场纪念版'};
    hits.push(best);
  }
  const queries=[],probes=[],relays=[];
  let put, pulled=false;
  const lan=data=>({ok:true,text:JSON.stringify(data)});
  Object.assign(window.Capacitor.Plugins.AttuneNative,{
    async openAudioRoute({url}) {return {url};},
    async lanHttpRequest({url}) {
      if (url.endsWith('/api/sync/lan-merge')) return lan({ok:true,...payload});
      if (url.endsWith('/api/sync/handoff')) {
        pulled=true;
        return lan({ok:true,desktop_now_playing:{
          track:desktop,position_sec:resume,updated_at:Date.now()/1000,playing:true,
        }});
      }
      if (url.endsWith('/api/resolve')) relays.push(url);
      // The PC shared its metadata but is no longer able to relay audio.
      return lan({ok:false});
    },
    async probeAudioUrl({url}) {
      const id=new URL(url).searchParams.get('id')?.split('.')[0];
      probes.push(id);
      // A stale ID can still resolve successfully to a preview.
      const seconds=id==='900' || id==='42' ? 30 : 210;
      return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:seconds*40000,
        finalUrl:'https://offline.invalid/'+id+'.mp3'};
    },
  });
  window.Capacitor.Plugins.CapacitorHttp={async request({url,method,data}) {
    if (url===cloud+'/attune-sync.json') {
      if (method==='GET') return {status:200,data:payload};
      if (method==='PUT') {put=JSON.parse(data);return {status:204,data:''};}
    }
    if (mode==='rank' && url.includes('client_search_cp')) {
      queries.push(new URL(url).searchParams.get('w'));
      const list=[{songmid:'other',songname:title,singer:'同名歌曲歌手',interval:210}];
      return {status:200,data:{data:{song:{list}}}};
    }
    if (mode==='rank' && url.includes('song/link?'))
      return {status:200,data:{data:{url:'https://offline.invalid/qq?id=46'}}};
    if (/\/api\/(search\/get\/web|cloudsearch\/pc)\?/.test(url)) {
      const term=new URL(url).searchParams.get('s');
      queries.push(term);
      // A same-name hit on another provider arrives before the matching artist.
      if (mode==='rank') await new Promise(done=>setTimeout(done,40));
      if (mode==='overlap') await new Promise(done=>setTimeout(done,600));
      return {status:200,data:{result:{songs:term===title ? hits : []}}};
    }
    return {status:404,data:{}};
  }};
  const lookups=[];
  E.fetchNetEaseLyrics=async r=>{lookups.push(r);return {lrc:'[00:01.00]测试文本'};};
  E.fetchAllComments=async()=>({ok:true,hot:[],latest:[]});
  mobPlayQual='high';
  let src='',seconds=0,paused=true;
  const audio=audioDirect;
  Object.defineProperties(audio,{
    src:{get:()=>src,set:value=>{src=value;}},paused:{get:()=>paused},
    duration:{get:()=>210},currentTime:{get:()=>seconds,set:value=>{seconds=value;}},
    readyState:{get:()=>src ? 4 : 0},ended:{value:false},
  });
  audio.removeAttribute=name=>{if(name==='src')src='';};
  audio.load=()=>{seconds=0;if(src)queueMicrotask(()=>audio.dispatchEvent(new Event('loadedmetadata')));};
  audio.pause=()=>{paused=true;};
  audio.play=async()=>{paused=false;audio.dispatchEvent(new Event('playing'));};

  const explain=()=>JSON.stringify({queries,probes,src,seconds,reason:$('#playbackReason').textContent});
  if (mode==='manual') {
    const found=(await E.unifiedSearch(title)).find(row=>row.neteaseId==='45');
    check(found && (await E.resolvePlayable(found,{quality:'high'})).recording.neteaseId==='45',
      'manual title search must find and play the reference recording');
    return;
  }
  if (mode==='handoff') {
    applyMergedSync({playlists:[{id:'desk',tracks:[
      {...desktop,track_id:'mobile:205',identifier:'205',singers:artist,duration:'4:55',song_name:title},
      {song_name:'接力之后',singers:artist,track_id:'mobile:206'},
    ]}]},'试音');
    $('#lanUrlInp').value=base;
    await pullDesktopPlayback();
    check(pulled,'missing desktop heartbeat');
    check(queue.length===2 && queue[1].song_name==='接力之后','handoff lost the following song');
  } else {
    if (mode==='cloud') {
      const {merged}=await E.syncWithWebDav({url:cloud,username:'fixture',password:'test',
        localPayload:buildLocalSyncPayload()});
      check(put && !JSON.stringify(put).includes('desktop-only'),'WebDAV metadata leak');
      applyMergedSync(merged,'试音');
    } else if (mode!=='legacy') {
      check(await connectAndSyncLanHost(base),'LAN merge failed');
    }
    const row=store.playlists.find(p=>p.id==='desk').tracks[0];
    check(row.song_name===original && !row.token && !row.is_preview,'import keeps only stable metadata');
    if (mode==='guard') {
      const rejected=options=>E.resolvePlayable(row,options).then(()=>false,e=>['PREVIEW','NO_MATCH'].includes(e.code));
      check(await rejected({quality:'high',exactSource:true}) && !queries.length,
        'manual source pin must not trigger automatic title match');
      check(await rejected({quality:'high'}) && queries.includes(title) && probes.every(id=>id==='900'),
        'do not play a different title, recording edition, or clip '+explain());
      return;
    }
    if (mode==='warm') {
      const ticket=await E.prepareAlternateAddress(row,'high',new AbortController().signal);
      check(ticket?.id==='netease_direct:45' && queries[0]===title,'prefetch missed title match '+explain());
      const result=await E.resolvePlayable(row,{quality:'high',ticket});
      check(result.prepared && result.recording.neteaseId==='45','prepared result rejected '+explain());
      return;
    }
    if (['album','notes','overlap'].includes(mode)) {
      const search=E.unifiedSearch(title);
      if (mode==='overlap') startQueue([row]);
      const found=(await search).find(t=>t.neteaseId==='45');
      check(found && (await E.resolvePlayable(found,{quality:'high'})).recording.neteaseId==='45',
        'manual reference failed '+explain());
    }
    if (mode!=='overlap') startQueue([row]);
  }
  for (let i=0;i<350 && mediaOperation;i++) await flush();
  check(!paused && currentStream?.recording?.neteaseId==='45' && src.endsWith('/45.mp3'),
    'synced recording did not play like manual search '+explain());
  check(lookups.length && lookups.every(t=>!t._syncTitle && !t.track_id && ['45','900'].includes(t.neteaseId)),
    'metadata queried before fresh phone match '+JSON.stringify(lookups.map(t=>[t.track_id,t.neteaseId,t._syncTitle])));
  if (mode==='overlap') check(queries.length===1 && !relays.length,
    'concurrent taps must share one catalogue request and avoid LAN audio '+explain()+' relay='+relays.length);
  check(queries[0]===title,'first lookup should contain only the title '+explain());
  check(!probes.some(id=>['41','42','43'].includes(id)),'wrong edition, preview or unrelated title '+explain());
  check(curTrack().song_name===original && $('#npTitle').textContent===original,
    'catalogue substitution changed the visible title');
  check(curTrack().singers===desktop.singers && curTrack().track_id===desktop.track_id,
    'fallback overwrote the imported track identity');
  const outbound=buildLocalSyncPayload();
  check(!/_syncTitle|desktop-only/.test(JSON.stringify(outbound)),'local hints leaked into the sync payload');
  if (mode!=='handoff') {
    const saved=outbound.playlists.find(p=>p.id==='desk').tracks[0];
    check(saved.song_name===original && saved.singers===desktop.singers && saved.identifier===desktop.identifier,
      'fallback rewrote the saved playlist');
  }
  if (mode==='handoff') check(seconds===resume,'handoff lost the playback position '+explain());
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.addInitScript(()=>{window.Capacitor={Plugins:{AttuneNative:{}}};});
    const errors=[];
    for (const mode of ['manual','lan','cloud','handoff','rank','warm','guard','legacy','album','notes','overlap']) {
      const data=fixtures(mode);
      await page.evaluate(({mode,desktop})=>{
        // Flush the previous trial before pagehide can restore its playlist.
        flushListeningSave();
        localStorage.clear();
        if (mode==='legacy') {
          const store={playlists:[{id:'desk',tracks:[desktop]}]};
          localStorage.setItem('attune_mob_store_v1',JSON.stringify(store));
        }
      },data);
      await page.reload();
      try {await page.evaluate(exercise,data);}
      catch (error) {errors.push(mode+' '+error.message);}
    }
    if (errors.length) throw Error(errors.join('\n'));
    console.log('PASS manual, LAN, WebDAV, handoff resume, artist ranking, prefetch, edition guards and legacy playlists');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
