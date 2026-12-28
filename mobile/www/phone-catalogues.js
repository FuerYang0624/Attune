'use strict';
// On-device directories. Only the listed HTTPS origins receive a query.
// Never evaluate a response, copy a provider's cookies, import a download
// URL from a search result, or send a playlist or its metadata to a relay.
(function (global) {
  const own=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
  const endpoints = {
    fivesing: (q,p)=>'https://search.5sing.kugou.com/home/json?keyword='+q+'&sort=1&page='+p+'&filter=0&type=0',
    gdstudio: (q,p)=>'https://music-api.gdstudio.xyz/api.php?types=search&source=netease&name='+q+'&count=16&pages='+p,
    tunehub: q=>'https://api.qijieya.cn/meting/?server=netease&type=search&id='+q,
    jbsou: ()=>'https://www.jbsou.cn/',
    myfreemp3: ()=>'https://www.myfreemp3.com.cn/',
    xiaobai: ()=>'https://music.90svip.cn/',
    fangpi: q=>'https://www.fangpiw.com/s/'+q,
    gequbao: q=>'https://www.gequbao.com/s/'+q,
    gequhai: q=>'https://www.gequhai.com/search?s='+q,
    gequke: q=>'https://www.gequke.com/search?s='+q,
    yinyuedao: (q,p)=>'https://1mp3.top/search.html?keyword='+q+'&page='+p,
    yinyueku: (q,p)=>'https://yinyueku.cn/api.php?types=search&count=16&pages='+p+'&name='+q,
    htqyy: q=>'https://www.htqyy.com/home/search?wd='+q,
    heishan: (q,p)=>'https://www.163cn.cc/search.html?page='+p+'&keyword='+q,
    kkws: (q,p)=>'https://www.kkws.cc/search.html?key='+q+'&page='+p,
    mgmp3: q=>'https://www.mgmp3.top/api/search?keyword='+q,
    twot58: q=>'https://www.2t58.com/so/'+q+'.html',
    xmfwav: (q,p)=>'https://www.xmfwav.com/allsrc/'+q+'?kwd='+q+'&page='+p,
    xiageba: (q,p)=>'https://so.liumingye.cn/api/music/search?q='+q+'&page='+p+'&pageSize=16',
    spotify: (q,p)=>'https://api.spotify.com/v1/search?type=track&limit=10&offset='+((p-1)*10)+'&q='+q,
    qobuz: (q,p)=>'https://www.qobuz.com/api.json/0.2/catalog/search?type=tracks&limit=16&offset='+((p-1)*16)+'&query='+q,
    tidal: (q,p)=>'https://openapi.tidal.com/v2/searchResults/'+q+'/relationships/tracks?countryCode=US&include=tracks,tracks.artists',
    jamendo: (q,p)=>'https://api.jamendo.com/v3.0/tracks/?format=json&limit=16&offset='+((p-1)*16)+'&search='+q,
    suno: q=>'https://suno.com/search?q='+q,
    mp3juice: q=>'https://v1.mp3juice.sc/api/v1/search?q='+q,
    lizhi: (q,p)=>'https://m.lizhi.fm/vodapi/search/voice?deviceId=h5-'+voiceSession+'&keywords='+q+'&page='+p+'&receiptData=',
    lrts: (q,p)=>'https://m.lrts.me/ajax/search?keyWord='+q+'&pageSize=40&pageNum='+p+'&searchOption=1',
  };
  // The voice catalogue requires a session id. It is not a phone identifier.
  const voiceSession=global.crypto?.randomUUID?.() || String(Date.now());
  const auth=new Map();
  const fields={
    spotify:'Spotify 访问令牌', tidal:'TIDAL 访问令牌',
    qobuz:'Qobuz App ID', jamendo:'Jamendo Client ID',
  };
  // Optional, user-supplied grants for the official catalogue APIs only.
  // Memory only. No client secrets, passwords, logging or sync.
  function grant(key,value) {
    if (!own(fields,key)) return false;
    if (!value) {auth.delete(key);return true;}
    const bearer=key==='spotify' || key==='tidal';
    if (!(bearer ? /^[A-Za-z0-9._~+\/=-]{12,4096}$/ : /^[\w-]{3,80}$/).test(value)) return false;
    auth.set(key,value);
    return true;
  }
  const error=code=>Object.assign(Error(code),{code});
  const forms=new Set(['jbsou','myfreemp3','xiaobai']);
  const pages=new Set(['fangpi','gequbao','gequhai','gequke','yinyuedao','htqyy','heishan','kkws','twot58','xmfwav','suno']);
  const firstOnly=new Set(['tunehub','fangpi','gequbao','gequhai','gequke','htqyy','mgmp3','twot58','tidal','suno','mp3juice']);
  function parsePage(key,root,append) {
    if (/安全验证|访问验证|人机验证|验证码|just a moment|verify you are human|sign in|请登录/i.test(
      root.querySelector('title')?.textContent || '') || root.querySelector('form[action*="captcha"]')) throw error('RESTRICTED');
    const txt=(row,selector)=>row.querySelector(selector)?.textContent?.trim();
    const each=(selector,fn)=>{for (const el of root.querySelectorAll(selector)) fn(el);};
    if (key==='gequhai' || key==='gequke') {
      each('table#myTables tr',row=>{
        const id=row.querySelector('a[href*="/play/"]')?.getAttribute('href').match(/\/play\/(\d+)/)?.[1];
        append(id,row.cells?.[1]?.textContent,row.cells?.[2]?.textContent);
      });
    } else if (key==='fangpi' || key==='gequbao') {
      each('a[href^="/music/"][title]',a=>{
        const row=a.closest('.row,li,tr') || a.parentElement;
        append(a.getAttribute('href').split('/')[2],txt(row,'.text-primary') || a.textContent,txt(row,'.text-muted,.artist,.text-secondary'));
      });
    } else if (key==='htqyy') {
      each('ul#musicList li.musicItem',row=>append(row.querySelector('[name="checked"]')?.value,
        txt(row,'.title a'),txt(row,'.artistName a')));
    } else if (key==='yinyuedao') {
      each('a[href^="/mdetail/"]',a=>{
        const cols=a.querySelectorAll('div.row > div');
        append(a.getAttribute('href').split('/')[2],cols[0]?.textContent,cols[1]?.textContent);
      });
    } else if (key==='suno') {
      each('a[href^="/song/"]',a=>append(a.getAttribute('href').split('/')[2],a.textContent,txt(a.parentElement,'a[href^="/@"]')));
    } else {
      const selector={
        heishan:'.songslist ul li', kkws:'ul.listbox > li', twot58:'.play_list li .name',
        xmfwav:'li, tr, .list-group-item',
      }[key];
      each(selector,row=>{
        const a=row.querySelector('a[href*="/song/"],a[href*="/music/"],a[href*="/play/"],a[href*="/detail/"],a[href$=".html"]');
        if (!a) return;
        const id=a.getAttribute('href').split(/[?#]/)[0].match(/\/([\w-]+)(?:\.html?)?$/i)?.[1];
        const label=a.textContent.trim(), parts=label.split(/\s+[-–—]\s+/);
        const split=parts.length===2 && key==='twot58';
        append(id,split ? parts[1] : label,split ? parts[0] : txt(row,'.artist,.singer,.author'));
      });
    }
  }

  function parseList(key,data,append) {
    if ([401,403,429,485].includes(Number(data?.code || data?.apiStatus || data?.status)) ||
        data?.headers?.status==='failed' || data?.error?.status===401) throw error('RESTRICTED');
    if (key==='tidal') {
      const all=data.included || [], artists=new Map(all.filter(x=>x.type==='artists').map(x=>[x.id,x.attributes?.name]));
      for (const t of all.filter(x=>x.type==='tracks')) {
        const a=t.attributes || {}, duration=/^PT(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(a.duration);
        const artist=t.relationships?.artists?.data?.map(i=>artists.get(i.id)).filter(Boolean);
        append(t.id,a.title,artist,duration && (Number(duration[1] || 0)*60+Number(duration[2] || 0)));
      }
      return;
    }
    if (key==='lizhi') {
      for (const row of data.data || []) {
        const v=row.voiceInfo || {}, info=row.voicePlayProperty, access=info?.playAccessProperty;
        const free=row.voiceExProperty?.voicePrice===0 && access?.accessType===0 && access?.accessPermission===2;
        append(v.voiceId,v.name,row.userInfo?.name,v.duration,v.lableName,v.imageUrl,
          free ? info.trackUrl?.replace(/^http:/,'https:') : '');
      }
      return;
    }
    if (key==='lrts') {
      for (const group of ['bookResult','albumResult']) for (const row of data.data?.[group]?.list || [])
        append(group+'-'+row.id,row.name,row.author || row.announcer,null,'有声专辑',row.cover);
      return;
    }
    const payload={
      spotify:data.tracks?.items,qobuz:data.tracks?.items,jamendo:data.results,
      fivesing:data.list,mp3juice:[...(data.yt || []),...(data.sc || [])],
    }[key] || data.data?.list || data.data?.results || data.data || data.result || data.list || data;
    if (!Array.isArray(payload)) throw error('UNAVAILABLE');
    for (const r of payload) {
      if (!r || typeof r!=='object') continue;
      const id=r.id || r.songId || r.songid || r.song_id || r.mid;
      const title=r.name || r.title || r.songname || r.songName || r.song || r.track_name;
      const artist=r.artists || r.artist?.name || r.artist || r.singer || r.author ||
        r.user?.nickname || r.userName || r.artist_name || r.performer?.name;
      const duration=r.duration_ms ? r.duration_ms/1000 : r.duration || r.seconds;
      const album=r.album?.title || r.album?.name || r.album_name || (typeof r.album==='string' ? r.album : '');
      const cover=r.album?.images?.[0]?.url || r.album_image || r.image || r.pic || r.cover;
      // A 5SING recording is identified by its type AND its numeric ID.
      // The media offer itself is obtained separately from the first party.
      let hint;
      if (key==='fivesing' && /^[1-9]\d{0,14}$/.test(r.songId) && /^(?:yc|fc|bz)$/.test(r.typeEname) &&
          !r.isPaid && !r.isVip && !r.isPreview && r.canPlay!==false) hint={type:r.typeEname};
      // Some directory plug-ins also return a first-party catalogue number.
      // Only pass the number to a separate metadata check, never a URL.
      const provider=String(r.source || r.platform || r.type || '').toLowerCase();
      if (['gdstudio','tunehub','yinyueku',...forms].includes(key) &&
          (provider==='netease' || !provider && ['gdstudio','tunehub'].includes(key)) &&
          /^[1-9]\d{0,14}$/.test(r.id) && !r.is_preview && !r.is_trial)
        hint={netease:String(r.id)};
      append(key==='fivesing' ? r.songId || id : id,title,artist,duration,album,cover,key==='jamendo' && r.audio,hint);
    }
  }
  async function search(key,term,page,request,listing,append) {
    const route=endpoints[key];
    if (!own(endpoints,key) || (page>1 && firstOnly.has(key))) return;
    const headers={Accept:pages.has(key) ? 'text/html' : 'application/json'};
    const options={publicLookup:true,timeout:3000,ua:'Attune (catalogue; https://github.com/FuerYang0624/Attune)',headers};
    let url=route(encodeURIComponent(term),page);
    if (own(fields,key)) {
      const credential=auth.get(key);
      if (!credential) throw error('AUTH_REQUIRED');
      if (key==='jamendo') url+='&client_id='+encodeURIComponent(credential);
      else if (key==='qobuz') headers['X-App-Id']=credential;
      else headers.Authorization='Bearer '+credential;
    }
    if (forms.has(key)) {
      headers['Content-Type']='application/x-www-form-urlencoded';
      options.method='POST';
      options.body=new URLSearchParams({filter:'name',type:'netease',page:String(page),input:term}).toString();
    }
    const response=await request(url,options);
    if (response.url && new URL(response.url).origin!==new URL(url).origin) throw error('RESTRICTED');
    if ([401,403,429].includes(response.status) || key==='suno' && [301,302,307,308].includes(response.status)) throw error('RESTRICTED');
    if (!response.ok || (response.text || '').length>2500000) throw error('UNAVAILABLE');
    if (pages.has(key)) parsePage(key,listing(response.text || ''),append);
    else {
      if (/^\s*</.test(response.text)) throw error('RESTRICTED');
      parseList(key,response.json || JSON.parse(response.text),append);
    }
  }
  global.AttunePhoneCatalogues=Object.freeze({
    keys:Object.freeze(Object.keys(endpoints)),fields:Object.freeze(fields),search,grant,authorized:key=>auth.has(key),
    reset:()=>auth.clear(),
  });
})(window);
