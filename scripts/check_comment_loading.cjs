// No network. Hold one provider while the other completes, then change tracks.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function phone() {
  const row = n=>({id:'t'+n, song_name:'Song'+n, singers:'Fixture',source:'netease',neteaseId:String(n),qqSongId:String(n)});
  const calls=[],late=[];
  window.fetch=async url=>{
    const u=new URL(url);
    calls.push(u.hostname);
    if (u.hostname==='music.163.com') return Response.json({total:2,
      hotComments:[{commentId:calls.length,content:'Fast '+curTrack().id,user:{nickname:'Test'}}]});
    return new Promise(done=>late.push(()=>done(Response.json({hot_comment:{commentlist:[{commentid:12,rootcommentcontent:'Slow'}]}}))));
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
  await loadComments(queue[1]);
  check(calls.length===4,'reopening completed screen is silent');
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
      await p.evaluate(run);await p.close();
      console.log('PASS',dir,'reviews before slow provider, no duplicate work');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
