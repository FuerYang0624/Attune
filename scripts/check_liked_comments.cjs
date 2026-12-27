// Offline end-to-end: real cards, IndexedDB, in-page journal and app playback dispatch.
// Run with playwright-core on NODE_PATH and Chrome installed. No user data or media.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function mount({mobile, legacy}) {
  await window.AttuneLikes.ready;
  window.changes = [];
  document.addEventListener('attune-likes-changed', () => changes.push(AttuneLikes.list().length));
  const track = {
    song_name:'远方的小灯塔', singers:'夏夜合唱团', album:'虚构的海湾', duration_sec:242,
    identifier:'fixture-9', source_id:'NeteaseMusicClient', neteaseId:'fixture-9', track_id:'test-9',
    token:'test-private-token', url:'https://invalid.example/audio'
  };
  const c = {
    id:legacy?'ne:test-old':'ne:test-new', platform_id:'netease',platform_label:'网易云音乐',
    content:legacy?'初夏听见第一阵蝉鸣。':'雨后的码头还有海风。<b>没有忘记</b> 那一年。'.repeat(14),
    user:legacy?'小鹿同学':'蓝色海盐', time_str:'2018-04-06 09:35', timeStr:'2018/4/6 09:35',
    liked_count:82,liked:82,
  };
  const other={...c,id:'ne:test-2',content:'第二条记录，另一位用户。',user:'行走的云',liked:4,liked_count:4};
  window.mediaCalls=[];
  window.written = [{...track,id:'mine:1',content:'雨后日记',time_str:'2025-06-04 12:45',listen_pos_str:'01:16'},
                    {...track,id:'mine:2',content:'另一篇随笔',timeStr:'2025-06-05 09:33',listenSummary:'旅途（听到 02:18 时写下）'}];
  if (mobile) { mobMyJournal = written; saveMobMyJournal(); }
  else {
    window.fetch = async (url,options) => {
      if (url === '/api/comments/user/all') return Response.json({ok:true, items:written});
      if (options?.method==='DELETE') {
        if (window.rejectDelete) return Response.json({ok:false});
        written = written.filter(c=>!url.endsWith(encodeURIComponent(c.id)));
        return Response.json({ok:true,total_mine_count:written.length});
      }
      return Response.json({});
    };
  }
  HTMLMediaElement.prototype.play=function(){ mediaCalls.push('unexpected audio'); return Promise.resolve(); };
  Object.defineProperty(mobile ? audioDirect : audio, 'currentTime', {get:()=>74.85});
  if (mobile) {
    queue=[track]; qIdx=0; currentStream={recording:track};
    playAt=(index,auto,time)=>mediaCalls.push([queue[index].song_name,time,auto,'queue']);
    startQueue=(tracks,index,auto,time)=>mediaCalls.push([tracks[index].song_name,time,auto,'new']);
    check(!$('#momentReview'),'no redundant discovery review on mobile');
    mobCmtData={hot:[c,other]};
    renderMobComments(track);
  } else {
    playQueue=[track]; queueIndex=0; mediaTrack=track;
    playAtIndex=(index,time)=>mediaCalls.push([playQueue[index].song_name,time,true,'queue']);
    startQueueFromList=(tracks,index,context,time)=>mediaCalls.push([tracks[index].song_name,time,true,'new']);
    renderHomeComment({...track,...c});
    activeCommentsData={hot_comments:[c,other]};
    activeCommentsTrack=track;
    activeCommentPlatform='all';
    renderActiveComments();
  }
  // The standalone app has a single entry point. Verify two real panel
  // bindings to the same comment instead of relying on a removed home card.
  const home = $(mobile?'[data-mlike]':'#homeCmtLike');
  if (mobile) {
    mobCmtData={hot:[c,other]};
    const mirror=$('#npCmtList').cloneNode(false);
    mirror.id='mobileCommentMirror';
    mirror.hidden=true;
    mirror.append(home);
    document.body.append(mirror);
    renderMobComments(track);
  }
  const [panel,second]=document.querySelectorAll(mobile?'[data-mlike]':'[data-like-cid]');
  window.q={track,c,home,panel,second,checkState(liked,total){
    for (const btn of [home,panel]) {
      check(btn.getAttribute('aria-pressed')===String(liked),'shared heart state');
      check(btn.querySelector('span').textContent===String(82+Number(liked)),'shared single count');
    }
    check(AttuneLikes.list().length===total && $('#navLikedCount').textContent===String(total),'archive count');
  }};
}

