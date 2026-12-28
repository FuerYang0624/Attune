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
  async function wait(label,test,attempts=450) {
    for (let i=0;i<attempts;i++) {
      record(label);
      if (await test()) return;
      await delay(120);
    }
    throw new Error('timeout at '+label);
  }
  window.addEventListener('load',async()=>{
    try {
      await wait('bridge',()=>window.Capacitor?.getPlatform?.()==='ios' &&
        window.Capacitor.Plugins.AttuneLyrics?.listMusic && el('#stbMine'));
      const bridge=window.Capacitor.Plugins.AttuneLyrics;
      const variants=window.ATTUNE_ICONS;
      if (variants.length<2) throw new Error('icon catalogue');
      const initial=await bridge.setLauncherIcon({id:variants[0].id,checkOnly:true});
      if (!initial.matches || initial.changed) throw new Error('unexpected launcher change');
      await bridge.setLauncherIcon({id:variants[1].id,checkOnly:true});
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
      pauseListening();
      await wait('fixture',()=>window.__attunePort>0);
      const base='http://127.0.0.1:'+window.__attunePort;
      const prefix=await bridge.readAudioPrefix({url:base+'/probe.wav'});
      if (atob(prefix.bytes).length!==4096) throw new Error('prefix length');
      const saved=await bridge.saveAudio({url:base+'/save.wav',name:'03 已保存 - 测试',seconds:3});
      if (saved.added!==1 || (await bridge.listMusic()).tracks.length!==3) throw new Error('invalid audio save');
      const url=base+'/queue.wav',ticket='offline-fixture';
      await AudioCache.warmAudioPrefix({url,ticket});
      let bytes=0;
      await wait('buffering',async()=>{
        const s=await AudioCache.audioPrefixStatus({url,ticket});
        bytes=s.bytes;
        return fullyBuffered(s);
      });
      // The fixture accepts just one request per file. Any refetch during
      // offline playback will fail even if the device thinks it has a route.
      const title={song_name:'04 已预读',singers:'测试',_syncTitle:true,duration_sec:24};
      keepActiveTicket(title,{url,prefixId:ticket,sourceLabel:'测试',quality:'high'});
      startQueue([title],0,true);
      await wait('cached',()=>!media.paused && media.currentTime>0.2 && el('#npTitle').textContent.startsWith('04'));
      if (!media.currentSrc.includes('AttunePlaybackV1')) throw new Error('missing local cache route');
      await wait('complete',()=>ended.length===3,500);
      if (!ended[2].startsWith('04')) throw new Error('cached track failed to end');
      pauseListening();
      record('passed',{ended,standalone:true,bytes,width:innerWidth,height:innerHeight});
    } catch (error) {
      record('failed',{at:step,reason:String(error).slice(0,220)});
    }
  });
})();
