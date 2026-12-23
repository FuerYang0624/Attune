'use strict';
/**
 * Lyra (天琴) — Global Top-Layer Poetic & Audio-Reactive Visual FX Engine
 * Renders delicately ABOVE the entire workspace (pointer-events: none) at 60fps:
 *   - winter_snow   : Gentle Solstice Snowfall (multi-depth translucent flakes & breeze)
 *   - sakura_petals : Poetic Falling Sakura Petals (soft 3D tumbling petals)
 *   - piano_keys    : Minimalist Translucent Piano-Key Audio Spectrum along horizon
 *   - silk_wave     : Ethereal Liquid-Silk Harmonic Ripples reacting softly to music
 *   - fireflies     : Warm Summer Fireflies & Golden Bokeh drifting gently
 *   - cosmos_mist   : Serene Starlight & Delicate Water-Like Cosmic Ripples
 */
(function (global) {
  const FX_MODES = [
    { id: 'off',           name: '关闭动效', desc: '极简静谧，极致省电' },
    { id: 'winter_snow',   name: '节气飘雪', desc: '冬至细雪 · 微风轻落' },
    { id: 'sakura_petals', name: '暮春落樱', desc: '花瓣轻舞 · 柔光漫飘' },
    { id: 'piano_keys',    name: '琴键声浪', desc: '悬浮琴键 · 随音律动' },
    { id: 'silk_wave',     name: '丝绸光波', desc: '液态极光 · 柔波轻荡' },
    { id: 'fireflies',     name: '仲夏萤火', desc: '暖光星尘 · 呼吸浮游' },
    { id: 'cosmos_mist',   name: '宇宙微光', desc: '静谧星尘 · 柔和声纹' },
  ];

  let canvas = null;
  let ctx = null;
  const savedMode = localStorage.getItem('lyra_fx_mode') || 'off';
  // Migrate older v1.6 IDs cleanly to the refined poetic presets
  const MIGRATE = { cosmic_ripple: 'cosmos_mist', quantum_cube: 'piano_keys', cyber_particles: 'fireflies', digital_wave: 'silk_wave', liquid_aurora: 'winter_snow' };
  let mode = FX_MODES.some(m => m.id === savedMode) ? savedMode : (MIGRATE[savedMode] || 'off');
  let intensity = localStorage.getItem('lyra_fx_intensity') || 'medium';
  let rafId = 0;
  let w = 0, h = 0, dpr = 1;
  let t = 0;
  let mouseX = 0.5;
  let freqData = null;
  let smoothBass = 0, smoothMid = 0, smoothHigh = 0, prevBass = 0, beatPulse = 0;

  const flakes = [];
  const petals = [];
  const fireflies = [];
  const ripples = [];
  const pianoSmooth = new Float32Array(56);

  function initPools() {
    flakes.length = 0;
    for (let i = 0; i < 82; i++) {
      const z = 0.25 + Math.random() * 0.95;
      flakes.push({
        x: Math.random() * (w || 1280),
        y: Math.random() * (h || 820),
        r: (1.1 + Math.random() * 2.6) * z,
        vy: (0.35 + Math.random() * 0.65) * z,
        vx: (Math.random() - 0.35) * 0.35 * z,
        sway: Math.random() * Math.PI * 2,
        swaySp: 0.012 + Math.random() * 0.016,
        z,
        crystal: i % 5 === 0,
      });
    }
    petals.length = 0;
    for (let i = 0; i < 42; i++) {
      const z = 0.4 + Math.random() * 0.85;
      petals.push({
        x: Math.random() * (w || 1280),
        y: Math.random() * (h || 820),
        rx: (3.2 + Math.random() * 3.8) * z,
        ry: (1.8 + Math.random() * 2.2) * z,
        vx: (0.35 + Math.random() * 0.5) * z,
        vy: (0.45 + Math.random() * 0.55) * z,
        rot: Math.random() * Math.PI * 2,
        rotSp: (Math.random() - 0.5) * 0.032,
        tumble: Math.random() * Math.PI * 2,
        z,
        tint: i % 3,
      });
    }
    fireflies.length = 0;
    for (let i = 0; i < 54; i++) {
      fireflies.push({
        x: Math.random() * (w || 1280),
        y: Math.random() * (h || 820),
        vx: (Math.random() - 0.5) * 0.38,
        vy: (Math.random() - 0.5) * 0.32 - 0.08,
        r: 1.5 + Math.random() * 2.8,
        ph: Math.random() * Math.PI * 2,
        sp: 0.018 + Math.random() * 0.025,
        warm: i % 3 !== 0,
      });
    }
    ripples.length = 0;
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth || 1280;
    h = window.innerHeight || 820;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function isLightMode() {
    const th = document.documentElement.getAttribute('data-theme') || 'system';
    if (['light', 'paper', 'mist_blue', 'sakura_glass', 'mint_dew', 'lavender_frost'].includes(th)) return true;
    if (th === 'system') return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    return false;
  }

  function getAccentRGB() {
    const cs = getComputedStyle(document.documentElement);
    return [
      (cs.getPropertyValue('--cover-rgb') || '94,92,230').trim(),
      (cs.getPropertyValue('--cover-rgb2') || '120,180,255').trim(),
    ];
  }

  function gainFactor() {
    if (intensity === 'soft') return 0.62;
    if (intensity === 'vivid') return 1.32;
    return 1.0;
  }

  function sampleAudio() {
    const an = global.__lyraAnalyser;
    const audioEl = document.getElementById('audio');
    const playing = audioEl && !audioEl.paused && !audioEl.ended;
    if (an && playing) {
      if (!freqData || freqData.length !== an.frequencyBinCount) {
        freqData = new Uint8Array(an.frequencyBinCount);
      }
      an.getByteFrequencyData(freqData);
      let b = 0, m = 0, hi = 0;
      const n = freqData.length;
      const bEnd = Math.max(4, Math.floor(n * 0.14));
      const mEnd = Math.max(bEnd + 4, Math.floor(n * 0.48));
      for (let i = 0; i < bEnd; i++) b += freqData[i];
      for (let i = bEnd; i < mEnd; i++) m += freqData[i];
      for (let i = mEnd; i < n; i++) hi += freqData[i];
      const bass = b / (bEnd * 255);
      const mid = m / ((mEnd - bEnd) * 255);
      const high = hi / (Math.max(1, n - mEnd) * 255);
      smoothBass += (bass - smoothBass) * 0.18;
      smoothMid += (mid - smoothMid) * 0.16;
      smoothHigh += (high - smoothHigh) * 0.18;
      if (bass - prevBass > 0.08 && bass > 0.30) beatPulse = Math.min(1, beatPulse + 0.55);
      prevBass = bass;
    } else {
      const idle = 0.05 + 0.03 * Math.sin(t * 1.1);
      smoothBass += (idle - smoothBass) * 0.06;
      smoothMid += (idle * 0.8 - smoothMid) * 0.06;
      smoothHigh += (idle * 0.5 - smoothHigh) * 0.06;
      prevBass = smoothBass;
    }
    beatPulse *= 0.91;
  }

  /* 1. Gentle Solstice Snowfall (Claude-style calm top-layer poetry) */
  function drawWinterSnow(gain, light) {
    const wind = Math.sin(t * 0.35) * 0.38 + (mouseX - 0.5) * 0.55;
    const boost = 1 + smoothBass * 0.65 * gain;
    for (const f of flakes) {
      f.sway += f.swaySp;
      f.x += (f.vx + wind * f.z + Math.sin(f.sway) * 0.35) * boost;
      f.y += f.vy * boost;
      if (f.y > h + 14) { f.y = -12; f.x = Math.random() * w; }
      if (f.x > w + 14) f.x = -12;
      if (f.x < -14) f.x = w + 12;

      const alpha = Math.min(0.76, (light ? 0.42 : 0.52) * f.z * gain);
      const col = light ? `rgba(148,176,220,${alpha})` : `rgba(235,244,255,${alpha})`;
      if (f.crystal && f.r > 2.1) {
        // Delicate 6-arm crystalline snowflake
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.sway * 0.4);
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.85;
        const arm = f.r * 1.65;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(-arm, 0); ctx.lineTo(arm, 0);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
        ctx.restore();
      } else {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.9);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* 2. Poetic Falling Sakura Petals */
  function drawSakuraPetals(gain, light) {
    const breeze = 0.32 + Math.sin(t * 0.4) * 0.28 + (mouseX - 0.5) * 0.45;
    const boost = 1 + smoothMid * 0.6 * gain;
    const tones = light
      ? ['244,143,177', '248,165,194', '252,190,208']
      : ['255,182,208', '255,204,224', '248,160,196'];
    for (const p of petals) {
      p.tumble += 0.024;
      p.rot += p.rotSp;
      p.x += (p.vx + breeze * p.z + Math.sin(p.tumble) * 0.42) * boost;
      p.y += p.vy * boost;
      if (p.y > h + 18) { p.y = -16; p.x = Math.random() * w; }
      if (p.x > w + 18) p.x = -16;
      if (p.x < -18) p.x = w + 16;

      const scaleY = 0.45 + 0.55 * Math.abs(Math.cos(p.tumble));
      const alpha = Math.min(0.68, (light ? 0.52 : 0.48) * p.z * gain);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, scaleY);
      ctx.fillStyle = `rgba(${tones[p.tint]},${alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, -p.ry);
      ctx.bezierCurveTo(p.rx, -p.ry * 0.9, p.rx * 1.1, p.ry * 0.8, 0, p.ry);
      ctx.bezierCurveTo(-p.rx * 1.1, p.ry * 0.8, -p.rx, -p.ry * 0.9, 0, -p.ry);
      ctx.fill();
      ctx.restore();
    }
  }

  /* 3. Minimalist Translucent Piano-Key Horizon Spectrum */
  function drawPianoKeys(gain, c1, c2, light) {
    const count = pianoSmooth.length;
    const leftPad = document.body.classList.contains('immersive-active') ? 48 : 228;
    const rightPad = 24;
    const usableW = Math.max(240, w - leftPad - rightPad);
    const gap = 5;
    const keyW = Math.max(4, (usableW - gap * (count - 1)) / count);
    const baseY = h - 94;

    for (let i = 0; i < count; i++) {
      let target = 0.04 + 0.025 * Math.sin(t * 2.2 + i * 0.35);
      if (freqData) {
        const binIdx = Math.min(freqData.length - 1, Math.floor((i / count) * freqData.length * 0.72));
        target = Math.max(target, freqData[binIdx] / 255);
      }
      pianoSmooth[i] += (target - pianoSmooth[i]) * 0.24;
      const v = pianoSmooth[i];
      const barH = Math.max(4, v * 86 * gain);
      const x = leftPad + i * (keyW + gap);
      const y = baseY - barH;
      const r = Math.min(keyW * 0.48, 4.5);

      const g = ctx.createLinearGradient(0, y, 0, baseY);
      const col = i % 2 === 0 ? c1 : c2;
      const topA = Math.min(0.70, (light ? 0.38 : 0.56) * (0.4 + v) * gain);
      const botA = Math.min(0.14, topA * 0.22);
      g.addColorStop(0, `rgba(${col},${topA})`);
      g.addColorStop(1, `rgba(${col},${botA})`);
      ctx.fillStyle = g;

      ctx.beginPath();
      ctx.roundRect(x, y, keyW, barH, [r, r, 1, 1]);
      ctx.fill();

      // Subtle ivory luminous keycap tip
      ctx.fillStyle = light
        ? `rgba(${col},${Math.min(0.75, topA * 1.25)})`
        : `rgba(255,255,255,${Math.min(0.72, (0.28 + v * 0.55) * gain)})`;
      ctx.beginPath();
      ctx.roundRect(x, y, keyW, Math.min(3.2, barH), [r, r, 1, 1]);
      ctx.fill();
    }
  }

  /* 4. Ethereal Liquid-Silk Harmonic Waves */
  function drawSilkWave(gain, c1, c2, light) {
    const baseY = h - 108;
    const ribbons = [
      { col: c1, amp: 32, freq: 0.0038, sp: 1.15, ph: 0.0, a: light ? 0.28 : 0.42 },
      { col: c2, amp: 24, freq: 0.0054, sp: -1.35, ph: 1.9, a: light ? 0.24 : 0.36 },
      { col: c1, amp: 16, freq: 0.0076, sp: 1.75, ph: 3.6, a: light ? 0.18 : 0.26 },
    ];
    for (const rb of ribbons) {
      ctx.beginPath();
      const step = 18;
      for (let x = 0; x <= w + step; x += step) {
        const idx = freqData ? Math.floor((x / w) * freqData.length * 0.5) : 0;
        const spec = freqData ? freqData[idx] / 255 : 0;
        const env = Math.sin((x / w) * Math.PI); // Soft fade at screen edges
        const y = baseY - (
          Math.sin(x * rb.freq + t * rb.sp + rb.ph) * rb.amp * (0.45 + smoothBass * 1.15)
          + spec * 36
        ) * env * gain;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${rb.col},${Math.min(0.65, rb.a * gain)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  /* 5. Warm Summer Fireflies & Soft Golden Bokeh */
  function drawFireflies(gain, c1, light) {
    const speed = 1 + smoothMid * 1.2 * gain;
    for (const f of fireflies) {
      f.ph += f.sp;
      f.x += (f.vx + Math.sin(f.ph * 0.7) * 0.22) * speed;
      f.y += (f.vy + Math.cos(f.ph * 0.5) * 0.18) * speed;
      if (f.y < -20) { f.y = h + 16; f.x = Math.random() * w; }
      if (f.y > h + 20) f.y = -16;
      if (f.x < -20) f.x = w + 16;
      if (f.x > w + 20) f.x = -16;

      const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(f.ph));
      const a = Math.min(0.68, (light ? 0.34 : 0.52) * glow * (0.85 + smoothHigh * 0.6) * gain);
      const col = f.warm ? (light ? '217,155,48' : '255,214,120') : c1;
      const rad = f.r * (2.2 + smoothBass * 1.2 * gain);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.4, `rgba(${col},${a * 0.35})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* 6. Serene Cosmic Starlight & Delicate Water-Like Ripples */
  function drawCosmosMist(gain, c1, c2, light) {
    const cx = w * 0.56;
    const cy = h * 0.48;
    if (beatPulse > 0.38 && (ripples.length === 0 || ripples[ripples.length - 1].r > 60)) {
      ripples.push({ r: 36, maxR: Math.max(w, h) * 0.58, a: (light ? 0.26 : 0.36) * gain, alt: ripples.length % 2 === 0 });
    } else if (ripples.length < 1 && Math.random() < 0.012) {
      ripples.push({ r: 32, maxR: Math.max(w, h) * 0.48, a: (light ? 0.16 : 0.22) * gain, alt: true });
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 1.45 + smoothBass * 3.0 * gain;
      rp.a *= 0.986;
      if (rp.r > rp.maxR || rp.a < 0.01) { ripples.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rp.alt ? c1 : c2},${Math.min(0.45, rp.a)})`;
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }
    // Delicate sparse starlight motes
    for (let i = 0; i < 36; i++) {
      const f = fireflies[i];
      if (!f) continue;
      f.ph += f.sp * 0.7;
      const tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(f.ph));
      const a = Math.min(0.55, (light ? 0.26 : 0.42) * tw * gain);
      ctx.fillStyle = light ? `rgba(${c1},${a})` : `rgba(226,238,255,${a})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame() {
    if (mode === 'off' || document.hidden) {
      rafId = 0;
      return;
    }
    t += 0.016;
    sampleAudio();
    ctx.clearRect(0, 0, w, h);
    const [c1, c2] = getAccentRGB();
    const gain = gainFactor();
    const light = isLightMode();

    if (mode === 'winter_snow') drawWinterSnow(gain, light);
    else if (mode === 'sakura_petals') drawSakuraPetals(gain, light);
    else if (mode === 'piano_keys') drawPianoKeys(gain, c1, c2, light);
    else if (mode === 'silk_wave') drawSilkWave(gain, c1, c2, light);
    else if (mode === 'fireflies') drawFireflies(gain, c1, light);
    else if (mode === 'cosmos_mist') drawCosmosMist(gain, c1, c2, light);

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!canvas) return;
    canvas.hidden = mode === 'off';
    document.documentElement.classList.toggle('has-fx', mode !== 'off');
    if (mode === 'off') {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (ctx) ctx.clearRect(0, 0, w, h);
      return;
    }
    if (!rafId && !document.hidden) rafId = requestAnimationFrame(frame);
  }

  function init(canvasEl) {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    initPools();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => { if (w > 0) mouseX = e.clientX / w; }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
      else if (mode !== 'off') start();
    });
    start();
  }

  global.LyraFX = {
    MODES: FX_MODES,
    init,
    getMode: () => mode,
    getIntensity: () => intensity,
    setMode: (next) => {
      mode = FX_MODES.some(m => m.id === next) ? next : 'off';
      localStorage.setItem('lyra_fx_mode', mode);
      start();
      return mode;
    },
    setIntensity: (lvl) => {
      intensity = ['soft', 'medium', 'vivid'].includes(lvl) ? lvl : 'medium';
      localStorage.setItem('lyra_fx_intensity', intensity);
      return intensity;
    },
  };
})(window);
