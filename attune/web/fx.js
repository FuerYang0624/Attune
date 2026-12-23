'use strict';
/**
 * Attune (知音) — 15-Mode Music-Reactive Global Visual FX Engine (v2.4.0)
 * 60fps pointer-events-none GPU-friendly canvas synced live to Web Audio FFT:
 *   1. ink_ripples    : Signature "高山流水" Sumi-e Ink Ripples & Misty Mountain Waves
 *   2. prism_ribbons  : Apple Siri / Sequoia Translucent Prism Harmonic Ribbons
 *   3. mesh_lava      : Stripe / Apple Fluid Mesh Liquid Color Orbs
 *   4. constellation  : Interactive Geometric Starfield Constellation Network (cursor + beat!)
 *   5. lantern_embers : Floating Twilight Sky Lanterns & Warm Rising Embers
 *   6. piano_keys     : 56-Band Floating Holographic Piano Spectrum with Falling Peak Caps
 *   7. silk_wave      : Multi-Layer Liquid-Silk 64-Band Harmonic Ribbons
 *   8. radial_halo    : Bass-Reactive Orbital Spectrum Halo & Harmonic Rings
 *   9. nebula_warp    : 3D Starfield Warp Accelerating with Bass & Beat Pulses
 *  10. cyber_grid     : Perspective Synthwave Laser Grid & Frequency Skyline
 *  11. aurora_curtain : Flowing Northern Lights Curtains Rippling with Melody
 *  12. fireflies      : Audio-Reactive Warm Fireflies & Soft Constellation Threads
 *  13. winter_snow    : Multi-Depth Crystalline Solstice Snowfall
 *  14. sakura_petals  : 3D Tumbling Spring Sakura Petals
 *  15. rain_ripples   : Diagonal Rain Streaks & Expanding Horizon Water Ripples
 */
