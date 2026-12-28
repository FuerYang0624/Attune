// Offline. Real search adapters/resolver/UI, deterministic network and player boundaries.
const {chromium,webkit} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');
const fs=require('node:fs'), assert=require('node:assert/strict');
async function phone(scenario) {
  const title='海岸校准', singer='试音甲', calls=[], queries=[];
  const directory={id:'AppleMusicClient:777',source:'apple',song_name:title,singers:singer,catalog_only:true,duration_sec:210};
  const item=n=>({id:'netease_direct:'+n,source:'netease_direct',neteaseId:String(n),song_name:title,singers:singer,duration_sec:210});
  window.Capacitor.Plugins.CapacitorHttp={async request({url}) {
    if (/\/api\/(search\/get\/web|cloudsearch\/pc)\?/.test(url)) {
      const term=new URL(url).searchParams.get('s');
      queries.push(term);
      const songs=scenario==='credit' ? [555,777,888].map(id=>({
        id,name:title,artists:[{name:id===777?'同名翻唱者':singer}],duration:210000,
      })) : scenario==='filtered' && term==='海岸' ?
        [{id:888,name:title,artists:[{name:singer}],duration:210000}] : [];
      return {status:200,data:{result:{songs}}};
    }
    return {status:404,data:{}};
  }};
  Object.assign(window.Capacitor.Plugins.AttuneNative,{
    async probeAudioUrl({url}) {
      const id=new URL(url).searchParams.get('id')?.split('.')[0];
      calls.push(id);
      return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:(id==='888'||id==='777'?210:30)*40000,
        finalUrl:'https://offline.invalid/'+id+'.mp3'};
    },
  });
  const pick=async row=>E.resolvePlayable(row,{quality:'high'}).catch(e=>({error:e.code}));
  let result;
  if (scenario==='filtered') {
    const hits=await E.unifiedSearch('海岸',['netease']);
    check(hits.length && hits[0].neteaseId==='888','no filter match '+queries);
    result=await pick({...directory,_syncTitle:true,neteaseId:'500',_alts:[item(900)]});
    check(!calls.includes('500') && !calls.includes('900'),'used desktop IDs');
    E.resetPhoneSearch();
    const cold=await pick({...directory,_syncTitle:true});
    check(cold.error,'used stale ID after network change');
  } else if (scenario==='credit') {
    result=await pick({...directory,_syncTitle:true});
    check(!calls.includes('777'),'another singer displaced the confirmed artist');
  } else if (scenario==='seventh') {
    const alts=[101,102,103,104,105,106,107,888].map(item);
    result=await pick({...alts[0],_alts:alts});
  } else if (scenario==='directory') {
    result=await pick({...directory,_alts:[directory,item(888)]});
  }
  check(result.recording?.neteaseId==='888',JSON.stringify({scenario,error:result.error,calls,queries}));
  check(calls.filter(id=>id==='888').length===1,'winner probed more than once');
}
async function officialQQ() {
  const title='海岸校准', singer='试音甲', requests=[], probes=[], links=[];
  const song=n=>({mid:'M'+String(n).padStart(11,'0'),id:27000+n,name:n ? title+n : title,
    singer:[{name:singer}],album:{name:'录音棚'},interval:207});
  window.Capacitor.Plugins.CapacitorHttp={async request(req) {
    const u=new URL(req.url);
    if (u.hostname==='u.y.qq.com' && u.pathname==='/cgi-bin/musicu.fcg') {
      requests.push(req);
      const page=req.data?.req_1?.param?.page_num || 1;
      const list=Array.from({length:18},(_,i)=>song((page-1)*18+i));
      return {status:200,data:{code:0,req_1:{code:page===3 || (page===2 && requests.filter(r=>r.data.req_1.param.page_num===2).length===1) ? 2001 : 0,data:{body:{song:{list}}}}}};
    }
    if(u.pathname.endsWith('client_search_cp')) return {status:200,data:{data:{song:{list:[song(80)]}}}};
    if(u.pathname.endsWith('/song/link')) {
      links.push(u.searchParams.get('mid'));
      return {status:200,data:{data:{url:'https://offline.invalid/test.mp3',bitrate:320}}};
    }
    return {status:404,data:{}};
  }};
  window.Capacitor.Plugins.AttuneNative.probeAudioUrl=async({url})=>{
    probes.push(url);
    return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:207*40000,finalUrl:url};
  };
  const [a,b,c]=await Promise.all([1,2,3].map(p=>E.unifiedSearch(title,'qq',null,p)));
  check(requests.length===5 && requests.every(req=>{
    const q=req.data?.req_1;
    return req.method==='POST' && req.headers['Content-Type']==='application/json' &&
      req.disableRedirects && q?.module==='music.search.SearchCgiService' &&
      q.method==='DoSearchForQQMusicDesktop' && q.param.query===title &&
      q.param.num_per_page===18 && q.param.search_type===0;
  }),'QQ full search request must be native JSON');
  check(a.length===18 && b.length===18 && new Set([...a,...b].map(t=>t.qqMid)).size===36 &&
    a[0].duration_sec===207 && a[0].qqMid===song(0).mid,'QQ pages and interval');
  check(c.length===1 && c[0].qqMid===song(80).mid,'QQ error with stale array must use legacy search');
  check(!probes.length && !links.length,'no audio during metadata search');
  const found=await E.resolvePlayable({_syncTitle:true,id:'qq:stale',qqMid:'stale',source:'qq',
    song_name:title,singers:singer},{quality:'high'});
  check(found.recording?.qqMid===song(0).mid && links[0]===song(0).mid && probes.length===1,'fresh QQ result to audio');
  window.Capacitor.Plugins.CapacitorHttp.request=async req=>{
    const u=new URL(req.url);
    if (u.pathname!=='/v2/music/tencent' || u.searchParams.get('page')!=='2') return {status:503,data:{}};
    const data=['5分17秒','3分5秒','2:24','',210].map((interval,i)=>({
      song:'备用测试'+i,singer,mid:'Test'+i,time:'2011-03-24',interval,
    }));
    return {status:200,data:{data}};
  };
  const backup=await E.unifiedSearch('备用测试','qq',null,2);
  check(backup.length===5 && [317,185,144,0,210].every((s,i)=>backup.find(t=>t.qqMid==='Test'+i)?.duration_sec===s),
    'QQ alternate interval and publication date must not be confused');
}

