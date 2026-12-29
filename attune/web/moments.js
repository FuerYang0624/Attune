'use strict';
// The card has its own clock, selection and local cache. Never set an application
// wallpaper or a player effect here, even temporarily while a picker is open.
(() => {
  const card = document.getElementById('attuneQuoteCard');
  if (!card) return;
  const pocket = card.classList.contains('pocket-quote');
  const scene = card.querySelector('#quoteScene');
  const button = card.querySelector('#heroSceneBtn');
  const base = document.currentScript.src;
  const art = [
    ['jadewater','烟波一叶','流岚'], ['emberpine','松岭晚照','归鸟'],
    ['moonlake','月映深湖','流星'], ['aurora','极夜雪岭','飘雪'],
  ];
  const photos = [
    ['golden_sea','海上朝阳'], ['moraine','湖畔雪峰'], ['mist_pines','云雾松林'],
    ['iceland_aurora','冰湖极光'], ['blue_pier','蓝调长桥'], ['rocky_galaxy','星河万里'],
  ];
  const effects = window.AttuneFX.MODES.filter(m=>m.id!=='off');
  const options = [
    ...art.map(([id,name,effect])=>({id,name,effect,group:'art',url:new URL('assets/moments/'+id+'.svg',base).href})),
    ...photos.map(([id,name])=>({id,name,group:'photos',url:new URL('photos/'+id+'.jpg',base).href,
      thumb:new URL('photos/thumbs/'+id+'.jpg',base).href})),
    ...effects.map(({id,name})=>({id,name,group:'fx'}))
  ];
  const preference = 'attune_quote_art_v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(preference)); } catch {}
  let current = options.find(p=>p.id===saved?.key) || options[0];
  let motion = saved?.motion !== false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  let visible = false, picker, tab, thumbnailFrame = 0;
  let canvas, paint, size, frame=0, seconds=1.36, last=0, light=false;
  function updateTone() {
    const {polarity,theme} = root.dataset;
    light = polarity ? polarity === 'light' :
      !theme || theme==='system' ? !systemDark.matches :
      ['light','paper','mist_blue','sakura_glass','mint_dew','lavender_frost','jade_tide','silk_dawn'].includes(theme);
    card.classList.toggle('light-scene',light);
    picker?.classList.toggle('light-scene',light);
    schedule();
  }

  // Paint just the selected scene. Static mode draws once. In background,
  // fullscreen playback or while resizing, retain the last painted frame.
  const live = ()=>motion && !reduce.matches;
  function canDraw() {
    return canvas && size?.width && size.height && visible && !document.hidden &&
      !picker?.open && !document.body.matches('.dock-resizing,.immersive-active');
  }
  function draw(now) {
    frame=0;
    if (!canDraw()) return;
    if (!last || now-last >= (pocket?50:39)) {
      if (!paint) paint=window.AttuneFX.createCardRenderer();
      if (last && live()) seconds+=Math.min(0.09,(now-last)/1000);
      last=now;
      paint(canvas,current.id,size.width,size.height,seconds,light);
    }
    if (live()) frame=requestAnimationFrame(draw);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    last=frame=0;
    if (canDraw()) frame=requestAnimationFrame(draw);
  }
  function updateMotion() {
    card.classList.toggle('moment-live',live() && visible && !document.hidden && !picker?.open);
    schedule();
    if (!picker) return;
    for (const b of picker.querySelectorAll('[data-motion]')) {
      b.setAttribute('aria-pressed',String((b.dataset.motion==='on')===motion));
    }
    picker.querySelector('p').textContent = reduce.matches && motion
      ? '系统已开启减少动态效果，当前显示静景。' : '只更换这张卡片的画面。';
    picker.querySelector('.moment-choices').dataset.live = live() ? 'yes' : 'no';
  }
  function render(store=false) {
    if (store) {
      try { localStorage.setItem(preference, JSON.stringify({key:current.id,motion})); } catch {}
    }
    const {id,name,url,group}=current;
    if (scene.dataset.picture!==id || id==='gallery') {
      scene.dataset.picture=id;
      scene.dataset.group=group;
      // The thumbnail is available even on the first launch offline.
      scene.style.backgroundImage=url?'url("'+url+'")'+(current.thumb?',url("'+current.thumb+'")':''):'none';
      scene.replaceChildren();
      canvas=null;
      if (group==='fx') {
        canvas=document.createElement('canvas');
        scene.append(canvas);
        seconds=1.36;
      } else if (id==='emberpine') {
        scene.innerHTML='<svg class="returning-birds" viewBox="0 0 140 44"><path d="M1 22q10-2 17 6 3-10 15-12M55 5q15-1 22 10 8-11 20-9M111 37q8-5 15-1 4-7 12-8"/></svg>';
      } else {
        scene.innerHTML='<i></i><i></i><i></i>';
      }
    }
    button.title='更换此刻一言画面 · '+name;
    if (picker) {
      for (const b of picker.querySelectorAll('[data-choice]')) {
        b.setAttribute('aria-pressed',String(b.dataset.choice===id));
      }
      picker.querySelector('output').textContent=name;
    }
    updateMotion();
  }

  // At most one original from the extended gallery is kept, off the main
  // localStorage path. No online URL, query string or credentials are saved.
  function original(blob) {
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('attune_quote_photo',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('cover');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        const tx=db.transaction('cover',blob?'readwrite':'readonly');
        const covers=tx.objectStore('cover');
        const action=blob?covers.put(blob,'selected'):covers.get('selected');
        tx.oncomplete=()=>{db.close();resolve(action.result);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  function chooseOriginal(blob) {
    const previous=options.find(p=>p.id==='gallery');
    if (previous) {
      URL.revokeObjectURL(previous.url);
      options.splice(options.indexOf(previous),1);
    }
    current={id:'gallery',group:'photos',name:'我的配图',url:URL.createObjectURL(blob)};
    options.unshift(current);
    render(true);
  }
  async function pickFromGallery(blob,meta) {
    const builtin=meta?.builtin && options.find(p=>p.id===meta.id && p.group==='photos');
    if (builtin) { current=builtin; render(true); }
    else {
      try { await original(blob); } catch { throw Error('无法保存配图，请检查可用空间'); }
      chooseOriginal(blob);
    }
  }
  function fillChoices(group) {
    tab=group;
    for (const b of picker.querySelectorAll('[data-group]')) b.setAttribute('aria-pressed',String(b.dataset.group===tab));
    picker.querySelector('[data-gallery]').hidden=tab!=='photos';
    const choices=picker.querySelector('.moment-choices');
    choices.replaceChildren();
    choices.dataset.kind=tab;
    const pending=[];
    for (const {id,name,effect,url,thumb} of options.filter(p=>p.group===tab)) {
      const b=document.createElement('button');
      b.type='button';
      b.dataset.choice=id;
      if (url) {
        const img=new Image();
        img.alt='';
        img.decoding='async';
        img.src=thumb||url;
        b.append(img);
      } else {
        const preview=document.createElement('canvas');
        preview.width=330;preview.height=166;
        b.append(preview);
        pending.push(()=>window.AttuneFX.paintPreview(preview,id));
      }
      b.insertAdjacentHTML('beforeend','<span></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 12 4 4 8-8"/></svg>');
      const label=b.querySelector('span');
      label.textContent=name;
      if (effect) label.append(Object.assign(document.createElement('small'),{textContent:effect}));
      choices.append(b);
    }
    cancelAnimationFrame(thumbnailFrame);
    function thumbnail() {
      if (!picker.open) return;
      pending.shift()();
      if (pending.length) thumbnailFrame=requestAnimationFrame(thumbnail);
    }
    if (pending.length) thumbnailFrame=requestAnimationFrame(thumbnail);
    choices.scrollTop=0;
    render();
  }
  function createPicker() {
    const d=document.createElement('dialog');
    d.id='momentPicker';
    d.setAttribute('aria-labelledby','momentPickerTitle');
    d.innerHTML=`<header><div><h2 id="momentPickerTitle">此刻一言 · 画面</h2><p></p></div>
      <div class="motion-options" role="group" aria-label="画面模式">
        <button data-motion="off" type="button">静景</button>
        <button data-motion="on" type="button">动景</button>
      </div></header>
      <nav aria-label="一言配图分类">
        <button type="button" data-group="art">插画</button>
        <button type="button" data-group="photos">壁纸</button>
        <button type="button" data-group="fx">特效</button>
        <button type="button" data-gallery hidden>更多壁纸 ›</button>
      </nav>
      <div class="moment-choices"></div>
      <footer><output></output><button type="button" data-done>完成</button></footer>`;
    d.addEventListener('keydown',e=>e.stopPropagation());
    d.addEventListener('close',()=>{
      if (d.open) return;
      cancelAnimationFrame(thumbnailFrame);
      d.querySelector('.moment-choices').replaceChildren();
      updateMotion();
    });
    d.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if (b?.hasAttribute('data-done')) return d.close();
      if (b?.hasAttribute('data-gallery')) {
        d.close();
        return window.AttuneGallery.open({onQuotePhoto:pickFromGallery});
      }
      if (e.target===d) {
        const r=d.getBoundingClientRect();
        if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) d.close();
      }
      if (!b) return;
      if (b.dataset.group) return fillChoices(b.dataset.group);
      if (b.dataset.choice) current=options.find(p=>p.id===b.dataset.choice);
      if (b.dataset.motion) motion=b.dataset.motion==='on';
      render(true);
    });
    document.body.append(d);
    return d;
  }
  button.onclick=()=>{
    if (!picker) picker=createPicker();
    fillChoices(current.group);
    updateTone();
    picker.showModal();
    updateMotion();
    picker.querySelector('[data-choice][aria-pressed=true]').focus();
  };
  new ResizeObserver(([entry])=>{size=entry.contentRect;schedule();}).observe(scene);
  new MutationObserver(updateTone).observe(root,{attributes:true,attributeFilter:['data-theme','data-polarity']});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  systemDark.addEventListener('change',updateTone);
  reduce.addEventListener('change',updateMotion);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    updateMotion();
  }).observe(card);
  document.addEventListener('visibilitychange',updateMotion);
  updateTone();
  render();
  if (saved?.key==='gallery') {
    original().then(blob=>{
      if (blob instanceof Blob && !picker && current===options[0]) chooseOriginal(blob);
    }).catch(()=>{ /* Storage was cleared. The bundled illustration is available offline. */ });
  }


  // Short, original bilingual miniatures for the offline phone layout.
  if (pocket) {
    const notes = [
      ['晨光在窗台上停了一会儿。','Morning light lingered on the sill.'],
      ['风一吹，整片竹林都在听。','A breeze, and the bamboo grove listens.'],
      ['今天的云走得很慢。','The clouds are taking their time today.'],
      ['船过桥时，水里有两个月亮。','Under the bridge, the boat parts the moon in two.'],
      ['雨在屋檐下练习节拍。','Rain keeps time beneath the eaves.'],
      ['海浪把黄昏送到脚边。','The waves bring dusk to my feet.'],
      ['留一扇窗，听远处的风。','Leave a window open for the distant wind.'],
      ['小巷尽头，传来一声琴响。','A single note drifts down the lane.'],
      ['树影在白墙上写了一下午。','Shadows wrote on the wall all afternoon.'],
      ['远处亮起了回家的灯。','A light in the distance leads me home.'],
      ['把今天最喜欢的歌留在路上。','Save a favorite song for the walk home.'],
      ['星光落进了末班车。','Starlight slips aboard the last bus.'],
      ['夜深了，湖面还亮着。','The lake is still bright at this late hour.']
    ];
    let hour=-1,index=0,timer;
    function show() {
      const [zh,en]=notes[index];
      card.querySelector('#aqZh').textContent=zh;
      card.querySelector('#aqEn').textContent=en;
    }
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const date=new Date(), now=date.getTime()-date.getTimezoneOffset()*60000;
      const next=Math.floor(now/3600000);
      if (next!==hour) { hour=next; index=hour%notes.length; show(); }
      timer=setTimeout(tick,3600000-now%3600000+50);
    }
    card.querySelector('#pocketNextQuote').onclick=()=>{index=(index+1)%notes.length; show();};
    document.addEventListener('visibilitychange',tick);
    tick();
  }
})();
