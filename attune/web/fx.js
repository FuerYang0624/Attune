'use strict';
/**
 * Attune (知音) — 28-Mode Sci-Fi Rhythmic & Full-Screen Music-Reactive FX Engine (v3.4.0)
 * 60fps GPU-friendly canvas synced live to Web Audio 512-FFT + Time-Domain Waveform + Adaptive Onset Beat Physics:
 *   Featured Full-Screen Concert & Poetic Choreography Modes (stage: true):
 *     1. symphony_stage  : 万象声场 — Panoramic Mirrored Dual-Wing 72-Band Ribbons, Oscilloscope & Bass Shockwaves
 *     2. dancing_aurora  : 极光舞绸 — Full-Viewport 100vh Volumetric Silk Curtains Swaying & Flaring with Music
 *     3. shanshui_wave   : 千里音卷 — 5-Layer Panoramic Shan-Shui Peaks, 7 Vibrating Guqin Strings & Acoustic River
 *     4. vortex_galaxy   : 星漩音洞 — 3D Tilted Spiral Galaxy & Waveform Singularity Pulsing on Drum Kicks
 *     5. cyber_equalizer : 全息舞台 — Concert Volumetric Stage Spotlights & Mirrored Neon Horizon Waves
 *     6. bloom_mandala   : 声波曼陀罗 — Full-Screen Sacred Geometry Harmonic Petals & Lissajous Sound Curves
 *   Plus 18 Upgraded Signature Atmospheric & Ambient Modes!
 */
