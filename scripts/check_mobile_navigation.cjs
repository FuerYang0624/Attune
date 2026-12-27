// Offline touch navigation and late desktop replies. Never contact a device or media service.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
const assert=require('node:assert/strict');

function setup() {
  const tracks=Array.from({length:32},(_,i)=>({
    song_name:'曲目 '+i,singers:'测试',id:String(i),track_id:'fixture:'+i,
  }));
  E.buildPersonalizedTop100=E.unifiedSearch=async()=>tracks;
  E.fetchNetEasePlaylist=async()=>({tracks});
  E.fetchAllComments=async()=>({hot:[]});
  E.findTrackAlternatives=async()=>[];
  queue=tracks;
  qIdx=1;
  updateNowPlayingUI(curTrack());
  window.selections=[];
  playAt=index=>selections.push(index);
  startQueue=(rows,index)=>selections.push(index);
  switchTab('player');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp({newPage:options=>browser.newPage({
      ...options,isMobile:true,hasTouch:true,viewport:{width:360,height:740},
    })},'mobile/www');
    page.setDefaultTimeout(3000);
    await page.evaluate(setup);
    const tap=selector=>page.locator(selector).first().tap();
    const back=()=>page.evaluate(()=>window.__attuneHandleBack());
    const visible=async selector=>assert.ok(await page.isVisible(selector),selector+' should be visible');
    const hidden=async selector=>assert.ok(!await page.isVisible(selector),selector+' should be hidden');

    await tap('#stbMine');
    await tap('#stbCenterBtn');
    await tap('#playerSearchBtn');
    await page.fill('#searchInput','测试');
    await back();
    await visible('#viewPlayer');
    await tap('#playerCollapseBtn');
    await visible('#viewLibrary');

    // Leaving quick search with the center button must not disable Discover gestures.
    await tap('#stbDiscover');
    await tap('#stbCenterBtn');
    await tap('#playerSearchBtn');
    await tap('#stbCenterBtn');
    await tap('#playerCollapseBtn');
    await visible('#viewDiscover');
    const target=page.locator('#discoveryPicks button').first();
    await target.waitFor();
    const {y,height}=await target.boundingBox();
    const session=await page.context().newCDPSession(page);
    const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',[{x:275,y:y+height/2}]);
    for(let i=1;i<=6;i++) await touch('touchMove',[{x:275-i*35,y:y+height/2}]);
    await touch('touchEnd',[]);
    await page.waitForFunction(()=>discoverSection==='songs');
    await back();
    await page.waitForFunction(()=>discoverSection==='rec');

    // A dialog opened on top of another view consumes exactly one Back.
    await tap('#stbMine');
    await tap('#mineSettingsBtn');
    await tap('[data-pref="audio"]');
    await tap('#mobCarModeBtn');
    await tap('#carQualBtn');
    await visible('#mobPlayQualModal');
    await back();
    await hidden('#mobPlayQualModal');
    await visible('#carCockpit');
    await back();
    await hidden('#carCockpit');
    await tap('#stbCenterBtn');
    await tap('#playerSwipeStage [data-listen="1"]');
    await tap('#flToolsBtn');
    await visible('#flToolsStrip');
    await back();
    await hidden('#flToolsStrip');
    await visible('#fullLyricsOverlay');
    await back();
    await hidden('#fullLyricsOverlay');
    await tap('#npQueueBtn');
    await tap('#queueList li .addpl');
    await visible('#addToPlModal');
    await back();
    await hidden('#addToPlModal');
    await visible('#queueSheet.open');
    await back();
    await hidden('#queueSheet.open');

    // Leave the connection page while the desktop request is still outstanding.
    await page.evaluate(()=>{
      E.handoffPullFromDesktop=raw=>new Promise(resolve=>{
        window.reply=()=>resolve({baseUrl:raw,handoff:{track:queue[3]}});
      });
    });
    await tap('#playerDesktopBtn');
    await page.fill('#lanUrlInp','http://192.168.1.3:5050');
    await tap('#handoffPullBtn');
    await page.waitForFunction(()=>typeof window.reply==='function');
    await back();
    await hidden('#syncSubOverlay');
    await page.evaluate(()=>window.reply());
    await page.waitForFunction(()=>!$('#playerDesktopBtn').disabled);
    assert.deepEqual(await page.evaluate(()=>selections),[],'Back must not replace the queue or start a track');
    assert.equal(await page.evaluate(()=>localStorage.getItem('attune_mob_lan_url')),null);
    // Returning from a deep playlist entry should preserve the scrolled directory.
    await page.setViewportSize({width:320,height:568});
    await page.evaluate(()=>{
      store.playlists.push(...Array.from({length:36},(_,i)=>({
        id:'p'+i,name:'A'.repeat(58)+i,tracks:queue,
      })));
      store.history=queue.slice(0,12);
      store.downloads=queue.slice(0,2);
    });
    await tap('#stbMine');
    const row=page.locator('[data-open-pl="p29"] .spr-info');
    await row.scrollIntoViewIfNeeded();
    const scrollTop=()=>page.evaluate(()=>$('#viewLibrary').scrollTop);
    const before=await scrollTop();
    assert.ok(before>1000);
    await row.tap();
    await visible('#libPlayAllBtn');
    assert.equal(await scrollTop(),0);
    assert.ok(await page.evaluate(()=>$('#libActiveTitle').getBoundingClientRect().right <
      $('#libPlayAllBtn').getBoundingClientRect().left),'long playlist title overlaps playback');
    await back();
    assert.equal(await scrollTop(),before);
    for(const choice of ['dismiss','accept']) {
      page.once('dialog',dialog=>dialog[choice]());
      await tap('[data-del-pl="p29"]');
      await visible('#myPlaylistsList');
      assert.equal(await row.count(),choice==='dismiss' ? 1 : 0);
    }
    await tap('[data-lib="history"]');
    for(const choice of ['dismiss','accept']) {
      page.once('dialog',dialog=>dialog[choice]());
      await tap('#libClearHistBtn');
      const counts=await page.evaluate(()=>[store.history.length,store.downloads.length,queue.length]);
      assert.deepEqual(counts,[choice==='dismiss'?12:0,2,32]);
    }
    console.log('PASS mobile search, swipe, nested Back, handoff cancellation, playlist navigation and delete confirmation');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
