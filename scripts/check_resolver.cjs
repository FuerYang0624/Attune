// Reproduce a slow connection using only in-page test doubles.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(async()=>{
      const primary='https://offline.invalid/primary.wav';
      const backup='https://offline.invalid/backup.wav';
      const song={song_name:'Fixture',singers:'Example',duration_sec:196};
      const item={...song,neteaseId:'234',source:'netease_direct'};
      let scenario='probe-timeout';
      const searches = {qq:0, netease:0};
      const failedLinks = [];
      let releaseSlowSearch;
      const slowSearch = new Promise(resolve=>{releaseSlowSearch=resolve;});
      const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      window.Capacitor={Plugins:{
        AttuneNative:{async probeAudioUrl({url}){
          const basic = url.includes('outer/url');
          if (scenario==='upgrade' && url===backup) return {ok:true,finalUrl:backup,codec:'flac',sampleRate:96000,bitDepth:24};
          if (basic && scenario==='probe-timeout') return {ok:false,network:true};
          return {ok:true,finalUrl:basic?backup:url,totalBytes:7800000,codec:'mp3'};
        }},
        CapacitorHttp:{async request({url}){
          if (scenario==='offline') throw Error('offline');
          if (scenario==='late-backup' || scenario==='fast-match' || scenario==='upgrade') {
            if (url.includes('client_search_cp')) {
              searches.qq++;
              return {status:200,data:{data:{song:{list:[{
                songmid:'fixture',songname:'Fixture',singer:[{name:'Example'}],interval:196,
              }]}}}};
            }
            if (url.includes('/music/tencent/song/link')) {
              if (scenario==='late-backup') failedLinks.push(url);
              return scenario==='late-backup' ? {status:404,data:{}} :
                {status:200,data:{data:{url:scenario==='upgrade'?backup:primary}}};
            }
            if (url.includes('/api/search/get/web')) {
              searches.netease++;
              if (scenario==='fast-match') {
                await slowSearch;
                throw Error('late search failure');
              }
              await pause(280);
              return {status:200,data:{result:{songs:[{
                id:345,name:'Fixture',artists:[{name:'Example'}],duration:196000,
              }]}}};
            }
          }
          if (url.includes('types=url')) {
            if (scenario==='probe-timeout') await pause(1100);
            return {status:200,data:{url:primary,br:320}};
          }
          if (scenario==='imported' && url.includes('/api/search/get/web')) {
            await pause(2180);
            return {status:200,data:{result:{songs:[{
              id:234,name:'Fixture',artists:[{name:'Example'}],duration:196000
            }]}}};
          }
          return {status:404,data:{}};
        }},
      }};
      const first=await E.resolvePlayable(item);
      check(first.url===primary,'an unverified address must not cancel a slow verified address');
      scenario='retry';
      const second=await E.resolvePlayable(item,{excludeUrls:[primary]});
      check(second.url===backup,'same recording via other link');
      scenario='imported';
      const mapped=await E.resolvePlayable({...song,source:'soda_import'});
      check(mapped.recording.neteaseId==='234','late exact recording still available for shared playlist');
      scenario='late-backup';
      const imported={...song,source:'hitfm'};
      const alternate=await E.resolvePlayable(imported);
      check(alternate.recording.neteaseId==='345','later valid link survives the first invalid match');
      check(failedLinks.length && failedLinks.length===new Set(failedLinks).size,'failed links tried only once');
      check(searches.qq===1 && searches.netease===1,'reuse a single provider search');
      scenario='fast-match';
      const quick=await Promise.race([E.resolvePlayable(imported),pause(1600).then(()=>null)]);
      releaseSlowSearch();
      check(quick?.recording.qqMid==='fixture','first playable link does not wait on slower searches');
      await pause(25);
      scenario='upgrade';
      const upgraded=await E.resolvePlayable(item,{quality:'hires'});
      check(upgraded.quality==='hires' && upgraded.recording.qqMid==='fixture','compressed primary must not hide higher resolution original');
      const locked=await E.resolvePlayable({...item,qqMid:'fixture'},{quality:'hires',matchTier:true,exactSource:true});
      check(locked.quality==='high' && locked.recording.id==='netease_direct:234',
        'locked comparison must not look up the alternate recording');
      scenario='offline';
      let failed=false;
      try { await E.unifiedSearch('Fixture'); } catch { failed=true; }
      check(failed,'network errors distinguished from an empty result');
      // Repeat the same recording across three encodings. This test only
      // returns synthetic headers, split across different transfer boundaries.
      const history=[];
      window.Capacitor={Plugins:{CapacitorHttp:{async request({url}) {
        const params=new URL(url).searchParams;
        const tier=params.get('br') || params.get('hash') || params.get('quality');
        history.push(tier);
        const address='https://offline.invalid/fixture/'+tier;
        return {status:200,data:{url:address,data:{url:address}}};
      }}}};
      window.fetch=async url=>{
        const tier=url.split('/').pop(), bytes=new Uint8Array(4096);
        if (['740','999','sq','11'].includes(tier)) {
          const hd=['999','11'].includes(tier), hz=hd?96000n:44100n;
          bytes.set([102,76,97,67,128,0,0,34]);
          new DataView(bytes.buffer).setBigUint64(18,(hz<<44n)|(1n<<41n)|((hd?23n:15n)<<36n)|(hz*196n));
          bytes[26]=hd?1:2;
        } else bytes.set([255,251,224,0]);
        return new Response(new ReadableStream({start(controller) {
          controller.enqueue(bytes.slice(0,130));
          controller.enqueue(bytes.slice(130));
          controller.close();
        }}),{status:206,headers:{'Content-Range':'bytes 0-4095/7800000'}});
      };
      const lock=(t,quality)=>E.resolvePlayable(t,{quality,exactSource:true,matchTier:true});
      const high=await lock(item,'high');
      check(!history.length && high.url.includes('music.163.com/'),'verified direct link requires no third-party lookup');
      const cd=await lock(high.recording,'lossless'), hd=await lock(cd.recording,'hires');
      check(high.quality==='high' && high.bitrate===320 && !high.estimated && cd.quality==='lossless' &&
        hd.quality==='hires' && cd.pcmTag!==hd.pcmTag && cd.prefixTag && cd.prefixTag!==hd.prefixTag,
        'mobile decoder evidence for three tiers');
      // The native iOS bridge transfers only a prefix back to the same parser.
      // An ignored Range must not result in a second, whole-body WebView GET.
      const webRead=window.fetch;
      let prefixes=0,extraReads=0;
      window.Capacitor.getPlatform=()=>'ios';
      window.Capacitor.Plugins.AttuneLyrics={async readAudioPrefix({url}){
        prefixes++;
        const bytes=new Uint8Array(await (await webRead(url)).arrayBuffer());
        return {bytes:btoa(String.fromCharCode(...bytes)),status:200,size:'7800000',contentType:'audio/mpeg'};
      }};
      window.fetch=async()=>{extraReads++;throw Error('unbounded read');};
      const ios=await lock({...item,neteaseId:'735',id:'netease_direct:735'},'high');
      check(prefixes===1 && !extraReads && ios.bitrate===320 && !ios.estimated,
        'iOS must rank on the same header without requesting a whole track');
      window.fetch=webRead;
      delete window.Capacitor.getPlatform;
      delete window.Capacitor.Plugins.AttuneLyrics;
      const kg=await lock({...song,source:'kugou',kugouHash:'base',kugou320Hash:'hq',kugouSqHash:'sq'},'high');
      const sq=await lock(kg.recording,'lossless');
      check(sq.recording.id===kg.recording.id && sq.prefixTag===cd.prefixTag,'same recording variants survive a re-resolution');
      const qq=await lock({...song,source:'qq',qqMid:'fixture'},'hires');
      check(qq.quality==='hires' && qq.prefixTag===hd.prefixTag &&
        history.join(',')==='740,999,hq,sq,14,11','verified second result beats a silent downgrade');
    });
    await page.evaluate(async()=>{
      const log=[];
      const ok=data=>({status:200,data});
      let faults=true;
      const stalled=new Promise(()=>{});
      const one={id:42,name:'Fixture',ar:[{name:'Artist'}],dt:192000,al:{name:'Album'}};
      window.Capacitor={Plugins:{CapacitorHttp:{async request(req){
        const {hostname:host,pathname:path,searchParams:params}=new URL(req.url);
        log.push({host,path,params,req});
        if (host==='music.163.com') {
          if (faults) throw Error('java.net.UnknownHostException');
          if (path.includes('/resource/comments/')) return ok({comments:[{commentId:1}]});
          if (path.includes('playlist/list')) return stalled;
          if (path.includes('playlist/detail')) {
            if (params.get('id')==='3778678' && params.get('n')==='1') return ok({playlist:{tracks:[one]}});
            if (!params.has('id') || params.get('id')!=='rank' || path.includes('/v6/')) return stalled;
            return ok({playlist:{trackIds:[{id:43},{id:42}],tracks:[one]}});
          }
          if (path.includes('song/detail')) return ok({songs:[]});
          if (path.includes('cloudsearch')) return ok({result:{songs:[one]}});
          return {status:502,data:''};
        }
        if (host==='c.y.qq.com') {
          if (path.includes('global_comment')) return faults ? {status:403,data:''} : ok({comment:{commentlist:[{commentid:1}]}});
          if (path.includes('client_search')) return faults ? stalled : ok({data:{song:{list:[{mid:'main',id:9,name:'Main',singer:'Singer'}]}}});
          if (path.includes('smartbox')) return ok({data:{song:{itemlist:[{mid:'mid',id:9,name:'Song',singer:'Singer'}]}}});
          if (path.includes('get_diss')) return ok({data:{list:Array.from({length:16},(_,i)=>({dissid:i+1,dissname:'Fixture'}))}});
        }
        if (host==='mobiles.kugou.com') {
          if (path.includes('/rank/')) return ok({data:{info:Array.from({length:40},(_,i)=>({
            hash:'hash'+i,songname:'Test'+i,singername:'A',duration:180,
          }))}});
          if (faults) throw Error('SSLHandshakeException');
          return {status:502,data:''};
        }
        if (host==='songsearch.kugou.com') {
          if (faults) throw Error('SSLHandshakeException');
          return ok({data:{lists:[{FileHash:'test',SongName:'Fixture',SingerName:'Artist'}]}});
        }
        if (host==='api.deezer.com') return faults || path!=='/search/track' ? stalled : ok({data:[{id:1,title:'Test',artist:{name:'Test'}}]});
        if (host==='itunes.apple.com') return ok({results:[{trackId:1,trackName:'Test',artistName:'Test'}]});
        if (host.endsWith('.musicapp.migu.cn')) return ok({songResultData:{result:[{name:'Test',contentId:'1',copyrightId:'2'}]}});
        if (host==='www.kuwo.cn') return faults?stalled:ok({abslist:[{MUSICRID:'MUSIC_1',SONGNAME:'Song',ARTIST:'Example'}]});
        throw Error('Unexpected network');
      }}}};
      const start=Date.now(), result=await E.checkConnectivity();
      check(Date.now()-start<4900 && result.length===11,'bounded connectivity tests');
      check(result[0].reason.includes('域名') && result[1].ok && result[2].reason.includes('证书') &&
        result[3].reason==='超时','domain, TLS, fallback and timeout remain distinguishable');
      check(result[1].fallback && result[1].ms<1000,'QQ suggestions take over a stalled search before its native timeout');
      check(result[8].ok && result[8].label==='咪咕搜索' && result[9].ok && result[9].label==='Apple Music 目录' &&
        result[10].reason==='超时','public directories and Migu report independently');
      check(result[4].reason.includes('域名') && result[5].ok && result[6].reason.includes('域名') &&
        result[7].reason.includes('限制'),'chart and comment failures remain independent of search');
      faults=false;
      const restored=await E.checkConnectivity();
      check(restored.every(r=>r.ok && r.ms>=0),'connectivity checks do not blacklist failed hosts');
      check(!restored[1].fallback && log.filter(r=>r.path.includes('smartbox')).length===1,
        'a recovered QQ search does not need a second request');
      const allowed=({host,path,params})=>{
        if (host==='music.163.com' && path.endsWith('/playlist/detail'))
          return params.get('id')==='3778678' && params.get('n')==='1';
        if (host==='mobiles.kugou.com' && path==='/api/v3/rank/song')
          return params.get('rankid')==='8888' && params.get('pagesize')==='1';
        if (host==='music.163.com' && path==='/api/v1/resource/comments/R_SO_4_186016')
          return params.get('limit')==='1';
        if (host==='c.y.qq.com' && path==='/base/fcgi-bin/fcg_global_comment_h5.fcg')
          return params.get('topid')==='97773' && params.get('pagesize')==='1';
        if (host==='itunes.apple.com') return path==='/search' && params.get('term')==='test';
        if (host==='api.deezer.com') return path==='/search/track' && params.get('q')==='test';
        if (host==='c.musicapp.migu.cn' || host==='pd.musicapp.migu.cn')
          return path.endsWith('/content/search_all.do') && params.get('text')==='春天';
        return ['music.163.com','c.y.qq.com','mobiles.kugou.com','songsearch.kugou.com','www.kuwo.cn'].includes(host) &&
          /search|smartbox/i.test(path) && [...params.values()].includes('test');
      };
      const fixedQQ=({url,method,data,headers})=>url==='https://u.y.qq.com/cgi-bin/musicu.fcg' &&
        method==='POST' && headers['Content-Type']==='application/json' && JSON.stringify(data)===JSON.stringify({
          req_1:{module:'music.search.SearchCgiService',method:'DoSearchForQQMusicDesktop',
            param:{query:'test',page_num:1,num_per_page:1,search_type:0}}});
      check(log.filter(({req})=>fixedQQ(req)).length===2,'fixed QQ full catalogue check on both runs');
      check(log.every(({req,...probe})=>req.url.startsWith('https://') &&
        (fixedQQ(req) || req.method==='GET' && allowed(probe) && !req.data) && req.disableRedirects &&
        !Object.keys(req.headers).some(k=>/authorization|cookie/i.test(k))),'diagnostics send only fixed, public requests');
      const quick=(task,ms)=>Promise.race([task,new Promise(resolve=>setTimeout(()=>resolve(null),ms))]);
      const chart=await quick(E.fetchNetEasePlaylist('rank',100,true),2500);
      check(chart?.tracks?.[0]?.rank===2,'same-provider chart fallback preserves published rank');
      const taste=await quick(E.buildPersonalizedTop100(),2400);
      check(taste?.length===40 && taste[0].source==='kugou','independent recommendation catalogue survives a slow primary');
      const plaza=await quick(E.browseMobilePlaza(),1700);
      check(plaza?.length===16 && plaza[0].platform==='qq' && log.some(s=>s.host==='api.deezer.com' && s.path!=='/search/track'),
        'domestic playlist results must not wait for an unavailable provider');
    });
    console.log('PASS retry, import, alternate recording, tier evidence, fixed metadata diagnostics, TLS/DNS/timeout, direct charts and discovery');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
