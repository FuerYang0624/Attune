// No network. Hold one provider while the other completes, then change tracks.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function phone() {
  const row = n=>({id:'t'+n, song_name:'Song'+n, singers:'Fixture',source:'netease',neteaseId:String(n),qqSongId:String(n)});
  const calls=[],late=[],ts=new Date(2023,4,1,12).getTime();
  window.fetch=async url=>{
    const u=new URL(url);
    calls.push(u.hostname);
    if (u.hostname==='music.163.com') return Response.json({total:2,
      hotComments:[{commentId:calls.length,time:ts,content:'Fast '+curTrack().id,user:{nickname:'Test'}}]});
    return new Promise(done=>late.push(()=>done(Response.json({hot_comment:{commentlist:[{commentid:12,time:ts/1000,rootcommentcontent:'Slow'}]}}))));
  };
  queue=[row(1),row(2)];qIdx=0;
  const first=requestMobileComments(queue[0],false,true);
  await flush();
  let rendered=loadComments(queue[0]);
  await flush();
  const text=()=>$('#npCmtList').textContent;
  check(calls.length===2 && text().includes('Fast t1'),'opening a warm request shows the first provider immediately');
  qIdx=1;
  const second=loadComments(queue[1]);
  await flush();
  check(text().includes('Fast t2'),'switch to another recording');
  late.shift()();
  await Promise.all([first,rendered]);
  check(!text().includes('t1') && !text().includes('Slow'),'late response cannot replace newer comments');
  late.shift()();
  await second;
  check(text().includes('Slow') && calls.length===4,'merge second bucket without repeated lookup');
  check(mobCmtData.hot.every(c=>c.timeStr==='2023/5/1'),'provider seconds and milliseconds yield the same local day');
  check(commentTotal({total:1234567})==='共 1,234,567 条','group total digits');
  await loadComments(queue[1]);
  check(calls.length===4,'reopening completed screen is silent');
}
async function phoneQueue() {
  const rows=n=>Array.from({length:n},(_,i)=>({id:'c'+i,content:'Review '+i,user:'Test'}));
  const box=$('#npCmtList');
  const result=t=>({ok:true,hot:[{id:t.id,content:t.id,user:'Test'}],latest:[]});
  queue=Array.from({length:5},(_,i)=>({id:'queue-'+i,song_name:'Song '+i,singers:'Test',
    source:'qq',qqMid:'id'+i,cover_url:'https://offline.invalid/fixture.jpg'}));
  qIdx=0;
  Object.defineProperties(activeAudio,{paused:{get:()=>false},readyState:{get:()=>4}});
  const calls=[];
  let release;
  E.fetchAllComments=async t=>{
    calls.push(t.id);
    if (t.id===queue[0].id) await new Promise(done=>{release=done});
    if (t.id===queue[1].id) return {ok:true,hot:rows(52),latest:[]};
    return result(t);
  };
  window.Image=class extends window.Image { decode(){return new Promise(()=>{})} };
  const lyrics=[];
  E.fetchNetEaseLyrics=t=>{
    lyrics.push(t.id);
    return new Promise(()=>{});
  };
  warmMobileQueue();
  for(let i=0;i<100 && lyrics.length<3;i++) await flush();
  check(lyrics.join(',')==='queue-1,queue-2,queue-3' && !calls.length,'three lyric requests run before background reviews, with no fourth lane');
  for(let i=0;i<200 && !mobileComments.peek(mobileCommentKey(queue[2]));i++) await flush();
  check(calls.join(',')==='queue-0,queue-1,queue-2','slow current provider and artwork do not delay either successor');
  stopMetadataWarmup();
  release();
  const now=Date.now;
  Date.now=()=>now()+9*60000;
  qIdx=1;
  openFullComments();
  check(box.textContent.includes('Review 0') && box.childElementCount<=10,'cached first screen renders immediately and is bounded');
  for(let i=0;i<100 && box.childElementCount<52;i++) {box.scrollTop=box.scrollHeight;await flush()}
  check(box.childElementCount===52 && box.lastElementChild.textContent.includes('Review 51'),'scroll reaches last batch');
  qIdx=2;
  refreshCommentPage();
  check(box.textContent.includes('queue-2') && box.scrollTop===0 && calls.length===3,'second successor also ready after nine minutes');
  Date.now=now;
  await flush();
  check(box.childElementCount===1,'previous pager cannot append after a skip');

  let fail;
  const modes=[];
  E.fetchAllComments=async(t,{background})=>{
    modes.push(background);
    if (background) return new Promise(done=>{fail=()=>done({ok:true,total:34,hot:[],latest:[]})});
    return result(t);
  };
  qIdx=3;
  const warm=requestMobileComments(curTrack(),false,true);
  await flush();
  const joined=loadComments(curTrack());
  fail();
  await Promise.all([warm,joined]);
  check(modes.join(',')==='true,false' && box.textContent.includes('queue-3'),'empty prefetch gets one foreground attempt');
  qIdx=4;
  const stale=requestMobileComments(curTrack(),false,true);
  await flush();
  const switched=loadComments(curTrack());
  qIdx=3;
  refreshCommentPage();
  fail();
  await Promise.all([stale,switched]);
  check(modes.length===3 && box.textContent.includes('queue-3'),'never retry failed preview after skipping it');

  let complete;
  E.fetchAllComments=async(t,{onPartial})=>{
    const fast={ok:true,hot:rows(28),latest:[]};
    onPartial({...fast,pending:true});
    return new Promise(done=>{complete=()=>done({...fast,hot:[...result(t).hot,...fast.hot]})});
  };
  const refreshed=loadComments(curTrack(),true);
  await flush();
  const first=box.firstElementChild;
  box.scrollTop=70;
  const top=box.scrollTop;
  complete();
  await refreshed;
  check(top>8 && box.scrollTop===top && box.firstElementChild===first,'late bucket retains rows and scroll while reading');
  closeFullComments();
  openFullComments();
  check(box.firstElementChild===first,'reopening does not reset the merged order');
  for(let i=0;i<100 && box.childElementCount<29;i++) {box.scrollTop=box.scrollHeight;await flush()}
  check(box.childElementCount===29 && box.lastElementChild.textContent.includes('queue-3'),'merge appends unseen rows exactly once');
}
async function desk() {
  let done,requests=0;
  const t={identifier:'1',source_id:'QQMusicClient',song_name:'Test',singers:'Fixture'};
  playQueue=[t];queueIndex=0;
  const data={ok:true,hot_comments:[{id:'a',user:'user',content:'First',liked_count:2}],total:2};
  window.fetch=async url=>{
    requests++;
    if (url.includes('quick=1')) return Response.json({...data,pending:true});
    return new Promise(resolve=>{done=()=>resolve(Response.json({...data,latest_comments:[{id:'b',content:'Second'}]}));});
  };
  const prefetch=requestComments(t,false,true);
  await flush();
  const show=loadCommentsForTrack(t);
  await flush();
  check($('#commentsList').textContent.includes('First') && requests===2,'early desktop response');
  done();await Promise.all([show,prefetch]);
  check($('#commentsList').textContent.includes('Second') && requests===2,'final desktop response');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    for (const [dir,run] of [['mobile/www',phone],['attune/web',desk]]) {
      const p=await launchApp(browser,dir);
      await p.evaluate(run);
      if (run===phone) await p.evaluate(phoneQueue);
      await p.close();
      console.log('PASS',dir,'reviews before slow provider, no duplicate work');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
