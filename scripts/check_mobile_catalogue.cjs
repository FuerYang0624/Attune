// Offline provider fixtures only. No real audio or third-party calls.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function checkCatalogue() {
  const gb='{"data":{"list":[{"dissid":11,"dissname":"\xd6\xd0\xce\xc4","creator":{"name":"\xd7\xf7\xd5\xdf"}}]}}';
  const bytes=Uint8Array.from(gb,c=>c.charCodeAt(0));
  const rows={data:{list:[{dissid:11,dissname:'中文',creator:{name:'作者'}}]}};
  let calls=0;
  window.Capacitor={Plugins:{CapacitorHttp:{async request({url,responseType}){
    const q=new URL(url);
    check(q.searchParams.get('outCharset')==='utf-8' && responseType==='arraybuffer','request UTF-8 bytes');
    const data=[btoa(gb),bytes.buffer,rows,JSON.stringify(rows),{data:{list:[{dissid:8,dissname:'�'}]}},btoa(gb)][calls++];
    return {status:200,data};
  }}}};
  const test=async(keyword='')=>{
    const [p]=await E.browseMobilePlaza('qq','全部精选',1,keyword);
    check(p.title==='中文' && p.sub==='作者','decode both creator and title');
  };
  for(let i=0;i<5;i++) await test(i===3?'中文':'');
  check(calls===6,'discard broken row and try search fallback once');
  const ids=[];
  window.Capacitor.Plugins.CapacitorHttp.request=async({url,method,data})=>{
    const payload=JSON.parse(method==='GET' ? new URL(url).searchParams.get('data') : data);
    ids.push(payload.req_0.param.disstid);
    if (method==='GET') return {status:503};
    return {status:200,data:{req_0:{data:{dirinfo:{title:'公开歌单'},
      songlist:[{title:'示例',mid:'aaa',interval:185,singer:[{name:'艺人'}]}]}}}};
  };
  const imported=await E.importAnyPlaylist('分享链接 https://i.y.qq.com/taoge.html?openid=3333333&dissid=7777777');
  check(ids.join()==='7777777,7777777' && imported.tracks[0]?.qqMid==='aaa','same playlist across GET/POST');
  delete window.Capacitor;
  window.fetch=async()=>new Response(bytes);
  await test();
  window.fetch=async()=>Response.json(rows);
  await test();
  localStorage.setItem('attune_mob_discovery_v1',JSON.stringify([{name:'plaza',age:Date.now(),list:[
    {platform:'qq',title:'�'}, {platform:'qq',title:'正常',sub:'�'}, {platform:'netease',title:'正常'}
  ]}]));
}

async function checkAutomatic(){
  check(discoveryCache.read('plaza')?.length===1,'ignore only damaged cached cards');
  const song={song_name:'Test – ABC',singers:'周杰伦',source:'text_import',duration_sec:200};
  const other={song_name:'Test ABC (原版)',singers:'Jay Chou',duration_sec:211};
  check(E.sameRecording(song,other),'same track with formatting, alias, small duration drift');
  for(const bad of [{singers:'周杰伦模仿者'},{song_name:'Test ABC (Live)'},{song_name:'Test ABC (伴奏)'},
    {duration_sec:60},{is_preview:true},{song_name:'Test ABC (粤语版)'}])
    check(!E.sameRecording(song,{...other,...bad}),'nonmatching recording rejected '+JSON.stringify(bad));
  check(E.mobileRecording({id:'netease:123',source:'netease_chart'}).neteaseId==='123','restore namespaced id');
  check(!E.mobileRecording({id:'qq:9',source:'qq'}).qqSongId,'do not use a row index as a song id');
  let unblock;
  const blocked=new Promise(resolve=>unblock=resolve);
  const probes=[];
  window.Capacitor={Plugins:{
    AttuneNative:{async probeAudioUrl({url}){
      probes.push(url);
      return {ok:true,codec:'mp3',bitrateKbps:320,finalUrl:url};
    }},
    CapacitorHttp:{async request({url}){
      if (url.includes('client_search_cp')) return {status:200,data:{data:{song:{list:Array.from({length:8},(_,i)=>({
        songmid:'fake'+i, songname:'Test ABC', singer:[{name:'周杰伦'}], interval:200
      }))}}}};
      if (url.includes('song/link?')) return blocked;
      if (url.includes('searchMusicBykeyWord')) return {status:200,data:{abslist:[{
        MUSICRID:'MUSIC_4',SONGNAME:'Test ABC',ARTIST:'周杰伦',DURATION:200
      }]}};
      if (url.includes('nmobi.kuwo')) return {status:200,data:{data:{url:'https://offline.invalid/kuwo',format:'mp3',bitrate:320}}};
      if(url.includes('/api/search/get/web')) {
        await new Promise(done=>setTimeout(done,50));
        return {status:200,data:{result:{songs:[{id:700,name:other.song_name,artists:[{name:'Jay Chou'}],duration:211000}]}}};
      }
      return {status:404,data:{}};
    }}
  }};
  const winner=await Promise.race([E.resolvePlayable(song),new Promise(done=>setTimeout(done,850))]);
  unblock({status:404,data:{}});
  check(winner?.recording.neteaseId==='700' && probes.some(x=>x.includes('kuwo')),
    'slow duplicate results cannot monopolize slots, direct fast alternative beats Kuwo');

  // Only the fourth ID works. Deliver all five at once while the first is
  // unresolved, then check automatic recovery follows the manual list.
  const seen=new Set();
  let pending=0,peak=0;
  window.Capacitor.Plugins.CapacitorHttp.request=async({url})=>{
    if (url.includes('client_search_cp')) return {status:200,data:{data:{song:{list:Array.from({length:5},(_,i)=>({
      songmid:'choice'+i, songname:'Test ABC', singer:[{name:'周杰伦'}], interval:200
    }))}}}};
    if (url.includes('song/link?')) {
      const id=new URL(url).searchParams.get('mid');
      seen.add(id);
      peak=Math.max(peak,++pending);
      await new Promise(done=>setTimeout(done,5));
      pending--;
      if (id==='choice3') return {status:200,data:{data:{url:'https://offline.invalid/fourth',bitrate:320}}};
    }
    return {status:404,data:{}};
  };
  const choices=await E.findTrackAlternatives(song);
  const picked=await E.resolvePlayable(song);
  check(choices.length===5 && picked.recording.qqMid===choices[3].qqMid &&
    [...seen].join()==='choice0,choice1,choice2,choice3' && peak===1,
    'a later manual option must remain eligible without parallel requests to the same provider');
}

(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try {
    const p=await launchApp(b,'mobile/www');
    await p.evaluate(checkCatalogue);
    await p.reload();
    await p.evaluate(checkAutomatic);
    console.log('PASS QQ native and web GB2312/UTF-8, stale cache, recording safety and parallel source handoff');
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
