'use strict';
/** Attune · 知音 — Live effects, gallery and quote cards have isolated render state. */
(function createRenderer(global, preview = false, banner = false) {
  if (!preview && document.documentElement.hasAttribute('data-settings-window')) {
    global.AttuneFX = {paintPreview: createRenderer(global, true)};
    return;
  }
  const FX_MODES = [
    { id: 'off',             name: '无场景',   desc: '保留壁纸和前景', stage: false, scifi: false },
    { id: 'sound_orbit',     name: '弦光轨道',   desc: '低音推开层层声环，高频点亮交织的光丝', stage: false, scifi: true },
    { id: 'warp_gate',       name: '曲速星门',   desc: '穿过层层空间舱门，蓝色光轨随节拍加速', stage: false, scifi: true },
    ...global.AttuneVoyage.modes,
    ...global.AttuneSpace.modes,
    { id: 'gravity_lens',    name: '引力透镜',   desc: '炽金吸积盘绕过暗影，光弧随低音舒展', stage: false, scifi: true },
    { id: 'orbital_city',    name: '轨道之城',   desc: '环形都市在星光下苏醒，列车掠过天际', stage: false, scifi: true },
    { id: 'halo_hud',        name: '星舰声环',   desc: '环形频谱环绕唱片随节拍伸缩', stage: false, scifi: true },
    { id: 'matrix_wave',     name: '深空矩阵',   desc: '地平线下的点阵随低音起伏', stage: false, scifi: true },
    { id: 'luminous_tide',   name: '光纤潮汐',   desc: '层叠光丝随低音起伏，星点沿曲线滑行', stage: true, scifi: false },
    { id: 'moonlit_bay',     name: '月下星湾',   desc: '弦月映照海湾，波光随旋律明灭', stage: true, scifi: false },
    { id: 'piano_keys',      name: '琴键声浪',   desc: '明亮的琴键随节奏跃动', stage: true, scifi: false },
    { id: 'nebula_warp',     name: '星海跃迁',   desc: '穿行于随节拍加速的星尘之间', stage: true, scifi: false },
    { id: 'constellation',   name: '知音星图',   desc: '移动鼠标，让星群连成星座', stage: false, scifi: false },
    { id: 'mesh_lava',       name: '流体极光',   desc: '朦胧色彩交融，缓缓流动', stage: false, scifi: false },
    { id: 'edge_aurora',     name: '灵动边缘',   desc: '柔光沿四周流动，留出阅读空间', stage: false, scifi: false },
    { id: 'ink_ripples',     name: '高山流水',   desc: '水墨远山前荡起点点涟漪', stage: false, scifi: false },
  ];

  let canvas = null;
  let ctx = null;
  const WEATHER = global.AttuneWeather.modes;
  const mobile = !preview && document.body.hasAttribute('data-active-tab');
  let weatherCanvas, weatherCtx;
  const level = value => ['soft', 'medium', 'vivid'].includes(value) ? value : 'medium';
  const saved = key => preview ? null : localStorage.getItem('attune_' + key);
  const savedMode = saved('fx_mode') || (!preview && localStorage.getItem('lyra_fx_mode'));
  const legacy = savedMode === 'cyber_particles' ? 'fireflies' : savedMode;
  // Migrate a previous single-layer choice once. Explicit off always wins.
  const savedWeather = saved('fx_weather') ?? legacy;
  let weather = WEATHER.some(m => m.id === savedWeather) ? savedWeather : 'off';
  let mode = FX_MODES.some(m => m.id === savedMode) ? savedMode : 'off';
  if (!preview && savedMode && mode !== savedMode) {
    if (saved('fx_weather') === null) localStorage.setItem('attune_fx_weather', weather);
    localStorage.setItem('attune_fx_mode', 'off');
  }
  let intensity = preview ? 'vivid' : level(saved('fx_intensity') || localStorage.getItem('lyra_fx_intensity'));
  let weatherIntensity = preview ? 'vivid' : level(saved('fx_weather_intensity'));
  // One renderer, two persistent profiles. Older mobile versions only drew
  // effects on the player. Desktop shared a single choice across both views.
  const original = {mode, weather, intensity, weatherIntensity};
  const separateKey = mobile ? 'attune_mobile_global_fx' : 'attune_player_fx';
  const legacyScope = mobile ? 'player' : 'app';
  let separate;
  if (!preview) {
    try { separate = JSON.parse(localStorage.getItem(separateKey)); } catch {}
  }
  if (!separate || typeof separate !== 'object') {
    separate = mobile ? {...original, mode:'off', weather:'off'} : {...original};
    if (!preview) localStorage.setItem(separateKey, JSON.stringify(separate));
  }
  const profiles = {
    [legacyScope]: original,
    [mobile ? 'app' : 'player']: {
      mode: FX_MODES.some(m => m.id === separate.mode) ? separate.mode : 'off',
      weather: WEATHER.some(m => m.id === separate.weather) ? separate.weather : 'off',
      intensity: level(separate.intensity), weatherIntensity: level(separate.weatherIntensity),
    },
  };
  let scope = legacyScope;
  let solidPlayer = saved('player_fx_on_solid') === '1';
  function persist() {
    profiles[scope] = {mode, weather, intensity, weatherIntensity};
    if (scope !== legacyScope) {
      localStorage.setItem(separateKey, JSON.stringify(profiles[scope]));
    } else {
      localStorage.setItem('attune_fx_mode', mode);
      localStorage.setItem('attune_fx_weather', weather);
      localStorage.setItem('attune_fx_intensity', intensity);
      localStorage.setItem('attune_fx_weather_intensity', weatherIntensity);
    }
  }
  function setScope(next) {
    if (next === scope || !['app','player'].includes(next)) return;
    scope = next;
    ({mode, weather, intensity, weatherIntensity} = profiles[scope]);
    layoutDirty = true;
    start();
  }
  function canShow() {
    return !document.documentElement.hasAttribute('data-surface') || (scope === 'player' && solidPlayer);
  }
  const reducedMotion = !preview && global.matchMedia('(prefers-reduced-motion: reduce)');
  const lightScheme = !preview && global.matchMedia('(prefers-color-scheme: light)');
  let rafId = 0, lastFrame = 0, lastTick = 0, frameStep = 1;
  let layoutDirty = true, sidebarWidth = 212, lightMode = false;
  let accent = ['94,92,230', '94,234,212'];
  let vinyl = null, flight = 0;
  let w = 0, h = 0;
  let t = 0;
  let mouseX = 0.5, mouseY = 0.5;

  let freqData = null, previousBins = null;
  let orbitBasis = new Float32Array(0);
  let fluxFloor = .01, fluxDeviation = .01;
  let smoothBass = 0, smoothMid = 0, smoothHigh = 0;
  let rollingBassAvg = 0.18, rollingPeak = 0.45, lastBass = 0;
  let motion = 0;
  let beatPulse = 0;       // Instant onset impulse [0..1.4]
  let beatSpring = 0;      // Spring-damped bounce displacement
  let beatVel = 0;         // Spring velocity
  let beatDir = 1;         // Alternates +1 / -1 on every beat for rhythmic left/right dancing sway!
  let swayAngle = 0;       // Smoothly damped left-right dance sway [-1..+1]
  let swayTarget = 0;
  let beatCooldown = 0;

  const stars = [];
  const inkRings = [];
  const meshOrbs = [];
  const nodes = [];
  const pianoSmooth = new Float32Array(56);
  const pianoPeaks = new Float32Array(56);
  const haloSmooth = new Float32Array(64);


  function initPools() {
    const W = w || 1280, H = h || 820;
    stars.length = 0;
    for (let i = 0; i < 140; i++) {
      stars.push({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: 0.08 + Math.random() * 0.92, tint: i % 3 });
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
    inkRings.length = 0;
  }

  function isImmersiveStage() {
    return preview || document.body.classList.contains('immersive-active');
  }

  function isLightMode() {
    if (isImmersiveStage() && !document.documentElement.hasAttribute('data-surface')) return false; // Immersive stage always renders on rich dark backdrop
    const pol = document.documentElement.getAttribute('data-polarity');
    if (pol === 'light') return true;
    if (pol === 'dark') return false;
    const th = document.documentElement.getAttribute('data-theme') || 'system';
    if (['light', 'paper', 'mist_blue', 'sakura_glass', 'mint_dew', 'lavender_frost', 'jade_tide', 'silk_dawn'].includes(th)) return true;
    if (th === 'system') return lightScheme.matches;
    return false;
  }


  function resizeLayer(target, context, budget) {
    if (!target || target.hidden) return;
    const scale = Math.min(global.devicePixelRatio || 1, 2, Math.sqrt(budget / (w * h)));
    const width = Math.ceil(w * scale), height = Math.ceil(h * scale);
    if (target.width === width && target.height === height) return;
    target.width = width;
    target.height = height;
    context.setTransform(width / w, 0, 0, height / h, 0, 0);
  }

  // Fade around actual lyric bounds, including alternate layouts and resized docks.
  function readingMask() {
    if (mobile) return document.body.classList.contains('mob-lyrics-open')
      ? 'radial-gradient(ellipse 65% 68% at 50% 48%, #0001 24%, #0004 58%, #000 100%)'
      : 'linear-gradient(#0009, #000 19%, #000 56%, #0005 73%, #0008)';
    const lyrics = isImmersiveStage() ? document.getElementById('immersiveLyricsScroll') : document.querySelector('#lyricsCol.open');
    const box = lyrics?.getBoundingClientRect();
    if (!box?.width || !box.height) return '';
    const alignment = getComputedStyle(lyrics).textAlign;
    const left = isImmersiveStage() && (alignment === 'left' || alignment === 'start');
    const right = isImmersiveStage() && (alignment === 'right' || alignment === 'end');
    // Most lines occupy only part of the column. Leave the opposite edge clear
    // for the vanishing point, without moving the mask on each lyric change.
    const portion = left || right ? Math.min(0.5, Math.max(0.24, 165 / box.width)) : 0.5;
    const cx = Math.round(box.x + box.width * (right ? 1 - portion : portion));
    const cy = Math.round(box.y + box.height / 2);
    const rx = Math.round(box.width * portion * 1.9), ry = Math.round(box.height * 0.73);
    return 'radial-gradient(ellipse ' + rx + 'px ' + ry + 'px at ' + cx + 'px ' + cy + 'px, #0001 19%, #0004 54%, #000 96%)';
  }

  function updateLayout() {
    layoutDirty = false;
    const width = global.innerWidth || 1280, height = global.innerHeight || 820;
    const resized = w !== width || h !== height;
    w = width;
    h = height;
    const cs = getComputedStyle(document.documentElement);
    sidebarWidth = mobile ? 0 : parseFloat(cs.getPropertyValue('--sidebar-w')) || 212;
    accent = ['--cover-rgb', '--cover-rgb2'].map((key, i) =>
      cs.getPropertyValue(key).trim() || (i ? '94,234,212' : '94,92,230'));
    lightMode = isLightMode();

    const mask = readingMask();
    const box = isImmersiveStage() && document.getElementById('vinylStage')?.getBoundingClientRect();
    vinyl = box?.width ? { x: box.x + box.width / 2, y: box.y + box.height / 2, radius: box.width / 2 } : null;
    canvas.style.webkitMaskImage = canvas.style.maskImage = mobile ? '' : mask;
    const controls = 'linear-gradient(#0008, #000 13%, #000 80%, #0005 92%)';
    const frontMask = mobile ? mask : mask ? mask + ', ' + controls : controls;
    weatherCanvas.style.webkitMaskImage = weatherCanvas.style.maskImage = frontMask;
    resizeLayer(canvas, ctx, intensity === 'soft' ? 1600000 : 3000000);
    resizeLayer(weatherCanvas, weatherCtx, 1900000);
    if (resized) initPools();
  }

  function gainFactor() {
    const base = intensity === 'soft' ? 0.56 : (intensity === 'vivid' ? 1.24 : 0.86);
    // Keep normal reading views calm & non-distracting; unleash richer clarity in full-screen immersive stage
    return isImmersiveStage() ? base * 1.12 : mobile ? base : base * 0.72;
  }

  function ease(fraction) {
    return frameStep === 1 ? fraction : 1 - Math.pow(1 - fraction, frameStep);
  }

  function sampleAudio(playing) {
    const an = global.__attuneAnalyser || global.__lyraAnalyser;
    beatCooldown = Math.max(0, beatCooldown - frameStep);

    if (an && playing) {
      const binCount = an.frequencyBinCount;
      if (!freqData || freqData.length !== binCount) {
        freqData = new Uint8Array(binCount);
        previousBins = new Uint8Array(binCount);
      }
      an.getByteFrequencyData(freqData);

      let sub = 0, lowMid = 0, hiMid = 0, treb = 0;
      // Map real FFT bins to frequency bands. At 48 kHz with 512 samples a bin spans 93.75 Hz.
      const hzPerBin = (an.context?.sampleRate || 48000) / (binCount * 2);
      const subEnd = Math.min(binCount - 3, Math.max(2, Math.ceil(250 / hzPerBin)));
      const midStart = subEnd;
      const midEnd = Math.min(binCount - 2, Math.max(subEnd + 1, Math.ceil(750 / hzPerBin)));
      const vEnd = Math.min(binCount - 1, Math.max(midEnd + 1, Math.ceil(4000 / hzPerBin)));
      for (let i = 0; i < subEnd; i++) sub += freqData[i];
      for (let i = midStart; i < midEnd; i++) lowMid += freqData[i];
      for (let i = midEnd; i < vEnd; i++) hiMid += freqData[i];
      // Avoid diluting the upper band with silence above the codec cutoff.
      const trebleEnd = Math.min(binCount, Math.max(vEnd + 1, Math.ceil(12000 / hzPerBin)));
      for (let i = vEnd; i < trebleEnd; i++) treb += freqData[i];

      const rawBass = sub / (subEnd * 255);
      const rawMid = (lowMid / ((midEnd - midStart) * 255)) * 0.45 + (hiMid / ((vEnd - midEnd) * 255)) * 0.55;
      const rawHigh = treb / ((trebleEnd - vEnd) * 255);

      // Adaptive dynamic range normalization so quiet folk & loud rock both dance vividly!
      rollingPeak = Math.max(0.28, rollingPeak * Math.pow(0.996, frameStep), rawBass, rawMid);
      const normScale = Math.min(1.85, 0.88 / rollingPeak);
      const nBass = Math.min(1.15, Math.pow(rawBass * normScale, 1.25));
      const nMid = Math.min(1.1, rawMid * normScale);
      const nHigh = Math.min(1.1, rawHigh * normScale * 1.22);

      // Measure positive spectral flux up to 8 kHz. Scale the onset gate
      // by the recent mean and deviation so a sustained bass note does not
      // retrigger, and the attack of a quieter snare can still register.
      const upper = Math.min(binCount,Math.ceil(8000/hzPerBin));
      let rise=0;
      for (let i=1;i<upper;i++) rise+=Math.max(0,freqData[i]-previousBins[i]);
      previousBins.set(freqData);
      const flux=rise/(255*Math.max(1,upper-1));
      const bassAttack=Math.max(0,nBass-rollingBassAvg);
      const transient = nBass - lastBass;
      lastBass = nBass;
      rollingBassAvg+=(nBass-rollingBassAvg)*ease(.15);
      const threshold=Math.max(.016,fluxFloor+1.6*fluxDeviation);
      fluxDeviation+=(Math.abs(flux-fluxFloor)-fluxDeviation)*ease(.042);
      fluxFloor+=(flux-fluxFloor)*ease(.051);

      smoothBass += (nBass - smoothBass) * ease(0.36);
      smoothMid += (nMid - smoothMid) * ease(0.28);
      smoothHigh += (nHigh - smoothHigh) * ease(0.32);

      if (beatCooldown===0 && (flux>threshold || (transient>.04 && bassAttack>.105 && nBass>0.20))) {
        const strength=Math.min(1.25,.36+Math.max(0,flux-threshold)*4.2+bassAttack*1.8);
        beatPulse = Math.max(beatPulse, strength);
        beatVel += strength * 0.24;
        beatDir *= -1;
        swayTarget = beatDir * Math.min(1.0, 0.38 + strength * 0.55);
        beatCooldown = 8; // ~130ms min gap between distinct kick triggers
      }
    } else {
      // Do not leave a frozen waveform or report a false beat while paused.
      freqData = null;
      previousBins = null;
      fluxFloor = fluxDeviation = .01;
      rollingBassAvg = .18;
      lastBass = 0;
      rollingPeak = .45;
      beatCooldown = beatPulse = beatSpring = beatVel = 0;
      const idle = 0, decay = ease(.18);
      smoothBass += (idle - smoothBass) * decay;
      smoothMid += (idle * 0.8 - smoothMid) * decay;
      smoothHigh += (idle * 0.5 - smoothHigh) * decay;
      swayTarget *= 1 - decay;
    }

    // Underdamped harmonic spring physics for juicy dance bounce & left-right sway!
    for (let left = frameStep; left > 0; left -= 1) {
      const dt = Math.min(1, left);
      beatVel += (-beatSpring * 0.22 - beatVel * 0.19) * dt;
      beatSpring = Math.max(-0.35, Math.min(1.35, beatSpring + beatVel * dt));
    }
    beatPulse *= Math.pow(0.88, frameStep);
    swayTarget *= Math.pow(0.965, frameStep);
    swayAngle += (swayTarget + Math.sin(t * 1.35) * (0.14 + smoothMid * 0.28) - swayAngle) * ease(0.09);

    // Subtle vinyl platter bass breathing in Full-Screen Immersive mode
    if (!canvas.hidden && isImmersiveStage()) {
      const vs = document.getElementById('vinylStage');
      if (vs) {
        const sc = 1 + Math.max(0, beatSpring * 0.018 + smoothBass * 0.012);
        const transform = playing && an ? `scale(${sc.toFixed(4)})` : '';
        if (vs.style.transform !== transform) vs.style.transform = transform;
      }
    }
  }

  function roundedBox(x, y, width, height, radii) {
    // Older WebKit builds still need to display the spectrum and sky lanterns.
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, radii);
    else ctx.rect(x, y, width, height);
  }

  // A flat, low-cost elliptical glow. The transparent stop retains its hue on WebKit.
  function glow(x, y, rx, ry, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(0.42, `rgba(${color},${alpha * 0.4})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function stardust(gain, light, ceiling = 1) {
    const count = intensity === 'soft' ? 72 : 140;
    ctx.save();
    ctx.fillStyle = light ? '#465e96' : '#f0faff';
    for (let i = 0; i < count; i++) {
      const s = stars[i];
      const x = (s.x + 1) * w / 2 + Math.cos(i + t * 0.095) * s.z * 8;
      const y = (s.y + 1) * h * ceiling / 2 + Math.sin(i + t * 0.14) * s.z * 6;
      const r = (0.3 + s.z * s.z) * (preview ? 1.6 : 1);
      const blink = 0.5 + Math.sin(i * 11 + t * (0.55 + s.z)) * 0.32;
      ctx.globalAlpha = Math.min(0.94, gain * (blink + smoothHigh * 0.3) * (light ? 0.6 : 1));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (s.z > 0.92 && i % 3 === 0) {
        glow(x, y, 9, 9, light ? '80,82,180' : '190,223,255', 0.44);
        ctx.fillRect(x - 4 * r, y - 0.42, 8 * r, 0.84);
        ctx.fillRect(x - 0.42, y - 4 * r, 0.84, 8 * r);
      }
    }
    ctx.restore();
  }

  // 光纤潮汐. A sheaf of filaments twists in depth, with one glint moving along each strand.
  function drawLuminousTide(gain, c1, c2, light) {
    const imm = isImmersiveStage(), soft = intensity === 'soft';
    const pulse = Math.max(0, beatSpring), power = 0.9 + smoothMid * 0.2;
    const strength = Math.min(1.25, gain * (light ? 0.68 : 1));
    const tide = (0.09 + smoothBass * 0.035 + pulse * 0.018) * (imm ? 1 : 0.7);
    const aqua = light ? '24,146,153' : '108,235,231';
    const lilac = light ? '115,72,198' : '185,146,255';
    const warm = light ? '206,114,90' : '255,207,161';
    ctx.save();
    if (imm && !(banner && light)) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, 'rgba(11,16,45,.50)');
      sky.addColorStop(0.6, 'rgba(7,14,42,.26)');
      sky.addColorStop(1, 'rgba(16,20,57,.76)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
    }
    glow(w * 0.12, h * 0.13, w * 0.52, h * 0.65, c1, strength * 0.34);
    glow(w * 0.28, h * 0.84, w * 0.52, h * 0.47, aqua, strength * 0.22);
    glow(w * 0.88, h * 0.69, w * 0.4, h * 0.52, lilac, strength * 0.31);
    stardust(strength * 0.72, light);

    // The same curve drives the luminous point and strand, so the two never separate.
    const strands = preview ? 16 : (soft ? 14 : Math.min(36, Math.max(22, Math.round(w / 46))));
    const segments = Math.min(176, Math.max(60, Math.round(w / (soft || preview ? 15 : 10))));
    for (let layer = 0; layer < 3; layer++) {
      const top = layer === 0, rear = layer === 1;
      const origin = top ? (imm ? 0.035 : 0.012) : (rear ? 0.742 : 0.82);
      const band = top ? 0.68 : (rear ? 1.1 : 0.95);
      const phase = t * (top ? 0.22 : (rear ? 0.33 : -0.26)) + swayAngle * 0.18;
      const phase2 = layer * 2.35 - phase * 0.7;
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      const palette = top ? [aqua, c1, lilac, c2, warm] :
        (rear ? [c1, lilac, aqua, c2, lilac] : [aqua, '83,154,255', lilac, warm, aqua]);
      palette.forEach((col, i) => grad.addColorStop(i / 4, `rgb(${col})`));
      ctx.strokeStyle = grad;
      ctx.fillStyle = light ? '#3e5194' : '#fff9e7';
      const center = origin + (imm || top ? 0 : 0.035);
      const lines = top ? Math.ceil(strands * 0.63) : strands;
      const lineGain = strength * (top ? 0.48 : (rear ? 0.68 : 1)) * power;
      for (let i = 0; i < lines; i++) {
        const depth = i / (lines - 1) - 0.5;
        const fold = phase + depth * (1.7 + smoothMid * 0.38) + layer * 1.8;
        const curve = x => h * (center + band * (
          tide * Math.sin(x * 6 + fold) +
          0.071 * Math.cos(x * 9.3 + phase2 + depth * 2.4) +
          0.024 * Math.sin(x * 13.6 - phase + depth * 4.5) +
          depth * 0.12 + (x - 0.5) * (rear ? -0.15 : 0.09)
        ));
        ctx.beginPath();
        ctx.moveTo(0, curve(0));
        for (let j = 1; j <= segments; j++) {
          const u = j / segments;
          ctx.lineTo(w * u, curve(u));
        }
        const lead = i === 0 || i === lines - 1;
        ctx.globalAlpha = Math.min(0.94, lineGain * (lead ? 0.91 : (0.33 + 0.14 * Math.cos(depth * 6.28))));
        ctx.lineWidth = (lead ? 1.3 : 0.82) * (preview ? 2.15 : 1);
        ctx.stroke();
        if (lead) {
          ctx.globalAlpha = lineGain * 0.08;
          ctx.lineWidth = 6 + smoothBass * 3;
          ctx.stroke();
        }
        const u = (i * 0.618 + layer * 0.217 + t * (0.032 + (depth + 0.5) * 0.035)) % 1;
        const x = w * u, y = curve(u);
        const r = (i % 6 === 0 ? 1.95 : 0.95) * (1 + smoothHigh * 0.45) * (preview ? 1.6 : 1);
        ctx.globalAlpha = Math.min(1, lineGain * (0.82 + 0.18 * Math.sin(t + i)));
        if (i % 6 === 0) glow(x, y, r * 6, r * 6, palette[Math.round(u * 4)], 0.8);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 月下星湾. A warm crescent above a cool horizon, with perspective-compressed reflections.
  function drawMoonlitBay(gain, c1, c2, light) {
    const imm = isImmersiveStage(), soft = intensity === 'soft';
    const size = Math.min(w, h), horizon = h * (imm ? 0.765 : 0.795);
    const x = w * (preview ? 0.75 : Math.min(0.862, 1 - size / w * 0.195)), y = h * (preview ? 0.31 : 0.245);
    const r = size * (preview ? 0.113 : 0.067);
    const strength = Math.min(1.1, gain * (light ? 0.72 : 1));
    const gold = light ? '202,121,66' : '255,221,170';
    const sea = light ? '58,91,167' : '108,176,241';
    const mist = light ? '120,96,169' : '199,172,239';
    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, light ? '#c4ceff' : '#071332');
    sky.addColorStop(0.59, light ? '#dadcf8' : '#253764');
    sky.addColorStop(horizon / h, light ? '#ffe8bd' : '#8b6893');
    sky.addColorStop(horizon / h + 0.01, light ? '#bfd3ef' : '#394e77');
    sky.addColorStop(1, light ? '#9dbed6' : '#061330');
    ctx.fillStyle = sky;
    ctx.globalAlpha = (imm ? 0.89 : 0.38) * Math.min(1, strength);
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    glow(w * 0.12, h * 0.15, w * 0.43, h * 0.55, c1, strength * 0.28);
    glow(x, horizon, w * 0.38, h * 0.32, gold, strength * (0.38 + smoothMid * 0.16));
    glow(x, y, r * 4.8, r * 4.8, mist, strength * 0.3);
    glow(x, y, r * 2.2, r * 2.2, gold, strength * (0.26 + smoothBass * 0.12));
    stardust(strength, light, horizon / h - 0.03);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.43);
    ctx.fillStyle = light ? '#5b658f' : '#132650';
    ctx.globalAlpha = 0.52 * strength;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, strength);
    ctx.fillStyle = light ? '#bd753c' : '#fff0d4';
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI * 0.43, Math.PI * 1.57);
    ctx.bezierCurveTo(-0.84 * r, -0.74 * r, -0.84 * r, 0.74 * r, 0.218 * r, 0.976 * r);
    ctx.fill();
    for (let i = 0; i < 2; i++) {
      const rx = r * (2.12 + i * 0.66), ry = r * (1.17 + i * 0.32);
      const theta = (t * 0.083 + 0.7) * (i ? 1 : -1);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${gold},${i ? 0.21 : 0.38})`;
      ctx.lineWidth = preview ? 1.55 : 0.85;
      ctx.stroke();
      const px = rx * Math.cos(theta), py = ry * Math.sin(theta);
      glow(px, py, r * 0.23, r * 0.23, gold, 0.9);
      ctx.beginPath();
      ctx.arc(px, py, r * 0.044, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Slightly different spatial frequencies keep the successive shorelines distinct.
    for (let k = 0; k < 3; k++) {
      const base = horizon + k * h * 0.024;
      ctx.beginPath();
      ctx.moveTo(0, base);
      for (let i = 0; i <= 180; i++) {
        const u = i / 180, p = u + k * 0.27 + Math.sin(t * 0.06) * 0.004;
        const ridge = 0.55 + 0.22 * Math.sin(p * 20) + 0.13 * Math.cos(41 * p) +
          0.062 * Math.sin(83 * p) + 0.026 * Math.cos(156 * p) + 0.01 * Math.sin(320 * p);
        const coast = Math.max(0, Math.abs(u - x / w) - k * 0.072);
        ctx.lineTo(w * u, base - h * ridge * coast * 0.39);
      }
      ctx.lineTo(w, base);
      ctx.fillStyle = light ? ['#98a2d8', '#7885bc', '#425f92'][k] : ['#384577', '#182d57', '#091b3d'][k];
      ctx.globalAlpha = strength * (0.54 + k * 0.14);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    glow(x, horizon, w * 0.22, h * 0.022, gold, strength * 0.67);
    glow(x, (horizon + h) / 2, r * 1.9, h - horizon, gold, strength * 0.19);
    const rows = soft ? 44 : 82;
    ctx.lineCap = 'round';
    for (let i = 0; i < rows; i++) {
      const z = (i + 0.5) / rows, depth = z * z;
      const phase = i * 23.6 + t * (0.85 + depth * 0.68);
      const wave = Math.sin(phase);
      const py = horizon + (h - horizon) * depth + wave * depth * 1.45;
      const px = x + r * (0.22 + depth * 0.7) * (Math.cos(i * 5.8) + wave * 0.45);
      const len = r * (1.4 - depth * 0.8) * (0.6 + 0.4 * Math.sin(phase * 0.63));
      ctx.lineWidth = (0.56 + depth * 1.15) * (preview ? 1.8 : 1);
      ctx.strokeStyle = `rgb(${gold})`;
      ctx.globalAlpha = Math.min(1, strength * (0.48 + smoothHigh * 0.73 + wave * 0.32));
      ctx.beginPath();
      ctx.moveTo(px - len, py);
      ctx.lineTo(px + len, py);
      ctx.stroke();
      ctx.strokeStyle = `rgb(${i % 2 ? sea : c2})`;
      ctx.globalAlpha = strength * (0.15 + wave * 0.1);
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const u = ((i * 0.31 + j * 0.61) % 1) * w + wave * 8;
        if (py < horizon + 0.048 * h && Math.abs(u - x) > w * 0.14) continue;
        ctx.moveTo(u, py);
        ctx.lineTo(u + w * (0.016 + depth * 0.08), py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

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
    if (!banner && (beatPulse > 0.32 || Math.random() < 0.03 * frameStep) && inkRings.length < 16) {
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
      rg.r += (1.35 + smoothMid * 2.1 * gain) * frameStep;
      rg.a *= Math.pow(0.985, frameStep);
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
      p.ph += 0.03 * frameStep;
      p.x += (p.vx * speed + swayAngle * 0.55) * frameStep;
      p.y += p.vy * speed * frameStep;
      if (p.x < 0 || p.x > w) { p.vx = Math.abs(p.vx) * (p.x < 0 ? 1 : -1); p.x = Math.max(0, Math.min(w, p.x)); }
      if (p.y < 0 || p.y > h) { p.vy = Math.abs(p.vy) * (p.y < 0 ? 1 : -1); p.y = Math.max(0, Math.min(h, p.y)); }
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
        const d2 = dx * dx + dy * dy;
        if (d2 < maxDist * maxDist) {
          const d = Math.sqrt(d2);
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(${c1},${(1 - d / maxDist) * (light ? 0.16 : 0.28) * gain})`;
          ctx.stroke();
        }
      }
    }
  }

  function drawPianoKeys(gain, c1, c2, light) {
    const count = pianoSmooth.length;
    const leftPad = isImmersiveStage() ? 48 : (sidebarWidth + 18);
    const rightPad = 24;
    const usableW = Math.max(240, w - leftPad - rightPad);
    const gap = 5, attack = ease(0.34);
    const keyW = Math.max(4, (usableW - gap * (count - 1)) / count);
    const baseY = h - 94;

    for (let i = 0; i < count; i++) {
      let target = 0.04 + 0.025 * Math.sin(t * 2.2 + i * 0.35);
      if (freqData) {
        const binIdx = Math.min(freqData.length - 1, Math.floor((i / count) * freqData.length * 0.72));
        target = Math.max(target, freqData[binIdx] / 255);
      }
      if (banner) pianoPeaks[i] = pianoSmooth[i] = target;
      else {
        pianoSmooth[i] += (target - pianoSmooth[i]) * attack;
        pianoPeaks[i] = Math.max(pianoSmooth[i], pianoPeaks[i] - 0.009 * frameStep);
      }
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
      roundedBox(x, y, keyW, barH, [r, r, 1, 1]);
      ctx.fill();

      ctx.fillStyle = light ? `rgba(${col},${Math.min(0.9, topA * 1.3)})` : `rgba(255,255,255,${Math.min(0.9, (0.4 + v * 0.6) * gain)})`;
      ctx.beginPath();
      roundedBox(x, baseY - peakH, keyW, 2.8, 2);
      ctx.fill();
    }
  }

  function drawNebulaWarp(gain, c1, c2, light) {
    const cx = w * (banner ? 0.75 : isImmersiveStage() ? 0.50 : 0.54) + swayAngle * 35;
    const cy = h * 0.48 - beatSpring * 10;
    const speed = (0.0055 + smoothBass * 0.032 + Math.max(0, beatSpring) * 0.022) * gain;
    for (const s of stars) {
      const prevZ = s.z;
      s.z -= speed * frameStep;
      if (s.z <= 0.03) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1.0; continue; }
      const px = cx + (s.x / prevZ) * w * 0.44, py = cy + (s.y / prevZ) * h * 0.44;
      const nx = cx + (s.x / s.z) * w * 0.44, ny = cy + (s.y / s.z) * h * 0.44;
      if (nx < -20 || nx > w + 20 || ny < -20 || ny > h + 20) { s.z = 1.0; continue; }
      const alpha = Math.min(0.84, (1 - s.z) * (light ? 0.48 : 0.76) * gain);
      const col = s.tint === 0 ? c1 : (s.tint === 1 ? c2 : (light ? '90,105,155' : '240,246,255'));
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(nx, ny);
      ctx.strokeStyle = `rgba(${col},${alpha})`;
      ctx.lineWidth = Math.max(0.9, (1 - s.z) * 2.8) * (preview ? 1.8 : 1);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  const TAU = Math.PI * 2;
  function scatter(i) {
    const value = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function spaceBackdrop(gain, tint, light, upper = 1) {
    const stage = isImmersiveStage() || (mobile && !light);
    const power = Math.min(1.25, gain) * (stage ? 1 : light ? 0.51 : 0.7);
    if (stage && !(banner && light)) {
      ctx.fillStyle = `rgba(3,6,20,${Math.min(0.87, 0.47 + 0.31 * power)})`;
      ctx.fillRect(0, 0, w, h);
    }
    glow(w * 0.24, h * 0.18, w * 0.68, h * 0.7, tint, power * 0.14);
    stardust(power * 0.79, light, upper);
    return power;
  }

  function phoneCenter() {
    return w >= 560 && w > h ? [0.28, 0.44] : [0.5, 0.31];
  }
  // In immersive view the vinyl takes the place of the dark core.
  function drawGravityLens(gain, tint, light) {
    const power = spaceBackdrop(gain, tint, light);
    const record = isImmersiveStage() && vinyl;
    const x = record ? vinyl.x : w * (mobile ? phoneCenter()[0] : banner ? 0.75 : preview ? 0.5 : 0.67);
    const y = record ? vinyl.y : h * (mobile ? phoneCenter()[1] : preview ? 0.5 : 0.45);
    const r = (record ? vinyl.radius * 1.05 : Math.min(w, h) * (preview ? 0.236 : 0.188))
      * (1 + Math.max(0, beatSpring) * 0.021);
    const hot = light ? '191,82,17' : '255,170,72';
    const gold = light ? '148,61,21' : '255,239,188';
    const ember = light ? '210,78,64' : '247,82,30';
    const pulse = 1 + smoothMid * 0.28 + beatPulse * 0.14;
    const count = intensity === 'soft' ? 16 : preview ? 25 : 34;
    ctx.translate(x, y);
    ctx.rotate(-0.18 + 0.042 * Math.sin(t * 0.23) + 0.017 * swayAngle);
    glow(0, 0, r * 3.8, r * 2.65, ember, power * 0.34);
    glow(0, 0, r * 5.9, r * 0.58, hot, power * 0.41 * pulse);
    const ring = ctx.createRadialGradient(0, 0, r * 0.92, 0, 0, r * 1.62);
    ring.addColorStop(0, `rgba(${gold},0)`);
    ring.addColorStop(0.12, `rgba(${gold},.97)`);
    ring.addColorStop(0.17, `rgba(${hot},.76)`);
    ring.addColorStop(0.38, `rgba(${ember},.3)`);
    ring.addColorStop(1, `rgba(${ember},0)`);
    ctx.globalAlpha = Math.min(1, power);
    ctx.fillStyle = ring;
    ctx.fillRect(-r * 1.62, -r * 1.62, r * 3.24, r * 3.24);
    const rim = ctx.createLinearGradient(-4 * r, 0, 4 * r, 0);
    const knots = ctx.createLinearGradient(-4 * r, 0, 4 * r, 0);
    knots.addColorStop(0, `rgba(${gold},0)`);
    knots.addColorStop(0.5, `rgba(${gold},1)`);
    knots.addColorStop(1, `rgba(${gold},0)`);
    for (const [u, c, a] of [[0, ember, 0], [0.18, hot, 0.75], [0.34, gold, 1], [0.63, hot, 0.98], [0.82, ember, 0.68], [1, ember, 0]]) {
      rim.addColorStop(u, `rgba(${c},${a})`);
    }
    ctx.strokeStyle = rim;
    for (const side of [-1, 1]) {
      const span = side < 0 ? 0.54 : 0.21;
      for (let i = 0; i < count; i++) {
        const u = i / count, jitter = 0.014 * Math.sin(i * 3.81 + flight * 1.8);
        const a = r * (1.03 + u * span + jitter + 0.03 * smoothBass);
        const b = side * r * (1.02 + u * span * pulse + jitter);
        const lip = (u - 0.5) * r * 0.26;
        ctx.beginPath();
        ctx.moveTo(-4 * r, lip);
        ctx.bezierCurveTo(-a * 0.74, lip, -a * 1.11, b, 0, b);
        ctx.bezierCurveTo(a * 1.11, b, a * 0.74, lip, 4 * r, lip);
        ctx.lineWidth = Math.max(0.74, (0.018 - 0.007 * u) * r);
        ctx.globalAlpha = Math.min(1, power * pulse * (0.22 + 0.45 * scatter(i)) * (1 - u * 0.88));
        ctx.stroke();
        if (i % 3 === 0) {
          ctx.setLineDash([r * 0.31, r * 0.75, r * 0.052, r * 0.23]);
          ctx.lineDashOffset = (flight * (0.62 + u) + i * 0.31) * r;
          ctx.strokeStyle = knots;
          ctx.stroke();
          ctx.strokeStyle = rim;
          ctx.setLineDash([]);
        }
      }
    }
    ctx.globalAlpha = Math.min(1, power * (light ? 0.36 : 1.3));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = light ? '#52506b' : '#03030b';
    ctx.fill();
    ctx.strokeStyle = `rgb(${gold})`;
    ctx.lineWidth = r * 0.016;
    ctx.stroke();
    // Passing in front, fine strands and bright knots drift at radius-dependent speeds.
    ctx.strokeStyle = rim;
    for (let i = 0; i < count; i++) {
      const u = i / count, rx = r * (1.3 + u * 2.68);
      const ry = rx * (0.128 + 0.01 * Math.cos(t * 0.25) + smoothBass * 0.018);
      ctx.globalAlpha = Math.min(1, power * pulse * (0.95 - 0.76 * u));
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, -0.065, Math.PI + 0.065);
      ctx.lineWidth = r * (0.009 + 0.018 * scatter(i * 3));
      ctx.stroke();
      const angle = (flight * (1.02 - u * 0.78) + i * 2.12) % Math.PI;
      const px = rx * Math.cos(angle), py = ry * Math.sin(angle);
      glow(px, py, r * 0.22, r * 0.045, gold, 0.88);
    }
    ctx.globalAlpha = Math.min(1, power);
    glow(-1.25 * r, 0, r * 1.65, r * 0.11, gold, 0.85);
    glow(-1.25 * r, 0, r * 3, r * 0.019, gold, 0.95);
  }

  // 曲速星门. All eight rails, gate ribs and tracer paths use the same tapered projection.
  function drawWarpGate(gain, tint, light) {
    const power = spaceBackdrop(gain, tint, light);
    const icy = light ? '23,117,187' : '100,240,255';
    const deep = light ? '82,60,200' : '89,112,255';
    const white = light ? '42,84,176' : '212,255,255';
    const cx = w * (mobile ? phoneCenter()[0] : banner ? 0.76 : preview ? 0.5 : 0.806) + Math.sin(t * 0.23) * w * 0.023;
    const cy = h * (mobile ? phoneCenter()[1] : preview ? 0.5 : 0.34) + Math.cos(t * 0.31) * h * 0.035;
    const base = Math.min(w, h) * 0.037, extent = Math.hypot(w, h) / base;
    const roll = Math.sin(t * 0.2) * 0.18 + Math.PI / 8;
    const soft = intensity === 'soft', layers = soft ? 10 : 15;
    function point(depth, facet) {
      const radius = base * Math.pow(extent, depth);
      const angle = roll + facet * TAU / 8 + depth * 0.68;
      return [
        cx + radius * (Math.cos(angle) - 0.32 * Math.sin(depth * 3.8 - t * 0.4)),
        cy + radius * (Math.sin(angle) + 0.24 * Math.cos(depth * 4.2 + t * 0.27)),
      ];
    }
    glow(cx, cy, base * 10, base * 9, deep, power * 0.84);
    glow(cx, cy, base * 3.5, base * 3.5, icy, power * 0.94);
    glow(cx, cy, base * 1.15, base * 1.15, white, power);
    // A tight lens flare anchors the tunnel at low volume, even when paused.
    glow(cx, cy, base * 5.6, base * 0.065, icy, power * 0.7);
    glow(cx, cy, base * 0.3, base * 0.29, white, power);
    const travel = flight * 1.32;
    const phase = travel % 1;
    const fade = z => Math.max(0, Math.sin(Math.PI * Math.min(1, z))) * power;
    for (let i = 0; i < layers; i++) {
      const depth = (i + phase) / layers;
      const scale = 0.55 + depth * depth * 3.6;
      const brightness = fade(depth);
      const strong = (i - Math.floor(travel)) % 3 === 0;
      const col = strong ? icy : deep;
      const ring = Array.from({length: 8}, (_, j) => point(depth, j));
      const rear = Array.from({length: 8}, (_, j) => point(Math.max(0, depth - 1 / layers), j));
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8;
        if (j % 2 === 0) {
          ctx.moveTo(...ring[j]); ctx.lineTo(...ring[k]); ctx.lineTo(...rear[k]); ctx.lineTo(...rear[j]);
          ctx.closePath();
        }
      }
      ctx.fillStyle = `rgba(${col},${brightness * 0.082})`;
      ctx.fill();
      ctx.beginPath();
      for (const p of ring) ctx.lineTo(...p);
      ctx.closePath();
      ctx.lineWidth = scale * (strong ? 3.4 : 1.7);
      ctx.strokeStyle = `rgba(${col},${brightness * 0.18})`;
      ctx.stroke();
      ctx.lineWidth = scale * (strong ? 0.86 : 0.43);
      ctx.strokeStyle = `rgba(${col},${brightness * (strong ? 0.78 : 0.43)})`;
      ctx.stroke();
      if (strong) {
        ctx.setLineDash([scale * 8, scale * 3, scale * 2, scale * 6]);
        ctx.lineDashOffset = flight * 10;
        ctx.strokeStyle = `rgba(${white},${brightness * 0.75})`;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        ctx.moveTo(...ring[j]);
        ctx.lineTo(...rear[j]);
      }
      ctx.lineWidth = scale * 0.94;
      ctx.strokeStyle = `rgba(${icy},${brightness * 0.34})`;
      ctx.stroke();
    }
    // Moving streaks accelerate perceptually as they emerge from the vanishing point.
    for (let i = 0; i < (soft ? 42 : 100); i++) {
      const z = (scatter(i) + flight * (0.072 + scatter(i + 1) * 0.11)) % 1;
      const a = i * 0.618 * 8;
      const [x, y] = point(z, a);
      if (x < -w * 0.2 || x > 1.2 * w || y < -h * 0.2 || y > h * 1.2) continue;
      const [x0, y0] = point(Math.max(0, z - 0.012 - 0.059 * scatter(i + 10)), a);
      const trail = ctx.createLinearGradient(x0, y0, x, y);
      trail.addColorStop(0, `rgba(${deep},0)`);
      trail.addColorStop(0.8, `rgba(${i % 3 ? icy : deep},${fade(z) * 0.75})`);
      trail.addColorStop(1, `rgba(${white},${fade(z) * 0.99})`);
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x, y);
      ctx.lineWidth = (0.72 + z * z * 2.7) * (preview ? 1.52 : 1);
      ctx.strokeStyle = trail;
      ctx.stroke();
    }
  }

  // 等离子弧. Persistent magnetic field lines enclose a continuously deforming discharge.
  function drawOrbitalCity(gain, tint, light) {
    const power = spaceBackdrop(gain, tint, light, 0.86);
    const green = light ? '10,133,110' : '76,254,204';
    const ice = light ? '27,86,145' : '139,241,255';
    const gold = light ? '213,101,21' : '255,194,111';
    const size = Math.min(w, h);
    const soft = intensity === 'soft';
    const x = w * (banner ? 0.77 : preview ? 0.68 : 0.848), y = h * (preview ? 0.28 : 0.234);
    const r = size * (preview ? 0.16 : 0.104);
    const ground = u => h * ((preview ? 0.786 : 0.824) + (u - 0.5) ** 2 * 0.42);
    glow(x, y, r * 3.8, r * 3.8, green, power * 0.29);
    ctx.globalAlpha = Math.min(1, power);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.28);
    const planet = ctx.createRadialGradient(r * 0.19, r * 0.24, r * 0.12, 0, 0, r);
    planet.addColorStop(0, light ? '#ccdfe4' : '#071b30');
    planet.addColorStop(0.72, light ? '#bed0dc' : '#0b4b56');
    planet.addColorStop(0.96, light ? '#87b6c5' : '#31b0a7');
    planet.addColorStop(1, light ? '#41859f' : '#b5ffec');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = planet;
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const radius = (1.31 + i * 0.086) * r;
      const theta = Math.acos(r / radius * 0.97);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.17, 0, theta - Math.PI, -theta, true);
      ctx.strokeStyle = `rgba(${i === 2 ? gold : ice},${0.2 + 0.48 * scatter(i)})`;
      ctx.lineWidth = r * (i === 2 ? 0.044 : 0.014);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    glow(w * 0.5, ground(0.5), w * 0.88, h * 0.4, green, power * 0.47);
    glow(w * 0.24, ground(0.24), w * 0.43, h * 0.22, gold, power * 0.32);
    const layers = soft ? 1 : 2;
    for (let depth = 0; depth < layers; depth++) {
      const near = depth === layers - 1;
      const towers = near ? (preview || soft ? 68 : 103) : 126;
      const wall = near ? (light ? '#7196a5' : '#092238') : (light ? '#98adb9' : '#184760');
      const side = near ? (light ? '#55819a' : '#051327') : (light ? '#7697a7' : '#163247');
      ctx.globalAlpha = Math.min(1, power * (near ? 0.95 : 0.71));
      for (let i = 0; i < towers; i++) {
        const seed = i + depth * 173;
        const u = (i + 0.5) / towers;
        const tall = scatter(seed + 1);
        const bw = (0.36 + scatter(seed + 2) * 0.69) * w / towers;
        const flank = 0.54 + Math.abs(u - 0.5) * 1.55;
        const bh = h * (0.041 + 0.215 * Math.pow(tall, 4.1)) * (near ? 1 : 0.77) * flank;
        ctx.save();
        ctx.translate(w * u, ground(u) + (near ? 0 : -h * 0.027));
        ctx.rotate(Math.atan((u - 0.5) * h / w * 0.84));
        ctx.fillStyle = wall;
        ctx.fillRect(-bw * 0.5, -bh, bw, bh + 2);
        ctx.fillStyle = side;
        ctx.fillRect(bw * 0.07, -bh, bw * 0.43, bh + 2);
        if (tall > 0.72) {
          ctx.fillRect(-bw * 0.23, -bh * 1.09, bw * 0.46, bh * 0.09);
          ctx.fillRect(-0.5, -bh * 1.22, 1, bh * 0.15);
          ctx.fillStyle = `rgb(${tall > 0.91 ? gold : ice})`;
          ctx.fillRect(-1.1, -bh * 1.22 - 1, 2.2, 2);
          ctx.fillRect(-bw * 0.45, -bh, 0.9, bh * 0.65);
        }
        if (near) {
          const shine = 0.42 + 0.24 * Math.sin(t * 0.83 + i) + smoothHigh * 0.25;
          ctx.fillStyle = `rgba(${i % 4 ? green : gold},${shine})`;
          const floors = Math.min(18, Math.floor(bh / 5));
          for (let j = 0; j < floors; j++) {
            if ((j * 7 + seed) % 9 < 4) continue;
            ctx.fillRect(-bw * 0.32, -bh + (j + 0.4) * bh / floors, bw * 0.3, 1.4);
          }
        }
        ctx.restore();
      }
    }
    const earth = ctx.createLinearGradient(0, ground(0.5), 0, h);
    earth.addColorStop(0, light ? '#82bcba' : '#117071');
    earth.addColorStop(1, light ? '#cddee2' : '#041226');
    ctx.globalAlpha = Math.min(1, power);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 100; i++) ctx.lineTo(i * w / 100, ground(i / 100));
    ctx.lineTo(w, h);
    ctx.fillStyle = earth;
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      const track = u => ground(u) - h * (k === 0 ? 0.045 : k === 1 ? 0.013 : -0.028);
      const color = k === 1 ? gold : ice;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) ctx.lineTo(w * i / 100, track(i / 100));
      ctx.lineWidth = k === 0 ? 0.9 : 1.45;
      ctx.strokeStyle = `rgba(${color},.68)`;
      ctx.stroke();
      const dir = k === 1 ? -1 : 1;
      for (let n = 0; n < 3; n++) {
        const raw = (flight * (0.052 + k * 0.022) + n * 0.3333 + k * 0.216 + 0.132) % 1;
        const u = dir === 1 ? raw : 1 - raw;
        glow(u * w, track(u), 24, 7, color, 0.93);
        ctx.strokeStyle = `rgb(${color})`;
        ctx.beginPath();
        for (let j = 0; j < 5; j++) {
          const p = u - dir * j * 0.0115, end = p - dir * 0.01;
          ctx.moveTo(w * p, track(p) - 2);
          ctx.lineTo(w * end, track(end) - 2);
        }
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
    }
  }

  // Twisted filaments around the record. The axial twist is projected in
  // perspective, so each strand passes behind and in front of its neighbors.
  function drawSoundOrbit(gain, light) {
    const record = isImmersiveStage() && vinyl;
    const cx = record ? vinyl.x : w * (banner ? .76 : preview ? .5 : .63);
    const cy = record ? vinyl.y : h * (preview ? .5 : .46);
    const radius = record ? vinyl.radius : Math.min(w,h) * (preview ? .265 : .224);
    const soft = intensity === 'soft', tau = 2*Math.PI;
    const threads = preview ? 24 : soft ? 18 : 34;
    const points = preview ? 180 : soft ? 160 : 270;
    const hit = Math.max(0,beatSpring);
    const kick = Math.min(1, beatPulse);
    const width = .112 + .047*smoothMid + .036*kick;
    const lift = .49 + .21*Math.cos(t*.26);
    const spin = flight*.54 + swayAngle*.12;
    const ring = (record ? 1.25 : 1.12) + smoothBass*.078 + hit*.089;
    const ice = light ? '5,103,133' : '138,247,255';
    const blue = light ? '44,67,162' : '102,142,255';
    const white = light ? '46,85,119' : '235,252,255';
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(.14*Math.sin(.22*t)-.28);
    if (!light) ctx.globalCompositeOperation='screen';
    glow(0,0,radius*2.3,radius*1.9,blue,(.17+.07*smoothBass)*gain);
    glow(radius*.72,-radius*.64,radius*1.26,radius*.95,ice,(.15+.08*kick)*gain);
    const grad=ctx.createLinearGradient(-radius,-.45*radius,radius,.45*radius);
    for (const [p,color] of [[0,blue],[.18,ice],[.34,white],[.55,blue],[.85,ice],[1,white]])
      grad.addColorStop(p,'rgb('+color+')');
    ctx.strokeStyle=grad;
    ctx.lineJoin='round';
    const count=points+1;
    if (orbitBasis.length!==count*6) orbitBasis=new Float32Array(count*6);
    // Compute the spectrum displacement once along the circle, independently
    // of strand count. Fold at the seam to keep a continuous first derivative.
    for (let i=0; i<count; i++) {
      const a=i*tau/points, x=Math.cos(a), y=Math.sin(a);
      const u=(1-x)*.5;
      const band=freqData ? (freqData[Math.floor(u*u*(freqData.length-1)*.72)] || 0)/255 : 0;
      const r=ring+Math.cos(3*a+spin)*(.052+.04*smoothMid)+Math.sin(5*a-2*spin)*.036+band*.074;
      const twist=4*a+spin*1.9+Math.sin(3*a-spin)*(.43+.25*smoothMid);
      const j=i*6;
      orbitBasis[j]=x; orbitBasis[j+1]=y;
      orbitBasis[j+2]=r; orbitBasis[j+3]=Math.sin(twist);
      orbitBasis[j+4]=Math.cos(twist); orbitBasis[j+5]=Math.sin(a*2-spin)*.18;
    }
    for (let strand=0;strand<threads;strand++) {
      const k=strand*tau/threads, a=Math.cos(k), b=Math.sin(k);
      const bright=strand%8===0, lead=(strand*31+Math.floor(flight*points*.084))%points;
      let px=0,py=0;
      ctx.beginPath();
      for (let i=0; i<count; i++) {
        const j=i*6;
        const c=orbitBasis[j+4]*a-orbitBasis[j+3]*b;
        const z=orbitBasis[j+5]+width*(orbitBasis[j+3]*a+orbitBasis[j+4]*b);
        const r=orbitBasis[j+2]+width*c;
        const scale=radius*4/(4-z);
        const x=scale*r*orbitBasis[j], y=scale*(r*orbitBasis[j+1]+z*lift);
        if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        if (i===lead) { px=x; py=y; }
      }
      ctx.lineWidth=(bright ? 1.22 : .68)*(preview?1.4:1);
      ctx.globalAlpha=Math.min(1,(bright ? .78 : .24+.09*a)*gain*(.94+.21*smoothHigh));
      ctx.stroke();
      if (bright) {
        ctx.globalAlpha=1;
        glow(px,py,14+kick*6,14+kick*6,ice,.78);
        ctx.fillStyle='rgb('+white+')';
        ctx.beginPath();
        ctx.arc(px,py,1.6+smoothHigh*1.5,0,tau);
        ctx.fill();
      }
    }
    // A transient, expanding pressure wave is driven only by measured attacks.
    if (kick>.012) {
      ctx.strokeStyle='rgb('+ice+')';
      ctx.lineWidth=1.4;
      ctx.globalAlpha=Math.min(1,kick*gain*.8);
      ctx.beginPath();
      ctx.arc(0,0,radius*(ring+.17+.53*(1-Math.sqrt(kick))),0,tau);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHaloHud(gain, c1, c2, light) {
    ctx.save();
    if (!light) ctx.globalCompositeOperation = 'screen';
    const imm = isImmersiveStage();
    // Anchor around vinyl platter in immersive mode so lyrics on the right remain 100% unobstructed!
    const cx = imm && vinyl ? vinyl.x : w * (mobile ? phoneCenter()[0] : banner ? 0.75 : 0.5);
    const cy = imm && vinyl ? vinyl.y : h * (mobile ? phoneCenter()[1] : 0.5);
    const radius = imm && vinyl ? vinyl.radius : Math.min(w, h) * (preview ? 0.29 : 0.22);
    const baseR = radius * (1 + smoothBass * 0.06 + Math.max(0, beatSpring) * 0.045);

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
    const from = c1.split(',').map(Number), to = c2.split(',').map(Number);
    const blend = v => from.map((x, i) => Math.round(x * (1 - v) + to[i] * v)).join(',');
    const colA = blend(sweep), colB = blend(1 - sweep);

    // Top edge glow
    const gt = ctx.createLinearGradient(0, 0, 0, depth);
    gt.addColorStop(0, `rgba(${colA},${baseA})`);
    gt.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gt;
    ctx.fillRect(0, 0, w, depth);

    // Bottom edge glow
    const gb = ctx.createLinearGradient(0, h, 0, h - depth * 1.25);
    gb.addColorStop(0, `rgba(${colB},${baseA * 1.1})`);
    gb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gb;
    ctx.fillRect(0, h - depth * 1.25, w, depth * 1.25);

    // Offset corner blooms travel without flashing across the center.
    glow(w * sweep, 0, w * 0.34, depth * 1.45, c2, baseA * 0.85);
    glow(w * (1 - sweep), h, w * 0.34, depth * 1.75, c1, baseA * 0.85);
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

  function draw(active, gain, c1, c2, light) {
    ctx.save();
    switch (active) {
      case 'luminous_tide':   drawLuminousTide(gain, c1, c2, light); break;
      case 'moonlit_bay':     drawMoonlitBay(gain, c1, c2, light); break;
      case 'gravity_lens':    drawGravityLens(gain, c1, light); break;
      case 'warp_gate':       drawWarpGate(gain, c1, light); break;
      case 'orbital_city':    drawOrbitalCity(gain, c1, light); break;
      case 'sound_orbit':     drawSoundOrbit(gain, light); break;
      case 'halo_hud':        drawHaloHud(gain, c1, c2, light); break;
      case 'edge_aurora':     drawEdgeAurora(gain, c1, c2, light); break;
      case 'matrix_wave':     drawMatrixWave(gain, c1, c2, light); break;
      case 'ink_ripples':     drawInkRipples(gain, c1, c2, light); break;
      case 'mesh_lava':       drawMeshLava(gain, c1, c2, light); break;
      case 'constellation':   drawConstellation(gain, c1, c2, light); break;
      case 'piano_keys':      drawPianoKeys(gain, c1, c2, light); break;
      case 'nebula_warp':     drawNebulaWarp(gain, c1, c2, light); break;
      default: {
        const env = {ctx, w, h, t, flight, gain, light, preview, mobile, beat: beatPulse, bass: smoothBass,
          mid: smoothMid, high: smoothHigh, kick: Math.max(0,beatSpring), banner, stage: isImmersiveStage() || mobile};
        if (preview && WEATHER.some(m => m.id === active)) {
          global.AttuneWeather.draw(active, {...env, level: 'vivid'});
        } else if (global.AttuneVoyage.modes.some(m => m.id === active)) {
          global.AttuneVoyage.draw(active, env);
        } else global.AttuneSpace.draw(active, env);
      }
    }
    ctx.restore();
  }

  // Use a dedicated renderer for the entire gallery. No player, storage, DOM listeners or animation loop.
  if (preview) {
    const colors = {
      gravity_lens: ['161,70,54', '206,116,48'],
      warp_gate: ['35,107,223', '7,216,245'],
      orbital_city: ['22,91,121', '68,176,142'],
      mesh_lava: ['243,128,193', '154,139,252'],
      edge_aurora: ['217,112,253', '61,208,245'],
      ink_ripples: ['128,208,188', '104,168,231'],
      piano_keys: ['114,185,255', '214,172,255'],
      sakura_petals: ['230,110,156', '167,140,191'],
      winter_snow: ['108,172,209', '142,175,240'],
      rain_ripples: ['108,142,209', '99,140,160'],
      fireflies: ['94,182,163', '121,160,113'],
      warm_embers: ['162,52,18', '200,100,26'],
      shooting_stars: ['36,87,174', '115,63,183'],
      matrix_wave: ['82,204,202', '99,146,255'],
    };
    w = 800; h = 320; t = 1.36;
    initPools();
    smoothBass = 0.43; smoothMid = 0.34; smoothHigh = 0.26;
    beatSpring = 0.23; beatPulse = 0.42;
    // Fixed visual samples create legible peaks at small sizes. No AudioContext or audio source.
    freqData = Uint8Array.from({ length: 256 }, (_, i) =>
      62 + 96 * Math.cos(i * 0.158) ** 2 + 54 * Math.sin(i * 0.72) ** 2);
    pianoSmooth.fill(0.25); haloSmooth.fill(0.26);
    if (banner) {
      // A caller-owned clock keeps pausing, resizing and switching cards independent
      // of the player. Reconstruct moving particles from time, never frame count.
      mouseX = 0.75;
      const scenes = new Set(FX_MODES.map(m => m.id).filter(id => id !== 'off'));
      return (target, id, width, height, seconds, light = false) => {
        if (!target?.getContext || !scenes.has(id) || ![width, height, seconds].every(Number.isFinite)
            || width <= 0 || height <= 0) return false;
        const scale = Math.min(2, global.devicePixelRatio || 1, Math.sqrt(450000 / (width * height)));
        const px = Math.max(1, Math.floor(width * scale)), py = Math.max(1, Math.floor(height * scale));
        if (target.width !== px) target.width = px;
        if (target.height !== py) target.height = py;
        ctx = target.getContext('2d');
        if (!ctx) return false;
        w = h * width / height;
        t = seconds;
        flight = t * 0.84;
        smoothBass = 0.36 + 0.12 * Math.sin(t * 1.37);
        smoothMid = 0.32 + 0.09 * Math.cos(t * 1.76);
        smoothHigh = 0.27 + 0.07 * Math.sin(t * 2.25);
        beatPulse = beatSpring = 0.13 + 0.11 * Math.sin(t * 2.82);
        const [c1, c2] = light ? ['55,99,208', '9,133,154'] : colors[id] || ['135,135,255', '106,234,222'];
        if (id === 'piano_keys' || id === 'halo_hud' || id === 'sound_orbit') {
          for (let i = 0; i < freqData.length; i++)
            freqData[i] = 62 + 96 * Math.cos(i * 0.158 + t) ** 2 + 54 * Math.sin(i * 0.72 + t * 1.41) ** 2;
        } else if (id === 'constellation') {
          nodes.forEach((p, i) => {
            p.x = w * (0.05 + scatter(i) * 0.90) + 14 * Math.sin(t * 0.34 + i);
            p.y = h * (0.06 + scatter(i + 90) * 0.88) + 15 * Math.cos(t * 0.48 + i);
            p.ph = t + i;
          });
        } else if (id === 'nebula_warp') {
          stars.forEach((s, i) => {
            const phase = scatter(i) + t * 0.18;
            s.z = 1 - 0.91 * (phase - Math.floor(phase));
            s.x = (scatter(i + 160) - 0.57) * 1.14;
            s.y = (scatter(i + 320) - 0.5) * 1.35;
          });
        } else if (id === 'ink_ripples') {
          inkRings.length = 0;
          for (let i = 0; i < 5; i++) {
            const u = t * 0.175 + i / 5, phase = u - Math.floor(u);
            inkRings.push({x: w * 0.75, y: h * 0.65, r: 6 + 216 * phase,
              maxR: 235, a: 0.68 * Math.sin(Math.PI * phase), col: i % 2 ? c1 : c2});
          }
        }
        ctx.save();
        try {
          ctx.setTransform(px / w, 0, 0, py / h, 0, 0);
          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, light ? '#f4f7ff' : '#141b39');
          bg.addColorStop(1, light ? '#bed8fa' : '#080f26');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          glow(w * 0.75, h * 0.5, w * 0.39, h, c2, light ? 0.13 : 0.23);
          draw(id, 1.14, c1, c2, light);
          return true;
        } finally {
          ctx.restore();
          ctx = null;
        }
      };
    }
    return (target, id) => {
      if (!target?.width || !target.height || ![...FX_MODES, ...WEATHER].some(m => m.id === id)) return false;
      ctx = target.getContext('2d');
      if (!ctx) return false;
      ctx.save();
      try {
        ctx.setTransform(target.width / w, 0, 0, target.height / h, 0, 0);
        const [c1, c2] = colors[id] || ['135,135,255', '106,234,222'];
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#141b39');
        bg.addColorStop(1, '#080f26');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        if (id === 'off') {
          stardust(0.54, false);
          ctx.translate(w * 0.5, h * 0.5);
          ctx.rotate(-0.55);
          ctx.fillStyle = '#abb8da';
          ctx.beginPath();
          ctx.arc(0, 0, 56, Math.PI / 2, 1.5 * Math.PI);
          ctx.bezierCurveTo(-42, -36, -42, 36, 0, 56);
          ctx.fill();
        } else {
          glow(w * 0.18, h * 0.3, w * 0.68, h, c1, 0.28);
          glow(w * 0.85, h * 0.7, w * 0.55, h, c2, 0.25);
          // In the small cards, bring the foreground into focus.
          if (id === 'nebula_warp') {
            for (const star of stars) {
              star.z = 0.18 + Math.random() * 0.64;
              star.x = (Math.random() - 0.5) * 2 * star.z;
              star.y = (Math.random() - 0.5) * 2 * star.z;
            }
          } else if (id === 'ink_ripples') {
            inkRings.length = 0;
            for (let i = 0; i < 4; i++) inkRings.push({ x: w * 0.64, y: h * 0.65, r: 28 + 33 * i, maxR: 156, a: 0.72 - i * 0.1, col: c2 });
          }
          draw(id, 1.22, c1, c2, false);
        }
      } finally {
        ctx.restore();
        ctx = null;
      }
      return true;
    };
  }

  let resizingDock = false;
  function requestDraw() {
    layoutDirty = true;
    if (resizingDock || !ctx || rafId || document.hidden || (canvas.hidden && weatherCanvas.hidden)) return;
    rafId = requestAnimationFrame(frame);
  }

  let interactingUntil = 0;
  function reserveGestureTime() {
    if (rafId) interactingUntil = performance.now() + 135;
  }

  function frame(now) {
    rafId = 0;
    if (document.hidden || (canvas.hidden && weatherCanvas.hidden)) return;
    const audio = document.getElementById(mobile ? 'audioDirect' : 'audio');
    const playing = !!audio && !audio.paused && !audio.ended;
    const still = reducedMotion.matches;
    // Keep the animation clock moving while reserving time for scrolling
    // and gesture input. Only background drawing changes cadence.
    const interval = now < interactingUntil ? (mobile ? 50 : 1000/30)
      : 1000 / (playing && !mobile && !canvas.hidden && intensity !== 'soft' ? 60 : 30);
    if (!still) rafId = requestAnimationFrame(frame);
    const elapsed = now - lastTick;
    if (!layoutDirty && lastTick && elapsed < interval - 0.6) return;
    lastTick = lastTick ? now - (Math.max(0, elapsed - interval) % interval) : now;
    if (layoutDirty) updateLayout();
    frameStep = lastFrame ? Math.min(3, (now - lastFrame) * 0.06) : 1;
    lastFrame = now;
    if (!still) {
      // Either layer can be visible on its own. Integrate tempo instead of
      // scaling elapsed time, which would jump when a kick hits after a long song.
      sampleAudio(playing);
      const speed = playing ? Math.min(.86, .22*smoothMid + .18*smoothHigh + .74*beatPulse) : 0;
      motion += (speed - motion) * ease(speed > motion ? .34 : .12);
      t += (1 + motion) * frameStep / 60;
      flight += (0.65 + smoothBass * 0.48 + beatPulse * 0.64) * frameStep / 60;
    }
    if (!canvas.hidden) {
      ctx.clearRect(0, 0, w, h);
      draw(mode, gainFactor(), accent[0], accent[1], lightMode);
    }
    if (!weatherCanvas.hidden) {
      weatherCtx.clearRect(0, 0, w, h);
      global.AttuneWeather.draw(weather, {ctx: weatherCtx, w, h, t, light: lightMode, preview: false,
        level: weatherIntensity, mid: smoothMid, high: smoothHigh, bass: smoothBass,
        kick: Math.max(0, beatSpring), beat: beatPulse});
    }
  }

  function layer(target, active, opacity) {
    target.hidden = !active;
    target.style.display = active ? 'block' : 'none';
    target.style.opacity = active ? String(opacity) : '0';
    if (!active && target.width !== 1) target.width = target.height = 1;
  }

  function refreshLayers() {
    const show = canShow() && !document.documentElement.classList.contains('is-mini-player');
    document.body.classList.toggle('player-fx-solid', scope === 'player' && solidPlayer);
    const lyrics = mobile && document.body.classList.contains('mob-lyrics-open');
    layer(canvas, show && !lyrics && mode !== 'off', 1);
    layer(weatherCanvas, show && weather !== 'off',
      weatherIntensity === 'soft' ? 0.55 : weatherIntensity === 'vivid' ? 1 : 0.83);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = lastTick = lastFrame = 0;
    const vs = document.getElementById('vinylStage');
    if (vs) vs.style.transform = '';
    requestDraw();
  }

  function start() {
    if (!canvas) {
      canvas = document.getElementById('fxCanvas');
      weatherCanvas = document.getElementById('weatherCanvas');
      if (!canvas || !weatherCanvas) return;
      ctx = canvas.getContext('2d');
      weatherCtx = weatherCanvas.getContext('2d');
      if (!ctx || !weatherCtx) return;
      window.addEventListener('resize', requestDraw);
      document.addEventListener('scroll', reserveGestureTime, {capture:true, passive:true});
      if (mobile) document.addEventListener('touchmove', reserveGestureTime, {passive:true});
      document.addEventListener('visibilitychange', refreshLayers);
      new MutationObserver(refreshLayers).observe(document.documentElement, {
        attributes: true, attributeFilter: ['data-surface'],
      });
      const changes = new MutationObserver(requestDraw);
      changes.observe(document.documentElement, {
        attributes: true, attributeFilter: ['style', 'data-theme', 'data-polarity'],
      });
      if (mobile) new MutationObserver(refreshLayers).observe(document.body, {
        attributes: true, attributeFilter: ['class', 'data-active-tab'],
      });
      else {
        new MutationObserver(refreshLayers).observe(document.documentElement, {
          attributes: true, attributeFilter: ['class'],
        });
        // Freeze both canvases while dragging. Keep the last frame on screen
        // and measure the final geometry once, including in reduced motion.
        new MutationObserver(() => {
          const dragging = document.body.classList.contains('dock-resizing');
          if (dragging === resizingDock) return;
          resizingDock = dragging;
          if (dragging) {
            cancelAnimationFrame(rafId);
            rafId = lastFrame = lastTick = 0;
          } else requestDraw();
        }).observe(document.body, {attributes:true, attributeFilter:['class']});
      }
      const observer = global.ResizeObserver && new ResizeObserver(requestDraw);
      for (const el of document.querySelectorAll('#lyricsCol, #immersiveLyricsScroll, #vinylStage')) {
        observer?.observe(el);
        changes.observe(el, { attributes: true, attributeFilter: ['class'] });
      }
      document.querySelector('.immersive-inner')?.addEventListener('transitionend', e => {
        if (e.target === e.currentTarget) requestDraw();
      });
      if (reducedMotion.addEventListener) {
        reducedMotion.addEventListener('change', start);
        lightScheme.addEventListener('change', requestDraw);
      } else {
        reducedMotion.addListener(start);
        lightScheme.addListener(requestDraw);
      }
      window.addEventListener('mousemove', (e) => {
        if (w > 0) mouseX = e.clientX / w;
        if (h > 0) mouseY = e.clientY / h;
      }, { passive: true });
    }
    refreshLayers();
  }

  let painter = null;
  const api = {
    createCardRenderer: () => createRenderer(global, true, true),
    paintPreview: (target, id) => {
      if (!painter) painter = createRenderer(global, true);
      return painter(target, id);
    },
    MODES: FX_MODES,
    WEATHER,
    getWeather: () => weather,
    getWeatherIntensity: () => weatherIntensity,
    getScope: () => scope,
    setScope,
    canShow,
    getSolidPlayer: () => solidPlayer,
    setSolidPlayer: value => {
      solidPlayer = Boolean(value);
      localStorage.setItem('attune_player_fx_on_solid', solidPlayer ? '1' : '0');
      start();
    },
    setWeather: next => {
      weather = WEATHER.some(m => m.id === next) ? next : 'off';
      persist();
      start();
    },
    setWeatherIntensity: next => {
      weatherIntensity = level(next);
      persist();
      start();
    },
    init: start,
    getMode: () => mode,
    getSavedMode: () => mode,
    getIntensity: () => intensity,
    setMode: next => {
      mode = FX_MODES.some(m => m.id === next) ? next : 'off';
      persist();
      start();
    },
    setIntensity: next => {
      intensity = level(next);
      persist();
      requestDraw();
    },
  };
  global.AttuneFX = api;
  global.LyraFX = api;
})(window);
