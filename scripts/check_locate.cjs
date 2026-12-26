'use strict';
// Browser-only fixtures. No server, real playlists, audio files or lyric requests.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');

async function test() {
  const song = (id, n = id) => ({ track_id:id, song_name:'Test '+n, singers:'Fixture', source:'Test' });
  const a = song('A'), b = song('B'), c = song('C');
  const catalog = { first:[a,b,c], second:[a,b], empty:[] };
  const detail = id => ({ id, name:id, count:catalog[id].length, tracks:catalog[id] });
  const requests = [];
  let hold = null, scrolled, notice;
  window.fetch = async url => {
    requests.push(url);
    if (url === '/api/history') return Response.json({ tracks:[b] });
    if (url === '/api/playlists/export') return Response.json({ playlists:Object.keys(catalog).map(detail) });
    if (url.startsWith('/api/playlists/')) {
      if (hold) await new Promise(resolve => { hold = resolve; });
      const id = decodeURIComponent(url.slice('/api/playlists/'.length));
      return catalog[id] ? Response.json(detail(id)) : Response.json({error:'歌单不存在'}, {status:404});
    }
    throw Error('unexpected request ' + url);
  };
  Element.prototype.scrollIntoView = function() { scrolled = this; };
  toast = text => { notice = text; };
  // Keep the queue and its session handling real, with no media transport.
  playAtIndex = i => { queueIndex=i; renderQueue(); syncRowHighlights(); saveSessionState(); };
  updateNowPlayingUI = () => {};
  $('#launchPlay').checked = false;
  const session = () => JSON.parse(localStorage.getItem('musebox_session_v1'));
  const restart = () => { queueIndex=-1; playQueue=[]; restoreSessionState(); };
  const locate = async () => { notice=''; scrolled=null; await $('#locatePlayingBtn').onclick(); };
  const found = (pid, index, grid=false) => {
    const container = $(grid ? '#plGrid':'#plResults');
    check(activeView==='playlist' && activePlaylistId===pid && $('#plHeroTitle').textContent===pid,
      'incorrect list ' + activeView + '/' + activePlaylistId + ', expected ' + pid);
    check(scrolled===container.children[index] && scrolled.classList.contains('locate-pulse') &&
      scrolled.classList.contains('playing') && !scrolled.closest('[hidden]'), 'wrong song or invisible row');
  };
  const inQueue = () => {
    check(openCols.utility && utilityTab==='queue' && scrolled?.matches('#queueList .q-item.playing') &&
      notice.includes('待播队列'), 'missing queue fallback');
    setDock(false,'queue');
  };

  // The same recording is visible in history, but playback began in first.
  await openPlaylist('first');
  startQueueFromList(currentPlaylistDetail._tracks,1,'playlist:first');
  switchView('history'); await flush();
  check(!!$('#historyResults .row.playing'), 'missing history fixture');
  await locate(); found('first',1);
  // Simulate a resolver rewriting the playback identity, then close and restore.
  Object.assign(currentTrack(), song('new-source','changed edition'), {token:'temporary',_playlist_id:null});
  saveSessionState();
  check(!session().queue[1].token, 'stale token persisted');
  restart();
  await openPlaylist('second');
  catalog.first=[c,a,b];
  playlistViewMode='grid';
  await locate(); found('first',2,true);
  check(currentTrack().track_id==='new-source','locate changed playback');
  playlistViewMode='list';
  $('#plFilterInput').value='Test A';
  $('#plFilterInput').dispatchEvent(new Event('input'));
  await locate(); found('first',2);

  // Next-up insertions have their own origin and survive queue edits.
  await openPlaylist('second');
  enqueueNext(currentPlaylistDetail._tracks[0]);
  playAtIndex(queueIndex+1);
  $('#queueList .q-rm').click();
  restart();
  await locate(); found('second',0);
  // One moved track, then an entirely deleted playlist.
  catalog.second=[b];
  await locate(); found('first',1);
  delete catalog.second;
  await locate(); found('first',1);
  // No matching recording, a title by a different artist, or a tie cannot
  // direct the listener to an unrelated playlist.
  catalog.first=[{...a,track_id:'other',singers:'Other'}];
  await locate(); inQueue();
  catalog.left=[a]; catalog.right=[a];
  await locate(); inQueue();
  delete catalog.right;
  catalog.left=[{...a,track_id:'relinked'}];
  await locate(); found('left',0);

  // Older saved queues kept _playlist_id but no queue context.
  localStorage.setItem('musebox_session_v1',JSON.stringify({queue:[{...a,_playlist_id:'left'}],index:0}));
  restart(); Object.assign(currentTrack(), song('alt-id'), {_playlist_id:null});
  await locate(); found('left',0);
  localStorage.setItem('musebox_session_v1',JSON.stringify({queue:[a],index:0}));
  restart(); await locate(); found('left',0);

  // A late response cannot interrupt navigation or locate the wrong queue item.
  startQueueFromList([a,c],0,'playlist:left');
  hold=true; const pending=locate();
  switchView('search'); hold(); hold=null; await pending;
  check(activeView==='search' && !scrolled, 'late response stole navigation');
  hold=true; const stale=locate();
  playAtIndex(1); hold(); hold=null; await stale;
  check(activeView==='search' && !scrolled, 'late response followed a different song');

  // Trimmed queues retain the correct reference, including for imported lists.
  const many=Array.from({length:100},(_,i)=>song('item'+i));
  catalog.long=many;
  startQueueFromList(many,79,'playlist:long'); restart();
  check(session().queue.length===36 && queueIndex===15, 'trimmed queue offset');
  await locate(); found('long',79);
  plazaLoaded=true; switchView('import');
  $('#importResultsWrap').hidden=false;
  $('#importPlName').textContent='Imported list';
  importResults=[a,b,c];
  startQueueFromList(importResults,1,'import:0');
  Object.assign(currentTrack(), song('replacement')); saveSessionState();
  restart(); importResults=[b]; $('#importPlName').textContent='Different list';
  switchView('search');
  await locate();
  check(activeView==='import' && $('#importPlName').textContent==='Imported list' &&
    scrolled===$('#importResults').children[1], 'restored import');
  while (playQueue.length>1) $('#queueList .q-rm').click();
  check(session().queue.length===1, 'queue removal not persisted');
  $('#queueList .q-rm').click();
  check(!session().queue.length && !currentTrack() && localStorage.getItem('attune_queue_cleared')==='1',
    'removing last track must use clear queue');
  check(requests.filter(u=>u==='/api/history').length===1,'unexpected history navigation');
  check(!requests.some(u=>!/^\/api\/(history|playlists)/.test(u)), 'unexpected network path');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'attune/web');
    await page.evaluate(test);
    console.log('PASS locate: history, source change, restart, list/grid, move/delete, fallback, races, imports, queue edits');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
