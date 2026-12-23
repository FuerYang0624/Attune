'use strict';
/**
 * Lyra (天琴) — Next-Gen 10-Mode Music-Reactive Global Visual FX Engine (v2.3.0)
 * 60fps pointer-events-none GPU-friendly canvas synced live to Web Audio FFT:
 *   1. piano_keys     : 56-Band Floating Holographic Piano Spectrum with Falling Peak Caps
 *   2. silk_wave      : Multi-Layer Liquid-Silk 64-Band Harmonic Ribbons
 *   3. radial_halo    : Bass-Reactive Orbital Spectrum Halo & Harmonic Rings
 *   4. nebula_warp    : 3D Starfield Warp Accelerating with Bass & Beat Pulses
 *   5. cyber_grid     : Perspective Synthwave Laser Grid & Frequency Skyline
 *   6. aurora_curtain : Flowing Northern Lights Curtains Rippling with Melody
 *   7. fireflies      : Audio-Reactive Warm Fireflies & Soft Constellation Threads
 *   8. winter_snow    : Multi-Depth Crystalline Solstice Snowfall
 *   9. sakura_petals  : 3D Tumbling Spring Sakura Petals
 *  10. rain_ripples   : Diagonal Rain Streaks & Expanding Horizon Water Ripples
 */
