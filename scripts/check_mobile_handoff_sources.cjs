// Offline recording identity, transfer and candidate validation. The native
// bridge returns synthetic headers only. No media or live lookup is requested.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function checkHandoff() {
  const meta = {song_name:'Fixture', singers:'Lab / Mock', duration:'3:30'};
  const desktop = {...meta,track_id:'hitfm:chart:2001:1',source_id:'NeteaseMusicClient',
    identifier:'117700',source:'网易云',quality_tier:'hires',ext:'flac',token:'secret',is_preview:true};
  const row = E.portableTrack(desktop);
  check(row.track_id===desktop.track_id && row.neteaseId==='117700' && row.duration_sec===210,
    'legacy chart handoff retains both identities and full duration');
  check(!row.is_preview && !row.token && row.quality_tier==='hires' &&
    !E.portableTrack({...desktop,quality_tier:'bogus'}).quality_tier, 'only a valid tier is transferable');

  const phone = E.portableTrack({...meta,track_id:'QQMusicClient:none',source_id:'QQMusicClient',
    qq_song_id:1234});
  check(phone.qqSongId==='1234' && !phone.qqMid && phone.source==='qq', 'numeric song ID on old desktop records');
  const both = E.preferIdentified(phone, row);
  check(both.qqSongId==='1234' && both.neteaseId==='117700' && both.track_id===phone.track_id &&
    !phone.neteaseId && E.preferIdentified(both,row)===both, 'merge stable provider fields once');
  for (const other of [{song_name:'Fixture (Live)'},{singers:'Cover'},{duration_sec:120}])
    check(E.preferIdentified(phone,{...row,...other})===phone, 'do not merge a different performance');

  const root = 'https://offline.invalid/';
  const cut = root+'preview.mp3', wrong = root+'edit.flac', full = root+'full.flac', mp3 = root+'full.mp3';
  let mode, probes, queries;
  function scenario(name) { mode=name; probes=[]; queries=[]; }
  window.Capacitor = {Plugins:{
    AttuneNative:{
      async lanHttpRequest() {
        return {ok:true,text:JSON.stringify({ok:true,playlists:[{id:'same',tracks:[desktop]}]})};
      },
      async probeAudioUrl({url}) {
        const finalUrl = url.includes('outer/url') ? (mode==='warm' ? mp3 : cut) : url;
        probes.push(finalUrl);
        return finalUrl.endsWith('.flac')
          ? {ok:true,codec:'flac',sampleRate:96000,bitDepth:24,channels:2,frames:96000*(finalUrl===wrong ? 255 : 210),finalUrl}
          : {ok:true,codec:'mp3',totalBytes:40000*(finalUrl===cut ? 30 : 210),bitrateKbps:320,finalUrl};
      },
    },
    CapacitorHttp:{async request({url}) {
      const params = new URL(url).searchParams;
      if (url.includes('types=url')) {
        const br = params.get('br');
        queries.push(br);
        if (mode==='interrupted') throw Error('Network unreachable');
        const link = mode==='cold' || mode==='edit' && br==='740' ? full : mode==='edit' ? wrong : cut;
        return {status:200,data:{url:link}};
      }
      if (url.includes('song/link?')) {
        queries.push(params.get('id'));
        return {status:200,data:{data:{url:params.get('quality')==='8' ? cut : mp3}}};
      }
      return {status:404,data:{}};
    }},
  }};
  const lan = await E.syncWithLan({lanUrl:'http://offline.invalid:5050',
    localPayload:{playlists:[{id:'same',tracks:[phone]}]}});
  check(lan.merged.playlists[0].tracks[0].track_id===phone.track_id &&
    lan.desktopTracks[0].track_id===desktop.track_id && !lan.desktopTracks[0].token,
    'LAN keeps the desktop identity separate from local queue IDs');

  const resolve = (track,opts={})=>E.resolvePlayable(track,{quality:'high',exactSource:true,...opts});
  scenario('cold');
  const cold = await resolve(row);
  check(cold.url===full && cold.recording.neteaseId===row.neteaseId && probes[0]===cut,
    'a fast direct preview cannot suppress the full recording with the same ID');
  scenario('warm');
  const ticket = E.prepareAddress(row,'high',new AbortController().signal);
  await ticket.result;
  ticket.prefixId='preview-cache';
  check(ticket.prefixUrl===cut, 'prepared address points at a preview');
  const warm = await resolve(row,{ticket});
  check(warm.url===mp3 && warm.quality==='high' && !warm.prefixId && probes.filter(p=>p===cut).length===1,
    'reject prepared preview once, then select measured direct file without borrowing its cache or desktop tier');
  scenario('edit');
  const hires = await resolve(row,{quality:'hires'});
  check(hires.url===full && hires.quality==='hires' && queries.join(',')==='999,740',
    'try another encoding when FLAC length indicates a different edition');
  scenario('decoder');
  const retry = await resolve(phone,{excludeUrls:[cut]});
  check(retry.url===mp3 && queries.join(',')==='1234,1234' && !probes.includes(cut),
    'retry a different encoding on the same QQ ID after decoder failure');
  for (const [name,code] of [['preview','PREVIEW'],['interrupted','NETWORK']]) {
    scenario(name);
    const outcome = await resolve(row).then(()=>null,err=>err.code);
    check(outcome===code, name+' should report '+code+', got '+outcome);
  }
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.evaluate(checkHandoff);
    console.log('PASS synced IDs, LAN aliases, direct and prepared previews, same-ID alternatives and transport errors');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
