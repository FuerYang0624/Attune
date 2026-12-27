// All external WebView requests are blocked. The native bridge returns a
// packaged image, synthetic catalogue data, or an intentional failure.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
const fs=require('node:fs');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.route('https://p1.music.126.net/stall.jpg*',()=>{}); // leave this WebView request pending
    const fixture=fs.readFileSync(path.join(__dirname,'../mobile/www/icons/attune_moon_lime.png'),'base64');
    await page.evaluate(async data=>{
      const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const wait=async (test,reason)=>{
        for (let i=0;i<150;i++) { if (test()) return; await pause(20); }
        check(false,reason);
      };
      const thumb='//p1.music.126.net/album.jpg?param=300y300';
      const signed='https://p1.music.126.net/a?signature=abc';
      check(coverVariant(thumb,180)==='https://p1.music.126.net/album.jpg?param=180y180','legacy cached thumbnail');
      check(coverVariant(signed,180)===signed && !coverMirror(signed),'signed URLs untouched');
      check(coverMirror(coverVariant(thumb,180)).startsWith('https://p2.music.126.net/'),'alternate image host');
      const calls=[], batches=[];
      let active=0,peak=0,fail=false;
      window.Capacitor={Plugins:{CapacitorHttp:{async request(req) {
        const url=new URL(req.url);
        if (url.pathname==='/api/v3/song/detail') {
          const ids=JSON.parse(url.searchParams.get('c'));
          batches.push(ids);
          return {status:200,data:{songs:ids.map(({id})=>({id,album:{picUrl:'http://p1.music.126.net/id'+id+'.jpg'}}))}};
        }
        calls.push(req);
        peak=Math.max(peak,++active);
        await pause(35);
        active--;
        if (fail) return {status:403,data:'<html>denied</html>'};
        return {status:200,data};
      }}}};
      E.buildPersonalizedTop100=async()=>Array.from({length:9},(_,i)=>({
        source:'netease_chart',song_name:'T'+i,singers:'Test',neteaseId:String(i+1),
        cover_url:i===2 || i===4 ? '' : i<2 ? thumb : '//p1.music.126.net/art'+i+'.jpg',
      }));
      switchTab('discover');
      await showChart();
      const loaded=img=>img.complete && img.naturalWidth>0 && img.src.startsWith('data:image/png');
      const rows=()=>$$('#discoveryPicks img,#chartList .t-cov img');
      await wait(()=>rows().length===9 && rows().every(loaded),'all hero and list thumbnails recover');
      check(peak<=3 && batches.length===1 && batches[0].length===2,'bounded bridge and batched metadata repair');
      check(calls.length===8 && calls.every(req=>req.disableRedirects && req.responseType==='arraybuffer' &&
        req.headers.Referer==='https://music.163.com/' && req.url.startsWith('https://p1.music.126.net/')),
        'deduplication, HTTPS, CDN headers and no redirects');
      check(!await nativeCover('https://untrusted.invalid/test.jpg') && calls.length===8,'no arbitrary native URLs');
      renderChartTracks(chartCache.taste);
      await wait(()=>rows().every(loaded),'reuse image cache');
      check(calls.length===8,'no repeat bridge calls');
      check((await nativeCover('https://imge.kugou.com/album.jpg')).startsWith('data:image/png') &&
        calls.at(-1).headers.Referer==='https://www.kugou.com/','backup catalogue image host');
      const cover=document.createElement('img');
      document.body.append(cover);
      fail=true;
      setMobArtwork(cover,'https://y.gtimg.cn/music/photo_new/T002R300x300M000album.jpg');
      await wait(()=>cover.hasAttribute('data-app-icon'),'temporary outage uses placeholder');
      fail=false;
      window.dispatchEvent(new Event('online'));
      await wait(()=>loaded(cover),'network restoration recovers the original image');
      setMobArtwork(cover,'https://p1.music.126.net/stale.jpg');
      await wait(()=>active===1,'late artwork transfer in progress');
      setMobArtwork(cover,'./icons/attune_moon_lime.png');
      await pause(100);
      check(cover.src.endsWith('attune_moon_lime.png'),'old artwork cannot overwrite a new selection');
      cover.style.cssText='position:fixed;left:10px;top:10px;width:50px;height:50px';
      setMobArtwork(cover,'https://p1.music.126.net/stall.jpg');
      await wait(()=>loaded(cover),'visible stalled image recovers without waiting for onerror');
      const lookup=[];
      Capacitor.Plugins.CapacitorHttp.request=async req=>{
        const u=new URL(req.url);
        lookup.push(u.host);
        if (u.host==='mobiles.kugou.com') return {status:200,data:{data:{
          albumid:57,imgurl:'http://imge.kugou.com/{size}/57.jpg'
        }}};
        if (u.host==='www.kuwo.cn') return {status:200,data:{abslist:[4,8].map(id=>({
          MUSICRID:'MUSIC_'+id,SONGNAME:'Demo',ARTIST:'Lab',web_albumpic_short:'120/'+id+'.jpg'
        }))}};
        throw Error('Unexpected image endpoint');
      };
      const kg={source:'kugou',kugouAlbumId:'57'};
      const kw={source:'kuwo',rid:'8',song_name:'Demo',singers:'Lab'};
      check((await E.catalogueCover(kg))==='https://imge.kugou.com/300/57.jpg','album-sized cover');
      check(!(await E.catalogueCover({...kg,kugouAlbumId:'62'})),'reject mismatched album');
      check((await E.catalogueCover(kw)).endsWith('/500/8.jpg'),'match track ID, not first result');
      check(!(await E.catalogueCover({...kw,_syncTitle:true})) && !(await E.catalogueCover({...kw,localUri:'file:x'}))
        && lookup.length===3,'no artwork query on private titles');
    },fixture);
    console.log('PASS mobile artwork, native fallback, batching, caching, reconnect and stale response isolation');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
