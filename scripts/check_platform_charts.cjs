// Browser fixtures for the chart screen. No music or platform requests.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function desktop() {
  const sources = ['netease','qq','kugou','kuwo','migu','apple'];
  const labels = ['网易云热歌','QQ热歌','酷狗TOP500','酷我热歌','咪咕热歌','Apple热歌'];
  const titles = ['山海之间','星夜的信','雾中行舟','夏日午后','远处的灯','朦胧时分'];
  const rows = source => Array.from({length:100}, (_,i) => {
    const offset = Math.max(sources.indexOf(source),0);
    const n = (i + offset * 11) % 100;
    return {
      track_id:source + n, source_id:source, identifier:String(n), song_name:titles[n%6] + (n+1), singers:'测试歌手',
      cover_url:'/static/photos/thumbs/' + ['amber_ridges','blue_pier','manhattan','golden_sea','iceland_aurora','loutraki'][n%6] + '.jpg',
      album:['薄雾','晚风','南山向海','初夏','夜行记','在被朝阳唤醒的那个夏天'][n%6],
      rank:i+1, duration:'3:30', aggregate_rank:n+1, platform_count:n%2 ? 2 : 5,
      platforms:[{id:'netease_new',base:'netease',label:'网易云新歌',rank:1},
        ...sources.slice(0,n%2?2:5).map((base,k) => ({id:base,base,label:labels[k],rank:1+(n+100-k*11)%100}))]
    };
  });
  const full = {
    top100:rows('all'), category:'all', category_label:'综合热榜 Top 100',
    platform_lists:Object.fromEntries(sources.map(id=>[id,rows(id)])),
    platform_stats:sources.map((id,i)=>({id,label:labels[i],ok:true,count:100})),
    updated_str:'2026-01-01 15:30',
  };
  let result = full;
  let played, saved;
  window.fetch = async url => {
    if (!url.startsWith('/api/charts')) return Response.json({});
    check(url.includes('platforms=1'), 'must request native charts when opening the page');
    return Response.json(result);
  };
  startQueueFromList = (list,pos,context) => { played={list,pos,context}; };
  openAddToPlaylistModal = (list,title,name) => { saved={list,title,name}; };
  const first = () => $('#chartsResults li')?.dataset.tid;
  const tab = source => $('#chartPlatformPills [data-chart-source="'+source+'"]').click();
  switchView('charts'); await flush();
  check(first()==='all0', 'composite');
  check($('#chartsResults li:nth-child(2) .board-rank b').textContent==='2','not new releases');
  check($('#chartsResults .chart-album').textContent==='薄雾','show real album');
  check($('#chartsResults .chart-stat').textContent==='5','one lane per provider, no duplicate new releases');
  check($('#chartsHead .board-grid').children.length===5,'fixed comparison columns');
  check(!$('#chartsResults .chart-boards .source-emblem'),'no repeating service marks');
  check($('#chartsResults li:nth-child(2) .board-grid').children.length===5,'retain empty columns');
  check(chartBadgeCell({platforms:[{id:'pl',base:'qq',rank:2}]},['qq']).includes('歌单精选'),'no synthetic platform ranks');
  tab('qq');
  check($('#chartsResults .chart-stat').textContent==='12','separate aggregate rank');
  check(first()==='qq11' && $('#chartsResults .r-rank').textContent==='1','source-specific #1');
  check($('.chart-spot-title').textContent === $('#chartsResults .name').textContent, 'spotlight order');
  $('#chartsPlayAllBtn').click();
  check(played.pos===0 && played.list[0].track_id===first() && played.context==='charts:all:qq','play all');
  $('#chartsSaveBtn').click();
  check(saved.name.includes('QQ') && saved.list[0].track_id===first() && saved.list.length===100,'save full chart');
  $('#chartsSelectBtn').click();
  check(batchCtx.tracks.length===100 && batchCtx.tracks[0].track_id===first(),'select full chart');
  tab('netease');
  check(!batchCtx && first()==='netease0','clear previous batch');
  $('#navBackBtn').click();
  check(first()==='qq11','back to qq');
  $('#navFwdBtn').click();
  check(first()==='netease0','forward to netease');
  tab('kugou');
  check(first()==='kugou22','kugou');
  await loadCharts(true,'all');
  check(first()==='kugou22' && chartPlatformFilter==='kugou','refresh keeps platform');
  tab('qq');
  $('#chartsConsensusBtn').click();
  check(first()==='qq12' && $('#chartsResults .r-rank').textContent==='2','rank gaps after filtering');
  $('#chartsConsensusBtn').click();
  result = {...full, platform_lists:undefined};
  await loadCharts(true,'all');
  check(first()==='all11' && $('#chartsResults .r-rank').textContent==='1','legacy fallback reorders');
  check($('#chartsResults .chart-stat').textContent==='12','retain composite position on older caches');
  result = {...full, platform_lists:{netease:full.platform_lists.netease}};
  await loadCharts(true,'all');
  check(!first() && $('#chartsHead').hidden && $('#chartsPlayAllBtn').disabled,'no wrong-chart playback after missing refresh');
  result = full;
  await loadCharts(true,'all');
  tab('netease');
}

