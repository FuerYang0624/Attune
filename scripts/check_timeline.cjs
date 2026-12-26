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
  console.log('PASS timeline', mobile?'mobile':'desktop');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
  try { for (const mobile of [false,true]) await verify(browser,mobile); }
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