async function incrementalSources() {
  const title='试音回声',singers='试音员',fresh={song_name:title,singers,duration_sec:213};
  const t={...fresh,source:'soda',id:'soda:99',_syncTitle:true,duration_sec:30};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const ok=data=>({status:200,data});
  let release,late=false;
  const slow=new Promise(resolve=>{release=resolve;});
  window.Capacitor.Plugins.CapacitorHttp={async request({url}) {
    if(url.includes('music.163.com/api/search/get/web')) return ok({result:{
      songs:[{id:111,name:title,duration:213000,artists:[{name:singers}]},
        {id:222,name:title,duration:213000,artists:[{name:'同名歌曲的其他艺人'}]}]}});
    if(url.includes('searchMusicBykeyWord')) {
      await wait(75);
      return ok({abslist:[{MUSICRID:'MUSIC_999',SONGNAME:title,ARTIST:singers,DURATION:213}]});
    }
    if(url.includes('u.y.qq.com/cgi-bin/musicu.fcg')) {
      await slow;
      late=true;
      return ok({req_1:{data:{body:{song:{list:[
        {name:title,mid:'LateQQ',singer:[{name:singers}],interval:213},
      ]}}}}});
    }
    return {status:404,data:{}};
  }};
  const quick=await E.findTrackAlternatives(t);
  check(!late && quick.some(a=>a.rid==='999') && quick.some(a=>a.neteaseId==='111') && !quick.some(a=>a.neteaseId==='222'),
    'manual choices dropped providers that arrived after the first batch');
  const original=E.findTrackAlternatives;
  let update,done;
  E.findTrackAlternatives=(target,signal,onResults)=>{
    update=onResults;
    return new Promise(resolve=>{done=resolve;});
  };
  const a={...fresh,id:'qq:111',source:'qq'}, b={...fresh,id:'kuwo:999',source:'kuwo'};
  const sheet=loadMobDlSources(t,++mobDlPickSeq);
  update([a]);
  document.querySelector('#mobDlSourcesList button').click();
  done([b,a]);
  await sheet;
  check(mobLoadedDlAlts.length===2 && mobLoadedDlAlts[mobSelectedDlIdx]===a &&
    document.querySelectorAll('#mobDlSourcesList button.selected').length===1,'late rows replaced the chosen version');
  const obsolete=loadMobDlSources(t,++mobDlPickSeq);
  closeMobDlModal();
  done([b]);
  await obsolete;
  check(!mobLoadedDlAlts.length,'closed selection accepted stale results');
  E.findTrackAlternatives=original;
  const partial=[];
  const picker=E.findTrackAlternatives(t,undefined,rows=>partial.push(rows));
  await wait(250);
  release();
  const finished=await picker;
  check(partial.some(list=>list.some(a=>a.rid==='999')) && finished.some(a=>a.qqMid==='LateQQ'),
    'slow platform must appear after the initial mobile list');
}

