// Offline reproduction of a Qishui import and its full studio catalogue row.
// Provider JSON and measured FLAC headers are fixtures, without audio or a PC.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function checkAlias() {
  const song_name='追梦赤子心';
  const imported={id:'soda:1',source:'soda_import',song_name,singers:'GALA乐队',duration:'2:29'};
  const studio=E.portableTrack({source_id:'NeteaseMusicClient',identifier:'355992',
    track_id:'NeteaseMusicClient:355992',song_name,singers:'GALA',album:'追梦痴子心',duration:'5:17'});
  const matches=(a,b)=>E.sameCatalogueRecording(a,b);
  check(!E.sameRecording(imported,studio) && matches(imported,studio),
    'allow the longer studio recording without changing normal timing bounds');
  check(matches({...imported,source:'汽水',source_id:'SodaMusicClient'},studio),'desktop soda import');
  check(matches({...imported,singers:'GALA樂隊'},studio),'traditional alias');
  check(!matches({...imported,singers:'Beyond'},{...studio,singers:'黄家驹'}),'do not substitute band members');
  check(E.sameRecording({...imported,duration:'5:17'},studio),'same length, same band');
  check(E.preferIdentified(imported,studio).neteaseId==='355992','keep the known studio ID when merging');
  for (const bad of [{singers:'GALA模仿者'},{singers:'GALA / 他人'},{singers:'未知艺人'},
    {song_name:song_name+' (Live)'},{song_name:song_name+' (Remix)'},{album:'演唱会'},
    {song_name:song_name+' (Demo)'},{album:'翻唱合集'},{is_preview:true},
    {duration_sec:187},{duration_sec:680},{neteaseId:''}]) {
    check(!matches(imported,{...studio,...bad}),'unsafe correction '+JSON.stringify(bad));
  }
  for (const bad of [{source:'text_import'},{source:'qq',qqMid:'known'},{neteaseId:'1'},
    {duration:'3:29'},{singers:'未知艺人'},{localUri:'file://local'},{is_preview:true}])
    check(!matches({...imported,...bad},studio),'do not override a selected recording '+JSON.stringify(bad));
  check(!matches(studio,imported),'never shorten a confirmed full track');

  const playlist = tracks=>({playlists:[{id:'fixture',tracks}],history:tracks});
  const edition = (id,album,duration_sec)=>({...studio,id,track_id:id,neteaseId:id,album,duration_sec});
  const phone=playlist([{...imported,played_at:66}]);
  const desktop=playlist([{...studio,played_at:44},edition('17','演唱会',317),edition('18','单曲',195)]);
  for (const [a,b] of [[phone,desktop],[desktop,phone]]) {
    const merged=E.mergeSyncData(a,b);
    for (const snapshot of [merged,E.mergeSyncData(merged,b),E.mergeSyncData(merged,a)]) {
      for (const rows of [snapshot.playlists[0].tracks,snapshot.history]) {
        check(rows.map(t=>t.neteaseId).join()==='355992,17,18' && rows[0].duration_sec===317,
          'sync replaces the imported row and retains the live and alternate edits in place');
      }
      check(snapshot.history[0].played_at===66,'retain the latest play date when repairing a catalogue row');
    }
  }
  check(E.truncatedAudio(imported,149,studio) && !E.truncatedAudio(imported,317,studio),
    'use the selected recording clock to detect a truncated stream');

  const queries=[],links=[],probes=[];
  const raw=(id,seconds,artist='GALA',title=song_name)=>({
    id,name:title,duration:seconds*1000,artists:[{name:artist}],album:{name:'追梦痴子心'},
  });
  let mode='normal';
  window.Capacitor={Plugins:{
    CapacitorHttp:{async request({url}){
      const params=new URL(url).searchParams;
      if (url.includes('/api/search/get/web') || url.includes('/api/cloudsearch/pc')) {
        const q=params.get('s');
        queries.push(q);
        if (mode==='slow' && q!==song_name) await new Promise(done=>setTimeout(done,1700));
        const hits=q===song_name ? [raw(99,317,'GALA',song_name+' (Live)'),raw(355992,317)] :
          mode==='blocked' ? [raw(91,317)] : [raw(1,317,'他人'),raw(2,149),raw(355992,0)];
        return {status:200,data:{result:{songs:hits}}};
      }
      if (params.get('types')==='url') {
        const id=params.get('id');
        links.push(id);
        return {status:200,data:{url:'https://offline.invalid/'+id+'.flac'}};
      }
      return {status:404,data:{}};
    }},
    AttuneNative:{async probeAudioUrl({url}){
      probes.push(url);
      if (!url.includes('355992')) return {ok:false,status:404};
      const seconds=mode==='clipped' ? 149 : 317;
      return {ok:true,codec:'flac',frames:seconds*44100,bitDepth:16,sampleRate:44100,channels:2,finalUrl:url};
    }},
  }};
  const manual=await E.findTrackAlternatives(imported);
  check(manual[0]?.neteaseId==='355992' && manual[0].duration_sec===317,
    'manual list ranks the confirmed full recording before short or untimed duplicates');
  check(queries.includes(song_name+' GALA乐队') && queries.includes(song_name),'retry clean title');
  const quality='lossless';
  const selected=await E.resolvePlayable(imported,{quality});
  check(selected.recording.neteaseId==='355992' && selected.recording.duration_sec===317 &&
    selected.quality===quality && probes.length===1 && links.join()==='355992',
    'standalone resolution accepts 317 s FLAC and never probes a faster short hit');
  const ticket=await E.prepareAlternateAddress(imported,quality,new AbortController().signal);
  check(ticket?.alternate?.duration_sec===317 && ticket.id==='netease_direct:355992',
    'queue preparation also retries clean title');
  const warm=await E.resolvePlayable(imported,{quality,ticket});
  check(warm.prepared && links.length===2 && warm.recording.duration_sec===317,
    'reuse the prepared full candidate without another lookup');
  mode='blocked';
  const blocked=await E.resolvePlayable(imported,{quality});
  check(links.includes('91') && blocked?.recording.neteaseId==='355992',
    'unavailable artist-search ID cannot suppress the title retry');
  mode='slow';
  const slow=await Promise.race([E.resolvePlayable(imported,{quality}),
    new Promise(done=>setTimeout(done,1200))]);
  check(slow?.recording.neteaseId==='355992','one slow artist search must not block the title retry');
  mode='clipped';
  const cut=await E.resolvePlayable(imported,{quality,ticket,excludeIds:['netease_direct:2']}).catch(e=>e);
  check(cut?.code==='PREVIEW','a confirmed 149 s fragment cannot pass as 317 s');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(checkAlias);
    console.log('PASS offline GALA alias, 149→317 s import, title retry, source ranking, full FLAC and short-clip rejection');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
