// Exercise the same mobile controls with and without a known Content-Length.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'mobile/www');
    await page.setViewportSize({width:320,height:568});
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'userAgent',{value:'Android 15'});
      window.calls=0;
      window.Capacitor={Plugins:{AttuneNative:{
        addListener(name,listener){ if(name==='apkDownloadProgress') window.progress=listener; },
        installApkUpdate(){ ++calls; return new Promise(resolve=>{window.finish=resolve;}); },
      }}};
    });
    await page.reload();
    await page.evaluate(async()=>{
      E.checkAppUpdate=async()=>({ok:true,hasUpdate:true,latestVersion:'8.1.1'});
      await checkMobileUpdates(true);
      const go=$('#releasePrompt [data-install]');
      check(go.textContent==='下载并安装','explicit user consent');
      go.click();
      const banner=$('#mobUpdateBanner'), meter=$('#mobBannerTrack');
      check(!banner.hidden && !meter.hidden && !meter.hasAttribute('aria-valuenow'),'checking route');
      progress({stage:'downloading',downloadedMb:1.5,totalMb:0,percent:12});
      check(!meter.hasAttribute('aria-valuenow') && banner.textContent.includes('1.5 MB'),'no invented percentage');
      progress({stage:'downloading',downloadedMb:4.4,totalMb:8.8,percent:50});
      check(meter.getAttribute('aria-valuenow')==='50' && banner.textContent.includes('50%'),'known percentage');
      check(banner.scrollWidth<=banner.clientWidth,'narrow screen');
      $('#mobUpdateDismissBtn').click();
      openSettingsOverlay('about');
      check(!$('#mobUpdateProgWrap').hidden && $('#mobUpdateProgText').textContent.includes('50%'),'progress persists in Settings');
      progress({stage:'verifying'});
      check($('#mobUpdateStatus').textContent.includes('验证'),'verify before launch');
      progress({stage:'permission'});
      await startAndroidInAppUpdate();
      await checkMobileUpdates(true);
      check(calls===1 && $('#mobUpdateProgText').textContent.includes('自动继续'),'one pending request through permission screen');
      finish({ok:false,needInstallPermission:true});
      await flush();
      check(!apkUpdating && !$('#mobInstallUpdateBtn').disabled && $('#mobInstallUpdateBtn').textContent==='允许安装','permission declined');
      $('#mobInstallUpdateBtn').click();
      progress({stage:'ready'});
      progress({stage:'installer'});
      finish({ok:true,launched:true});
      await flush();
      progress({stage:'downloading',percent:1});
      check(calls===2 && !apkUpdating && $('#mobUpdateProgWrap').hidden,'late events ignored');
      check($('#mobUpdateStatus').textContent.includes('确认安装'),'system confirmation still required');
    });
    console.log('PASS mobile update progress, verification, permission retry and single-flight');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
