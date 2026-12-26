// Offline chart rollover checks using only synthetic titles and a mock Hit FM page.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function mount({mobile,offline}) {
  const last = Number(Object.keys(AttuneYears).at(-1));
  window.test = {year:last+1, state:'pending', calls:0, played:false};
  Date.now = () => Date.UTC(test.year-1,11,31,16,1); // Jan 1 in Taipei
  Object.defineProperty(navigator,'onLine',{get:()=>!offline});
  const chart = year => Array.from({length:100},(_,i)=>['Unit & '+year+' '+i,'Test '+i]);
  function fixture(year) {
    test.calls++;
    return test.state==='duplicate' ? AttuneYears[last].map(([t,a])=>[t,a]) : chart(year);
  }
  window.fetch = async url => {
    if (mobile || !/^\/api\/annual-chart\/\d{4}$/.test(url)) throw Error('unexpected request');
    const year = Number(url.slice(-4));
    const songs = fixture(year);
    if (test.state==='pending') return Response.json({year,state:'pending'});
    if (test.state==='invalid') songs.pop();
    return Response.json({year,state:'published',songs});
  };
  window.Capacitor = {Plugins:{CapacitorHttp:{async request({url}) {
    const u = new URL(url);
    if (!mobile || u.origin!=='https://www.hitoradio.com' || u.pathname!=='/newweb/chart_2.php') throw Error('unexpected endpoint');
    const year = Number(u.searchParams.get('ch_year'));
    const start = u.searchParams.has('pageNum_rsList') ? 50 : 0;
    const songs = fixture(year);
    const pending = test.state==='pending';
    const options = pending ? '<option value="'+last+'"></option>' : '<option value="'+year+'" selected></option>';
    const rows = pending ? '' : songs.slice(start,start+50).map(([t,a],i) =>
      '<tr><td>'+(test.state==='invalid' && start ? i+1 : i+start+1)+'</td><td>'+
      t.replaceAll('&','&amp;')+'</td><td>Album</td><td>'+a+'</td></tr>').join('');
    return {status:200,data:'<select name="ch_year">'+options+'</select><table class="top100">'+rows+'</table>'};
  }}}};
  window.AttuneEngine = {searchKuwo:async()=>[], searchQQDirect:async()=>[]};
  AttuneTimeline.mount({mobile, play:()=>{test.played=true;}, artwork:()=>''});
}

async function verify(browser,mobile) {
  const dir = path.resolve(__dirname,'..',mobile?'mobile/www':'attune/web');
  const page = await browser.newPage({serviceWorkers:'block',viewport:{width:mobile?390:1100,height:800}});
  const html = fs.readFileSync(mobile ? path.join(__dirname,'fixtures/compact-timeline.html') : path.join(dir,'index.html'),'utf8');
  const start = html.indexOf(mobile?'<section id="yearDeck"':'<section id="homeEraCard"');
  assert.ok(start>=0);
  const body = html.slice(start,html.indexOf('</section>',start)+10);
  await page.route('**/*',route=>route.request().url()==='https://offline.invalid/' ?
    route.fulfill({contentType:'text/html;charset=utf-8', body}) : route.abort());
  const setup = async offline => {
    await page.goto('https://offline.invalid/');
    await page.addScriptTag({path:path.join(dir,'years.js')});
    await page.addScriptTag({path:path.join(dir,'timeline.js')});
    await page.evaluate(mount,{mobile,offline});
    await page.evaluate(()=>document.getElementById('yearOpen').click());
  };
  const status = text => page.waitForFunction(t=>document.getElementById('chartUpdate').textContent.includes(t),text,{timeout:2500});
  const retry = state => page.evaluate(value=>{
    test.state=value;
    return document.getElementById('chartUpdate').onclick();
  },state);
  await setup(false);
  const year = await page.evaluate(()=>test.year);
  await status('尚未发布');
  assert.equal(await page.evaluate(()=>test.calls),1);
  for (const state of ['invalid','duplicate']) {
    await retry(state);
    await status('重试更新');
    assert.equal(await page.evaluate(()=>!!AttuneYears[test.year]),false);
  }
  await page.fill('#chartQuery','第 17 名');
  await retry('published');
  await status('查看最新年榜');
  assert.equal(await page.inputValue('#chartYear'),'2004');
  assert.equal(await page.locator('#chartRows b').innerText(),'17');
  assert.deepEqual(await page.evaluate(()=>AttuneYears[test.year][50]),['Unit & '+year+' 50','Test 50']);
  await page.evaluate(()=>document.getElementById('chartUpdate').click());
  assert.equal(await page.inputValue('#chartYear'),String(year));
  assert.equal(await page.locator('#chartRows button').count(),100);
  assert.equal(await page.evaluate(()=>test.played),false);
  await page.evaluate(()=>{ test.year++; document.dispatchEvent(new Event('visibilitychange')); });
  await status(String(year+1));
  assert.equal(await page.inputValue('#chartYear'),String(year));
  assert.equal(await page.evaluate(()=>AttuneYears[test.year].length),100);
  await setup(true);
  assert.equal(await page.inputValue('#chartYear'),String(year));
  assert.equal(await page.evaluate(()=>test.calls),0);
  assert.equal(await page.evaluate(()=>AttuneYears[test.year].length),100);
  console.log('PASS',mobile?'compact fixture':'desktop','unpublished, invalid, duplicate, rollover, offline and selection retention');
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try { await verify(browser,false); await verify(browser,true); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
