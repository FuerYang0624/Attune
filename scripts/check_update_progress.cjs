// Desktop updater contract. launchApp serves only local files and blocks real installers.
const {chromium}=require('playwright-core');
const {launchApp}=require('./check_lyrics.cjs');
const assert=require('node:assert/strict');

async function fixture() {
  applyPolarity('dark');
  const version='88.0.5';
  window.posts=0;
  window.polls=0;
  window.fetch=async (url,options)=>{
    if (url==='/api/check-update') return Response.json({
      ok:true,platform:'darwin',can_auto_install:true,auto_restart:true,
      has_update:true,current_version:'88.0.4',latest_version:version,
      notes:'## 标题\n[安装](https://example.invalid)\n\n中文更新摘要',
    });
    if (url==='/api/update/install') {
      ++posts;
      check(options.method==='POST' && JSON.parse(options.body).version===version,'confirmed version');
      if (posts===2) throw Error('lost POST response');
      return Response.json({ok:true,job:{state:'downloading',phase:'preparing',version}});
    }
    if (url==='/api/update/status') {
      ++polls;
      if (polls===2 || polls===3) throw Error('brief network interruption');
      const job={
        1:{state:'downloading',phase:'downloading',received_bytes:1572864,total_bytes:0},
        4:{state:'downloading',phase:'downloading',progress:23,received_bytes:6291456,total_bytes:8388608,speed_bps:1048576},
        5:{state:'installing',phase:'verifying',message:'正在核对签名'},
        6:{state:'error',message:'签名或身份校验失败。test-requirement: code failed to satisfy specified code requirement(s)'},
        7:{state:'installing',phase:'installing',message:'正在安装'},
        8:{state:'restarting',message:'安装完成，正在自动重启'},
      }[polls];
      return Response.json({ok:true,job:{...job,version}});
    }
    throw Error('unexpected request');
  };
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const page=await launchApp(browser,'attune/web');
    await page.clock.install();
    await page.setViewportSize({width:360,height:666});
    await page.evaluate(fixture);
    await page.evaluate(async()=>{
      await checkForUpdates(true);
      const dialog=$('#releasePrompt');
      check(dialog.open && dialog.textContent.includes('中文更新摘要') && !dialog.textContent.includes('https://'),'clean summary');
      check(!posts && !polls,'checking never installs');
      $('#releasePrompt [data-install]').click();
      startDesktopAutoUpdate();
      check(posts===1 && !dialog.open,'single confirmation');
      check(!$('#updateBanner').hidden && !$('#updateProgress').hasAttribute('aria-valuenow'),'starting');
    });
    const advance=()=>page.clock.fastForward(1700);
    await advance();
    await page.evaluate(()=>{
      check($('#updateBannerText').textContent.includes('1.5 MB'),'unknown size still shows received bytes');
      check(!$('#updateProgress').hasAttribute('aria-valuenow') && !$('#updatePercent').textContent,'no estimated percent');
      $('#updateFoldBtn').click();
      check($('#updateDetails').hidden && !$('#updateBanner').hidden,'background stays visible');
    });
    await advance(); await advance();
    await page.evaluate(()=>{
      check($('#updateBanner').dataset.phase==='reconnecting','status polling retries');
      check(!$('#updateAutoInstallBtn').offsetWidth && posts===1,'no duplicate installation');
      checkForUpdates(true);
      check(!$('#updateDetails').hidden,'reopen via check for updates');
    });
    await advance();
    await page.evaluate(()=>{
      const panel=$('#updateBanner');
      check($('#updateProgress').getAttribute('aria-valuenow')==='75' && $('#updatePercent').textContent==='75%','transfer ignores weighted stage percent');
      check($('#updateSpeed').textContent==='1.0 MB/s','transfer speed');
      check(panel.scrollWidth<=panel.clientWidth && panel.getBoundingClientRect().right<=innerWidth,'narrow window');
    });
    await advance();
    await page.evaluate(()=>{
      check($('#updateBannerTitle').textContent.includes('校验') && !$('#updatePercent').textContent,'verify distinct from install');
      $('#updateFoldBtn').click();
    });
    await advance();
    await page.evaluate(()=>{
      check(!$('#updateDetails').hidden && $('#updateBannerText').textContent.includes('签名'),'failure expands panel');
      check(!$('#updateBanner').textContent.includes('test-requirement'),'friendly diagnostic');
      check(!updatePollTimer && !$('#updateAutoInstallBtn').disabled,'failed job allows retry');
      $('#updateAutoInstallBtn').click();
    });
    await advance();
    await page.evaluate(()=>check($('#updateBanner').dataset.phase==='installing' && posts===2,'recover lost POST without repeating'));
    await advance();
    await page.evaluate(()=>check(!updatePollTimer && !updatingVersion && !sessionStorage.getItem(updateKey),'clean restart'));
    // A page reload can query a pending job, but session storage cannot authorize an install.
    await page.evaluate(()=>sessionStorage.setItem(updateKey,'88.0.5'));
    await page.addInitScript(()=>{
      window.calls=[];
      window.fetch=async url=>{
        calls.push(url);
        return Response.json({ok:true,job:{state:'ready',message:'已解压到下载目录'}});
      };
    });
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>calls.filter(url=>url.startsWith('/api/update/'))),['/api/update/status']);
    await page.evaluate(()=>check(!$('#updateBanner').hidden && $('#updateBannerText').textContent.includes('已解压'),'restored manual launch guidance'));
    await page.evaluate(async()=>{
      window.fetch=async url=>{
        calls.push(url);
        if (url==='/api/update/status') return Response.json({ok:true,job:{state:'idle'}});
        return Response.json({ok:true,has_update:true,current_version:'88.0.4',latest_version:'88.0.5',
          can_auto_install:false,auto_restart:false,platform:'darwin'});
      };
      updatingVersion='88.0.5';
      await pollDesktopUpdate();
      check(!updatingVersion && !updatePollTimer && !$('#updateAutoInstallBtn').disabled,'idle state can retry');
      $('#updateAutoInstallBtn').click();
      check($('#checkUpdateBtn').disabled,'idle retry checks the release');
      await desktopUpdates.check(true);
      const dialog=$('#releasePrompt');
      check(dialog.open && dialog.querySelector('[data-install]').textContent==='查看发布页','Mac source build is manual');
      check(!calls.includes('/api/update/install'),'rechecking never installs');
      desktopUpdates.close();
      for (const platform of ['win32','linux']) {
        window.fetch=async()=>Response.json({ok:true,has_update:true,current_version:'88.0.4',latest_version:'88.0.5',
          can_auto_install:true,auto_restart:false,platform});
        await checkForUpdates(true);
        check(dialog.open && dialog.querySelector('[data-install]').textContent==='下载并解压','unpacked app requires manual launch');
        desktopUpdates.close();
      }
    });
    console.log('PASS desktop install progress, reconnection, verified stages, retry, recovery and source builds');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
