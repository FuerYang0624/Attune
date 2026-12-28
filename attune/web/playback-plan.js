// One selection contract in the desktop renderer and both mobile shells.
// A catalogue entry is a search lead. Only the platform resolver can obtain
// and verify a stream. Results are passed once, never saved in a playlist.
(function(global) {
  'use strict';
  const tier={hires:4,lossless:3,high:2,standard:1,unknown:0};
  function compare(a,b,quality=t=>t.quality_tier) {
    return Number(!!a.is_preview)-Number(!!b.is_preview) ||
      Number(!!a.catalog_only)-Number(!!b.catalog_only) ||
      (tier[quality(b)] || 0)-(tier[quality(a)] || 0) ||
      Number(!!b.cover_url)-Number(!!a.cover_url);
  }
  // Only fold known band aliases. Stripping arbitrary artist suffixes
  // could silently combine an artist and a different group.
  function leadArtist(value) {
    const name=String(value || '').normalize('NFKC').toLowerCase().split(/[\/,&、，]/)[0].trim();
    return /^gala\s*[乐樂][队隊]$/.test(name) ? 'gala' : name;
  }
  function fitsDuration(a,b) {
    const left=Number(a.duration_sec),right=Number(b.duration_sec);
    return !(left>0 && right>0) || Math.abs(left-right)<=Math.min(12,Math.max(4,Math.max(left,right)*.07));
  }
  // Most IDs can be re-resolved locally. A directory or an untrusted
  // transferred ID needs a recording match even if it has a cover and lyrics.
  function directoryOnly(row) {
    if (!row?.catalog_only || row.localUri || row.is_local) return false;
    return !(row._alts || row._merged_sources || []).some(r=>!r.is_preview && !r.catalog_only && !r._syncTitle);
  }
  function feedback() {
    const box=document.createElement('div');
    box.className='track-check';
    box.hidden=true;
    const note=document.createElement('span'),button=document.createElement('button');
    note.setAttribute('role','status');
    note.setAttribute('aria-live','polite');
    button.type='button';
    box.append(note,button);
    let dismissal;
    return (message,action,retry=false)=>{
      clearTimeout(dismissal);
      if (!message) {
        box.hidden=true;
        button.onclick=null;
        note.textContent='';
        return;
      }
      if (!box.isConnected) document.body.appendChild(box);
      box.hidden=false;
      box.classList.toggle('checking',!retry);
      note.textContent=message;
      button.textContent=retry ? '重试' : '取消';
      button.onclick=action;
      if (retry) dismissal=setTimeout(()=>{box.hidden=true;button.onclick=null;},4500);
    };
  }
  function selector(show=feedback()) {
    let current;
    function cancel() {
      if (current) {
        clearTimeout(current.timer);
        current.controller.abort();
        current=null;
      }
      show();
    }
    async function choose(item,resolve,commit) {
      cancel();
      const controller=new AbortController();
      const request={controller};
      current=request;
      request.timer=setTimeout(()=>show('正在匹配 · '+item.song_name,cancel),220);
      let result;
      try {
        result=await resolve(controller.signal);
        if (!result || result.is_preview || result.catalog_only) throw Error('unavailable');
      } catch (e) {
        if (current!==request) return false;
        clearTimeout(request.timer);
        current=null;
        if (e?.name==='AbortError') {show();return false;}
        const message=e?.code==='NETWORK' ? '网络连接不稳定' :
          e?.code==='PREVIEW' ? '暂时只有试听片段' : e?.code==='RESTRICTED' ? '平台限制了播放' : '暂未匹配到完整版本';
        show(message,()=>choose(item,resolve,commit),true);
        return false;
      }
      if (current!==request) return false;
      clearTimeout(request.timer);
      current=null;
      show();
      commit(result);
      return true;
    }
    return {choose,cancel};
  }
  // System input notifications carry only a boolean. Keep a resume ticket
  // for the exact player and track that were audible when input started.
  function recording({media, identity, resume, delay=380}) {
    let active=false, ticket=null, timer=0, recent=null, manual=false;
    const snapshot=()=>({audio:media(),key:identity(),time:Date.now()});
    const current=t=>t && t.key!=null && t.audio===media() && t.key===identity() && !t.audio.ended && !t.audio.error;
    function cancel() {
      manual=true;
      recent=ticket=null;
      clearTimeout(timer);
    }
    function paused() {
      // On iOS AVAudioSession may pause WebKit just before it reports
      // an interruption. Only a very recent, non-user pause can count.
      if (!active && !manual && !media().ended) recent=snapshot();
    }
    function started() {
      if (active) {
        media().pause();
        return false;
      }
      manual=false;
      recent=ticket=null;
      clearTimeout(timer);
      return true;
    }
    function change(event={}) {
      if (typeof event.active!=='boolean') return;
      if (event.active) {
        clearTimeout(timer);
        if (active) return;
        active=true;
        const audio=media();
        if (!audio.paused && !audio.ended) {
          ticket=snapshot();
          audio.pause();
        } else if (event.interrupted && current(recent) && Date.now()-recent.time<900) {
          ticket=recent;
        }
        recent=null;
        return;
      }
      if (!active) return;
      active=false;
      if (event.canResume===false || !current(ticket)) {cancel();return;}
      timer=setTimeout(()=>{
        const prior=ticket;
        ticket=null;
        if (!active && current(prior) && prior.audio.paused) resume();
      },delay);
    }
    return {change,cancel,paused,started,get active(){return active;},get pending(){return !!ticket;}};
  }
  // Bound speculation to visible rows and a small scroll margin. Neither
  // a late provider nor a finished probe is allowed to select or reorder a song.
  function checks({rows,resolve,render,tier,ready=()=>true}) {
    const button=document.getElementById('checkAudio');
    const observed=new Map(), visibleNodes=new Set();
    const results=new Map(), pending=new Map(), failures=new Map(), addresses=new Map();
    let active=false, timer=0, frame=0, generation=0, paused=false;
    const key=t=>JSON.stringify([t.source_id || t.source,t.track_id || t.id,t.song_name,t.singers,
      t.album,t.duration_sec,t.localUri,t._syncTitle,t._manualSource]);
    const alternatives=t=>t._alts || t._merged_sources || [];
    const attempt=t=>JSON.stringify([key(t),t.token,alternatives(t).map(a=>[key(a),a.token])]);
    const failure=t=>failures.get(attempt(t));
    function checked(t) {
      for (const row of [t,...alternatives(t)]) {
        const entry=results.get(key(row));
        if (entry && entry.tier===tier() && fitsDuration(t,row)) return entry;
      }
    }
    const visible=list=>active ? list.filter(checked) : list;
    const update=()=>{
      button.setAttribute('aria-pressed',String(active));
      button.textContent=active ? '返回全部' : '只看可播';
      button.disabled=!active && !rows().some(t=>!t.is_preview);
    };
    const candidates=()=>rows().filter(t=>!t.is_preview && !checked(t) && !failure(t));
    const offline=()=>navigator.onLine===false || rows().filter(t=>!t.is_preview).every(t=>failure(t)?.network);
    const message=()=>{
      const count=visible(rows()).length;
      if (candidates().length) return '核验中 · '+count+' 首可播';
      if (count) return '已核验 '+count+' 首';
      return offline() ? '网络暂不可用' : '暂未匹配';
    };
    const empty=()=>candidates().length ? '正在检查音频和时长…' : offline()
      ? '请检查网络连接，或播放已完整缓存的歌曲' : '没有匹配到完整版本，返回全部可查看其他录音';
    const notify=()=>{
      if (active && !frame) frame=requestAnimationFrame(()=>{frame=0;render();});
    };
    function schedule(ms=240) {
      if (!paused && !document.hidden && !timer) timer=setTimeout(pump,ms);
    }
    function repaint() {
      for (const [node,{item,paint}] of observed) {
        if (!node.isConnected) {
          observer?.unobserve(node);
          observed.delete(node);
          visibleNodes.delete(node);
        } else paint(checked(item)?.label || '');
      }
    }
    const observer=global.IntersectionObserver && new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if (isIntersecting && observed.has(target)) visibleNodes.add(target);
        else visibleNodes.delete(target);
      }
      schedule();
    },{rootMargin:'96px 0px'});
    function watch(node,item,paint=()=>{}) {
      observed.set(node,{item,paint});
      paint(checked(item)?.label || '');
      if (observer) observer.observe(node);
      else visibleNodes.add(node);
      paused=false;
      schedule();
    }
    function remember(map,id,value) {
      map.set(id,value);
      if (map.size<=256) return;
      // A long live result set must not evict its own first rows and
      // repeatedly check them. Pin only lightweight verdicts for this list.
      const identity=map===results ? key : attempt;
      const inUse=new Set([...visibleNodes].map(node=>observed.get(node)?.item).filter(Boolean).map(identity));
      if (active) for (const row of rows()) inUse.add(identity(row));
      for (const old of map.keys()) {
        if (map.size<=256) break;
        if (!inUse.has(old)) map.delete(old);
      }
    }
    function probe(item) {
      const id=key(item), version=attempt(item), quality=tier(), run=generation;
      const controller=new AbortController();
      const job={controller,promoted:false};
      pending.set(id,job);
      const timeout=setTimeout(()=>controller.abort(),15000);
      job.task=Promise.resolve().then(()=>resolve(item,controller.signal,true)).then(stream=>{
        if (run!==generation || controller.signal.aborted || quality!==tier()) return;
        if (!stream || stream.is_preview || stream.catalog_only || stream.unverified) return;
        const lossless=stream.verified_lossless || stream.verifiedLossless;
        const label=lossless ? ((stream.quality_tier || stream.quality)==='hires' ? 'Hi-Res' : '无损') : '可播';
        remember(results,id,{id,label,tier:quality});
        const now=Date.now();
        for (const [ref,value] of addresses) if (value.until<=now) addresses.delete(ref);
        if (addresses.size>=64) addresses.delete(addresses.keys().next().value);
        addresses.set(id,{stream,until:now+30000});
        return stream;
      }).catch(error=>{
        job.error=error;
      }).finally(()=>{
        clearTimeout(timeout);
        if (pending.get(id)!==job) return;
        pending.delete(id);
        if (run!==generation) return;
        if (!checked(item) && !(controller.signal.aborted && job.promoted)) {
          const network=controller.signal.aborted || job.error?.code==='NETWORK' || navigator.onLine===false ||
            ['AbortError','TypeError'].includes(job.error?.name);
          remember(failures,version,{network});
        }
        repaint();
        notify();
        schedule(35);
      });
    }
    function pump() {
      timer=0;
      if (paused || document.hidden) return;
      repaint();
      if (!ready()) { if (visibleNodes.size || active) schedule(550); return; }
      const pool=[...visibleNodes].map(node=>observed.get(node)?.item).filter(Boolean);
      if (active) pool.push(...candidates());
      for (const t of pool) {
        if (pending.size>=2) break;
        if (t.is_preview || pending.has(key(t)) || checked(t) || failure(t)) continue;
        probe(t);
      }
    }
    function cancel() {
      paused=true;
      clearTimeout(timer); timer=0;
      cancelAnimationFrame(frame); frame=0;
      generation++;
      for (const {controller,promoted} of pending.values()) if (!promoted) controller.abort();
      pending.clear();
    }
    function reset() {
      cancel();
      active=paused=false;
      results.clear();
      addresses.clear();
      failures.clear();
      repaint();
      update();
      schedule();
    }
    function take(t) {
      const verdict=checked(t);
      if (!verdict) return null;
      const entry=addresses.get(verdict.id);
      addresses.delete(verdict.id);
      return entry && entry.until>Date.now() ? entry.stream : null;
    }
    async function select(t,signal) {
      if (signal.aborted) throw new DOMException('已取消','AbortError');
      const cached=take(t);
      if (cached) return cached;
      const running=pending.get(key(t));
      if (running && !running.controller.signal.aborted) {
        running.promoted=true;
        const abort=()=>running.controller.abort();
        signal.addEventListener('abort',abort,{once:true});
        try {
          const stream=await running.task;
          if (!signal.aborted && stream) return take(t) || stream;
        } finally {signal.removeEventListener('abort',abort);}
      }
      if (signal.aborted) throw new DOMException('已取消','AbortError');
      // A failed speculative check must never blacklist an explicit tap.
      return resolve(t,signal,false);
    }
    button.onclick=()=>{
      active=!active;
      paused=false;
      render();
      if (active) schedule(0);
    };
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) { paused=false;schedule(); }
    });
    return {watch,visible,take,select,update,reset,cancel,message,empty,get active(){return active;}};
  }
  global.AttunePlayback=Object.freeze({compare,leadArtist,fitsDuration,directoryOnly,selector,checks,recording});
})(window);
