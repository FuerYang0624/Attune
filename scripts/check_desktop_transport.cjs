// Simulate a buffered/broken Windows SSE response and a browser reload.
const { chromium, webkit } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');

async function transport() {
  let current,requests=[],end=0,errors=0,hits=[],respond;
  window.EventSource=class extends EventTarget {
    constructor(){super();current=this;}
    close(){this.stopped=true;}
    emit(row){this.dispatchEvent(new MessageEvent('result',{data:row}));}
  };
  const begin=()=>{
    const session=catalogueConnection('/api/search','试音',['QQMusicClient'],row=>hits.push(row),
      ()=>{end++;session.close();},()=>{errors++;session.close();});
    return session;
  };
  window.fetch=async(url,init)=>{
    const body=JSON.parse(init.body);
    check(url==='/api/search/mobile' && init.method==='POST','phone-compatible query');
    requests.push(body);
    if (body.session) return Response.json({ok:true,done:true,rows:[{song_name:'b',ref:'1234567890abcdef'}]});
    return Response.json({ok:true,done:false,rows:[{song_name:'a'}],session:'1'.repeat(32),cursor:1});
  };
  begin();
  current.emit('#broken');
  current.onerror();current.onerror();
  await flush();
  check(end===1 && requests.length===2 && hits.length===2 && !errors,'recover once, follow cursor');
  check(requests[0].q==='试音' && requests[0].sources[0]==='QQMusicClient' && requests[1].cursor===1,'same scope');
  check(hits[0].needs_resolve && !hits[1].needs_resolve && hits[1].token==='1234567890abcdef','resolution mode follows registry');
  begin();current.emit(JSON.stringify({song_name:'original'}));current.onerror();
  check(end===2 && requests.length===2 && hits.length===3,'keep usable results');
  window.fetch=()=>new Promise(resolve=>{respond=resolve;});
  const old=begin();current.onerror();old.close();
  respond(Response.json({ok:true,rows:[{song_name:'late'}]}));await flush();
  check(end===2 && !errors && hits.length===3,'late rows cannot replace newer results');
  window.fetch=async()=>new Response('unavailable',{status:503});
  begin();current.onerror();await flush();
  check(end===2 && errors===1,'surface error after both transports fail');
}

async function lifetime(browser){
  const page=await browser.newPage();
  try {
    const token='c'.repeat(32);
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><head></head><body></body>'}));
    await page.goto('http://127.0.0.1:12340/#attune-window='+token);
    await page.evaluate(()=>{
      window.signals=[];
      window.fetch=async(url,{body,keepalive})=>{signals.push({url,...JSON.parse(body),keepalive});return new Response();};
    });
    const js=fs.readFileSync(path.resolve(__dirname,'../attune/web/browser-session.js'),'utf8');
    await page.addScriptTag({content:js});
    const signals=await page.evaluate(()=>{
      window.dispatchEvent(new Event('pagehide'));
      window.dispatchEvent(new Event('pageshow'));
      return window.signals;
    });
    assert.deepEqual(signals.map(v=>v.close),[false,true,false]);
    assert.ok(signals.every(v=>v.token===token && v.url==='/api/browser-session' && v.keepalive));
  } finally { await page.close(); }
}
(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    try {
      const p=await launchApp(browser,'attune/web');
      await p.evaluate(transport);
      await lifetime(browser);
      console.log('PASS',engine.name(),'search recovery and browser lifetime');
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
