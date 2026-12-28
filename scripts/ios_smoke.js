// Inserted only in the disposable simulator build. No online services, media
// samples, Apple credentials or developer fixtures are used.
(() => {
  'use strict';
  window.__attuneQuietLaunch=true;
  localStorage.setItem('attune_launch_play_v1','0');
  localStorage.setItem('attune_mob_last_queue_v1',JSON.stringify({cleared:true,tracks:[]}));
  Object.defineProperty(navigator,'onLine',{value:false,configurable:true});
  const offline=async()=>{throw new TypeError('offline fixture');};
  window.fetch=offline;
  const http=window.Capacitor?.Plugins?.CapacitorHttp;
  if (http) http.request=offline;
  let step='startup', lastError='';
  const el=selector=>document.querySelector(selector);
  const delay=n=>new Promise(resolve=>setTimeout(resolve,n));
  const record=(stage,values={})=>{
    step=stage;
    const audio=el('#audioDirect');
    window.__attuneIOSResult=JSON.stringify({step,platform:window.Capacitor?.getPlatform?.(),
      rows:document.querySelectorAll('#libTrackList .t-row').length,
      media:audio?.readyState,error:audio?.error?.code,time:audio?.currentTime,lastError,...values});
  };
  window.addEventListener('error',e=>{lastError=String(e.message || '').slice(0,170);});
  async function wait(label,test) {
    for (let i=0;i<125;i++) {
      record(label);
      if (test()) return;
      await delay(120);
    }
    throw new Error('timeout at '+label);
  }
  window.addEventListener('load',async()=>{
    try {
      await wait('bridge',()=>window.Capacitor?.getPlatform?.()==='ios' &&
        window.Capacitor.Plugins.AttuneLyrics?.listMusic && el('#stbMine'));
      const bridge=window.Capacitor.Plugins.AttuneLyrics;
      const result=await bridge.listMusic();
      if (result.tracks.length!==2) throw new Error('local tracks '+result.tracks.length);
      await bridge.configurePlayback({mix:true});
      await bridge.setLyricsAwake({enabled:true});
      await bridge.setLyricsAwake({enabled:false});
      el('#stbMine').click();
      el('[data-lib="downloads"]').click();
      await wait('library',()=>el('#iosImport').offsetWidth>0 && document.querySelectorAll('#libTrackList .t-row').length===2);
      await delay(900);
      const media=el('#audioDirect');
      const ended=[];
      media.addEventListener('ended',()=>ended.push(el('#npTitle').textContent),true);
      el('#libPlayAllBtn').click();
      await wait('first',()=>media.currentTime>0.16 && !media.paused && el('#npTitle').textContent.startsWith('01'));
      if (/\/Documents\/Music|file:\/\//.test(localStorage.getItem('attune_mob_last_queue_v1')||'')) throw new Error('path in snapshot');
      await wait('advance',()=>media.currentTime>0.16 && !media.paused && el('#npTitle').textContent.startsWith('02'));
      if (ended.length!==1 || !ended[0].startsWith('01')) throw new Error('first did not end');
      await wait('finish',()=>ended.length===2);
      if (!ended[1].startsWith('02')) throw new Error('second did not end');
      record('passed',{ended,standalone:true,width:innerWidth,height:innerHeight});
    } catch (error) {
      record('failed',{at:step,reason:String(error).slice(0,220)});
    }
  });
})();
