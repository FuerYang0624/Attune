// All inputs stay local. Real Chromium video/canvas playback from a synthetic
// camera, actual bundled QR decoding and a stub for the LAN sync destination.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
const path=require('node:path');

async function install() {
  E.discoverLanDesktops=async()=>({hosts:[]});
  window.synced=[];
  connectAndSyncLanHost=async url=>synced.push(url);
  Object.defineProperty(window,'BarcodeDetector',{value:undefined});
  window.camera={};
  Object.defineProperty(navigator,'mediaDevices',{value:camera});
  const frame=document.createElement('canvas');
  frame.width=1200;frame.height=680;
  const ctx=frame.getContext('2d');
  ctx.fillStyle='#37484b';ctx.fillRect(0,0,1200,680);
  window.testFeed=(url='')=>{
    if (url) {
      const qr=qrcode(0,'M');
      qr.addData(url);qr.make();
      const n=qr.getModuleCount(),size=10;
      const x0=(frame.width-n*size)/2,y0=(frame.height-n*size)/2;
      ctx.fillStyle='#fff';ctx.fillRect(x0-50,y0-50,n*size+100,n*size+100);
      ctx.fillStyle='#000';
      for(let y=0;y<n;y++) for(let x=0;x<n;x++) if (qr.isDark(y,x)) ctx.fillRect(x0+x*size,y0+y*size,size,size);
    }
    return frame;
  };
  window.feed=()=>{
    const stream=frame.captureStream(20);
    const timer=setInterval(()=>{
      if (!stream.active) clearInterval(timer);
      else ctx.fillRect(0,0,1,1);
    },50);
    return stream;
  };
  window.state=()=>$('#qrScanOverlay').dataset.state;
  window.request=()=>new Promise(resolve=>{window.allow=resolve});
  const closed=()=>$('#qrScanOverlay').hidden;
  check(closed(),'initial state');
  camera.getUserMedia=request;
  const waiting=openQrScanner();
  check(state()==='opening' && $('#qrPreview').hidden && getComputedStyle($('#qrVideo')).opacity==='0','no placeholder video');
  closeQrScanner();
  const stale=feed();
  allow(stale);
  await waiting;
  check(closed() && !stale.active,'release delayed camera on close');
  camera.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError')};
  await openQrScanner();
  check(state()==='error' && !$('#qrRetryBtn').hidden && $('#qrStatusTitle').textContent.includes('权限'),'denied has recovery');
}

async function exercise() {
  const wait=async fn=>{
    for(let i=0;i<200;i++) {if(fn()) return;await flush()}
    throw new Error('Timed out waiting for '+String(fn)+' at '+state());
  };
  E.discoverLanDesktops=async()=>({hosts:[{hostname:'家里的 Mac',baseUrl:'http://192.168.1.8:5050',shortCode:'1.8'}]});
  await findQrComputers();
  check(synced.length===0 && !$('#qrRadarHits').hidden,'discovery awaits explicit selection');
  $('#qrRadarHits button').click();
  check(synced.pop()==='http://192.168.1.8:5050','select LAN host');
  camera.getUserMedia=undefined;
  await openQrScanner();
  check(state()==='error' && $('#qrStatusTitle').textContent==='相机不可用','missing camera');
  $('#qrGoSyncPageBtn').click();
  check(document.activeElement===$('#lanUrlInp') && $('#qrScanOverlay').hidden,'manual code entry focused');
  E.discoverLanDesktops=async()=>({hosts:[]});
  camera.getUserMedia=async opts=>{check(!opts.audio,'no microphone');return feed()};
  await openQrScanner();
  await wait(()=>state()==='live');
  const stream=qrStream, preview=$('#qrPreview');
  check(preview.width===960 && preview.height===544 && !preview.hidden,'camera downscaled with original aspect ratio');
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
  check(!stream.active && !qrStream && preview.hidden && preview.width===1 && state()==='paused','background releases camera and preview');
  delete document.hidden;
  $('#qrRetryBtn').click();
  await wait(()=>state()==='live');
  qrStream.getVideoTracks()[0].dispatchEvent(new Event('ended'));
  check(state()==='error' && !qrStream,'camera removal');
  // A gallery file passes through image.decode() and the bundled jsQR, not a mock detector.
  async function pick(url) {
    const file=await new Promise(done=>testFeed(url).toBlob(blob=>done(new File([blob],'code.png',{type:'image/png'}))));
    const d=new DataTransfer();d.items.add(file);
    $('#qrImageInput').files=d.files;
    $('#qrImageInput').dispatchEvent(new Event('change'));
  }
  await pick('https://public.invalid/');
  await wait(()=>state()==='error');
  check(!synced.length && !$('#qrScanOverlay').hidden,'reject non-LAN QR');
  await pick('http://192.168.1.9:5050/?pair=1');
  await wait(()=>$('#qrScanOverlay').hidden);
  check(synced.pop()==='http://192.168.1.9:5050','album QR decoded locally');
  await openQrScanner();
  await wait(()=>$('#qrScanOverlay').hidden && !qrStream);
  check(synced.pop()==='http://192.168.1.9:5050','live QR decoded and camera released');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--mute-audio']});
  try {
    const p=await launchApp(b,'mobile/www');
    await p.addScriptTag({path:path.resolve(__dirname,'../attune/web/vendor/qrcode.js')});
    await p.evaluate(install);
    for(const [width,height] of [[393,852],[320,568],[360,640],[568,320],[844,390]]) {
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{
        const rect=sel=>$(sel).getBoundingClientRect();
        const stage=rect('.qr-stage');
        for(const selector of ['.qr-frame','#qrRetryBtn','#qrStatusTitle','#qrStatusTip']) {
          const r=rect(selector);
          check(r.top>=stage.top && r.bottom<=stage.bottom+.5,selector+' clipped at '+innerWidth);
        }
        check(rect('#qrRadarBtn').right<=rect('#qrGoSyncPageBtn').left && rect('#qrRadarNote').bottom<=innerHeight,'footer fit');
      });
    }
    await p.evaluate(exercise);
    console.log('PASS camera start, delayed permission, denial, recovery, background release, LAN, manual entry and live/album decoding at five sizes');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
