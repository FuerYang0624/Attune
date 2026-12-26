// Run with Node, playwright-core and Chrome. No music, microphone or network needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const scripts = ['space.js', 'voyage.js', 'weather.js', 'fx.js'];
const read = (dir, file) => fs.readFileSync(path.join(root, dir, file), 'utf8');

async function check() {
  for (const file of scripts) {
    assert.ok(!fs.existsSync(path.join(root, 'mobile/www', file)), 'desktop renderer in mobile bundle: '+file);
  }
  for (const dir of ['attune/web', 'mobile/www']) {
    const tags = read(dir, 'index.html').match(/<script[^>]*src="[^"]+"/g);
    assert.deepEqual(tags.map(tag => tag.split('/').pop().split(/[?"]/)[0]).filter(file => scripts.includes(file)),
      dir === 'mobile/www' ? [] : scripts);
  }

  const browser = await chromium.launch({channel: 'chrome', args: ['--disable-background-networking']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:620}, serviceWorkers:'block'});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const html = '<body><canvas id="fxCanvas"></canvas><canvas id="weatherCanvas"></canvas>' +
      '<div id="immersiveLyricsScroll" style="width:400px;height:340px"></div><audio id="audio"></audio></body>';
    await page.route('**/*', route => route.fulfill({status:200, contentType:'text/html', body:html}));
    await page.goto('http://attune.invalid/');
    await page.evaluate(() => {
      localStorage.setItem('attune_fx_mode', 'winter_snow');
      window.tick = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
      // Simulate a spectrum with numeric bins only.
      window.__attuneAnalyser = {
        frequencyBinCount: 256,
        getByteFrequencyData: array => array.fill(154)
      };
      Object.defineProperty(document.querySelector('audio'), 'paused', {value:false});
    });
    for (const file of scripts) await page.addScriptTag({content:read('attune/web', file)});
    const report = await page.evaluate(async () => {
      const fx = AttuneFX;
      fx.init();
      const migrated = [fx.getMode(), fx.getWeather()];
      const thumb = document.createElement('canvas');
      thumb.width = 340; thumb.height = 136;
      const empty = [];
      const drawn = canvas => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(x => x > 0);
      const testLayer = async (choices, canvas, set) => {
        for (const {id} of choices) {
          if (id === 'off') continue;
          thumb.width = 340;
          if (!fx.paintPreview(thumb, id) || !drawn(thumb)) empty.push('thumbnail ' + id);
          canvas.width = 1;
          set(id);
          await tick();
          if (canvas.hidden || !drawn(canvas)) empty.push('live ' + id);
        }
      };
      document.body.classList.add('immersive-active');
      await testLayer(fx.MODES, fxCanvas, fx.setMode);
      await testLayer(fx.WEATHER, weatherCanvas, fx.setWeather);
      const masked = !!weatherCanvas.style.maskImage;
      fx.setIntensity('soft');
      fx.setWeatherIntensity('vivid');
      fx.setMode('off');
      const independent = fxCanvas.hidden && !weatherCanvas.hidden && fx.getWeatherIntensity() === 'vivid' && fx.getIntensity() === 'soft';
      fx.setWeather('off');
      fx.setScope('player');
      fx.setScope('app');
      const disabled = fxCanvas.hidden && weatherCanvas.hidden && fx.getMode() === 'off';
      return {migrated, empty, masked, independent, disabled, scenes:fx.MODES.length - 1, weather:fx.WEATHER.length - 1};
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(report, {migrated:['off','winter_snow'], empty:[], masked:true, independent:true, disabled:true, scenes:29, weather:6});
    const animated = ['veil_koi', 'pearl_jelly', 'crimson_cranes', 'river_fireworks', 'prism_rose',
        'moon_lanterns','azure_wings','aurora_peaks','jade_sails','dune_bells','starlight_rail'];
    const stage = await page.evaluate(ids => {
      const errors = [];
      for (const id of ids) {
        if (!AttuneFX.MODES.some(mode => mode.id === id && mode.stage)) errors.push('missing ' + id);
        for (const [w,h,flags] of [[312,120,{preview:true}], [612,148,{banner:true,preview:true}],
          [332,684,{stage:true,mobile:true}], [690,320,{stage:true,mobile:true}]]) {
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d', {willReadFrequently:true});
          const frame = (t,light,backdropOnly = false, audio = {}) => {
            ctx.clearRect(0,0,w,h);
            AttuneVoyage.draw(id,{ctx,w,h,t,gain:1,light,backdropOnly,...flags,...audio});
            return ctx.getImageData(0,0,w,h).data;
          };
          const dark = frame(0,false);
          const different = frame => dark.some((v,i) => Math.abs(v-frame[i]) > 20);
          if (!different(frame(1.3,false)) || !different(frame(0,true)) || !different(frame(0,false,true))) {
            errors.push('missing motion, palette or subject ' + id + ' ' + w);
          }
          if (!different(frame(0,false,false,{beat:.9,bass:.9,mid:.68,high:.7}))) {
            errors.push('no reaction to audio ' + id + ' ' + w);
          }
          if (different(frame(0,false)) || !ctx.getTransform().isIdentity || ctx.globalAlpha !== 1) {
            errors.push('unstable frame or leaked transforms ' + id);
          }
        }
      }
      return errors;
    }, animated);
    assert.deepEqual(stage, []);
    await page.emulateMedia({reducedMotion:'reduce'});
    const still = await page.evaluate(async ids => {
      for (const id of ids) {
        AttuneFX.setMode(id);
        await tick(); await tick();
        const before = fxCanvas.toDataURL();
        await tick(); await tick(); await tick();
        if (fxCanvas.hidden || before !== fxCanvas.toDataURL() ||
            localStorage.getItem('attune_fx_mode') !== id) return false;
      }
      return true;
    }, animated);
    assert.equal(still, true);
    const palettes = await page.evaluate(async () => {
      const light = [];
      document.body.classList.remove('immersive-active');
      const draw = AttuneVoyage.draw;
      try {
        for (const theme of ['jade_tide', 'silk_dawn', 'dark']) {
          document.documentElement.dataset.theme = theme;
          let actual;
          AttuneVoyage.draw = (id,f) => { actual = f.light; draw(id,f); };
          AttuneFX.setMode('pearl_jelly');
          await tick();
          light.push(actual);
        }
      } finally {
        AttuneVoyage.draw = draw;
      }
      return light;
    });
    assert.deepEqual(palettes,[true,true,false]);
    assert.deepEqual(errors, []);
    console.log('All scene and foreground checks passed.');
  } finally {
    await browser.close();
  }
}
check().catch(err => { console.error(err); process.exitCode = 1; });
