'use strict';
// The player owns every setting. The secondary webview receives only the
// preferences subtree and incremental changes over a window-scoped native
// channel. It never boots the player, loads a queue, or persists credentials.
(() => {
  const root = document.documentElement;
  const detached = root.hasAttribute('data-settings-window');
  const panel = document.getElementById('prefsWindow');
  const api = detached ? 'attune_panel' : 'attune_preferences';
  const mac = window.webkit?.messageHandlers?.[api];
  let queue = Promise.resolve();
  const supported = () => Boolean(mac || window.pywebview?.api?.[api]);
  function send(data) {
    if (mac) mac.postMessage(data);
    else if (supported()) {
      // pywebview uses a thread per call. Serialize deliveries, especially
      // typing followed immediately by Save, or closing a window mid-drag.
      queue = queue.then(() => window.pywebview.api[api](data)).catch(() => {
        if (!detached) fallback();
        else notify('设置连接已断开，请重新打开设置');
      });
    }
  }
  function pathOf(node) {
    const path = [];
    while (node && node !== panel) {
      const parent = node.parentElement;
      if (!parent) return null;
      path.unshift(Array.prototype.indexOf.call(parent.children, node));
      node = parent;
    }
    return node ? path : null;
  }
  function resolve(path) {
    if (!Array.isArray(path) || !path.every(i => Number.isInteger(i) && i >= 0)) return null;
    return path.reduce((node,i) => node?.children[i],panel);
  }
  let noteTimer;
  function notify(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  // Account cookies stay in the document where they are edited. In particular
  // never put them into an HTML snapshot, a webview command or a debug log.
  let cookieRequest = 0;
  async function cookies(active) {
    const revision = ++cookieRequest;
    const wrap = panel.querySelector('#cookieFields');
    const save = panel.querySelector('#cookieSaveBtn');
    save.onclick = null;
    wrap.replaceChildren();
    save.disabled = true;
    if (!active) return;
    const sources = {
      QQMusicClient:'QQ音乐', NeteaseMusicClient:'网易云音乐', KugouMusicClient:'酷狗音乐',
      SodaMusicClient:'汽水音乐', AppleMusicClient:'Apple Music'
    };
    try {
      const response = await fetch('/api/settings/cookies',{cache:'no-store'});
      if (!response.ok) throw Error();
      const result = await response.json();
      if (revision !== cookieRequest) return;
      const fields = Object.entries(sources).map(([id,name]) => {
        const row = document.createElement('div'), label = document.createElement('label');
        const text = document.createElement('textarea');
        row.className = 'cookie-field';
        label.textContent = name + ' (' + id + ')';
        label.htmlFor = text.id = 'account-' + id;
        text.dataset.sid = id;
        text.placeholder = '留空则使用默认无登录态';
        text.spellcheck = false;
        text.autocomplete = 'off';
        text.value = result.cookies?.[id] || '';
        row.append(label,text);
        wrap.append(row);
        return text;
      });
      save.disabled = false;
      save.onclick = async () => {
        const mapping = Object.fromEntries(fields.map(t=>[t.dataset.sid,t.value.trim()]).filter(([,v])=>v));
        save.disabled = true;
        try {
          const response = await fetch('/api/settings/cookies',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cookies:mapping})
          });
          if (!response.ok || !(await response.json()).ok) throw Error();
          if (revision === cookieRequest) notify('音源 Cookie 设置已保存');
        } catch { if (revision === cookieRequest) notify('保存失败，请稍后重试'); }
        finally { if (revision === cookieRequest) save.disabled = false; }
      };
    } catch {
      if (revision === cookieRequest) wrap.textContent = '读取失败，请重新打开音源设置。';
    }
  }
  const fields = 'input:not([type=file]),select';
  const inputProp = node => node.type === 'checkbox' ? 'checked' : 'value';
  const attrs = node => Object.fromEntries([...node.attributes].map(a => [a.name,a.value]));
  const tab = () => panel.querySelector('.prefs-pane.active')?.id;
  let present = false, linked = false, timeout, flushTimer, observer;
  const dirty = new Map();
  function stop() {
    present = linked = false;
    clearTimeout(timeout);
    clearTimeout(flushTimer);
    observer?.disconnect();
    dirty.clear();
  }
  function fallback() {
    if (!present) return;
    stop();
    if (supported()) send({kind:'close'});
    document.getElementById('prefsModal').hidden = false;
    setPrefsPreview(false);
    if (tab() === 'ppCookies') cookies(true);
    toast('独立窗口未能打开，已切换到页面内设置');
  }
  if (!detached) {
    function flush(full = false) {
      clearTimeout(flushTimer);
      flushTimer = null;
      if (!linked) return;
      const patches = [];
      if (!full) for (const [node,content] of dirty) {
        if (!panel.contains(node)) continue;
        const item = {path:pathOf(node),attrs:attrs(node)};
        if (content) item.html = node.innerHTML;
        patches.push(item);
      }
      dirty.clear();
      // Form values are properties, so MutationObserver alone misses them.
      const values = [...panel.querySelectorAll('.prefs-pane.active :is('+fields+')')]
        .filter(el => el.type !== 'password' || !el.value)
        .map(el => [pathOf(el),el[inputProp(el)]]);
      const theme = Object.fromEntries([...root.attributes].filter(a =>
        a.name.startsWith('data-') || ['class','style','lang'].includes(a.name)).map(a => [a.name,a.value]));
      send({kind:'view',...(full ? {html:panel.innerHTML} : {}),patches,values,theme,tab:tab()});
    }
    function schedule() {
      if (linked && !flushTimer) flushTimer = setTimeout(() => flush(), 16);
    }
    observer = new MutationObserver(records => {
      for (const r of records) {
        const node = r.target.nodeType === 3 ? r.target.parentElement : r.target;
        if (node && node !== root && node !== panel) dirty.set(node, dirty.get(node) || r.type !== 'attributes');
      }
      schedule();
    });
    function receive(msg) {
      if (!present) return;
      if (msg.kind === 'closed') { stop(); closePreferences(); return; }
      if (msg.kind === 'ready') {
        clearTimeout(timeout);
        linked = true;
        observer.observe(panel,{attributes:true,childList:true,subtree:true,characterData:true});
        observer.observe(root,{attributes:true});
        flush(true);
        return;
      }
      if (!linked) return;
      if (msg.kind === 'peek') { setPrefsPreview(true); return; }
      if (msg.kind === 'dismiss') { closePreferences(); return; }
      if (msg.kind === 'wallpaper') { applyWallpaperUI(true); applyWallpaperTuning(); return; }
      if (msg.kind === 'import') { refreshPlaylists(); return; }
      if (msg.kind !== 'control') return;
      const node = resolve(msg.path);
      if (!node || node.id !== msg.id || node.disabled || panel.contains(node.closest('[hidden]'))) return;
      const pane = node.closest('.prefs-pane');
      if (pane && !pane.classList.contains('active')) return;
      if (msg.action === 'click' && node.matches('button')) {
        if (['wpGalleryBtn','prefsChangeDirBtn','aboutAutoUpdateBtn','exportBackupBtn'].includes(node.id))
          setPrefsPreview(true);
        node.click();
      } else if (msg.action === 'toggle' && node.matches('details')) {
        node.open = Boolean(msg.value);
      } else if (node.matches('.icon-pick-card') && ['mouseenter','mouseleave'].includes(msg.action)) {
        node.dispatchEvent(new MouseEvent(msg.action));
      } else if (node.matches(fields) && ['input','change'].includes(msg.action)) {
        node[inputProp(node)] = msg.value;
        node.dispatchEvent(new Event(msg.action,{bubbles:true}));
      }
      schedule();
    }
    window.AttuneSettings = {
      receive, cookies,
      get open(){return present;},
      show() {
        if (!supported()) return false;
        present = true;
        if (!linked) {
          clearTimeout(timeout);
          timeout = setTimeout(fallback,6500);
        }
        send({kind:'show'});
        if (linked) schedule();
        return true;
      },
      peek() { if (present) send({kind:'hide'}); },
      close() { if (present) { stop(); send({kind:'close'}); } },
      notify(message) { if (linked) send({kind:'note', message:String(message)}); }
    };
    window.addEventListener('pagehide', () => window.AttuneSettings.close());
    return;
  }

  // Secondary document. Only local first-party code is loaded here.
  const preview = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      preview.unobserve(entry.target);
      window.AttuneFX.paintPreview(entry.target,entry.target.dataset.preview);
    }
  },{rootMargin:'50px'});
  let themeKeys = [], currentTab;
  function render(msg) {
    if (msg.kind === 'note') { notify(msg.message); return; }
    if (msg.kind !== 'view') return;
    for (const k of themeKeys) if (!(k in msg.theme)) root.removeAttribute(k);
    themeKeys = Object.keys(msg.theme);
    for (const k of themeKeys) if (root.getAttribute(k)!==msg.theme[k]) root.setAttribute(k,msg.theme[k]);
    if (typeof msg.html === 'string') {
      currentTab = null;
      preview.disconnect();
      panel.innerHTML = msg.html;
      panel.querySelectorAll('canvas[data-preview]').forEach(el => preview.observe(el));
      panel.querySelector('#prefsHandle').removeAttribute('title');
      for (const button of panel.querySelectorAll('.prefs-tab')) {
        button.lastChild.textContent = button.title;
      }
    }
    for (const item of msg.patches) {
      const el = resolve(item.path);
      if (!el) continue;
      for (const k of el.getAttributeNames()) if (!(k in item.attrs)) el.removeAttribute(k);
      for (const [k,v] of Object.entries(item.attrs)) if (el.getAttribute(k)!==v) el.setAttribute(k,v);
      if (item.html !== undefined && el.innerHTML!==item.html) el.innerHTML = item.html;
    }
    for (const [path,value] of msg.values) {
      const el = resolve(path);
      if (!el || !el.matches(fields) || el === document.activeElement) continue;
      if (el[inputProp(el)] !== value) el[inputProp(el)] = value;
    }
    if (currentTab !== msg.tab) {
      panel.querySelector('.modal-body').scrollTop = 0;
      if (currentTab === 'ppCookies' || msg.tab === 'ppCookies') cookies(msg.tab === 'ppCookies');
      currentTab = msg.tab;
    }
  }
  window.AttuneSettings = {receive:render};
  function relay(el,action,value) {
    send({kind:'control',path:pathOf(el),id:el.id,action,...(value === undefined ? {} : {value})});
  }
  panel.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el) return;
    switch(el.id) {
      case 'cookieSaveBtn': break; // Handled locally.
      case 'prefsModalClose': send({kind:'dismiss'}); break;
      case 'prefsPeek': send({kind:'peek'}); break;
      case 'wallpaperUploadBtn': document.getElementById('wallpaperFileInput').click(); break;
      case 'importBackupBtn': document.getElementById('backupFileInput').click(); break;
      case 'copyMobileInstall':
      case 'copyLanUrlBtn': {
        const install=el.id==='copyMobileInstall';
        const address = install ? el.dataset.url : document.getElementById('lanUrlChip').textContent;
        if (!address) break;
        if (navigator.clipboard) navigator.clipboard.writeText(address).then(()=>notify(install?'已复制链接':'已复制局域网地址')).catch(()=>notify(address));
        else notify(address);
        break;
      }
      default: relay(el,'click');
    }
  });
  for (const type of ['input','change']) panel.addEventListener(type,e => {
    const el = e.target;
    if (el.type === 'password' && type === 'input') return;
    if (el.matches(fields)) relay(el,type,el[inputProp(el)]);
  });
  panel.addEventListener('toggle',e => {
    if (e.target.matches('details')) relay(e.target,'toggle',e.target.open);
  },true);
  for (const type of ['mouseenter','mouseleave','focus','blur']) panel.addEventListener(type,e => {
    if (e.target.matches('.icon-pick-card')) relay(e.target, type==='focus'?'mouseenter':type==='blur'?'mouseleave':type);
  },true);
  panel.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      if (e.target.id === 'wallpaperFileInput') {
        const body = new FormData();
        body.append('file',file);
        const result = await fetch('/api/theme/wallpaper',{method:'POST',body}).then(r=>r.json());
        if (!result.ok) throw Error(result.error || '壁纸上传失败');
        send({kind:'wallpaper'});
        notify('已设为自定义背景壁纸');
      } else if (e.target.id === 'backupFileInput') {
        const body = JSON.stringify(JSON.parse(await file.text()));
        const result = await fetch('/api/playlists/import-json',{method:'POST',headers:{'Content-Type':'application/json'},body}).then(r=>r.json());
        if (result.error) throw Error(result.error);
        send({kind:'import'});
        notify('已恢复 '+result.imported_playlists+' 个歌单、'+result.imported_tracks+' 首曲目');
      }
    } catch (err) { notify(err.message || '文件读取失败'); }
  });
  document.addEventListener('keydown',e => {
    if (e.isComposing) return;
    if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='w')) {
      e.preventDefault();send({kind:'dismiss'});
    }
    if (!e.target.matches('.icon-pick-card')) return;
    const step = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-4, ArrowDown:4 }[e.key];
    if (!step) return;
    e.preventDefault();
    const cards = [...panel.querySelectorAll('.icon-pick-card')].filter(el=>el.getClientRects().length);
    cards[cards.indexOf(e.target)+step]?.focus();
  });
  let wheel = 0, lastWheel = 0, lastRange;
  panel.addEventListener('wheel',e => {
    if (!e.target.matches('input[type=range]') || e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    if (lastRange!==e.target || wheel*e.deltaY<0 || e.timeStamp-lastWheel>200) wheel=0;
    lastRange=e.target;
    lastWheel=e.timeStamp;
    wheel+=e.deltaMode ? Math.sign(e.deltaY)*28 : e.deltaY;
    if (Math.abs(wheel)<24) return;
    if (wheel<0) lastRange.stepUp(); else lastRange.stepDown();
    wheel=0;
    lastRange.dispatchEvent(new Event('input',{bubbles:true}));
  },{passive:false});
  if (supported()) send({kind:'ready'});
  else window.addEventListener('pywebviewready',()=>send({kind:'ready'}),{once:true});
})();
