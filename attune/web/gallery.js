// Shared with the standalone phone app. Run scripts/sync_gallery.py after changes.
(() => {
  'use strict';
  const base = new URL('photos/', document.currentScript.src);
  const limit = 12 * 1024 * 1024;
  const publicImage = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//;
  const sourcePage = /^https:\/\/commons\.wikimedia\.org\/(?:wiki\/File:|w\/index\.php\?curid=\d+$)/i;
  const isHD = (w,h) => Math.min(w,h) >= 1080 && Math.max(w,h) >= 1920 && w*h <= 40000000;
  const titleOf = text => String(text || '').replace(/<[^>]*>/g,'').replace(/(^File:|\.(jpeg|jpg)$)/gi,'')
    .replace(/\s*\(Unsplash\)/gi,'').replace(/_/g,' ').replace(/\s+/g,' ').trim().slice(0,125);
  const cleanUrl = url => String(url || '').split('?')[0];
  const thumbnail = url => url.replace('/commons/', '/commons/thumb/') + '/500px-' + url.split('/').pop();
  const keywords = window.AttunePhotoKeywords;
  // KDE Plasma v6.6.5. Metadata only, each file resolves to the upstream original.
  // Array columns: theme, title, author, license, full size, screenshot extension, portrait size.
  const plasmaFiles = [
    ["MilkyWay", "Milky Way 银河", "ruvkr", "CC-BY-SA-4.0", "5120x2880.png", "png", "1080x1920.png"],
    ["Flow", "Flow 流彩", "Sandra Smukaste", "CC-BY-SA-4.0", "5120x2880.jpg", "png", ""],
    ["Altai", "Altai 远山", "Alesya Khoteeva", "CC-BY-SA-4.0", "5120x2880.png", "png", "1080x1920.png"],
    ["IceCold", "Ice Cold 冰封", "Santiago Cézar", "CC-BY-SA-4.0", "5120x2880.png", "png", ""],
    ["Kokkini", "Kokkini 红岸", "Ken Vermette", "LGPLv3", "3840x2160.png", "png", ""],
    ["Honeywave", "Honeywave 金波", "Ken Vermette", "CC-BY-SA-4.0", "5120x2880.jpg", "png", "1080x1920.jpg"],
    ["SafeLanding", "Safe Landing 着陆", "Louis Durrant", "CC-BY-SA-4.0", "5120x2880.jpg", "jpg", "1622x2880.jpg"],
    ["Patak", "Patak 寒溪", "Áron Kovács", "CC-BY-SA-4.0", "5120x2880.png", "png", "1080x1920.png"],
    ["Cascade", "Cascade 飞瀑", "Ken Vermette", "LGPLv3", "3840x2160.png", "png", ""],
    ["Cluster", "Cluster 星团", "Ken Vermette", "LGPLv3", "3840x2160.png", "png", ""],
    ["Volna", "Volna 碧波", "Nikita Babin", "CC-BY-SA-4.0", "5120x2880.jpg", "png", ""],
    ["Shell", "Shell 彩贝", "Lucas Andrade", "CC-BY-SA-4.0", "5120x2880.jpg", "png", ""],
    ["Opal", "Opal 宝光", "Ken Vermette", "LGPLv3", "3840x2160.png", "png", ""],
    ["Canopee", "Canopée 华盖", "Ken Vermette", "LGPLv3", "3840x2160.png", "png", ""],
    ["BytheWater", "By the water 河畔", "Maciej Wiklo", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["EveningGlow", "Evening Glow 晚霞", "Ian Hex", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["Autumn", "Autumn 秋色", "RJ Quiralta", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["Coast", "Coast 海滨", "Krystian Zajdel", "CC-BY-SA-4.0", "5120x2880.png", "", "1440x2960.png"],
    ["ColdRipple", "Cold Ripple 寒波", "Risto Saukonpää", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["ColorfulCups", "Colorful Cups 彩杯", "Dmitri Popov", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["DarkestHour", "Darkest Hour 暗夜", "Risto Saukonpää", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["Elarun", "Elarun 虚幻", "Nuno Pinheiro", "LGPLv3", "2560x1600.png", "jpg", ""],
    ["FallenLeaf", "Fallen Leaf 落叶", "Martin Klapetek", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["FlyingKonqui", "飞天 Konqi", "Timothée Giet", "LGPLv3", "2560x1600.png", "png", ""],
    ["Grey", "Grey 净灰", "Sigi Sagi", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["Kay", "Kay K 印象", "ruvkr", "CC-BY-SA-4.0", "5120x2880.png", "", "1080x1920.png"],
    ["Kite", "Kite 风筝", "Risto Saukonpää", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["Mountain", "Mountain 雪峰", "Andy Betts", "CC-BY-SA-4.0", "5120x2880.png", "", "1080x1920.png"],
    ["Nexus", "Nexus 纽带", "Krystian Zajdel", "CC-BY-SA-4.0", "5120x2880.png", "", "1080x1920.png"],
    ["Nuvole", "Nuvole 星云", "Krystian Zajdel", "CC-BY-SA-4.0", "5120x2880.png", "", "1080x1920.png"],
    ["OneStandsOut", "One Stands Out 不凡", "Risto Saukonpää", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["Orionids", "Orionids 星风", "Krystian Zajdel", "CC-BY-SA-4.0", "5120x2880.png", "", "1440x2960.png"],
    ["PastelHills", "Pastel Hills 粉岭", "Lionel", "LGPLv3", "3200x2000.jpg", "jpg", ""],
    ["Path", "Path 林道", "Risto Saukonpää", "LGPLv3", "2560x1600.jpg", "jpg", ""],
    ["ScarletTree", "Scarlet Tree 红树", "axo1otl", "CC-BY-SA-4.0", "5120x2880.png", "", "1080x1920.png"],
    ["summer_1am", "Summer 1AM 夏夜", "Risto Saukonpää", "LGPLv3", "2560x1600.jpg", "jpg", ""],
  ];
  const plasmaRoot = 'https://raw.githubusercontent.com/KDE/plasma-workspace-wallpapers/v6.6.5/';
  const plasma = new Map();
  for (const [theme,title,author,license,wide,shot,tall] of plasmaFiles) {
    const base = plasmaRoot+theme+'/contents/';
    for (const file of [wide,tall].filter(Boolean)) {
      const [width,height] = file.split('.')[0].split('x').map(Number);
      const id = 'kde:'+theme+':'+file;
      const url = base+'images/'+file;
      const thumb = shot ? base+'screenshot.'+shot : base+'images/'+tall;
      plasma.set(id,{id,url,thumb,width,height,title,author,license,provider:'KDE Plasma',
        source:'https://github.com/KDE/plasma-workspace-wallpapers/tree/v6.6.5/'+theme,
        tags:theme.replace(/([a-z])([A-Z])/g,'$1 $2')+' KDE Plasma'});
    }
  }
  const studioRoot = 'https://raw.githubusercontent.com/brevityA/CoreBuildsApps/main/Wallpapers/';
  const studioTags = {
    motion:'动感 光影 abstract motion 光轨', horizons:'山川 暮色 horizon landscape mountains sunset',
    retrowave:'霓虹 复古 vaporwave synthwave neon', amoled:'极简 暗色 minimal black dark',
    'deep-space':'深空 星空 科幻 space stars sci-fi', cinema:'影院 夜晚 霓虹 cinema neon night',
    'icon-echo':'抽象 色彩 abstract colors', flux:'抽象 流光 abstract gradient flow'
  };
  function studioAssets(series,file) {
    if (!/^series-\d{1,3}-[a-z-]+$/.test(series) || !/^corebuilds-\d{1,4}-[a-z0-9-]+$/.test(file)) return;
    return {id:'studio:'+series+':'+file,provider:'Core Builds',
      url:studioRoot+series+'/'+file+'.png', thumb:studioRoot+'thumbs/'+file+'.jpg',
      source:'https://github.com/brevityA/CoreBuildsApps/tree/main/Wallpapers/'+series};
  }
  function studioList(index) {
    const groups = new Map();
    for (const item of index.wallpapers.slice(0,600)) {
      if (item.resolution !== '3840x2160') continue;
      const file = item.url?.split('/').pop().replace(/\.png$/,'');
      const paths = studioAssets(item.series,file);
      if (!paths || paths.url !== item.url || paths.thumb !== item.thumb) continue;
      const group = item.series.replace(/^series-\d+-/,'');
      if (!groups.has(group)) groups.set(group,[]);
      groups.get(group).push({...paths,title:titleOf(item.name).replace(/^\d+ /,''),
        tags:studioTags[group] || group,author:'Core Builds',width:3840,height:2160});
    }
    return interleave([...groups.values()]);
  }
  // Bing's CN archive supplies localized titles and the original Microsoft
  // image identifiers. Keep search local and fetch only visible thumbnails.
  function bingAssets(key,date) {
    if (!/^OHR\.[A-Za-z0-9_-]{1,100}$/.test(key) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const url='https://www.bing.com/th?id='+key+'_UHD.jpg';
    return {id:'bing:'+date+':'+key,provider:'必应每日',url,thumb:url+'&w=480&h=270&c=7',
      source:'https://bing.npanuhin.me/CN/zh/'+date+'.jpg'};
  }
  function bingList(index) {
    const rows = [];
    for (const item of index.slice(-4000).reverse()) {
      const key = /^https:\/\/bing\.com\/th\?id=(OHR\.[A-Za-z0-9_-]+)_UHD\.jpg$/.exec(item.bing_url)?.[1];
      const paths = bingAssets(key,item.date);
      if (!paths) continue;
      const title = titleOf(item.title || item.caption || item.date);
      const tags = key.slice(4).split('_')[0].replace(/([a-z])([A-Z])/g,'$1 $2');
      const about=[title,item.caption,item.subtitle,item.description].join(' ');
      const themes=about.match(/雪山|雪峰|雪景|冰川|极光|星空|银河|山脉|群山|森林|海岸|海滩|海洋|湖泊|日落|日出|星云|晚霞|瀑布|沙漠|城市|小镇|古城|峡谷|草原|动物|樱花|湿地|建筑|灯塔/g) || [];
      if (/(?:山|峰)/.test(title) && /雪|冰川/.test(about)) themes.push('雪山');
      rows.push({...paths,title,author:titleOf(item.copyright),width:3840,height:2160,
        title_en:tags,tags:[titleOf(item.caption),titleOf(item.subtitle),item.date,...new Set(themes)]});
    }
    return rows;
  }
  function validCollection(p) {
    const [name,a,b] = String(p.id).split(':');
    const paths = name==='bing' ? bingAssets(b,a) : name==='studio' ? studioAssets(a,b) : plasma.get(p.id);
    return paths && ['id','url','thumb','provider','source'].every(k=>p[k]===paths[k]);
  }
  function mirror(url) {
    if (url.startsWith(plasmaRoot)) return url.replace(plasmaRoot,'https://cdn.jsdelivr.net/gh/KDE/plasma-workspace-wallpapers@v6.6.5/');
    if (url.startsWith(studioRoot)) return url.replace(studioRoot,'https://cdn.jsdelivr.net/gh/brevityA/CoreBuildsApps@main/Wallpapers/');
  }
  async function loadPublic(url,signal,alternate=mirror(url)) {
    const request = async (target,canRetry) => {
      const local=new AbortController();
      const abort=()=>local.abort();
      if (signal.aborted) abort();
      signal.addEventListener('abort',abort,{once:true});
      // Bound the initial connection while keeping cancellation active for the body.
      const timer=canRetry ? setTimeout(abort,4200) : null;
      try {
        const r=await fetch(target,{signal:local.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if (!r.ok) throw Error('暂时无法读取图源');
        return r;
      } finally { clearTimeout(timer); }
    };
    try { return await request(url,!!alternate); }
    catch(e) {
      if (signal.aborted || !alternate) throw e;
      return request(alternate,false);
    }
  }
  const feeds = {
    bing: ['https://bing.npanuhin.me/CN-zh.min.json',bingList],
    studio: [studioRoot+'manifest.json',studioList]
  };
  const feedCache = new Map();
  function interleave(groups) {
    const rows = [];
    for (let i=0, end=Math.max(0,...groups.map(g=>g.length)); i<end; i++)
      for (const g of groups) if (g[i]) rows.push(g[i]);
    return rows;
  }
  async function collection(source,q,offset,orientation,ultra,refresh,signal) {
    if (orientation==='tall' && source!=='plasma') return {results:[]};
    let rows;
    if (source==='plasma') rows = [...plasma.values()];
    else {
      const [url,read] = feeds[source];
      let cache = feedCache.get(source);
      if (!cache || refresh || Date.now()-cache.at > 3600000) {
        try {
          const response=await loadPublic(url,signal);
          const fresh = read(await response.json());
          if (!fresh.length) throw Error('图源没有可用内容');
          cache={rows:fresh,at:Date.now()};
          feedCache.set(source,cache);
        } catch (e) { if (!cache || signal.aborted) throw e; }
      }
      rows = cache.rows;
    }
    const pageSize = 16;
    const matches = rows.filter(p=>fits(p,orientation,ultra) && (!q || keywords.match(p,q)));
    if (orientation==='all' && source==='plasma') {
      const portrait = innerHeight>innerWidth;
      matches.sort((a,b)=>Number((b.height>b.width)===portrait)-Number((a.height>a.width)===portrait));
    }
    const start=offset||0, end=start+pageSize;
    return {results:matches.slice(start,end),cursor:end<matches.length ? end : null};
  }
  const commonsLicense = /^(PD|CC0|CC BY(?:-SA)?(?: \d\.\d)?)$/;
  function wallAssets(key, ext) {
    const folder = key.slice(0, 2);
    return {
      id:'wh:' + key, source:'https://wallhaven.cc/w/' + key,
      thumb:`https://th.wallhaven.cc/lg/${folder}/${key}.jpg`,
      url:`https://w.wallhaven.cc/full/${folder}/wallhaven-${key}.${ext}`
    };
  }
  function safeOnline(a) {
    if (!a || a.builtin || !isHD(a.width, a.height)) return false;
    if (a.provider === 'Wallhaven') {
      const m = /^wh:([a-z0-9]{6})$/.exec(a.id);
      if (!m || typeof a.url !== 'string') return false;
      const urls = wallAssets(m[1], a.url?.endsWith('.png') ? 'png' : 'jpg');
      return ['url','thumb','source'].every(k => a[k] === urls[k]);
    }
    if (['必应每日','Core Builds','KDE Plasma'].includes(a.provider)) return !!validCollection(a);
    return commonsLicense.test(a.license) && publicImage.test(a.url) && publicImage.test(a.thumb)
      && sourcePage.test(a.source) && /\.jpe?g$/i.test(a.url);
  }

  // Native phones can query the public API directly. WebViews on desktop
  // use a fixed JSON endpoint because the search endpoint lacks CORS.
  const artworkTags = new Map([['iron man',2816],['spider-man',2319]]);
  async function wallhaven(term, page, signal, orientation, refresh, ultra) {
    const tag = artworkTags.get(term.toLowerCase());
    const args = new URLSearchParams({q:tag ? 'id:'+tag : term, page:page || 1});
    const native = window.Capacitor?.Plugins?.CapacitorHttp;
    let data;
    if (native && window.Capacitor.isNativePlatform?.()) {
      args.set('purity', '100');
      args.set('sorting', tag ? 'favorites' : term ? 'relevance' : 'toplist');
      if (orientation !== 'all') {
        args.set('ratios', orientation === 'tall' ? 'portrait' : 'landscape');
        args.set('atleast', orientation === 'tall' ? '1080x1920' : '1920x1080');
      }
      if (ultra) args.set('atleast', {tall:'2160x3840', wide:'3840x2160', all:'2160x2160'}[orientation]);
      const r = await native.request({url:'https://wallhaven.cc/api/v1/search?' + args,
        method:'GET', responseType:'json', connectTimeout:3500, readTimeout:6000});
      if (signal.aborted || r.status !== 200) throw Error('壁纸站暂不可用');
      data = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    } else {
      args.set('orientation', orientation);
      if (ultra) args.set('uhd','1');
      if (refresh) args.set('refresh','1');
      data = await query('/api/gallery/wallhaven?' + args, signal);
    }
    const results = [];
    for (const a of data.data || []) {
      const ext = {'image/jpeg':'jpg','image/png':'png'}[a.file_type];
      if (!ext || a.purity !== 'sfw' || !/^[a-z0-9]{6}$/.test(a.id) ||
          !(a.file_size > 0 && a.file_size <= limit) || !isHD(a.dimension_x,a.dimension_y)) continue;
      results.push({...wallAssets(a.id,ext), title:term || '热门壁纸',
        provider:'Wallhaven', width:a.dimension_x, height:a.dimension_y});
    }
    // Within each set of relevant matches, surface higher resolution artwork first.
    const target = orientation === 'tall' || (orientation === 'all' && innerWidth < innerHeight) ? 9/16 : 16/9;
    const score = p => Number(is4k(p))*2 + Number(Math.abs(p.width/p.height - target) < 0.08);
    results.sort((a,b) => score(b) - score(a));
    const meta = data.meta || {};
    return {results, cursor:+meta.current_page < Math.min(100,+meta.last_page) ? +meta.current_page + 1 : null};
  }

  const translated = new Map();
  async function searchTerms(q, signal) {
    const terms = keywords.terms(q);
    if (!terms.length) return [q];
    if (!/[\u3400-\u9fff]/.test(terms[0])) return terms;
    // Unknown proper names can be matched against English Wikidata labels.
    if (!translated.has(q)) {
      const local = new AbortController();
      const stop = () => local.abort();
      signal.addEventListener('abort', stop, {once:true});
      const timer = setTimeout(stop, 2100);
      try {
        const args = new URLSearchParams({action:'wbsearchentities',format:'json',origin:'*',
          language:'zh',uselang:'en',type:'item',search:q,limit:3});
        const d = await query('https://www.wikidata.org/w/api.php?' + args, local.signal);
        const hit = d.search?.find(p => ['en','mul'].includes(p.display?.label?.language) &&
          /[a-z]/i.test(p.label) && p.label.length <= 64);
        if (translated.size > 60) translated.clear();
        if (hit) translated.set(q, hit.label);
      } catch {} finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', stop);
      }
    }
    const label = translated.get(q);
    return label ? [label, ...terms.filter(s=>s!==label)] : terms;
  }


  async function query(url, signal) {
    const r = await fetch(url, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
    if (!r.ok) throw Error('图库暂时繁忙');
    return r.json();
  }
  async function commons(q, cursor, signal) {
    const args = new URLSearchParams({
      action:'query', format:'json', formatversion:2, origin:'*', prop:'imageinfo',
      iiprop:'url|size|mime|extmetadata', iiextmetadatafilter:'LicenseShortName|Artist', iiurlwidth:500,
      ...(q ? {generator:'search',gsrnamespace:6,gsrlimit:36,gsrsearch:q,gsroffset:cursor || 0} :
        {generator:'categorymembers',gcmtitle:'Category:Images from Unsplash',gcmtype:'file',gcmlimit:36,
          gcmsort:'timestamp',gcmdir:'desc',...(cursor ? {gcmcontinue:cursor} : {})})
    });
    const data = await query('https://commons.wikimedia.org/w/api.php?' + args, signal);
    if (data.error) throw Error('图库暂时繁忙');
    const results = [];
    for (const page of (data.query?.pages || []).sort((a,b) => a.index-b.index)) {
      const info = page.imageinfo?.[0];
      if (!info || info.size > limit || info.mime !== 'image/jpeg') continue;
      const meta = info.extmetadata, license = meta?.LicenseShortName?.value;
      if (!(commonsLicense.test(license) || license === 'Public domain')) continue;
      const url = cleanUrl(info.url);
      results.push({id:url, url, title:titleOf(page.title), width:info.width, height:info.height,
        source:info.descriptionurl, thumb:cleanUrl(info.thumburl), author:titleOf(meta.Artist?.value),
        license:license === 'Public domain' ? 'PD' : license});
    }
    return {results:results.filter(safeOnline), cursor:data.continue?.[q?'gsroffset':'gcmcontinue'], provider:'Commons'};
  }
  async function openverse(q, page, signal) {
    const params = new URLSearchParams({q,license:'cc0,pdm,by,by-sa',size:'large',source:'wikimedia',page_size:20,page:page||1});
    const data = await query('https://api.openverse.org/v1/images/?' + params, signal);
    const results = [];
    for (const item of data.results || []) {
      if (item.mature || !['cc0','pdm','by','by-sa'].includes(item.license) || item.filesize > limit) continue;
      const url = cleanUrl(item.url);
      results.push({id:url, url, title:titleOf(item.title), width:item.width, height:item.height,
        source:item.foreign_landing_url, thumb:thumbnail(url), author:titleOf(item.creator),
        license:({cc0:'CC0',pdm:'PD',by:'CC BY','by-sa':'CC BY-SA'})[item.license] +
          (item.license.startsWith('by') && /^\d\.\d$/.test(item.license_version) ? ' ' + item.license_version : '')});
    }
    return {results:results.filter(safeOnline), cursor:data.page < data.page_count ? data.page+1 : null, provider:'Openverse'};
  }
  function readList(key) {
    try { const data = JSON.parse(localStorage.getItem(key)); return Array.isArray(data) ? data : []; }
    catch { return []; }
  }
  const starredKey = 'attune_gallery_stars_v1';
  const stars = readList(starredKey);
  const memory = new Map();
  let catalog, fallback = [];
  async function bundled() {
    if (catalog) return;
    const data = window.attuneGalleryFixture || await Promise.all(['catalog','online'].map(async file => {
      const res = await fetch(new URL(file + '.json',base));
      if (!res.ok) throw Error('图库清单未找到');
      return res.json();
    }));
    catalog = data[0].map(p => {
      const url = new URL(p.id+'.jpg',base).href;
      return {...p, url, thumb:new URL('thumbs/'+p.id+'.jpg',base).href, builtin:true};
    });
    fallback = data[1].map(p=>({...p,id:p.url,thumb:thumbnail(p.url)})).filter(safeOnline);
  }

  // Check the JPEG frame before the browser allocates a full-sized image.
  function checkJpeg(buf) {
    const d = new DataView(buf);
    if (d.byteLength < 12 || d.getUint16(0) !== 0xffd8) throw Error('该文件不是 JPEG 图片');
    let i = 2;
    while (i+9 < d.byteLength && d.getUint8(i) === 255) {
      const type = d.getUint8(i+1);
      if (type === 255) { i++; continue; }
      const len = d.getUint16(i+2);
      if (len < 2 || i+2+len > d.byteLength || type === 0xda) break;
      if ([0xc0,0xc1,0xc2].includes(type) && len >= 8) {
        if (!isHD(d.getUint16(i+7), d.getUint16(i+5))) throw Error('原图尺寸超出范围，请换一张');
        return;
      }
      i += 2 + len;
    }
    throw Error('图片数据不完整');
  }
  async function original(photo,signal) {
    if (!photo.builtin && !safeOnline(photo)) throw Error('图片来源已失效');
    if (!photo.builtin) return readOriginal(photo,await loadPublic(photo.url,signal,photo.provider==='必应每日'?photo.source:mirror(photo.url)));
    const response = await fetch(photo.url, {signal,credentials:'same-origin',referrerPolicy:'no-referrer'});
    return readOriginal(photo,response);
  }
  async function readOriginal(photo,response) {
    if (!response.ok) throw Error('暂时无法读取原图，请稍后再试');
    const tooLarge = () => Error('原图超过 12 MB，请换一张');
    if (Number(response.headers.get('content-length')) > limit) { await response.body?.cancel(); throw tooLarge(); }
    const reader = response.body?.getReader();
    const parts = [];
    let length = 0;
    if (reader) {
      for (;;) {
        const {done,value} = await reader.read();
        if (done) break;
        if ((length += value.length) > limit) { await reader.cancel(); throw tooLarge(); }
        parts.push(value);
      }
    } else parts.push(await response.arrayBuffer());
    const png = /\.png$/i.test(photo.url);
    const img = new Blob(parts, {type:png ? 'image/png' : 'image/jpeg'});
    if (img.size > limit) throw tooLarge();
    if (png) {
      const view = new DataView(await img.slice(0,24).arrayBuffer());
      if (view.byteLength < 24 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a ||
          view.getUint32(12) !== 0x49484452 || !isHD(view.getUint32(16),view.getUint32(20)))
        throw Error('PNG 图片不完整或尺寸超出范围');
    } else checkJpeg(await img.arrayBuffer());
    return img;
  }

  const icons = {
    close:'M6 6l12 12M18 6 6 18', back:'m14 5-7 7 7 7',
    refresh:'M20 6v5h-5M4 18v-5h5M5 9a7.6 7.6 0 0 1 14.5 1M19 15a7.6 7.6 0 0 1-14.5-1',
    heart:'M12 20C9 17.8 2.5 13 2.5 8a5 5 0 0 1 9.5-2 5 5 0 0 1 9.5 2c0 5-6.5 9.8-9.5 12Z',
    search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21',
    save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', next:'m10 5 7 7-7 7',
    expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'
  };
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
  const dlg = document.createElement('dialog');
  dlg.className = 'ag';
  dlg.setAttribute('aria-label','高清壁纸');
  dlg.innerHTML = `
    <header>
      <button type="button" class="ag-icon" data-back hidden aria-label="返回图库">${svg('back')}</button>
      <h2>高清壁纸</h2>
      <nav aria-label="壁纸来源">
        <button data-tab="local">精选</button><button data-tab="net">在线</button><button data-tab="stars">收藏</button>
      </nav>
      <button type="button" class="ag-icon" data-close aria-label="关闭图库">${svg('close')}</button>
    </header>
    <section class="ag-list">
      <form role="search">
        <label>${svg('search')}<input maxlength="60" type="search" aria-label="在线找图" placeholder="搜索壁纸" autocomplete="off"></label>
        <button class="ag-primary" type="submit">找图</button>
        <button class="ag-icon" data-refresh type="button" title="刷新在线图片" aria-label="刷新在线图片">${svg('refresh')}</button>
        <select aria-label="图片方向"><option value="all">全部方向</option><option value="wide">横屏</option><option value="tall">竖屏</option></select>
      </form>
      <div class="ag-filters">
        <div class="ag-tags"></div>
        <div class="ag-online" hidden>
          <select aria-label="选择图源" data-provider>
            <option value="all">综合壁纸</option><option value="art">Wallhaven</option><option value="bing">必应每日</option>
            <option value="studio">Core Builds</option><option value="plasma">KDE Plasma</option><option value="commons">开放图库</option>
          </select>
          <span class="ag-source-hint"></span>
        </div>
        <button type="button" data-uhd aria-pressed="false" title="长边至少 3840，短边至少 2160 像素">4K+</button>
      </div>
      <div class="ag-scroll">
        <div class="ag-info" role="status"></div>
        <div class="ag-grid"></div>
        <button class="ag-more" hidden>加载更多</button>
      </div>
    </section>
    <section class="ag-preview" hidden>
      <div class="ag-stage">
        <img alt=""><button aria-label="上一张" data-prev>${svg('back')}</button><button aria-label="下一张" data-next>${svg('next')}</button>
        <button aria-label="切换铺满预览" title="切换铺满预览" data-fit>${svg('expand')}</button>
      </div>
      <div class="ag-caption"><strong></strong><a target="_blank" rel="noopener noreferrer"></a></div>
      <div class="ag-license" hidden></div>
      <div class="ag-status" role="status"></div>
      <div class="ag-actions">
        <button data-heart aria-label="收藏壁纸" class="ag-icon">${svg('heart')}</button>
        <button data-save>${svg('save')}下载原图</button>
        <button data-desktop hidden>设为电脑桌面</button>
        <button data-apply class="ag-primary">设为应用壁纸</button>
      </div>
    </section>`;
  document.body.appendChild(dlg);
  const el = s => dlg.querySelector(s);
  const grid = el('.ag-grid'), info = el('.ag-info'), input = el('input'), filter = el('select');
  const provider = el('[data-provider]'), uhd = el('[data-uhd]');
  const is4k = p => Math.max(p.width,p.height) >= 3840 && Math.min(p.width,p.height) >= 2160;
  const img = el('.ag-stage img'), status = el('.ag-status');
  let tab='local', topic='', remote=null, pending, loading, selected, selectedBlob, previewUrl;
  let visible=[], cardFocus, busy=false;
  let onQuotePhoto=null;
  function setQuoteTarget(callback) {
    onQuotePhoto=typeof callback==='function' ? callback : null;
    el('[data-apply]').textContent=onQuotePhoto ? '用作一言配图' :
      window.AttuneSurface?.flat ? '恢复玻璃并应用' : '设为应用壁纸';
  }
  const liked = p => stars.some(x => x.id === p.id);
  function star(button, p) {
    button.setAttribute('aria-pressed',String(liked(p)));
    button.title = liked(p) ? '取消收藏' : '收藏壁纸';
    button.setAttribute('aria-label',button.title);
  }
  function toggle(p) {
    const i = stars.findIndex(x=>x.id===p.id);
    if (i>=0) stars.splice(i,1); else stars.unshift(p.builtin?{id:p.id}:p);
    try { localStorage.setItem(starredKey, JSON.stringify(stars)); }
    catch {
      if (i>=0) stars.splice(i,0,p); else stars.shift();
      (selected ? status : info).textContent='存储空间不足，请清理后再收藏';
      return;
    }
    if (selected) star(el('[data-heart]'),p);
    else if (tab==='stars') draw();
    grid.querySelectorAll('.ag-star').forEach((b,j) => star(b,visible[j]));
  }
  function tags() {
    el('.ag-online').hidden = tab !== 'net';
    const wrap=el('.ag-tags');
    wrap.hidden=tab!=='local';
    el('.ag-source-hint').textContent=({
      all:'Wallhaven · 必应每日 · Core Builds · KDE Plasma',
      art:'社区壁纸',bing:'中国区每日摄影',studio:'4K 数字艺术',
      plasma:'Plasma 桌面与手机壁纸',commons:'Wikimedia Commons · Openverse'
    })[provider.value];
    const state = JSON.stringify([tab,topic]);
    if (wrap.dataset.state === state) return;
    wrap.dataset.state=state;
    wrap.replaceChildren();
    if (tab!=='local') return;
    const opts = [...new Set(catalog.map(p=>p.category))];
    for (const label of ['',...opts]) {
      const btn=document.createElement('button');
      btn.textContent=label || '全部';
      btn.setAttribute('aria-pressed',String(topic===label));
      btn.onclick=()=>{ topic=label; draw(true); };
      wrap.append(btn);
    }
  }
  function draw(reset=false) {
    if (!catalog) return;
    dlg.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.tab)));
    tags();
    const items=tab==='local' ? catalog.filter(p=>!topic || p.category===topic) :
      tab==='stars' ? stars.map(x=>catalog.find(p=>p.id===x.id) || (safeOnline(x) && x)).filter(Boolean) :
        (remote?.results || []);
    const show4k = uhd.getAttribute('aria-pressed') === 'true';
    const next=items.filter(p=>fits(p,filter.value,show4k));
    const append = tab==='net' && grid.children.length===visible.length && visible.every((p,i)=>p===next[i]);
    const start = append ? visible.length : 0;
    visible=next;
    const gridItems = document.createDocumentFragment();
    visible.slice(start).forEach(p => {
      const card = document.createElement('div');
      card.className='ag-card';
      card.innerHTML=`<button class="ag-view"><img alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async"><span></span><small></small></button>
        <button class="ag-star" aria-label="收藏壁纸">${svg('heart')}</button>`;
      const thumb = card.querySelector('img'), b=card.querySelector('.ag-view'), heart=card.querySelector('.ag-star');
      thumb.onerror=()=>{
        const backup=mirror(p.thumb);
        if (backup && thumb.src!==backup) { thumb.src=backup; return; }
        thumb.hidden=true; card.classList.add('ag-missing');
      };
      thumb.src=p.thumb;
      b.querySelector('span').textContent=p.provider==='Wallhaven' ? '' : p.title;
      b.setAttribute('aria-label',p.title+' · '+p.width+' × '+p.height);
      b.querySelector('small').textContent=p.width+' × '+p.height+'  ·  '+(p.provider || (p.license==='PD'?'公有领域':p.license));
      if (is4k(p)) {
        const mark=document.createElement('em');
        mark.textContent='4K+';
        b.appendChild(mark);
      }
      b.onclick=()=>{cardFocus=b; preview(p);};
      star(heart,p); heart.onclick=()=>toggle(p);
      gridItems.append(card);
    });
    if (append) grid.appendChild(gridItems); else grid.replaceChildren(gridItems);
    if (reset) el('.ag-scroll').scrollTop=0;
    const bits = tab==='net' ? [visible.length ? '已显示 '+visible.length+' 张' : '',
      pending ? '正在查找…' : remote?.note] : [];
    info.textContent=bits.filter(Boolean).join('  ·  ');
    if (tab==='stars' && !items.length) info.textContent='点图片右上角的心形即可收藏。在线收藏需要联网打开。';
    else if (!visible.length && !pending) info.textContent=items.length ?
      (show4k ? '本批没有符合条件的 4K 图片，可取消 4K+ 或加载更多。' : '这个方向暂无图片，请试试全部方向。') :
      (remote?.note || '没有匹配的高清图片，请换一个关键词。');
    if (tab==='net' && !pending && !visible.length && show4k && !remote?.note)
      info.textContent='暂无符合条件的 4K 原图，试试取消 4K+ 或切换方向。';
    if (tab==='net' && !pending && !visible.length && filter.value==='tall' && ['bing','studio'].includes(provider.value))
      info.textContent='这个图源只提供横屏壁纸。试试 Wallhaven 或 KDE Plasma。';
    const more=el('.ag-more');
    more.hidden=tab!=='net'||!remote?.cursor;
    more.disabled=!!pending;
    more.textContent=pending?'正在加载…':remote?.manualOnly?'重试加载':'加载更多';
  }
  const scroller = el('.ag-scroll');
  let lastTop=0, lastLoad=0;
  const fits = (p,orientation,ultra) => (!ultra || is4k(p)) &&
    (orientation==='all' || (orientation==='wide' ? p.width>=p.height : p.height>p.width));
  function loadAtEnd() {
    if (!dlg.open || selected || pending || tab!=='net' || !remote?.cursor || remote.manualOnly) return;
    if (scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight>180 || Date.now()-lastLoad<520) return;
    lastLoad=Date.now();
    search(topic,true);
  }
  scroller.addEventListener('scroll',()=>{
    const movedDown=scroller.scrollTop>lastTop;
    lastTop=scroller.scrollTop;
    if (movedDown) loadAtEnd();
  },{passive:true});
  // Small result sets may not overflow the viewport, but a wheel or swipe
  // toward the end should still advance them. Don't preload pages on open.
  scroller.addEventListener('wheel',e=>{if (e.deltaY>0) loadAtEnd();},{passive:true});
  let touchY;
  scroller.addEventListener('touchstart',e=>{touchY=e.touches[0]?.clientY;},{passive:true});
  scroller.addEventListener('touchend',e=>{
    if (touchY-e.changedTouches[0]?.clientY>32) loadAtEnd();
    touchY=null;
  },{passive:true});
  function stopSearch() { pending?.abort(); pending=null; }
  async function search(text, more=false, refresh=false) {
    if (more && (pending || selected)) return;
    if (!catalog || (more && !remote?.cursor)) return;
    stopSearch();
    const ctrl = pending = new AbortController();
    const q = text.trim();
    const orientation = filter.value;
    const channel = provider.value;
    const ultra = uhd.getAttribute('aria-pressed') === 'true';
    const key = JSON.stringify([q.toLowerCase(),orientation,channel,ultra]);
    const cached = memory.get(key);
    const previous = more ? remote : null;
    if (!more) { remote=null; lastLoad=lastTop=0; }
    input.value=q; topic=q; tab='net'; draw(!more);
    if (!refresh && !more && cached && Date.now()-cached.time<300000) {
      remote=cached;
      pending=null;
      draw(true);
      return;
    }
    const timer=setTimeout(()=>ctrl.abort(),11500);
    const rows = previous?.results || [];
    let term = previous?.term || q;
    const batches = {}, cursor = {}, openCursor = previous?.cursor || {};
    let failures = 0;
    const combine = () => {
      const merged = new Map(rows.map(p=>[p.id,p]));
      const groups = ['art','bing','studio','plasma','photos'].map(s=>batches[s] || []);
      for (const p of interleave(groups)) if (!merged.has(p.id)) merged.set(p.id,p);
      return [...merged.values()];
    };
    async function collect(source, fn) {
      if (more && !openCursor[source]) return;
      try {
        const part=await fn(openCursor[source]);
        if (pending !== ctrl) return;
        batches[source]=part.results.filter(p=>safeOnline(p) && fits(p,orientation,ultra));
        if (part.cursor) cursor[source]=part.cursor;
        // Keep paging stable: append once, without clearing cards or scroll position.
        if (!more && !selected && !scroller.scrollTop) {
          remote={results:combine(),term};
          draw(false);
        }
      } catch {
        failures++;
        if (more) cursor[source]=openCursor[source];
      }
    }
    try {
      const jobs = [];
      // These three feeds never receive the query. Search their indexes on device.
      for (const source of ['bing','studio','plasma']) {
        if (channel==='all'||channel===source) jobs.push(collect(source,offset=>
          collection(source,q,offset,orientation,ultra,refresh,ctrl.signal)));
      }
      if (['all','art','commons'].includes(channel)) {
        const terms = more ? [term] : await searchTerms(q,ctrl.signal);
        if (pending!==ctrl) return;
        term = terms[0];
        if (channel!=='commons') jobs.push(collect('art', async page => {
          let r = await wallhaven(page?.term || term,page?.page,ctrl.signal,orientation,refresh,ultra);
          const alternate = terms.slice(1).find(t=>!/[\u3400-\u9fff]/.test(t));
          if (!r.results.length && !more && alternate && !ctrl.signal.aborted) {
            r = await wallhaven(alternate,1,ctrl.signal,orientation,refresh,ultra);
            if (r.results.length) r.alternate = alternate;
          }
          return {...r, cursor:r.cursor ? {page:r.cursor,term:r.alternate || page?.term || term} : null};
        }));
        if (channel==='commons') jobs.push(collect('photos', async page => {
          let r;
          if (!page || page.provider==='Commons') {
            try { r=await commons(term,page?.next,ctrl.signal); }
            catch(e) { if (page || !term || ctrl.signal.aborted) throw e; }
          }
          if ((!r || (!r.results.length && !page)) && term && !ctrl.signal.aborted)
            r=await openverse(term,page?.next,ctrl.signal);
          return {...r,cursor:r?.cursor ? {next:r.cursor,provider:r.provider} : null};
        }));
      }
      await Promise.all(jobs);
      if (pending!==ctrl) return;
      let results=combine();
      if (!more && !results.length && cached) { remote={...cached,note:'已保留上次结果'}; return; }
      // If the user has already interacted with a faster feed, keep its order.
      if (!more && (selected || scroller.scrollTop) && remote?.results) {
        results=[...new Map([...remote.results,...results].map(p=>[p.id,p])).values()];
      }
      if (!more && ((!results.length && channel==='all') || channel==='commons')) {
        const known = new Set(results.map(p=>p.source));
        for (const p of [...catalog,...fallback]) {
          if (fits(p,orientation,ultra) && !known.has(p.source) && (!q || keywords.match(p,q) || (q!==term && keywords.match(p,term)))) {
            results.push(p);
            known.add(p.source);
          }
        }
      }
      const unchanged=more && results.length===rows.length;
      const note = failures ? (unchanged ? '本页暂不可用，点下方重试' :
        results.length ? '部分图源未响应' : '图源暂时无法访问，请重试') : '';
      remote={term,results,note,cursor:Object.keys(cursor).length ? cursor : null,
        manualOnly:unchanged && failures>0,time:Date.now()};
      if (results.length && !failures) {
        if (memory.size>=12) memory.delete(memory.keys().next().value);
        memory.set(key,remote);
      }
    } finally {
      clearTimeout(timer);
      if (pending===ctrl) { pending=null; draw(!more && !selected && !scroller.scrollTop); }
    }
  }
  function release() {
    loading?.abort(); loading=null;
    img.removeAttribute('src');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    selected=selectedBlob=previewUrl=null;
  }
  function controls() {
    for (const b of dlg.querySelectorAll('[data-apply], [data-save], [data-desktop]')) b.disabled=busy||!selectedBlob;
    for (const b of dlg.querySelectorAll('[data-prev], [data-next], [data-close], [data-back]')) b.disabled=busy;
    el('[data-desktop]').hidden=!window.attuneDesktopPhoto && !window.pywebview?.api?.wallpaper;
  }
  async function preview(p) {
    if (busy || !p) return;
    release();
    const ctrl=new AbortController();
    loading=ctrl;
    selected=p;
    el('.ag-list').hidden=el('nav').hidden=true;
    el('.ag-preview').hidden=el('[data-back]').hidden=false;
    el('h2').textContent='壁纸预览';
    el('[data-prev]').hidden=el('[data-next]').hidden=visible.length<2;
    el('.ag-caption strong').textContent=p.title;
    const source=el('.ag-caption a');
    if (window.webkit?.messageHandlers?.attune) source.target='_self';
    const personal = ['Wallhaven','必应每日','Core Builds'].includes(p.provider);
    const license = el('.ag-license');
    license.hidden = !personal;
    license.textContent = personal ? [p.author,'下载或设置壁纸前，请到来源页核对使用许可。'].filter(Boolean).join(' · ') : '';
    source.textContent = p.provider==='必应每日' ? '必应每日 · 原图存档 ↗' : personal ? p.provider+' · 查看作品来源 ↗' :
      [p.author || 'Wikimedia Commons', p.license==='PD'?'公有领域':p.license, '查看来源 ↗'].join(' · ');
    source.href=p.source;
    img.alt=p.title;
    img.src=p.thumb;
    status.textContent='正在加载原图…';
    star(el('[data-heart]'),p);
    controls();
    el('[data-back]').focus({preventScroll:true});
    const timer=setTimeout(()=>ctrl.abort(),30000);
    try {
      const blob=await original(p,ctrl.signal);
      if (loading!==ctrl) return;
      previewUrl=URL.createObjectURL(blob);
      img.src=previewUrl;
      await img.decode();
      if (loading!==ctrl) return;
      if (!isHD(img.naturalWidth,img.naturalHeight)) throw Error('图片清晰度不足');
      if (uhd.getAttribute('aria-pressed')==='true' && !is4k({width:img.naturalWidth,height:img.naturalHeight}))
        throw Error('来源的实际分辨率低于 4K，请更换图片');
      status.textContent=[img.naturalWidth+' × '+img.naturalHeight, (blob.size/1048576).toFixed(1)+' MB', blob.type === 'image/png' ? 'PNG' : 'JPEG'].join('   ·   ');
      selectedBlob=blob;
      controls();
    } catch (e) {
      if (loading===ctrl) status.textContent=ctrl.signal.aborted ? '原图加载超时，请稍后重试。' :
        e instanceof TypeError ? '原图暂时无法访问，请检查网络或选择已缓存的图片。' : e.message;
    } finally { clearTimeout(timer); }
  }
  function back() {
    if (!dlg.open) return false;
    if (busy) return true;
    if (!selected) { dlg.close(); return true; }
    release();
    el('.ag-list').hidden=el('nav').hidden=false;
    el('.ag-preview').hidden=el('[data-back]').hidden=true;
    el('h2').textContent='高清壁纸';
    if (tab==='stars') draw();
    if (cardFocus?.isConnected) cardFocus.focus({preventScroll:true});
    else el('[data-close]').focus();
    return true;
  }
  function move(by) {
    if (visible.length>1) preview(visible[(visible.indexOf(selected)+by+visible.length)%visible.length]);
  }
  async function action(type) {
    if (busy || !selectedBlob) return;
    busy=true;
    const p=selected, blob=selectedBlob;
    const suffix=p.provider==='Wallhaven' ? '-'+p.id.slice(3) :
      p.provider==='KDE Plasma' ? '-'+p.width+'x'+p.height : '';
    const filename='Attune-'+p.title.replace(/[^\p{L}\p{N} _-]+/gu,'').slice(0,48)+suffix+(blob.type==='image/png'?'.png':'.jpg');
    controls();
    const label=status.textContent;
    try {
      if (type==='apply') {
        const choose=onQuotePhoto;
        if (choose) {
          if (await choose(blob,p)===false) return;
        } else {
          await window.attuneApplyPhoto(blob,p);
          window.AttuneSurface?.select('glass');
        }
        dlg.close();
        window.toast?.(choose ? '已设为一言配图' : '已设为应用壁纸');
      } else {
        const desktop=type==='desktop';
        let result;
        if (window.pywebview?.api?.wallpaper) {
          const encoded=await data64(blob);
          result=await window.pywebview.api.wallpaper(encoded,filename,desktop);
        } else if (desktop) result=await window.attuneDesktopPhoto(blob, filename);
        else if (window.attuneSavePhoto) result=await window.attuneSavePhoto(blob, filename);
        else {
          const link=document.createElement('a');
          link.href=previewUrl; link.download=filename;
          dlg.append(link); link.click(); link.remove();
        }
        status.textContent=result===false ? label : desktop?'已设为电脑桌面':result===true?'已保存原图':'已请求保存原图';
      }
    } catch(e) { status.textContent=e.name==='AbortError'?label:e.message||'操作未完成，请重试'; }
    finally { busy=false; controls(); }
  }
  function data64(blob) {
    return new Promise((resolve,reject)=>{
      const f=new FileReader();
      f.onload=()=>resolve(f.result.split(',')[1]);
      f.onerror=()=>reject(f.error);
      f.readAsDataURL(blob);
    });
  }
  if (window.webkit?.messageHandlers?.attune) {
    const send = async (blob,filename,desktop=false) => {
      const data=await data64(blob);
      return new Promise((resolve,reject)=>{
        window.attunePhotoResult=state=>{
          delete window.attunePhotoResult;
          if (state==='error') reject(Error('写入失败，请检查磁盘空间和权限'));
          else resolve(state==='ok');
        };
        window.webkit.messageHandlers.attune.postMessage({type:'wallpaper',filename,data,desktop});
      });
    };
    window.attuneSavePhoto=send;
    window.attuneDesktopPhoto=(blob,filename)=>send(blob,filename,true);
  }
  dlg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
    if (!catalog) return;
    if (b.dataset.tab==='net') { search(input.value); return; }
    stopSearch();
    tab=b.dataset.tab;topic='';draw(true);
  });
  el('form').onsubmit=e=>{e.preventDefault(); input.blur(); search(input.value);};
  el('[data-refresh]').onclick=()=>search(input.value,false,true);
  filter.onchange=()=>tab==='net' ? search(topic) : draw(true);
  provider.onchange=()=>search(topic);
  uhd.onclick=()=>{
    uhd.setAttribute('aria-pressed',String(uhd.getAttribute('aria-pressed')!=='true'));
    if (tab==='net') search(topic);
    else draw(true);
  };
  el('.ag-more').onclick=()=>search(topic,true);
  el('[data-heart]').onclick=()=>toggle(selected);
  el('[data-back]').onclick=back;
  el('[data-close]').onclick=()=>dlg.close();
  el('[data-fit]').onclick=()=>img.classList.toggle('ag-cover');
  el('[data-prev]').onclick=()=>move(-1);
  el('[data-next]').onclick=()=>move(1);
  for (const type of ['save','desktop','apply']) el('[data-'+type+']').onclick=()=>action(type);
  dlg.addEventListener('cancel',e=>{ e.preventDefault(); back(); });
  dlg.addEventListener('close',()=>{
    if (dlg.open) return;
    setQuoteTarget(null);
    stopSearch(); release(); grid.replaceChildren();
  });
  dlg.addEventListener('keydown',e=>{
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key==='Escape') {e.preventDefault();back();}
    else if (selected && e.key==='ArrowRight') move(1);
    else if (selected && e.key==='ArrowLeft') move(-1);
  });
  let start;
  el('.ag-stage').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  el('.ag-stage').addEventListener('touchend',e=>{
    const end=e.changedTouches[0];
    if (!start || !end) return;
    const dx=end.clientX-start.clientX;
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.5) move(dx<0?1:-1);
    start=null;
  },{passive:true});
  window.AttuneGallery={
    back, isOpen:()=>dlg.open,
    async open(options) {
      if (dlg.open || busy) return;
      // A same-tick reopen can precede the previous dialog's queued close event.
      stopSearch(); release();
      setQuoteTarget(options?.onQuotePhoto);
      tab='local';topic='';input.value='';filter.value='all';provider.value='all';uhd.setAttribute('aria-pressed','false');
      img.classList.remove('ag-cover');
      el('.ag-preview').hidden=el('[data-back]').hidden=true;
      el('.ag-list').hidden=el('nav').hidden=false;
      el('h2').textContent='高清壁纸';
      dlg.showModal();
      info.textContent='正在打开图库…';
      try { await bundled(); draw(true); } catch { info.textContent='精选目录加载失败，请重新打开。'; }
    }
  };
})();
