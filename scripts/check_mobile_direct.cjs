// Optional live smoke test. Uses mobile engine parsing but not an Android device.
// Times include a fresh Python 3 process and TLS handshake for each request.
//   node scripts/check_mobile_direct.cjs --live --interface=en0 --rounds=3
// Omit --interface to follow system routes (potentially a tunnel). IP_BOUND_IF
// scopes only the macOS test sockets. DNS still uses the system resolver.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFile} = require('node:child_process');
const {parseArgs} = require('node:util');

const {values: opts} = parseArgs({options:{
  live:{type:'boolean'}, interface:{type:'string'}, rounds:{type:'string',default:'1'},
}});
if (!opts.live) {
  console.log('No connections made. Add --live for public catalogue and comment metadata only.');
  process.exit(0);
}
if (!/^[1-5]$/.test(opts.rounds)) throw Error('Use 1–5 rounds');
if (opts.interface !== undefined && (process.platform !== 'darwin' || !/^en\d+$/.test(opts.interface)))
  throw Error('Interface binding requires a macOS en* interface');

// No redirects, cookies, tokens, media URLs, or arbitrary search terms.
const allowed = new Map([
  ['music.163.com/api/search/get/web','s'],
  ['music.163.com/api/cloudsearch/pc','s'],
  ['c.y.qq.com/soso/fcgi-bin/client_search_cp','w'],
  ['c.y.qq.com/splcloud/fcgi-bin/smartbox_new.fcg','key'],
  ['mobiles.kugou.com/api/v3/search/song','keyword'],
  ['songsearch.kugou.com/song_search_v2','keyword'],
  ['www.kuwo.cn/search/searchMusicBykeyWord','all'],
  ['c.musicapp.migu.cn/v1.0/content/search_all.do',q=>q.get('text')==='春天'],
  ['pd.musicapp.migu.cn/MIGUM3.0/v1.0/content/search_all.do',q=>q.get('text')==='春天'],
  ['itunes.apple.com/search','term'],
  ['api.deezer.com/search/track','q'],
  ['u.y.qq.com/cgi-bin/musicu.fcg',q=>{
    const data=JSON.parse(q.get('data') || '{}');
    return JSON.stringify(data)===JSON.stringify({detail:{module:'musicToplist.ToplistInfoServer',method:'GetDetail',
      param:{topId:26,offset:0,num:100}}});
  }],
  ['app.c.nf.migu.cn/MIGUM2.0/v1.0/content/querycontentbyId.do',q=>q.get('columnId')==='27553319'],
  ['kbangserver.kuwo.cn/ksong.s',q=>q.get('id')==='16' && q.get('type')==='bang'],
  ['music.163.com/api/v6/playlist/detail',q=>['3778678','5059642708','3779629'].includes(q.get('id'))],
  ['music.163.com/api/v3/playlist/detail',q=>['3778678','5059642708','3779629'].includes(q.get('id'))],
  ['music.163.com/api/v3/song/detail',q=>/^\[\{"id":\d+\}(,\{"id":\d+\}){0,99}\]$/.test(q.get('c'))],
  ['mobiles.kugou.com/api/v3/rank/song',q=>q.get('rankid')==='8888'],
  ['music.163.com/api/v1/resource/comments/R_SO_4_186016',()=>true],
  ['c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg',q=>q.get('topid')==='97773'],
]);

