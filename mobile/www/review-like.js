// Reactions stay on this device. Store only a bounded list of opaque IDs.
(() => {
  const key = 'attune.review.hearts.v1';
  let likes = new Set();
  function read() {
    try {
      const items = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(items)) likes = new Set(items.slice(-1000));
    } catch { /* Private browsing can disable storage. */ }
  }
  read();
  function identity(track, review) {
    const text = review.id && !String(review.id).endsWith(':')
      ? [review.platform_id, review.id]
      : [track.song_name, track.singers, review.user, review.content];
    let h = 2166136261;
    for (const c of JSON.stringify(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return (h >>> 0).toString(36);
  }
  function burst(button) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sparks = document.createElement('i');
    sparks.setAttribute('aria-hidden', 'true');
    for (const x of [-22, -10, 4, 19, 29]) {
      const icon = button.querySelector('svg').cloneNode(true);
      icon.style.setProperty('--x', x+'px');
      icon.style.setProperty('--y', (-46+Math.abs(x)*.75)+'px');
      icon.style.setProperty('--spin', x*1.25+'deg');
      sparks.append(icon);
    }
    button.append(sparks);
    setTimeout(() => sparks.remove(), 760);
  }
  window.renderReviewLike = (button, track, review, notify) => {
    const id = identity(track, review);
    const count = Math.max(0, Math.trunc(Number(review.liked_count ?? review.liked) || 0));
    function paint() {
      button.querySelector('i')?.remove();
      const liked = likes.has(id);
      const total = count + Number(liked);
      button.setAttribute('aria-pressed', String(liked));
      button.title = (liked ? '取消本机点赞' : '仅在本机点赞') + ' · 原评论 ' + count.toLocaleString() + ' 赞';
      button.setAttribute('aria-label', button.title);
      button.querySelector('span').textContent = total >= 10000 ? (total/10000).toFixed(1)+' 万' : total.toLocaleString();
    }
    paint();
    button.onclick = () => {
      const liked = !likes.has(id);
      if (liked) likes.add(id);
      else likes.delete(id);
      if (likes.size > 1000) likes.delete(likes.values().next().value);
      try { localStorage.setItem(key, JSON.stringify([...likes])); } catch { /* Session only. */ }
      paint();
      if (liked) burst(button);
      notify(liked ? '已点赞，仅在本机可见' : '已取消本机点赞');
    };
  };
})();
