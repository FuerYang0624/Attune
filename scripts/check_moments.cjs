// Offline checks for both local quote galleries and the two independent animation settings.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

(async()=>{
  const browser = await chromium.launch({channel:'chrome'});
  try {
    {
      const page = await launchApp(browser,'attune/web');
      page.setDefaultTimeout(5000);
      await page.setViewportSize({width:1660,height:1050});
      const scene = page.locator('#quoteScene');
      const card = page.locator('#attuneQuoteCard');
      const picker = page.locator('#momentPicker');
      await page.evaluate(()=>{AttuneFX.setMode('warp_gate'); AttuneFX.setWeather('winter_snow');});
      await page.click('#heroSceneBtn');
      assert.equal(await picker.locator('img').count(),4);
      await picker.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      await page.click('[data-choice=moonlake]');
      await page.click('[data-motion=off]');
      await page.keyboard.press('Escape');
      assert.equal(await picker.isVisible(),false);
      assert.deepEqual(await page.evaluate(()=>[AttuneFX.getMode(),AttuneFX.getWeather()]),['warp_gate','winter_snow']);
      await page.evaluate(()=>{AttuneFX.setMode('off');AttuneFX.setWeather('off');});
      await page.reload();
      assert.equal(await scene.getAttribute('data-picture'),'moonlake');
      assert.match(await scene.evaluate(s=>getComputedStyle(s).backgroundImage),/moonlake\.svg/);
      assert.equal(await scene.evaluate(s=>s.getAnimations({subtree:true}).length),0);
      await page.click('#heroSceneBtn');
      await page.click('[data-motion=on]');
      for (const key of ['aurora','jadewater','emberpine','moonlake']) {
        await page.click('[data-choice='+key+']');
        assert.equal(await scene.getAttribute('data-picture'),key);
        assert.equal(await page.evaluate(()=>AttuneFX.getMode()),'off');
        await page.click('[data-done]');
        await page.waitForFunction(()=>document.querySelector('#quoteScene').getAnimations({subtree:true}).length>0);
        await page.click('#heroSceneBtn');
      }
      await page.click('[data-done]');
      await page.click('#heroSceneBtn');
      await page.click('#momentPicker [data-group=photos]');
      await page.click('[data-choice=blue_pier]');
      await page.click('[data-done]');
      assert.match(await scene.evaluate(s=>getComputedStyle(s).backgroundImage),/blue_pier\.jpg/);
      await page.click('#heroSceneBtn');
      await page.click('#momentPicker [data-group=fx]');
      const checkFrame=()=>page.waitForFunction(()=>{
        const c=document.querySelector('#quoteScene canvas');
        return c?.width>300 && c.getContext('2d').getImageData(1,1,1,1).data[3]>0;
      });
      for (const key of ['crimson_cranes','river_fireworks','prism_rose',
        'moon_lanterns','azure_wings','aurora_peaks','jade_sails','dune_bells','starlight_rail']) {
        await page.click('[data-choice='+key+']');
        await page.click('[data-done]');
        assert.equal(await scene.getAttribute('data-picture'),key);
        await checkFrame();
        assert.equal(await page.evaluate(()=>AttuneFX.getMode()),'off');
        await page.click('#heroSceneBtn');
      }
      await page.click('[data-choice=golden_whale]');
      await page.click('[data-done]');
      await checkFrame();
      assert.equal(await page.evaluate(()=>AttuneFX.getMode()),'off');
      await page.evaluate(()=>AttuneFX.setMode('warp_gate'));
      assert.equal(await scene.getAttribute('data-picture'),'golden_whale');
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.reload();
      await checkFrame();
      assert.equal(await scene.getAttribute('data-picture'),'golden_whale');
      const still=await scene.evaluate(s=>s.firstChild.toDataURL());
      await page.waitForTimeout(100);
      assert.ok(await scene.evaluate((s,png)=>s.firstChild.toDataURL()===png,still));
      await page.waitForFunction(()=>!document.querySelector('.moment-live'));
      assert.equal(await scene.evaluate(s=>s.getAnimations({subtree:true}).length),0);
      for (const theme of ['light','dark']) {
        await page.evaluate(theme=>{
          applyTheme('iris',false); applyPolarity(theme,false);
        },theme);
        assert.equal(await card.evaluate(c=>c.classList.contains('light-scene')),theme==='light');
        assert.ok(await card.evaluate(c=>c.scrollWidth<=c.clientWidth+2));
      }
      await page.close();
      console.log('PASS independent quote pictures, motion, persistence, theme and dismissal','desktop');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