async function offers() {
  const api='https://api.qishui.com', soda='https://v-a.douyinvod.com/test/stream.m4a?e=mock',
    art='https://opengameart.org/sites/default/files/ambient.ogg',
    ep='https://traffic.megaphone.fm/fixture.mp3?episode=217';
  const id='7305557074331320324', next='7305557074331320325', calls=[];
  const items=[id,next,'7305557074331320326','7305557074331320327'].map((k,i)=>({
    id:k,name:'录音'+i,duration:210000,artists:[{name:'原作者'}],
    playable_range:{start:0,duration:i===0?30000:210000},is_paid:i===2,
    play_url:i===3?'https://douyinvod.com.evil.invalid/file.mp3':soda,
  }));
  const precise=JSON.stringify({tracks:items}).replace(/"id":"(\d{19})"/g,'"id":$1');
  const res=data=>({status:200,data});
  window.Capacitor.Plugins.CapacitorHttp={async request({url}) {
    if (url.startsWith(api)) return res(precise);
    if (url.startsWith('https://opengameart.org/art-search-advanced')) return res(
      '<div class="art-preview-title"><a href="/content/ambient">开源录音</a></div>');
    if (url==='https://opengameart.org/content/ambient') return res(
      '<span class="license-icon"><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></span>'+
      '<span class="file"><a href="'+art+'">Audio</a></span>');
    if (url.startsWith('https://itunes.apple.com/search')) return res({results:[
      {trackId:800,trackName:'节目',kind:'podcast-episode',episodeContentType:'audio',trackTimeMillis:210000,episodeUrl:ep},
      {trackId:801,trackName:'片头',kind:'podcast-episode',episodeContentType:'audio',trackTimeMillis:30000,previewUrl:ep},
    ]});
    return {status:404,data:{}};
  }};
  window.Capacitor.Plugins.AttuneNative.probeAudioUrl=async({url})=>{
    calls.push(url);
    return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:8400000,finalUrl:url};
  };
  const all=await E.unifiedSearch('录音','soda');
  check(all[0]?.identifier===next,'offer should outrank a directory hit at equal relevance');
  all.sort((a,b)=>a.identifier.localeCompare(b.identifier));
  check(all.length===4 && all[0].identifier===id && all[1].identifier===next,'lost 64-bit ID '+JSON.stringify(all.map(t=>t.identifier)));
  check([0,2,3].every(i=>all[i].catalog_only) && all[1].sodaId===next,'clip, payment and origin filters');
  const podcasts=await E.unifiedSearch('节目','itunes');
  check(podcasts[1].catalog_only,'preview is not an episode');
  const artwork=(await E.unifiedSearch('ambient','opengameart'))[0];
  for (const row of [all[1],podcasts[0],artwork]) {
    check(row && !row.catalog_only && !JSON.stringify(row).includes('https://'),'private address exposed');
    const out=await E.resolvePlayable(row,{quality:'high',exactSource:true});
    check(out.recording.source===row.source,'pinned wrong platform');
  }
  check(calls.join(' ')=== [soda,ep,art].join(' '),'unexpected media request '+calls);
  E.resetPhoneSearch();
  check(!AttuneHub.address('soda',all[1]),'stale address');
  const lost=await E.resolvePlayable(all[1],{exactSource:true}).catch(()=>null);
  check(!lost && calls.length===3,'revoked address was reused');
}

