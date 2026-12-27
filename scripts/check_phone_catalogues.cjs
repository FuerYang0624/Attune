// Deterministic mobile catalogue, progressive results and field-test checks.
// Only local fixtures are used. No accounts, live songs or desktop server.
const {chromium,webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
const path=require('node:path');
async function exercise(){
  const hub=AttuneHub, dirs=AttunePhoneCatalogues;
  const query='样本 & +', author='测试者', lang='春季';
  check(dirs.keys.length===27 && new Set(dirs.keys).size===27,'independent adapters');
  check(hub.catalogue.length===57 && hub.catalogue.every(r=>hub.native.has(r.key) && [hub.core,hub.direct,hub.directories].filter(g=>g.includes(r.key)).length===1),'all native');
  const received=[];
  const testKey='temporary_test_grant_439';
  for(const key of Object.keys(dirs.fields)){
    let error;
    try {await dirs.search(key,query,1,()=>{throw Error('unexpected request')});}catch(e){error=e.code;}
    check(error==='AUTH_REQUIRED' && hub.needsGrant(key),'missing grant '+key);
    check(!dirs.grant(key,'bad\r\nvalue') && dirs.grant(key,testKey),'validate grants');
  }
  check(!dirs.grant('gdstudio',testKey),'grant only to official APIs');
  const page=html=>new DOMParser().parseFromString(html,'text/html');
  const common={id:'42',title:query,artist:author,duration:168,url:'https://invalid.local/song.mp3'};
  for(const key of dirs.keys){
    const rows=[];
    const request=async(link,o)=>{
      const u=new URL(link);
      check(u.protocol==='https:' && o.publicLookup,'HTTPS public lookup '+key);
      const grantHost={spotify:'api.spotify.com',tidal:'openapi.tidal.com',jamendo:'api.jamendo.com',qobuz:'www.qobuz.com'}[key];
      if(grantHost) check(grantHost===u.host,'credential host');
      if(key==='spotify'||key==='tidal') check(o.headers.Authorization==='Bearer '+testKey,'access token');
      else if(key==='jamendo')check(u.searchParams.get('client_id')===testKey,'client id');
      else if(key==='qobuz')check(o.headers['X-App-Id']===testKey,'app id');
      else check(!JSON.stringify([link,o]).includes(testKey),'no credential leak');
      if(o.method==='POST')check(new URLSearchParams(o.body).get('input')===query,'encoded title');
      else check(decodeURIComponent(link).includes(query),'query preserved '+key);
      received.push(key);
      const mock={
        tidal:{included:[{id:'1',type:'tracks',attributes:{title:query,duration:'PT2M48S'},relationships:{artists:{data:[{id:'A'}]}}},
                         {id:'A',type:'artists',attributes:{name:author}}]},
        spotify:{tracks:{items:[{...common,duration_ms:168000}]}},
        jamendo:{results:[{...common,audio:'https://mp3l.jamendo.com/?trackid=42'}]},
        qobuz:{tracks:{items:[common]}}, fivesing:{list:[common]},mp3juice:{yt:[common]},
        lizhi:{data:[0,100].map((voicePrice,i)=>({voiceInfo:{voiceId:i+1,name:query,duration:168},userInfo:{name:author},
          voicePlayProperty:{playAccessProperty:{accessType:0,accessPermission:2},trackUrl:'https://cdn1.lizhi.fm/audio/sample.mp3'},
          voiceExProperty:{voicePrice}}))},lrts:{data:{albumResult:{list:[{id:42,name:query,author}]}}}
      }[key] || [common];
      return {ok:true,status:200,url:link,text:o.headers.Accept==='text/html'?
        '<li><a href="/music/42" title="sample">测试</a></li>':JSON.stringify(mock),json:mock};
    };
    await dirs.search(key,query,1,request,page,(...values)=>rows.push(values));
    if(dirs.fields[key])check(rows.length===1 && rows[0][1]===query && rows[0][3]===168,'auth mapping '+key);
    if(key==='lizhi')check(rows.length===2 && rows[0][6] && !rows[1][6],'paid item denied');
    if(key==='lrts')check(rows[0][2]===author,'author');
    if(key!=='jamendo' && key!=='lizhi')check(rows.every(row=>!row[6]),'arbitrary media discarded '+key);
  }
  check(received.length===dirs.keys.length && !JSON.stringify([localStorage,sessionStorage]).includes(testKey),'no saved grants');
  dirs.reset();
  for (const resp of [{url:'https://redirect.invalid',ok:true,status:200},{status:429},{ok:true,status:200,text:'<title>验证码</title>'}]) {
    let err;
    try{await dirs.search('fangpi',lang,1,async()=>resp,page,()=>{});}catch(e){err=e.code;}
    check(err==='RESTRICTED','untrusted response');
  }
  $('#hubMenu').click(); $('#hubMulti').click();
  $('#hubFilter').value='汽水'; $('#hubFilter').dispatchEvent(new Event('input'));
  const visible=$$('[data-hub-key]').filter(x=>!x.hidden);
  check(visible.length===1 && visible[0].dataset.hubKey==='soda','filter provider');
  visible[0].click();
  $('#hubFilter').value=''; $('#hubFilter').dispatchEvent(new Event('input'));
  $('[data-hub-key="lrts"]').click(); $('#hubMulti').click();
  check(searchMode.join(',')==='soda,lrts' && !hubSheet.open,'multi select');
  const id='7205557074331320323';
  const cover={urls:['https://p3.douyinpic.com/img/'],uri:'tos-cn-i-test/ab',template_prefix:'tplv-b829550vbb'};
  const p={title:'春季新声',count_tracks:2,url_cover:cover,id},calls=[];
  window.Capacitor={Plugins:{CapacitorHttp:{request:async({url})=>{
    const u=new URL(url),cursor=u.searchParams.get('cursor');
    calls.push(u.hostname);
    if (u.hostname==='m.lrts.me')return {status:200,data:{data:{albumResult:{list:[{id:42,name:lang+'阅读',author}]}}}};
    if (u.pathname==='/luna/search/playlist')return {status:200,data:{result_groups:[{data:[{entity:{playlist:p}},{entity:{playlist:p}}]}]}};
    if (u.pathname==='/luna/pc/playlist/detail'){
      check(u.searchParams.get('playlist_id')===id,'no precision loss');
      const first=cursor==='0';
      const track={id:first?'7305557074331320324':'7305557074331320325',name:lang+(first?'小雨':'夜晚'),duration:213000,artists:[{name:author}],album:{url_cover:cover}};
      return {status:200,data:{playlist:p,media_resources:[{entity:{track}}],next_cursor:'20',has_more:first}};
    }
    return {status:200,data:{result_groups:[]}};
  }}}};
  const list=await E.browseMobilePlaza('soda','全部精选',1,lang);
  check(list.length===1 && list[0].platform==='soda' && list[0].rawId===id && list[0].cover.endsWith('-image.image'),'native Soda ID and cover');
  let first;
  const detail=await E.fetchQishuiPlaylist('https://music.douyin.com/qishui/share/playlist?playlist_id='+id,t=>{first=t;});
  check(first.length===1 && detail.tracks.length===2 && !detail.partial &&
    detail.tracks.every(t=>t.catalog_only && t._syncTitle && t.duration_sec===213),'Soda pages, title only');
  const matches=await E.unifiedSearch(lang,searchMode);
  check(matches.some(t=>t.source==='soda') && matches.some(t=>t.source==='lrts') &&
    calls.every(host=>['api.qishui.com','m.lrts.me'].includes(host)),'only selected adapters');
  $('#hubMenu').click(); $('#hubAll').click(); check(searchMode==='all','return to all');
  const ul=$('#searchList');
  const rows=Array.from({length:500},(_,i)=>({id:'row'+i,song_name:'行'+i,source:'qq',singers:author}));
  let action;
  showTrackList(ul,rows,i=>action='old'+i,false,true);
  const keep=ul.firstElementChild;
  check(ul.children.length===25,'only visible results plus tail');
  showTrackList(ul,[rows[45],...rows.slice(0,45)],i=>action='new'+i,false,true);
  check(ul.children[1]===keep,'preserve existing node');
  keep.click();check(action==='new1','fresh row handler');
  searchRaw=[{...rows[1],_alts:[{...rows[2],quality_tier:'hires'}]},rows[3]];
  onlyLossless=false; $('#searchLossless').click();
  check(getVisibleSearch().length===1 && getVisibleSearch()[0].id===rows[2].id,'lossless alternate');
}
async function field(){
  $('#fieldEntry').click();
  check($('#fieldStart').hidden && !$('#fieldSync').hidden,'initial setup');
  $('#fieldClose').click();
  await E.syncWithLan({lanUrl:'https://offline.invalid'});
  $('#fieldEntry').click();
  const testLists=loadJSON('attune_field_lists',null);
  check(testLists.filtered && testLists.lists[0].tracks.length===2,'local files excluded');
  check(!$('#fieldStart').disabled && $('#fieldStart').textContent.endsWith('2 首'),'test length');
  $('#fieldStart').click();await flush();
  check($('#fieldHint').textContent==='模拟器不能验证真实移动网络' && !window.prepareAttempt,'no wipe outside cellular');
}
(async()=>{
  for(const type of [chromium,webkit]){
    const browser=await type.launch(type===chromium?{channel:'chrome'}:{});
    try{
      const page=await launchApp(browser,'mobile/www');
      await page.setViewportSize({width:390,height:844});
      await page.evaluate(exercise);
      await page.evaluate(()=>{
        window.Capacitor.Plugins.AttuneField={inspect:async()=>({problem:'模拟器不能验证真实移动网络'}),
          prepare:async()=>{window.prepareAttempt=true;},finish:async()=>{}};
        E.syncWithLan=async opts=>{
          check(opts.catalogueOnly,'read-only sync');
          return {excludedDownloads:true,merged:{playlists:[{name:'测试',tracks:[
            {song_name:'音频一'},{song_name:'音频二'},{song_name:'本地',localUri:'file:///test'}]}]}};
        };
      });
      await page.addScriptTag({path:path.resolve(__dirname,'../mobile/fieldtest/field.js')});
      await page.evaluate(field);
      console.log('PASS',type.name(),'27 adapters, credentials, Soda, multi-select, streaming, field gate');
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
