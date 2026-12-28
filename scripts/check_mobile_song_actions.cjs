// Offline, synthetic tracks. Verify the real tap and swipe handlers in both shells.
const { chromium, webkit }=require('playwright-core');
const { launchApp }=require('./check_lyrics.cjs');
const assert=require('node:assert/strict');

async function exerciseQueue() {
  const make=i=>({id:'qq:'+i,source:'qq',qqMid:'fixture'+i,track_id:'qq:'+i,song_name:'测试歌 '+i,
    singers:'测试歌手',duration_sec:195,album:'测试集'});
  const rows=Array.from({length:12},(_,i)=>make(i+10));
  const order=()=>queue.map(t=>t.song_name.split(' ')[1]).join(',');
  E.resolvePlayable=async(t,opt)=>({recording:t,url:'https://offline.invalid/track/'+t.id});
  const opened=[];
  playAt=(index,auto,position,failed,chain,stream)=>{
    opened.push(index); qIdx=index;
    if (stream) check(queue[index].id===stream.recording.id,'stale stream selected');
    delete queue[index]._queuedNext;
    persistQueueSnapshot();
  };
  let prepared;
  warmMobileQueue=()=>{};
  scheduleNextAudio=()=>{prepared=upcomingTracks()[0]?.id;};
  queue=[make(1),make(2),make(3),make(4)];qIdx=1;
  searchRaw=rows;
  activeTab='discover';
  renderSearchList();
  const nth=(index,selector)=>$$('#searchList .t-row')[index].querySelector(selector).click();
  nth(3,'.t-name');await flush();
  check(activeTab==='discover' && order()==='1,2,13,3,4' && qIdx===2,'tap must not replace the playlist or route '+order());
  nth(4,'.play-next');
  nth(4,'.play-next');
  check(prepared===rows[4].id && order()==='1,2,13,14,3,4' && opened.length===1,'enqueue once, no skip');
  shuffleOn=true;repeatMode='one';
  nth(2,'.play-next');
  check(upcomingQueueIndex()===qIdx+1 && order()==='1,2,13,12,14,3,4','shuffle should respect explicit next');
  playNext(true);
  check(qIdx===3 && curTrack().id===rows[2].id,'repeat-one must not override explicit next');
  playNext(true);
  check(qIdx===4 && curTrack().id===rows[4].id,'next priority survives consecutive requests');
  shuffleOn=false;repeatMode='all';
  nth(5,'.t-cov'); await flush();
  check(activeTab==='player' && order()==='1,2,13,12,14,15,3,4','cover opens player only');
  const old=order();
  currentStream={url:'mock'};
  Object.defineProperty(activeAudio,'paused',{configurable:true,get:()=>false});
  const num=opened.length;
  nth(5,'.t-cov'); await flush();
  check(opened.length===num && order()===old,'tapping playing cover must not rewind');
  currentStream=null;
  $('#searchPlayAllBtn').click();
  check(queue.length===rows.length && curTrack().id===rows[0].id,'only explicit play all expands results');
  activeTab='discover';
  activeChart='taste';renderChartTracks(rows);
  $('#discoveryPicks strong').click();await flush();
  check(activeTab==='discover','recommendation text stays put');
  $('#discoveryPicks .pick-more').click();
  $('#pickNext').click();
  check(activeTab==='discover' && queue[qIdx+1].id===rows[0].id,'recommendation menu');
  $('#discoveryPicks .sleeve').click();await flush();
  check(activeTab==='player','recommendation artwork');
  queue=[];qIdx=-1;
  queueNext(rows[1]);
  check(queue.length===1 && qIdx===0,'empty queue should stage the song');
  const stored=loadJSON('attune_mob_last_queue_v1',null);
  check(stored.tracks.length===1 && !stored.tracks[0].url,'do not persist a stream');
  Object.defineProperty(activeAudio,'paused',{configurable:true,get:()=>true});
  const saved=rows.map(t=>({...t,_syncTitle:true}));
  store.playlists=[{id:'favorites',name:'我喜欢的音乐',system:true,tracks:[saved[2]]},
    {id:'frommac',name:'电脑歌单',tracks:saved},{id:'other',name:'其他',tracks:[saved[2]]}];
  store.downloads=[{...saved[2],localUri:'local:unchanged'}];
  saveStore();
  switchTab('library');
  activeLibTab='playlists';openedCustomPlId='frommac';renderLibrary();
  const input=$('#libTrackFind');
  input.value='测试歌 12';input.dispatchEvent(new Event('input'));
  check($$('#libTrackList .t-row').length===1,'filter');
  $('#libTrackList .t-name').click();await flush();
  check(activeTab==='library' && curTrack().song_name==='测试歌 12' && input.value==='测试歌 12','library text playback');
  $('#libTrackList .addpl').click();
  check($('[data-pick-pl=frommac] small').textContent==='移出歌单','indicate removal in menu');
  $('[data-pick-pl=frommac]').click();
  check(store.playlists[1].tracks.length===11 && !$('#libTrackList .t-row') &&
    isFav(saved[2]) && store.playlists[2].tracks.length===1 && input.value==='测试歌 12','only remove from selected list');
  $('#toast button').click();
  check(store.playlists[1].tracks[2].id===saved[2].id && $('#libTrackList .t-row'),'undo at the original index');
  window.fixtureFromMac={playlists:[{id:'frommac',name:'电脑歌单',tracks:saved}]};
  window.beforeRemove=order();
}