// Feed each of the 57 directory identities the same untrusted sync payload.
// Test the common fallback contract. This is not a network availability test.
async function matchAll() {
  const title='海岸校准',singers='GALA乐队';
  let queries=0, count=0;
  window.Capacitor.Plugins.CapacitorHttp={async request({url}) {
    if (url.includes('music.163.com/api/search/get/web')) {
      queries++;
      return {status:200,data:{result:{songs:[{id:888,name:title,artists:[{name:'GALA'}],duration:317000}]}}};
    }
    return {status:404,data:{}};
  }};
  window.Capacitor.Plugins.AttuneNative.probeAudioUrl=async({url})=>{
    const id=new URL(url).searchParams.get('id')?.split('.')[0];
    check(id==='888','unexpected song '+id);
    count++;
    return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:317*40000};
  };
  E.resetPhoneSearch();
  for (const source of AttuneHub.catalogue) {
    const row={id:source.id+':999',source_id:source.id,source:source.key,identifier:'999',song_name:title,
      _syncTitle:true,singers,duration_sec:149,catalog_only:true,token:'desktop-only',url:'https://offline.invalid/old'};
    const stream=await E.resolvePlayable(row,{quality:'high'});
    check(stream.recording.neteaseId==='888' && stream.recording.duration_sec===317,'bad match '+source.key);
  }
  check(count===57 && queries===1,'wrong probe or title reuse '+count+', '+queries);
}

async function batchTest(phone) {
  const band={song_name:'录音',singers:'GALA乐队',duration_sec:317};
  check(AttunePlayback.leadArtist('GALA乐队 / 乙')==='gala' &&
        AttunePlayback.leadArtist('甲乐队')!=='甲','artist alias');
  if (!phone) check(mergeKeyFor(band)===mergeKeyFor({...band,singers:'GALA'}),'desktop band alias');
  const list=Array.from({length:11},(_,i)=>({id:'fixture'+i,track_id:'fixture'+i,source:'qq',
    song_name:'批次 '+i,singers:'试音',catalog_only:true,duration_sec:215,sequence:i}));
  let concurrency=0,max=0,requests=0;
  const fixture=async item=>{
    requests++;
    max=Math.max(max,++concurrency);
    await flush();
    concurrency--;
    if (item.sequence%3===0) throw Error('no complete file');
    return {token:'probe'+item.sequence,recording:item,url:'https://offline.invalid/synthetic'};
  };
  if (phone) {
    searchRaw=list;
    E.resolvePlayable=fixture;
    renderSearchList();
  } else {
    searchResults=list;
    resolveStream=fixture;
    rerenderSearchResults();
  }
  const view=phone ? getVisibleSearch : getFilteredSearchResults;
  const checks=phone ? phoneChecks : desktopChecks;
  // Mount the list in an actual viewport. Tests skip boot/network calls.
  const ul=$(phone?'#searchList':'#results');
  document.body.append(ul);
  ul.style.cssText='display:block;position:fixed;inset:0;height:100vh;overflow:auto;z-index:1000';
  async function until(condition) {
    for (let i=0;i<250;i++) { if (condition()) return; await flush(); }
    throw Error('background timeout '+[requests,max,view().length,checks.message()]);
  }
  await until(()=>requests>=2 && ul.querySelector('.verified'));
  check(!checks.active && view().length===11 && max===2,'auto checks must preserve the unfiltered list');
  $('#checkAudio').click();
  await until(()=>requests===11 && view().length===7 && !concurrency);
  check(max===2 && view().every(t=>t.sequence%3!==0),'wrong foreground list or concurrency');
  const t=view()[0];
  const promoted={...t,track_id:'promoted',id:'promoted',_alts:[t]};
  check(checks.visible([promoted]).length===1 && !checks.visible([{...promoted,duration_sec:100}]).length,
    'late catalogue update dropped a valid check or reused it for a different cut');
  check(checks.take(t)?.token==='probe'+t.sequence && !checks.take(t),'one-use stream');
  $('#checkAudio').click();
  check(view().length===11 && !checks.active,'restore list');
  const saved=requests;
  checks.reset();
  await until(()=>requests>saved);
  checks.reset();
  await flush();
  check(!checks.take(t) && view().length===11,'late probe repopulated a new page');
  const fail=async()=>{throw Object.assign(Error('offline'),{code:'NETWORK'});};
  if (phone) E.resolvePlayable=fail; else resolveStream=fail;
  $('#checkAudio').click();
  await until(()=>checks.message()==='网络暂不可用');
  check(!view().length,'network miss incorrectly reported as an unavailable track');
  ul.hidden=true;
  checks.reset();
}

