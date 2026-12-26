// Offline browser regression. Run with playwright-core and Chrome.
const { chromium } = require('playwright-core');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');

async function check() {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:780},serviceWorkers:'block'});
    const errors=[],requests=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    const host='https://gallery.invalid/';
    const studio='https://raw.githubusercontent.com/brevityA/CoreBuildsApps/main/Wallpapers/';
    await page.route('**/*',async route=>{
      const url=route.request().url();
      if (url===host) return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8">
        <link rel="stylesheet" href="/gallery.css">
        <body><script>window.attuneGalleryFixture=[[],[]];</script>
        <script src="/photo_keywords.js"></script><script src="/gallery.js"></script>`});
      if (['gallery.js','photo_keywords.js','gallery.css'].some(file=>url===host+file)) {
        return route.fulfill({contentType:url.endsWith('.css')?'text/css':'text/javascript',
          body:readFileSync(resolve(__dirname,'../attune/web',url.slice(host.length)))});
      }
      if (route.request().resourceType()==='image') return route.abort();
      requests.push(url);
      const reply=data=>route.fulfill({headers:{'access-control-allow-origin':'*'},json:data});
      if (url.startsWith(host+'api/gallery/wallhaven?')) return reply({data:[],meta:{}});
      if (url.includes('bing.npanuhin.me')) return reply([
        {title:'雪山',date:'2026-03-01',bing_url:'https://bing.com/th?id=OHR.Snow_ZH-CN0123_UHD.jpg'},
        {date:'2026-03-02',bing_url:'https://invalid.example/unsafe.jpg'}
      ]);
      if (url===studio+'manifest.json') return route.abort();
      if (url.startsWith('https://cdn.jsdelivr.net/') && url.endsWith('/manifest.json')) {
        const wallpapers = Array.from({length:35},(_,i)=>({
          name:(i+1)+' Space',series:'series-9-deep-space',resolution:'3840x2160',
          url:studio+'series-9-deep-space/corebuilds-'+i+'-space.png',
          thumb:studio+'thumbs/corebuilds-'+i+'-space.jpg'
        }));
        wallpapers.push({...wallpapers[0],url:'https://invalid.example/unsafe.png'});
        return reply({wallpapers});
      }
      return route.abort();
    });
    await page.goto(host);
    await page.evaluate(()=>window.AttuneGallery.open());
    await page.click('[data-tab=net]');
    const ready=()=>page.waitForFunction(()=>!document.querySelector('.ag-info').textContent.includes('正在'));
    await ready();
    const cards=page.locator('.ag-view');
    assert.equal(await page.locator('.ag-tags button').count(),0);
    assert.doesNotMatch(await page.locator('.ag input').getAttribute('placeholder'),/钢铁侠|Spider/i);
    await page.selectOption('[data-provider]','studio');await ready();
    assert.equal(await cards.count(),16);
    const first=await cards.first().elementHandle();
    await page.locator('.ag-scroll').hover();
    await page.mouse.wheel(0,5500);
    await page.waitForFunction(()=>document.querySelectorAll('.ag-view').length===32);
    assert.ok(await first.evaluate(node=>node===document.querySelector('.ag-view')));
    await page.click('.ag-more');await ready();
    assert.equal(await cards.count(),35);
    assert.ok(await page.isHidden('.ag-more'));
    await page.selectOption('[data-provider]','bing');await ready();
    await page.fill('.ag input','snowy mountains');await page.press('.ag input','Enter');await ready();
    assert.equal(await cards.count(),1);
    await page.click('.ag-star');
    await page.fill('.ag input','');await page.press('.ag input','Enter');await ready();
    await page.selectOption('[data-provider]','plasma');await ready();
    await page.selectOption('.ag form select','tall');await ready();
    assert.ok(await cards.count()>0);
    assert.ok((await cards.locator('small').allTextContents()).every(t=>{
      const [w,h]=t.match(/\d+/g).map(Number);return h>w;
    }));
    await page.setViewportSize({width:320,height:640});
    assert.ok(await page.locator('.ag form').evaluate(node=>node.scrollWidth<=node.clientWidth));
    await page.selectOption('.ag form select','all');await ready();
    await page.click('[data-tab=stars]');
    assert.equal(await cards.count(),1);
    assert.ok(!requests.some(u=>u.includes('invalid.example')||u.includes('snowy')));
    assert.deepEqual(errors,[]);
    console.log('Gallery sources, mirror, validation, scroll, pagination, favorites and mobile layout passed.');
  } finally { await browser.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1;});
