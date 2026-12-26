// Run offline with playwright-core and Chrome. No music, lyrics or artwork requests.
const {chromium} = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function verify(browser, mobile) {
  const dir = path.resolve(__dirname, '..', mobile ? 'mobile/www' : 'attune/web');
  const page = await browser.newPage({serviceWorkers:'block', viewport:{width:mobile ? 390 : 1260, height:800}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.host !== 'offline.invalid') return route.abort();
    const rel = u.pathname.replace(/^\/(?:static\/)?/, '') || 'index.html';
    if (mobile && rel==='index.html') return route.fulfill({path:path.join(__dirname,'fixtures/compact-timeline.html')});
    const file = path.resolve(dir, rel);
    if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.abort();
    if (rel.endsWith('.js') && !['years.js','timeline.js'].includes(rel)) {
      return route.fulfill({body:'',contentType:'application/javascript'});
    }
    return route.fulfill({path:file});
  });
  await page.addInitScript(() => {
    const tracks = [{song_name:'宁夏',singers:'梁静茹'}];
    window.fetch = async () => Response.json({tracks});
    localStorage.setItem('attune_mob_store_v1',JSON.stringify({playlists:[{id:'favorites',tracks}]}));
  });
  await page.goto('https://offline.invalid/');
  const [rail, list, refresh, playAll] = mobile ?
    ['#yearRail','#yearTracks','#refreshYears','#playYear'] :
    ['#homeEraTabs','#homeEraList','#homeEraRefreshBtn','#eraPlayAll'];
  await page.evaluate((mobile) => {
    const deck = document.querySelector(mobile?'#yearDeck':'#homeEraCard');
    document.body.replaceChildren(deck);
    deck.hidden = false;
    deck.style.cssText = 'display:block;width:90vw;';
    document.body.style.cssText = 'display:block;height:100vh;overflow:auto';
    document.body.appendChild(document.createElement('div')).style.height='1400px';
    const image = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"/>');
    if (mobile) window.AttuneEngine = {
      searchKuwo:async () => window.AttuneYears[2004].map(([song_name,singers]) => ({song_name,singers,cover_url:image})),
      searchQQDirect:async () => []
    };
    window.AttuneTimeline.mount({mobile, artwork:()=>image,
      play:(tracks,i,y) => {
        window.last=[tracks.length,i,y];
        window.lastItem=tracks[i];
      }});
    window.outerWheels = 0;
    document.body.addEventListener('wheel',()=>window.outerWheels++);
  }, mobile);
  page.setDefaultTimeout(3000);
  const calendar = await page.locator(rail+' button').allTextContents();
  assert.ok(calendar.length>=28);
  assert.deepEqual(calendar,Array.from({length:calendar.length},(_,i)=>String(1998+i)));
  assert.equal(await page.locator(list+' .year-track').count(),100);
  assert.equal(await page.evaluate(()=>Object.values(window.AttuneYears).every(year=>
    year.length===100 && year.every(([t,a])=>t && a))),true);
  await page.waitForSelector(list+' img');
  const selected = () => page.locator(rail+' [aria-pressed=true]').innerText();
  assert.equal(await selected(),'2004');
  await page.hover(rail);
  await page.mouse.wheel(0,100);
  await page.waitForFunction(rail=>document.querySelector(rail+' [aria-pressed=true]').textContent==='2005',rail);
  await page.hover(list);
  await page.mouse.wheel(0,120);
  await page.waitForFunction(list=>document.querySelector(list).scrollLeft>0,list);
  assert.equal(await selected(),'2005');
  assert.equal(await page.evaluate(()=>window.outerWheels),0);
  await page.mouse.move(3,720);
  await page.mouse.wheel(0,120);
  await page.waitForFunction(()=>window.outerWheels===1);
  await page.locator(rail+' [aria-pressed=true]').press('ArrowLeft');
  assert.equal(await selected(),'2004');
  if (process.env.TIMELINE_PREVIEW) await page.waitForTimeout(420);
  if (process.env.TIMELINE_PREVIEW) await page.locator(mobile?'#yearDeck':'#homeEraCard').screenshot({path:process.env.TIMELINE_PREVIEW+'-'+mobile+'.png'});
  await page.click(refresh);
  await page.waitForFunction(list=>document.querySelector(list).scrollLeft>50,list);
  await page.click(playAll);
  assert.deepEqual(await page.evaluate(()=>window.last),[100,0,'2004']);
  await page.locator(list+' .year-track').nth(2).click();
  assert.deepEqual(await page.evaluate(()=>window.last),[100,2,'2004']);
  await page.click('#yearOpen');
  assert.equal(await page.locator('#chartRows button').count(),100);
  if (process.env.TIMELINE_PREVIEW) await page.waitForTimeout(420);
  if (process.env.TIMELINE_PREVIEW) await page.screenshot({path:process.env.TIMELINE_PREVIEW+'-chart-'+mobile+'.png'});
  await page.click('[data-mode=taste]');
  await page.waitForFunction(()=>document.querySelector('#chartRows strong').textContent==='宁夏');
  await page.click('[data-mode=rank]');
  assert.equal(await page.locator('#chartRows strong').first().innerText(),'七里香');
  await page.fill('#chartQuery','寧夏');
  assert.equal(await page.locator('#chartRows button').count(),1);
  await page.click('#chartRows button');
  assert.deepEqual(await page.evaluate(()=>window.last),[100,41,'2004']);
  await page.click('#yearOpen');
  await page.selectOption('#chartYear','2025');
  await page.fill('#chartQuery','第100名');
  assert.equal(await page.locator('#chartRows b').innerText(),'100');
  await page.click('#chartPlay');
  assert.deepEqual(await page.evaluate(()=>window.last),[100,0,'2025']);
  await page.click('#yearOpen');
  await page.fill('#chartQuery','TENBLANK');
  await page.press('#chartQuery','Enter');
  assert.equal(await page.evaluate(()=>window.lastItem.chartRank),100);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS timeline', mobile?'compact fixture':'desktop');
}
// Synthetic years and real browser image decoding. Every resource, including
// the tiny SVG sleeves, is fulfilled in memory or rejected by the harness.
async function adjacent(browser,mobile) {
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:mobile?390:1150,height:780}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if (url.href==='https://offline.invalid/') return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    if (url.host==='offline.invalid' && url.pathname.startsWith('/api/cover/lookup/'))
      return route.fulfill({contentType:'image/svg+xml',headers:{'cache-control':'no-store'},
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="6" height="6"><rect width="6" height="6" fill="teal"/></svg>'});
    errors.push('Unexpected request '+url.pathname);
    return route.abort();
  });
  await page.goto('https://offline.invalid/');
  const shared=path.resolve(__dirname,'../attune/web');
  const dir = mobile ? path.resolve(__dirname,'../mobile/www') : shared;
  const markup=fs.readFileSync(mobile ? path.join(__dirname,'fixtures/compact-timeline.html') : path.join(dir,'index.html'),'utf8');
  await page.addStyleTag({path:path.join(dir,'style.css')});
  if (!mobile) await page.addStyleTag({path:path.join(shared,'landing.css')});
  await page.addStyleTag({path:path.join(shared,'timeline.css')});
  await page.addScriptTag({path:path.join(shared,'timeline.js')});
  await page.evaluate(({mobile,markup})=>{
    const tpl=document.createElement('template');
    tpl.innerHTML=markup;
    const deck=tpl.content.querySelector(mobile?'#yearDeck':'#homeEraCard');
    deck.hidden=false;
    deck.style.cssText='display:block;width:90vw';
    document.body.style.display='block';
    const container=document.createElement('div');
    container.hidden=true;
    container.append(deck);document.body.append(container);
    const rail=document.querySelector(mobile?'#yearRail':'#homeEraTabs');
    const list=document.querySelector(mobile?'#yearTracks':'#homeEraList');
    const net=Object.assign(new EventTarget(),{saveData:true,type:'wifi',effectiveType:'4g'});
    Object.defineProperty(navigator,'connection',{value:net});
    const test=window.fixture={container,net,ready:false,requests:[],decoded:{},active:0,peak:0,unwanted:0,
      year:y=>[...rail.children].find(b=>b.textContent===String(y)).click(),
      first:()=>list.querySelector('.year-track img'),
      redraw:()=>net.dispatchEvent(new Event('change'))};
    window.AttuneYears={};
    for(let y=2002;y<=Math.max(2009,new Date().getFullYear()+1);y++)
      AttuneYears[y]=Array.from({length:100},(_,i)=>[y+'-'+(i+1),'Fixture']);
    const url=song=>'/api/cover/lookup/'+song;
    window.AttuneEngine={searchQQDirect:async key=>{
      const song_name=key.split(' ')[0];
      return [{song_name,singers:'Fixture',cover_url:location.origin+url(song_name)}];
    }};
    const Native=window.Image;
    window.Image=class extends Native {
      async decode(){
        const song=this.src.split('/').pop();
        test.requests.push(song);
        test.peak=Math.max(++test.active,test.peak);
        try {
          await super.decode();
          test.decoded[song]=this;
        } finally { test.active--; }
      }
    };
    const unexpected=()=>{test.unwanted++;};
    const bg=AttuneTimeline.prefetcher({mobile,ready:()=>test.ready,lyrics:unexpected,comments:unexpected});
    AttuneTimeline.mount({mobile,artwork:t=>url(t.song_name),prefetch:bg.schedule,play:unexpected});
  },{mobile,markup});
  await page.waitForTimeout(950);
  assert.deepEqual(await page.evaluate(()=>fixture.requests),[],'hidden mount');
  await page.evaluate(()=>{fixture.ready=true;fixture.container.hidden=false;});
  await page.waitForFunction(()=>fixture.first() && !fixture.active);
  await page.waitForTimeout(950);
  assert.ok(await page.evaluate(()=>fixture.requests.every(x=>x.startsWith('2004-'))),'save-data');
  await page.evaluate(()=>{fixture.net.saveData=false;fixture.ready=false;fixture.redraw();});
  await page.waitForTimeout(950);
  assert.ok(await page.evaluate(()=>fixture.requests.every(x=>x.startsWith('2004-'))),'player buffering');
  await page.evaluate(()=>{fixture.peak=0;fixture.ready=true;fixture.redraw();});
  await page.waitForFunction(()=>fixture.decoded['2005-1'] && fixture.decoded['2003-1']);
  assert.equal(await page.evaluate(()=>fixture.peak),1,'one background image at a time');
  assert.ok(await page.evaluate(()=>{
    fixture.year(2005);
    return fixture.first()===fixture.decoded['2005-1'];
  }),'cached album node reused synchronously');
  await page.evaluate(()=>{fixture.requests=[];fixture.year(2006);fixture.year(2003);fixture.year(2007);});
  await page.waitForFunction(()=>fixture.decoded['2008-1'] && fixture.decoded['2006-1']);
  await page.evaluate(()=>{fixture.net.type='cellular';fixture.redraw();});
  const calls=await page.evaluate(()=>fixture.requests);
  assert.ok(calls.every(x=>/^200[678]-/.test(x)),'rapid year changes discard stale work');
  await page.waitForTimeout(750);
  assert.deepEqual(await page.evaluate(()=>fixture.requests),calls,'metered network stops remaining jobs');
  assert.equal(await page.evaluate(()=>fixture.unwanted),0,'no lyrics, comments, playback');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS adjacent covers',mobile?'compact fixture':'desktop');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
  try {
    for (const mobile of [false,true]) await verify(browser,mobile);
    await Promise.all([false,true].map(mobile=>adjacent(browser,mobile)));
  }
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