(function (global) {
  const FX_MODES = [
    { id: 'off',             name: '关闭动效', desc: '极简静谧，极致省电' },
    { id: 'fluid_silk',      name: '丝绸流体', desc: '旗舰光缎 · 苹果级柔和流体光波' },
    { id: 'starlight_orbit', name: '星轨光环', desc: '3D 奢华星盘 · 鎏金星轨随鼓轻震' },
    { id: 'sound_lotus',     name: '水墨声莲', desc: '东方意境 · 涟漪青莲随旋律绽放' },
    { id: 'ink_ripples',     name: '高山流水', desc: '知音专属 · 水墨远山与声波涟漪' },
    { id: 'prism_ribbons',   name: '棱镜音波', desc: '叠层流光丝带 · 随人声呼吸律动' },
    { id: 'mesh_lava',       name: '流体极光', desc: '液态渐变光球 · 丝滑氛围流动' },
    { id: 'constellation',   name: '知音星图', desc: '几何星轨粒子 · 鼠标互动与鼓点连线' },
    { id: 'lantern_embers',  name: '孔明暖灯', desc: '夜空暖光灯火 · 随旋律缓缓升腾' },
    { id: 'piano_keys',      name: '琴键声浪', desc: '悬浮立体琴键 · 随音跃动' },
    { id: 'silk_wave',       name: '全息丝带', desc: '多层频谱光波 · 柔滑流动' },
    { id: 'radial_halo',     name: '脉冲声环', desc: '黑胶光环频谱 · 鼓点扩散' },
    { id: 'nebula_warp',     name: '星海跃迁', desc: '3D 宇宙星尘 · 节拍加速' },
    { id: 'cyber_grid',      name: '霓虹星穹', desc: '氛围霓虹光雾 · 柔和地平频谱' },
    { id: 'aurora_curtain',  name: '极光光幕', desc: '北欧流光幕布 · 旋律摇曳' },
    { id: 'fireflies',       name: '仲夏萤火', desc: '星尘萤火粒子 · 星座连线' },
    { id: 'winter_snow',     name: '节气飘雪', desc: '冬至细雪晶体 · 微风轻落' },
    { id: 'sakura_petals',   name: '暮春落樱', desc: '立体花瓣轻舞 · 柔光漫飘' },
    { id: 'rain_ripples',    name: '细雨涟漪', desc: '斜风细雨丝 · 水面轻涟' },
  ];

  let canvas = null;
  let ctx = null;
  const savedMode = localStorage.getItem('attune_fx_mode') || localStorage.getItem('lyra_fx_mode') || 'off';
  const MIGRATE = {
    cosmic_ripple: 'radial_halo',
    cosmos_mist: 'radial_halo',
    quantum_cube: 'piano_keys',
    cyber_particles: 'fireflies',
    digital_wave: 'silk_wave',
    liquid_aurora: 'aurora_curtain',
  };
  let mode = FX_MODES.some(m => m.id === savedMode) ? savedMode : (MIGRATE[savedMode] || 'off');
  let intensity = localStorage.getItem('attune_fx_intensity') || localStorage.getItem('lyra_fx_intensity') || 'medium';
  let rafId = 0;
  let w = 0, h = 0, dpr = 1;
  let t = 0;
  let mouseX = 0.5, mouseY = 0.5;
  let freqData = null;
  let smoothBass = 0, smoothMid = 0, smoothHigh = 0, prevBass = 0, beatPulse = 0;

  const flakes = [];
  const petals = [];
  const fireflies = [];
  const stars = [];
  const drops = [];
  const waterRings = [];
  const ripples = [];
  const inkRings = [];
  const meshOrbs = [];
  const nodes = [];
  const lanterns = [];
  const pianoSmooth = new Float32Array(56);
  const pianoPeaks = new Float32Array(56);
  const haloSmooth = new Float32Array(64);

  function initPools() {
    const W = w || 1280, H = h || 820;
    flakes.length = 0;
    for (let i = 0; i < 84; i++) {
      const z = 0.25 + Math.random() * 0.95;
      flakes.push({
        x: Math.random() * W, y: Math.random() * H,
        r: (1.1 + Math.random() * 2.5) * z, vy: (0.35 + Math.random() * 0.65) * z,
        vx: (Math.random() - 0.35) * 0.35 * z, sway: Math.random() * Math.PI * 2,
        swaySp: 0.012 + Math.random() * 0.016, z, crystal: i % 5 === 0,
      });
    }
    petals.length = 0;
    for (let i = 0; i < 44; i++) {
      const z = 0.4 + Math.random() * 0.85;
      petals.push({
        x: Math.random() * W, y: Math.random() * H,
        rx: (3.2 + Math.random() * 3.8) * z, ry: (1.8 + Math.random() * 2.2) * z,
        vx: (0.35 + Math.random() * 0.5) * z, vy: (0.45 + Math.random() * 0.55) * z,
        rot: Math.random() * Math.PI * 2, rotSp: (Math.random() - 0.5) * 0.032,
        tumble: Math.random() * Math.PI * 2, z, tint: i % 3,
      });
    }
    fireflies.length = 0;
    for (let i = 0; i < 58; i++) {
      fireflies.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.42, vy: (Math.random() - 0.5) * 0.36 - 0.06,
        r: 1.5 + Math.random() * 2.7, ph: Math.random() * Math.PI * 2,
        sp: 0.018 + Math.random() * 0.025, warm: i % 3 !== 0,
      });
    }
    stars.length = 0;
    for (let i = 0; i < 120; i++) {
      stars.push({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: 0.1 + Math.random() * 0.9, tint: i % 3 });
    }
    drops.length = 0;
    for (let i = 0; i < 72; i++) {
      drops.push({ x: Math.random() * W, y: Math.random() * H, len: 14 + Math.random() * 22, sp: 5.5 + Math.random() * 5.0, a: 0.16 + Math.random() * 0.28 });
    }
    meshOrbs.length = 0;
    for (let i = 0; i < 6; i++) {
      meshOrbs.push({
        bx: 0.15 + (i / 5) * 0.72, by: 0.22 + (i % 3) * 0.28,
        rx: 0.14 + Math.random() * 0.12, ry: 0.12 + Math.random() * 0.12,
        sp: 0.22 + i * 0.07, ph: i * 1.15, rad: 180 + (i % 3) * 75, alt: i % 2,
      });
    }
    nodes.length = 0;
    for (let i = 0; i < 68; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.48, vy: (Math.random() - 0.5) * 0.42,
        r: 1.4 + Math.random() * 2.0, ph: Math.random() * Math.PI * 2,
      });
    }
    lanterns.length = 0;
    for (let i = 0; i < 28; i++) {
      const z = 0.4 + Math.random() * 0.9;
      lanterns.push({
        x: Math.random() * W, y: Math.random() * H,
        vy: -(0.22 + Math.random() * 0.36) * z,
        sway: Math.random() * Math.PI * 2,
        w: (8 + Math.random() * 10) * z, h: (11 + Math.random() * 13) * z,
        z, ph: Math.random() * Math.PI * 2,
      });
    }
    waterRings.length = 0;
    ripples.length = 0;
    inkRings.length = 0;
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
      (cs.getPropertyValue('--cover-rgb2') || '94,234,212').trim(),
    ];
  }

  function gainFactor() {
    if (intensity === 'soft') return 0.62;
    if (intensity === 'vivid') return 1.38;
    return 1.0;
  }

  function sampleAudio() {
    const an = global.__attuneAnalyser || global.__lyraAnalyser;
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

  /* NEW 1. Signature "高山流水" — Sumi-e Misty Mountain Silhouettes + Expanding Ink Ripples */
  function drawInkRipples(gain, c1, c2, light) {
    const baseY = h - 94;
    // Two gentle layered misty ink-mountain waves across the bottom horizon
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      const amp = (layer === 0 ? 44 : 28) * (0.7 + smoothBass * 1.1) * gain;
      const freq = layer === 0 ? 0.0024 : 0.0038;
      const yOff = baseY - (layer === 0 ? 42 : 16);
      for (let x = 0; x <= w + 18; x += 18) {
        const bin = freqData ? Math.floor((x / w) * freqData.length * 0.45) : 0;
        const spec = freqData ? (freqData[bin] / 255) * 26 * gain : 0;
        const y = yOff - Math.sin(x * freq + t * (0.28 + layer * 0.15) + layer * 2.1) * amp
          - Math.cos(x * freq * 2.1 - t * 0.2) * (amp * 0.35) - spec * Math.sin((x / w) * Math.PI);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, yOff - 70, 0, h);
      const col = layer === 0 ? c1 : c2;
      const a = Math.min(0.22, (light ? 0.10 : 0.14) * gain);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    // Concentric calligraphic ink water ripples expanding smoothly on bass beats or gently on timer
    if ((beatPulse > 0.38 || Math.random() < 0.026) && inkRings.length < 14) {
      inkRings.push({
        x: w * (0.20 + Math.random() * 0.65),
        y: h * (0.25 + Math.random() * 0.56),
        r: 10, maxR: 110 + Math.random() * 140 + smoothBass * 90,
        a: Math.min(0.42, (light ? 0.26 : 0.34) * gain),
        col: inkRings.length % 2 === 0 ? c1 : c2,
      });
    }
    for (let i = inkRings.length - 1; i >= 0; i--) {
      const rg = inkRings[i];
      rg.r += 1.05 + smoothMid * 1.4 * gain;
      rg.a *= 0.985;
      if (rg.r >= rg.maxR || rg.a < 0.008) { inkRings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.42, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rg.col},${rg.a})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (rg.r > 26) {
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, rg.r * 0.66, rg.r * 0.27, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rg.col},${rg.a * 0.55})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
  }

  /* NEW 2. Apple Siri / Sequoia Prism Harmonic Ribbons */
  function drawPrismRibbons(gain, c1, c2, light) {
    const cy = h - 106;
    const cols = [c1, c2, '168,85,247', '56,189,248'];
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(0, cy);
      for (let x = 0; x <= w + 12; x += 12) {
        const nx = x / w;
        const env = Math.pow(Math.sin(nx * Math.PI), 1.6);
        const bin = freqData ? Math.floor(nx * freqData.length * 0.55) : 0;
        const spec = freqData ? freqData[bin] / 255 : 0.14;
        const amp = (24 + smoothBass * 54 + spec * 48) * gain * env;
        const y = cy - Math.sin(nx * (6 + k * 2.1) + t * (1.4 + k * 0.35) + k * 1.4) * amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, cy);
      ctx.closePath();
      const a = Math.min(0.24, (light ? 0.11 : 0.15) * gain);
      ctx.fillStyle = `rgba(${cols[k]},${a})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${cols[k]},${Math.min(0.65, a * 3.1)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* NEW 3. Stripe / Apple Fluid Mesh Liquid Orbs */
  function drawMeshLava(gain, c1, c2, light) {
    const palette = [c1, c2, '129,140,248', '45,212,191'];
    for (let i = 0; i < meshOrbs.length; i++) {
      const o = meshOrbs[i];
      const cx = (o.bx + Math.sin(t * o.sp + o.ph) * o.rx) * w;
      const cy = (o.by + Math.cos(t * o.sp * 0.8 + o.ph) * o.ry) * h;
      const rad = o.rad * (0.9 + smoothBass * 0.45 * gain);
      const col = palette[i % palette.length];
      const a = Math.min(0.22, (light ? 0.10 : 0.13) * gain);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.55, `rgba(${col},${a * 0.35})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* NEW 4. Interactive Geometric Constellation Network (Cursor + Beat Reactive!) */
  function drawConstellation(gain, c1, c2, light) {
    const mx = mouseX * w, my = mouseY * h;
    const speed = 1 + smoothMid * 1.5 * gain;
    const maxDist = 128 + smoothBass * 38 * gain;
    for (const p of nodes) {
      p.ph += 0.025;
      p.x += p.vx * speed;
      p.y += p.vy * speed;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const mdx = p.x - mx, mdy = p.y - my;
      const md = Math.hypot(mdx, mdy);
      if (md < 140 && md > 1) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mx, my);
        ctx.strokeStyle = `rgba(${c2},${(1 - md / 140) * (light ? 0.22 : 0.34) * gain})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.9 + beatPulse * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${c1},${Math.min(0.75, (light ? 0.38 : 0.56) * (0.65 + 0.35 * Math.sin(p.ph)) * gain)})`;
      ctx.fill();
    }
    ctx.lineWidth = 0.75;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
        const d = Math.hypot(dx, dy);
        if (d < maxDist) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(${c1},${(1 - d / maxDist) * (light ? 0.14 : 0.22) * gain})`;
          ctx.stroke();
        }
      }
    }
  }

  /* NEW 5. Warm Floating Twilight Sky Lanterns & Rising Embers */
  function drawLanternEmbers(gain, light) {
    const speed = 1 + smoothMid * 1.1 * gain;
    for (const l of lanterns) {
      l.ph += 0.024;
      l.y += l.vy * speed;
      l.x += Math.sin(l.sway + t * 0.6) * 0.32 * l.z;
      if (l.y < -40) { l.y = h + 30; l.x = Math.random() * w; }
      const flicker = 0.75 + 0.25 * Math.sin(l.ph) + smoothHigh * 0.35;
      const a = Math.min(0.72, (light ? 0.34 : 0.52) * flicker * gain);
      const glowR = l.h * 2.2;
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, glowR);
      g.addColorStop(0, `rgba(255,214,130,${a * 0.72})`);
      g.addColorStop(0.5, `rgba(251,146,60,${a * 0.22})`);
      g.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,232,175,${a})`;
      ctx.beginPath();
      ctx.roundRect(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h, [l.w * 0.42, l.w * 0.42, l.w * 0.2, l.w * 0.2]);
      ctx.fill();
    }
  }

  /* 6. 56-Band Floating Piano Spectrum with Falling Peak Caps */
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

      ctx.fillStyle = light ? `rgba(${col},${Math.min(0.85, topA * 1.3)})` : `rgba(255,255,255,${Math.min(0.85, (0.35 + v * 0.6) * gain)})`;
      ctx.beginPath();
      ctx.roundRect(x, baseY - peakH, keyW, 2.8, 2);
      ctx.fill();
    }
  }

  /* 7. Multi-Layer 64-Band Holographic Silk Wave */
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

  /* 8. Orbital Bass-Reactive Spectrum Halo & Beat Rings */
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
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
      ctx.lineTo(cx + Math.cos(ang) * (baseR + spike), cy + Math.sin(ang) * (baseR + spike));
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

  /* 9. 3D Starfield Nebula Warp */
  function drawNebulaWarp(gain, c1, c2, light) {
    const cx = w * 0.54, cy = h * 0.48;
    const speed = (0.0045 + smoothBass * 0.024 + beatPulse * 0.014) * gain;
    for (const s of stars) {
      const prevZ = s.z;
      s.z -= speed;
      if (s.z <= 0.03) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1.0; continue; }
      const px = cx + (s.x / prevZ) * w * 0.42, py = cy + (s.y / prevZ) * h * 0.42;
      const nx = cx + (s.x / s.z) * w * 0.42, ny = cy + (s.y / s.z) * h * 0.42;
      if (nx < -20 || nx > w + 20 || ny < -20 || ny > h + 20) { s.z = 1.0; continue; }
      const alpha = Math.min(0.75, (1 - s.z) * (light ? 0.45 : 0.68) * gain);
      const col = s.tint === 0 ? c1 : (s.tint === 1 ? c2 : (light ? '90,105,155' : '240,246,255'));
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(nx, ny);
      ctx.strokeStyle = `rgba(${col},${alpha})`;
      ctx.lineWidth = Math.max(0.8, (1 - s.z) * 2.4);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  /* 10. Atmospheric Neon Horizon Mist & Soft Spectrum Skyline (Upgraded Luxury Look!) */
  function drawCyberGrid(gain, c1, c2, light) {
    const horizon = h - 150, bot = h - 72;
    const haze = ctx.createLinearGradient(0, horizon - 110, 0, bot);
    const ha = Math.min(0.24, (light ? 0.11 : 0.18) * (0.85 + smoothBass * 0.7) * gain);
    haze.addColorStop(0, 'rgba(0,0,0,0)');
    haze.addColorStop(0.55, `rgba(${c1},${ha})`);
    haze.addColorStop(0.82, `rgba(${c2},${ha * 0.85})`);
    haze.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 110, w, bot - horizon + 110);

    // Soft glowing frequency waves instead of sharp cheap grid lines
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      const base = horizon + layer * 22;
      for (let i = 0; i <= 72; i++) {
        const frac = i / 72;
        const x = frac * w;
        const bin = freqData ? Math.floor(frac * freqData.length * 0.52) : 0;
        const spec = freqData ? freqData[bin] / 255 : (0.08 + 0.06 * Math.sin(t * 1.4 + i * 0.25 + layer));
        const env = Math.sin(frac * Math.PI);
        const y = base - (spec * (54 - layer * 16) + Math.sin(frac * 7 + t * (1.1 - layer * 0.35)) * 10) * env * gain;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, bot); ctx.lineTo(0, bot); ctx.closePath();
      const fg = ctx.createLinearGradient(0, horizon - 60, 0, bot);
      const col = layer === 0 ? c1 : c2;
      fg.addColorStop(0, `rgba(${col},${Math.min(0.28, (light ? 0.14 : 0.22) * gain)})`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = `rgba(${col},${Math.min(0.55, (light ? 0.28 : 0.44) * gain)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  /* 16. Flagship Fluid Silk (Apple-Music-Inspired Translucent Luminous Ribbons) */
  function drawFluidSilk(gain, c1, c2, light) {
    ctx.save();
    ctx.globalCompositeOperation = light ? 'source-over' : 'screen';
    const bands = [
      { yFrac: 0.26, amp: 58, freq: 0.0022, sp: 0.48, ph: 0.0, col: c1, hFrac: 0.24 },
      { yFrac: 0.50, amp: 68, freq: 0.0018, sp: -0.38, ph: 2.1, col: c2, hFrac: 0.26 },
      { yFrac: 0.74, amp: 48, freq: 0.0026, sp: 0.56, ph: 4.0, col: c1, hFrac: 0.22 },
    ];
    for (const b of bands) {
      const cy = h * b.yFrac;
      const thick = h * b.hFrac * (0.88 + smoothBass * 0.35 * gain);
      ctx.beginPath();
      for (let x = 0; x <= w + 28; x += 28) {
        const y = cy + Math.sin(x * b.freq + t * b.sp + b.ph) * (b.amp + smoothMid * 36 * gain)
                     + Math.cos(x * b.freq * 1.9 - t * b.sp * 0.7) * 18;
        if (x === 0) ctx.moveTo(x, y - thick * 0.5); else ctx.lineTo(x, y - thick * 0.5);
      }
      for (let x = w + 28; x >= 0; x -= 28) {
        const y = cy + Math.sin(x * b.freq + t * b.sp + b.ph + 0.55) * (b.amp + smoothBass * 42 * gain);
        ctx.lineTo(x, y + thick * 0.5);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, cy - thick, w, cy + thick);
      const a = Math.min(0.24, (light ? 0.10 : 0.16) * (0.82 + smoothBass * 0.65) * gain);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.28, `rgba(${b.col},${a})`);
      g.addColorStop(0.72, `rgba(${b.col === c1 ? c2 : c1},${a * 0.88})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  /* 17. Starlight Orbit (3D Tilted Luxury Celestial Astrolabe Rings + Stardust) */
  function drawStarlightOrbit(gain, c1, c2, light) {
    const cx = w * 0.52, cy = h * 0.50;
    const minD = Math.min(w, h);
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const rx = minD * (0.24 + k * 0.11) * (1 + smoothBass * 0.08 * gain);
      const ry = rx * (0.36 + k * 0.08);
      const tilt = -0.32 + k * 0.24 + Math.sin(t * 0.22 + k) * 0.06;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      const col = k === 1 ? '245,208,122' : (k === 0 ? c1 : c2);
      ctx.strokeStyle = `rgba(${col},${Math.min(0.45, (light ? 0.20 : 0.30) * gain)})`;
      ctx.lineWidth = k === 1 ? 1.5 : 1.1;
      ctx.stroke();

      // Orbiting luminous pearl stars along each ring
      const dots = 4 + k * 2;
      for (let d = 0; d < dots; d++) {
        const ang = t * (0.28 - k * 0.07) * (k % 2 === 0 ? 1 : -1) + (d / dots) * Math.PI * 2;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * ry;
        const r = (2.2 + beatPulse * 2.5) * gain;
        const sg = ctx.createRadialGradient(px, py, 0, px, py, r * 4.2);
        sg.addColorStop(0, `rgba(255,255,255,${Math.min(0.95, 0.72 * gain)})`);
        sg.addColorStop(0.35, `rgba(${col},${Math.min(0.65, 0.45 * gain)})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, r * 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* 18. Sound Lotus (Poetic Ink-Wash Blooming Lotus & Water Caustics) */
  function drawSoundLotus(gain, c1, c2, light) {
    const cx = w * 0.52, cy = h * 0.54;
    const baseR = Math.min(w, h) * 0.16 * (1 + smoothBass * 0.22 * gain);
    ctx.save();
    ctx.translate(cx, cy);
    for (let ring = 0; ring < 2; ring++) {
      const petalsN = ring === 0 ? 10 : 14;
      const rLen = baseR * (ring === 0 ? 1.05 : 1.52);
      const rot0 = t * (ring === 0 ? 0.14 : -0.10);
      const col = ring === 0 ? c1 : c2;
      for (let i = 0; i < petalsN; i++) {
        const a = rot0 + (i / petalsN) * Math.PI * 2;
        const bin = freqData ? Math.floor((i / petalsN) * freqData.length * 0.45) : 0;
        const spec = freqData ? freqData[bin] / 255 : (0.15 + 0.08 * Math.sin(t * 1.5 + i));
        const len = rLen * (0.85 + spec * 0.36 * gain);
        const wid = len * 0.24;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(wid, -len * 0.55, 0, -len);
        ctx.quadraticCurveTo(-wid, -len * 0.55, 0, 0);
        ctx.fillStyle = `rgba(${col},${Math.min(0.18, (light ? 0.07 : 0.11) * gain)})`;
        ctx.strokeStyle = `rgba(${col},${Math.min(0.42, (light ? 0.18 : 0.28) * gain)})`;
        ctx.lineWidth = 1.1;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* 11. Realistic Volumetric Aurora Curtain (Soft Layered Silk Veils) */
  function drawAuroraCurtain(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    for (let b = 0; b < 5; b++) {
      const yTop = h * (0.02 + b * 0.065);
      const bandH = h * (0.28 + smoothMid * 0.14 * gain);
      ctx.beginPath();
      for (let x = 0; x <= w + 20; x += 20) {
        const wave = Math.sin(x * (0.0026 + b * 0.0004) + t * (0.42 + b * 0.12) + b * 1.6) * (30 + smoothBass * 46 * gain)
                   + Math.cos(x * 0.0055 - t * 0.28 + b) * 14;
        if (x === 0) ctx.moveTo(x, yTop + wave); else ctx.lineTo(x, yTop + wave);
      }
      ctx.lineTo(w, yTop + bandH); ctx.lineTo(0, yTop + bandH); ctx.closePath();
      const g = ctx.createLinearGradient(0, yTop - 24, 0, yTop + bandH);
      const col = b % 3 === 0 ? c1 : (b % 3 === 1 ? c2 : '96,165,250');
      const a = Math.min(0.28, (light ? 0.10 : 0.16) * (0.85 + smoothBass * 0.85) * gain);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.24, `rgba(${col},${a})`);
      g.addColorStop(0.62, `rgba(${col},${a * 0.42})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  /* 12. Realistic Volumetric Fireflies + Delicate Luminous Halo */
  function drawFireflies(gain, c1, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const speed = 1 + smoothMid * 1.3 * gain;
    for (const f of fireflies) {
      f.ph += f.sp;
      f.x += (f.vx + Math.sin(f.ph * 0.7) * 0.24) * speed;
      f.y += (f.vy + Math.cos(f.ph * 0.5) * 0.20) * speed;
      if (f.y < -20) { f.y = h + 16; f.x = Math.random() * w; }
      if (f.y > h + 20) f.y = -16;
      if (f.x < -20) f.x = w + 16;
      if (f.x > w + 20) f.x = -16;
      const glow = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(f.ph));
      const a = Math.min(0.82, (light ? 0.38 : 0.64) * glow * (0.85 + smoothHigh * 0.7) * gain);
      const col = f.warm ? (light ? '217,155,48' : '255,216,125') : c1;
      const rad = f.r * (3.2 + smoothBass * 1.8 * gain);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, `rgba(255,252,240,${Math.min(0.95, a * 1.2)})`);
      g.addColorStop(0.28, `rgba(${col},${a * 0.75})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* 13. Cinema Depth-of-Field Bokeh Snowfall (Soft Glowing Snowflakes, Never Flat Dots!) */
  function drawWinterSnow(gain, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const wind = (mouseX - 0.5) * 0.9 + Math.sin(t * 0.35) * 0.38;
    for (const s of flakes) {
      s.sway += s.swaySp;
      s.x += (s.vx + Math.sin(s.sway) * 0.45 + wind * s.z) * (0.85 + smoothMid * 0.45);
      s.y += s.vy * (0.88 + smoothBass * 0.5);
      if (s.y > h + 16) { s.y = -16; s.x = Math.random() * w; }
      if (s.x > w + 16) s.x = -16;
      if (s.x < -16) s.x = w + 16;
      const a = Math.min(0.78, (light ? 0.34 : 0.62) * (0.35 + s.z * 0.65) * gain);
      const col = light ? '115,152,215' : '236,246,255';
      const bokehR = s.r * (s.z > 0.88 ? 2.8 : 1.9);
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, bokehR);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.45, `rgba(${col},${a * 0.45})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, bokehR, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* 14. Realistic 3D Translucent Sakura Petals (Organic Notched Silhouette + Soft Specular) */
  function drawSakuraPetals(gain, light) {
    const wind = (mouseX - 0.5) * 0.95 + Math.sin(t * 0.4) * 0.45;
    const cols = light ? ['238,132,164', '246,162,188', '224,108,146'] : ['255,190,210', '255,214,230', '248,162,190'];
    for (const p of petals) {
      p.rot += p.rotSp; p.tumble += 0.025;
      p.x += (p.vx + wind * p.z) * (0.85 + smoothMid * 0.65);
      p.y += p.vy * (0.85 + smoothBass * 0.55);
      if (p.y > h + 22) { p.y = -18; p.x = Math.random() * w; }
      if (p.x > w + 22) p.x = -18;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.scale(1, Math.max(0.32, Math.abs(Math.cos(p.tumble))));
      const a = Math.min(0.78, (light ? 0.48 : 0.64) * p.z * gain);
      const pg = ctx.createRadialGradient(-p.rx * 0.2, -p.ry * 0.2, 0.5, 0, 0, p.rx * 1.4);
      pg.addColorStop(0, `rgba(255,244,248,${a})`);
      pg.addColorStop(0.55, `rgba(${cols[p.tint]},${a * 0.88})`);
      pg.addColorStop(1, `rgba(${cols[p.tint]},${a * 0.22})`);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, -p.ry);
      ctx.bezierCurveTo(p.rx * 1.15, -p.ry * 1.25, p.rx * 1.2, p.ry * 0.85, 0, p.ry);
      ctx.bezierCurveTo(-p.rx * 1.2, p.ry * 0.85, -p.rx * 1.15, -p.ry * 1.25, 0, -p.ry);
      ctx.fill();
      ctx.restore();
    }
  }

  /* 15. Rain Ripples */
  function drawRainRipples(gain, c1, light) {
    const col = light ? '86,126,188' : '196,222,255';
    ctx.lineCap = 'round';
    for (const d of drops) {
      d.x -= 1.3;
      d.y += d.sp * (0.9 + smoothBass * 0.6);
      if (d.y > h - 82) {
        if (Math.random() < 0.28 && waterRings.length < 22) {
          waterRings.push({ x: d.x, y: h - 86 - Math.random() * 14, r: 2, maxR: 26 + Math.random() * 34, a: 0.34 * gain });
        }
        d.y = -d.len; d.x = Math.random() * (w + 160);
      }
      ctx.beginPath();
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3.6, d.y + d.len);
      ctx.strokeStyle = `rgba(${col},${Math.min(0.45, d.a * gain)})`;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    for (let i = waterRings.length - 1; i >= 0; i--) {
      const r = waterRings[i];
      r.r += 0.9; r.a *= 0.95;
      if (r.r > r.maxR || r.a < 0.01) { waterRings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${c1},${r.a})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  function frame() {
    if (!ctx || mode === 'off') { rafId = 0; return; }
    t += 0.016;
    sampleAudio();
    ctx.clearRect(0, 0, w, h);
    const gain = gainFactor();
    const [c1, c2] = getAccentRGB();
    const light = isLightMode();

    switch (mode) {
      case 'fluid_silk':      drawFluidSilk(gain, c1, c2, light); break;
      case 'starlight_orbit': drawStarlightOrbit(gain, c1, c2, light); break;
      case 'sound_lotus':     drawSoundLotus(gain, c1, c2, light); break;
      case 'ink_ripples':     drawInkRipples(gain, c1, c2, light); break;
      case 'prism_ribbons':  drawPrismRibbons(gain, c1, c2, light); break;
      case 'mesh_lava':      drawMeshLava(gain, c1, c2, light); break;
      case 'constellation':  drawConstellation(gain, c1, c2, light); break;
      case 'lantern_embers': drawLanternEmbers(gain, light); break;
      case 'piano_keys':     drawPianoKeys(gain, c1, c2, light); break;
      case 'silk_wave':      drawSilkWave(gain, c1, c2, light); break;
      case 'radial_halo':    drawRadialHalo(gain, c1, c2, light); break;
      case 'nebula_warp':    drawNebulaWarp(gain, c1, c2, light); break;
      case 'cyber_grid':     drawCyberGrid(gain, c1, c2, light); break;
      case 'aurora_curtain': drawAuroraCurtain(gain, c1, c2, light); break;
      case 'fireflies':      drawFireflies(gain, c1, light); break;
      case 'winter_snow':    drawWinterSnow(gain, light); break;
      case 'sakura_petals':  drawSakuraPetals(gain, light); break;
      case 'rain_ripples':   drawRainRipples(gain, c1, light); break;
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!canvas) {
      canvas = document.getElementById('fxCanvas');
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      resize();
      initPools();
      window.addEventListener('resize', () => { resize(); initPools(); });
      window.addEventListener('mousemove', (e) => {
        if (w > 0) mouseX = e.clientX / w;
        if (h > 0) mouseY = e.clientY / h;
      }, { passive: true });
    }
    if (mode === 'off') {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (ctx) ctx.clearRect(0, 0, w, h);
      canvas.style.opacity = '0';
      canvas.style.display = 'none';
      canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    canvas.style.display = 'block';
    canvas.style.opacity = '1';
    if (!w || !h) { resize(); initPools(); }
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  const api = {
    MODES: FX_MODES,
    init: start,
    getMode: () => mode,
    getIntensity: () => intensity,
    setMode: (next) => {
      mode = FX_MODES.some(m => m.id === next) ? next : 'off';
      localStorage.setItem('attune_fx_mode', mode);
      start();
    },
    setIntensity: (next) => {
      intensity = ['soft', 'medium', 'vivid'].includes(next) ? next : 'medium';
      localStorage.setItem('attune_fx_intensity', intensity);
    },
  };
  global.AttuneFX = api;
  global.LyraFX = api;
})(window);
