'use strict';
// Only store a snapshot of the comment and stable, replayable track metadata.
// Do not persist playable URLs, media tokens, or the rest of a search result.
(() => {
  const rows = new Map(), removed = new Set();
  const bindings = new WeakMap();
  const nav = document.querySelector('#navLikedComments');
  const count = document.querySelector('#navLikedCount');
  let hooks = {}, hydrated = false, failed = false;
  const legacy = name=>{
    try { const ids=JSON.parse(localStorage.getItem(name)); return new Set(Array.isArray(ids)?ids:[]); }
    catch { return new Set(); }
  };
  const oldHome = legacy('attune.review.hearts.v1');
  const oldMobile = legacy('attune_mob_cmt_likes');
  function oldHash(values) {
    let h=2166136261;
    for (const c of JSON.stringify(values)) h=Math.imul(h^c.codePointAt(0),16777619);
    return (h>>>0).toString(36);
  }
  function fields(track) {
    const result={};
    for (const prop of ['song_name','singers','album','cover_url','duration','duration_sec',
      'source','source_id','identifier','track_id','neteaseId','qqMid','kugouHash','rid',
      'miguContentId','is_local','local_path','localUri']) {
      const value=track[prop];
      if (['string','number','boolean'].includes(typeof value)) result[prop]=value;
    }
    // A tokenized cover endpoint expires with the player session. Let the
    // desktop cover hook resolve it from the track name on the next launch.
    const cover = result.cover_url || '';
    if (!/^(https?:\/\/|\/(api\/cover\/lookup\?|static\/))/.test(cover) ||
        /^https?:\/\/[^/?#]*@/i.test(cover) ||
        /[?&](?:access_token|token|signature|key|auth|x-amz-signature)=/i.test(cover)) delete result.cover_url;
    if (!result.is_local) delete result.local_path;
    for (const name of ['identifier','track_id','localUri']) {
      if (/^https?:\/\//i.test(result[name] || '')) delete result[name];
    }
    return result;
  }
  function reference(track,c) {
    const id=String(c.id || '').trim();
    const prefix=id.includes(':') ? id.split(':')[0] : '';
    const source=c.platform_id || ({ne:'netease',kg:'kugou'})[prefix] || prefix || c.platform_label || '';
    const fallback=[track.song_name,track.singers,c.user,c.content];
    const stable=id && !/(^|:)(?:0|null|undefined)?$/i.test(id);
    // Several providers use a bare "ne:" or "kg:" for *every* missing ID.
    // Distinguish anonymous posts by provider and original time as well. Never
    // put the original review text in a deletion marker.
    const anon=[source,track.song_name,track.singers,c.user||'乐迷',c.content,c.time_str||c.timeStr||''];
    const key=stable?JSON.stringify([source,id]):'post:'+oldHash(anon)+':'+oldHash(anon.reverse());
    const wasLiked=oldHome.has(oldHash(fallback)) ||
      (stable && (oldHome.has(oldHash([c.platform_id,c.id])) || oldMobile.has(id))) ||
      (!id && c.user && oldMobile.has(c.user+':'+String(c.content).slice(0,12)));
    return {key,wasLiked,stable};
  }
  function snapshot(track,c,key,imported) {
    const position=imported ? -1 : hooks.position?.(track);
    return {key, track:fields(track), content:String(c.content||''), user:String(c.user||'乐迷'),
      platform:String(c.platform_label||c.platform_id||''),commentTime:String(c.time_str||c.timeStr||''),
      likedAt:imported ? 0 : Date.now(),
      position:Number.isFinite(position)&&position>=0 ? Math.floor(position) : -1};
  }
  function changed() {
    if (count) count.textContent=rows.size;
    document.dispatchEvent(new Event('attune-likes-changed'));
  }
  function paint(key) {
    for (const button of document.querySelectorAll('[data-like-memory]')) {
      const binding=bindings.get(button);
      if (binding && (!key || key===binding.key)) binding.paint(rows.has(binding.key));
    }
  }
  const db=new Promise((resolve,reject)=>{
    const req=indexedDB.open('attune_liked_comments',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('liked',{keyPath:'key'});
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Storage blocked'));
    req.onsuccess=()=>resolve(req.result);
  });
  const warning='本机存储不可用，点赞和取消只在本次使用中生效';
  function unavailable() {
    if (failed) return;
    failed=true;
    hooks.notify?.(warning);
    changed();
  }
  const ready=db.then(database=>new Promise((resolve,reject)=>{
    const read=database.transaction('liked').objectStore('liked').getAll();
    read.onsuccess=()=>resolve(read.result);
    read.onerror=()=>reject(read.error);
  })).then(saved=>{
    for (const item of saved) {
      if (rows.has(item.key) || removed.has(item.key)) continue;
      if (item.removed) removed.add(item.key);
      else if (item.track?.song_name && item.content) rows.set(item.key,item);
    }
  }).catch(()=>{failed=true;}).then(()=>{
    hydrated=true;
    paint();
    changed();
  });
  function write(record,notify) {
    if (failed) { if (notify) hooks.notify?.(warning); return; }
    db.then(database=>{
      const tx=database.transaction('liked','readwrite');
      tx.onabort=unavailable;
      tx.oncomplete=()=>{
        if (!notify || failed) return;
        if (record.removed ? !rows.has(record.key) : rows.get(record.key)===record)
          hooks.notify?.(record.removed?'已取消本机点赞':'已存到「赞过的评论」');
      };
      tx.objectStore('liked').put(record);
    }).catch(unavailable);
  }
  function add(item) {
    rows.set(item.key,item);
    removed.delete(item.key);
    write(item,item.likedAt>0);
    paint(item.key);
    changed();
  }
  function remove(item) {
    if (!rows.delete(item.key)) return;
    // A tombstone prevents an old ID-only heart from being imported again.
    removed.add(item.key);
    write({key:item.key,removed:true},true);
    paint(item.key);
    changed();
  }
  function bind(button,track,review,render,legacyLiked=false) {
    if (!track?.song_name || !String(review?.content||'').trim()) {
      bindings.delete(button);
      button.onclick=null;
      button.removeAttribute('data-like-memory');
      render(false);
      return;
    }
    const {key,wasLiked,stable}=reference(track,review);
    button.dataset.likeMemory='';
    const binding={key,paint:render};
    bindings.set(button,binding);
    function restore() {
      if (bindings.get(button)!==binding) return;
      if ((wasLiked || (stable && legacyLiked)) && !removed.has(key) && !rows.has(key))
        add(snapshot(track,review,key,true));
      render(rows.has(key));
    }
    if (hydrated) restore();
    else { render(rows.has(key));ready.then(restore); }
    button.onclick=()=>{
      function toggle() {
        if (bindings.get(button)!==binding) return;
        const item=rows.get(key);
        if (item) remove(item);
        else add(snapshot(track,review,key,false));
        if (!item && button.classList.contains('review-heart')) window.attuneHeartBurst?.(button);
      }
      if (hydrated) toggle(); else ready.then(toggle);
    };
  }
  window.AttuneLikes={
    configure(next) { hooks=next; },
    get storageWarning() { return failed ? warning : ''; },
    ready, bind, remove,
    list:()=>Array.from(rows.values()).sort((a,b)=>b.likedAt-a.likedAt),
    replay:item=>hooks.play?.({...item.track},Math.max(0,item.position)),
    cover:item=>hooks.cover?.(item.track) || ''
  };
  if (nav) nav.onclick=()=>window.LikedCommentsView.open();
})();
