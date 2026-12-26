// Shared gesture and link handling for the desktop shell and the standalone phone.
window.AttuneSearchFlow = (() => {
  function bindMore(scroller, button) {
    let lastTop = scroller.scrollTop;
    let touchY = 0, lastTrigger = -Infinity;
    let queued = false;
    const measure = () => {
      queued = false;
      if (button.hidden || button.disabled || button.dataset.retry) return;
      const now = performance.now();
      if (now - lastTrigger < 400) return;
      const rect = button.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const viewport = scroller.getBoundingClientRect();
      if (rect.top > viewport.bottom + 100 || rect.bottom < viewport.top) return;
      lastTrigger = now;
      button.click();
    };
    // A single gesture may deliver touchmove/wheel and scroll together.
    // Read layout at most once per paint, after the scroll has settled.
    const loadNearEnd = () => {
      if (queued || button.hidden || button.disabled || button.dataset.retry) return;
      queued = true;
      requestAnimationFrame(measure);
    };
    scroller.addEventListener('scroll', () => {
      const top = scroller.scrollTop;
      if (top > lastTop) loadNearEnd();
      lastTop = top;
    }, {passive:true});
    // Also allow scrolling a short list that doesn't fill the viewport yet.
    scroller.addEventListener('wheel', event => {
      if (!event.ctrlKey && !event.defaultPrevented && event.deltaY > 0 &&
          Math.abs(event.deltaX) < event.deltaY) loadNearEnd();
    }, {passive:true});
    scroller.addEventListener('touchstart', event => {
      touchY = event.touches[0]?.clientY || 0;
    }, {passive:true});
    scroller.addEventListener('touchmove', event => {
      if (event.touches.length === 1 && touchY - event.touches[0].clientY > 28) loadNearEnd();
    }, {passive:true});
  }

  function playlistLinks(text) {
    const links = String(text).match(/https?:\/\/[^\s"'<>、，。；！？【】（）]+/gi) || [];
    return [...new Set(links.map(link => link.replace(/[.,;)\]]+$/, '')))];
  }

  function isShareLink(link) {
    try {
      const url = new URL(link);
      return /^https?:$/.test(url.protocol) && !url.username && !url.password && !url.port &&
        /(?:^|\.)(?:music\.163\.com|163cn\.tv|y\.qq\.com|kuwo\.cn|bodian\.cn|kugou\.com|migu\.cn|(?:qishui|music)\.douyin\.com|qishui\.com|music\.91q\.com|taihe\.com|music\.apple\.com|spotify\.com|spotify\.link|qobuz\.com|tidal\.com|deezer\.com|soundcloud\.com|jamendo\.com|joox\.com|streetvoice\.(?:cn|com)|audius\.co|suno\.com|moov\.hk|jiosaavn\.com|freemusicarchive\.org|ccmixter\.org)$/i.test(url.hostname);
    } catch { return false; }
  }

  // Keep successful imports, return only the failed links for a retry.
  async function importMany(links, load, save, progress, signal) {
    const failed = [], saved = [];
    let message = '';
    for (const [i, link] of links.entries()) {
      if (signal.aborted) break;
      progress(i+1, links.length);
      try {
        if (/^https?:\/\//i.test(link) && !isShareLink(link)) throw Error('请使用音乐平台的公开歌单链接');
        const playlist = await load(link, signal);
        if (signal.aborted) break;
        if (!playlist?.tracks?.length) throw new Error('未找到曲目，请确认歌单已公开');
        saved.push(await save(playlist));
      } catch (err) {
        if (signal.aborted) break;
        message = err.message;
        failed.push(link);
      }
    }
    return {failed,saved,message};
  }
  return {bindMore, playlistLinks, isShareLink, importMany};
})();
