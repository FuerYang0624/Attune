// Shared desktop / standalone view. The host owns the library and playback.
(() => {
  'use strict';
  const pageSize = 32;
  const root = document.querySelector('#commentLibrary');
  let host, active = false, tab = 'written', status = '', retry;
  const filters = { written: {query:'', order:'new'}, liked: {query:'', order:'new'} };
  const icons = {
    heart: 'M20 5a5.6 5.6 0 0 0-8 0 5.6 5.6 0 0 0-8 8l8 8 8-8a5.6 5.6 0 0 0 0-8Z',
    search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21',
    delete: 'M4 6h16M10 3h4M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    down: 'M6 9l6 6 6-6',
    music: 'M9 17V6l12-3v12M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    play: 'M6 5Q6 3 8 4L20 11Q22 12 20 13L8 20Q6 21 6 19Z',
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
  // Only trusted static icons and labels go into markup.
  root.innerHTML = [
    '<header><div class="lc-heading" role="group" aria-label="我的评论">',
    '<button type="button" data-journal="written" aria-pressed="true">我写的<span id="lcWrittenCount">0</span></button>',
    '<button type="button" data-journal="liked" aria-pressed="false">赞过的<span id="navLikedCount">0</span></button></div>',
    '<div class="lc-tools"><label>'+icon('search'),
    '<input type="search" placeholder="搜评论、歌曲或日期" aria-label="搜索评论、歌曲、歌手、用户、平台或日期" maxlength="160" autocomplete="off" enterkeyhint="search"></label>',
    '<label class="lc-sort"><select aria-label="按时间排序"><option value="new">最新在前</option><option value="old">最早在前</option></select>',
    icon('down')+'</label></div></header>',
    '<div class="lc-count" role="status"></div><div class="lc-error" role="alert"></div>',
    '<div class="lc-scroll" tabindex="0" role="region" aria-label="评论列表"><div class="lc-list"></div>',
    '<div class="lc-empty" hidden><strong></strong><p></p><button type="button">清空搜索</button></div>',
    '<button type="button" class="lc-more" hidden>加载更多</button></div>',
  ].join('');
  const $ = s => root.querySelector(s);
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
  // Both clients have older notes with only a formatted timestamp. The
  // clock in the date itself must never be mistaken for a playback position.
  function notePosition(note) {
    if (Number.isFinite(note.listen_pos_sec) && note.listen_pos_sec >= 0) return note.listen_pos_sec;
    const time = note.listen_pos_str || /听到\s*(\d+:\d{2})/.exec(note.listenSummary || note.listen_summary)?.[1];
    const match = /^(\d+):([0-5]\d)$/.exec(time);
    return match ? Number(match[1])*60 + Number(match[2]) : -1;
  }
  function noteEntry(note) {
    return entry({
      key:'mine:'+note.id, track:note.playable_track || note.trackSnapshot || note,
      content:note.content, note, user:note.user || '我', position:notePosition(note),
      commentTime:note.time_str || note.timeStr || likedStamp(note.ts),
      summary:note.listen_summary || note.listenSummary || note.listen_started_str || '',
    });
  }
  function entry(item) {
    const t = item.track || {}, stamp = likedStamp(item.likedAt), time = clock(item.position);
    const search = normalize([item.content, item.user, item.platform, item.commentTime, stamp, item.summary,
      t.song_name, t.singers, t.album, time].filter(Boolean).join(' '));
    const timestamp = Number(item.note?.ts || item.likedAt) || Date.parse(normalize(item.commentTime)) || 0;
    return {item, stamp, time, search, timestamp: item.note || stamp ? timestamp : 0};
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
    if (!item.note) append(author, 'strong', '', item.user || '乐迷');
    if (item.platform) append(author,'span','lc-platform',item.platform);
    if (item.commentTime) append(author,'time','',item.commentTime).title = '评论时间';
    if (item.summary && item.summary!==item.commentTime) {
      const summary = append(author,'small','lc-summary',item.summary);
      summary.title = item.summary;
    }
    const label = item.note ? '删除这条评论' : '取消点赞';
    const remove = button(top, item.note ? 'lc-delete' : 'lc-unlike', label, item.note ? 'delete' : 'heart');
    remove.title = label;
    remove.onclick = async () => {
      if (remove.disabled) return;
      remove.disabled = true;
      try {
        if (item.note) await host.remove(item.note);
        else await AttuneLikes.remove(item);
        expanded.delete(item.key);
        refresh();
      } catch { if (remove.isConnected) error.textContent = label+'失败，请重试'; }
      finally { remove.disabled = false; }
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
      replay.onclick = async () => {
        try {
          if (item.note) await host.play(item.note,Math.max(0,item.position));
          else await AttuneLikes.replay(item);
        } catch { if (replay.isConnected) error.textContent='暂时无法回听，请重试'; }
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
      if (!a.timestamp || !b.timestamp) return Number(!!b.timestamp) - Number(!!a.timestamp);
      return (a.timestamp-b.timestamp)*direction;
    });
    $('.lc-count').textContent = terms.length ? '找到 '+results.length+' 条评论' : '';
    const likes = tab === 'liked';
    empty.hidden = !!results.length || (!rows.length && !!error.textContent);
    if (!results.length) {
      $('.lc-empty strong').textContent = rows.length ? '没有找到相关评论' : likes ? '还没有赞过的评论' : '还没有写过评论';
      $('.lc-empty p').textContent = rows.length ? '换个关键词，或输入日期试试' : likes
        ? '点亮评论旁的爱心，就能在这里找回它' : '在歌曲评论区写下感受，保留那一刻的播放进度。';
      $('.lc-empty button').hidden = !rows.length;
    }
    list.replaceChildren();
    rendered = 0;
    nextPage(n);
    scroller.scrollTop = top;
  }
  function counts() {
    $('#navLikedCount').textContent = AttuneLikes.size;
    $('#lcWrittenCount').textContent = host?.count() || 0;
  }
  function load(preserve) {
    const likes = tab === 'liked';
    error.textContent = likes ? AttuneLikes.storageWarning : status;
    if (!likes && retry) {
      const action = button(error,'lc-retry','重新加载');
      action.textContent = '重试';
      action.onclick = retry;
    }
    try {
      rows = likes ? AttuneLikes.list().map(entry) : host.written().filter(note => note?.content).map(noteEntry);
    } catch { rows=[]; error.textContent='评论暂时无法读取，请稍后重试'; }
    filter(preserve);
  }
  function refresh() {
    counts();
    if (!active || pending) return;
    pending = requestAnimationFrame(() => {
      pending=0;
      if (active) load(true);
    });
  }
  function show(next=tab) {
    if (active && tab===next) return;
    clearTimeout(searchTimer);
    tab=next;
    active=true;
    counts();
    root.querySelectorAll('[data-journal]').forEach(btn => btn.setAttribute('aria-pressed',btn.dataset.journal===tab));
    input.value = filters[tab].query;
    order.value = filters[tab].order;
    load(false);
  }
  function hide() {
    if (!active) return;
    active=false;
    clearTimeout(searchTimer);
    cancelAnimationFrame(pending);
    cancelAnimationFrame(measureFrame);
    pending = measureFrame = 0;
    rows = []; results = []; expanded.clear();
    list.replaceChildren();
  }
  root.querySelectorAll('[data-journal]').forEach(btn => btn.onclick=()=>show(btn.dataset.journal));
  $('.lc-empty button').onclick = () => { filters[tab].query=input.value=''; filter(); input.focus(); };
  order.onchange = () => { filters[tab].order=order.value; filter(); };
  more.onclick = () => nextPage();
  scroller.onscroll = () => {
    if (!more.hidden && scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight < 240) nextPage();
  };
  input.oninput = () => {
    filters[tab].query=input.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => filter(), 95);
  };
  input.onkeydown = e => {
    if (e.key==='Enter' && !e.isComposing) input.blur();
  };
  document.addEventListener('attune-likes-changed',()=>tab==='liked' ? refresh() : counts());
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(()=>{if(active) measure();}).observe(root);
  else window.addEventListener('resize',()=>{ if(active) measure(); });
  window.CommentLibrary = {
    configure(options) { host=options; counts(); },
    show,hide,refresh,notePosition,
    writtenStatus(message='', retryAction=null) {
      status=message;
      retry=retryAction;
      if (tab==='written') refresh();
      else counts();
    },
  };
})();
