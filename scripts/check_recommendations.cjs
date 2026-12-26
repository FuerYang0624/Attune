// Offline recommendation checks, including switching mode with a slow request pending.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

async function checkRecommendations() {
  const sample = (i,duration_sec) => ({
    track_id:'demo'+i,song_name:'试音 '+i,singers:'听众 '+i,cover_url:'/static/photos/thumbs/amber_ridges.jpg',
    duration_sec,source_id:'NeteaseMusicClient',
  });
  const tracks = [190,300,200,210,610,330,290,250,320,250].map((sec,i) => sample(i,sec));
  const byArtist = {top_artists:['听众 1','长名字测试'.repeat(20)],neighbor_artists:['听众 9']};
  window.probeData = {tracks,rediscover:[sample(42,60)],taste_summary:byArtist};
  const list = [sample(11,30),sample(12,0),sample(13,870),sample(13,870),...tracks];
  const {mix,total} = buildShortMix(list,15);
  check(total === 900 && mix.length === 4 && mix.every(t=>t.duration_sec >= 62),'complete songs only');
  check(buildShortMix(list.slice(2,4),30).total === 870,'deduplicate');
  check(!buildShortMix(list.slice(0,2),15).mix.length,'no length or sample');
  updateDateCard();updateGreeting();switchView('discover');
  renderDailyData(probeData,0);
  check(!$('#radioGrid') && !$('#rediscoverCard').hidden,'one rediscovery track visible, no old radio');
  check($('#tasteNeighbors button').textContent==='听众 9','neighbor');
  $('#dailyPrevBtn').click();
  check($('#dailyHeadline').textContent===tracks.at(-1).song_name,'previous wraps');
  $('#dailyNextBtn').click();
  check($('#dailyHeadline').textContent===tracks[0].song_name,'next wraps');
  let played, saved;
  startQueueFromList=(tracks,index)=>{played={tracks,index};};
  openAddToPlaylistModal=(tracks,title)=>{saved={tracks,title};};
  $('#mixMinutes [data-minutes="30"]').click();
  $('#playShortMix').click();
  const length=played.tracks.reduce((total,t)=>total+t.duration_sec,0);
  check(length>900 && length<=1800 && localStorage.getItem('attune_mix_minutes')==='30','timed queue');
  $('#dailyResults .a-dislike').click();
  $('#dailyStartBtn').click();
  check(played.tracks[0].track_id==='demo1' && played.tracks.length===9,'dislike removed from hero and queue');
  $('#dailyResults li:nth-child(2) .r-cover').click();
  check(played.index===1 && played.tracks[1].track_id==='demo2','row index follows deletion');
  $('#dailySaveBtn').click();
  check(saved.tracks.length===9 && saved.title.includes('9 首'),'dynamic save count');
  $('#rediscoverPlayAllBtn').click();
  check(played.tracks[0].track_id==='demo42','return to library');
  const pending=[];
  window.fetch=async()=>new Promise(resolve=>pending.push(resolve));
  $('#recModeTabs [data-recmode=familiar]').click();
  $('#recModeTabs [data-recmode=explore]').click();
  pending[1](Response.json({tracks:[tracks[5]]}));
  await flush();
  pending[0](Response.json({tracks:[tracks[4]]}));
  await flush();
  check($('#dailyHeadline').textContent===tracks[5].song_name,'only latest mode renders');
  $('#recModeTabs [data-recmode=balanced]').click();
  pending[2](new Response('',{status:503}));
  await flush();
  check($('#dailyHeadline').textContent===tracks[5].song_name && activeRecMode==='explore','preserve data after error');
  renderDailyData({tracks:[]});
  check($('#dailyShowcase').hidden && $('#shortMix').hidden && $('#dailySaveBtn').disabled,'empty recommendations');
  renderDailyData(probeData);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'attune/web');
    await page.evaluate(checkRecommendations);
    for(const width of [320,393,630,960,1230,1820]) {
      await page.setViewportSize({width,height:760});
      await page.waitForTimeout(80);
      const overflow = await page.evaluate(() => ['.listen-page','#dailyResultsWrap','.listen-songs','#playShortMix']
        .filter(s=>$(s).scrollWidth > $(s).clientWidth + 1));
      assert.deepEqual(overflow, [], 'overflow at '+width);
    }
    console.log('PASS recommendations, queue length, race recovery, library actions, responsive layout');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
