// Shared desktop and Capacitor update prompts. A check never installs anything.
(() => {
  'use strict';
  const release = version => 'https://github.com/FuerYang0624/Attune/releases/tag/v' + version;
  function create({scope, probe, enabled=()=>true, busy=()=>false, notify}) {
    const key = 'attune_skip_update_' + scope;
    let pending, manual=false, started=false, lastCheck=0, dialog, skipped='';
    let deferred=false;
    const shown=new Set();
    function close() {
      if (!dialog?.open) return;
      if (dialog.close) dialog.close();
      else dialog.removeAttribute('open');
    }
    function present({version,current,notes,hint,install,installLabel='立即更新'}) {
      if (!dialog) {
        dialog=document.createElement('dialog');
        dialog.id='releasePrompt';
        dialog.setAttribute('aria-labelledby','releaseHeading');
        dialog.setAttribute('aria-describedby','releaseHint');
        dialog.innerHTML=`
          <header><span class="up-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg></span>
          <div><small></small><h2 id="releaseHeading" tabindex="-1" autofocus></h2></div>
          <button type="button" data-later aria-label="稍后再说" title="稍后再说"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header>
          <p data-notes></p><p id="releaseHint"></p>
          <footer><button type="button" data-skip>跳过此版本</button>
          <button type="button" data-install>立即更新</button></footer>`;
        document.body.append(dialog);
        dialog.querySelector('[data-later]').onclick=close;
        dialog.addEventListener('keydown', e=>e.stopPropagation());
      }
      const find = selector=>dialog.querySelector(selector);
      find('h2').textContent='知音 v'+version+' 可用';
      find('small').textContent='当前版本 v'+current;
      // A release body may start with a Markdown table of installer links.
      // Preserve plain notes, never inject remote markup into the webview.
      find('[data-notes]').textContent=String(notes||'').slice(0,420).split(/\r?\n/)
        .filter(line=>!/^\s*(?:#|\||<|\[.*?\]\()/.test(line) && !line.includes('https://'))
        .join('\n').replace(/\n{3,}/g,'\n\n').trim();
      find('[data-install]').textContent=installLabel;
      dialog.scrollTop=0;
      find('[data-notes]').scrollTop=0;
      find('#releaseHint').textContent=hint;
      find('[data-skip]').onclick=()=>{
        skipped=version;
        try { localStorage.setItem(key,version); } catch {}
        close();
        notify('已跳过 v'+version+'，仍会提醒后续版本');
      };
      find('[data-install]').onclick=()=>{ if (dialog.open && !busy()) { close(); install(); } };
      if (!dialog.open) {
        if (dialog.showModal) dialog.showModal();
        else dialog.setAttribute('open','');
      }
      shown.add(version);
    }
    function check(requested=false) {
      if (busy() || (!requested && (!enabled() || document.hidden || navigator.onLine===false))) return;
      manual = manual || requested;
      if (pending) return pending;
      lastCheck=Date.now();
      deferred=false;
      pending=Promise.resolve().then(probe).then(info=>{
        if (busy() || (!manual && !enabled())) return;
        if (!info) throw new Error('Unavailable');
        if (!info.version) {
          close();
          if (manual) notify('当前已是最新版本 v'+info.current);
          return;
        }
        if (!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(info.version)) throw new Error('Invalid release');
        try { skipped=localStorage.getItem(key)||skipped; } catch {}
        if (!manual && (skipped===info.version || shown.has(info.version))) return;
        if (!manual && document.hidden) { deferred=true; return; }
        present(info);
      }).catch(()=>{
        lastCheck=0;
        if (manual) notify('暂时无法检查更新，请稍后重试');
      }).finally(()=>{pending=null; manual=false;});
      return pending;
    }
    function start() {
      if (started) return;
      started=true;
      const resume=()=>{
        if (deferred || Date.now()-lastCheck>30000) check();
      };
      setTimeout(()=>{ if (!lastCheck) check(); },3200);
      setInterval(()=>check(), 4*60*60*1000);
      window.addEventListener('online',()=>check());
      window.addEventListener('focus',()=>{ if (Date.now()-lastCheck>300000) check(); });
      window.addEventListener('pageshow',e=>{ if(e.persisted) resume(); });
      document.addEventListener('visibilitychange',()=>{ if(!document.hidden) resume(); });
      document.addEventListener('resume',resume);
    }
    return {start,check,close};
  }
  window.AttuneUpdates={create,release};
})();
