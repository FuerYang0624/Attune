// Offline mobile visuals: recovery must never resize the artwork or hide lyrics.
const { chromium } = require('playwright-core');
const { launchApp } = require('./check_lyrics.cjs');
const assert = require('node:assert/strict');

function contrast() {
  // Resolve colour-mix and aliases in the WebView, then measure opaque sRGB.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const chip = document.createElement('i');
  document.body.append(chip);
  function lightness(token) {
    chip.style.color = 'var(--' + token + ')';
    ctx.fillStyle = getComputedStyle(chip).color;
    ctx.fillRect(0,0,1,1);
    const rgb = Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).map(x => {
      const c=x/255;
      return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
    });
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  }
  let count=0;
  for (const tone of ['light','dark']) {
    $('[data-tone='+tone+']').click();
    for (const palette of $$('[data-color-choice]')) {
      palette.click();
      for (const [ink,surface] of [['text','bg'],['muted','bg'],['accent','bg'],['accent','accent-soft'],['on-accent','accent']]) {
        const a=lightness(ink), b=lightness(surface);
        const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        check(ratio>=4.5,tone+' '+palette.dataset.colorChoice+' '+ink+'/'+surface+': '+ratio);
      }
      count++;
    }
  }
  chip.remove();
  check(count===12,'all twelve palettes');
}

function showFailure(tone) {
  $('[data-tone='+tone+']').click();
  $('[data-color-choice=mono]').click();
  reportPlayback();
  setMobileLyricLines('当前行','下一行');
  const expected=['#npArtBox','#npLrc1','#npLrc2','#npTitle','#npPlayBtn'];
  const bounds=()=>expected.map(selector=>$(selector).getBoundingClientRect().toJSON());
  const before=bounds();
  reportPlayback('连续连接失败，网络恢复后重试本曲',35);
  check(JSON.stringify(before)===JSON.stringify(bounds()),'failure shifts the player at '+innerWidth);
  check(getComputedStyle($('#npSeek')).visibility==='hidden','unusable scrubber hidden');
  const reason=$('#playbackReason');
  check(reason.scrollHeight<=reason.clientHeight+1,'recovery text clipped at '+innerWidth);
  for (const id of ['playbackRetry','playbackSource']) {
    const el=$('#'+id), r=el.getBoundingClientRect();
    check(r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth,'tap target size: '+id);
    check(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el,'tap blocked: '+id);
  }
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    const p=await launchApp({newPage:options=>browser.newPage({...options,hasTouch:true})},'mobile/www');
    p.setDefaultTimeout(3000);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.evaluate(contrast);
    await p.evaluate(()=>{
      document.documentElement.style.setProperty('--native-top','33px');
      document.documentElement.style.setProperty('--native-bottom','28px');
      queue=[{song_name:'测试', singers:'测试',source:'netease',id:'fixture'}];qIdx=0;
      window.retries=[];
      playAt=(i,auto,time)=>retries.push([i,auto,time]);
      E.findTrackAlternatives=async()=>[];
    });
    for(const [width,height,tone] of [[320,568,'light'],[360,640,'dark'],[430,932,'light'],[844,390,'dark']]) {
      await p.setViewportSize({width,height});
      await p.evaluate(showFailure,tone);
      await p.tap('#playbackRetry');
      assert.deepEqual(await p.evaluate(()=>retries.pop()),[0,true,35]);
      await p.tap('#playbackSource');
      assert.ok(await p.isVisible('#mobAltSrcModal'));
      await p.tap('#mobAltSrcCloseBtn');
      await p.evaluate(()=>{
        reportPlayback();
        check(getComputedStyle($('#npSeek')).visibility==='visible','scrubber restored');
        check(getComputedStyle($('#viewPlayer')).animationName==='none','reduced motion respected');
      });
    }
    console.log('PASS 12 mobile palettes, stable recovery layout and real retry/source taps');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
