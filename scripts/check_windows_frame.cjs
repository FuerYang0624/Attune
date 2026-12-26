// Local WebView2 contract and layout. No remote media or native user profile.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

async function attach() {
  window.calls = [];
  window.pywebview = {api:{attune_frame:async command => {
    calls.push(command);
    return {maximized:!!window.zoomed};
  }}};
  window.dispatchEvent(new Event('pywebviewready'));
  window.dispatchEvent(new Event('pywebviewready'));
}
async function test() {
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const p = await launchApp(browser,'attune/web');
    p.setDefaultTimeout(4000);
    assert.equal(await p.locator('#windowControls').count(),0,'browser and other hosts');
    await p.evaluate(attach);
    await p.waitForSelector('#windowControls');
    assert.deepEqual(await p.evaluate(()=>calls),['attach']);
    for (const width of [960,1240,1920]) {
      await p.setViewportSize({width,height:width===960 ? 640 : 790});
      for (const dock of [null,'lyrics','comments','both','queue']) {
        await p.evaluate(dock=>{
          setDock(false);
          if (dock) setDock(true,dock);
          $('#stageNavCrumb').textContent = '很长的面包屑'.repeat(48);
          const buttons = [...document.querySelectorAll('#windowControls button')];
          for (const button of buttons) {
            const r = button.getBoundingClientRect();
            check(document.elementFromPoint(r.x+12,r.y+18)===button,'window action is usable');
          }
          const r = buttons[0].getBoundingClientRect();
          if (dock) {
            for (const panel of $$('.dock-col.open')) {
              check(panel.getBoundingClientRect().top>r.bottom,'panel header collision');
            }
          } else {
            check($('#stageNavCrumb').getBoundingClientRect().right<r.left,'long title');
          }
        },dock);
      }
    }
    await p.evaluate(()=>{
      $('#immersiveOverlay').hidden=false;
      check($('#immMoreBtn').getBoundingClientRect().right <
        $('#windowControls button').getBoundingClientRect().left,'immersive actions');
      $('#immersiveOverlay').hidden=true;
      setDock(false);
      calls.length = 0;
    });
    await p.mouse.dblclick(490,20);
    await p.mouse.click(490,20,{button:'right'});
    await p.mouse.move(490,20);
    await p.mouse.down();
    await p.mouse.move(520,23,{steps:5});
    await p.mouse.up();
    await p.mouse.click(2,2);
    await p.mouse.click(502,2);
    await p.mouse.click(1918,2);
    for (const action of ['minimize','toggle','close']) await p.click('#windowControls [data-action='+action+']');
    assert.deepEqual(await p.evaluate(()=>calls.filter(c=>c!=='state')),
      ['toggle','menu','move','left','top','right','minimize','toggle','close']);
    await p.evaluate(()=>window.zoomed=true);
    await p.setViewportSize({width:1470,height:810});
    await p.waitForSelector('#windowControls button[aria-label=还原]');
    assert.ok(await p.locator('#windowTopEdge').isHidden());
    await p.evaluate(()=>{
      $('#eqModal').hidden=false;
      check($('#eqModal').contains(document.elementFromPoint(innerWidth-30,19)),'modal takes priority');
    });
    const prefs = await launchApp(browser,'attune/web');
    await prefs.setViewportSize({width:670,height:485});
    await prefs.goto('https://offline.invalid/static/preferences.html');
    await prefs.evaluate(attach);
    const header = await p.locator('#prefsHandle').evaluate(el=>el.outerHTML);
    await prefs.evaluate(html=>{
      document.getElementById('prefsWindow').innerHTML=html;
      const button = document.getElementById('prefsPeek');
      check(button.getBoundingClientRect().right <
        document.querySelector('#windowControls button').getBoundingClientRect().left,'preferences actions');
    },header);
    await prefs.mouse.dblclick(60,30);
    assert.ok(await prefs.evaluate(()=>calls.includes('toggle')));
    console.log('PASS Windows title controls, resize, dock, immersive mode, dialogs and separate preferences');
  } finally {await browser.close();}
}
test().catch(err=>{console.error(err);process.exitCode=1});