async function selection(phone) {
  const a={track_id:'desk:1',song_name:'A',singers:'演示',id:'a',duration_sec:186},
    b={...a,song_name:'B',id:'b',track_id:'desk:2'}, c={...a,song_name:'C',id:'c',track_id:'desk:3'};
  const list=[a,b,c], committed=[], jobs=new Map();
  const fixture=row=>new Promise((ok,no)=>jobs.set(row.id,{ok,no}));
  let choose;
  if (phone) {
    E.resolvePlayable=fixture;
    startQueue=(rows,i,autoplay,pos,stream)=>committed.push(stream.recording.song_name);
    choose=i=>selectPhoneTrack(list,i);
  } else {
    resolveStream=fixture;
    startQueueFromList=(rows,i)=>committed.push(rows[i].token);
    choose=i=>selectDesktopTrack(list,i,'search:1');
    check(recordingGroup(new Map([[mergeKeyFor(a),a]]),{...a,duration_sec:60})!==mergeKeyFor(a),'two edits collapsed');
  }
  const task=choose(0);
  await flush();
  check(!committed.length && jobs.has('a'),'queue changed before probe');
  jobs.get('a').no(Object.assign(Error('no'),{code:'PREVIEW'}));
  check(!await task && !committed.length,'failure must preserve playing track');
  check(document.querySelector('.track-check').textContent.includes('试听'),'no feedback');
  const first=choose(1);
  await flush();
  const second=choose(2);
  await flush();
  jobs.get('c').ok({token:'C',recording:c});
  jobs.get('b').ok({token:'B',recording:b});
  check(await second && !await first && committed.join(',')==='C','stale switch '+committed);
  const cancel=choose(0);
  await new Promise(done=>setTimeout(done,260));
  document.querySelector('.track-check button').click();
  jobs.get('a').ok({token:'A',recording:a});
  check(!await cancel && committed.length===1,'cancelled selection resumed');
}

(async()=>{
  assert.deepEqual(fs.readFileSync('mobile/www/playback-plan.js'),fs.readFileSync('attune/web/playback-plan.js'));
  for (const type of [chromium,webkit]) {
  const browser=await type.launch(type===chromium ? {channel:'chrome',args:['--disable-background-networking']} : {});
  const errors=[];
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.addInitScript(()=>{window.Capacitor={Plugins:{AttuneNative:{}}};});
    for(const scenario of ['directory','seventh','filtered','credit']) {
      await page.reload();
      try {await page.evaluate(phone,scenario);} catch(e){errors.push(e.message.split('\n')[0]);}
    }
    await page.reload();
    await page.evaluate(officialQQ);
    await page.reload();
    await page.evaluate(incrementalSources);
    await page.reload();
    await page.evaluate(offers);
    await page.reload();
    await page.evaluate(matchAll);
    await page.reload();
    await page.evaluate(batchTest,true);
    await page.evaluate(selection,true);
    const desktop=await launchApp(browser,'attune/web');
    await desktop.evaluate(batchTest,false);
    await desktop.evaluate(selection,false);
    assert.deepEqual(errors,[]);
    console.log('PASS',type.name(),'paged QQ catalogue to validated audio, 57 sync identities to fixture audio, 3 conditional offers, viewport checks, cancellation, one-use streams');
  } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