(async()=>{
  for (const type of [chromium,webkit]) {
    const browser=await type.launch(type===chromium ? {channel:'chrome',args:['--disable-background-networking']} : {});
    try {
      const page=await launchApp({newPage:options=>browser.newPage({
        ...options,isMobile:true,hasTouch:true,viewport:{width:360,height:740},
      })},'mobile/www');
      page.setDefaultTimeout(3500);
      await page.evaluate(exerciseQueue);
      const row=page.locator('#libTrackList .t-row').first();
      await row.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const session=type===chromium ? await page.context().newCDPSession(page) : null;
      async function swipe(dx,dy) {
        const box=await row.boundingBox();
        const x=box.x+box.width*.55,y=box.y+box.height*.5;
        const touch=async(type,x,y)=>{
          if (session) return session.send('Input.dispatchTouchEvent',{type,touchPoints:x ? [{x,y}] : []});
          await row.evaluate((el,{type,x,y})=>{
            const event=new Event(type.toLowerCase(),{bubbles:true,cancelable:true});
            event.touches=x ? [{clientX:x,clientY:y}] : [];
            el.dispatchEvent(event);
          },{type,x,y});
        };
        await touch('touchStart',x,y);
        for(let n=1;n<=6;n++) await touch('touchMove',x+dx*n/6,y+dy*n/6);
        await touch('touchEnd');
        await page.waitForTimeout(270);
      }
      await swipe(-22,33);
      assert.equal(await page.locator('.t-row.revealed').count(),0);
      await swipe(-116,3);
      assert.equal(await page.locator('.t-row.revealed').count(),1);
      assert.equal(await page.evaluate(()=>store.playlists[1].tracks.length),12);
      const name=await row.locator('.t-name').boundingBox();
      const actions=await row.locator('.t-acts').boundingBox();
      assert.ok(name.x>=(await row.boundingBox()).x && name.x+name.width<=actions.x+1,
        'the start of the title stays visible without overlapping the controls');
      await swipe(95,0);
      assert.equal(await page.locator('.t-row.revealed').count(),0);
      await swipe(-104,5);
      await row.locator('.remove-song').tap();
      await page.evaluate(()=>{
        const order=()=>queue.map(t=>t.song_name.split(' ')[1]).join(',');
        check(order()===beforeRemove && store.downloads[0].localUri==='local:unchanged','keep playing and retain downloads');
        check(loadJSON('attune_mob_store_v1',{}).playlists[1].tracks.length===11,'persist removal');
        const payload=buildLocalSyncPayload();
        check(!JSON.stringify(payload).includes('hiddenPlaylistRows'),'no remote deletes');
        applyMergedSync(fixtureFromMac,'合并');
        check(store.playlists.find(p=>p.id==='frommac').tracks.length===11,'do not re-add on next sync');
        openAddToPlModal(fixtureFromMac.playlists[0].tracks[2]);
        $('[data-pick-pl=frommac]').click();
        check(store.playlists.find(p=>p.id==='frommac').tracks.length===12 && !store.hiddenPlaylistRows.length,'manual re-add');
        switchLibTab('favorites');
        $('#libTrackList .addpl').click();
        $('[data-pick-pl=favorites]').click();
        check(!favPlaylist().tracks.length,'remove favorite');
        $('#toast button').click();
        check(favPlaylist().tracks.length===1,'undo favorite');
        switchLibTab('downloads');
        check(!$('#libTrackList .remove-song'),'swipe cannot delete a file');
      });
      console.log('PASS',type.name(),'single selection, artwork, explicit next, swipe, removal, undo and re-sync');
    } finally {await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