(function (global) {
  const FX_MODES = [
    { id: 'off',            name: '关闭动效', desc: '极简静谧，极致省电' },
    { id: 'piano_keys',     name: '琴键声浪', desc: '悬浮立体琴键 · 随音跃动' },
    { id: 'silk_wave',      name: '全息丝带', desc: '多层频谱光波 · 柔滑流动' },
    { id: 'radial_halo',    name: '脉冲声环', desc: '黑胶光环频谱 · 鼓点扩散' },
    { id: 'nebula_warp',    name: '星海跃迁', desc: '3D 宇宙星尘 · 节拍加速' },
    { id: 'cyber_grid',     name: '赛博天际', desc: '霓虹透视网格 · 频谱山脉' },
    { id: 'aurora_curtain', name: '极光光幕', desc: '北欧流光幕布 · 旋律摇曳' },
    { id: 'fireflies',      name: '仲夏萤火', desc: '星尘萤火粒子 · 星座连线' },
    { id: 'winter_snow',    name: '节气飘雪', desc: '冬至细雪晶体 · 微风轻落' },
    { id: 'sakura_petals',  name: '暮春落樱', desc: '立体花瓣轻舞 · 柔光漫飘' },
    { id: 'rain_ripples',   name: '细雨涟漪', desc: '斜风细雨丝 · 水面轻涟' },
  ];

  let canvas = null;
  let ctx = null;
  const savedMode = localStorage.getItem('lyra_fx_mode') || 'off';
  const MIGRATE = {
    cosmic_ripple: 'radial_halo',
    cosmos_mist: 'radial_halo',
    quantum_cube: 'piano_keys',
    cyber_particles: 'fireflies',
    digital_wave: 'silk_wave',
    liquid_aurora: 'aurora_curtain',
  };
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
  const stars = [];
  const drops = [];
  const waterRings = [];
  const ripples = [];
  const pianoSmooth = new Float32Array(56);
  const pianoPeaks = new Float32Array(56);
  const haloSmooth = new Float32Array(64);

  function initPools() {
    flakes.length = 0;
    for (let i = 0; i < 84; i++) {
      const z = 0.25 + Math.random() * 0.95;
      flakes.push({
        x: Math.random() * (w || 1280), y: Math.random() * (h || 820),
        r: (1.1 + Math.random() * 2.5) * z, vy: (0.35 + Math.random() * 0.65) * z,
        vx: (Math.random() - 0.35) * 0.35 * z, sway: Math.random() * Math.PI * 2,
        swaySp: 0.012 + Math.random() * 0.016, z, crystal: i % 5 === 0,
      });
    }
    petals.length = 0;
    for (let i = 0; i < 44; i++) {
      const z = 0.4 + Math.random() * 0.85;
      petals.push({
        x: Math.random() * (w || 1280), y: Math.random() * (h || 820),
        rx: (3.2 + Math.random() * 3.8) * z, ry: (1.8 + Math.random() * 2.2) * z,
        vx: (0.35 + Math.random() * 0.5) * z, vy: (0.45 + Math.random() * 0.55) * z,
        rot: Math.random() * Math.PI * 2, rotSp: (Math.random() - 0.5) * 0.032,
        tumble: Math.random() * Math.PI * 2, z, tint: i % 3,
      });
    }
    fireflies.length = 0;
    for (let i = 0; i < 58; i++) {
      fireflies.push({
        x: Math.random() * (w || 1280), y: Math.random() * (h || 820),
        vx: (Math.random() - 0.5) * 0.42, vy: (Math.random() - 0.5) * 0.36 - 0.06,
        r: 1.5 + Math.random() * 2.7, ph: Math.random() * Math.PI * 2,
        sp: 0.018 + Math.random() * 0.025, warm: i % 3 !== 0,
      });
    }
    stars.length = 0;
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: 0.1 + Math.random() * 0.9,
        tint: i % 3,
      });
    }
    drops.length = 0;
    for (let i = 0; i < 72; i++) {
      drops.push({
        x: Math.random() * (w || 1280),
        y: Math.random() * (h || 820),
        len: 14 + Math.random() * 22,
        sp: 5.5 + Math.random() * 5.0,
        a: 0.16 + Math.random() * 0.28,
      });
    }
    waterRings.length = 0;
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
    const pol = document.documentElement.getAttribute('data-polarity');
    if (pol === 'light') return true;
    if (pol === 'dark') return false;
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
    if (intensity === 'vivid') return 1.38;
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
      smoothBass += (bass - smoothBass) * 0.22;
      smoothMid += (mid - smoothMid) * 0.18;
      smoothHigh += (high - smoothHigh) * 0.20;
      if (bass - prevBass > 0.065 && bass > 0.26) beatPulse = Math.min(1, beatPulse + 0.62);
      prevBass = bass;
    } else {
      const idle = 0.06 + 0.035 * Math.sin(t * 1.15);
      smoothBass += (idle - smoothBass) * 0.06;
      smoothMid += (idle * 0.8 - smoothMid) * 0.06;
      smoothHigh += (idle * 0.5 - smoothHigh) * 0.06;
      prevBass = smoothBass;
    }
    beatPulse *= 0.90;
  }

  /* 1. 56-Band Floating Piano Spectrum with Falling Peak Caps */
  function drawPianoKeys(gain, c1, c2, light) {
    const count = pianoSmooth.length;
    const sbW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')) || 212;
    const leftPad = document.body.classList.contains('immersive-active') ? 48 : (sbW + 18);
    const rightPad = 24;
    const usableW = Math.max(240, w - leftPad - rightPad);
    const gap = 5;
    const keyW = Math.max(4, (usableW - gap * (count - 1)) / count);
    const baseY = h - 96;

    for (let i = 0; i < count; i++) {
      let target = 0.04 + 0.025 * Math.sin(t * 2.2 + i * 0.35);
      if (freqData) {
        const binIdx = Math.min(freqData.length - 1, Math.floor((i / count) * freqData.length * 0.72));
        target = Math.max(target, freqData[binIdx] / 255);
      }
      pianoSmooth[i] += (target - pianoSmooth[i]) * 0.28;
      pianoPeaks[i] = Math.max(pianoSmooth[i], pianoPeaks[i] - 0.009);
      const v = pianoSmooth[i];
      const barH = Math.max(4, v * 102 * gain);
      const peakH = Math.max(barH + 4, pianoPeaks[i] * 102 * gain);
      const x = leftPad + i * (keyW + gap);
      const y = baseY - barH;
      const r = Math.min(keyW * 0.48, 4.5);

      const g = ctx.createLinearGradient(0, y, 0, baseY);
      const col = i % 2 === 0 ? c1 : c2;
      const topA = Math.min(0.76, (light ? 0.44 : 0.62) * (0.4 + v) * gain);
      g.addColorStop(0, `rgba(${col},${topA})`);
      g.addColorStop(1, `rgba(${col},${topA * 0.14})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, keyW, barH, [r, r, 1, 1]);
      ctx.fill();

      // Floating falling peak cap
      ctx.fillStyle = light ? `rgba(${col},${Math.min(0.85, topA * 1.3)})` : `rgba(255,255,255,${Math.min(0.85, (0.35 + v * 0.6) * gain)})`;
      ctx.beginPath();
      ctx.roundRect(x, baseY - peakH, keyW, 2.8, 2);
      ctx.fill();
    }
  }

  /* 2. Multi-Layer 64-Band Holographic Silk Wave */
  function drawSilkWave(gain, c1, c2, light) {
    const baseY = h - 104;
    const ribbons = [
      { col: c1, amp: 38, freq: 0.0036, sp: 1.25, ph: 0.0, a: light ? 0.34 : 0.48, lw: 2.2 },
      { col: c2, amp: 28, freq: 0.0052, sp: -1.45, ph: 1.9, a: light ? 0.28 : 0.40, lw: 1.8 },
      { col: c1, amp: 18, freq: 0.0074, sp: 1.85, ph: 3.6, a: light ? 0.22 : 0.30, lw: 1.3 },
    ];
    for (const rb of ribbons) {
      ctx.beginPath();
      const step = 14;
      for (let x = 0; x <= w + step; x += step) {
        const idx = freqData ? Math.floor((x / w) * freqData.length * 0.56) : 0;
        const spec = freqData ? freqData[idx] / 255 : 0;
        const env = Math.sin((x / w) * Math.PI);
        const y = baseY - (
          Math.sin(x * rb.freq + t * rb.sp + rb.ph) * rb.amp * (0.45 + smoothBass * 1.35)
          + spec * 46
        ) * env * gain;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${rb.col},${Math.min(0.75, rb.a * gain)})`;
      ctx.lineWidth = rb.lw;
      ctx.stroke();
    }
  }

  /* 3. Orbital Bass-Reactive Spectrum Halo & Beat Rings */
  function drawRadialHalo(gain, c1, c2, light) {
    const cx = w * 0.54;
    const cy = h * 0.50;
    const baseR = Math.min(w, h) * 0.21 + smoothBass * 28 * gain;
    const count = haloSmooth.length;
    for (let i = 0; i < count; i++) {
      let target = 0.05 + 0.03 * Math.sin(t * 2.0 + i * 0.28);
      if (freqData) {
        const bin = Math.floor((i / count) * freqData.length * 0.65);
        target = Math.max(target, freqData[bin] / 255);
      }
      haloSmooth[i] += (target - haloSmooth[i]) * 0.25;
      const ang = (i / count) * Math.PI * 2 + t * 0.16;
      const spike = haloSmooth[i] * 58 * gain;
      const x1 = cx + Math.cos(ang) * baseR;
      const y1 = cy + Math.sin(ang) * baseR;
      const x2 = cx + Math.cos(ang) * (baseR + spike);
      const y2 = cy + Math.sin(ang) * (baseR + spike);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = `rgba(${i % 2 === 0 ? c1 : c2},${Math.min(0.68, (light ? 0.30 : 0.44) * (0.35 + haloSmooth[i]) * gain)})`;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (beatPulse > 0.34 && (ripples.length === 0 || ripples[ripples.length - 1].r > baseR + 48)) {
      ripples.push({ r: baseR, maxR: Math.max(w, h) * 0.62, a: (light ? 0.28 : 0.38) * gain, alt: ripples.length % 2 === 0 });
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 2.2 + smoothBass * 4.2 * gain;
      rp.a *= 0.982;
      if (rp.r > rp.maxR || rp.a < 0.01) { ripples.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rp.alt ? c1 : c2},${Math.min(0.48, rp.a)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  /* 4. 3D Starfield Nebula Warp Accelerating with Bass */
  function drawNebulaWarp(gain, c1, c2, light) {
    const cx = w * 0.54;
    const cy = h * 0.48;
    const speed = (0.0045 + smoothBass * 0.024 + beatPulse * 0.014) * gain;
    for (const s of stars) {
      const prevZ = s.z;
      s.z -= speed;
      if (s.z <= 0.03) {
        s.x = (Math.random() - 0.5) * 2;
        s.y = (Math.random() - 0.5) * 2;
        s.z = 1.0;
        continue;
      }
      const px = cx + (s.x / prevZ) * w * 0.42;
      const py = cy + (s.y / prevZ) * h * 0.42;
      const nx = cx + (s.x / s.z) * w * 0.42;
      const ny = cy + (s.y / s.z) * h * 0.42;
      if (nx < -20 || nx > w + 20 || ny < -20 || ny > h + 20) { s.z = 1.0; continue; }
      const alpha = Math.min(0.75, (1 - s.z) * (light ? 0.45 : 0.68) * gain);
      const col = s.tint === 0 ? c1 : (s.tint === 1 ? c2 : (light ? '90,105,155' : '240,246,255'));
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = `rgba(${col},${alpha})`;
      ctx.lineWidth = Math.max(0.8, (1 - s.z) * 2.4);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /* 5. Synthwave Perspective Cyber Grid + Reactive Frequency Skyline */
  function drawCyberGrid(gain, c1, c2, light) {
    const horizon = h - 188;
    const bot = h - 88;
    const gridH = bot - horizon;
    if (gridH <= 20) return;

    // Perspective vertical lines
    const cols = 18;
    ctx.lineWidth = 1;
    for (let i = -cols; i <= cols; i++) {
      const xTop = w * 0.5 + i * (w / 26);
      const xBot = w * 0.5 + i * (w / 9);
      ctx.beginPath();
      ctx.moveTo(xTop, horizon);
      ctx.lineTo(xBot, bot);
      ctx.strokeStyle = `rgba(${c1},${Math.min(0.28, (light ? 0.16 : 0.22) * gain)})`;
      ctx.stroke();
    }
    // Scrolling horizontal depth lines
    const scroll = (t * (0.55 + smoothBass * 1.4)) % 1;
    for (let j = 0; j < 7; j++) {
      const frac = ((j + scroll) / 7);
      const y = horizon + Math.pow(frac, 1.7) * gridH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.strokeStyle = `rgba(${c2},${Math.min(0.32, frac * (light ? 0.22 : 0.28) * gain)})`;
      ctx.stroke();
    }
    // Audio-reactive neon frequency skyline along horizon
    ctx.beginPath();
    const pts = 64;
    for (let i = 0; i <= pts; i++) {
      const x = (i / pts) * w;
      const bin = freqData ? Math.floor((i / pts) * freqData.length * 0.6) : 0;
      const v = freqData ? freqData[bin] / 255 : (0.08 + 0.05 * Math.sin(t * 2 + i * 0.4));
      const env = Math.sin((i / pts) * Math.PI);
      const y = horizon - v * 68 * env * gain;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${c2},${Math.min(0.76, (light ? 0.45 : 0.65) * gain)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /* 6. Flowing Northern Lights Aurora Curtain */
  function drawAuroraCurtain(gain, c1, c2, light) {
    const bands = 4;
    for (let b = 0; b < bands; b++) {
      const yTop = h * (0.04 + b * 0.07);
      const bandH = h * (0.24 + smoothMid * 0.12 * gain);
      ctx.beginPath();
      for (let x = 0; x <= w + 24; x += 24) {
        const wave = Math.sin(x * 0.0032 + t * (0.55 + b * 0.15) + b * 1.7) * (28 + smoothBass * 42 * gain);
        const y = yTop + wave;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, yTop + bandH);
      ctx.lineTo(0, yTop + bandH);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, yTop - 30, 0, yTop + bandH);
      const col = b % 2 === 0 ? c1 : c2;
      const a = Math.min(0.24, (light ? 0.09 : 0.14) * (0.8 + smoothBass * 0.9) * gain);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.35, `rgba(${col},${a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  /* 7. Warm Summer Fireflies + Subtle Constellation Links */
  function drawFireflies(gain, c1, light) {
    const speed = 1 + smoothMid * 1.4 * gain;
    for (const f of fireflies) {
      f.ph += f.sp;
      f.x += (f.vx + Math.sin(f.ph * 0.7) * 0.24) * speed;
      f.y += (f.vy + Math.cos(f.ph * 0.5) * 0.20) * speed;
      if (f.y < -20) { f.y = h + 16; f.x = Math.random() * w; }
      if (f.y > h + 20) f.y = -16;
      if (f.x < -20) f.x = w + 16;
      if (f.x > w + 20) f.x = -16;

      const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(f.ph));
      const a = Math.min(0.74, (light ? 0.36 : 0.56) * glow * (0.85 + smoothHigh * 0.7) * gain);
      const col = f.warm ? (light ? '217,155,48' : '255,214,120') : c1;
      const rad = f.r * (2.2 + smoothBass * 1.5 * gain);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.4, `rgba(${col},${a * 0.35})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate constellation threads between nearby fireflies when music swells
    const maxDist = 115 + smoothBass * 45;
    for (let i = 0; i < fireflies.length; i++) {
      for (let j = i + 1; j < fireflies.length; j++) {
        const dx = fireflies[i].x - fireflies[j].x;
        const dy = fireflies[i].y - fireflies[j].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxDist * maxDist) {
          const a = (1 - Math.sqrt(d2) / maxDist) * (light ? 0.11 : 0.15) * gain;
          ctx.beginPath();
          ctx.moveTo(fireflies[i].x, fireflies[i].y);
          ctx.lineTo(fireflies[j].x, fireflies[j].y);
          ctx.strokeStyle = `rgba(${c1},${a})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }
    }
  }

  /* 8. Multi-Depth Crystalline Snowfall */
  function drawWinterSnow(gain, light) {
    const wind = Math.sin(t * 0.35) * 0.38 + (mouseX - 0.5) * 0.55;
    const boost = 1 + smoothBass * 0.7 * gain;
    for (const f of flakes) {
      f.sway += f.swaySp;
      f.x += (f.vx + wind * f.z + Math.sin(f.sway) * 0.35) * boost;
      f.y += f.vy * boost;
      if (f.y > h + 14) { f.y = -12; f.x = Math.random() * w; }
      if (f.x > w + 14) f.x = -12;
      if (f.x < -14) f.x = w + 12;

      const alpha = Math.min(0.78, (light ? 0.44 : 0.55) * f.z * gain);
      const col = light ? `rgba(128,162,216,${alpha})` : `rgba(235,244,255,${alpha})`;
      if (f.crystal && f.r > 2.1) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.sway * 0.4);
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.85;
        const arm = f.r * 1.65;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath(); ctx.moveTo(-arm, 0); ctx.lineTo(arm, 0); ctx.stroke();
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

  /* 9. 3D Tumbling Spring Sakura Petals */
  function drawSakuraPetals(gain, light) {
    const breeze = 0.32 + Math.sin(t * 0.4) * 0.28 + (mouseX - 0.5) * 0.45;
    const boost = 1 + smoothMid * 0.65 * gain;
    const tones = light ? ['244,143,177', '248,165,194', '252,190,208'] : ['255,182,208', '255,204,224', '248,160,196'];
    for (const p of petals) {
      p.tumble += 0.024; p.rot += p.rotSp;
      p.x += (p.vx + breeze * p.z + Math.sin(p.tumble) * 0.42) * boost;
      p.y += p.vy * boost;
      if (p.y > h + 18) { p.y = -16; p.x = Math.random() * w; }
      if (p.x > w + 18) p.x = -16;
      if (p.x < -18) p.x = w + 16;
      const scaleY = 0.45 + 0.55 * Math.abs(Math.cos(p.tumble));
      const alpha = Math.min(0.70, (light ? 0.54 : 0.50) * p.z * gain);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, scaleY);
      ctx.fillStyle = `rgba(${tones[p.tint]},${alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, -p.ry);
      ctx.bezierCurveTo(p.rx, -p.ry * 0.9, p.rx * 1.1, p.ry * 0.8, 0, p.ry);
      ctx.bezierCurveTo(-p.rx * 1.1, p.ry * 0.8, -p.rx, -p.ry * 0.9, 0, -p.ry);
      ctx.fill();
      ctx.restore();
    }
  }

  /* 10. Diagonal Rain Streaks & Horizon Water Ripples */
  function drawRainRipples(gain, c2, light) {
    const boost = 1 + smoothBass * 0.8 * gain;
    const floorY = h - 98;
    const col = light ? '100,148,210' : c2;
    ctx.lineWidth = 1.1;
    for (const d of drops) {
      d.x -= 1.2 * boost;
      d.y += d.sp * boost;
      if (d.y > floorY) {
        if (waterRings.length < 18 && Math.random() < 0.35) {
          waterRings.push({ x: d.x, y: floorY - Math.random() * 14, r: 2, maxR: 26 + smoothBass * 22, a: d.a * 1.4 });
        }
        d.y = -20; d.x = Math.random() * (w + 80);
      }
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3.2, d.y + d.len);
      ctx.strokeStyle = `rgba(${col},${Math.min(0.55, d.a * gain)})`;
      ctx.stroke();
    }
    for (let i = waterRings.length - 1; i >= 0; i--) {
      const wr = waterRings[i];
      wr.r += 0.85; wr.a *= 0.94;
      if (wr.r > wr.maxR || wr.a < 0.01) { waterRings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.ellipse(wr.x, wr.y, wr.r, wr.r * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${col},${wr.a * gain})`;
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
  }

  function frame() {
    if (!canvas || !ctx || mode === 'off') { rafId = 0; return; }
    if (document.hidden) { rafId = requestAnimationFrame(frame); return; }
    t += 0.016;
    sampleAudio();
    ctx.clearRect(0, 0, w, h);

    const [c1, c2] = getAccentRGB();
    const gain = gainFactor();
    const light = isLightMode();

    if (mode === 'piano_keys') drawPianoKeys(gain, c1, c2, light);
    else if (mode === 'silk_wave') drawSilkWave(gain, c1, c2, light);
    else if (mode === 'radial_halo') drawRadialHalo(gain, c1, c2, light);
    else if (mode === 'nebula_warp') drawNebulaWarp(gain, c1, c2, light);
    else if (mode === 'cyber_grid') drawCyberGrid(gain, c1, c2, light);
    else if (mode === 'aurora_curtain') drawAuroraCurtain(gain, c1, c2, light);
    else if (mode === 'fireflies') drawFireflies(gain, c1, light);
    else if (mode === 'winter_snow') drawWinterSnow(gain, light);
    else if (mode === 'sakura_petals') drawSakuraPetals(gain, light);
    else if (mode === 'rain_ripples') drawRainRipples(gain, c2, light);

    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!canvas) return;
    if (mode === 'off') {
      canvas.hidden = true;
      if (ctx) ctx.clearRect(0, 0, w, h);
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      return;
    }
    canvas.hidden = false;
    resize();
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  global.LyraFX = {
    MODES: FX_MODES,
    init(canvasEl) {
      canvas = canvasEl;
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      resize();
      initPools();
      window.addEventListener('resize', () => { resize(); if (mode !== 'off') initPools(); });
      window.addEventListener('mousemove', (e) => { mouseX = e.clientX / Math.max(1, window.innerWidth); }, { passive: true });
      startLoop();
    },
    setMode(newMode) {
      mode = FX_MODES.some(m => m.id === newMode) ? newMode : 'off';
      localStorage.setItem('lyra_fx_mode', mode);
      initPools();
      startLoop();
      return mode;
    },
    setIntensity(lvl) {
      intensity = ['soft', 'medium', 'vivid'].includes(lvl) ? lvl : 'medium';
      localStorage.setItem('lyra_fx_intensity', intensity);
      return intensity;
    },
    getMode: () => mode,
    getIntensity: () => intensity,
  };
})(window);
