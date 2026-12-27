// Included only by stage.py in a different Android application. This observer
// doesn't supply audio, mock HTTP, move the clock or choose a winning source.
(() => {
  const api=window.Capacitor?.Plugins?.AttuneField;
  const key='attune_field', reportKey=key+'_report', listsKey=key+'_lists';
  const screen=document.createElement('dialog');
  screen.id='fieldDialog';
  screen.setAttribute('aria-labelledby','fieldTitle');
  screen.innerHTML='<div><h3 id="fieldTitle">移动网络连播测试</h3><button id="fieldClose">关闭</button></div>'+
    '<p id="fieldHint"></p><section id="fieldSetup">'+
    '<label>电脑同步歌单<select id="fieldList"></select></label>'+
    '<div><label>从第几首开始<input id="fieldFrom" type="number" min="1" value="1" inputmode="numeric"></label>'+
    '<label>连续播放<select id="fieldCount"><option value="2">2 首</option><option value="3" selected>3 首</option>'+
    '<option value="5">5 首</option><option value="10">10 首</option></select></label></div>'+
    '<p id="fieldSource"></p><button id="fieldSync">从电脑同步歌单</button>'+
    '<button id="fieldStart">清除测试缓存并连播</button></section>'+
    '<output id="fieldReport"></output><div><button id="fieldCopy">复制结果</button><button id="fieldStop">结束测试</button></div>';
  document.body.append(screen);
  const entry=document.createElement('button');
  entry.id='fieldEntry';
  entry.textContent='移动网络连播测试';
  $('#libTabs').before(entry);
  const note=text=>$('#fieldHint').textContent=text;
  const read=()=>loadJSON(listsKey,{lists:[]});
  const fieldList=$('#fieldList'), fieldFrom=$('#fieldFrom');
  let run=null, clock, starting=false;
  const original=E.syncWithLan;
  // This installation never pushes a test queue to a user's library. New
  // desktops exclude matching downloads. Older ones receive an empty payload.
  E.syncWithLan=async ({lanUrl})=>{
    const result=await original({lanUrl,catalogueOnly:true});
    const lists=(result.merged.playlists || []).map(p=>({
      name:p.name,tracks:(p.tracks || []).filter(t=>t?.song_name && !t.localUri && !t.is_local &&
        t.source_id!=='LocalLibrary' && !/^local:/.test(t.track_id)).map(t=>({
        song_name:t.song_name,singers:t.singers || '未知艺人',_syncTitle:true,
      })),
    })).filter(p=>p.tracks.length>1);
    saveJSON(listsKey,{lists,filtered:result.excludedDownloads});
    result.desktopTracks=[];
    result.sources=[];
    return result;
  };
  $('#hubPair').closest('.hub-pair').hidden=true;
  $('#handoffPushBtn').closest('.handoff-grid').hidden=true;
  $('#syncModeTabs').closest('.card').hidden=true;
  window.addEventListener('attune-field-ready',()=>{
    if (!$('#syncSubOverlay').hidden) closeSyncSubPage();
    if (!settings.hidden) closeSettingsOverlay();
    switchTab('library');
    show();
    if (!read().lists.length) note('没找到含两首以上未下载曲目的歌单。请换一张歌单后重新同步。');
  });
  $('#fieldSync').onclick=()=>{screen.close();$('#mineQuickSyncBtn').click();};
  $('#playerDesktopBtn').setAttribute('aria-label','读取电脑歌单');
  $('#playerDesktopBtn').title='读取电脑歌单';
  $('#playerDesktopBtn').onclick=show;
  $('#fieldClose').onclick=()=>screen.close();
  function report(text) {
    $('#fieldReport').textContent=text;
    $('#fieldCopy').hidden=!text;
    if (text) localStorage.setItem(reportKey,text);
  }
  function show() {
    const data=read();
    fieldList.replaceChildren(...data.lists.map((p,i)=>new Option(p.name+' · '+p.tracks.length+' 首',String(i))));
    for (const item of screen.querySelectorAll('#fieldSetup > :not(#fieldSync)')) item.hidden=!data.lists.length;
    $('#fieldSync').textContent=data.lists.length ? '重新同步歌单' : '从电脑同步歌单';
    $('#fieldStart').disabled=!data.lists.length || starting;
    $('#fieldSetup').hidden=!!run;
    $('#fieldStop').hidden=!run;
    note(run ? '正在测试。保持移动网络，不要切歌或拖动进度。' : !data.lists.length ?
      '先用同一 Wi-Fi 同步一张至少有两首未下载曲目的歌单，然后断开电脑。' :
      '断开电脑，关闭 Wi-Fi 和 VPN。本次会停止当前播放、清空独立测试版的音频缓存，并使用移动数据。');
    $('#fieldSource').textContent=data.filtered ? '已排除桌面下载目录里的同名曲目。' :
      '电脑端未核对下载目录。请选两首以上从未下载的歌，报告会注明未核对。';
    if (data.lists.length) {fieldFrom.value=1;selection();}
    report(localStorage.getItem(reportKey) || '');
    if (!screen.open) screen.showModal();
  }
  function selection() {
    const rows=read().lists[Number(fieldList.value)]?.tracks || [];
    fieldFrom.max=String(Math.max(1,rows.length-1));
    const i=Number(fieldFrom.value)-1;
    const names=rows.slice(i,i+Number($('#fieldCount').value)).map(t=>t.song_name);
    $('#fieldStart').textContent=names.length>1 ? '清除测试缓存并连播 '+names.length+' 首' : '请选择至少两首';
    $('#fieldStart').disabled=starting || !Number.isInteger(i) || i<0 || names.length<2;
    $('#fieldStart').title=names.join(' / ');
    $('#fieldPreview').textContent=names.join('  ·  ');
  }
  const preview=document.createElement('p');
  preview.id='fieldPreview';
  $('#fieldSource').after(preview);
  fieldList.onchange=()=>{fieldFrom.value=1;selection();};
  fieldFrom.oninput=$('#fieldCount').onchange=selection;
  entry.onclick=show;
  $('#fieldCopy').onclick=async()=>{
    try {await navigator.clipboard.writeText($('#fieldReport').textContent);note('已复制，结果中不含歌名和链接。');}
    catch {note('长按下方结果即可选择复制。');}
  };
  $('#fieldStart').onclick=async()=>{
    if (run || starting) return;
    const data=read(), i=Number(fieldFrom.value)-1;
    const tracks=data.lists[Number(fieldList.value)]?.tracks?.slice(i,i+Number($('#fieldCount').value)) || [];
    if (!Number.isInteger(i) || i<0 || tracks.length<2 || tracks.some(t=>!t.song_name || isDownloaded(t) || deviceDownloadFor(t,true))) {
      note('请重新选择至少两首没有下载过的歌曲。');
      return;
    }
    starting=true;
    $('#fieldStart').disabled=true;
    try {
      if (!api) throw Error('当前设备不支持真机验证');
      const before=await api.inspect();
      if (before.problem) throw Error(before.problem);
      note('正在清理独立测试版缓存…');
      ++playReq;
      mediaOperation?.abort();
      activeAudio.pause();
      discardNextAudio();
      stopMetadataWarmup();
      cancelAutoAdvance();
      releaseStandby();
      deskLink=null;
      E.resetPhoneSearch();
      const clean=await api.prepare();
      if (clean.problem || !clean.monitoring || clean.cacheBytes!==0) throw Error(clean.problem || '临时缓存未清空');
      const plan={filtered:!!data.filtered,tracks:tracks.map(t=>({song_name:t.song_name,singers:t.singers}))};
      sessionStorage.setItem(key,JSON.stringify(plan));
      localStorage.setItem('attune_mob_last_queue_v1',JSON.stringify({cleared:true,tracks:[]}));
      localStorage.removeItem('attune_mob_lan_url');
      report('正在重载播放器，尚无播放结论');
      location.reload();
    } catch (e) {
      if (api) try {await api.finish();} catch {}
      note(e.message || '准备失败');
      starting=false;
      $('#fieldStart').disabled=false;
    }
  };
  const elapsed=()=>performance.now()-run.start;
  const current=()=>run?.items[run.idx];
  function lines(r,title) {
    return ['知音 '+APP_VERSION+' · '+title,'移动数据 · 已清空测试音频缓存 · '+(r.filtered?'桌面同名下载已排除':'桌面下载未核对'),
      ...r.items.map((x,i)=>(i+1)+'  '+(x.source || '等待')+'  '+Math.round(x.end || 0)+' / '+Math.round(x.duration || 0)+
        ' 秒  '+(x.done?'播完':x.begin!=null?'播放中':'未播放')+(x.gap!=null?'  等待 '+x.gap+' ms':'')+
        (x.stalls?'  缓冲 '+x.stalls+' 次':''))].join('\n');
  }
  function draw() {
    if (!run) return;
    report(lines(run,'验证中'));
    entry.textContent='连播验证中 · '+Math.min(run.idx+1,run.items.length)+' / '+run.items.length+'  查看详情';
  }
  async function end(reason='') {
    const r=run;
    if (!r) return;
    run=null;
    window.attuneFieldRunning=false;
    clearInterval(clock);
    let final;
    try {final=await api.finish();} catch {}
    if (!final?.monitoring || final.problem) reason=final?.problem || reason || '无法确认网络';
    if (reason) {
      mediaOperation?.abort();
      activeAudio.pause();
      discardNextAudio();
      cancelAutoAdvance();
    }
    const ok=!reason && r.items.every(x=>x.done);
    const title=ok ? (r.items.some(x=>x.stalls || x.gap>3000) ? '完整播完，有等待' : '连续播完') : '未通过 · '+(reason || '未播完');
    report(lines(r,title));
    entry.textContent='连播报告 · '+(ok ? '已完成' : '未通过');
    show();
  }
  $('#fieldStop').onclick=()=>end('手动结束');
  function unexpected() {
    if (desktopSession() || currentStream?.local || currentStream?.desktop || currentStream?.recording?.localUri)
      return '混入本地或电脑音频';
    if (qIdx!==run.idx || curTrack()?.song_name!==run.plan[run.idx].song_name) return '歌曲被跳过或顺序改变';
    if (activeAudio.playbackRate!==1) return '播放速度发生变化';
    return '';
  }
  audioDirect.addEventListener('playing',()=>{
    if (!run) return;
    const error=unexpected();
    if (error) return void end(error);
    const x=current();
    if (x.begin==null) {
      if (audioDirect.currentTime>1.5) return void end('从中间开始播放');
      x.begin=elapsed();
      x.gap=Math.round(x.begin-run.last);
    }
    x.playing=true;
    x.source=(currentStream?.recording?.source || '在线').replace(/[^\w-]/g,'').slice(0,24) || '在线';
    draw();
  },true);
  audioDirect.addEventListener('waiting',()=>{
    if (run && current()?.playing) {current().stalls++;current().playing=false;}
  },true);
  audioDirect.addEventListener('seeking',()=>{
    if (run && current()?.begin!=null && Math.abs(audioDirect.currentTime-current().end)>2)
      void end('检测到跳转进度');
  },true);
  audioDirect.addEventListener('timeupdate',()=>{
    if (!run || current()?.begin==null || qIdx!==run.idx) return;
    current().end=audioDirect.currentTime;
    if (Number.isFinite(audioDirect.duration)) current().duration=audioDirect.duration;
    if (currentStream?.recording?.source) current().source=currentStream.recording.source.replace(/[^\w-]/g,'').slice(0,24);
  },true);
  audioDirect.addEventListener('ended',()=>{
    if (!run || !audioDirect.ended) return;
    const x=current(), error=unexpected();
    if (error) return void end(error);
    const d=audioDirect.duration, actual=elapsed();
    const expected=E.trackSeconds(currentStream?.recording || {});
    if (!currentStream || x.begin==null || !x.source || !Number.isFinite(d) || d<10 || audioDirect.error ||
        audioDirect.currentTime<d-1 || actual-x.begin<d*980-1000 ||
        expected>0 && Math.abs(d-expected)>Math.max(4,expected*.04) ||
        E.truncatedAudio(curTrack(),d,currentStream.recording)) return void end('无法确认整首播放');
    x.end=audioDirect.currentTime;
    x.duration=d;
    x.done=true;
    run.last=actual;
    if (++run.idx===run.items.length) void end();
    else draw();
  },true);
  async function verify() {
    const r=run;
    if (!r || r.polling) return;
    r.polling=true;
    try {
      const status=await api.inspect();
      if (r!==run) return;
      if (!status.monitoring || status.problem) return void end(status.problem || '网络检测中断');
      const x=current();
      if (x.begin==null && elapsed()-r.last>45000) return void end('45 秒内未能起播');
      if (x.begin!=null && elapsed()-x.begin-x.end*1000>45000) return void end('播放中断或暂停过久');
      draw();
    } catch {if (r===run) void end('无法核实网络');}
    finally {r.polling=false;}
  }
  async function resume() {
    const raw=sessionStorage.getItem(key);
    if (!raw) return;
    sessionStorage.removeItem(key);
    let plan;
    try {
      plan=JSON.parse(raw);
      const status=await api.inspect();
      if (!status.monitoring || status.problem || status.elapsed>30000) throw Error(status.problem || '连播准备已过期');
      if (!Array.isArray(plan.tracks) || plan.tracks.length<2 || plan.tracks.length>10) throw Error('没有可用的测试歌单');
      if (plan.tracks.some(t=>!t.song_name || isDownloaded(t) || deviceDownloadFor(t,true)))
        throw Error('歌单中已有本机下载');
    } catch(e) {
      if (api) try {await api.finish();} catch {}
      report('测试未启动 · '+e.message);
      show();
      return;
    }
    // Rebuild from title and optional credit only. Disable all LAN operations
    // for this observation, including manual pairing and handoff requests.
    deskLink=null;
    window.attuneFieldRunning=true;
    repeatMode='off';
    shuffleOn=false;
    const rows=plan.tracks.map((t,i)=>({song_name:t.song_name,singers:t.singers,_syncTitle:true,id:'field-'+i}));
    run={items:rows.map(()=>({end:0,stalls:0})),plan:rows,idx:0,start:performance.now(),last:0,filtered:plan.filtered};
    draw();
    clock=setInterval(verify,1300);
    startQueue(rows,0,true);
    switchTab('player');
  }
  resume();
})();