async function mobile() {
  E.fetchNetEasePlaylist = async id => ({tracks:[1,3].map(rank=>({
    id:id+rank, song_name:'Test '+rank, singers:'Fixture', rank, source:'netease_chart'
  }))});
  activeTab='discover';
  discoverSection='songs';
  $('#dsecRec').hidden=false;
  $('#discoverHomeArea').hidden=false;
  await showChart();
  check($('#discoverListTitle').textContent === '网易云热歌','native provider label');
  check($('#chartList li:nth-child(2) .track-rank').textContent==='03','reported mobile rank');
  updateNowPlayingUI({track_id:'demo', song_name:'风过山海间', singers:'蓝色水域', _resolvedSource:'网易云音乐'});
  const mark=$('#npSourceEmblem svg.source-emblem');
  check(mark && !$('#npSourceEmblem img'), 'mobile source vector');
  check($('#npSwitchSrcBtn').getAttribute('aria-label').includes('网易云'), 'accessible source name');
}

async function desktopLayout(page) {
  await page.setViewportSize({width:1634,height:1038});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
    const rect = sel => $(sel).getBoundingClientRect();
    applyGlassTuning();
    applyTheme('mist_blue',false);
    applyPolarity('light',false);
    AttuneFX.setMode('orbital_city');
    const panel = rect('#viewCharts'), player = rect('#player');
    check(panel.left===rect('#sidebar').right, 'chart backdrop reaches the sidebar');
    const inset=parseFloat(getComputedStyle($('#viewCharts')).paddingLeft);
    check(panel.left+inset===player.left && panel.right===player.right && panel.right<innerWidth,'align chart content to player');
    check(panel.bottom<player.top,'no player overlap');
    function checkInk() {
      check(getComputedStyle($('#viewCharts')).backgroundImage.includes('linear-gradient'), 'protect contrast at panel level');
      for (const selector of ['#chartsHeading','#chartsSub','#chartCatPills button','#chartPlatformPills button',
          '#chartsResults .name','#chartsResults .artist-link','#chartsResults .chart-album','#chartsResults .board-rank']) {
        check(getComputedStyle($(selector)).textShadow==='none','clear type in '+selector);
      }
      check(getComputedStyle($('#chartsResults .board-grid')).backgroundImage==='none','no glow behind individual ranks');
    }
    checkInk();
    document.documentElement.classList.add('has-wallpaper');
    wpDim=25; wpBlur=0; applyWallpaperTuning();
    for(const tone of ['auto','light','dark']){
      applyPolarity(tone,false);
      checkInk();
      const wall=getComputedStyle($('#appWallpaper'),'::after');
      check(wall.backgroundImage==='none' && wall.backgroundColor.endsWith('0.25)'),tone+' wallpaper respects opacity');
    }
    openCols={lyrics:true,comments:true,utility:false};syncDockColumnsUI(true);
    check(rect('#sideDock').width<innerWidth/3,'compact double dock');
    check(rect('#lyricsCol').left-rect('#viewCharts').right>=10,'space around dock splitter');
    check(rect('#chartsResultsWrap').width>0 && $('#chartsResultsWrap').scrollWidth<=$('#chartsResultsWrap').clientWidth+1,'chart grid fits');
  });
  await page.press('#dockResizer','Home');
  await page.evaluate(()=>{
    check($('#commentsCol').offsetWidth===220,'minimum comment width');
    check($('#cmtPlatTabs').scrollWidth<=$('#cmtPlatTabs').clientWidth+1,'comment tabs fit at minimum width');
    openCols.comments=false;syncDockColumnsUI(true);
    check($('#lyricsCol').offsetWidth>220 && $('#lyricsCol').offsetWidth<innerWidth/5,'solo width independent of pair');
  });
  const divider=await page.locator('#dockResizer').boundingBox();
  const before=await page.locator('#lyricsCol').boundingBox();
  await page.mouse.move(divider.x+3,120);
  await page.mouse.down();
  await page.mouse.move(divider.x+43,120,{steps:4});
  await page.mouse.up();
  await page.evaluate(width=>{
    check(Math.abs($('#lyricsCol').offsetWidth-width+40)<1,'resize follows pointer');
    check(+localStorage.getItem('attune_dock_single_w')===$('#lyricsCol').offsetWidth,'persist custom width');
    check(!document.body.classList.contains('dock-resizing'),'drag completed');
  },before.width);
}

(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const p=await launchApp(browser,'attune/web');
    await p.evaluate(desktop);
    for(const [width,height] of [[1450,860],[1240,760],[1110,720],[970,610],[879,690],[780,700]]) {
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{
        const area=$('#chartsResultsWrap');
        check(area.scrollWidth<=area.clientWidth+1,'chart row overflows');
        check(area.clientHeight>=110,'no space for tracks');
        const titles=$$('#chartsHead .board-grid > span'), ranks=$$('#chartsResults .row:first-child .board-grid > span');
        check(titles.length===ranks.length,'consistent grid');
        check(titles.every((title,i)=>Math.abs(title.getBoundingClientRect().x-ranks[i].getBoundingClientRect().x)<1),'column alignment');
        check($('#chartsResults .row .chart-boards').clientHeight>0,'comparison remains visible');
      });
      if(process.env.ATTUNE_CHART_SHOTS) await p.screenshot({path:process.env.ATTUNE_CHART_SHOTS+'/source-chart-'+width+'.png'});
    }
    await desktopLayout(p);
    await p.close();
    const m=await launchApp(browser,'mobile/www');
    await m.setViewportSize({width:320,height:700});
    await m.evaluate(mobile);
    console.log('PASS chart UI, rank metadata, queue, filter, refresh, navigation, batch, mobile and legacy cache');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