async function checkAmbiguousIDs() {
  await AttuneLikes.ready;
  const track = {song_name:'纸鸢',singers:'试音小组',url:'https://invalid.example/audio',
    local_path:'/fixture/private',cover_url:'/api/cover/private-token',identifier:'https://invalid.example/audio'};
  const post = {id:'ne:', user:'', platform_id:'netease', content:'桥上看云', time_str:'2023-03-09'};
  const make=(review,legacy=false)=>{
    const btn=document.createElement('button');
    document.body.append(btn);
    AttuneLikes.bind(btn, track, review, liked=>btn.setAttribute('aria-pressed',liked),legacy);
    return btn;
  };
  const original=make(post,true);
  const buttons=[make({...post,user:'桥南小店'}),make({...post,platform_id:'kugou',id:'kg:'}),
    make({...post,time_str:'2023-03-10'}),make({...post,content:'桥下看云'})];
  check(!AttuneLikes.list().length,'empty provider ID must never restore an unrelated comment');
  original.click();
  const [item]=AttuneLikes.list();
  check(item.user==='乐迷' && !item.key.includes(post.content),'no raw anonymous content in deletion keys');
  check(!item.track.local_path && !item.track.cover_url && !item.track.identifier,'drop incidental paths and tokenized URLs');
  check(buttons.every(b=>b.getAttribute('aria-pressed')==='false'),'anonymous posts stay separate');
  buttons.forEach(b=>b.click());
  check(AttuneLikes.list().length===5,'five independent anonymous posts');
  for(const row of AttuneLikes.list()) AttuneLikes.remove(row);
  const old=make({...post,id:'ne:old-owner'},true);
  check(AttuneLikes.list()[0]?.likedAt===0,'legacy platform ID without invented time');
  old.click();
  check(!AttuneLikes.list().length,'legacy unliked');
  AttuneLikes.bind(original,null,null,()=>{});
  original.click();
  check(!AttuneLikes.list().length,'recycling an empty card clears its old handler');
}

async function checkStorageFallback(page, mode, nav) {
  await page.evaluate(value=>sessionStorage.setItem('storage-fault',value),mode);
  await page.reload();
  await page.evaluate(async()=>{
    await AttuneLikes.ready;
    window.messages=[];
    AttuneLikes.configure({notify:msg=>messages.push(msg)});
    const button=document.createElement('button');
    document.body.append(button);
    AttuneLikes.bind(button,{song_name:'隔离样本'},{id:'test:unavailable',content:'测试存储故障'},()=>{});
    button.click();
  });
  await nav();
  await page.waitForFunction(()=>document.querySelector('.lc-error').textContent.includes('本次'));
  assert.ok(await page.evaluate(()=>messages.some(m=>m.includes('本次')) && !messages.some(m=>m.includes('已存到'))));
  await page.click('.lc-unlike');
  await page.waitForFunction(()=>!AttuneLikes.list().length);
}

