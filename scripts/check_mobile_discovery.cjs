// Offline discovery: staggered providers, late views and ordered list playback.
const { chromium, webkit } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function catalogue() {
  const pause=ms=>new Promise(done=>setTimeout(done,ms));
  const ok=data=>({status:200,data});
  const many=(n,make)=>Array.from({length:n},(_,i)=>make(i));
  let slow=false, opened, releasePage;
  const requested=[];
  window.Capacitor={Plugins:{CapacitorHttp:{async request({url}){
    const u=new URL(url), arg=k=>u.searchParams.get(k);
    const host=u.hostname;
    if (u.pathname.includes('/playlist/song/v2.0')) {
      const page=Number(arg('pageNo'));
      check(arg('pageSize')==='50','Migu offsets use the actual page limit');
      requested.push(page);
      if (page===2 && slow) await new Promise(done=>{releasePage=done;});
      return ok({data:{totalCount:117,songList:many(page===3?17:50,i=>{
        const n=50*(page-1)+i;
        return {contentId:String(500+n),songName:'测试 '+n,singerList:[{name:'样本甲'}],duration:187,img2:'https://example.invalid/cover'};
      })}});
    }
    if (u.pathname.includes('/special/song')) return ok({data:{total:1,info:[{
      filename:'组合甲 - 歌名 - 续',hash:'a'.repeat(32),duration:306,
    }]}});
    if (u.pathname.includes('/playlist/playListInfo'))
      return ok({data:{total:1,musicList:[{name:'示例',rid:27,artist:'组合乙',duration:130}]}});
    if (host==='music.163.com') return ok({playlists:many(16,i=>({name:'云 '+i,id:1+i}))});
    if (host==='c.y.qq.com') {
      // A truncated multibyte character in an unused description.
      const raw=JSON.stringify({data:{list:[{dissid:5,dissname:'可见标题',introduction:'!'}]}});
      const bytes=new TextEncoder().encode(raw);
      bytes[bytes.indexOf(33)]=0xe4;
      return ok(bytes.buffer);
    }
    if (host==='m.kugou.com') return ok({plist:{list:{info:[{specialid:2,specialname:'酷狗歌单'}]}}});
    if (host==='m.kuwo.cn') return ok({data:{data:[{id:3,name:'酷我歌单'}]}});
    if (host==='pd.musicapp.migu.cn') {
      await pause(780);
      return ok({songListResultData:{result:[{id:4,name:'咪咕歌单'}]}});
    }
    throw Error('unexpected network request');
  }}}};
  mobPlazaCat='全部精选';
  mobPlazaPlatform='all';
  playlistQuery='';
  const loading=loadMobilePublicPlaza();
  await pause(80);
  const first=$('#mobPublicPlazaGrid button');
  check(first && mobPlazaItems.length,'early rows before late provider');
  const id=mobPlazaItems[0].id;
  await loading;
  check(new Set(mobPlazaItems.map(r=>r.platform)).size===5 && mobPlazaItems.length===20,
    'keep the slower providers after one full page');
  check(mobPlazaItems.some(r=>r.platform==='qq' && r.title==='可见标题'),'decode intact fields');
  check(first===$('#mobPublicPlazaGrid button') && id===mobPlazaItems[0].id,'stable hit target');
  const old=loadMobilePublicPlaza();
  mobPlazaPlatform='qq';
  await loadMobilePublicPlaza();
  await old;
  check(mobPlazaItems.length===1 && mobPlazaItems[0].platform==='qq','no stale render');
  const k=await E.importAnyPlaylist('https://www.kugou.com/yy/special/single/12345.html');
  check(k.tracks[0].song_name==='歌名 - 续' && k.tracks[0].singers==='组合甲','structured Kugou page');
  const kw=await E.fetchKuwoPlaylist('12');
  check(kw.tracks[0].rid==='27','Kuwo mobile detail ids');
  slow=true;
  let releaseAudio;
  E.resolvePlayable=row=>new Promise(done=>{releaseAudio=()=>done({url:'https://offline.invalid/fixture',recording:row});});
  startQueue=(tracks,index,auto,position,stream)=>{
    if (stream) check(stream.recording===tracks[index],'wrong stream passed to player');
    opened=index;queue=tracks.map(t=>({...t}));qIdx=index;
  };
  playAt=(i,auto,pos,failed,chain,stream)=>{
    check(stream.recording.song_name===queue[i].song_name,'wrong selection');
    opened=qIdx=i;
  };
  scheduleNextAudio=()=>{};
  const meta={platform:'migu',id:'migu:41',title:'分页样本'};
  const pending=openPublicPlaylist(meta);
  await pause(50);
  check(releasePage && $('#plDetailSaveBtn').disabled && !$('#plDetailPlayAllBtn').disabled,
    'first page is playable, cannot save a truncated playlist');
  $$('#plDetailList .t-row')[2].click();
  await flush();
  check(opened!==2 && releaseAudio,'hold original queue during resolution');
  releaseAudio();
  await flush();
  check(opened===0 && queue.length===1 && queue[0].song_name==='测试 2' && $('#plDetailSheet').classList.contains('open'),
    'single tap keeps the sheet and queues just the selection');
  $('#plDetailPlayAllBtn').click();
  check(opened===0 && queue.length===50,'explicit Play All starts before all pages finish');
  const playing=queue[0];
  releasePage();
  await pending;
  check(queue.length===117 && queue[0]===playing && queue.every((t,i)=>t.song_name==='测试 '+i),
    'preserve current track and all offsets on slow second page');
  check(requested.join()==='1,2,3','fetch each page once');
  await publicTracks(meta);
  check(requested.length===3,'cache a complete detail response');
  const next=openPublicPlaylist({...meta,id:'migu:42'});
  await pause(40);
  $('#plDetailPlayAllBtn').click();
  queue=[{id:'other'}];
  releasePage();
  await next;
  check(queue.length===1 && queue[0].id==='other','late page cannot append to a new queue');

  const partial=many(21,i=>({song_name:'岛屿 '+i,id:'p'+i,singers:'歌手'+i,album:'样例专辑'}));
  let detailRequests=0;
  E.fetchMiguPlaylist=async()=>{
    detailRequests++;
    if (detailRequests===2) throw Error('offline');
    return {tracks:partial,partial:true,total:22};
  };
  const card={...meta,id:'migu:64'};
  await openPublicPlaylist(card);
  check($('#plDetailSub').textContent.includes('21 / 22') && !$('#plDetailRefreshBtn').disabled,
    'visibly report missing rows and allow retry');
  const input=$('#plTrackFind');
  input.value='歌手13 样例';
  input.dispatchEvent(new Event('input'));
  check($$('#plDetailList .t-row').length===1 && detailRequests===1,'local playlist filter needs no network');
  await $('#plDetailRefreshBtn').onclick();
  check(!$('#plDetailRefreshBtn').disabled && $$('#plDetailList .t-row').length===1 && input.value==='歌手13 样例',
    'a failed refresh preserves the filter and rows');
  $('#plDetailList .t-row').click();
  await flush();
  releaseAudio();
  await flush();
  check(opened===1 && queue.length===2 && queue[0].id==='other' && queue[1].song_name==='岛屿 13' && input.value==='歌手13 样例',
    'filtered song inserts at the playhead without expanding the search into a new queue');
  await openPublicPlaylist(card);
  check(!input.value && detailRequests===3,'incomplete pages are retried and a new list opens unfiltered');
  closePlDetailSheet();

  const favorites=many(20,i=>({song_name:'熟悉 '+i,singers:'艺人甲'}));
  const other=many(65,i=>({song_name:'新曲 '+i,singers:'歌手'+(i%19)}));
  const mix=offset=>E.dailyMix([favorites,other,[...other,{song_name:'试听',singers:'样本'}]],favorites,favorites,offset);
  const rows=mix(0);
  check(rows.length===85 && rows.every((r,i)=>r.rank===i+1),'deduplicate, drop previews and renumber');
  check(new Set(rows.slice(0,8).map(t=>t.singers)).size===8,'different lead singers above fold');
  check(rows.slice(0,24).filter(r=>r.singers==='艺人甲').length<=2,'one artist must not swamp daily picks');
  check(JSON.stringify(rows)===JSON.stringify(mix(0)) && mix(1).some((r,i)=>rows[i].song_name!==r.song_name),
    'stable daily seed with explicit reshuffle');
  check(E.dailyMix([favorites]).length===favorites.length,'still usable with one available artist');
  for (const k of Object.keys(E.PHONE_CHARTS)) check($('[data-chart="'+k+'"]'),'missing chart tab '+k);
}

(async()=>{
  for(const type of [chromium,webkit]){
    const browser=await type.launch(type===chromium?{channel:'chrome',args:['--disable-background-networking']}:{});
    try {
      const p=await launchApp(browser,'mobile/www');
      await p.evaluate(catalogue);
      console.log('PASS',type.name(),'all catalogues, encoding, paging, queue safety and artist variety');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
