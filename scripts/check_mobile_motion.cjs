// Exercise rapid navigation, easing, long charts and reduced motion offline.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

async function motion() {
  const tracks=Array.from({length:100},(_,i)=>({song_name:'曲目 '+i,singers:'测试',id:String(i)}));
  E.buildPersonalizedTop100=async()=>tracks;
  E.fetchNetEasePlaylist=async()=>({tracks});
  E.fetchAllComments=async()=>({hot:[]});
  E.browseMobilePlaza=async()=>[];
  const tick=()=>new Promise(requestAnimationFrame);
  switchTab('discover');
  await showChart();
  const rows=()=>$$('#chartList .t-row');
  check(rows().length===32,'batch a long list instead of building 97 rows on the first frame');
  selectDiscoverSection('songs');
  await showChart();
  check(rows()[0].querySelector('.track-rank')?.textContent==='01','rank after replacing picks');
  check($('#discoverHomeArea').getAnimations().length===1,'only one section transition');
  const view=$('#viewDiscover');
  for (let i=0;i<90 && rows().length<100;i++) {
    view.scrollTop=view.scrollHeight;
    await tick();
  }
  check(rows().length===100 && rows().at(-1).querySelector('.track-rank').textContent==='100','last batch arrives');
  let choice;
  E.resolvePlayable=async row=>({url:'https://offline.invalid/fixture',recording:row});
  startQueue=(list,i,auto,position,stream)=>{check(stream.recording===list[i],'preflight on wrong row');choice=list[i];};
  rows()[99].click();
  check(!choice,'old queue retained until resolution');
  await flush();
  check(choice===tracks[99],'correct queue position after scrolling');
  switchTab('discover');
  for(const tab of ['rec','songs','rec','songs','plaza']) selectDiscoverSection(tab);
  check($('#discoverHomeArea').getAnimations().length===1,'replacing a transition cancels the old one');
  await Promise.all($('#discoverHomeArea').getAnimations().map(a=>a.finished));
  const tabs=$('#discoverSecTabs');
  const target=tabs.querySelector('.active').getBoundingClientRect();
  const marker=getComputedStyle(tabs,'::after');
  const center=tabs.getBoundingClientRect().left+parseFloat(marker.left)+parseFloat(marker.width)/2+
    new DOMMatrix(marker.transform).m41;
  check(Math.abs(center-target.left-target.width/2)<2,'indicator aligned after rapid tab changes');
  switchTab('library');
  openSettingsOverlay();
  showSettingsPage('network');
  showSettingsPage();
  check(settingsBody.getAnimations().length===1,'one transition in settings');
  check(!settingsIndex.hidden && settingsPage==='','back returns to settings');
  closeSettingsOverlay();
  for (const dest of ['discover','player','library','player']) switchTab(dest);
  check($$('.tab-view.active').length===1 && $('#viewPlayer').classList.contains('active'),'rapid tab input');
  check(!$('#viewDiscover').getAnimations().length && !$('#viewLibrary').getAnimations().length,'no hidden entrance animations');
  const el=$('#playerSwipeStage');
  for (const [type,x] of [['pointerdown',180],['pointermove',50],['pointerup',305]]) {
    el.dispatchEvent(new PointerEvent(type,{isPrimary:true,pointerId:3,clientX:x,clientY:240,button:0,bubbles:true}));
    if (type==='pointermove') await tick();
  }
  check(listenPage===2,'flick reversal commits final direction');
  showListenPage(0);
  check(!document.querySelector('.paging') && !$('#tabbar').inert,'tap can interrupt settling');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(motion);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
      switchTab('discover');
      selectDiscoverSection('rec');
      check(!$('#discoverHomeArea').getAnimations().length && !$('#viewDiscover').getAnimations().length,'reduced discovery motion');
      switchTab('library');
      openSettingsOverlay();
      showSettingsPage('network');
      check(!settingsBody.getAnimations().length,'reduced settings motion');
    });
    console.log('PASS interruptible mobile paging, incremental chart, final direction, reduced motion');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
