// All transports are in-process fixtures. No account, music file or desktop relay.
const {chromium,webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function exercise() {
  const name='校准音频',artist='校准员';
  const requests=[],probes=[];
  const ok=data=>({status:200,data});
  const ids=[2255,2256,2257];
  const access=()=>({songId:729,typeEname:'yc',songName:name,singer:artist,duration:210});
  const urls=['https://a.5sing.kugou.com/clip.mp3','https://full.5sing.kugou.com/file.flac?session=test'];
  let scenario='five';
  window.Capacitor={Plugins:{
    CapacitorHttp:{async request({url,headers,disableRedirects}) {
      const u=new URL(url);
      requests.push(u.host);
      if (u.host==='search.5sing.kugou.com' && scenario==='five')
        return ok({list:[access(),{...access(),songId:728,songName:'试听',isPreview:true}]});
      if (u.host==='mobileapi.5sing.kugou.com') {
        check(u.searchParams.get('songtype')==='yc' && u.searchParams.get('songid')==='729' &&
          disableRedirects && !headers.Authorization,'5SING identity and isolation');
        return ok({data:{songId:729,squrl:'https://kugou.com.mirror.invalid/bad.mp3',hqurl:urls[0],hqurl_backup:urls[1]}});
      }
      if (u.host==='www.ximalaya.com' && scenario==='xm') return ok({data:{result:{response:{docs:[
        {id:58,title:name,nickname:artist,duration:210,is_paid:false},
        {id:59,title:'付费',nickname:artist,duration:210,is_paid:true}
      ]}}}});
      if (u.host==='m.ximalaya.com') return ok({ret:0,trackId:58,play_path_64:'https://audio.xmcdn.com/open.m4a'});
      if (u.host==='music-api.gdstudio.xyz' && u.searchParams.get('types')==='search' && scenario==='reference') {
        return ok(ids.map(id=>({id,name,artist:[artist],source:'netease',url:'https://invalid.local/not-trusted'})));
      }
      if (u.pathname==='/api/v3/song/detail') return ok({songs:ids.map((id,i)=>({
        id,name,ar:[{name:i===1?'翻唱者':artist}],dt:i===2?30000:210000,
      }))});
      return {status:404,data:{}};
    }},
    AttuneNative:{async probeAudioUrl({url}) {
      probes.push(url);
      if (url===urls[0]) return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:1200000};
      if (url===urls[1]) return {ok:true,codec:'flac',bitDepth:24,sampleRate:96000,frames:210*96000};
      if (new URL(url).hostname==='audio.xmcdn.com' || new URL(url).searchParams.get('id')?.startsWith('2255.'))
        return {ok:true,codec:'mp3',bitrateKbps:320,totalBytes:8400000};
      throw Error('unexpected media probe');
    }}
  }};
  const foreign={_syncTitle:true,song_name:name,singers:artist,duration_sec:30,
    source:'soda',sodaId:'8877',token:'desktop',url:'http://192.168.1.21/bad',_alts:[access()]};
  const play=async(t=foreign,options={})=>E.resolvePlayable(t,{quality:'hires',...options});
  const result=await play();
  check(result.quality==='hires' && result.recording.source==='fivesing' &&
    probes.join()===urls.join(),'independent backup, reject partial and invalid CDN '+probes);
  check(!JSON.stringify(result.recording).includes('session='),'keep media grant in memory');
  E.resetPhoneSearch();scenario='xm';
  const xm=await E.unifiedSearch(name,'ximalaya');
  check(xm[1].catalog_only && xm[0].ximalayaId==='58','no granted paid recording');
  check((await play(foreign,{quality:'high'})).recording.source==='ximalaya','independent publisher offer');
  E.resetPhoneSearch();scenario='reference';
  const fresh=await play(foreign,{quality:'high'});
  check(fresh.recording.neteaseId==='2255' && requests.includes('music.163.com'),'directory corroborated');
  const rows=await E.unifiedSearch(name,'gdstudio');
  check(rows.some(r=>r.neteaseId==='2255') && !JSON.stringify(rows).includes('invalid.local') &&
    !JSON.stringify(rows).includes('netease:2256') && !JSON.stringify(rows).includes('netease:2257'),
    'do not adopt an unrelated artist, a preview or untrusted URL');
  check(!requests.some(host=>/^(localhost|127\.|192\.|10\.)/.test(host)) &&
    !probes.some(url=>/192\.|invalid/.test(url)),'no dependency on LAN or transferred addresses');
}
(async()=>{
  for(const type of [chromium,webkit]) {
    const browser=await type.launch(type===chromium ? {channel:'chrome',args:['--disable-background-networking']} : {});
    try {
      const page=await launchApp(browser,'mobile/www');
      await page.evaluate(exercise);
      console.log('PASS',type.name(),'cold synced offers, 5SING quality, Ximalaya, verified catalogue references');
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
