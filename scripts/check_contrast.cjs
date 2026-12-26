// Regression for switching a dark palette to light panels and vice versa.
// Uses Chromium's CSS engine and local assets. No requests leave the test page.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

async function exercise(mobile) {
  const html = document.documentElement;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  const lum = colors => {
    ctx.clearRect(0,0,1,1);
    for (const c of colors) {
      ctx.fillStyle=c;
      ctx.fillRect(0,0,1,1);
    }
    const [r,g,b] = Array.from(ctx.getImageData(0,0,1,1).data, n=>{
      n/=255;
      return n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  };
  let count=0, worst=Infinity;
  const bad=[];
  if (mobile) {
    openSettingsOverlay();
    for (const tone of ['light','dark']) {
      document.querySelector('[data-tone='+tone+']').click();
      for (const button of document.querySelectorAll('[data-color-choice]')) {
        button.click();
        const style=getComputedStyle(html);
        const color=key=>style.getPropertyValue('--'+key);
        const compare=(a,b)=>{
          const ratio=(.05+Math.max(a,b))/(.05+Math.min(a,b));
          if (ratio<4.5) bad.push([tone,button.textContent,ratio.toFixed(2)]);
          worst=Math.min(worst,ratio);
        };
        for (const bg of ['bg','panel','surface-2','accent-soft']) {
          for (const ink of ['text','muted','accent']) compare(lum([color(bg)]),lum([color(ink)]));
        }
        compare(lum([color('accent')]),lum([color('on-accent')]));
        count++;
      }
    }
    closeSettingsOverlay();
    return {count,worst,bad:bad.slice(0,8)};
  }
  const themes=[...DARK_THEMES,...LIGHT_THEMES,'system'];
  const dlg = document.querySelector('dialog.ag');
  dlg.showModal();
  for (const theme of themes) for (const polarity of ['auto','dark','light']) {
    html.dataset.theme=theme;
    if (polarity==='auto') delete html.dataset.polarity;
    else html.dataset.polarity=polarity;
    for (const wallpaper of [false,true]) {
      html.classList.toggle('has-wallpaper',wallpaper);
      const bg=getComputedStyle(dlg).backgroundColor;
      const dark=lum(['white',bg])<.34;
      const base=[dark?'white':'black',bg];
      for (const selector of ['h2','form label','form input','select','.ag-info','.ag-primary','[data-close]','nav button','.ag-online span','[data-uhd]']) {
        const item=dlg.querySelector(selector);
        if (!item) throw Error(selector);
        const style=getComputedStyle(item);
        const under=[...base,style.backgroundColor];
        const a=lum(under), b=lum([...under,style.color]);
        const ratio=(.05+Math.max(a,b))/(.05+Math.min(a,b));
        if (ratio<4.5) bad.push([theme,polarity,wallpaper,selector,ratio.toFixed(2),bg,style.color,style.backgroundColor]);
        worst=Math.min(worst,ratio);
      }
      count++;
    }
  }
  dlg.close();
  return {count,worst,bad:bad.slice(0,8)};
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for (const mobile of [false,true]) {
      const page=await launchApp(browser,mobile?'mobile/www':'attune/web');
      await page.addStyleTag({content:'*{transition:none!important;animation:none!important}'});
      for (const colorScheme of (mobile?['dark']:['light','dark'])) {
        await page.emulateMedia({colorScheme});
        const result=await page.evaluate(exercise,mobile);
        console.log(mobile?'Phone':'Desktop',colorScheme,result);
        assert.equal(result.bad.length,0);
      }
      const open=mobile?'#mobCoffeeBtn':'#coffeeBtn';
      const close=mobile?'#mobCoffeeCloseBtn':'#coffeeModalClose';
      await page.evaluate(key=>document.querySelector(key).click(),open);
      const cards=page.locator('.support-invite img');
      assert.equal(await cards.count(),2);
      assert.equal(await cards.first().isVisible(),false);
      await page.click('.support-invite summary');
      await cards.last().waitFor({state:'visible',timeout:2500});
      await page.locator('.support-invite summary').press('Enter');
      assert.equal(await cards.last().isVisible(),false);
      await page.click('.support-invite summary');
      await page.click(close);
      await page.evaluate(key=>document.querySelector(key).click(),open);
      assert.equal(await cards.first().isVisible(),false);
      await page.close();
      console.log('Coffee panel click, keyboard and reopen OK');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
