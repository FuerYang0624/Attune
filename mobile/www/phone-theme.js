'use strict';

// Phone themes use opaque surfaces so a long list or a swipe never re-blurs
// a wallpaper. Apply the last choice before the WebView's first paint.
window.PhoneTheme = (() => {
  const families = [
    ['mono', ['瓷白','#ffffff','#f5f5f5','#161616','#646464','#161616'],
             ['纯黑','#000000','#161616','#f4f4f4','#adadad','#f4f4f4']],
    ['silver',['雾银','#eef0f1','#fafbfc','#202328','#555b61','#444a50'],
              ['石墨','#191b1d','#24272a','#eff0f1','#b5bbc0','#c9cdd1']],
    ['linen',['暖纸','#f8f4eb','#fffdf8','#342b23','#6e5d49','#875029'],
             ['乌木','#211c18','#2e2721','#faf3e9','#cbbcae','#e2bd91']],
    ['sand',['砂岩','#ebe5dd','#f8f5f0','#352e28','#60554b','#69513f'],
            ['摩卡','#302925','#3d332e','#fff6ee','#d6c8bd','#e1c1aa']],
    ['seal',['朱砂','#fbf7f4','#ffffff','#2d2624','#665652','#a23829'],
            ['勃艮第','#201a1b','#302628','#faf4ef','#d2bdbd','#e59989']],
    ['brass',['白金','#f5f4ee','#fffef9','#2a2923','#646053','#796020'],
             ['黑金','#151512','#22221e','#f6f5ee','#bcb9ab','#dbc58b']],
  ];
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const id = 'attune_phone_color_v1';
  const modes = ['system','light','dark'];
  let mode = 'system', family = 'mono', onChange;
  const read = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const saved = read(id);
  if (saved) {
    const [m,f] = saved.split('/');
    if (modes.includes(m)) mode = m;
    if (families.some(item => item[0] === f)) family = f;
  } else {
    // Preserve existing brightness without changing desktop settings.
    const prior = read('attune_surface') || read('attune_mob_theme');
    if (prior) {
      mode = ['paper','linen','celadon','mist','lotus','wisteria','apricot','salt',
              'jade_tide','silk_dawn','mist_blue','light'].includes(prior) ? 'light' : 'dark';
      if (['linen','umber','silk_dawn'].includes(prior)) family='linen';
      if (['apricot','amber','vinyl_noir'].includes(prior)) family='brass';
    }
  }
  function apply() {
    const light = mode==='system' ? !system.matches : mode==='light';
    const column = light ? 1 : 2;
    const [,bg,panel,text,muted,accent] = families.find(item=>item[0]===family)[column];
    root.dataset.theme = light ? 'light' : 'dark';
    root.dataset.phoneColor = family;
    for (const [key,value] of Object.entries({bg, panel, text, muted, accent})) {
      root.style.setProperty('--'+key,value);
    }
    document.querySelector('#metaThemeColor').content = bg;
    if (!onChange) return;
    for (const btn of document.querySelectorAll('[data-tone]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.tone===mode));
    }
    for (const [i,btn] of document.querySelectorAll('[data-color-choice]').entries()) {
      const [label,base,,ink,,spot] = families[i][column];
      btn.style.setProperty('--card-bg',base);
      btn.style.setProperty('--card-ink',ink);
      btn.style.setProperty('--mark',spot);
      btn.replaceChildren(document.createElement('i'),label);
      btn.setAttribute('aria-pressed', String(btn.dataset.colorChoice===family));
    }
    onChange(light);
  }
  function choose(m, f) {
    if (m===mode && f===family) return;
    mode=m;
    family=f;
    try { localStorage.setItem(id, mode + '/' + family); } catch {}
    apply();
  }
  apply();
  return {
    bind(handler) {
      onChange=handler;
      const grid = document.querySelector('.phone-swatches');
      for (const [value] of families) {
        const button=document.createElement('button');
        button.type='button';
        button.dataset.colorChoice=value;
        button.onclick=()=>choose(mode,value);
        grid.append(button);
      }
      document.querySelectorAll('[data-tone]').forEach(btn=>btn.onclick=()=>choose(btn.dataset.tone,family));
      const sync = () => { if (mode==='system') apply(); };
      if (system.addEventListener) system.addEventListener('change',sync);
      else system.addListener(sync);
      apply();
    }
  };
})();
