// Offline catalogue, source race & directory-only playback checks. No media or live services.
const {chromium,webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function catalogue() {
  const delay=ms=>new Promise(done=>setTimeout(done,ms));
  const ok=data=>({status:200,data});
  const log=[],probes=[];
  const sample={name:'测试录音',singers:[{name:'样例'}],contentId:'9876',copyrightId:'MG100',rateFormats:[{formatType:'ZQ'}]};
  let clip=false, failures=0, title='测试录音';
  const failover={async fetchMiguJson({isListen,url}) {
    if (!isListen) { failures++; return {ok:false}; }
    await delay(200); // Exercise late lookup beyond the 95 ms playback head start.
    const type=new URL(url).searchParams.get('toneFlag');
    return {ok:true,text:JSON.stringify({data:{url:'https://offline.invalid/'+type+'.flac'}})};
  }, async probeAudioUrl({url}){
    probes.push(url);
    const data=url.endsWith('.flac') ? {codec:'flac',bitDepth:24,sampleRate:96000,frames:96000*(clip?30:200)} :
      {codec:'mp3',bitrateKbps:320,totalBytes:8000000};
    return {ok:true,finalUrl:url,...data};
  }};
  window.Capacitor={Plugins:{AttuneNative:failover,CapacitorHttp:{async request(req) {
    const u=new URL(req.url), host=u.hostname;
    // iTunes podcasts have playable episode IDs and share a host with
    // the metadata-only Apple Music directory. Only the latter is redundant.
    if (host==='itunes.apple.com' && u.searchParams.get('entity')==='podcastEpisode' &&
        u.searchParams.get('media')==='podcast') return ok({results:[]});
    log.push(host);
    if (host==='itunes.apple.com') {
      check(req.disableRedirects && !req.headers['User-Agent'].includes('iPhone'),'JSON instead of music-app redirect');
      return ok({results:Array.from({length:Number(u.searchParams.get('limit'))},(_,i)=>({
        trackId:1000+i,trackName:i?'目录'+i:title,artistName:'样例',trackTimeMillis:200000,previewUrl:'forbidden'
      }))});
    }
    if (host==='rss.marketingtools.apple.com') return ok({feed:{results:[{id:'1',name:title,artistName:'样例'}]}});
    if (host==='api.deezer.com') return ok({data:[{id:1,title:'目录曲目',artist:{name:'样例'},duration:200,preview:'forbidden'}]});
    if (host==='pd.musicapp.migu.cn') {
      const start=(Number(u.searchParams.get('pageNo'))-1)*20;
      const result=u.searchParams.get('text')==='Paging' ? Array.from({length:20},(_,i)=>({
        ...sample,name:'Paging '+(i+start),contentId:String(1000+i+start),copyrightId:'MG'+(i+start)
      })) : [sample];
      return ok({songResultData:{result}});
    }
    if (host==='www.kuwo.cn') return ok({abslist:[{MUSICRID:'MUSIC_42',SONGNAME:title,ARTIST:'样例',DURATION:200}]});
    if (host.includes('nmobi.kuwo')) return ok({data:{url:'https://offline.invalid/first.mp3',format:'mp3',bitrate:320}});
    return {status:404,data:{}};
  }}}};
  const rows=await E.unifiedSearch(title);
  const t=rows.find(item=>item.song_name===title);
  check(t && !t.catalog_only && t.rid==='42' && t.miguContentId==='9876' && t.miguCopyrightId==='MG100','Migu and Kuwo retain both actual IDs');
  check(failures===1 && log.includes('pd.musicapp.migu.cn'),'public fallback after bridge failure');
  check(!JSON.stringify(rows).includes('forbidden') && !probes.length,'no previews and no probe before selection');
  check(rows.some(item=>item.source==='deezer_import' && item.catalog_only && !item.lossless),'Deezer credits');
  const pages=await Promise.all([1,2].map(p=>E.unifiedSearch('Paging','migu',null,p)));
  check(new Set(pages.flat().map(row=>row.miguContentId)).size===40,'no dropped songs across fixed Migu pages');
  const directory=await E.unifiedSearch(title,'apple');
  const page=await E.unifiedSearch(title,'apple',null,2);
  check(directory[0].catalog_only && !directory[0].lossless && page[0].id==='apple:1018','Apple metadata pagination');
  check(directory.length===18 && page.length===18 && new Set([...directory,...page].map(row=>row.id)).size===36,'Apple page size and boundaries');
  check((await E.fetchPhoneChart('appleHot'))[0]?.catalog_only,'real chart attribution');
  log.length=0;
  const winner=await E.resolvePlayable(t,{quality:'hires'});
  check(winner?.quality==='hires' && winner.recording.miguContentId==='9876' && probes[0].endsWith('.mp3'),
    'verified high resolution wins during the startup window even if MP3 is available first');
  check(!log.includes('itunes.apple.com') && !log.includes('api.deezer.com'),'no duplicate directory queries during playback');
  check((await E.resolvePlayable(directory[0],{quality:'hires'})).recording.source==='migu','an Apple ID is never a stream');
  clip=true;
  const next=await E.resolvePlayable(t,{quality:'hires'});
  check(next.recording.rid==='42' && next.quality==='high','a high-resolution preview cannot replace a full recording');
  const still=await E.resolvePlayable({...t,source:'kuwo'},{quality:'hires',exactSource:true});
  check(still.recording.rid==='42','manual source stays pinned');
  // Four blocked ID requests cannot prevent the fifth provider from starting.
  clip=false;
  const old=window.Capacitor.Plugins.CapacitorHttp.request;
  const pending=new Promise(()=>{});
  window.Capacitor.Plugins.CapacitorHttp.request=async req=>req.url.includes('musicapp.migu.cn') ? old(req) : pending;
  const full={...t,source:'netease_direct',neteaseId:'32',qqMid:'abc123',kugouHash:'f'.repeat(32)};
  const fastest=await Promise.race([E.resolvePlayable(full,{quality:'hires'}),delay(1100).then(()=>null)]);
  check(fastest?.recording.miguContentId==='9876','no source starvation during connection stalls');
}
async function desktop() {
  const sample={song_name:'Test',singers:'Artist',source_id:'QQMusicClient',quality_tier:'high'};
  const measured={...sample,source_id:'MiguMusicClient',quality_tier:'hires',quality_basis:'header',
    bit_depth:24,sample_rate:96000,verified_lossless:true,lossless:true};
  check(compareSearchSources(measured,sample)<0 && compareSearchSources(sample,{...measured,is_preview:true})<0,'rank on verified quality after edition safety');
  check(compareSearchSources({...measured,catalog_only:true},sample)>0,'directory is not an audio source');
  check(mergeKeyFor(sample)!==mergeKeyFor({...sample,song_name:'Test (Live)'}),'live version stays separate');
  const ids=['QQMusicClient','AppleMusicClient','MiguMusicClient'];
  allSources=ids.map(id=>({id,label:id,short:id}));
  sourceMap=new Map(allSources.map(s=>[s.id,s]));
  localStorage.setItem('soundtrack_sources_v2','["QQMusicClient"]');
  restoreSelectedSources();
  check(selectedSources.size===3,'ignore legacy five-provider filter');
  selectedSources.delete('QQMusicClient');
  saveSelectedSources(); restoreSelectedSources();
  check(!selectedSources.has('QQMusicClient'),'preserve future explicit filtering');
  selectedSources.add('QQMusicClient');saveSelectedSources();
  sourceMap.set('NewMusicClient',{});
  restoreSelectedSources();
  check(selectedSources.size===4,'newly registered providers join automatically');
}
(async()=>{
  for (const type of [chromium,webkit]) {
    const b=await type.launch(type===chromium?{channel:'chrome'}:{});
    try {
      const phone=await launchApp(b,'mobile/www');
      await phone.evaluate(catalogue);
      const web=await launchApp(b,'attune/web');
      await web.evaluate(desktop);
      console.log('PASS',type.name(),'quality selection, legacy preferences, catalogue privacy, hints and stalls');
    } finally {await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
