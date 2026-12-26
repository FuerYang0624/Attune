// Exercise both real review renderers with entirely synthetic data.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function exercise({mobile, reloaded}) {
  await AttuneLikes.ready;
  const track = {song_name:'fixture', singers:'test'};
  const pair = [0,1].map(i=>({user:'anon',content:'test '+i,liked:51,liked_count:51,id:'ne:'+i}));
  if (mobile) {
    mobCmtData={hot:pair};
    renderMobComments(track);
    check(!$('#momentReview'),'no featured review on mobile');
  } else renderHomeComment({...track,...pair[0],id:null});
  let button=$(mobile?'[data-mlike]':'#homeCmtLike');
  let sent=0;
  window.fetch=async()=>{++sent;return Response.json({});};
  navigator.sendBeacon=()=>{++sent;return false;};
  const state=liked=>{
    check(button.getAttribute('aria-pressed')===String(liked),'toggle');
    check(button.querySelector('span').textContent===String(51+Number(liked)),'no duplicate count');
    check(button.title.includes('本机'),'local-only label');
  };
  const display=index=>{
    if (mobile) {
      mobCmtData={hot:[pair[index]]};
      renderMobComments(track);
      button=$('[data-mlike]');
    }
    else renderHomeComment({...track,...pair[index],id:null});
  };
  state(reloaded);
  if (reloaded) {
    button.click(); state(false);
    button.click(); state(true);
    check(!button.querySelector('i'),'reduced motion');
  } else {
    button.click(); state(true);
    check(button.querySelectorAll('i svg').length===5,'heart burst');
    button.click(); state(false);
    check(!button.querySelector('i'),'cancel burst');
    button.click(); state(true);
    display(1); state(false);
    check(!button.querySelector('i'),'clear previous burst on rotation');
    display(0); state(true);
    for(let i=0;i<8;i++) button.click();
    state(true);
  }
  check(!sent,'no remote reaction');
  // Wait behind pending writes before reloading the page.
  if (!reloaded) {
    await Promise.resolve();
    await new Promise((resolve,reject)=>{
      const request=indexedDB.open('attune_liked_comments');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        const count=db.transaction('liked').objectStore('liked').count();
        count.onsuccess=()=>{db.close();resolve();};
        count.onerror=()=>reject(count.error);
      };
    });
  }
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for(const mobile of [false,true]) {
      const page=await launchApp(browser,mobile?'mobile/www':'attune/web');
      if(mobile) await page.setViewportSize({width:320,height:630});
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.evaluate(exercise,{mobile,reloaded:false});
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.reload();
      await page.evaluate(exercise,{mobile,reloaded:true});
      await page.close();
      console.log('PASS local review hearts',mobile?'mobile':'desktop');
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
