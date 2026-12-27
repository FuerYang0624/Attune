// No network. Uses a fresh anonymous context, local routes and a fake Capacitor bridge.
// NODE_PATH=$PWD/.runtime/node_modules node scripts/check_sync.cjs
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function checkSync() {
  const a = {song_name:'Sample A',singers:'Lab / Duo',track_id:'desktop:1'};
  const b = {title:'sample a',artist:'Lab',id:'phone:2'};
  const c = {song_name:'Sample B',singers:'Lab',track_id:'desktop:3'};
  const old = 1700000000, recent = 1700000100;
  const local = {playlists:[{id:'favorites',system:true,tracks:[a]}],
    history:[{...a,played_at:old*1000+700},{...c,played_at:recent+1}],user_comments:[]};
  const remote = {playlists:[{id:'fav',tracks:[b,c,b]}],history:[{...b,played_at:String(recent)}],
    user_comments:[{...a,ts:old*1000,id:'first',content:'Offline test'}]};
  function confirmMerged(bundle) {
    check(bundle.playlists.length===1 && bundle.playlists[0].id==='favorites' &&
      bundle.playlists[0].tracks.length===2,'deduplicate favorites');
    check(bundle.history.length===2 && bundle.history[0].played_at===recent+1 &&
      bundle.history[1].played_at===recent,'seconds/milliseconds use most recent timestamp');
    check(bundle.user_comments.length===1,'journal deduplication');
  }
  for (const [left,right] of [[local,remote],[remote,local]]) {
    const merged=E.mergeSyncData(left,right);
    confirmMerged(merged);
    confirmMerged(E.mergeSyncData(merged,right));
  }
  const desktop={song_name:'Fixture',singers:'Artist',track_id:'QQMusicClient:Abc001',
    source_id:'QQMusicClient',identifier:'Abc001',localUri:'content://media/external/downloads/9',
    token:'private',headers:{Authorization:'private'},_resolvedSource:'other',_alts:[{token:'private'}],
    download_url:'https://offline.invalid/private',url:'https://offline.invalid/private',
    downloadSpec:{token:'private'},is_preview:true,played_at:old};
  const sparse={song_name:'Fixture',singers:'Artist',played_at:recent};
  const wrap=track=>({playlists:[{id:'favorites',tracks:[track]}],history:[track],
    user_comments:[{...a,id:'snap',ts:old*1000,content:'test',trackSnapshot:track}]});
  for (const input of [[sparse,desktop],[desktop,sparse]]) {
    const merged=E.mergeSyncData(...input.map(wrap));
    for (const row of [merged.history[0],merged.playlists[0].tracks[0]]) {
      check(row.qqMid==='Abc001' && row.source==='qq' && row.identifier==='Abc001','recover a real lookup ID');
      check(!row.localUri && !row.is_preview && !row._resolvedSource,'foreign queue state removed');
    }
    check(!JSON.stringify(merged).includes('private') && merged.history[0].played_at===recent,
      'keep the latest timestamp while discarding transient URLs/credentials');
  }
  Object.assign(store,wrap(desktop));
  const outbound=JSON.stringify(buildLocalSyncPayload());
  check(!outbound.includes('private') && !outbound.includes('content://'),'sanitize before LAN POST');
  check(!restoreMobileTrack(desktop).localUri,'migrate stale foreign URI');
  store.downloads=[desktop];
  check(restoreMobileTrack(desktop).localUri===desktop.localUri,'keep valid device download');
  store.downloads=[];
  let rejected=false;
  try { E.mergeSyncData(local,{playlists:[{id:'bad',tracks:'not an array'}]}); } catch { rejected=true; }
  check(rejected,'reject malformed tracks');
  queue=[{...c},{...sparse}];qIdx=0;
  const active=curTrack(), request=playReq;
  const stale={track:queue[1],controller:new AbortController()};
  nextAddresses=[stale];
  applyMergedSync(wrap(desktop),'fixture');
  check(curTrack()===active && request===playReq && queue[1].qqMid==='Abc001','repair queued tracks without stopping playback');
  check(stale.controller.signal.aborted && !nextAddresses.length,'drop stale metadata-only warmup');
  store.downloads=[{...desktop,source:'QQ音乐'}];
  check(deviceDownloadFor(queue[1])?.localUri===desktop.localUri,'offline copy remains linked after sync');
  store.downloads=[];
  queue=[];qIdx=-1;
  mobMyJournal=[];
  const batch=E.mergeSyncData(local,{history:Array.from({length:205},(_,i)=>({
    song_name:'Row'+i,singers:'Lab',played_at:(recent+i+2)*1000}))});
  check(batch.history.length===200 && batch.history[0].played_at===recent+206,'sort then limit');
  Object.assign(store,structuredClone(local));
  const calls=[];
  let reply;
  window.Capacitor={Plugins:{CapacitorHttp:{request:async req=>{calls.push(req);return reply(req);}}}};
  reply=async req=>{
    check(req.method==='POST' && req.url.endsWith('/api/sync/lan-merge'),'LAN POST');
    check(JSON.parse(req.data).history.length===2,'LAN payload');
    return {status:200,data:{ok:true,...remote}};
  };
  const lan=await E.syncWithLan({lanUrl:'http://offline.invalid:5050/',localPayload:buildLocalSyncPayload()});
  confirmMerged(lan.merged);
  for(let i=0;i<2;i++) {
    const file=new File([JSON.stringify(remote)],'fixture.json',{type:'application/json'});
    const input=$('#mobImportJsonInp'), dt=new DataTransfer();
    dt.items.add(file);input.files=dt.files;
    $('#syncNote').textContent='';
    input.dispatchEvent(new Event('change'));
    for(let turn=0;turn<50 && !$('#syncNote').textContent;turn++) await flush();
    check($('#syncNote').textContent.includes('JSON'),'real JSON file import');
    confirmMerged(buildLocalSyncPayload());
  }
  favPlaylist().tracks.push({song_name:'During request',singers:'Lab'});
  applyMergedSync(lan.merged,'LAN');
  check(favPlaylist().tracks.length===3,'concurrent favorite preserved');
  const errors=[];
  for (const provider of ['WebDAV','Gist']) {
    const gist=provider==='Gist';
    const run=()=>gist ? E.syncWithGist({token:'dummy',gistId:'dummy',localPayload:local}) :
      E.syncWithWebDav({url:'https://offline.invalid/sync.json',username:'dummy',password:'dummy',localPayload:local});
    for(const scenario of ['timeout','denied','invalid','blank','shape','null','error','writeFailure','valid',
        ...(gist?['truncated','missing']:['new'])]) {
      calls.length=0;
      reply=async req=>{
        if(req.method!=='GET') return {status:scenario==='writeFailure'?412:200,data:{id:'dummy'}};
        if(scenario==='timeout') throw Error('mock timeout');
        const status=({denied:403,new:404,missing:404})[scenario]||200;
        const raw=({invalid:'{',blank:'',shape:'{"history":"bad"}',null:'{"history":null}',error:'{"error":"denied"}'})[scenario]??JSON.stringify(remote);
        const data=gist?{files:{'attune-cloud-sync.json':{content:raw,truncated:scenario==='truncated'}}}:raw;
        return {status,data,headers:{ETag:'"fixture"'}};
      };
      let result;
      try { result=await run(); } catch {}
      const writes=calls.filter(req=>req.method!=='GET');
      const success=['valid','new'].includes(scenario);
      if(Boolean(result)!==success || writes.length!==Number(success || scenario==='writeFailure')) {
        errors.push([provider,scenario,Boolean(result),writes.length]);continue;
      }
      if(scenario==='valid') confirmMerged(result.merged);
      if(!gist && scenario==='valid') check(writes[0].headers['If-Match']==='"fixture"','conditional update');
      if(scenario==='new') check(writes[0].headers['If-None-Match']==='*','conditional create');
    }
  }
  check(!errors.length,JSON.stringify(errors));
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(checkSync);
    console.log('PASS offline mobile LAN, timestamp, imports, favorite, journal and cloud guards');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
