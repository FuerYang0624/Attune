// Only the Windows system-browser fallback includes a lifetime token.
(() => {
  if (location.hostname!=='127.0.0.1') return;
  const token=location.hash.match(/^#attune-window=([0-9a-f]{32})$/)?.[1];
  if (!token) return;
  let timer;
  function pulse(close=false) {
    const body=JSON.stringify({token,close});
    fetch('/api/browser-session',{method:'POST',headers:{'Content-Type':'application/json'},
      cache:'no-store',keepalive:true,body}).catch(()=>{});
  }
  const resume=()=>{
    clearInterval(timer);
    pulse();
    timer=setInterval(()=>pulse(),25000);
  };
  window.addEventListener('pageshow',resume);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) resume();});
  window.addEventListener('pagehide',()=>{clearInterval(timer);pulse(true);});
  resume();
})();
