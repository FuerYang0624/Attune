// Check the titlebar / sidebar seam and the draggable hit area at different scales.
const {chromium,webkit}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function measure({width,side}) {
  document.documentElement.classList.add('has-wallpaper','is-native-mac');
  document.documentElement.style.setProperty('--sidebar-w',side+'px');
  document.documentElement.setAttribute('data-polarity','dark');
  document.documentElement.removeAttribute('data-surface');
  document.body.style.background='linear-gradient(135deg,#148b80,#182d4c 45%,#475979)';
  const rect=sel=>$(sel).getBoundingClientRect();
  const sb=rect('#sidebar');
  check(sb.width===side && sb.y===0,'sidebar touches top edge '+width);
  check(getComputedStyle($('#sidebar')).boxShadow==='none','no white inset at top');
  check(rect('#stageNavBar').left===sb.right,'unbroken title bar');
  for (const x of [-5,0,4]) check(document.elementFromPoint(sb.right+x,180).id==='sidebarResizer','draggable seam '+x);
  for (const name of ['viewPlaylist','viewCharts','viewLocal','viewHistory','viewSearch','viewImport']) {
    $('#placeholder').hidden=true;
    $$('.main-stage .view').forEach(v=>v.classList.toggle('active',v.id===name));
    const panel=rect('#'+name),css=getComputedStyle($('#'+name));
    check(panel.height && panel.left===sb.right && css.borderTopLeftRadius==='0px','continuous surface '+name);
    check(panel.left+parseFloat(css.paddingLeft)===rect('#player').left,'list inset '+name);
    check(panel.right===rect('#player').right,'right alignment '+name);
  }
}
(async()=>{
  for (const engine of [chromium,webkit]) {
    const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    try {
      const page=await launchApp(b,'attune/web');
      await page.emulateMedia({reducedMotion:'reduce'});
      for (const [width,side] of [[1024,194],[1450,212],[2144,228]]) {
        await page.setViewportSize({width,height:850});
        await page.evaluate(measure,{width,side});
      }
      if (process.env.ATTUNE_LAYOUT_SHOT) await page.screenshot({path:process.env.ATTUNE_LAYOUT_SHOT,clip:{x:0,y:0,width:1000,height:340}});
      console.log(engine.name(),'desktop seams, alignment and drag targets passed');
    } finally { await b.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
