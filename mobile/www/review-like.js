// Shared presentation for a featured review. All heart buttons use the same local library.
(() => {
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
  window.attuneHeartBurst=burst;
  // One review per page. Measure real line wrapping, including intentional
  // newlines, when the card becomes visible or a side panel changes width.
  const quote = document.querySelector('.review-copy');
  const more = document.querySelector('.review-more');
  function measure() {
    if (!quote?.clientWidth || !quote.hasAttribute('data-folded')) return;
    more.hidden = quote.scrollHeight <= quote.clientHeight+1;
  }
  function expand(open) {
    quote.toggleAttribute('data-folded', !open);
    more.setAttribute('aria-expanded', String(open));
    more.setAttribute('aria-label', open ? '收起热评' : '展开热评全文');
    more.textContent = open ? '收起' : '全文';
    if (!open) requestAnimationFrame(measure);
  }
  if (quote && more) {
    new ResizeObserver(measure).observe(quote);
    more.onclick = () => expand(quote.hasAttribute('data-folded'));
  }
  window.renderReviewLike = (button, track, review, notify) => {
    if (quote && more) {
      expand(false);
      const byline = document.querySelector('.review-byline');
      if (byline) byline.title = byline.textContent;
      const listen = document.querySelector('#homeCmtPlayBtn, #momentListen');
      listen?.setAttribute('aria-label', ['播放', track.song_name, track.singers].filter(Boolean).join(' · '));
      const art = document.getElementById('momentCover');
      if (art) {
        const src = track.cover_url || '';
        if (art.getAttribute('src') !== src) {
          art.hidden = !src;
          art.onerror = () => { art.hidden = true; };
          if (src) art.src = src;
          else art.removeAttribute('src');
        }
      }
    }
    const count = Math.max(0, Math.trunc(Number(review.liked_count ?? review.liked) || 0));
    function paint(liked) {
      button.querySelector('i')?.remove();
      const total = count + Number(liked);
      button.setAttribute('aria-pressed', String(liked));
      button.title = (liked ? '取消本机点赞' : '仅在本机点赞') + ' · 原评论 ' + count.toLocaleString() + ' 赞';
      button.setAttribute('aria-label', button.title);
      button.querySelector('span').textContent = total >= 10000 ? (total/10000).toFixed(1)+' 万' : total.toLocaleString();
    }
    window.AttuneLikes.bind(button,track,review,paint);
  };
})();