// Python's stdlib exposes Darwin socket options unavailable in Node.
// A missing adapter, failed bind, failed certificate or non-public reply
// never falls back to the default route. Log only timings and statuses.
const transport = String.raw`
import socket, sys, ssl, json, ipaddress, http.client
host, target, headers, timeout, interface, payload = json.load(sys.stdin)
idx = socket.if_nametoindex(interface) if interface else None
bound_if = getattr(socket, 'IP_BOUND_IF', 25)  # Darwin netinet/in.h
addr = next(a[4] for a in socket.getaddrinfo(host,443,socket.AF_INET,socket.SOCK_STREAM)
            if ipaddress.ip_address(a[4][0]).is_global)
with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as raw:
    if idx:
        raw.setsockopt(socket.IPPROTO_IP, bound_if, idx)
    raw.settimeout(timeout)
    raw.connect(addr)
    with ssl.create_default_context().wrap_socket(raw,server_hostname=host) as tls:
        if idx and tls.getsockopt(socket.IPPROTO_IP,bound_if) != idx:
            raise OSError('wrong interface')
        conn = http.client.HTTPSConnection(host)
        conn.sock = tls
        conn.request('POST' if payload else 'GET',target,body=payload,headers=headers)
        res = conn.getresponse()
        if res.getheader('Content-Type','').lower().startswith(('audio/', 'video/')):
            raise ValueError('expected public metadata only')
        print(res.status,flush=True)
        sys.stdout.buffer.write(res.read(4000000))
`;

async function request({url, method, headers, readTimeout, data}) {
  const {protocol,host,pathname,search,searchParams,username,password} = new URL(url);
  const rule = allowed.get(host+pathname);
  const payload=method==='POST' ? JSON.stringify(data) : null;
  const fixedSearch=host+pathname==='u.y.qq.com/cgi-bin/musicu.fcg' && !search &&
    headers['Content-Type']==='application/json' && payload===JSON.stringify({req_1:{
      module:'music.search.SearchCgiService',method:'DoSearchForQQMusicDesktop',
      param:{query:'test',page_num:1,num_per_page:1,search_type:0}}});
  const fixedGet=method==='GET' && rule && (typeof rule==='string' ? searchParams.get(rule)==='test' : rule(searchParams));
  if (protocol!=='https:' || username || password || !(fixedGet || fixedSearch) ||
      Object.keys(headers).some(key=>!(fixedSearch && key==='Content-Type') && !/^(user-agent|referer|accept)$/i.test(key))) {
    console.warn('Blocked request outside fixed public probes');
    process.exitCode=1;
    throw Error('Out-of-scope request');
  }
  const timeout = Math.min(5000, readTimeout || 4500);
  return new Promise((resolve,reject)=>{
    const child = execFile('python3',['-I','-c',transport],{timeout,maxBuffer:4100000},(err,body,stderr)=>{
      if (err) {
        const kind = err.killed || /TimeoutError/.test(stderr) ? 'timeout' : /gaierror|StopIteration/.test(stderr)
          ? 'DNS' : /SSLError|SSLCert/.test(stderr) ? 'TLS' : 'connection failed';
        console.warn(host,pathname,kind);
        return reject(Error(kind));
      }
      const pos = body.indexOf('\n'), status = Number(body.slice(0,pos));
      if (status!==200) console.warn(host,pathname,status);
      resolve({status,data:body.slice(pos+1)});
    });
    child.stdin.on('error',reject);
    child.stdin.end(JSON.stringify([host,pathname+search,headers,timeout/1000,opts.interface,payload]));
  });
}

async function measure() {
  const window={Capacitor:{Plugins:{CapacitorHttp:{request}}}};
  const code=fs.readFileSync(path.join(__dirname,'../mobile/www/engine.js'),'utf8');
  vm.runInNewContext(code,{window,URL,TextEncoder,TextDecoder,AbortController,setTimeout,clearTimeout});
  const E=window.AttuneEngine;
  const begin=Date.now();
  const queue=await E.buildPersonalizedTop100([],[]);
  console.log('Fresh catalogue',queue.length,'tracks',Date.now()-begin,'ms');
  const probes=await E.checkConnectivity();
  for (const r of probes) console.log(r.label,r.ok?(r.fallback?'OK (backup)':'OK'):r.reason,r.ms,'ms');
  if (!queue.length || probes.some(r=>!r.ok)) process.exitCode=1;
}
(async()=>{
  console.log('Host-side HTTPS, IPv4, system DNS,',opts.interface?'bound to '+opts.interface:'system route (VPN possible)');
  for(let i=0;i<Number(opts.rounds);i++) await measure();
})().catch(()=>{console.error('Diagnostics could not complete');process.exitCode=1;});
