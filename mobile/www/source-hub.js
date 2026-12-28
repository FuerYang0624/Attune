// Shared IDs are checked against SOURCE_ORDER at release time. Adapters
// return catalogue metadata. Only locally validated first-party addresses
// stay in memory, never in sync payloads or history.
(function (global) {
  'use strict';
  const rows = [
    ["Netease", "网易云音乐", "cn_main", "netease"],
    ["QQ", "QQ音乐", "cn_main", "qq"],
    ["Soda", "汽水音乐", "cn_main", "soda"],
    ["Kugou", "酷狗音乐", "cn_main", "kugou"],
    ["Kuwo", "酷我音乐", "cn_main", "kuwo"],
    ["Migu", "咪咕音乐", "cn_main", "migu"],
    ["Qianqian", "千千静听", "cn_main", "qianqian"],
    ["Bodian", "波点音乐", "cn_main", "bodian"],
    ["Bilibili", "哔哩哔哩", "cn_main", "bilibili"],
    ["FiveSing", "5SING原创", "cn_main", "fivesing"],
    ["StreetVoice", "街声", "cn_main", "streetvoice"],
    ["Joox", "JOOX", "cn_main", "joox"],
    ["MOOV", "MOOV", "cn_main", "moov"],
    ["GDStudio", "GD音乐台", "cn_free", "gdstudio"],
    ["TuneHub", "TuneHub", "cn_free", "tunehub"],
    ["JBSou", "JB搜", "cn_free", "jbsou"],
    ["MyFreeMP3", "MyFreeMP3", "cn_free", "myfreemp3"],
    ["Fangpi", "放屁音乐网", "cn_free", "fangpi"],
    ["Gequbao", "歌曲宝", "cn_free", "gequbao"],
    ["Gequhai", "歌曲海", "cn_free", "gequhai"],
    ["Gequke", "歌曲客", "cn_free", "gequke"],
    ["Mitu", "米兔音乐", "cn_free", "mitu"],
    ["Yinyuedao", "音乐岛", "cn_free", "yinyuedao"],
    ["Yinyueku", "音乐库", "cn_free", "yinyueku"],
    ["Buguyy", "布谷音乐", "cn_free", "buguyy"],
    ["FiveSong", "5Song", "cn_free", "fivesong"],
    ["HTQYY", "好听轻音乐", "cn_free", "htqyy"],
    ["Heishan", "黑山音乐", "cn_free", "heishan"],
    ["KKWS", "KKWS", "cn_free", "kkws"],
    ["Leedodo", "Leedodo", "cn_free", "leedodo"],
    ["MGMP3", "MGMP3", "cn_free", "mgmp3"],
    ["Sgogo", "Sgogo", "cn_free", "sgogo"],
    ["TwoT58", "2T58音乐", "cn_free", "twot58"],
    ["XMFWAV", "XMF无损", "cn_free", "xmfwav"],
    ["Xiageba", "下歌吧", "cn_free", "xiageba"],
    ["XiaoBai", "小白音乐", "cn_free", "xiaobai"],
    ["YouTube", "YouTube Music", "global", "youtube"],
    ["Spotify", "Spotify", "global", "spotify"],
    ["Apple", "Apple Music · 目录", "global", "apple"],
    ["Qobuz", "Qobuz", "global", "qobuz"],
    ["TIDAL", "TIDAL", "global", "tidal"],
    ["Deezer", "Deezer", "global", "deezer"],
    ["SoundCloud", "SoundCloud", "global", "soundcloud"],
    ["ITunes", "iTunes", "global", "itunes"],
    ["Jamendo", "Jamendo", "global", "jamendo"],
    ["Audius", "Audius", "global", "audius"],
    ["Suno", "Suno AI", "global", "suno"],
    ["JioSaavn", "JioSaavn", "global", "jiosaavn"],
    ["FMA", "FMA", "global", "fma"],
    ["CCMixter", "ccMixter", "global", "ccmixter"],
    ["MP3Juice", "MP3Juice", "global", "mp3juice"],
    ["OpenGameArt", "OpenGameArt", "global", "opengameart"],
    ["WikimediaCommons", "维基共享", "global", "wikimedia"],
    ["Ximalaya", "喜马拉雅", "audio", "ximalaya"],
    ["Qingting", "蜻蜓FM", "audio", "qingting"],
    ["Lizhi", "荔枝FM", "audio", "lizhi"],
    ["LRTS", "懒人听书", "audio", "lrts"],
  ];
  const catalogue = rows.map(([client,label,group,key])=>({id:client+'MusicClient',label,group,key}));
  const byKey = new Map(catalogue.map(item=>[item.key,item]));
  const core = ['netease','qq','kugou','kuwo','migu'];
  const open = ['audius','fma','ccmixter','wikimedia'];
  const extra=global.AttunePhoneCatalogues;
  // These platforms can supply an address on individual rows. Membership
  // alone never makes a song playable (or grants a paid subscription).
  const direct=[...open,'soda','itunes','opengameart','ximalaya',...(extra?.keys || []).filter(k=>k==='lizhi' || k==='jamendo' || k==='fivesing')];
  const directories = [
    'apple','qianqian','streetvoice','bilibili','joox','qingting','jiosaavn',
    'deezer','moov','bodian','soundcloud','youtube','buguyy','mitu',
    'sgogo','fivesong','leedodo',
    ...(extra?.keys || []).filter(k=>!direct.includes(k)),
  ];
  const native = new Set([...core,...direct,...directories]);
  const needsGrant=key=>!!extra?.fields[key] && !extra.authorized(key);
  const states=new Map();
  let revision=0;
  function begin(keys) {
    states.clear();
    for (const key of keys) states.set(key,needsGrant(key) ? '需授权' : '等待查询');
    const current=++revision;
    return (key,status)=>{
      if (current!==revision || !states.has(key)) return;
      states.set(key,needsGrant(key) ? '需授权' : status);
      global.dispatchEvent?.(new CustomEvent('attune-source-status',{detail:key}));
    };
  }
  const verified = new Map();
  let networkEpoch=0;
  const allowed = {
    fivesing: /^https:\/\/(?:[a-z0-9-]+\.)+(?:kugou\.com|5sing\.com|kgimg\.com)\/[^?#\s]+\.(?:mp3|m4a|flac|ogg|wav)$/i,
    ximalaya: /^https:\/\/(?:[a-z0-9-]+\.)+(?:ximalaya\.com|xmcdn\.com)\/[^?#\s]+\.(?:mp3|m4a|aac)$/i,
    soda: /^https:\/\/(?:[a-z0-9-]+\.)+(?:douyinvod\.com|qishui\.com|bytevcloudcdn\.com)\/[^?#\s]+$/i,
    opengameart: /^https:\/\/opengameart\.org\/sites\/default\/files\/[^?#]+\.(?:ogg|oga|mp3|flac|m4a|wav)$/i,
    itunes: /^https:\/\/(?:traffic\.megaphone\.fm|traffic\.libsyn\.com|traffic\.libsynpro\.com|media\.blubrry\.com|dts\.podtrac\.com|www\.buzzsprout\.com|audio\.simplecast\.com|chrt\.fm|episodes\.castos\.com|cdn\.simplecast\.com|pdst\.fm|podcasts\.files\.bbci\.co\.uk)\/[^?#]+\.(?:mp3|m4a|ogg)$/i,
    lizhi: /^https:\/\/cdn\d+\.lizhi\.fm\/audio\/[\w./-]+\.(?:mp3|m4a)$/i,
    jamendo: /^https:\/\/(?:[a-z0-9-]+\.storage|mp3l)\.jamendo\.com\/$/i,
    audius: /^https:\/\/api\.audius\.co\/v1\/tracks\/[\w-]+\/stream$/,
    fma: /^https:\/\/freemusicarchive\.org\/track\/[\w.-]+\/stream\/$/,
    ccmixter: /^https:\/\/ccmixter\.org\/content\/[\w.-]+\/[^/?#]+\.(?:mp3|ogg|flac|m4a|wav)$/i,
    wikimedia: /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/?#]+\.(?:mp3|ogg|oga|flac|wav)$/i,
  };
  function safeAddress(key,id,raw) {
    if (!raw || !allowed[key] || !/^[\w-]+$/.test(id)) return false;
    let uri;
    try {uri=new URL(raw);} catch {return false;}
    if (uri.username || uri.password || !allowed[key].test(uri.origin+uri.pathname)) return false;
    let query=['soda','itunes','fivesing','ximalaya'].includes(key) ? uri.search : '';
    if (key==='jamendo') {
      const fmt=uri.searchParams.get('format');
      if (!/^\d+$/.test(id) || uri.searchParams.get('trackid')!==id || !['mp31','mp32','ogg','flac'].includes(fmt)) return false;
      query='?trackid='+id+'&format='+fmt;
    }
    return uri.origin+uri.pathname+query;
  }
  function register(key,id,raw) {
    const url=safeAddress(key,id,raw);
    if (!url) return false;
    if (verified.size>=1200) verified.delete(verified.keys().next().value);
    verified.set(key+':'+id,{url,expires:Date.now()+300000});
    return true;
  }
  function grant(key,id) {
    const entry=verified.get(key+':'+id);
    return entry && entry.expires>Date.now() && !needsGrant(key) ? entry : null;
  }
  function address(key,row) {
    return grant(key,row[key+'Id'])?.url || '';
  }
  // IDs in Luna responses can exceed Number.MAX_SAFE_INTEGER. Only wrap
  // integer tokens outside string literals, preserving both text and escapes.
  function preciseJson(text) {
    return JSON.parse(text.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
      token=>/^\d{16,}$/.test(token) ? '"'+token+'"' : token));
  }
  function sodaMedia(track) {
    const span=track?.playable_range;
    if (!(track?.duration>0 && span && Number(span.start)===0 && Number(span.duration)>=Number(track.duration)) ||
        track.is_preview || track.is_trial || track.is_paid || track.is_vip || track.encrypted ||
        track.can_play===false || track.hasCopyright===false) return '';
    return track.play_url || track.audio_url || '';
  }
  // Mirrors the desktop clients' public recording detail lookups. These
  // short-lived hints are scoped to this device and to one network epoch.
  async function resolveOffer(key,id,entry,request,signal) {
    const endpoint=key==='fivesing'
      ? 'https://mobileapi.5sing.kugou.com/song/getSongUrl?songid='+entry.number+'&songtype='+entry.type
      : 'https://m.ximalaya.com/tracks/'+id+'.json';
    const response=await request(endpoint,{publicLookup:true,signal,timeout:2900});
    if (!response.ok || response.url && response.url!==endpoint || signal?.aborted ||
        grant(key,id)!==entry || (response.text || '').length>600000) return '';
    const data=response.json || JSON.parse(response.text);
    const info=key==='fivesing' ? data?.data : data;
    if (!info || data.success===false || (data.ret!=null && ![0,200].includes(Number(data.ret))) ||
        info.is_paid || info.isPaid || info.is_pay || info.isPay || info.isVip || info.is_vip ||
        info.is_preview || info.isPreview || info.isTrial || info.is_trial || info.encrypted ||
        info.canPlay===false || info.can_play===false || info.hasCopyright===false) return '';
    if (info.songId && String(info.songId)!==entry.number || info.trackId && String(info.trackId)!==id) return '';
    const urls=key==='fivesing' ? ['sq','hq','lq'].flatMap(t=>[info[t+'url'],info[t+'url_backup']]) :
      [info.play_path_64,info.play_path,info.play_path_32];
    const accepted=[...new Set(urls.map(raw=>safeAddress(key,id,raw)).filter(Boolean))];
    if (!accepted.length) return '';
    entry.urls=accepted;
    entry.url=accepted[0];
    return entry.url;
  }
  // Re-open only metadata pages linked by the current phone search. An
  // imported slug or a URL in a playlist must never initiate an arbitrary GET.
  async function obtain(key,row,request,signal) {
    const id=row[key+'Id'], entry=grant(key,id);
    if (!entry || signal?.aborted) return '';
    if (entry.url) return entry.url;
    if (key==='fivesing' || key==='ximalaya') return resolveOffer(key,id,entry,request,signal);
    if (key!=='opengameart') return '';
    const resource='https://opengameart.org/content/'+id;
    const result=await request(resource,{publicLookup:true,timeout:2900,signal});
    if (!result.ok || result.url && result.url!==resource || signal?.aborted ||
        grant(key,id)!==entry || !result.text || result.text.length>2000000) return '';
    const page=listing(result.text);
    if (![...page.querySelectorAll('.license-icon a[href]')].some(a=>
      /^https?:\/\/creativecommons\.org\/(?:publicdomain\/zero|licenses\/by(?:-sa)?)\/[\d.]+\/?$/i.test(a.getAttribute('href')))) return '';
    const files=new Set([...page.querySelectorAll('.file a[href]')].map(a=>a.getAttribute('href'))
      .filter(path=>allowed.opengameart.test(path)));
    // An album or multi-file bundle is not a single recording.
    if (files.size!==1 || !register(key,id,[...files][0])) return '';
    return address(key,row);
  }

  const text=value=>String(value ?? '').replace(/<[^>]{0,1024}>/g,' ').replace(/&amp;/g,'&')
    .replace(/&quot;/g,'"').replace(/&#(?:39|x27);/ig,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    .replace(/\s+/g,' ').trim().slice(0,300);
  const names=items=>Array.isArray(items) ? items.map(item=>text(item?.name || item?.artist_name || item)).filter(Boolean).join(' / ') : text(items);
  function searchItem(key,id,title,artist,seconds,album,cover,media,hint) {
    const source=byKey.get(key);
    title=text(title);
    id=String(id || '').trim();
    if (!source || !title || !id || id.length>180 || /^(?:[a-z]+:|\/)/i.test(id) || title.includes('\uFFFD')) return null;
    const duration=Math.max(0,Math.round(Number(seconds) || 0));
    const coverUrl=String(cover || '').replace(/^\/\//,'https://').replace(/^http:/,'https:');
    const number=id;
    const five=key==='fivesing' && /^(yc|fc|bz)$/.test(hint?.type) && /^[1-9]\d{0,14}$/.test(id);
    if (five) id=hint.type+'-'+id;
    const track_id=source.id+':'+id;
    const detail=five || key==='ximalaya' && hint?.free && /^[1-9]\d{0,14}$/.test(id)
      || key==='opengameart' && /^[\w-]{1,160}$/.test(id);
    if (detail) {
      if (verified.size>=1200) verified.delete(verified.keys().next().value);
      if (!grant(key,id)) verified.set(key+':'+id,{number,type:hint?.type,expires:Date.now()+300000});
    }
    return {id:track_id,track_id,identifier:id,source:key,source_id:source.id,sourceLabel:source.label,
      song_name:title,singers:names(artist) || '未知艺人',album:text(album),
      duration_sec:duration,duration:duration ? Math.floor(duration/60)+':'+String(duration%60).padStart(2,'0') : '',
      cover_url:/^https:\/\//i.test(coverUrl) ? coverUrl : '',
      ...(hint?.netease ? {_checkNetease:hint.netease} : {}),
      ...(detail || register(key,id,media) ? {[key+'Id']:id} : {catalog_only:true})};
  }

  // Parse a detached template. Remote documents (and their image/script URLs)
  // never enter the visible page. Only plain labels and stable IDs survive.
  function listing(html) {
    const template=document.createElement('template');
    template.innerHTML=html;
    return template.content;
  }
  const clock=s=>String(s || '').trim().split(':').reduce((a,b)=>60*a+Number(b),0);
  const onePage=new Set(['qianqian','soundcloud','youtube','buguyy','mitu','sgogo']);

  async function search(keyword,key,page,request) {
    if (page>1 && onePage.has(key)) return [];
    const n=16, offset=(page-1)*n, q=encodeURIComponent(keyword);
    const load=async (url,raw=false)=>{
      const r=await request(url,{publicLookup:true,timeout:3500,ua:'Attune (catalogue; https://github.com/FuerYang0624/Attune)',
        headers:{Accept:raw?'text/html, application/xml, text/xml':'application/json'}});
      if (!r.ok || (r.text || '').length>3000000) throw Error('HTTP '+r.status);
      if (r.url && new URL(r.url).origin!==new URL(url).origin) throw Error('HTTP 403');
      return raw ? r.text : key==='soda' && r.text ? preciseJson(r.text) : (r.json || JSON.parse(r.text));
    };
    const epoch=networkEpoch;
    const item=(...args)=>epoch===networkEpoch ? searchItem(key,...args) : null;
    const unique=new Map();
    function add(row) {if (row && unique.size<n) unique.set(row.id,row);}
    if (extra?.keys.includes(key)) {
      await extra.search(key,keyword,page,request,listing,(...args)=>add(item(...args)));
      return [...unique.values()];
    }
    switch (key) {
      case 'qianqian': {
        const root=listing(await load('https://music.91q.com/search?word='+q,true));
        for (const a of root.querySelectorAll('.song-box a[href^="/song/"]')) {
          const line=a.closest('li');
          if (!line) continue;
          const artists=[...line.querySelectorAll('.artist a')].map(el=>el.textContent);
          add(item(a.getAttribute('href').slice(6),a.textContent,artists,clock(line.querySelector('.time')?.textContent),
            line.querySelector('.album a')?.textContent));
        }
        break;
      }
      case 'buguyy': {
        const d=await load('https://buguyy.top/api/search?keyword='+q);
        for (const r of d.data || []) add(item(r.id,r.title,r.singer));
        break;
      }
      case 'mitu': {
        const d=await load('https://api.qqmp3.vip/api/songs.php?keyword='+q+'&type=search');
        for (const r of d.data || []) add(item(r.rid,r.name,r.artist));
        break;
      }
      case 'sgogo': {
        const root=listing(await load('https://www.sgogo.com/src/'+q,true));
        for (const a of root.querySelectorAll('a.srcsong-item[href^="/song/"]')) {
          add(item(a.getAttribute('href').slice(6),a.querySelector('.srcsong-name')?.textContent,
            a.querySelector('.srcsinger-name')?.textContent));
        }
        break;
      }
      case 'fivesong': {
        const root=listing(await load('https://www.5song.xyz/search.html?keyword='+q+'&page='+page,true));
        for (const a of root.querySelectorAll('a[href$=".html"]')) {
          const id=a.getAttribute('href').match(/^\/\w+\/(\d+)\.html$/)?.[1];
          if (id) add(item(id,a.querySelector('h3')?.textContent,a.querySelector('.singer')?.textContent));
        }
        break;
      }
      case 'leedodo': {
        const root=listing(await load('https://music.leedodo.com/'+(page>1?'page/'+page+'/':'')+'?s='+q+'&post_type=post',true));
        for (const a of root.querySelectorAll('a[href^="https://music.leedodo.com/song/"]')) {
          const id=a.getAttribute('href').match(/\/song\/(\d+)\/?$/)?.[1];
          if (id) add(item(id,a.textContent,a.closest('article')?.querySelector('.post_artist')?.textContent));
        }
        break;
      }
      case 'soundcloud': {
        const root=listing(await load('https://soundcloud.com/search/sounds?q='+q,true));
        for (const a of root.querySelectorAll('li h2 a[href^="/"]')) {
          const id=a.getAttribute('href').match(/^\/([\w-]+)\/([\w-]+)$/);
          if (id) add(item(id[0].slice(1),a.textContent,id[1]));
        }
        break;
      }
      case 'youtube': {
        const html=await load('https://www.youtube.com/results?search_query='+q,true);
        // Public search metadata only. Never run a script or follow a video.
        const json=html.split('var ytInitialData = ')[1]?.split(';</script>')[0];
        if (!json) break;
        const sections=JSON.parse(json).contents?.twoColumnSearchResultsRenderer
          ?.primaryContents?.sectionListRenderer?.contents || [];
        for (const section of sections) for (const hit of section.itemSectionRenderer?.contents || []) {
          const v=hit.videoRenderer;
          if (!v?.videoId || !v.lengthText?.simpleText) continue;
          add(item(v.videoId,v.title?.runs?.[0]?.text,v.ownerText?.runs?.[0]?.text,clock(v.lengthText.simpleText)));
        }
        break;
      }
      case 'audius': {
        const d=await load('https://api.audius.co/v1/tracks/search?query='+q+'&limit='+n+'&offset='+offset+'&app_name=Attune');
        for (const r of d.data || []) {
          const allowed=r.is_available===true && r.is_streamable===true && r.is_stream_gated===false && !r.is_delete && !r.is_unlisted;
          add(item(r.id,r.title,r.user?.name,r.duration,r.album_backlink?.playlist_name,r.artwork?.['480x480'],
            allowed && 'https://api.audius.co/v1/tracks/'+r.id+'/stream'));
        }
        break;
      }
      case 'fma': {
        const html=await load('https://freemusicarchive.org/search/?quicksearch='+q+'&page='+page,true);
        for (const m of html.matchAll(/data-track-info='([^']{1,14000})'/g)) {
          try {
            const r=JSON.parse(m[1]);
            const path='https://freemusicarchive.org/track/'+r.handle+'/stream/';
            add(item(r.id,r.title,r.artistName,null,'','',r.playbackUrl===path && path));
          } catch { /* A bad card must not discard the page. */ }
        }
        break;
      }
      case 'ccmixter': {
        const xml=await load('https://ccmixter.org/api/query?f=xspf&t=search_uploads&search_type=any&search='+q+'&limit='+n+'&offset='+offset,true);
        if (/<!(?:DOCTYPE|ENTITY)/i.test(xml)) return [];
        const doc=new DOMParser().parseFromString(xml,'application/xml');
        for (const node of doc.getElementsByTagName('track')) {
          const read=tag=>node.getElementsByTagName(tag)[0]?.textContent?.trim();
          const license=read('meta') || '';
          // The XSPF duration can be a file size. Let the decoder measure it.
          add(item(read('identifier'),read('title'),read('creator'),null,read('album'),read('image'),
            /^https?:\/\/creativecommons\.org\/(?:licenses|publicdomain)\//.test(license) && read('location')));
        }
        break;
      }
      case 'wikimedia': {
        const d=await load('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+q+
          '%20filetype%3Aaudio&gsrlimit='+n+'&gsroffset='+offset+'&gsrnamespace=6&prop=imageinfo&iiprop=url%7Cmime%7Cextmetadata&iiextmetadatafilter=LicenseShortName%7CArtist%7CObjectName&format=json&formatversion=2');
        if (d.error) throw Error('Catalogue temporarily unavailable');
        for (const r of d.query?.pages || []) {
          const info=r.imageinfo?.[0], meta=info?.extmetadata, license=meta?.LicenseShortName?.value || '';
          add(item(r.pageid,meta?.ObjectName?.value || r.title?.replace(/^File:/,'').replace(/\.\w+$/,''),meta?.Artist?.value,
            null,license,'',/^(?:CC0|CC BY|Public domain)/i.test(license) && info?.url));
        }
        break;
      }
      case 'joox': {
        if (page!==1) return [];
        const d=await load('https://cache.api.joox.com/openjoox/v2/search_type?country=hk&lang=zh_TW&key='+q+'&type=0');
        for (const r of (d.tracks || []).flat()) add(item(r.id,r.name,r.artist_list,r.play_duration,r.album_name,r.images?.[0]?.url));
        break;
      }
      case 'jiosaavn': {
        const d=await load('https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&api_version=4&q='+q+'&p='+page+'&n='+n);
        for (const r of d.results || []) add(item(r.id,r.title,r.more_info?.artistMap?.primary_artists || r.subtitle,
          r.more_info?.duration,r.more_info?.album,r.image));
        break;
      }
      case 'streetvoice': {
        const html=await load('https://www.streetvoice.cn/search/?q='+q+'&type=song&_pjax=%23pjax-container&page='+page,true);
        for (const section of html.split('class="work-item-info"').slice(1,40)) {
          const match=section.slice(0,1800).match(/\/songs\/(\d+)\/">([^<]+)<\/a>[\s\S]*?<h5[^>]*>\s*<a[^>]*>([^<]+)</);
          if (match) add(item(match[1],match[2],match[3]));
        }
        break;
      }
      case 'ximalaya': {
        const d=await load('https://www.ximalaya.com/revision/search?core=track&kw='+q+'&page='+page+'&pageSize='+n);
        for (const r of d.data?.result?.response?.docs || []) {
          const free=(r.is_paid===false || r.is_paid===0 || r.isPaid===false || r.is_free===true) &&
            !r.is_vip && !r.is_preview && r.can_play!==false;
          add(item(r.id || r.trackId,r.title || r.trackName,r.nickname,r.duration,r.album_title,r.cover_path,null,{free}));
        }
        break;
      }
      case 'qingting': {
        const d=await load('https://app.qtfm.cn/m-bff/v1/search/result?k='+q+'&sort_type=0&page='+page+'&include=channel_ondemand&pagesize='+n+'&k_src=direct');
        for (const r of d.data?.data || []) add(item(r.id,r.title,r.podcaster?.name,null,'节目',r.cover));
        break;
      }
      case 'itunes': {
        const d=await load('https://itunes.apple.com/search?media=podcast&entity=podcastEpisode&country=us&term='+q+'&limit='+n+'&offset='+offset);
        for (const r of d.results || []) {
          const episode=r.kind==='podcast-episode' && r.episodeContentType==='audio' &&
            r.trackTimeMillis>0 && r.episodeUrl!==r.previewUrl && r.episodeUrl;
          add(item(r.trackId,r.trackName,r.collectionName,r.trackTimeMillis/1000,r.collectionName,
            r.artworkUrl160 || r.artworkUrl100,episode));
        }
        break;
      }
      case 'opengameart': {
        const html=await load('https://opengameart.org/art-search-advanced?field_art_type_tid%5B%5D=12&keys='+q+'&page='+(page-1),true);
        for (const a of listing(html).querySelectorAll('.art-preview-title a[href^="/content/"]')) {
          const slug=a.getAttribute('href').slice(9);
          if (/^[\w-]+$/.test(slug)) add(item(slug,a.textContent,'OpenGameArt'));
        }
        break;
      }
      case 'soda': {
        const d=await load('https://api.qishui.com/luna/search/track?aid=386088&q='+q+
          '&count=20&cursor='+((page-1)*20)+'&device_platform=web&app_name=luna&search_type=track');
        const entries=d.result_groups?.flatMap(group=>group.data || []) || d.data?.tracks || d.tracks || d.data?.track_list || [];
        for (const row of entries) {
          const r=row.entity?.track_wrapper?.track || row.entity?.track || row.track || row;
          const id=r.id || r.track_id;
          if (typeof id==='number' && !Number.isSafeInteger(id)) continue;
          add(item(id,r.name || r.track_name,r.artists,r.duration/1000,r.album?.name,r.album?.url_cover?.urls?.[0],sodaMedia(r)));
        }
        break;
      }
      case 'bilibili': {
        const d=await load('https://api.bilibili.com/x/web-interface/search/type?search_type=video&tids=3&keyword='+q+'&page='+page+'&page_size='+n);
        if (d.code) throw Error('HTTP 403');
        for (const r of d.data?.result || []) add(item(r.bvid,r.title,r.author,
          String(r.duration || '').split(':').reduce((acc,v)=>acc*60+Number(v),0),'',r.pic));
        break;
      }
      case 'moov': {
        const d=await load('https://search-hk.moov-music.com/search/api/search/search?type=product&value='+q+'&from='+offset+'&count='+n);
        for (const r of d.data?.product || d.data?.products || []) add(item(r.productId,r.productTitle,r.artistName,r.duration,r.albumTitle,r.cover));
        break;
      }
      case 'bodian': {
        const d=await load('https://bd-api.kuwo.cn/api/search/music/list?keyword='+q+'&pn='+(page-1)+'&rn='+n+'&correct=1');
        if (d.code && Number(d.code)!==200) throw Error('HTTP 403');
        for (const r of d.data?.list || d.data?.musicList || []) add(item(r.id || r.musicId,r.name || r.musicName,r.artist || r.artistName,r.duration,r.album,r.pic));
        break;
      }
    }
    return [...unique.values()];
  }

  global.AttuneHub={catalogue,byKey,native,core,open,direct,directories,address,search,
    offers:(key,row)=>grant(key,row[key+'Id'])?.urls?.slice() || [],
    needsGrant,states,begin,obtain,preciseJson,hasOffer:(key,id)=>!!grant(key,id),clear:()=>{++networkEpoch;++revision;states.clear();verified.clear();}};
})(window);
