// Evaluate in a fresh DEBUG WebView inside a disconnected Android emulator
// running AudioOrigin.java. No media replies are intercepted in JavaScript.
// The only stubbed boundary is the search, address and playlist metadata.
// The probe, disk cache, Range reader, decoder and audio events are native.
async function runStandalone(loopback='',single=false) {
  if (loopback && !/^http:\/\/10\.0\.2\.2:\d+$/.test(loopback)) throw Error('Invalid desktop fixture');
  if (typeof Native?.openAudioRoute!=='function' || window.Capacitor.getPlatform()!=='android') throw Error('Android only');
  if (store.downloads.length || desktopSession() || queue.length || nextAddresses.length) throw Error('Fresh profile required');
  const cap=window.Capacitor, origin='http://127.0.0.1:37893/', base='http://fixture.local:5050';
  const titles=['试音北岸','试音西站','试音南湖'];
  const metrics=window.standaloneMetrics={starts:[],ends:[],failures:[],waits:[],queries:[],probes:[],time:0};
  metrics.shared=[];
  const testTracks=titles.map((song_name,i)=>({song_name,singers:'旧署名',duration_sec:30,
    is_preview:true,track_id:'SodaMusicClient:'+(711+i),source_id:'SodaMusicClient',
    token:'expired',download_url:'file:///unavailable',localUri:'file:///unavailable',neteaseId:'33'}));
  let disconnected=false;
  if (loopback && !await connectAndSyncLanHost(loopback)) throw Error('Desktop sync failed');
  const device=new Proxy(Native,{get(t,prop) {
    if (prop==='lanHttpRequest') return async ({url})=>{
      if (disconnected || url!==base+'/api/sync/lan-merge') {
        metrics.failures.push('unexpected PC request');
        throw Error('PC offline');
      }
      return {ok:true,text:JSON.stringify({ok:true,playlists:[{id:'synctest',name:'冷启动样本',tracks:testTracks}],
        catalogue_sources:AttuneHub.catalogue.map(s=>s.id)})};
    };
    if (prop==='probeAudioUrl') return async args=>{
      if (!args.url.startsWith(origin)) return {ok:false,status:403};
      const r=await t.probeAudioUrl(args);
      metrics.probes.push([args.url.slice(origin.length),r.ok,r.codec,r.totalBytes]);
      return r;
    };
    if (prop==='fetchMiguJson') return async()=>({ok:false});
    return t[prop];
  }});
  const metadata={async request({url}){
    const u=new URL(url);
    if (u.host==='music.163.com' && /^\/api\/(search\/get\/web|cloudsearch\/pc)$/.test(u.pathname)) {
      const term=u.searchParams.get('s'), idx=titles.indexOf(term);
      if (idx<0 && term!=='目录验证') return {status:404};
      const second=u.pathname.includes('cloudsearch');
      metrics.queries.push([idx,second]);
      if (idx===1 && !second) await new Promise(done=>setTimeout(done,450));
      const full={id:idx+101,name:term,artists:[{name:'测试信号'}],duration:(47+idx)*1000};
      // First answer is a preview, an unplayable ID or the correct item.
      const row=second || idx<0 ? full : idx===0 ? {...full,id:21,duration:30000} :
        idx===1 ? {...full,id:22} : full;
      return {status:200,data:{result:{songs:[row]}}};
    }
    if (u.host==='music-api.gdstudio.xyz' && u.searchParams.get('types')==='url') {
      const id=Number(u.searchParams.get('id'));
      if (id===33) metrics.failures.push('used desktop ID');
      if (id>=101 && id<=103) return {status:200,data:{url:origin+(id-100)+'.wav',br:320}};
    }
    return {status:404,data:{}};
  }};
  const plugins=new Proxy(cap.Plugins,{get(t,p){
    return p==='CapacitorHttp'?metadata:p==='AttuneNative'?device:t[p];
  }});
  window.Capacitor=new Proxy(cap,{get(t,p){return p==='Plugins'?plugins:t[p];}});
  E.fetchNetEaseLyrics=async()=>({lrc:'[00:00.00]试音'});
  E.fetchAllComments=async()=>({ok:true,hot:[],latest:[]});
  const start=performance.now();
  let first;
  const found=await E.unifiedSearch('目录验证','all',rows=>{
    if (rows.length && !first) first=performance.now()-start;
  });
  if (!found.length) throw Error('search failed');
  metrics.manualSearchMs=Math.round(first);
  if (!loopback && !await connectAndSyncLanHost(base)) throw Error('merge failed');
  disconnected=true;
  if (desktopSession()) throw Error('library merge enabled the relay');
  const playlist=store.playlists.find(p=>loopback ? p.name==='独立连播样本' : p.id==='synctest');
  const list=playlist?.tracks;
  if (list?.length!==3 || list.some(t=>!t._syncTitle || t.token || t.localUri || t.download_url)) throw Error('invalid transfer');
  repeatMode='off';
  shuffleOn=false;
  let last;
  audioDirect.addEventListener('playing',()=>{
    metrics.shared.push(!!activeAudio.shared);
    metrics.starts.push([qIdx,Math.round(audioDirect.currentTime*1000),audioDirect.duration,Math.round(performance.now()-last)]);
  },true);
  audioDirect.addEventListener('waiting',()=>{
    if (audioDirect.currentTime>1) metrics.waits.push([qIdx,audioDirect.currentTime]);
  },true);
  audioDirect.addEventListener('error',()=>metrics.failures.push('decoder error '+audioDirect.error?.code));
  audioDirect.addEventListener('ended',()=>{
    metrics.ends.push([qIdx,audioDirect.currentTime,Math.round(performance.now()-last),
        currentStream?.recording?.neteaseId,!!currentStream?.desktop,!!currentStream?.local]);
    last=performance.now();
  },true);
  switchTab('library');
  switchLibTab('playlists');
  $('[data-open-pl="'+playlist.id+'"] .spr-info').click();
  last=performance.now();
  if (single) {
    const rows=$$('#libTrackList .t-row');
    rows[0].querySelector('.t-name').click();
    for (let n=0;n<100&&!metrics.starts.length;n++) await new Promise(done=>setTimeout(done,100));
    if (!metrics.starts.length || activeTab!=='library' || queue.length!==1)
      throw Error('A single tap must start only the requested item and stay on the list');
    // Last requested is immediately next. Queue both from the same screen
    // while the first track continues without a restart.
    rows[2].querySelector('.play-next').click();
    rows[1].querySelector('.play-next').click();
    if (qIdx!==0 || queue.length!==3 || queue.some((t,i)=>t.song_name!==titles[i]))
      throw Error('Explicit next order changed');
  } else $('#libPlayAllBtn').click();
  return [list.length,AttuneHub.native.size,metrics.manualSearchMs,store.downloads.length,!!desktopSession()];
}
