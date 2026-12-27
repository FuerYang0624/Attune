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
  // Explicit, small batches keep open sockets available for the currently
  // playing song. A verified stream is short lived, scoped to this query and
  // quality, and can be consumed once by the player. Never persist a URL.
  function checks({rows,resolve,render,tier}) {
    const button=document.getElementById('checkAudio');
    const more=document.getElementById('checkMoreAudio');
    const results=new Map(), tried=new Set();
    let active=false, control, frame=0, completed=0, networkFailures=0;
    const key=t=>JSON.stringify([t.track_id || t.id,t.song_name,t.singers,t.duration_sec]);
    // A late provider may become the displayed artist/ID of a merged
    // row. Retain the check only if the original recording is still in it.
    const checked=t=>{
      const entry=results.get(key(t));
      if (entry) return entry;
      for (const alt of t._alts || t._merged_sources || []) {
        const match=results.get(key(alt));
        if (match && fitsDuration(t,alt)) return match;
      }
    };
    const candidates=()=>rows().filter(t=>!t.is_preview && !tried.has(key(t)) && !checked(t));
    const visible=list=>active ? list.filter(checked) : list;
    const update=()=>{
      button.setAttribute('aria-pressed',String(active));
      button.textContent=active ? '返回全部' : '检查可播';
      button.disabled=!active && !rows().some(t=>!t.is_preview);
      more.hidden=!active || !!control || !candidates().length;
    };
    const message=()=>{
      const count=visible(rows()).length;
      if (control) return '核验中 · '+count+' 首可播';
      if (count) return '已核验 '+count+' 首';
      return completed && networkFailures===completed ? '网络暂不可用' : '暂未匹配';
    };
    const empty=()=>control ? '正在检查音频和时长…' :
      completed && networkFailures===completed ? '请检查网络连接，或播放已完整缓存的歌曲' :
      candidates().length ? '本批未找到完整版本，可以再查一批' : '没有匹配到完整版本，返回全部可查看其他录音';
    const cancel=()=>{
      control?.abort();
      control=null;
      cancelAnimationFrame(frame);
      frame=0;
    };
    const reset=()=>{
      cancel();
      active=false;
      results.clear();
      tried.clear();
      completed=networkFailures=0;
      update();
    };
    const take=t=>{
      const entry=checked(t);
      if (!entry?.stream || entry.until<Date.now() || entry.tier!==tier()) return null;
      const stream=entry.stream;
      entry.stream=null;
      return stream;
    };
    const refresh=()=>{
      update();
      if (!frame) frame=requestAnimationFrame(()=>{frame=0;render();});
    };
    async function batch() {
      if (control) return;
      const pool=candidates().slice(0,8);
      if (!pool.length) return;
      active=true;
      const run=control=new AbortController();
      const quality=tier();
      refresh();
      async function worker() {
        while (pool.length && run===control) {
          const item=pool.shift(), k=key(item);
          if (tried.has(k)) continue;
          tried.add(k);
          try {
            const stream=await resolve(item,run.signal);
            if (run!==control) return;
            if (!stream || stream.is_preview || stream.catalog_only) continue;
            results.set(k,{stream,tier:quality,until:Date.now()+30000});
            refresh();
          } catch (error) {
            if (run===control && (error?.code==='NETWORK' || navigator.onLine===false ||
                error?.name==='AbortError' || error?.name==='TypeError')) networkFailures++;
          } finally {
            if (run===control) completed++;
            else if (!control && active) tried.delete(k);
          }
        }
      }
      await Promise.all([worker(),worker()]);
      if (run!==control) return;
      control=null;
      refresh();
    }
    button.onclick=()=>{if (active) {reset();render();} else return batch();};
    more.onclick=batch;
    return {visible,take,update,reset,cancel,message,empty,get active(){return active;}};
  }
  global.AttunePlayback=Object.freeze({compare,leadArtist,fitsDuration,directoryOnly,selector,checks});
})(window);
