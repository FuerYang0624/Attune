// Two separate, isolated WebViews. No external network, media or native profile.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {launchApp}=require('./check_lyrics.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
 try{
  const main=await launchApp(browser,'attune/web');
  const prefs=await browser.newPage({viewport:{width:984,height:755},deviceScaleFactor:2,serviceWorkers:'block'});
  const errors=[],traffic=[];
  prefs.on('pageerror', e=>errors.push(e.message));
  main.setDefaultTimeout(4000);prefs.setDefaultTimeout(4000);
  const root=path.resolve(__dirname,'../attune/web');
  await prefs.route('**/*',r=>{
   const u=new URL(r.request().url());
   const f=path.resolve(root,u.pathname.replace(/^\/static\//,''));
   if(u.host!=='offline.invalid'||!f.startsWith(root+path.sep)||!fs.existsSync(f)){
    traffic.push(u.pathname);return r.abort();
   }
   return r.fulfill({path:f});
  });
  const commands=[];
  const receive=data=>window.AttuneSettings.receive(data);
  await main.exposeFunction('host', async data=>{
   if (data.kind==='view'||data.kind==='note') return prefs.evaluate(receive,data);
   commands.push(data.kind);
  });
  await prefs.exposeFunction('toPlayer',data=>main.evaluate(receive,data));
  await prefs.addInitScript(()=>{
   window.pywebview={api:{attune_panel:window.toPlayer}};
   window.fetch=async(url,opts={})=>{
    if(url==='/api/settings/cookies') {
     if (opts.method) window.savedTestValue=JSON.parse(opts.body).cookies.QQMusicClient;
     return Response.json({ok:true,cookies:{QQMusicClient:'offline fixture'}});
    }
    return Response.json({});
   };
  });
  await main.evaluate(()=>{
   window.pywebview={api:{attune_preferences:window.host}};
   window.fetch=async()=>Response.json({});
   applyGlassTuning();
   applyTheme('mist_blue',false);
   document.querySelector('[data-ptab="desktopLyrics"]').hidden=false;
   document.documentElement.classList.add('has-qt-lyrics');
   $('#prefsBtn').click();
  });
  await prefs.goto('https://offline.invalid/static/preferences.html');
  await prefs.waitForSelector('#ppAppearance.active');
  assert.equal(await prefs.locator('audio,video,script[src$="/app.js"]').count(),0);
  assert.equal(await main.locator('#prefsModal').isVisible(),false);
  assert.deepEqual(commands,['show']);
  const tab=async key=>{
   await prefs.click('[data-ptab="'+key+'"]');
   await prefs.waitForSelector('[data-ptab="'+key+'"][aria-pressed=true]');
  };
  await prefs.click('[data-polarity="dark"].seg-tab');
  await prefs.waitForSelector('html[data-polarity=dark]');
  assert.equal(await main.locator('html').getAttribute('data-polarity'),'dark');
  await prefs.click('#glassBlurRange');
  await prefs.keyboard.press('Home');
  await main.waitForFunction(()=>$('#glassBlurRange').value===$('#glassBlurRange').min);
  await prefs.click('[data-surface-recall]');
  await prefs.waitForSelector('html[data-surface]');
  await prefs.click('[data-surface-choice="glass"]');
  await prefs.waitForSelector('html:not([data-surface])');
  for(const width of [984,670,1380]){
   await prefs.setViewportSize({width,height:width===670?485:760});
   for(const key of ['appearance','wallpaper','effects','desktopLyrics','sync','data','cookies','about']){
    await tab(key);
    const rect=await prefs.evaluate(()=>{
     const el=document.querySelector('.modal-body');
     const pane=document.querySelector('.prefs-pane.active');
     return [pane.id,el.clientWidth,el.scrollWidth,el.clientHeight];
    });
    assert.ok(rect[3]>=340 && rect[1]>370 && rect[2]<=rect[1]+2,JSON.stringify([width,rect]));
    if(process.env.ATTUNE_PREF_SHOTS) {
     await prefs.waitForTimeout(180);
     await prefs.screenshot({path:path.join(process.env.ATTUNE_PREF_SHOTS,'settings-'+width+'-'+key+'.png')});
    }
   }
  }
  await tab('effects');
  await prefs.waitForFunction(()=>document.querySelector('.weather-grid canvas').getContext('2d').getImageData(0,0,1,1).data[3]>0);
  await prefs.click('[data-fx-mode=aurora_peaks]');
  await main.waitForFunction(()=>AttuneFX.getMode()==='aurora_peaks');
  if(process.env.ATTUNE_PREF_SHOTS){
   await prefs.setViewportSize({width:1040,height:784});
   await prefs.click('#fxFilters [data-group=stage]');
   await prefs.evaluate(()=>document.querySelector('#ppEffects .pref-row').scrollIntoView());
   await prefs.mouse.move(14,20);await prefs.waitForTimeout(470);
   await prefs.screenshot({path:path.join(process.env.ATTUNE_PREF_SHOTS,'attune-effects.png')});
  }
  await prefs.click('#prefsPeek');
  await main.waitForSelector('#prefsResume');
  await main.click('#prefsResume');
  await main.waitForFunction(()=>$('#prefsModal').hidden);
  assert.equal(await prefs.locator('.prefs-pane.active').getAttribute('id'),'ppEffects');
  await tab('cookies');
  const cookie = prefs.locator('textarea[data-sid=QQMusicClient]');
  await cookie.fill('fixture two');
  await prefs.click('#cookieSaveBtn');
  await prefs.waitForFunction(()=>window.savedTestValue==='fixture two');
  assert.equal(await main.locator('#cookieFields textarea').count(),0);
  assert.equal(await prefs.evaluate(()=>localStorage.length),0);
  await prefs.keyboard.press('Escape');
  await main.waitForFunction(()=>!window.AttuneSettings.open);
  assert.deepEqual(commands,['show','hide','show','close']);
  await main.evaluate(()=>{
   playQueue=[{song_name:'fixture',track_id:'fixture'}]; queueIndex=0;
   openImmersive();
   openPreferences('effects');
  });
  assert.equal(await main.locator('#immersiveOverlay').isVisible(),true);
  await main.evaluate(()=>{AttuneFX.setScope('app');closePreferences()});
  assert.equal(await main.evaluate(()=>AttuneFX.getScope()),'player');
  assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
  console.log('PASS detached settings, theme, inputs, optional effects, preview, close, isolated credentials and all eight tabs at three sizes');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
