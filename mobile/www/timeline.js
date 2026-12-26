// One timeline for the native wrappers, LAN player and standalone phone.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cache = new Map();
  const clean = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  async function phoneArtwork(track) {
    const key = track.song_name + ' ' + track.singers.split(/[/+&、]/)[0].trim();
    if (cache.has(key)) return cache.get(key);
    const E = window.AttuneEngine;
    const artist = clean(track.singers);
    const title = clean(track.song_name);
    for (const lookup of [E.searchKuwo, E.searchQQDirect]) {
      if (!lookup) continue;
      const rows = await lookup(key, 6).catch(() => []);
      const match = rows.find(t => {
        const singer = clean(t.singers);
        return singer && artist && t.cover_url && clean(t.song_name) === title &&
          (singer.includes(artist) || artist.includes(singer));
      });
      if (match) {
        const url = match.cover_url.replace(/^http:/, 'https:');
        cache.set(key, url);
        return url;
      }
    }
    return '';
  }

  // Mix separates repeat artists while retaining the chart as the strongest signal.
  // Personal sorting uses only local favourites and listening history.
  const artistKey = label => clean(String(label).split(/\s+(?:feat\.?|ft\.?|x|with|&)\s+|[、/+，,]/i)[0]);
  function buildProfile(favorites, history) {
    const artists = new Map(), songs = new Map();
    function add(t, points) {
      const key = artistKey(t?.singers);
      if (!key) return;
      artists.set(key, Math.min(32, (artists.get(key)||0)+points));
      songs.set(clean(t.song_name)+'/'+key, points*3);
    }
    history.slice(0,120).forEach(t => add(t,5));
    favorites.forEach(t => add(t,16));
    return {artists, songs};
  }
  async function readProfile(mobile) {
    if (mobile) {
      const data = JSON.parse(localStorage.getItem('attune_mob_store_v1') || '{}');
      return buildProfile(data.playlists?.find(p=>p.id==='favorites')?.tracks || [], data.history || []);
    }
    const read = path => fetch(path).then(r=>r.json()).then(data=>data.tracks || []).catch(()=>[]);
    return buildProfile(...await Promise.all([read('/api/playlists/favorites'),read('/api/history')]));
  }

  function ordered(rows, order, profile) {
    if (order === 'rank') return rows;
    const frequency = new Map();
    const scored = rows.map(t => {
      const artist = artistKey(t.singers);
      const repeats = frequency.get(artist)||0;
      frequency.set(artist,repeats+1);
      const affinity = order === 'taste' && profile ?
        (profile.artists.get(artist)||0) + (profile.songs.get(clean(t.song_name)+'/'+artist)||0) * 2 : 0;
      return {track:t,score:t.chartRank + repeats*13 - affinity};
    });
    return scored.sort((a,b)=>a.score-b.score).map(item=>item.track);
  }

  function mount({mobile, play, artwork}) {
    const $ = id => document.getElementById(id);
    const catalog = window.AttuneYears;
    const years = Object.keys(catalog);
    const rail = $(mobile ? 'yearRail' : 'homeEraTabs');
    const list = $(mobile ? 'yearTracks' : 'homeEraList');
    const refresh = $(mobile ? 'refreshYears' : 'homeEraRefreshBtn');
    const key = mobile ? 'attune_mob_year' : 'attune_chart_year';
    const saved = localStorage.getItem(key);
    let index = years.indexOf(years.includes(saved) ? saved : '2004');
    let tracks = [], generation = 0, timer, active = 0;
    const sort = $('yearOrder');
    const orderKey = key + '_order';
    const savedOrder = localStorage.getItem(orderKey);
    sort.value = ['rank','taste','mix'].includes(savedOrder) ? savedOrder : 'mix';
    let profile, request = 0;
    const popup = document.createElement('dialog');
    popup.id = 'yearChart';
    popup.setAttribute('aria-labelledby','chartHeading');
    popup.innerHTML = `
      <header>
        <div><h2 id="chartHeading">年度百首单曲</h2><span>Hit FM · 听众票选</span></div>
        <label class="year-order"><select id="chartYear" aria-label="上榜年份"></select></label>
        <button type="button" id="chartClose" aria-label="关闭年榜"><svg class="sf" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </header>
      <div class="chart-order" role="group" aria-label="排序方式">
        <button type="button" data-mode="rank">原榜</button>
        <button type="button" data-mode="mix">综合</button>
        <button type="button" data-mode="taste">我的偏好</button>
        <button type="button" id="chartPlay"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3v18l15-9Z"/></svg>播放全年</button>
      </div>
      <div class="chart-find">
        <svg class="sf" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
        <input id="chartQuery" type="search" aria-label="搜索年榜" placeholder="搜歌名、歌手或名次" autocomplete="off">
        <small id="chartCount" aria-live="polite"></small>
      </div>
      <div id="chartRows" role="group" aria-label="点击歌曲，从此处播放"></div>
      <footer><span id="chartReason"></span><a id="chartSource" target="_blank" rel="noopener noreferrer">榜单来源 ↗</a></footer>`;
    document.body.appendChild(popup);
    const query = $('chartQuery'), rows = $('chartRows');
    const modes = [...popup.querySelectorAll('[data-mode]')];
    years.forEach(y => $('chartYear').appendChild(new Option(y+' 年',y)));
    const waiting = new Set();
    const cards = new WeakMap();
    // Never resolve audio to populate a sleeve. Limit concurrent lookups, and
    // let a quick wheel gesture settle before asking for the selected year.
    async function load(node) {
      const track = cards.get(node);
      const gen = generation;
      active++;
      try {
        const url = track.cover_url || (mobile ? await phoneArtwork(track) : artwork(track));
        if (!url || gen !== generation || !node.isConnected) return;
        const img = new Image();
        img.decoding = 'async';
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.fetchPriority = 'low';
        img.src = url;
        await img.decode();
        if (gen !== generation || !node.isConnected) return;
        node.append(img);
        track.cover_url = url;
      } catch { /* Keep a readable typographic sleeve when the album is unavailable. */ }
      finally { active--; pump(); }
    }
    function pump() {
      while (!timer && active < 3 && waiting.size) {
        const node = waiting.values().next().value;
        waiting.delete(node);
        observer.unobserve(node);
        if (node.isConnected && !node.querySelector("img")) load(node);
      }
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.target.isConnected) waiting.add(entry.target);
        else waiting.delete(entry.target);
      }
      pump();
    }, {rootMargin:'0px 40px'});
    function trackButton(track, i, full) {
      const btn = document.createElement('button');
      btn.className = full ? 'chart-row' : 'year-track';
      btn.type = 'button';
      btn.title = '第 '+track.chartRank+' 名 · 播放《'+track.song_name+'》 · '+track.singers;
      btn.setAttribute('aria-label',btn.title);
      btn.innerHTML = '<span class="year-art" aria-hidden="true"><i></i></span><strong></strong><small></small><b aria-hidden="true"></b>';
      const art = btn.firstElementChild;
      const code = [...track.song_name].reduce((sum,ch) => sum+ch.codePointAt(0),0);
      art.style.setProperty('--ink-hue',code%360);
      art.firstElementChild.textContent = [...track.song_name.trim()].slice(0,2).join('');
      btn.children[1].textContent = track.song_name;
      btn.children[2].textContent = track.singers;
      btn.children[3].textContent = String(track.chartRank).padStart(2,'0');
      cards.set(art,track);
      observer.observe(art);
      btn.onclick = () => {
        if (full) popup.close();
        play(tracks,i,years[index]);
      };
      return btn;
    }

    function showRows() {
      const term = query.value.trim();
      const search = clean(term);
      const number = /^(?:第\s*)?\d{1,3}\s*名?$/.test(term) ? Number(term.replace(/\D/g,'')) : 0;
      const items = [];
      for (const node of rows.querySelectorAll('.year-art')) {
        observer.unobserve(node);
        waiting.delete(node);
      }
      const source = catalog[years[index]];
      tracks.forEach((t,i) => {
        const entry = source[t.chartRank-1];
        const textMatch = search ? entry.some(field => clean(field).includes(search))
          || clean(entry[0]+entry[1]).includes(search) : entry.some(field=>field.includes(term));
        if (!term || number===t.chartRank || textMatch) {
          items.push(trackButton(t,i,true));
        }
      });
      rows.replaceChildren(...items);
      if (!items.length) {
        const empty = document.createElement('p');
        empty.textContent = '这一年没有匹配的歌曲，试试别的年份或歌手';
        rows.append(empty);
      }
      rows.scrollTop = 0;
      $('chartCount').textContent = items.length+' 首';
    }

    function updateChart() {
      const y = years[index];
      $('chartYear').value = y;
      $('chartSource').href = 'https://www.hitoradio.com/newweb/chart_2.php?ch_year='+y;
      modes.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.mode===sort.value)));
      const reason = {
        rank:'按原榜名次排列，年份为上榜年。',
        mix:'按原榜名次错开重复歌手，数字为原名次。',
        taste:profile?.artists.size ? '优先收藏和常听歌手，数字为原名次。' : '暂无偏好记录，先按综合排序。',
      }[sort.value];
      $('chartReason').textContent = reason;
      sort.title = reason;
      if (popup.open) showRows();
    }
    function render(direction=0) {
      const y = years[index];
      generation++;
      observer.disconnect();
      waiting.clear();
      clearTimeout(timer);
      timer = setTimeout(() => { timer = null; pump(); }, 185);
      const data = catalog[y].map(([song_name,singers],i) => {
        const common = {song_name,singers,chartRank:i+1};
        return mobile ? {...common,id:'hitfm-'+y+'-'+(i+1), source:'hitfm'} :
          {...common,track_id:'hitfm:chart:'+y+':'+(i+1), needs_resolve:true};
      });
      tracks = ordered(data,sort.value,profile);
      list.replaceChildren(...tracks.map((track,i)=>trackButton(track,i,false)));
      list.scrollTo({left:0,behavior:'instant'});
      if (!reduced.matches && direction && !popup.open) {
        list.getAnimations().forEach(animation=>animation.cancel());
        if (!mobile) {
          const year = $('eraYear');
          year.getAnimations().forEach(animation=>animation.cancel());
          year.animate([{transform:'translateY('+direction*6+'px)',opacity:.38},{transform:'none',opacity:1}],
            {duration:290,easing:'ease-out'});
        }
        list.animate([{opacity:.35,transform:'translateX('+direction*12+'px)'},{opacity:1,transform:'translateX(0)'}],
          {duration:270,easing:'cubic-bezier(.22,.66,.26,1)'});
      }
      $('eraCount').textContent = tracks.length;
      if (mobile) $('yearCredit').textContent = 'Hit FM · '+y;
      else {
        $('eraYear').textContent = y;
        $('eraPrev').disabled = index===0;
        $('eraNext').disabled = index===years.length-1;
      }
      updateChart();
      edges();
    }
    async function setOrder(mode) {
      const token = ++request;
      sort.value = mode;
      localStorage.setItem(orderKey,mode);
      if (mode==='taste') {
        profile = await readProfile(mobile).catch(()=>null);
        if (token!==request) return;
      }
      render(1);
    }
    sort.onchange = () => setOrder(sort.value);
    modes.forEach(btn=>btn.onclick=()=>setOrder(btn.dataset.mode));
    function openChart() {
      query.value='';
      popup.showModal();
      updateChart();
      if (!mobile) query.focus();
    }
    $('yearOpen').onclick = openChart;
    if (!mobile) $('eraYear').onclick = openChart;
    query.oninput = showRows;
    query.onkeydown = e => {
      if (e.key==='Enter' && !e.isComposing) {
        e.preventDefault();
        rows.querySelector('button')?.click();
      }
    };
    $('chartClose').onclick = () => popup.close();
    $('chartPlay').onclick = () => {popup.close();play(tracks,0,years[index]);};
    $('chartYear').onchange = e => select(years.indexOf(e.target.value));
    popup.addEventListener('keydown',e=>e.stopPropagation());
    popup.addEventListener('click',e=>{
      if (e.target!==popup) return;
      const r=popup.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) popup.close();
    });
    popup.addEventListener('close',()=>{
      for (const node of rows.querySelectorAll('.year-art')) {
        observer.unobserve(node);
        waiting.delete(node);
      }
      rows.replaceChildren();
    });
    const buttons = years.map((y,i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = y;
      b.setAttribute('aria-label',y+' 年');
      if (Number(y)%5===0) b.classList.add('year-major');
      b.onclick = () => select(i);
      rail.appendChild(b);
      return b;
    });
    // A native horizontal swipe settles on a year. Vertical gestures scroll the page.
    let swiping = false, settle;
    rail.addEventListener('touchstart',()=>{swiping=true; clearTimeout(settle);},{passive:true});
    function settleSwipe() {
      if (!swiping) return;
      clearTimeout(settle);
      settle = setTimeout(()=>{
        swiping=false;
        const centre = rail.scrollLeft + rail.clientWidth/2;
        const distance = b=>Math.abs(b.offsetLeft+b.offsetWidth/2-centre);
        select(buttons.reduce((best,b,i)=>distance(b)<distance(buttons[best])?i:best,0));
      },130);
    }
    rail.addEventListener('touchend',settleSwipe,{passive:true});
    rail.addEventListener('touchcancel',()=>{swiping=false;clearTimeout(settle);},{passive:true});
    rail.addEventListener('scroll',settleSwipe,{passive:true});
    function center(smooth) {
      swiping=false;
      clearTimeout(settle);
      const b = buttons[index];
      if (rail.clientWidth) rail.scrollTo({left:b.offsetLeft+(b.offsetWidth-rail.clientWidth)/2,
        behavior:smooth && !reduced.matches ? 'smooth':'instant'});
    }
    function select(i, keyboard=false, initial=false) {
      const n = Math.min(years.length-1, Math.max(0,i));
      if (!initial && n===index) { center(true); return; }
      const direction = initial ? 0 : Math.sign(n-index);
      index = n;
      buttons.forEach((b,j) => {
        b.setAttribute('aria-pressed',String(index===j));
        b.tabIndex = index===j ? 0 : -1;
      });
      if (!initial) localStorage.setItem(key,years[index]);
      if (keyboard) buttons[index].focus({preventScroll:true});
      center(!initial);
      render(direction);
    }
    rail.onkeydown = e => {
      const i = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:years.length-1}[e.key];
      if (i==null) return;
      e.preventDefault(); e.stopPropagation(); select(i,true);
    };
    function edges() {
      list.classList.toggle('has-before',list.scrollLeft>2);
      list.classList.toggle('has-after',list.scrollLeft+list.clientWidth<list.scrollWidth-2);
    }
    list.addEventListener('scroll',edges,{passive:true});
    list.onkeydown = e => {
      const i = [...list.children].indexOf(e.target);
      if (i<0 || !['ArrowRight','ArrowLeft'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      list.children[i+(e.key==='ArrowRight'?1:-1)]?.focus();
    };
    const dial = mobile ? rail : rail.parentElement;
    const distance = e => (Math.abs(e.deltaX)>Math.abs(e.deltaY) ? e.deltaX : e.deltaY) *
      (e.deltaMode===1 ? 28 : e.deltaMode===2 ? 280 : 1);
    let sum = 0, last = 0, stepped = 0;
    dial.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey || !distance(e)) return;
      e.preventDefault(); e.stopPropagation();
      const delta = distance(e), now = performance.now();
      if (now-last>175 || Math.sign(sum)!==Math.sign(delta)) sum=0;
      sum+=delta;
      if (Math.abs(sum)>=30 && (now-last>100 || now-stepped>140 || !stepped)) {
        select(index + Math.sign(sum)); sum=0; stepped=now;
      }
      last=now;
    },{passive:false});
    list.addEventListener('wheel',e => {
      if (e.ctrlKey || e.metaKey || !distance(e) || list.scrollWidth<=list.clientWidth) return;
      e.preventDefault(); e.stopPropagation();
      list.scrollLeft += distance(e);
    },{passive:false});
    if (mobile) $('yearDeck').hidden = false;
    else {
      $('eraPrev').onclick = () => select(index-1);
      $('eraNext').onclick = () => select(index+1);
    }
    refresh.onclick = () => {
      // Move by one visible batch. Preserve the canonical queue order and rank.
      const step = list.children[1].offsetLeft-list.children[0].offsetLeft;
      const next = list.scrollLeft+Math.max(1,Math.floor(list.clientWidth/step))*step;
      list.scrollTo({left:list.scrollLeft+list.clientWidth>=list.scrollWidth-2 ? 0 : next,
        behavior:reduced.matches ? 'instant':'smooth'});
    };
    $(mobile ? 'playYear' : 'eraPlayAll').onclick = () => play(tracks,0,years[index]);
    new ResizeObserver(() => {
      // Use an odd count of complete year labels so both ends of the dial
      // remain legible as the window or side panels resize.
      if (!mobile && rail.clientWidth) {
        const width = rail.clientWidth - 20;
        const slots = Math.max(3,Math.min(27,2*Math.floor(width/138)+1));
        rail.style.setProperty('--dial-year',width/slots+'px');
      }
      center(false);
      edges();
    }).observe(rail);
    select(index,false,true);
    if (sort.value==='taste') setOrder('taste');
  }
  window.AttuneTimeline = {mount};
})();
