// Synthetic catalogue and native probe fixtures only. No online requests.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function checks() {
  const row={source:'text_import',song_name:'星与海 - 电影《蓝湖》主题曲',singers:'陈奕迅 Eason Chan',duration:'3:34'};
  const original={source:'netease_direct',neteaseId:'81',song_name:'星与海',singers:'Eason Chan',duration_sec:215};
  const same=(a,b)=>E.sameRecording({...row,...a},{...original,...b});
  check(same({},{}),'Chinese soundtrack suffix and bilingual credit');
  for (const album of ['原唱精选','舞曲榜','声生不息','年度影视原声带','Original Soundtrack']) {
    check(same({},{album}) && same({album},{}),'ignore compilation labels '+album);
  }
  for (const title of ['星与海 (Original Soundtrack)','星与海 OST','星与海 - From "Blue Lake"',
                       '星与海《蓝湖》片尾曲','星与海 (feat. Ava)','星与海 ft.Ava','星与海 (Studio Version)']) {
    check(same({song_name:title},{}),'neutral metadata '+title);
    check(same({},{song_name:title}),'reverse '+title);
  }
  for (const [left,right] of [
    ['陈奕迅（Eason Chan）','陳奕迅'],['G.E.M. 鄧紫棋','邓紫棋'],['Taylor Swift','Taylor Swift'],
    ['小雨 Rain Li','Rain Li'],['Rain Li (小雨)','小雨'],['Lab feat. Ava','Ava / Lab'],
    ['Lab × Ava','Lab、Ava'],['Lab ft.Ava','Lab & Ava'],['S.A.M.','SAM'],
  ]) check(same({singers:left},{singers:right}),left+' should match '+right);
  for (const other of [
    {song_name:'星与海 (Live)'},{album:'现场录音'},{song_name:'星与海 (Demo)'},{song_name:'星与海 (Part II)'},
    {album:'伴奏版'},{album:'Studio Remixes'},{album:'声生不息 现场版'},{album:'Acoustic Version'},{song_name:'星与海 (粤语版)'},{song_name:'星与海 (Instrumental)'},
    {song_name:'星与海 (Cover)'},{song_name:'星与海 DJ Remix'},{song_name:'星与海 (Preview)'},
    {singers:'Eason Chan模仿者'},{singers:'Cover Band / Eason Chan'},{singers:'陈奕迅翻唱'},
    {duration_sec:137},{duration_sec:30},{is_preview:true},
  ]) check(!same({song_name:'星与海',singers:'陈奕迅'},other),'reject '+JSON.stringify(other));
  check(!same({singers:'Beyond'},{singers:'黄家驹'}),'a band and a soloist are distinct');
  check(!same({song_name:'星与海 feat. Ava'},{song_name:'星与海 feat. Bo'}),'different explicit guests');
  check(!same({duration:''},{duration_sec:60}),'untimed reference is not evidence that a preview is full');

  let mode='search';
  const terms=[],probes=[],addresses=[];
  const songs=[
    [1,'星与海 (Acoustic)'],[2,'星与海 (Live)'],[3,'星与海','Other Artist'],[4,'星与海','陈奕迅',30],
    [80,'星与海','陳奕迅'],[81,'星与海','Eason Chan'],
  ].map(([id,name,artist='陈奕迅',seconds=214])=>({id,name,duration:seconds*1000,artists:[{name:artist}]}));
  window.Capacitor={Plugins:{
    AttuneNative:{
      async probeAudioUrl({url}) {
        const id=new URL(url).searchParams.get('id')?.split('.')[0];
        probes.push(id);
        if (mode==='stalled' && id==='80') await new Promise(()=>{});
        if (mode==='cut') return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:30*40000,finalUrl:url};
        return id==='81' ? {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:214*40000,finalUrl:url}
          : {ok:false,status:404};
      },
      async fetchMiguJson(){ return {ok:false}; },
    },
    CapacitorHttp:{async request({url}) {
      const q=new URL(url);
      if (mode==='dns') throw Error('UnknownHostException');
      if (mode==='cut' || mode==='missing') return {status:404,data:{}};
      if (mode==='offline') return {status:503,data:'unavailable'};
      if (mode==='bad') return {status:200,data:'<html>invalid</html>'};
      if (url.includes('types=url')) { addresses.push(q.searchParams.get('id')); return {status:200,data:{}}; }
      if (url.includes('/api/search/get/web') || url.includes('/api/cloudsearch/pc')) {
        const term=q.searchParams.get('s');
        terms.push(term);
        const list=mode==='stalled' ? [80,81,82,83].map(id=>({...songs.at(-1),id})) :
          mode==='search' && term==='星与海' ? songs : [];
        return {status:200,data:{result:{songs:list}}};
      }
      if (url.includes('client_search_cp') && mode==='merge') return {status:200,data:{data:{song:{list:[
        {songmid:'alternate',songname:'星与海 (Acoustic)',singer:'陈奕迅',interval:214},
      ]}}}};
      if (url.includes('searchMusicBykeyWord') && mode==='merge') return {status:200,data:{abslist:[
        {MUSICRID:'MUSIC_901',SONGNAME:'星与海',ARTIST:'陈奕迅',DURATION:214},
      ]}};
      return {status:404,data:{}};
    }},
  }};
  const manual=await E.findTrackAlternatives(row);
  check(manual.some(t=>t.neteaseId==='81'),'manual source menu includes the studio candidate');
  const auto=await E.resolvePlayable(row);
  check(terms.includes('星与海') && auto.recording.neteaseId==='81','title-only retry plays the manual candidate');
  check(probes.join()==='80,81' && addresses.every(id=>id==='80'),'a blocked first ID does not end the search');
  const ticket=await E.prepareAlternateAddress(row,'high',new AbortController().signal,{id:'netease_direct:80'});
  check(ticket?.id==='netease_direct:81','prefetch and playback agree after excluding the failed ID');
  const failure=async (t,options)=>E.resolvePlayable(t,options).then(()=>null,e=>e);
  const n=terms.length;
  check(await failure({...original,neteaseId:'80'},{exactSource:true}),'manual selection stays pinned');
  check(terms.length===n,'no hidden title search on exact selection');
  for (const scenario of ['cut','missing']) {
    mode=scenario;
    const err=await failure({...original,neteaseId:'80'});
    check(err?.code===(mode==='cut'?'PREVIEW':'BAD_AUDIO'),
      'secondary 404 must not turn '+scenario+' into a device outage '+err?.code);
  }
  mode='merge';
  const merged=await E.unifiedSearch('星与海');
  check(merged.length===2 && !merged.some(t=>t.qqMid && t.rid),'do not merge IDs across editions');
  mode='stalled';
  const next=await Promise.race([E.resolvePlayable({...row,_alts:[null,'broken']}),
    new Promise(done=>setTimeout(done,3600))]);
  check(next?.recording.neteaseId==='81','reserve time for later matching IDs on the stalled provider');
  for (const scenario of ['empty','dns','offline','bad']) {
    mode=scenario;
    const err=await failure(row);
    check(err?.code===(mode==='empty'?'NO_MATCH':'NETWORK'),mode+' got '+err?.code);
    if (mode==='dns') check(err.reason==='域名解析失败','preserve the connectivity reason');
  }
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(checks);
    console.log('PASS mobile soundtrack/artist matching, edition safety, source retries, prefetch and catalogue transport classification');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
