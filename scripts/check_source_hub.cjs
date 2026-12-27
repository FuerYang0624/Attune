// Phone source scope, verified fallback and Soda playlist parity. Offline.
const {chromium,webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function exercise() {
  const hub=AttuneHub;
  check(hub.catalogue.length===57 && hub.byKey.size===57,'shared sources');
  const sourceIds=hub.catalogue.map(s=>s.id);
  check(hub.native.size===57 && ['soda','itunes','opengameart','audius','jamendo'].every(k=>hub.direct.includes(k)) && hub.catalogue.every(s=>hub.native.has(s.key)),'native scope');
  check($('#hubMenu').closest('#discoverSecTabs') && !$('#hubMenu').hidden,'source selector before querying');
  const closeSheet=()=>check(window.__attuneHandleBack() && !hubSheet.open,'phone back closes the menu');
  $('#hubMenu').click();
  check(hubSheet.open && $$('[data-hub-key]').length===57,'every source reachable');
  check(!$('#hubConnect').hidden && $('#hubHint').textContent.includes(hub.native.size),'standalone scope');
  closeSheet();
  const requests=[],lan=[],probes=[];
  const q='测试版本', singer='样本作者';
  const clipped={_syncTitle:true,song_name:q+'（片段）',singers:singer,duration_sec:63};
  check(E.phoneTitle(clipped)===q && E.phoneTitle({song_name:'片段回忆'})==='片段回忆','strip clip badge only');
  check(E.syncTitleHit(clipped,{song_name:q,singers:singer,duration_sec:218}) &&
    !E.syncTitleHit(clipped,clipped) && !E.syncTitleHit(clipped,{song_name:q,singers:singer,duration_sec:30}),
    'recover a complete track from a synced clip title but never accept the clip');
  const desktopRow={track_id:'StreetVoiceMusicClient:8',source_id:'StreetVoiceMusicClient',
    identifier:'8',song_name:q,singers:singer,duration_sec:213,ref:'1234123412341234',
    headers:{test:'unsafe'},url:'https://unsafe.invalid'};
  const data=d=>({status:200,data:d});
  let blocked, polls=0, merges=0;
  window.Capacitor={Plugins:{
    CapacitorHttp:{async request({url}) {
      const u=new URL(url);
      requests.push(u.hostname);
      if (u.pathname==='/api/cloudsearch/pc' && u.searchParams.get('type')==='1000') {
        check(['汽水音乐 抖音热歌','汽水音乐 华语','抖音 华语'].includes(u.searchParams.get('s')),'matching desktop topic');
        return data({result:{playlists:[{id:8080,name:'汽水热歌',trackCount:142}]}});
      }
      if (u.hostname==='api.audius.co') return data({data:[
        {id:'pub',title:q,user:{name:singer},duration:213,is_available:true,is_streamable:true,is_stream_gated:false},
        {id:'private',title:'需授权',is_available:true,is_streamable:true,is_stream_gated:true},
      ]});
      if (u.hostname==='freemusicarchive.org') return data("<div data-track-info='"+
        JSON.stringify({id:'31',handle:'rain',title:'声音素材',artistName:'测试',playbackUrl:'https://freemusicarchive.org/track/rain/stream/'})+"'></div>");
      if (u.hostname==='ccmixter.org') return data('<playlist><trackList><track><identifier>32</identifier><title>例子</title><location>https://ccmixter.org/content/sample/demo.mp3</location><meta>https://creativecommons.org/licenses/by/4.0/</meta></track></trackList></playlist>');
      if (u.hostname==='commons.wikimedia.org') return data({query:{pages:[
        {pageid:33,title:'File:公版示例.ogg',imageinfo:[{url:'https://upload.wikimedia.org/wikipedia/commons/a/af/demo.ogg',extmetadata:{LicenseShortName:{value:'CC0'}}}]},
        {pageid:34,title:'File:错误地址.ogg',imageinfo:[{url:'https://upload.wikimedia.org.evil.invalid/wikipedia/commons/a/af/demo.ogg',extmetadata:{LicenseShortName:{value:'CC0'}}}]}
      ]}});
      return {status:404,data:{}};
    }},
    AttuneNative:{
      async probeAudioUrl({url}) {probes.push(url);return {ok:true,codec:'flac',frames:213*96000,sampleRate:96000,bitDepth:24,channels:2};},
      async lanHttpRequest({url,body,method}) {
        if (method==='GET' && url==='http://fixture.local:5050/api/search/mobile' && !body)
          return {ok:true,text:JSON.stringify({app:'Attune',sources:sourceIds})};
        const payload=JSON.parse(body);
        if (url.endsWith('/api/sync/lan-merge')) {merges++;return {ok:false};}
        if (url.endsWith('/api/resolve')) {
          check(payload.track.token===desktopRow.ref,'only server token used');
          return {ok:true,text:JSON.stringify({...desktopRow,quality_tier:'hires',verified_lossless:true,
            token:'a'.repeat(16),stream_duration:213})};
        }
        check(url==='http://fixture.local:5050/api/search/mobile','paired connection only');
        if (payload.session) {
          polls++;
          await new Promise(done=>{blocked=done;});
          return {ok:true,text:JSON.stringify({ok:true,rows:[],done:true})};
        }
        lan.push(payload);
        return {ok:true,text:JSON.stringify({ok:true,rows:[desktopRow],cursor:1,session:'1'.repeat(32),done:payload.sources.length===1})};
      }
    }
  }};
  const sodas=await E.browseMobilePlaza('soda');
  check(sodas.length===1 && sodas[0].rawId==='8080' && sodas[0].platform==='netease','Soda keeps physical playlist provider');
  check((await E.browseMobilePlaza('soda','华语')).length===1,'Soda fallback avoids duplicates');
  let fetched='';
  E.fetchNetEasePlaylist=async id=>{fetched=String(id);return {name:'主题',tracks:[{song_name:'样本'}]};};
  await openPublicPlaylist(sodas[0]);
  check(fetched.includes('8080'),'opens real provider ID');
  closePlDetailSheet();
  const phone=await federatedSearch(q,'all');
  for (const key of hub.open) check(phone.some(t=>t.source===key && !t.catalog_only),'native '+key);
  check(phone.find(t=>t.song_name==='需授权').catalog_only && phone.find(t=>t.song_name==='错误地址').catalog_only,'gates and hosts');
  const stream=await E.resolvePlayable(phone.find(t=>t.source==='audius'),{quality:'hires',exactSource:true});
  check(stream.verifiedLossless && stream.quality==='hires' && probes[0]==='https://api.audius.co/v1/tracks/pub/stream','actual format evidence');
  const before=requests.length;
  await E.lanJsonRequest('http://fixture.local:5050/api/sync/lan-merge',{method:'POST',body:'{}'}).catch(()=>{});
  check(merges===1 && requests.length===before,'failed merge never replayed');
  const contents=JSON.stringify(store);
  $('#lanUrlInp').value='https://unrelated.invalid';
  await $('#hubPair').onclick();
  check(!desktopSession(),'refuse non-local address');
  $('#lanUrlInp').value='fixture.local:5050';
  await $('#hubPair').onclick();
  check(desktopSession()?.sources.length===57 && JSON.stringify(store)===contents &&
    merges===1 && lan.length===0 && $('#hubPair').textContent==='断开音源','read-only link without uploading library');
  await $('#hubPair').onclick();
  check(!desktopSession() && !$('#hubPair').disabled,'disconnect');
  await $('#hubPair').onclick();
  $('#hubMenu').click();
  check($('#hubConnect').textContent==='平台授权' && $('#hubHint').textContent.includes('57'),'connected scope');
  closeSheet();
  const batches=[];
  const done=federatedSearch(q,'all',rows=>batches.push(rows));
  await flush();
  check(lan.length===1 && lan[0].sources.length===57 && polls===1 && blocked,'all plugins, one job');
  check(batches.some(rows=>rows.flatMap(t=>t._alts || [t]).some(t=>t.track_id===desktopRow.track_id)),'early desktop rows');
  const selected=await resolveWithDesktop({song_name:q,singers:singer,_syncTitle:true},
    {quality:'hires',signal:new AbortController().signal},async()=>{throw Error('only preview');});
  check(selected.desktop && selected.verifiedLossless && selected.url.endsWith('?handoff=1'),'play without waiting for slow results');
  blocked();
  const combined=await done;
  check(!JSON.stringify(combined).includes('unsafe') && !JSON.stringify(combined).includes(desktopRow.ref),'in-memory references only');
  await federatedSearch('新词','streetvoice');
  check(lan.at(-1).sources.join('')==='StreetVoiceMusicClient','single selection');
  // Simulate an exhausted first server candidate, a second usable version
  // and a third catalogue that has not returned by the playback deadline.
  linkDesktop('http://fixture.local:5050',[],null,sourceIds);
  const failed={...desktopRow,track_id:'StreetVoiceMusicClient:bad',identifier:'bad',ref:'b'.repeat(16)};
  const other={...desktopRow,track_id:'StreetVoiceMusicClient:good',identifier:'good',ref:'a'.repeat(16)};
  const tried=[];
  let release;
  const longPoll=new Promise(done=>{release=done;});
  const original=E.lanJsonRequest;
  E.lanJsonRequest=async(url,{body})=>{
    const req=JSON.parse(body);
    if (url.endsWith('/api/resolve')) {
      tried.push(req.track_id);
      if (req.track_id===failed.track_id) throw Error('expired');
      return {...other,token:other.ref,stream_duration:213,quality_tier:'lossless'};
    }
    if (req.cursor===2) {await longPoll;return {ok:true,rows:[],done:true};}
    return {ok:true,rows:[req.cursor ? other : failed],session:'e'.repeat(32),cursor:req.cursor ? 2 : 1,done:false};
  };
  const resolved=await Promise.race([
    resolveWithDesktop({_syncTitle:true,song_name:q,singers:singer,duration_sec:30},
      {quality:'lossless',signal:new AbortController().signal},async()=>null),
    new Promise(done=>setTimeout(()=>done(null),850))]);
  release();
  check(resolved?.quality==='lossless' && tried.join(',')===[failed.track_id,other.track_id].join(','),'new batches recover before last directory completes');
  E.lanJsonRequest=original;
  networkRevision++;
  check(!desktopSession() && !(await linkedSearch('旧连接')).length,'disconnect forgets old host');
}
(async()=>{
  for (const type of [chromium,webkit]) {
    const browser=await type.launch(type===chromium?{channel:'chrome'}:{});
    try {
      const page=await launchApp(browser,'mobile/www');
      await page.setViewportSize({width:375,height:812});
      await page.evaluate(exercise);
      console.log('PASS',type.name(),'phone providers, full desktop search, early playback, Soda, cancellation');
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