async function exercise(browser,mobile) {
  const page=await launchApp(browser,mobile?'mobile/www':'attune/web');
  page.setDefaultTimeout(3500);
  if (mobile) await page.setViewportSize({width:350,height:725});
  const nav=async()=>{
    if(mobile) await page.evaluate(()=>$('#stbMine').click());
    await page.click(mobile?'[data-lib="journal"]':'#navMyComments');
    await page.click('[data-journal="liked"]');
    assert.equal(await page.locator('#likedCommentsDialog,#navLikedComments').count(),0);
    assert.ok(await page.isVisible(mobile?'#viewLibrary #commentLibrary':'#viewComments.active #commentLibrary'));
    assert.ok(await page.evaluate(()=>$('#commentLibrary').scrollWidth<=$('#commentLibrary').clientWidth+1));
  };
  const sync=async(total)=>{
    await page.waitForFunction(n=>document.querySelectorAll('.lc-list article').length===n,total);
  };
  const search=async(query,expected)=>{
    await page.fill('#commentLibrary input',query);
    await sync(expected);
  };
  const reload=async legacy=>{
    await page.reload();
    await page.evaluate(mount,{mobile,legacy});
  };
  await page.evaluate(mount,{mobile,legacy:false});
  await page.evaluate(()=>{
    q.checkState(false,0);
    const original=Date.now;
    // Freeze only the two clicks, not the app's clock or timers.
    try {
      Date.now=()=>new Date(2024,10,13,17,42).getTime();
      q.home.click(); q.checkState(true,1);
      const item=AttuneLikes.list()[0];
      check(item.position===74 && item.user===q.c.user && item.content===q.c.content,'snapshot and seek');
      check(item.track.song_name===q.track.song_name && !item.track.token && !item.track.url,'minimal metadata');
      q.panel.click(); q.checkState(false,0);
      q.panel.click(); q.checkState(true,1);
      q.home.click(); q.checkState(false,0);
      q.home.click(); q.checkState(true,1);
      Date.now=()=>new Date(2025,3,7,11,23).getTime();
      q.second.click(); q.checkState(true,2);
      check(changes.join(',')==='1,0,1,0,1,2','one change per toggle');
    } finally { Date.now=original; }
  });
  await nav();
  await sync(2);
  const author=()=>page.locator('.lc-author strong').allTextContents();
  assert.deepEqual(await author(),['行走的云','蓝色海盐']);
  await page.selectOption('.lc-sort select','old');
  assert.deepEqual(await author(),['蓝色海盐','行走的云']);
  await search('蓝色海盐',1);
  await search('灯塔 夏夜合唱团',2);
  await search('2018年4月6日 09:35 网易云 海风 2024/11/13 17:42 1:14',1);
  assert.deepEqual(await author(),['蓝色海盐']);
  assert.equal(await page.locator('.lc-list blockquote b').count(),0);
  assert.match(await page.locator('.lc-liked').textContent(),/2024-11-13 17:42/);
  await page.click('.lc-toggle');
  assert.equal(await page.locator('.lc-full').count(),1);
  await search('无人匹配',0);
  assert.ok(await page.isVisible('.lc-empty'));
  await search('码头',1);
  await page.click('.lc-play');
  assert.deepEqual(await page.evaluate(()=>mediaCalls),[['远方的小灯塔',74,true,'queue']]);
  assert.equal(await page.isVisible('#commentLibrary'),!mobile);

  await reload(false);
  await page.evaluate(mobile=>{
    q.checkState(true,2);
    check(q.second.getAttribute('aria-pressed')==='true','other comment survived reload');
    if(mobile){ queue=[];qIdx=-1; } else { playQueue=[];queueIndex=-1; }
  },mobile);
  await nav();
  await search('2024-11-13 蓝色海盐',1);
  await page.click('.lc-play');
  assert.deepEqual(await page.evaluate(()=>mediaCalls),[['远方的小灯塔',74,true,'new']]);
  await nav();
  await search('码头',1);
  await page.click('[data-journal="written"]');
  await sync(2);
  await search('雨后日记',1);
  assert.match(await page.locator('.lc-play').textContent(),/1:16/);
  if(mobile) await page.evaluate(()=>{
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,...args) {
      if(key==='attune_mob_my_journal_v1') {
        Storage.prototype.setItem=set;
        throw Error('simulated write failure');
      }
      return set.call(this,key,...args);
    };
  });
  else await page.evaluate(()=>window.rejectDelete=true);
  await page.click('.lc-delete');
  await page.waitForFunction(()=>document.querySelector('.lc-error').textContent.includes('失败'));
  await sync(1);
  await page.evaluate(()=>window.rejectDelete=false);
  await page.click('.lc-delete');
  await sync(0);
  await search('',1);
  assert.match(await page.locator('.lc-play').textContent(),/2:18/);
  await page.click('.lc-play');
  assert.deepEqual(await page.evaluate(()=>mediaCalls.at(-1)),['远方的小灯塔',138,true,'new']);
  await nav();
  await sync(1);
  assert.equal(await page.inputValue('#commentLibrary input'),'码头');
  await page.click('.lc-unlike');
  await sync(0);
  await page.evaluate(()=>{q.checkState(false,1);q.second.click();q.checkState(false,0);});
  await page.waitForFunction(()=>document.querySelector('.lc-empty button').hidden);
  await page.evaluate(mobile=>{
    // Desktop v1 held only an opaque hash. Standalone v1 stored the platform ID.
    if(mobile) localStorage.setItem('attune_mob_cmt_likes',JSON.stringify(['ne:test-old']));
    else {
      let hash=2166136261;
      const identity=[q.track.song_name,q.track.singers,'小鹿同学','初夏听见第一阵蝉鸣。'];
      for(const c of JSON.stringify(identity)) hash=Math.imul(hash^c.codePointAt(0),16777619);
      localStorage.setItem('attune.review.hearts.v1',JSON.stringify([(hash>>>0).toString(36)]));
    }
  },mobile);

  await reload(true);
  await page.evaluate(()=>{
    q.checkState(true,1);
    const item=AttuneLikes.list()[0];
    check(item.position===-1 && item.likedAt===0,'legacy like must have no invented timestamp or playback progress');
  });
  await nav();
  await sync(1);
  assert.equal(await page.locator('.lc-liked').count(),0);
  assert.equal(await page.locator('.lc-play').textContent(),'回听');
  await page.click('.lc-unlike');
  await sync(0);
  await reload(true);
  await page.evaluate(()=>q.checkState(false,0));
  await page.evaluate(checkAmbiguousIDs);
  // A reload can abort pending IndexedDB writes under parallel CI load.
  // Require the tombstone to have been committed before testing rehydration.
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('attune_liked_comments');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const read=db.transaction('liked').objectStore('liked').get(JSON.stringify(['netease','ne:old-owner']));
      read.onerror=()=>reject(read.error);
      read.onsuccess=()=>read.result?.removed ? resolve() : reject(Error('legacy deletion was not stored'));
      db.close();
    };
  }));
  await page.reload();
  await page.evaluate(async()=>{
    await AttuneLikes.ready;
    const btn=document.createElement('button');
    AttuneLikes.bind(btn,{song_name:'纸鸢'},{id:'ne:old-owner',platform_id:'netease', content:'桥上看云'},()=>{},true);
    check(!AttuneLikes.list().length,'backend legacy IDs cannot resurrect after reload');
  });
  await page.addInitScript(()=>{
    const open=IDBFactory.prototype.open, put=IDBObjectStore.prototype.put;
    IDBFactory.prototype.open=function(...args) {
      if(args[0]==='attune_liked_comments' && sessionStorage.getItem('storage-fault')==='read')
        throw new DOMException('test denied','SecurityError');
      return open.apply(this,args);
    };
    IDBObjectStore.prototype.put=function(...args) {
      if(this.name==='liked' && sessionStorage.getItem('storage-fault')==='write')
        return this.transaction.abort();
      return put.apply(this,args);
    };
  });
  await checkStorageFallback(page,'write',nav);
  await checkStorageFallback(page,'read',nav);
  await page.close();
  console.log('PASS liked comments',mobile?'mobile':'desktop','shared hearts, metadata, dates, filters, persistence, replay, removal, legacy IDs, anonymous posts, storage failure');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for(const mobile of [false,true]) await exercise(browser,mobile);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