(function (global) {
  const FX_MODES = [
    { id: 'off',             name: '关闭动效',   desc: '极简静谧，专注纯净阅读', stage: false, scifi: false },
    { id: 'quantum_pulse',   name: '量子声纹',   desc: '科幻精密 · 双轨干涉声波与脉冲微星', stage: false, scifi: true },
    { id: 'halo_hud',        name: '星舰声环',   desc: '科幻星盘 · 全息刻度声环随鼓律动', stage: false, scifi: true },
    { id: 'edge_aurora',     name: '灵动边缘',   desc: '零遮挡阅读 · 屏幕四边流光呼吸框', stage: false, scifi: true },
    { id: 'matrix_wave',     name: '深空矩阵',   desc: '科幻声场 · 3D 粒子点阵波浪地平线', stage: false, scifi: true },
    { id: 'symphony_stage',  name: '万象声场',   desc: '全屏舞台 · 双翼全息音浪与鼓点震波', stage: true, scifi: false },
    { id: 'dancing_aurora',  name: '极光舞绸',   desc: '全屏舞动 · 漫天流光绸带随旋律摇曳', stage: true, scifi: false },
    { id: 'shanshui_wave',   name: '千里音卷',   desc: '全屏山水 · 七弦古琴共振与千里江山', stage: true, scifi: false },
    { id: 'vortex_galaxy',   name: '星漩音洞',   desc: '全屏星河 · 3D 螺旋星系随重低音爆发', stage: true, scifi: false },
    { id: 'cyber_equalizer', name: '全息舞台',   desc: '全屏演出 · 舞台追光灯束与镜像声浪', stage: true, scifi: false },
    { id: 'bloom_mandala',   name: '声波曼陀罗', desc: '全屏绽放 · 几何声波花瓣随和弦旋转', stage: true, scifi: false },
    { id: 'fluid_silk',      name: '丝绸流体',   desc: '旗舰光缎 · 苹果级柔和流体光波', stage: false, scifi: false },
    { id: 'starlight_orbit', name: '星轨光环',   desc: '3D 奢华星盘 · 鎏金星轨随鼓轻震', stage: false, scifi: false },
    { id: 'sound_lotus',     name: '水墨声莲',   desc: '东方意境 · 涟漪青莲随旋律绽放', stage: false, scifi: false },
    { id: 'ink_ripples',     name: '高山流水',   desc: '知音专属 · 水墨远山与声波涟漪', stage: false, scifi: false },
    { id: 'prism_ribbons',   name: '棱镜音波',   desc: '叠层流光丝带 · 随人声呼吸律动', stage: false, scifi: false },
    { id: 'mesh_lava',       name: '流体极光',   desc: '液态渐变光球 · 丝滑氛围流动', stage: false, scifi: false },
    { id: 'constellation',   name: '知音星图',   desc: '几何星轨粒子 · 鼠标互动与鼓点连线', stage: false, scifi: false },
    { id: 'lantern_embers',  name: '孔明暖灯',   desc: '夜空暖光灯火 · 随旋律缓缓升腾', stage: false, scifi: false },
    { id: 'piano_keys',      name: '琴键声浪',   desc: '悬浮立体琴键 · 随音跃动', stage: false, scifi: false },
    { id: 'silk_wave',       name: '全息丝带',   desc: '多层频谱光波 · 柔滑流动', stage: false, scifi: false },
    { id: 'radial_halo',     name: '脉冲声环',   desc: '黑胶光环频谱 · 鼓点扩散', stage: false, scifi: false },
    { id: 'nebula_warp',     name: '星海跃迁',   desc: '3D 宇宙星尘 · 节拍加速', stage: false, scifi: false },
    { id: 'cyber_grid',      name: '霓虹星穹',   desc: '氛围霓虹光雾 · 柔和地平频谱', stage: false, scifi: false },
    { id: 'aurora_curtain',  name: '极光光幕',   desc: '北欧流光幕布 · 旋律摇曳', stage: false, scifi: false },
    { id: 'fireflies',       name: '仲夏萤火',   desc: '星尘萤火粒子 · 星座连线', stage: false, scifi: false },
    { id: 'winter_snow',     name: '节气飘雪',   desc: '冬至细雪晶体 · 微风轻落', stage: false, scifi: false },
    { id: 'sakura_petals',   name: '暮春落樱',   desc: '立体花瓣轻舞 · 柔光漫飘', stage: false, scifi: false },
    { id: 'rain_ripples',    name: '细雨涟漪',   desc: '斜风细雨丝 · 水面轻涟', stage: false, scifi: false },
  ];

  let canvas = null;
  let ctx = null;
  const savedMode = localStorage.getItem('attune_fx_mode') || localStorage.getItem('lyra_fx_mode') || 'off';
  const MIGRATE = {
    cosmic_ripple: 'symphony_stage',
    cosmos_mist: 'vortex_galaxy',
    quantum_cube: 'cyber_equalizer',
    cyber_particles: 'fireflies',
    digital_wave: 'silk_wave',
    liquid_aurora: 'dancing_aurora',
  };
  let mode = FX_MODES.some(m => m.id === savedMode) ? savedMode : (MIGRATE[savedMode] || 'off');
  let tempOverrideMode = ''; // Used when auto-lighting immersive stage if global FX is off
  let intensity = localStorage.getItem('attune_fx_intensity') || localStorage.getItem('lyra_fx_intensity') || 'medium';
  let rafId = 0;
  let w = 0, h = 0, dpr = 1;
  let t = 0;
  let mouseX = 0.5, mouseY = 0.5;

  // Real-time FFT + Time-Domain + Adaptive Spring-Physics Beat Engine
  let freqData = null;
  let timeData = null;
  let smoothBass = 0, smoothMid = 0, smoothHigh = 0;
  let rollingBassAvg = 0.18, rollingPeak = 0.45;
  let beatPulse = 0;       // Instant onset impulse [0..1.4]
  let beatSpring = 0;      // Spring-damped bounce displacement
  let beatVel = 0;         // Spring velocity
  let beatDir = 1;         // Alternates +1 / -1 on every beat for rhythmic left/right dancing sway!
  let swayAngle = 0;       // Smoothly damped left-right dance sway [-1..+1]
  let swayTarget = 0;
  let beatCooldown = 0;

  const flakes = [];
  const petals = [];
  const fireflies = [];
  const stars = [];
  const galaxyStars = [];
  const stageBokeh = [];
  const shockRings = [];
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
  const wingSmooth = new Float32Array(72);
  const stringEnergy = new Float32Array(7);

  function effectiveMode() {
    return tempOverrideMode || mode;
  }

  function initPools() {
    const W = w || 1280, H = h || 820;
    flakes.length = 0;
    for (let i = 0; i < 84; i++) {
      const z = 0.25 + Math.random() * 0.95;
      flakes.push({
        x: Math.random() * W, y: Math.random() * H,
        r: (1.1 + Math.random() * 2.5) * z, vy: (0.35 + Math.random() * 0.65) * z,
        vx: (Math.random() - 0.35) * 0.35 * z, sway: Math.random() * Math.PI * 2,
        swaySp: 0.012 + Math.random() * 0.016, z,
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
    for (let i = 0; i < 64; i++) {
      fireflies.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.48, vy: (Math.random() - 0.5) * 0.40 - 0.06,
        r: 1.6 + Math.random() * 2.9, ph: Math.random() * Math.PI * 2,
        sp: 0.018 + Math.random() * 0.025, warm: i % 3 !== 0,
      });
    }
    stars.length = 0;
    for (let i = 0; i < 140; i++) {
      stars.push({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: 0.08 + Math.random() * 0.92, tint: i % 3 });
    }
    galaxyStars.length = 0;
    for (let i = 0; i < 340; i++) {
      const arm = i % 3;
      const dist = 0.08 + Math.pow(Math.random(), 0.78) * 0.92;
      const armAngle = (arm / 3) * Math.PI * 2 + dist * 4.6 + (Math.random() - 0.5) * 0.52;
      galaxyStars.push({
        dist,
        angle: armAngle,
        zOff: (Math.random() - 0.5) * 0.16 * (1 - dist * 0.5),
        size: 1.0 + Math.random() * 2.6 * (1.15 - dist * 0.6),
        sp: 0.18 + (1 - dist) * 0.55,
        tint: i % 4,
      });
    }
    stageBokeh.length = 0;
    for (let i = 0; i < 36; i++) {
      stageBokeh.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 18 + Math.random() * 58,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -0.25 - Math.random() * 0.65,
        ph: Math.random() * Math.PI * 2,
        tint: i % 3,
      });
    }
    drops.length = 0;
    for (let i = 0; i < 72; i++) {
      drops.push({ x: Math.random() * W, y: Math.random() * H, len: 14 + Math.random() * 22, sp: 5.5 + Math.random() * 5.0, a: 0.16 + Math.random() * 0.28 });
    }
    meshOrbs.length = 0;
    for (let i = 0; i < 6; i++) {
      meshOrbs.push({
        bx: 0.15 + (i / 5) * 0.72, by: 0.22 + (i % 3) * 0.28,
        rx: 0.15 + Math.random() * 0.13, ry: 0.13 + Math.random() * 0.13,
        sp: 0.24 + i * 0.07, ph: i * 1.15, rad: 195 + (i % 3) * 85,
      });
    }
    nodes.length = 0;
    for (let i = 0; i < 68; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.52, vy: (Math.random() - 0.5) * 0.46,
        r: 1.5 + Math.random() * 2.1, ph: Math.random() * Math.PI * 2,
      });
    }
    lanterns.length = 0;
    for (let i = 0; i < 28; i++) {
      const z = 0.4 + Math.random() * 0.9;
      lanterns.push({
        x: Math.random() * W, y: Math.random() * H,
        vy: -(0.24 + Math.random() * 0.38) * z,
        sway: Math.random() * Math.PI * 2,
        w: (8 + Math.random() * 10) * z, h: (11 + Math.random() * 13) * z,
        z, ph: Math.random() * Math.PI * 2,
      });
    }
    waterRings.length = 0;
    ripples.length = 0;
    inkRings.length = 0;
    shockRings.length = 0;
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

  function isImmersiveStage() {
    return document.body && document.body.classList.contains('immersive-active');
  }

  function isLightMode() {
    if (isImmersiveStage()) return false; // Immersive stage always renders on rich dark backdrop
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
    const base = intensity === 'soft' ? 0.56 : (intensity === 'vivid' ? 1.24 : 0.86);
    // Keep normal reading views calm & non-distracting; unleash richer clarity in full-screen immersive stage
    return isImmersiveStage() ? base * 1.12 : base * 0.72;
  }

  function sampleAudio() {
    const an = global.__attuneAnalyser || global.__lyraAnalyser;
    const audioEl = document.getElementById('audio');
    const playing = Boolean(audioEl && !audioEl.paused && !audioEl.ended);
    if (beatCooldown > 0) beatCooldown--;

    if (an && playing) {
      const binCount = an.frequencyBinCount;
      if (!freqData || freqData.length !== binCount) {
        freqData = new Uint8Array(binCount);
        timeData = new Uint8Array(binCount);
      }
      an.getByteFrequencyData(freqData);
      an.getByteTimeDomainData(timeData);

      let sub = 0, lowMid = 0, hiMid = 0, treb = 0;
      const subEnd = Math.max(3, Math.floor(binCount * 0.055));    // ~20–130 Hz kick & sub-bass
      const midStart = subEnd;
      const midEnd = Math.max(subEnd + 6, Math.floor(binCount * 0.28)); // ~130–750 Hz snare & warmth
      const vEnd = Math.max(midEnd + 8, Math.floor(binCount * 0.58));   // ~750–3500 Hz vocals & lead
      for (let i = 0; i < subEnd; i++) sub += freqData[i];
      for (let i = midStart; i < midEnd; i++) lowMid += freqData[i];
      for (let i = midEnd; i < vEnd; i++) hiMid += freqData[i];
      for (let i = vEnd; i < binCount; i++) treb += freqData[i];

      let rawBass = sub / (subEnd * 255);
      let rawMid = (lowMid / ((midEnd - midStart) * 255)) * 0.45 + (hiMid / ((vEnd - midEnd) * 255)) * 0.55;
      let rawHigh = treb / (Math.max(1, binCount - vEnd) * 255);

      // Fallback rhythmic synthesizer if stream buffer temporarily yields flat zeros while playing
      if (rawBass < 0.004 && rawMid < 0.004) {
        const ct = (audioEl.currentTime || t) * 2.15;
        const synthBeat = Math.pow(Math.max(0, Math.sin(ct * Math.PI)), 6);
        rawBass = 0.24 + synthBeat * 0.48;
        rawMid = 0.22 + 0.20 * Math.sin(ct * 1.7) + synthBeat * 0.18;
        rawHigh = 0.14 + 0.15 * Math.abs(Math.cos(ct * 2.6));
      }

      // Adaptive dynamic range normalization so quiet folk & loud rock both dance vividly!
      rollingPeak = Math.max(0.28, rollingPeak * 0.996, rawBass, rawMid);
      const normScale = Math.min(1.85, 0.88 / rollingPeak);
      const nBass = Math.min(1.15, Math.pow(rawBass * normScale, 1.25));
      const nMid = Math.min(1.1, rawMid * normScale);
      const nHigh = Math.min(1.1, rawHigh * normScale * 1.22);

      // Sub-bass onset detection against rolling energy average
      const flux = nBass - rollingBassAvg;
      rollingBassAvg += (nBass - rollingBassAvg) * 0.085;

      smoothBass += (nBass - smoothBass) * 0.36;
      smoothMid += (nMid - smoothMid) * 0.28;
      smoothHigh += (nHigh - smoothHigh) * 0.32;

      if (flux > 0.085 && nBass > 0.20 && beatCooldown === 0) {
        const strength = Math.min(1.25, 0.52 + flux * 2.4);
        beatPulse = Math.max(beatPulse, strength);
        beatVel += strength * 0.24;
        beatDir *= -1;
        swayTarget = beatDir * Math.min(1.0, 0.38 + strength * 0.55);
        beatCooldown = 8; // ~130ms min gap between distinct kick triggers
        if (shockRings.length < 8) {
          shockRings.push({ r: 0.08, a: 0.55 * strength, sp: 0.011 + strength * 0.009, alt: beatDir > 0 });
        }
      }

      // Pluck the 7 Guqin harmonic strings from 7 logarithmic frequency bands
      for (let s = 0; s < 7; s++) {
        const b0 = Math.floor(Math.pow(s / 7, 1.55) * binCount * 0.68);
        const b1 = Math.max(b0 + 2, Math.floor(Math.pow((s + 1) / 7, 1.55) * binCount * 0.68));
        let sum = 0;
        for (let k = b0; k < b1 && k < binCount; k++) sum += freqData[k];
        const val = Math.min(1.2, (sum / ((b1 - b0) * 255)) * normScale);
        stringEnergy[s] += (val - stringEnergy[s]) * 0.34;
      }
    } else {
      const idle = 0.06 + 0.03 * Math.sin(t * 1.1);
      smoothBass += (idle - smoothBass) * 0.06;
      smoothMid += (idle * 0.8 - smoothMid) * 0.06;
      smoothHigh += (idle * 0.5 - smoothHigh) * 0.06;
      swayTarget *= 0.94;
      for (let s = 0; s < 7; s++) stringEnergy[s] *= 0.92;
    }

    // Underdamped harmonic spring physics for juicy dance bounce & left-right sway!
    beatVel += (-beatSpring * 0.22 - beatVel * 0.19);
    beatSpring = Math.max(-0.35, Math.min(1.35, beatSpring + beatVel));
    beatPulse *= 0.88;
    swayTarget *= 0.965;
    swayAngle += (swayTarget + Math.sin(t * 1.35) * (0.14 + smoothMid * 0.28) - swayAngle) * 0.09;

    // Subtle vinyl platter bass breathing in Full-Screen Immersive mode
    if (isImmersiveStage()) {
      const vs = document.getElementById('vinylStage');
      if (vs) {
        const sc = 1 + Math.max(0, beatSpring * 0.028 + smoothBass * 0.016);
        vs.style.transform = `scale(${sc.toFixed(4)})`;
      }
    }
  }

  function waveSampleAt(normX) {
    if (!timeData || !timeData.length) {
      return Math.sin(normX * Math.PI * 4 + t * 2.4) * (0.12 + smoothMid * 0.35);
    }
    const idx = Math.min(timeData.length - 1, Math.max(0, Math.floor(normX * timeData.length)));
    return ((timeData[idx] - 128) / 128);
  }

  /* ========================================================================= */
  /* 6 NEW FLAGSHIP FULL-SCREEN CHOREOGRAPHED CONCERT & POETIC STAGE MODES      */
  /* ========================================================================= */

  /* STAGE 1: 万象声场 (Symphony Stage) — Full-Screen Mirrored 72-Band Ribbon Wings + Shockwaves + Oscilloscope */
  function drawSymphonyStage(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    const cx = w * (imm ? 0.50 : 0.54) + swayAngle * 34;
    const cy = h * 0.50 - beatSpring * 14;

    // 1. Ambient breathing dual-color stage aura swaying with the beat
    const auraR = Math.max(w, h) * (0.44 + smoothBass * 0.16 + Math.max(0, beatSpring) * 0.08);
    const ag = ctx.createRadialGradient(cx - swayAngle * 90, cy, 10, cx, cy, auraR);
    const auraA = Math.min(0.42, (light ? 0.14 : (imm ? 0.30 : 0.20)) * gain);
    ag.addColorStop(0, `rgba(${c1},${auraA})`);
    ag.addColorStop(0.48, `rgba(${c2},${auraA * 0.55})`);
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, w, h);

    // 2. Expanding Bass Shockwave Rings across the entire screen
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.r += sr.sp * (1 + smoothBass * 0.9);
      sr.a *= 0.968;
      if (sr.r > 1.25 || sr.a < 0.01) { shockRings.splice(i, 1); continue; }
      const rad = sr.r * Math.max(w, h) * 0.65;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${sr.alt ? c1 : c2},${Math.min(0.65, sr.a * gain)})`;
      ctx.lineWidth = 2.2 * (1 - sr.r * 0.5);
      ctx.stroke();
    }

    // 3. Panoramic Dual-Wing Mirrored 72-Band Luminous Spectrum sweeping across full screen width!
    const n = wingSmooth.length;
    const midY = h * (imm ? 0.52 : 0.56) + Math.sin(t * 1.1) * 12;
    const maxAmp = h * (imm ? 0.34 : 0.25) * gain;

    for (let i = 0; i < n; i++) {
      const frac = i / (n - 1);
      // Mirror low-bass in center or sweep left-to-right symmetrically
      const mirrorFrac = Math.abs(frac - 0.5) * 2; // 0 at center (bass), 1 at outer wings (treble)
      let target = 0.06 + 0.04 * Math.sin(t * 2.5 + i * 0.22);
      if (freqData) {
        const bin = Math.min(freqData.length - 1, Math.floor(Math.pow(mirrorFrac, 1.35) * freqData.length * 0.68));
        target = Math.max(target, (freqData[bin] / 255) * (1.12 - mirrorFrac * 0.22));
      }
      wingSmooth[i] += (target - wingSmooth[i]) * 0.34;
    }

    // Draw smooth glowing upper & lower mirrored harmonic curtains + vertical light bars
    for (let sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, midY);
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const env = 0.32 + 0.68 * Math.sin((i / (n - 1)) * Math.PI);
        const danceTilt = swayAngle * (x / w - 0.5) * 65;
        const amp = (wingSmooth[i] * maxAmp + Math.max(0, beatSpring) * 28) * env;
        const y = midY + sign * amp + danceTilt;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, midY);
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, midY, 0, midY + sign * maxAmp);
      const col = sign < 0 ? c1 : c2;
      const fillA = Math.min(0.45, (light ? 0.16 : (imm ? 0.30 : 0.20)) * gain);
      wg.addColorStop(0, `rgba(${col},0.02)`);
      wg.addColorStop(0.55, `rgba(${col},${fillA})`);
      wg.addColorStop(1, `rgba(255,255,255,${fillA * 0.85})`);
      ctx.fillStyle = wg;
      ctx.fill();

      ctx.strokeStyle = `rgba(${col},${Math.min(0.88, fillA * 2.4)})`;
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }

    // 4. Live Time-Domain Acoustic Oscilloscope Ribbon dancing through the center!
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const nx = x / w;
      const ws = waveSampleAt(nx);
      const env = Math.sin(nx * Math.PI);
      const y = midY + ws * h * (imm ? 0.20 : 0.14) * gain * env + swayAngle * (nx - 0.5) * 65;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = light ? `rgba(${c1},${Math.min(0.7, 0.45 * gain)})` : `rgba(255,255,255,${Math.min(0.88, 0.62 * gain)})`;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // 5. Beat-Dancing Stage Bokeh Orbs rising & swaying across the viewport
    for (const b of stageBokeh) {
      b.ph += 0.025 + smoothHigh * 0.04;
      b.x += b.vx + swayAngle * 1.65;
      b.y += b.vy * (0.8 + smoothBass * 2.4 + Math.max(0, beatSpring) * 1.8);
      if (b.y < -b.r) { b.y = h + b.r; b.x = Math.random() * w; }
      if (b.x < -b.r) b.x = w + b.r;
      if (b.x > w + b.r) b.x = -b.r;
      const r = b.r * (0.82 + 0.25 * Math.sin(b.ph) + Math.max(0, beatSpring) * 0.35);
      const col = b.tint === 0 ? c1 : (b.tint === 1 ? c2 : '255,220,165');
      const ba = Math.min(0.32, (light ? 0.09 : (imm ? 0.20 : 0.13)) * gain);
      const bg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      bg.addColorStop(0, `rgba(${col},${ba})`);
      bg.addColorStop(0.55, `rgba(${col},${ba * 0.35})`);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* STAGE 2: 极光舞绸 (Dancing Aurora) — 100vh Full-Viewport Flowing Silk Curtains Swaying with Rhythm */
  function drawDancingAurora(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    const palette = [c1, c2, '139,92,246', '45,212,191', '244,114,182'];

    for (let k = 0; k < 5; k++) {
      const col = palette[k % palette.length];
      const baseY = h * (0.16 + k * 0.16);
      const curtainH = h * (0.34 + smoothMid * 0.18 + Math.max(0, beatSpring) * 0.10);
      ctx.beginPath();
      const pts = [];
      for (let x = -20; x <= w + 24; x += 22) {
        const nx = x / w;
        const bin = freqData ? Math.min(freqData.length - 1, Math.floor(Math.abs(nx - 0.5) * 2 * freqData.length * 0.55)) : 0;
        const spec = freqData ? (freqData[bin] / 255) : 0.2;
        const swayShift = swayAngle * 85 * Math.sin(nx * Math.PI + k * 0.4);
        const wave = Math.sin(nx * (4.2 + k * 0.9) + t * (0.95 + k * 0.22) + swayAngle * 1.6 + k * 1.3) * (48 + smoothBass * 92 + spec * 55) * gain
                   + Math.cos(nx * 8.5 - t * 1.3 + k) * (18 + Math.max(0, beatSpring) * 34) * gain;
        const y = baseY + wave * 0.55 + swayShift * 0.45;
        pts.push({ x, y });
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        const flare = curtainH * (0.65 + 0.35 * Math.sin((p.x / w) * Math.PI * 2 + t + k));
        ctx.lineTo(p.x, p.y + flare);
      }
      ctx.closePath();

      const g = ctx.createLinearGradient(0, baseY - 80, w * 0.25, baseY + curtainH);
      const a = Math.min(0.44, (light ? 0.14 : (imm ? 0.28 : 0.19)) * (0.8 + smoothBass * 0.7) * gain);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.22, `rgba(${col},${a})`);
      g.addColorStop(0.55, `rgba(${palette[(k + 1) % palette.length]},${a * 0.65})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();

      // Luminous silk crest line along top edge of each dancing ribbon
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y); else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = `rgba(${col},${Math.min(0.82, a * 2.3)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Vertical aurora shimmer rays dancing on treble notes
    const rayCount = 18;
    for (let r = 0; r < rayCount; r++) {
      const rx = ((r + 0.5) / rayCount) * w + swayAngle * 55 + Math.sin(t * 0.7 + r * 1.9) * 32;
      const bin = freqData ? Math.min(freqData.length - 1, Math.floor((r / rayCount) * freqData.length * 0.6)) : 0;
      const energy = freqData ? (freqData[bin] / 255) : 0.15;
      if (energy < 0.14) continue;
      const rh = h * (0.35 + energy * 0.52) * gain;
      const ry = h * 0.08 + (r % 3) * h * 0.08;
      const rg = ctx.createLinearGradient(rx, ry, rx, ry + rh);
      const ra = Math.min(0.32, energy * (light ? 0.12 : (imm ? 0.24 : 0.15)) * gain);
      const rc = r % 2 === 0 ? c1 : c2;
      rg.addColorStop(0, 'rgba(0,0,0,0)');
      rg.addColorStop(0.45, `rgba(${rc},${ra})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx - 14, ry, 28, rh);
    }
    ctx.restore();
  }

  /* STAGE 3: 千里音卷 (Shan-Shui Wave) — Full-Screen 5-Layer Mountains + 7 Vibrating Guqin Strings + River Waveform */
  function drawShanshuiWave(gain, c1, c2, light) {
    ctx.save();
    const imm = isImmersiveStage();

    // 1. Breathing Full-Moon / Sun Acoustic Halo in upper sky
    const moonX = w * 0.74 + swayAngle * 28;
    const moonY = h * 0.24 - beatSpring * 10;
    const moonR = Math.min(w, h) * (0.11 + smoothBass * 0.045 + Math.max(0, beatSpring) * 0.03) * gain;
    const mg = ctx.createRadialGradient(moonX, moonY, moonR * 0.15, moonX, moonY, moonR * 2.6);
    const ma = Math.min(0.48, (light ? 0.18 : (imm ? 0.36 : 0.25)) * gain);
    mg.addColorStop(0, `rgba(255,236,195,${ma})`);
    mg.addColorStop(0.38, `rgba(${c1},${ma * 0.55})`);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 2. Seven Vibrating Guqin Strings across the upper/mid viewport (Standing-Wave Harmonics!)
    for (let s = 0; s < 7; s++) {
      const sy = h * (0.16 + s * 0.058);
      const vib = (stringEnergy[s] * 34 + Math.max(0, beatSpring) * 12) * gain;
      const harmonic = 1 + (s % 3);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const nx = x / w;
        const standing = Math.sin(nx * Math.PI * harmonic) * Math.sin(t * (14 + s * 3.2));
        const wave = waveSampleAt(nx) * vib * 0.55 * Math.sin(nx * Math.PI);
        const y = sy + standing * vib * 0.72 + wave;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      const sa = Math.min(0.78, (light ? 0.24 : (imm ? 0.52 : 0.34)) * (0.45 + stringEnergy[s] * 1.1) * gain);
      ctx.strokeStyle = s % 2 === 0 ? `rgba(${c1},${sa})` : `rgba(245,212,145,${sa})`;
      ctx.lineWidth = 1.1 + stringEnergy[s] * 1.6;
      ctx.stroke();
    }

    // 3. Five Panoramic Parallax Shan-Shui Mountain Ranges dancing with frequency bands!
    for (let layer = 0; layer < 5; layer++) {
      const depth = layer / 4; // 0 = distant high peaks, 1 = foreground river shore
      const baseY = h * (0.44 + depth * 0.42);
      const parallaxX = swayAngle * (18 + depth * 46) + t * (8 + layer * 4);
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 16; x += 16) {
        const nx = x / w;
        const bin = freqData ? Math.min(freqData.length - 1, Math.floor(((nx + layer * 0.14) % 1) * freqData.length * 0.48)) : 0;
        const spec = freqData ? (freqData[bin] / 255) : 0.15;
        const ridge = Math.sin((x + parallaxX) * (0.0022 + layer * 0.0007) + layer * 1.9) * (64 - layer * 7)
                    + Math.cos((x - parallaxX * 0.6) * (0.0051 + layer * 0.001) + layer) * (28 - layer * 3);
        const musicLift = (spec * (58 - layer * 6) + smoothBass * 38 + Math.max(0, beatSpring) * 24) * gain * (0.4 + 0.6 * Math.sin(nx * Math.PI));
        const y = baseY - Math.abs(ridge) * (0.65 + smoothMid * 0.5) - musicLift;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();

      const col = layer % 2 === 0 ? c1 : c2;
      const la = Math.min(0.42, (light ? 0.11 : (imm ? 0.24 : 0.16)) * (0.65 + depth * 0.55) * gain);
      const lg = ctx.createLinearGradient(0, baseY - 150, 0, h);
      lg.addColorStop(0, `rgba(${col},${la})`);
      lg.addColorStop(0.65, `rgba(${col},${la * 0.25})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.fill();

      // Golden/jade mist crest outline
      ctx.strokeStyle = layer === 2
        ? `rgba(245,212,145,${Math.min(0.75, la * 2.2)})`
        : `rgba(${col},${Math.min(0.72, la * 2.1)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* STAGE 4: 星漩音洞 (Vortex Galaxy) — 3D Spiral Galaxy & Waveform Singularity Pulsing on Drum Kicks */
  function drawVortexGalaxy(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    const cx = w * (imm ? 0.50 : 0.54) + swayAngle * 36;
    const cy = h * 0.50 - beatSpring * 12;
    const radius = Math.min(w, h) * (imm ? 0.48 : 0.40) * (1 + smoothBass * 0.18 + Math.max(0, beatSpring) * 0.12);
    const tiltX = 0.52 + Math.sin(t * 0.35) * 0.12 + swayAngle * 0.10;
    const rotZ = swayAngle * 0.22 + Math.sin(t * 0.22) * 0.15;

    ctx.translate(cx, cy);
    ctx.rotate(rotZ);

    // Core singularity glow
    const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.68);
    const ca = Math.min(0.48, (light ? 0.16 : (imm ? 0.34 : 0.22)) * (0.8 + smoothBass * 0.8) * gain);
    cg.addColorStop(0, `rgba(255,250,240,${ca})`);
    cg.addColorStop(0.28, `rgba(${c1},${ca * 0.72})`);
    cg.addColorStop(0.65, `rgba(${c2},${ca * 0.32})`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.72, radius * 0.72 * tiltX, 0, 0, Math.PI * 2);
    ctx.fill();

    // 340 Spiraling 3D Stars accelerating & flaring on bass beats
    const spinBoost = 1 + smoothBass * 2.8 + Math.max(0, beatSpring) * 2.4;
    for (const s of galaxyStars) {
      s.angle += 0.0045 * s.sp * spinBoost;
      const r = s.dist * radius * (1 + Math.sin(s.angle * 3 - t * 2) * 0.05 * smoothMid);
      const px = Math.cos(s.angle) * r;
      const py = Math.sin(s.angle) * r * tiltX + s.zOff * radius;
      const sz = s.size * (0.85 + smoothHigh * 0.75 + Math.max(0, beatSpring) * 0.55) * gain;
      const col = s.tint === 0 ? c1 : (s.tint === 1 ? c2 : (s.tint === 2 ? '250,216,145' : '235,245,255'));
      const sa = Math.min(0.92, (light ? 0.42 : 0.78) * (1.1 - s.dist * 0.55) * gain);

      ctx.fillStyle = `rgba(${col},${sa})`;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central 3D Audio Waveform Ring around the singularity
    const ringR = radius * 0.32;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const frac = i / 120;
      const ang = frac * Math.PI * 2;
      const ws = waveSampleAt(frac);
      const rr = ringR * (1 + ws * 0.38 * gain);
      const x = Math.cos(ang) * rr;
      const y = Math.sin(ang) * rr * tiltX;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = `rgba(${c2},${Math.min(0.85, (light ? 0.38 : 0.68) * gain)})`;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  /* STAGE 5: 全息舞台 (Cyber Equalizer) — Concert Volumetric Stage Spotlights & Mirrored Neon Horizon */
  function drawCyberEqualizer(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();

    // 1. Concert Stage Sweeping Volumetric Spotlights from top rigging!
    const spots = [
      { x: w * 0.18, col: c1, phase: 0.0 },
      { x: w * 0.39, col: c2, phase: 1.7 },
      { x: w * 0.61, col: c1, phase: 3.1 },
      { x: w * 0.82, col: c2, phase: 4.6 },
    ];
    for (const sp of spots) {
      const swing = Math.sin(t * 1.15 + sp.phase) * 0.32 + swayAngle * 0.42;
      const len = h * 1.15;
      const spread = w * (0.11 + smoothBass * 0.07 + Math.max(0, beatSpring) * 0.05);
      const endX = sp.x + Math.sin(swing) * len * 0.65;
      const bg = ctx.createLinearGradient(sp.x, 0, endX, h);
      const ba = Math.min(0.32, (light ? 0.09 : (imm ? 0.22 : 0.14)) * (0.75 + smoothMid * 0.85 + beatPulse * 0.5) * gain);
      bg.addColorStop(0, `rgba(${sp.col},${ba * 1.25})`);
      bg.addColorStop(0.65, `rgba(${sp.col},${ba * 0.35})`);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(sp.x - 10, -10);
      ctx.lineTo(sp.x + 10, -10);
      ctx.lineTo(endX + spread, h);
      ctx.lineTo(endX - spread, h);
      ctx.closePath();
      ctx.fill();
    }

    // 2. 3D Perspective Laser Horizon Floor pulsing & scrolling forward with the beat!
    const horizonY = h * (imm ? 0.62 : 0.66);
    const vanishX = w * 0.50 + swayAngle * 60;
    const gridA = Math.min(0.45, (light ? 0.16 : (imm ? 0.30 : 0.20)) * (0.7 + smoothBass * 0.8) * gain);
    ctx.strokeStyle = `rgba(${c1},${gridA})`;
    ctx.lineWidth = 1.1;
    for (let i = -9; i <= 9; i++) {
      ctx.beginPath();
      ctx.moveTo(vanishX + i * 22, horizonY);
      ctx.lineTo(vanishX + i * 165, h + 10);
      ctx.stroke();
    }
    const scroll = (t * (0.85 + smoothBass * 1.8)) % 1;
    for (let r = 0; r < 8; r++) {
      const p = Math.pow((r + scroll) / 8, 1.9);
      const y = horizonY + p * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.strokeStyle = `rgba(${c2},${gridA * p * 1.15})`;
      ctx.stroke();
    }

    // 3. Towering 48-Bar Holographic Neon Skyline above the horizon!
    const bars = 48;
    const usableW = w * 0.90;
    const startX = w * 0.05;
    const step = usableW / bars;
    for (let i = 0; i < bars; i++) {
      const mirror = Math.abs(i / (bars - 1) - 0.5) * 2;
      const bin = freqData ? Math.min(freqData.length - 1, Math.floor(Math.pow(mirror, 1.3) * freqData.length * 0.65)) : 0;
      const val = freqData ? (freqData[bin] / 255) : (0.18 + 0.12 * Math.sin(t * 2 + i));
      const bh = Math.max(6, (val * h * (imm ? 0.36 : 0.26) + Math.max(0, beatSpring) * 26) * (1.05 - mirror * 0.3) * gain);
      const bx = startX + i * step + step * 0.16;
      const bw = Math.max(3, step * 0.68);
      const col = i % 2 === 0 ? c1 : c2;
      const tg = ctx.createLinearGradient(0, horizonY - bh, 0, horizonY + bh * 0.35);
      const ta = Math.min(0.82, (light ? 0.36 : (imm ? 0.68 : 0.48)) * (0.4 + val * 0.8) * gain);
      tg.addColorStop(0, `rgba(255,255,255,${ta})`);
      tg.addColorStop(0.35, `rgba(${col},${ta * 0.85})`);
      tg.addColorStop(0.74, `rgba(${col},0.06)`);
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.roundRect(bx, horizonY - bh, bw, bh * 1.32, [4, 4, 2, 2]);
      ctx.fill();
    }
    ctx.restore();
  }

  /* STAGE 6: 声波曼陀罗 (Bloom Mandala) — Sacred Geometry Audio Kaleidoscope Blooming & Swaying */
  function drawBloomMandala(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    const cx = w * (imm ? 0.50 : 0.54) + swayAngle * 24;
    const cy = h * 0.50 - beatSpring * 10;
    const maxR = Math.min(w, h) * (imm ? 0.46 : 0.38) * (0.92 + smoothBass * 0.22 + Math.max(0, beatSpring) * 0.12);

    ctx.translate(cx, cy);
    for (let ring = 0; ring < 4; ring++) {
      const petalsN = 8 + ring * 4;
      const rBase = maxR * (0.24 + ring * 0.22);
      const dir = ring % 2 === 0 ? 1 : -1;
      const rot = t * (0.20 + ring * 0.05) * dir + swayAngle * 0.28 * dir;
      const col = ring % 2 === 0 ? c1 : c2;

      ctx.save();
      ctx.rotate(rot);
      for (let i = 0; i < petalsN; i++) {
        const ang = (i / petalsN) * Math.PI * 2;
        const bin = freqData ? Math.min(freqData.length - 1, Math.floor(((i / petalsN + ring * 0.18) % 1) * freqData.length * 0.55)) : 0;
        const spec = freqData ? (freqData[bin] / 255) : (0.22 + 0.1 * Math.sin(t * 2 + i));
        const pLen = rBase * (0.78 + spec * 0.58 * gain);
        const pWid = pLen * (0.22 + smoothMid * 0.12);

        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(rBase * 0.18, 0);
        ctx.bezierCurveTo(pLen * 0.45, pWid, pLen * 0.82, pWid * 0.55, pLen, 0);
        ctx.bezierCurveTo(pLen * 0.82, -pWid * 0.55, pLen * 0.45, -pWid, rBase * 0.18, 0);
        const fa = Math.min(0.24, (light ? 0.08 : (imm ? 0.16 : 0.11)) * (0.6 + spec) * gain);
        ctx.fillStyle = `rgba(${col},${fa})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${col},${Math.min(0.75, fa * 3.2)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ========================================================================= */
  /* 18 UPGRADED SIGNATURE ATMOSPHERIC & POETIC MODES                          */
  /* ========================================================================= */

  function drawInkRipples(gain, c1, c2, light) {
    const baseY = h - 88;
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      const amp = (layer === 0 ? 64 : 42) * (0.75 + smoothBass * 1.35 + Math.max(0, beatSpring) * 0.5) * gain;
      const freq = layer === 0 ? 0.0024 : 0.0038;
      const yOff = baseY - (layer === 0 ? 52 : 20);
      for (let x = 0; x <= w + 18; x += 18) {
        const bin = freqData ? Math.floor((x / w) * freqData.length * 0.45) : 0;
        const spec = freqData ? (freqData[bin] / 255) * 42 * gain : 0;
        const y = yOff - Math.sin(x * freq + t * (0.36 + layer * 0.18) + swayAngle * 0.8 + layer * 2.1) * amp
          - Math.cos(x * freq * 2.1 - t * 0.25) * (amp * 0.35) - spec * Math.sin((x / w) * Math.PI);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, yOff - 100, 0, h);
      const col = layer === 0 ? c1 : c2;
      const a = Math.min(0.32, (light ? 0.13 : 0.20) * gain);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    if ((beatPulse > 0.32 || Math.random() < 0.03) && inkRings.length < 16) {
      inkRings.push({
        x: w * (0.18 + Math.random() * 0.66),
        y: h * (0.22 + Math.random() * 0.58),
        r: 12, maxR: 130 + Math.random() * 170 + smoothBass * 120,
        a: Math.min(0.52, (light ? 0.30 : 0.42) * gain),
        col: inkRings.length % 2 === 0 ? c1 : c2,
      });
    }
    for (let i = inkRings.length - 1; i >= 0; i--) {
      const rg = inkRings[i];
      rg.r += 1.35 + smoothMid * 2.1 * gain;
      rg.a *= 0.985;
      if (rg.r >= rg.maxR || rg.a < 0.008) { inkRings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.44, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rg.col},${rg.a})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (rg.r > 26) {
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, rg.r * 0.66, rg.r * 0.28, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rg.col},${rg.a * 0.58})`;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }
  }

  function drawPrismRibbons(gain, c1, c2, light) {
    const cy = isImmersiveStage() ? h * 0.56 : h - 114;
    const cols = [c1, c2, '168,85,247', '56,189,248'];
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(0, cy);
      for (let x = 0; x <= w + 12; x += 12) {
        const nx = x / w;
        const env = Math.pow(Math.sin(nx * Math.PI), 1.4);
        const bin = freqData ? Math.floor(nx * freqData.length * 0.55) : 0;
        const spec = freqData ? freqData[bin] / 255 : 0.16;
        const amp = (34 + smoothBass * 88 + spec * 72 + Math.max(0, beatSpring) * 36) * gain * env;
        const y = cy - Math.sin(nx * (6 + k * 2.1) + t * (1.6 + k * 0.35) + swayAngle * 1.4 + k * 1.4) * amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, cy);
      ctx.closePath();
      const a = Math.min(0.32, (light ? 0.13 : 0.20) * gain);
      ctx.fillStyle = `rgba(${cols[k]},${a})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${cols[k]},${Math.min(0.78, a * 3.1)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMeshLava(gain, c1, c2, light) {
    const palette = [c1, c2, '129,140,248', '45,212,191'];
    for (let i = 0; i < meshOrbs.length; i++) {
      const o = meshOrbs[i];
      const cx = (o.bx + Math.sin(t * o.sp + o.ph) * o.rx + swayAngle * 0.06) * w;
      const cy = (o.by + Math.cos(t * o.sp * 0.8 + o.ph) * o.ry - beatSpring * 0.04) * h;
      const rad = o.rad * (0.95 + smoothBass * 0.65 * gain + Math.max(0, beatSpring) * 0.25);
      const col = palette[i % palette.length];
      const a = Math.min(0.32, (light ? 0.12 : 0.20) * gain);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.55, `rgba(${col},${a * 0.38})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawConstellation(gain, c1, c2, light) {
    const mx = mouseX * w, my = mouseY * h;
    const speed = 1 + smoothMid * 2.1 * gain + Math.max(0, beatSpring) * 1.4;
    const maxDist = 136 + smoothBass * 52 * gain;
    for (const p of nodes) {
      p.ph += 0.03;
      p.x += p.vx * speed + swayAngle * 0.55;
      p.y += p.vy * speed;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const mdx = p.x - mx, mdy = p.y - my;
      const md = Math.hypot(mdx, mdy);
      if (md < 150 && md > 1) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mx, my);
        ctx.strokeStyle = `rgba(${c2},${(1 - md / 150) * (light ? 0.26 : 0.42) * gain})`;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.95 + Math.max(0, beatSpring) * 0.75), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${c1},${Math.min(0.85, (light ? 0.42 : 0.64) * (0.65 + 0.35 * Math.sin(p.ph)) * gain)})`;
      ctx.fill();
    }
    ctx.lineWidth = 0.85;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
        const d = Math.hypot(dx, dy);
        if (d < maxDist) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(${c1},${(1 - d / maxDist) * (light ? 0.16 : 0.28) * gain})`;
          ctx.stroke();
        }
      }
    }
  }

  function drawLanternEmbers(gain, light) {
    const speed = 1 + smoothMid * 1.6 * gain + Math.max(0, beatSpring) * 0.9;
    for (const l of lanterns) {
      l.ph += 0.028;
      l.y += l.vy * speed;
      l.x += Math.sin(l.sway + t * 0.7) * 0.4 * l.z + swayAngle * 0.8 * l.z;
      if (l.y < -40) { l.y = h + 30; l.x = Math.random() * w; }
      const flicker = 0.75 + 0.25 * Math.sin(l.ph) + smoothHigh * 0.45 + Math.max(0, beatSpring) * 0.3;
      const a = Math.min(0.80, (light ? 0.38 : 0.60) * flicker * gain);
      const glowR = l.h * 2.4;
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, glowR);
      g.addColorStop(0, `rgba(255,214,130,${a * 0.78})`);
      g.addColorStop(0.5, `rgba(251,146,60,${a * 0.26})`);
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

  function drawPianoKeys(gain, c1, c2, light) {
    const count = pianoSmooth.length;
    const sbW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')) || 212;
    const leftPad = isImmersiveStage() ? 48 : (sbW + 18);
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
      pianoSmooth[i] += (target - pianoSmooth[i]) * 0.34;
      pianoPeaks[i] = Math.max(pianoSmooth[i], pianoPeaks[i] - 0.009);
      const v = pianoSmooth[i];
      const barH = Math.max(4, (v * 145 + Math.max(0, beatSpring) * 22) * gain);
      const peakH = Math.max(barH + 4, (pianoPeaks[i] * 145 + Math.max(0, beatSpring) * 22) * gain);
      const x = leftPad + i * (keyW + gap);
      const y = baseY - barH;
      const r = Math.min(keyW * 0.48, 4.5);

      const g = ctx.createLinearGradient(0, y, 0, baseY);
      const col = i % 2 === 0 ? c1 : c2;
      const topA = Math.min(0.84, (light ? 0.48 : 0.70) * (0.42 + v) * gain);
      g.addColorStop(0, `rgba(${col},${topA})`);
      g.addColorStop(1, `rgba(${col},${topA * 0.14})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, keyW, barH, [r, r, 1, 1]);
      ctx.fill();

      ctx.fillStyle = light ? `rgba(${col},${Math.min(0.9, topA * 1.3)})` : `rgba(255,255,255,${Math.min(0.9, (0.4 + v * 0.6) * gain)})`;
      ctx.beginPath();
      ctx.roundRect(x, baseY - peakH, keyW, 2.8, 2);
      ctx.fill();
    }
  }

  function drawSilkWave(gain, c1, c2, light) {
    const baseY = isImmersiveStage() ? h * 0.56 : h - 104;
    const ribbons = [
      { col: c1, amp: 52, freq: 0.0036, sp: 1.35, ph: 0.0, a: light ? 0.38 : 0.58, lw: 2.4 },
      { col: c2, amp: 38, freq: 0.0052, sp: -1.55, ph: 1.9, a: light ? 0.32 : 0.48, lw: 2.0 },
      { col: c1, amp: 26, freq: 0.0074, sp: 1.95, ph: 3.6, a: light ? 0.26 : 0.38, lw: 1.5 },
    ];
    for (const rb of ribbons) {
      ctx.beginPath();
      const step = 12;
      for (let x = 0; x <= w + step; x += step) {
        const idx = freqData ? Math.floor((x / w) * freqData.length * 0.56) : 0;
        const spec = freqData ? freqData[idx] / 255 : 0;
        const env = Math.sin((x / w) * Math.PI);
        const y = baseY - (
          Math.sin(x * rb.freq + t * rb.sp + swayAngle * 1.2 + rb.ph) * rb.amp * (0.5 + smoothBass * 1.65)
          + spec * 72 + Math.max(0, beatSpring) * 24
        ) * env * gain;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${rb.col},${Math.min(0.85, rb.a * gain)})`;
      ctx.lineWidth = rb.lw;
      ctx.stroke();
    }
  }

  function drawRadialHalo(gain, c1, c2, light) {
    const cx = w * (isImmersiveStage() ? 0.50 : 0.54) + swayAngle * 22;
    const cy = h * 0.50 - beatSpring * 8;
    const baseR = Math.min(w, h) * 0.21 + (smoothBass * 42 + Math.max(0, beatSpring) * 22) * gain;
    const count = haloSmooth.length;
    for (let i = 0; i < count; i++) {
      let target = 0.05 + 0.03 * Math.sin(t * 2.0 + i * 0.28);
      if (freqData) {
        const bin = Math.floor((i / count) * freqData.length * 0.65);
        target = Math.max(target, freqData[bin] / 255);
      }
      haloSmooth[i] += (target - haloSmooth[i]) * 0.32;
      const ang = (i / count) * Math.PI * 2 + t * 0.20 + swayAngle * 0.18;
      const spike = haloSmooth[i] * 86 * gain;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
      ctx.lineTo(cx + Math.cos(ang) * (baseR + spike), cy + Math.sin(ang) * (baseR + spike));
      ctx.strokeStyle = `rgba(${i % 2 === 0 ? c1 : c2},${Math.min(0.80, (light ? 0.34 : 0.56) * (0.38 + haloSmooth[i]) * gain)})`;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (beatPulse > 0.28 && (ripples.length === 0 || ripples[ripples.length - 1].r > baseR + 44)) {
      ripples.push({ r: baseR, maxR: Math.max(w, h) * 0.68, a: (light ? 0.32 : 0.48) * gain, alt: ripples.length % 2 === 0 });
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 2.8 + smoothBass * 6.2 * gain;
      rp.a *= 0.980;
      if (rp.r > rp.maxR || rp.a < 0.01) { ripples.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rp.alt ? c1 : c2},${Math.min(0.58, rp.a)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  function drawNebulaWarp(gain, c1, c2, light) {
    const cx = w * (isImmersiveStage() ? 0.50 : 0.54) + swayAngle * 35;
    const cy = h * 0.48 - beatSpring * 10;
    const speed = (0.0055 + smoothBass * 0.032 + Math.max(0, beatSpring) * 0.022) * gain;
    for (const s of stars) {
      const prevZ = s.z;
      s.z -= speed;
      if (s.z <= 0.03) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1.0; continue; }
      const px = cx + (s.x / prevZ) * w * 0.44, py = cy + (s.y / prevZ) * h * 0.44;
      const nx = cx + (s.x / s.z) * w * 0.44, ny = cy + (s.y / s.z) * h * 0.44;
      if (nx < -20 || nx > w + 20 || ny < -20 || ny > h + 20) { s.z = 1.0; continue; }
      const alpha = Math.min(0.84, (1 - s.z) * (light ? 0.48 : 0.76) * gain);
      const col = s.tint === 0 ? c1 : (s.tint === 1 ? c2 : (light ? '90,105,155' : '240,246,255'));
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(nx, ny);
      ctx.strokeStyle = `rgba(${col},${alpha})`;
      ctx.lineWidth = Math.max(0.9, (1 - s.z) * 2.8);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function drawCyberGrid(gain, c1, c2, light) {
    const horizon = h - 155, bot = h - 72;
    const haze = ctx.createLinearGradient(0, horizon - 140, 0, bot);
    const ha = Math.min(0.32, (light ? 0.13 : 0.24) * (0.85 + smoothBass * 0.9) * gain);
    haze.addColorStop(0, 'rgba(0,0,0,0)');
    haze.addColorStop(0.55, `rgba(${c1},${ha})`);
    haze.addColorStop(0.82, `rgba(${c2},${ha * 0.85})`);
    haze.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 140, w, bot - horizon + 140);

    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      const base = horizon + layer * 22;
      for (let i = 0; i <= 72; i++) {
        const frac = i / 72;
        const x = frac * w;
        const bin = freqData ? Math.floor(frac * freqData.length * 0.52) : 0;
        const spec = freqData ? freqData[bin] / 255 : (0.08 + 0.06 * Math.sin(t * 1.4 + i * 0.25 + layer));
        const env = Math.sin(frac * Math.PI);
        const y = base - (spec * (82 - layer * 20) + Math.max(0, beatSpring) * 24 + Math.sin(frac * 7 + t * (1.2 - layer * 0.35)) * 12) * env * gain;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, bot); ctx.lineTo(0, bot); ctx.closePath();
      const fg = ctx.createLinearGradient(0, horizon - 80, 0, bot);
      const col = layer === 0 ? c1 : c2;
      fg.addColorStop(0, `rgba(${col},${Math.min(0.36, (light ? 0.16 : 0.28) * gain)})`);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = `rgba(${col},${Math.min(0.70, (light ? 0.34 : 0.56) * gain)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  function drawFluidSilk(gain, c1, c2, light) {
    ctx.save();
    ctx.globalCompositeOperation = light ? 'source-over' : 'screen';
    const bands = [
      { yFrac: 0.24, amp: 74, freq: 0.0022, sp: 0.55, ph: 0.0, col: c1, hFrac: 0.26 },
      { yFrac: 0.50, amp: 88, freq: 0.0018, sp: -0.45, ph: 2.1, col: c2, hFrac: 0.28 },
      { yFrac: 0.76, amp: 64, freq: 0.0026, sp: 0.65, ph: 4.0, col: c1, hFrac: 0.24 },
    ];
    for (const b of bands) {
      const cy = h * b.yFrac - beatSpring * 12;
      const thick = h * b.hFrac * (0.90 + smoothBass * 0.48 * gain);
      ctx.beginPath();
      for (let x = 0; x <= w + 28; x += 28) {
        const y = cy + Math.sin(x * b.freq + t * b.sp + swayAngle * 0.9 + b.ph) * (b.amp + smoothMid * 58 * gain)
                     + Math.cos(x * b.freq * 1.9 - t * b.sp * 0.7) * 22;
        if (x === 0) ctx.moveTo(x, y - thick * 0.5); else ctx.lineTo(x, y - thick * 0.5);
      }
      for (let x = w + 28; x >= 0; x -= 28) {
        const y = cy + Math.sin(x * b.freq + t * b.sp + swayAngle * 0.9 + b.ph + 0.55) * (b.amp + smoothBass * 68 * gain);
        ctx.lineTo(x, y + thick * 0.5);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, cy - thick, w, cy + thick);
      const a = Math.min(0.32, (light ? 0.12 : 0.22) * (0.85 + smoothBass * 0.75) * gain);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.28, `rgba(${b.col},${a})`);
      g.addColorStop(0.72, `rgba(${b.col === c1 ? c2 : c1},${a * 0.88})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStarlightOrbit(gain, c1, c2, light) {
    const cx = w * (isImmersiveStage() ? 0.50 : 0.52) + swayAngle * 24;
    const cy = h * 0.50 - beatSpring * 10;
    const minD = Math.min(w, h);
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const rx = minD * (0.24 + k * 0.115) * (1 + (smoothBass * 0.14 + Math.max(0, beatSpring) * 0.08) * gain);
      const ry = rx * (0.36 + k * 0.08);
      const tilt = -0.32 + k * 0.24 + Math.sin(t * 0.25 + k) * 0.08 + swayAngle * 0.12;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      const col = k === 1 ? '245,208,122' : (k === 0 ? c1 : c2);
      ctx.strokeStyle = `rgba(${col},${Math.min(0.56, (light ? 0.24 : 0.38) * gain)})`;
      ctx.lineWidth = k === 1 ? 1.7 : 1.25;
      ctx.stroke();

      const dots = 4 + k * 2;
      for (let d = 0; d < dots; d++) {
        const ang = t * (0.32 - k * 0.07) * (k % 2 === 0 ? 1 : -1) + (d / dots) * Math.PI * 2;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * ry;
        const r = (2.4 + Math.max(0, beatSpring) * 3.2) * gain;
        const sg = ctx.createRadialGradient(px, py, 0, px, py, r * 4.4);
        sg.addColorStop(0, `rgba(255,255,255,${Math.min(0.98, 0.78 * gain)})`);
        sg.addColorStop(0.35, `rgba(${col},${Math.min(0.75, 0.52 * gain)})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, r * 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSoundLotus(gain, c1, c2, light) {
    const cx = w * (isImmersiveStage() ? 0.50 : 0.52) + swayAngle * 22;
    const cy = h * 0.53 - beatSpring * 10;
    const baseR = Math.min(w, h) * 0.18 * (1 + (smoothBass * 0.32 + Math.max(0, beatSpring) * 0.18) * gain);
    ctx.save();
    ctx.translate(cx, cy);
    for (let ring = 0; ring < 3; ring++) {
      const petalsN = 10 + ring * 4;
      const rLen = baseR * (1.0 + ring * 0.44);
      const rot0 = t * (ring % 2 === 0 ? 0.16 : -0.12) + swayAngle * 0.2 * (ring % 2 === 0 ? 1 : -1);
      const col = ring % 2 === 0 ? c1 : c2;
      for (let i = 0; i < petalsN; i++) {
        const a = rot0 + (i / petalsN) * Math.PI * 2;
        const bin = freqData ? Math.floor((i / petalsN) * freqData.length * 0.45) : 0;
        const spec = freqData ? freqData[bin] / 255 : (0.15 + 0.08 * Math.sin(t * 1.5 + i));
        const len = rLen * (0.85 + spec * 0.48 * gain);
        const wid = len * 0.25;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(wid, -len * 0.55, 0, -len);
        ctx.quadraticCurveTo(-wid, -len * 0.55, 0, 0);
        ctx.fillStyle = `rgba(${col},${Math.min(0.24, (light ? 0.09 : 0.15) * gain)})`;
        ctx.strokeStyle = `rgba(${col},${Math.min(0.56, (light ? 0.22 : 0.38) * gain)})`;
        ctx.lineWidth = 1.25;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawAuroraCurtain(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    for (let b = 0; b < 5; b++) {
      const yTop = h * (0.02 + b * 0.075);
      const bandH = h * (0.34 + smoothMid * 0.20 * gain);
      ctx.beginPath();
      for (let x = 0; x <= w + 20; x += 20) {
        const wave = Math.sin(x * (0.0026 + b * 0.0004) + t * (0.52 + b * 0.14) + swayAngle * 1.1 + b * 1.6) * (42 + smoothBass * 72 * gain)
                   + Math.cos(x * 0.0055 - t * 0.32 + b) * 18;
        if (x === 0) ctx.moveTo(x, yTop + wave); else ctx.lineTo(x, yTop + wave);
      }
      ctx.lineTo(w, yTop + bandH); ctx.lineTo(0, yTop + bandH); ctx.closePath();
      const g = ctx.createLinearGradient(0, yTop - 24, 0, yTop + bandH);
      const col = b % 3 === 0 ? c1 : (b % 3 === 1 ? c2 : '96,165,250');
      const a = Math.min(0.36, (light ? 0.12 : 0.22) * (0.85 + smoothBass * 0.95) * gain);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.24, `rgba(${col},${a})`);
      g.addColorStop(0.62, `rgba(${col},${a * 0.45})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFireflies(gain, c1, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const speed = 1 + smoothMid * 1.8 * gain;
    for (const f of fireflies) {
      f.ph += f.sp;
      f.x += (f.vx + Math.sin(f.ph * 0.7) * 0.28 + swayAngle * 0.45) * speed;
      f.y += (f.vy + Math.cos(f.ph * 0.5) * 0.22) * speed;
      if (f.y < -20) { f.y = h + 16; f.x = Math.random() * w; }
      if (f.y > h + 20) f.y = -16;
      if (f.x < -20) f.x = w + 16;
      if (f.x > w + 20) f.x = -16;
      const glow = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(f.ph));
      const a = Math.min(0.88, (light ? 0.42 : 0.70) * glow * (0.85 + smoothHigh * 0.85) * gain);
      const col = f.warm ? (light ? '217,155,48' : '255,216,125') : c1;
      const rad = f.r * (3.4 + (smoothBass * 2.4 + Math.max(0, beatSpring) * 1.4) * gain);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, `rgba(255,252,240,${Math.min(0.96, a * 1.2)})`);
      g.addColorStop(0.28, `rgba(${col},${a * 0.78})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawWinterSnow(gain, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const wind = (mouseX - 0.5) * 0.9 + Math.sin(t * 0.35) * 0.38 + swayAngle * 0.9;
    for (const s of flakes) {
      s.sway += s.swaySp;
      s.x += (s.vx + Math.sin(s.sway) * 0.45 + wind * s.z) * (0.85 + smoothMid * 0.65);
      s.y += s.vy * (0.88 + smoothBass * 0.85);
      if (s.y > h + 16) { s.y = -16; s.x = Math.random() * w; }
      if (s.x > w + 16) s.x = -16;
      if (s.x < -16) s.x = w + 16;
      const a = Math.min(0.82, (light ? 0.36 : 0.66) * (0.35 + s.z * 0.65) * gain);
      const col = light ? '115,152,215' : '236,246,255';
      const bokehR = s.r * (s.z > 0.88 ? 2.9 : 2.0);
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, bokehR);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.45, `rgba(${col},${a * 0.45})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, bokehR, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawSakuraPetals(gain, light) {
    const wind = (mouseX - 0.5) * 0.95 + Math.sin(t * 0.4) * 0.45 + swayAngle * 0.95;
    const cols = light ? ['238,132,164', '246,162,188', '224,108,146'] : ['255,190,210', '255,214,230', '248,162,190'];
    for (const p of petals) {
      p.rot += p.rotSp; p.tumble += 0.028;
      p.x += (p.vx + wind * p.z) * (0.85 + smoothMid * 0.85);
      p.y += p.vy * (0.85 + smoothBass * 0.75);
      if (p.y > h + 22) { p.y = -18; p.x = Math.random() * w; }
      if (p.x > w + 22) p.x = -18;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.scale(1, Math.max(0.32, Math.abs(Math.cos(p.tumble))));
      const a = Math.min(0.82, (light ? 0.50 : 0.68) * p.z * gain);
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

  function drawRainRipples(gain, c1, light) {
    const col = light ? '86,126,188' : '196,222,255';
    ctx.lineCap = 'round';
    for (const d of drops) {
      d.x -= 1.3;
      d.y += d.sp * (0.9 + smoothBass * 0.8);
      if (d.y > h - 82) {
        if (Math.random() < 0.28 && waterRings.length < 24) {
          waterRings.push({ x: d.x, y: h - 86 - Math.random() * 14, r: 2, maxR: 28 + Math.random() * 38, a: 0.38 * gain });
        }
        d.y = -d.len; d.x = Math.random() * (w + 160);
      }
      ctx.beginPath();
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3.6, d.y + d.len);
      ctx.strokeStyle = `rgba(${col},${Math.min(0.48, d.a * gain)})`;
      ctx.lineWidth = 1.05;
      ctx.stroke();
    }
    for (let i = waterRings.length - 1; i >= 0; i--) {
      const r = waterRings[i];
      r.r += 1.05; r.a *= 0.95;
      if (r.r > r.maxR || r.a < 0.01) { waterRings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${c1},${r.a})`;
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }
  }

  /* ========================================================================= */
  /* 4 PRECISION NON-DISTRACTING SCI-FI RHYTHMIC MODES                         */
  /* ========================================================================= */

  /* SCI-FI 1: 量子声纹 (Quantum Pulse) — Ultra-Crisp Fine-Line Sci-Fi Interference Waves & Quantum Nodes */
  function drawQuantumPulse(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    const baseY = imm ? h * 0.82 : h - 106;
    const cols = [c1, c2, '56,189,248'];

    // Subtle baseline telemetry ruler ticks (leaves center 80% completely clear for reading!)
    const tickY = baseY + 18;
    const tickCount = 64;
    for (let i = 0; i <= tickCount; i++) {
      const frac = i / tickCount;
      const x = frac * w;
      const mirror = Math.abs(frac - 0.5) * 2;
      const bin = freqData ? Math.min(freqData.length - 1, Math.floor(mirror * freqData.length * 0.62)) : 0;
      const spec = freqData ? (freqData[bin] / 255) : 0.12;
      const th = (i % 4 === 0 ? 7 : 3.5) + spec * 18 * gain;
      const ta = Math.min(0.55, (light ? 0.18 : 0.34) * (0.35 + spec) * gain);
      ctx.strokeStyle = `rgba(${i % 2 === 0 ? c1 : c2},${ta})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, tickY);
      ctx.lineTo(x, tickY - th);
      ctx.stroke();
    }

    // Three razor-sharp phase-locked quantum sine + live waveform strings
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const nx = x / w;
        const env = Math.pow(Math.sin(nx * Math.PI), 0.85);
        const ws = waveSampleAt((nx + k * 0.13) % 1);
        const carrier = Math.sin(nx * (10 + k * 4) - t * (2.6 - k * 0.65) + swayAngle * 1.3);
        const amp = (16 + smoothBass * 44 + Math.max(0, beatSpring) * 24) * gain * env;
        const y = baseY - (ws * amp * 1.15 + carrier * amp * 0.42);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      const la = Math.min(0.86, (light ? 0.38 : (imm ? 0.72 : 0.52)) * (1 - k * 0.2) * gain);
      ctx.strokeStyle = `rgba(${cols[k]},${la})`;
      ctx.lineWidth = k === 0 ? 1.8 : 1.15;
      ctx.stroke();
    }

    // Subtle Vinyl-Centered Sci-Fi Quantum Ring in Full-Screen Immersive Mode (Strictly on left platter side!)
    if (imm) {
      const vx = w * 0.24, vy = h * 0.47;
      const vr = Math.min(w, h) * 0.24 * (1 + smoothBass * 0.08 + Math.max(0, beatSpring) * 0.05);
      ctx.strokeStyle = `rgba(${c2},${Math.min(0.45, 0.28 * gain)})`;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(vx, vy, vr, t * 0.3, t * 0.3 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /* SCI-FI 2: 星舰声环 (Halo HUD) — Jarvis-Inspired Concentric Precision Tech Rings & Micro-Needles */
  function drawHaloHud(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    // Anchor around vinyl platter in immersive mode so lyrics on the right remain 100% unobstructed!
    const cx = imm ? w * 0.245 : w * 0.54;
    const cy = imm ? h * 0.47 : h * 0.50;
    const baseR = Math.min(w, h) * (imm ? 0.235 : 0.22) * (1 + smoothBass * 0.06 + Math.max(0, beatSpring) * 0.045);

    ctx.translate(cx, cy);
    // Outer segmented telemetry arcs
    const arcs = [
      { r: baseR * 1.02, sp: 0.24, dash: [18, 10, 4, 10], col: c1, lw: 1.3 },
      { r: baseR * 1.18, sp: -0.18, dash: [36, 18], col: c2, lw: 1.1 },
      { r: baseR * 1.34, sp: 0.11, dash: [3, 9], col: '56,189,248', lw: 1.2 },
    ];
    for (const ac of arcs) {
      ctx.save();
      ctx.rotate(t * ac.sp + swayAngle * 0.14);
      ctx.setLineDash(ac.dash);
      ctx.strokeStyle = `rgba(${ac.col},${Math.min(0.56, (light ? 0.20 : (imm ? 0.44 : 0.28)) * gain)})`;
      ctx.lineWidth = ac.lw;
      ctx.beginPath();
      ctx.arc(0, 0, ac.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.setLineDash([]);

    // 72 Precision Radial Frequency Needles
    const count = 72;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + t * 0.08;
      const bin = freqData ? Math.min(freqData.length - 1, Math.floor(((i % 36) / 36) * freqData.length * 0.62)) : 0;
      const val = freqData ? (freqData[bin] / 255) : (0.14 + 0.06 * Math.sin(t * 2 + i));
      const len = (4 + val * 38 + Math.max(0, beatSpring) * 10) * gain;
      const r0 = baseR * 1.05;
      const col = i % 3 === 0 ? '56,189,248' : (i % 2 === 0 ? c1 : c2);
      const na = Math.min(0.76, (light ? 0.26 : (imm ? 0.58 : 0.34)) * (0.3 + val) * gain);
      ctx.strokeStyle = `rgba(${col},${na})`;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * (r0 + len), Math.sin(ang) * (r0 + len));
      ctx.stroke();
    }
    ctx.restore();
  }

  /* SCI-FI 3: 灵动边缘 (Edge Aurora) — VisionOS / Siri Perimeter Sonic Glow (0% Center Obstruction!) */
  function drawEdgeAurora(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const depth = (26 + smoothBass * 54 + Math.max(0, beatSpring) * 28) * gain;
    const baseA = Math.min(0.52, (light ? 0.18 : 0.36) * (0.65 + smoothBass * 0.85) * gain);
    const sweep = (Math.sin(t * 0.9) * 0.5 + 0.5);
    const colA = sweep > 0.5 ? c1 : c2;
    const colB = sweep > 0.5 ? c2 : c1;

    // Top edge glow
    const gt = ctx.createLinearGradient(0, 0, 0, depth);
    gt.addColorStop(0, `rgba(${colA},${baseA})`);
    gt.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gt;
    ctx.fillRect(0, 0, w, depth);

    // Bottom edge glow + subtle fine frequency wave along bottom border
    const gb = ctx.createLinearGradient(0, h, 0, h - depth * 1.25);
    gb.addColorStop(0, `rgba(${colB},${baseA * 1.1})`);
    gb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gb;
    ctx.fillRect(0, h - depth * 1.25, w, depth * 1.25);

    // Left & Right edge glows
    const gl = ctx.createLinearGradient(0, 0, depth * 0.9, 0);
    gl.addColorStop(0, `rgba(${c1},${baseA * 0.85})`);
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, depth * 0.9, h);

    const gr = ctx.createLinearGradient(w, 0, w - depth * 0.9, 0);
    gr.addColorStop(0, `rgba(${c2},${baseA * 0.85})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(w - depth * 0.9, 0, depth * 0.9, h);
    ctx.restore();
  }

  /* SCI-FI 4: 深空矩阵 (Matrix Wave) — 3D Floating Quantum Dot-Matrix Wave Field on Lower Horizon */
  function drawMatrixWave(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    const cols = 38, rows = 11;
    const horizonY = imm ? h * 0.68 : h * 0.73;

    for (let r = 0; r < rows; r++) {
      const rz = (r + 1) / rows; // 0 = far horizon, 1 = foreground
      const persp = Math.pow(rz, 1.55);
      const yBase = horizonY + persp * (h - horizonY - 24);
      const rowSpread = w * (0.62 + persp * 0.54);
      const xStart = (w - rowSpread) * 0.5 + swayAngle * 22 * persp;

      for (let c = 0; c < cols; c++) {
        const cf = c / (cols - 1);
        const x = xStart + cf * rowSpread;
        if (x < -10 || x > w + 10) continue;
        const distCenter = Math.hypot(cf - 0.5, rz - 0.45);
        const ripple = Math.sin(distCenter * 15 - t * 3.1) * (12 + smoothBass * 28 + Math.max(0, beatSpring) * 16) * gain * persp;
        const y = yBase - ripple;
        const dotR = (0.9 + persp * 1.8) * (1 + Math.max(0, beatSpring) * 0.35);
        const col = (c + r) % 2 === 0 ? c1 : c2;
        const da = Math.min(0.82, (light ? 0.28 : (imm ? 0.62 : 0.42)) * rz * gain);
        ctx.fillStyle = `rgba(${col},${da})`;
        ctx.beginPath();
        ctx.arc(x, y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function frame() {
    const active = effectiveMode();
    if (!ctx || active === 'off') { rafId = 0; return; }
    t += 0.016;
    sampleAudio();
    ctx.clearRect(0, 0, w, h);
    const gain = gainFactor();
    const [c1, c2] = getAccentRGB();
    const light = isLightMode();

    switch (active) {
      case 'quantum_pulse':   drawQuantumPulse(gain, c1, c2, light); break;
      case 'halo_hud':        drawHaloHud(gain, c1, c2, light); break;
      case 'edge_aurora':     drawEdgeAurora(gain, c1, c2, light); break;
      case 'matrix_wave':     drawMatrixWave(gain, c1, c2, light); break;
      case 'symphony_stage':  drawSymphonyStage(gain, c1, c2, light); break;
      case 'dancing_aurora':  drawDancingAurora(gain, c1, c2, light); break;
      case 'shanshui_wave':   drawShanshuiWave(gain, c1, c2, light); break;
      case 'vortex_galaxy':   drawVortexGalaxy(gain, c1, c2, light); break;
      case 'cyber_equalizer': drawCyberEqualizer(gain, c1, c2, light); break;
      case 'bloom_mandala':   drawBloomMandala(gain, c1, c2, light); break;
      case 'fluid_silk':      drawFluidSilk(gain, c1, c2, light); break;
      case 'starlight_orbit': drawStarlightOrbit(gain, c1, c2, light); break;
      case 'sound_lotus':     drawSoundLotus(gain, c1, c2, light); break;
      case 'ink_ripples':     drawInkRipples(gain, c1, c2, light); break;
      case 'prism_ribbons':   drawPrismRibbons(gain, c1, c2, light); break;
      case 'mesh_lava':       drawMeshLava(gain, c1, c2, light); break;
      case 'constellation':   drawConstellation(gain, c1, c2, light); break;
      case 'lantern_embers':  drawLanternEmbers(gain, light); break;
      case 'piano_keys':      drawPianoKeys(gain, c1, c2, light); break;
      case 'silk_wave':       drawSilkWave(gain, c1, c2, light); break;
      case 'radial_halo':     drawRadialHalo(gain, c1, c2, light); break;
      case 'nebula_warp':     drawNebulaWarp(gain, c1, c2, light); break;
      case 'cyber_grid':      drawCyberGrid(gain, c1, c2, light); break;
      case 'aurora_curtain':  drawAuroraCurtain(gain, c1, c2, light); break;
      case 'fireflies':       drawFireflies(gain, c1, light); break;
      case 'winter_snow':     drawWinterSnow(gain, light); break;
      case 'sakura_petals':   drawSakuraPetals(gain, light); break;
      case 'rain_ripples':    drawRainRipples(gain, c1, light); break;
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
    const active = effectiveMode();
    if (active === 'off') {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (ctx) ctx.clearRect(0, 0, w, h);
      const vs = document.getElementById('vinylStage');
      if (vs) vs.style.transform = '';
      canvas.style.opacity = '0';
      canvas.style.display = 'none';
      canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    canvas.style.display = 'block';
    canvas.style.opacity = '1';
    resize();
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  const api = {
    MODES: FX_MODES,
    init: start,
    getMode: () => effectiveMode(),
    getSavedMode: () => mode,
    getIntensity: () => intensity,
    setMode: (next) => {
      tempOverrideMode = '';
      mode = FX_MODES.some(m => m.id === next) ? next : 'off';
      localStorage.setItem('attune_fx_mode', mode);
      if (mode === 'off' && isImmersiveStage()) {
        localStorage.setItem('attune_imm_fx_manual_off', '1');
      } else if (mode !== 'off') {
        localStorage.removeItem('attune_imm_fx_manual_off');
      }
      start();
    },
    setImmersiveAutoStage: (active) => {
      if (active) {
        if (mode === 'off' && localStorage.getItem('attune_imm_fx_manual_off') !== '1') {
          tempOverrideMode = 'quantum_pulse';
          start();
        } else {
          resize();
        }
      } else {
        if (tempOverrideMode) {
          tempOverrideMode = '';
          const vs = document.getElementById('vinylStage');
          if (vs) vs.style.transform = '';
          start();
        }
      }
    },
    setIntensity: (next) => {
      intensity = ['soft', 'medium', 'vivid'].includes(next) ? next : 'medium';
      localStorage.setItem('attune_fx_intensity', intensity);
    },
  };
  global.AttuneFX = api;
  global.LyraFX = api;
})(window);
