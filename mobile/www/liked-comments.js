// Shared desktop / standalone view. The host owns the library and playback.
(() => {
  'use strict';
  const pageSize = 32;
  const dialog = document.createElement('dialog');
  dialog.id = 'likedCommentsDialog';
  dialog.setAttribute('aria-labelledby', 'lcTitle');
  const icons = {
    heart: 'M20 5a5.6 5.6 0 0 0-8 0 5.6 5.6 0 0 0-8 8l8 8 8-8a5.6 5.6 0 0 0 0-8Z',
    search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21',
    close: 'M6 6l12 12M18 6 6 18',
    down: 'M6 9l6 6 6-6',
    music: 'M9 17V6l12-3v12M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    play: 'M6 5Q6 3 8 4L20 11Q22 12 20 13L8 20Q6 21 6 19Z',
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
  // Only trusted static icons and labels go into markup.
  dialog.innerHTML = [
    '<header><div class="lc-heading"><i>'+icon('heart')+'</i><h2 id="lcTitle">赞过的评论</h2>',
    '<span class="lc-count" role="status"></span>',
    '<button type="button" class="lc-close" aria-label="关闭" title="关闭">'+icon('close')+'</button></div>',
    '<div class="lc-tools"><label>'+icon('search'),
    '<input type="search" placeholder="搜评论、歌名、用户或日期" aria-label="搜索评论、歌曲、歌手、用户、平台或日期" maxlength="160" autocomplete="off" enterkeyhint="search"></label>',
    '<label class="lc-sort"><select aria-label="按点赞时间排序"><option value="new">最新点赞</option><option value="old">最早点赞</option></select>',
    icon('down')+'</label></div></header>',
    '<div class="lc-error" role="alert"></div>',
    '<div class="lc-scroll" tabindex="0" role="region" aria-label="评论列表"><div class="lc-list"></div>',
    '<div class="lc-empty" hidden><i>'+icon('heart')+'</i><strong></strong><p></p><button type="button">清空搜索</button></div>',
    '<button type="button" class="lc-more" hidden>加载更多</button></div>',
  ].join('');
  const $ = s => dialog.querySelector(s);
  const input = $('input'), order = $('select'), scroller = $('.lc-scroll'), list = $('.lc-list');
  const empty = $('.lc-empty'), more = $('.lc-more'), error = $('.lc-error');
  const expanded = new Set();
  let rows = [], results = [], rendered = 0, pending = 0, searchTimer = 0, measureFrame = 0;

  function append(parent, tag, name, text) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (text != null) node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  function button(parent, name, label, glyph) {
    const node = append(parent,'button', name);
    node.type = 'button';
    node.setAttribute('aria-label', label);
    if (glyph) node.innerHTML = icon(glyph);
    return node;
  }
  const pad = n => String(n).padStart(2, '0');
  function likedStamp(timestamp) {
    const t = new Date(timestamp);
    if (!(timestamp > 0) || isNaN(t)) return '';
    return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())+' '+pad(t.getHours())+':'+pad(t.getMinutes());
  }
  function clock(seconds) {
    return Number.isFinite(seconds) && seconds>=0 ? Math.floor(seconds/60)+':'+pad(Math.floor(seconds%60)) : '';
  }
  const normalize = text => String(text).normalize('NFKC').toLowerCase()
    .replace(/(\d{4})[-/.年](\d\d?)[-/.月](\d\d?)日?/g, (_,y,m,d)=>y+'-'+pad(m)+'-'+pad(d))
    .replace(/(\d{4})[-/.年](\d\d?)月?/g, (_,y,m)=>y+'-'+pad(m));
  function entry(item) {
    const t = item.track || {}, stamp = likedStamp(item.likedAt), time = clock(item.position);
    const search = normalize([item.content, item.user, item.platform, item.commentTime, stamp,
      t.song_name, t.singers, time].filter(Boolean).join(' '));
    return {item, stamp, time, search};
  }
  function measure() {
    if (measureFrame) return;
    measureFrame = requestAnimationFrame(() => {
      measureFrame = 0;
      const paragraphs = [...list.querySelectorAll('blockquote:not(.lc-full)')];
      const clipped = paragraphs.map(p => p.scrollHeight > p.clientHeight+1);
      paragraphs.forEach((p,i) => { p.nextElementSibling.hidden = !clipped[i]; });
    });
  }
  function card({item, stamp, time}, parent) {
    const article = append(parent, 'article');
    const top = append(article, 'div', 'lc-top');
    const author = append(top, 'div', 'lc-author');
    append(author, 'strong', '', item.user || '乐迷');
    if (item.platform) append(author,'span','lc-platform',item.platform);
    if (item.commentTime) append(author, 'time','',item.commentTime).title = '评论时间';
    const unlike = button(top, 'lc-unlike', '取消对'+(item.user || '乐迷')+'评论的点赞', 'heart');
    unlike.title = '取消点赞';
    unlike.onclick = async () => {
      if (unlike.disabled) return;
      unlike.disabled = true;
      try {
        if (await window.AttuneLikes.remove(item) !== false) refresh();
      } catch { error.textContent='未能取消点赞，请重试'; }
      finally { unlike.disabled=false; }
    };
    const body = append(article, 'blockquote', '', item.content);
    const toggle = button(article, 'lc-toggle', '展开评论');
    const setExpanded = full => {
      body.classList.toggle('lc-full', full);
      toggle.setAttribute('aria-expanded', String(full));
      toggle.textContent = full ? '收起' : '展开全文';
      toggle.setAttribute('aria-label', full ? '收起评论' : '展开评论');
    };
    setExpanded(expanded.has(item.key));
    toggle.hidden = !expanded.has(item.key);
    toggle.onclick = () => {
      if (expanded.has(item.key)) expanded.delete(item.key);
      else expanded.add(item.key);
      setExpanded(expanded.has(item.key));
      if (!expanded.has(item.key) && article.getBoundingClientRect().top < scroller.getBoundingClientRect().top)
        article.scrollIntoView({block:'start'});
    };
    const foot = append(article, 'footer');
    if (item.track?.song_name) {
      const {song_name, singers} = item.track;
      const cover = append(foot, 'i', 'lc-art');
      cover.innerHTML = icon('music');
      let url;
      try { url = window.AttuneLikes.cover(item); } catch { /* Use the note icon. */ }
      if (url && typeof url === 'string') {
        const image = append(cover,'img');
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.referrerPolicy = 'no-referrer';
        image.onerror = () => image.remove();
        image.src = url;
      }
      const track = append(foot, 'div', 'lc-track');
      track.title = [song_name,singers].filter(Boolean).join(' · ');
      append(track, 'strong', '', song_name);
      if (singers) append(track, 'small', '', singers);
    }
    if (stamp) append(foot, 'time', 'lc-liked', stamp+' 点赞');
    if (item.track?.song_name) {
      const title = '回听《'+item.track.song_name+'》'+(time ? ' '+time : '');
      const replay = button(foot, 'lc-play', title, 'play');
      replay.title = title;
      append(replay,'span','',time ? '回听 '+time : '回听');
      replay.onclick = () => {
        try {
          window.AttuneLikes.replay(item);
          close();
        } catch { error.textContent='暂时无法回听，请重试'; }
      };
    }
  }
  function nextPage(limit=pageSize) {
    const fragment = document.createDocumentFragment();
    const end = Math.min(rendered + limit, results.length);
    while (rendered < end) card(results[rendered++], fragment);
    list.append(fragment);
    more.hidden = rendered >= results.length;
    measure();
  }
  function filter(preserve=false) {
    const n = preserve ? Math.max(rendered, pageSize) : pageSize;
    const top = preserve ? scroller.scrollTop : 0;
    const terms = normalize(input.value.trim()).split(/\s+/).filter(Boolean);
    results = rows.filter(row => terms.every(s => row.search.includes(s)));
    const direction = order.value==='old' ? 1 : -1;
    results.sort((a,b) => {
      if (!a.stamp || !b.stamp) return Number(!!b.stamp) - Number(!!a.stamp);
      return (a.item.likedAt-b.item.likedAt)*direction;
    });
    $('.lc-count').textContent = (terms.length ? results.length+' / ' : '')+rows.length+' 条';
    empty.hidden = !!results.length;
    if (!results.length) {
      $('.lc-empty strong').textContent = rows.length ? '没有找到相关评论' : '还没有赞过的评论';
      $('.lc-empty p').textContent = rows.length ? '换个关键词，或输入日期试试' : '点亮评论旁的爱心，就能在这里找回它';
      $('.lc-empty button').hidden = !rows.length;
    }
    list.replaceChildren();
    rendered = 0;
    nextPage(n);
    scroller.scrollTop = top;
  }
  function load(preserve) {
    error.textContent = window.AttuneLikes.storageWarning || '';
    try { rows = window.AttuneLikes.list().map(entry); }
    catch { rows=[]; error.textContent='评论暂时无法读取，请稍后重试'; }
    filter(preserve);
  }
  function refresh() {
    if (!dialog.open || pending) return;
    pending = requestAnimationFrame(() => {
      pending=0;
      if (dialog.open) load(true);
    });
  }
  function open() {
    if (dialog.open) return;
    if (!dialog.isConnected) document.body.appendChild(dialog);
    expanded.clear();
    input.value = '';
    const touch = matchMedia('(pointer: coarse), (max-width: 620px)').matches;
    input.autofocus = !touch;
    scroller.autofocus = touch;
    dialog.showModal();
    load(false);
  }
  function close() {
    if (dialog.open) dialog.close();
  }
  $('.lc-close').onclick = close;
  $('.lc-empty button').onclick = () => { input.value=''; filter(); input.focus(); };
  order.onchange = () => filter();
  more.onclick = () => nextPage();
  scroller.onscroll = () => {
    if (!more.hidden && scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight < 240) nextPage();
  };
  input.oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => filter(), 95);
  };
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key==='Enter' && event.target===input && !event.isComposing) input.blur();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    clearTimeout(searchTimer);
    cancelAnimationFrame(pending);
    cancelAnimationFrame(measureFrame);
    pending = measureFrame = 0;
    rows = []; results = []; expanded.clear();
    input.value = '';
    list.replaceChildren();
  });
  document.addEventListener('attune-likes-changed',refresh);
  window.addEventListener('resize',()=>{ if (dialog.open) measure(); });
  window.LikedCommentsView = {open,close,isOpen:()=>dialog.open};
})();
