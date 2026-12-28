'use strict';

// Keep the queue, retry and prefetch logic on one clock. On Android the
// optional shared player uses the same opaque, already validated media routes
// without making Chromium take exclusive audio focus from a second app.
window.AttuneSharedAudio = function sharedAudio(html, native) {
  const ios=window.Capacitor?.getPlatform?.()==='ios' ? window.Capacitor?.Plugins?.AttuneLyrics : null;
  const toggle=document.getElementById('mixPlayback');
  const android=!!(native?.sharedPlayback && native.addListener && !ios);
  if (!android && !ios?.configurePlayback) return html;
  const pref='attune_mix_playback_v1';
  toggle.closest('label').hidden=false;
  toggle.checked=true;
  try { toggle.checked=localStorage.getItem(pref)!=='0'; } catch {}
  const configure=()=>ios?.configurePlayback({mix:toggle.checked}).catch(()=>{
    toggle.closest('label').hidden=true;
  });
  toggle.onchange=()=>{
    try { localStorage.setItem(pref,toggle.checked?'1':'0'); } catch {}
    configure();
  };
  configure();
  if (!android) return html;

  let id='', seq=0, nextUrl='', localUri='', speed=1, hold=0, timestamp=0, duration=NaN;
  let paused=true, ended=false, seeking=false, error=null, ready=0, pending, starting=false;
  // Use DOM dispatch ordering. Capture observers (resume position and the
  // field tester) must see the ending track before the queue listener runs.
  const events=document.createDocumentFragment();
  const send=name=>events.dispatchEvent(new Event(name));
  const abort=()=>new DOMException('播放已取消','AbortError');
  const settle=reason=>{
    const p=pending;
    pending=null;
    if (!p) return;
    if (reason) p.reject(reason); else p.resolve();
  };
  const now=()=>Math.max(0,Math.min(duration || Infinity,hold +
    (paused || seeking || ready<3 ? 0 : Math.min(.35,(performance.now()-timestamp)/1000)*speed)));
  const mark=time=>{ hold=time; timestamp=performance.now(); };
  const command=(action,extra={})=>{
    const token=id;
    if (!token) return;
    native.sharedPlayback({id:token,action,...extra}).catch(()=>{
      if (token===id && action!=='stop') receive({id:token,type:'error'});
    });
  };
  const stop=()=>{
    if (!id) return;
    command('stop');
    id='';
    starting=false;
    settle(abort());
  };
  const web=()=>{
    stop();
    if (nextUrl) html.src=nextUrl;
    else html.removeAttribute('src');
    html.playbackRate=speed;
    html.load();
  };
  for (const name of ['loadedmetadata','durationchange','canplay','play','playing','pause','ended',
      'seeked','seeking','ratechange','timeupdate','error','waiting','stalled','emptied']) {
    html.addEventListener(name,()=>{ if (!id) send(name); });
  }

  function receive(e) {
    if (!id || id!==e.id) return;
    if (e.type==='error') {
      // Unsupported decoder before playback. Reuse the same URL and cache,
      // never replace a playing track merely because a preload failed.
      if (!ready) return web();
      error={code:3};
      settle(Object.assign(new Error('音频解码中断'),error));
      send('error');
      return;
    }
    if (Number.isFinite(e.positionMs) && (!seeking || e.type==='seeked')) mark(e.positionMs/1000);
    switch (e.type) {
      case 'ready':
        duration=e.durationMs>0 ? e.durationMs/1000 : NaN;
        ready=3;
        send('durationchange');
        send('loadedmetadata');
        send('canplay');
        break;
      case 'playing':
        if (!starting && paused) return;
        starting=false;
        if (paused) {
          paused=false; ended=false;
          send('play');
        }
        if (paused) return;
        ready=4;
        send('playing');
        settle();
        break;
      case 'timeupdate': send('timeupdate'); break;
      case 'waiting': ready=2; send('waiting'); break;
      case 'seeked': seeking=false; send('seeked'); send('timeupdate'); break;
      case 'ended':
        if (paused || ended) return;
        ended=true; paused=true; ready=2;
        send('timeupdate');
        send('ended');
        break;
    }
  }
  let supported=true;
  const listening=Promise.resolve(native.addListener('sharedAudioState',receive)).catch(()=>{supported=false;});
  native.getAudioState?.().then(state=>{
    if (state.shared===false) {supported=false;toggle.closest('label').hidden=true;}
  }).catch(()=>{});

  Object.assign(events, {
    setDownloadURI(uri) { localUri=uri || ''; },
    removeAttribute(key) { if (key==='src') { nextUrl='';localUri=''; } },
    load() {
      stop();
      if (!nextUrl || !supported || !toggle.checked ||
          (!localUri && !/\/_attune_media\/[a-z0-9-]+$/i.test(nextUrl))) return web();
      id=Date.now()+'-'+(++seq);
      const token=id;
      if (html.hasAttribute('src')) {html.pause();html.removeAttribute('src');html.load();}
      paused=true; ended=false; seeking=false; ready=0; error=null; duration=NaN; mark(0);
      listening.then(()=>{
        if (id!==token) return;
        if (!supported) return web();
        command('load',{route:nextUrl,uri:localUri,rate:speed});
      });
    },
    play() {
      if (!id) return html.play();
      if (!paused) return Promise.resolve();
      if (pending) return pending.promise;
      if (!ready || error) return Promise.reject(abort());
      if (ended) this.currentTime=0;
      const p={};
      p.promise=new Promise((resolve,reject)=>{p.resolve=resolve;p.reject=reject;});
      pending=p;
      starting=true;
      command('play');
      return p.promise;
    },
    pause() {
      if (!id) return html.pause();
      if (paused && !starting) return;
      const wasPlaying=!paused;
      mark(now());
      paused=true;starting=false;
      command('pause');
      settle(abort());
      if (wasPlaying) send('pause');
    }
  });
  return Object.defineProperties(events, {
    src:{get:()=>id?nextUrl:html.src,set:url=>{nextUrl=url;}},
    shared:{get:()=>!!id},
    duration:{get:()=>id?duration:html.duration},
    paused:{get:()=>id?paused:html.paused},
    ended:{get:()=>id?ended:html.ended},
    readyState:{get:()=>id?ready:html.readyState},
    buffered:{get:()=>id?{length:0}:html.buffered},
    seeking:{get:()=>id?seeking:html.seeking},
    error:{get:()=>id?error:html.error},
    currentTime:{get:()=>id?now():html.currentTime,set:value=>{
      if (!id) { html.currentTime=value;return; }
      if (!ready || !Number.isFinite(value)) return;
      mark(Math.min(duration || Infinity, Math.max(0,value)));
      ended=false;seeking=true;
      send('seeking');
      command('seek',{positionMs:Math.round(hold*1000)});
    }},
    playbackRate:{get:()=>id?speed:html.playbackRate,set:value=>{
      if (!id) html.playbackRate=value;
      if (value===speed) return;
      if (id) mark(now());
      speed=value;
      if (id && ready) {command('rate',{rate:speed});send('ratechange');}
    }}
  });
};
