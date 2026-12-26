/* Attune · procedural stage scenes. All motion comes from the shared frame clock. */
(() => {
  'use strict';
  const modes = [
    {id: 'golden_whale', name: '云海鲸歌', desc: '金色光点勾出鲸的轮廓，尾鳍起伏，掠过暖光云海', stage: true, scifi: false},
    {id: 'veil_koi', name: '流金锦鲤', desc: '金鳞在水光里翻转，轻纱般的长尾随波舒展', stage: true, scifi: false},
    {id: 'pearl_jelly', name: '珠光水母', desc: '水母在幽蓝水层缓缓升起，珠光与薄纱沿伞缘流动', stage: true, scifi: false},
    {id: 'holo_score', name: '星河乐谱', desc: '冰蓝音符在五线谱间漂流，星尘随着旋律明灭', stage: true, scifi: false},
  ];
  const {sin, cos, min, max, PI, sqrt, floor} = Math;
  const TAU = 2 * PI;
  const fract = n => n - floor(n);
  const seed = i => fract(sin(i * 12.987 + 87.3) * 53694.91);
  const samples = Array.from({length: 2220}, (_, i) =>
    [seed(i), seed(2230 + i), seed(4460 + i), seed(6690 + i)]);
  const gold = '255,174,52', honey = '255,234,142', white = '255,252,222';
  const aqua = '130,233,255', sky = '66,135,255', lilac = '160,153,255';
  const rgba = (rgb, a) => 'rgba(' + rgb + ',' + min(1, max(0, a)) + ')';

  function glow(c, x, y, rx, ry, rgb, power) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(rgb, power));
    g.addColorStop(0.35, rgba(rgb, 0.4 * power));
    g.addColorStop(1, rgba(rgb, 0));
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  function star(c, x, y, r, rgb, strength) {
    glow(c, x, y, r * 1.6, r * 1.6, rgb, strength * 0.45);
    glow(c, x, y, r * 1.15, r * 0.09, rgb, strength);
    glow(c, x, y, r * 0.09, r * 0.86, white, strength);
  }

  function line(c, width, color) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  // Generate one small, horizontally tileable, backlit cloud bank. The cached
  // texture contains no animation state. Its two projections drift independently.
  let mist;
  function clouds() {
    if (mist) return mist;
    const w = 768, h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    const img = c.createImageData(w, h);
    const field = new Float32Array(w * h);
    for (let step = 64; step >= 2; step /= 2) {
      const cols = w / step, rows = h / step;
      const noise = Float32Array.from({length: cols * (rows + 1)}, (_, i) => seed(i + step * 17) - 0.5);
      const amp = 0.047 * sqrt(step) * (step < 16 ? 0.48 : 1.1);
      for (let y = 0; y < h; y++) {
        let v = fract(y / step);
        v = v * v * (3 - 2 * v);
        const row = floor(y / step) * cols;
        for (let x = 0; x < w; x++) {
          const j = floor(x / step);
          const l = row + j, r = row + (j + 1) % cols;
          let u = fract(x / step);
          u = u * u * (3 - 2 * u);
          const a = noise[l] + u * (noise[r] - noise[l]);
          const b = noise[l + cols] + u * (noise[r + cols] - noise[l + cols]);
          field[y * w + x] += amp * (a + v * (b - a));
        }
      }
    }
    for (let i = 0; i < field.length; i++) {
      const y = floor(i / w) / h;
      const density = field[i] + y - 0.47;
      const rim = max(0, 1 - Math.abs(density - 0.066) * 4);
      const slope = field[i] - field[max(0, i - w * 3)];
      const light = max(0, min(1, 0.48 + rim * 0.55 + slope * 2.2 - 0.34 * y));
      img.data[4 * i] = 64 + 235 * light;
      img.data[4 * i + 1] = 35 + 178 * light;
      img.data[4 * i + 2] = 58 + 107 * light;
      img.data[4 * i + 3] = 255 * min(1, max(0, density * 9), y * 12);
    }
    c.putImageData(img, 0, 0);
    mist = canvas;
    return mist;
  }

  function cloudBank(c, w, h, offset, opacity) {
    const tile = clouds();
    const width = max(w, h * 3.6);
    const dx = -width * fract(offset);
    c.save();
    c.globalAlpha *= opacity;
    c.drawImage(tile, dx, 0, width + 1, h);
    c.drawImage(tile, dx + width, 0, width, h);
    c.restore();
  }

  // Nose, rounded throat, arched back, peduncle. Values are in model space.
  const profile = [
    [0, -42, 0], [5, -44, 11], [17, -47, 20], [37, -47, 27], [78, -40, 41],
    [136, -31, 55], [215, -21, 68], [289, -13, 73], [378, -6, 72],
    [452, -2, 65], [525, 2, 56], [597, 7, 42], [674, 13, 28],
    [748, 19, 18], [816, 24, 11], [846, 26, 9],
  ];
  const length = 846;
  const sections = Array.from({length: length + 1}, (_, x) => {
    let k = 1;
    while (profile[k][0] < x) k++;
    const [xa, ya, ra] = profile[k - 1], [xb, yb, rb] = profile[k];
    const u = (x - xa) / (xb - xa);
    return {y: ya + (yb - ya) * u, r: ra + (rb - ra) * u};
  });

  // Two joined edges define the changing cross-section of each fin. Sample
  // the interior as well as the edge so the tessellated light stays attached.
  function fin(c, x, y, angle, dx, dy, width, fluke, far, phase, sparse) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    if (far) c.globalAlpha *= 0.68;
    const span = Math.hypot(dx, dy);
    const sx = -dy / span, sy = dx / span;
    const wave = sin(phase) * 0.09;
    function point(u, v) {
      const curve = (fluke ? Math.sign(dy) * 0.51 : 0.78) * sin(u * PI) + wave * sin(u * TAU);
      const taper = fluke ? (1 - u ** 1.7) * (0.32 + 1.14 * sin(PI * u))
        : (1 - u ** 2) * (0.76 + sin(PI * u) * 0.33);
      const ridges = fluke || v < 0 ? 0 : 0.045 * sin(u * 47);
      const off = width * (curve + v * taper * (1 + ridges));
      return [u * dx + sx * off, u * dy + sy * off];
    }
    const edge = c.createLinearGradient(0, 0, dx, dy);
    edge.addColorStop(0, fluke ? '#ffdc7a' : '#ba6929');
    edge.addColorStop(0.24, '#69321f');
    edge.addColorStop(0.58, '#995128');
    edge.addColorStop(1, '#ffda83');
    c.beginPath();
    c.moveTo(...point(0, -1));
    for (let j = 1; j <= 40; j++) c.lineTo(...point(j / 40, -1));
    for (let j = 40; j >= 0; j--) c.lineTo(...point(j / 40, 1));
    if (!fluke) c.quadraticCurveTo(-dx * 0.135, -dy * 0.135, ...point(0, -1));
    c.fillStyle = edge;
    c.fill();
    line(c, 1.7, rgba(honey, 0.82));
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      for (let j = 0; j <= 18; j++) c.lineTo(...point(j / 18, 0.51 + k * 0.1));
      line(c, 0.75, rgba(white, 0.19 + k * 0.06));
    }
    c.fillStyle = '#ffefae';
    const alpha = c.globalAlpha;
    const count = (sparse ? 115 : 217) * (fluke ? 0.69 : 1);
    for (let i = 0; i < count; i++) {
      const [u, v, a, b] = samples[i];
      const [px, py] = point(u, 2 * v - 1);
      const size = 0.85 + a ** 4 * 2.8;
      c.globalAlpha = alpha * (0.59 + 0.39 * sin(phase * 2 + b * TAU));
      c.fillRect(px, py, size, size);
    }
    c.restore();
  }

  function whale(c, phase, sparse, pulse) {
    // A travelling bend starts behind the shoulders and amplifies toward the
    // tail. The tail hinge follows the local tangent, not the whole body's roll.
    const bend = new Float32Array(length + 1);
    for (let x = 0; x <= length; x++) {
      const u = x / length;
      bend[x] = sections[x].y + u ** 2.8 * (83 + 5 * pulse) * sin(phase - 3.8 * u);
    }
    const tail = bend[length];
    const axis = Math.atan((tail - bend[length - 18]) / 18);
    const roll = 0.84 + 0.13 * cos(phase - 3.8);
    fin(c, 839, tail - 3, axis, 126, -116 * roll, 34, true, true, phase, sparse);
    fin(c, 839, tail + 3, axis, 138, 89 * roll, 37, true, false, phase, sparse);
    c.save();
    c.translate(839, tail);
    c.rotate(axis);
    c.beginPath();
    c.moveTo(-3, -9);
    c.quadraticCurveTo(13, -10, 29, -27);
    c.quadraticCurveTo(51, -12, 68, -18);
    c.quadraticCurveTo(35, -2, 63, 16);
    c.quadraticCurveTo(24, 21, -3, 9);
    const hinge = c.createLinearGradient(0, 0, 57, 0);
    hinge.addColorStop(0, '#d69544');
    hinge.addColorStop(1, '#8a3f20');
    c.fillStyle = hinge;
    c.fill();
    c.clip();
    c.fillStyle = rgba(white, 0.71);
    for (let i = 0; i < 53; i++) {
      const [a, b, d] = samples[i];
      const s = 0.7 + 2.1 * d ** 4;
      c.fillRect(56 * a, 40 * b - 20, s, s);
    }
    c.restore();
    fin(c, 246, 4, 0.15 * cos(phase - 0.7), 180, 136 + 21 * sin(phase), 27, false, true, phase, sparse);
    const back = x => bend[x] - sections[x].r;
    const belly = x => bend[x] + sections[x].r;
    c.beginPath();
    c.moveTo(0, bend[0]);
    for (let i = 0; i <= length; i += 3) {
      if (i === 507) {
        c.bezierCurveTo(561, back(531), 567, back(561) - 45, 616, back(594) - 28);
        c.quadraticCurveTo(586, back(585) - 7, 624, back(624));
        i = 624;
      } else c.lineTo(i, back(i));
    }
    for (let i = length; i >= 0; i -= 3) c.lineTo(i, belly(i));
    const fill = c.createLinearGradient(260, -88, 242 - 0.19 * (tail - 24), 60);
    fill.addColorStop(0, '#ffefaa');
    fill.addColorStop(0.14, '#d98733');
    fill.addColorStop(0.42, '#83411c');
    fill.addColorStop(0.62, '#4f2020');
    fill.addColorStop(0.83, '#80412a');
    fill.addColorStop(1, '#ffd585');
    c.fillStyle = fill;
    c.fill();
    line(c, 2.4, rgba(honey, 0.88));
    glow(c, 841, tail, 31, 17, gold, 0.59);
    // Ventral pleats converge under the throat. Mouth and eye remain legible
    // at card resolution even when individual grains become sub-pixel.
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      const u = (i + 1) * 0.1;
      c.moveTo(13 + 16 * u, -44 + 13 * u);
      c.bezierCurveTo(95, -48 + 36 * u, 100, 19 + 36 * u, 265, 24 + 25 * u);
      c.quadraticCurveTo(345, 35 + 23 * u, 445 - u * 86, 48 + 9 * u);
      line(c, 1.32, rgba(white, 0.46));
    }
    c.beginPath();
    c.moveTo(7, -45);
    c.bezierCurveTo(71, -58, 98, -10, 149, -19);
    line(c, 3.1, '#43201b');
    line(c, 1.28, '#ffdd8a');

    c.save();
    c.globalCompositeOperation = 'lighter';
    const alpha = c.globalAlpha;
    c.fillStyle = '#ffe987';
    const count = sparse ? 1230 : 2210;
    for (let i = 0; i < count; i++) {
      const [u, v, a, b] = samples[i];
      // Project points from the visible half of an elliptic surface. Their
      // apparent density naturally increases at the rim and along the spine.
      const x = 1 + floor((length - 2) * u ** 1.32);
      const lat = cos(PI * v + sin(phase * 0.57 + u * 4) * 0.049);
      const y = bend[x] + sections[x].r * lat;
      const size = 0.91 + a ** 4 * 3.55;
      const lum = 0.55 + 0.29 * sin(b * TAU + phase * 2.6) + 0.15 * lat ** 4;
      c.globalAlpha = alpha * lum;
      c.fillRect(x - 0.5 * size, y - 0.5 * size, size, size);
      if (a > 0.94) {
        c.globalAlpha *= 0.17;
        c.fillRect(x - size, y - size, size * 2, size * 2);
      }
    }
    c.globalAlpha = alpha;
    for (let i = 0; i < 18; i++) {
      const [u, v, a] = samples[i];
      const x = 28 + floor(742 * u);
      star(c, x, bend[x] + sections[x].r * cos(PI * v), 6 + 10 * a, honey,
        0.48 + 0.39 * sin(phase * 1.85 + i * 3.8));
    }
    glow(c, 212, -88, 197, 33, gold, 0.68 + pulse * 0.06);
    glow(c, 346, -80, 181, 14, honey, 0.62);
    c.restore();
    c.beginPath();
    c.ellipse(159, -22, 7.6, 4.1, 0.05, 0, TAU);
    c.fillStyle = '#331519';
    c.fill();
    line(c, 1.9, '#ffe699');
    c.fillStyle = '#fff';
    c.fillRect(156, -24, 3, 3);
    fin(c, 235, 6, -0.16 + 0.31 * sin(phase * 0.69 + 1), 150, 208 + 16 * cos(phase), 37, false, false, phase, sparse);
  }

  function cloudSea(c, f, x, y, size, compact) {
    const {w, h, t, flight, beat, bass, preview, banner, mobile} = f;
    const phase = flight * 0.84 + 0.46 * t + 1.1;
    const cx = x - size * 0.033 * sin(t * 0.22);
    const cy = y + size * 0.021 * cos(t * 0.46);
    const sunX = cx - size * 0.24, sunY = cy - size * 0.088;
    glow(c, sunX, sunY, size * 1.22, size * 0.63, '242,76,35', 0.86);
    glow(c, sunX, sunY, size * 0.55, size * 0.35, gold, 0.98);
    glow(c, sunX, sunY, size * 0.29, size * 0.19, honey, 0.87);
    c.save();
    c.translate(0, h * (preview || banner ? 0.33 : mobile ? 0.45 : 0.49));
    cloudBank(c, w, h * 0.68, 0.28 + t * 0.005, 0.68);
    c.restore();

    if (!f.backdropOnly) {
      // A wake of grains escapes behind the flukes, diverging as it fades.
      c.save();
      c.translate(cx, cy);
      c.scale(size / 1000, size / 1000);
      c.rotate(0.053 + 0.058 * sin(t * 0.39));
      c.translate(-480, -14);
      const alpha = c.globalAlpha;
      c.fillStyle = '#ffd989';
      for (let i = 0; i < (compact ? 214 : 389); i++) {
        const [u, v, a, b] = samples[i];
        const travel = fract(u + t * (0.048 + 0.037 * a));
        const py = (v - 0.5) * (64 + travel * 316) + 68 * sin(phase - 2.2 - travel * 5);
        const grain = 0.8 + 3.7 * b ** 2;
        c.globalAlpha = alpha * (0.28 + 0.6 * a) * sin(travel * PI);
        c.fillRect(574 + travel * 747, py, grain, grain);
      }
      c.globalAlpha = alpha;
      whale(c, phase, compact, bass * 0.7 + beat * 0.3);
      c.restore();
    }
    c.save();
    c.translate(0, h * (preview || banner ? 0.66 : 0.72));
    cloudBank(c, w, h * (preview || banner ? 0.36 : 0.30), 0.58 + t * 0.011, 0.89);
    c.restore();
  }

  // Glass notes are drawn as contours and facets. Their spacing and motion
  // are decorative only and never encode or play a melody.
  function note(c, x, y, size, angle, pair, alpha, light) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size / 64, size / 64);
    c.globalAlpha *= alpha;
    const tint = light ? '58,75,206' : aqua;
    const edge = light ? '#2851c0' : '#dafcff';
    const surface = c.createLinearGradient(-10, -61, 15, 8);
    surface.addColorStop(0, rgba(tint, 0.91));
    surface.addColorStop(0.26, rgba(lilac, 0.27));
    surface.addColorStop(0.76, rgba(tint, 0.32));
    surface.addColorStop(1, rgba(tint, 0.99));
    function bevel() {
      c.fillStyle = surface;
      c.fill();
      line(c, 7, rgba(tint, 0.14));
      line(c, 1.44, edge);
    }
    function head(px, py) {
      glow(c, px, py, 31, 24, tint, 0.48);
      c.beginPath();
      c.ellipse(px, py, 12.5, 8.1, -0.41, 0, TAU);
      bevel();
      c.beginPath();
      c.ellipse(px, py, 8.8, 4.8, -0.41, 3.1, 5.6);
      line(c, 1.7, '#fff');
      star(c, px - 7, py + 6, 10, aqua, 0.97);
    }
    c.beginPath();
    c.moveTo(8, -3);
    c.lineTo(8, -58);
    if (pair) {
      c.lineTo(47, -68);
      c.lineTo(47, -13);
      c.lineTo(44, -13);
      c.lineTo(44, -56);
      c.lineTo(11, -48);
    } else {
      c.bezierCurveTo(14, -47, 42, -44, 25, -20);
      c.bezierCurveTo(30, -36, 21, -38, 11, -42);
    }
    c.lineTo(11, -3);
    c.closePath();
    bevel();
    head(0, 0);
    if (pair) head(36, -10);
    c.restore();
  }

  function score(c, f, x, y, size, compact) {
    const {w, h, t, flight, bass, beat, light, banner, mobile, preview} = f;
    const unit = min(w, h);
    const wave = 0.18 * t;
    const amplitude = unit * (banner ? 0.19 : preview ? 0.2 : 0.115);
    const gap = unit * (banner || preview ? 0.044 : 0.026);
    const base = y + unit * (banner || preview ? 0.165 : 0.088);
    const tint = light ? '45,79,184' : aqua;
    const col = light ? '61,67,184' : sky;
    const place = (px, row) => {
      const d = (px - x) / size;
      const s = d * 5.8 + wave;
      const depth = 0.73 + 0.23 * cos(3.6 * d) + 0.06 * sin(s + 1);
      const curve = 0.58 * sin(s) + 0.36 * sin(d * 4.3 - wave * 1.6) - 0.15 * cos(8.2 * d - wave);
      return base + amplitude * curve + row * gap * depth;
    };
    glow(c, x, y, size, size * 0.5, '54,68,230', light ? 0.24 : 0.55);
    glow(c, x, base, size * 0.52, size * 0.24, col, 0.56);
    if (!light) c.globalCompositeOperation = 'lighter';
    const alpha = c.globalAlpha;
    // Three broken arcs behind the vanishing light suggest a distant orbit.
    for (let ring = 0; ring < 3; ring++) {
      c.beginPath();
      const r = unit * (0.16 + 0.046 * ring + 0.005 * bass);
      c.arc(x, base, r, PI * 0.95, PI * 1.97);
      c.setLineDash([r * 0.13, r * 0.025, r * 0.013, r * 0.016]);
      c.lineDashOffset = flight * 5 * (ring % 2 ? 1 : -1);
      line(c, 1.1, rgba(tint, 0.12 - ring * 0.021));
    }
    c.setLineDash([]);
    // Keep a faint halo on each staff line instead of blurring the canvas.
    const silk = c.createLinearGradient(0, 0, w, 0);
    silk.addColorStop(0, rgba(col, 0.05));
    silk.addColorStop(0.26, rgba(lilac, banner ? 0.08 : 0.34));
    silk.addColorStop(x / w, rgba(tint, 0.85));
    silk.addColorStop(1, rgba(col, 0.54));
    const n = compact ? 78 : 132;
    for (let j = -2; j <= 2; j++) {
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const px = i * w / n;
        c.lineTo(px, place(px, j));
      }
      line(c, gap * 0.53, rgba(col, 0.089));
      line(c, max(0.85, gap * 0.085), silk);
    }
    const motes = compact ? 805 : 1700;
    const cold = rgba(tint, 1), lavender = rgba(lilac, 1);
    for (let i = 0; i < motes; i++) {
      const [u, v, a, b] = samples[i];
      const k = fract(u + flight * (0.032 + 0.036 * v));
      const px = w * k;
      const row = (i % 5) - 2;
      const fall = (a - 0.5) * gap * (i % 4 ? 0.62 : 10);
      const py = place(px, row) + fall * (1 + 0.27 * sin(t + a * 9));
      const grain = 0.49 + b ** 4 * max(1.87, gap * 0.18);
      c.globalAlpha = alpha * (0.44 + 0.31 * sin(t * 1.5 + v * TAU)) * min(1, sin(k * PI) * 2.6);
      c.fillStyle = i % 3 ? cold : lavender;
      c.fillRect(px, py, grain, grain);
    }
    c.globalAlpha = alpha;
    glow(c, x, place(x, -1), size * 0.18, size * 0.088, tint, 0.34 + beat * 0.09);
    glow(c, x, place(x, -1), size * 0.32, size * 0.006, tint, 0.33);
    const count = mobile && w < h ? 5 : banner ? 10 : 8;
    c.lineJoin = 'round';
    for (let i = 0; i < count; i++) {
      const u = fract((i + 0.38) / count - flight * 0.024);
      const px = w * u;
      const d = (px - x) / size;
      const strength = (0.34 + 0.63 * Math.exp(-5.6 * d * d)) * min(1, sin(u * PI) * 4);
      const py = place(px, 1.12 * sin(i * 2.3 + t * 0.41));
      const angle = 0.14 + Math.atan((place(px + 1, 0) - place(px - 1, 0)) / 2) * 0.34;
      const height = min(w / count * 0.82, unit * (banner || preview ? 0.29 : 0.163) * (0.46 + 0.61 * strength));
      // Tiny fragments rise from the contact points with the staff.
      c.fillStyle = cold;
      for (let j = 0; j < 16; j++) {
        const [a, b, v] = samples[i * 16 + j];
        const z = fract(a + t * (0.135 + 0.11 * b));
        c.globalAlpha = alpha * strength * (1 - z) * 0.64;
        const r = 0.6 + v * 1.35;
        c.fillRect(px + (b - 0.5) * height * (0.42 + z), py - z * height * 1.48, r, r);
      }
      c.globalAlpha = alpha;
      note(c, px, py, height, angle, i % 3 === 1, strength, light);
    }
  }

  function wash(c, x, y, dx, dy, colors) {
    const g = c.createLinearGradient(x, y, dx, dy);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  }

  function oval(c, x, y, rx, ry, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }

  // The spine carries a travelling bend. Each fin ray starts at its local
  // attachment point and lags behind it in proportion to its length.
  function koi(c, t, low, light) {
    const phase = t * 1.44;
    const spine = u => -31 * sin(PI * u) + 31 * u * u * sin(phase - u * 4);
    const girth = u => 12 * u + (117 - 82 * u) * sqrt(max(0, sin(PI * u))) * (1 + 0.07 * cos(t * 0.87));
    const rim = light ? '180,65,8' : honey;
    const coral = light ? '191,44,12' : '255,120,68';
    const g = wash(c, 0, -115, 0, 54, ['#85410f','#ffcf4d','#f98621','#b8320b','#fc9044','#fff6ba']);
    const root = spine(1);
    function veil(x, y, length, drift, spread, sweep, lag, opacity) {
      const steps = low ? 21 : 32, rays = low ? 13 : 21;
      const point = (u, v) => {
        const a = phase - u * 3.6 - lag + 0.8 * v;
        const ripple = (1 - cos(u * PI)) * (0.1 * sin(a) + 0.016 * sin(a * 1.7 + v * 10));
        const tip = 1 - v * 0.32 + sin(v * 13) * 0.018;
        return [x + length * u * tip * (1 + 0.056 * sin(a)),
          y + u * drift + v * spread * sin(u * 2.12) + sweep * sin(u * PI) + ripple * length];
      };
      c.save();
      c.globalAlpha *= opacity;
      c.beginPath();
      for (let j = 0; j <= steps; j++) c.lineTo(...point(j / steps, 0));
      for (let j = 1; j <= rays; j++) c.lineTo(...point(1, j / rays));
      for (let j = steps - 1; j >= 0; j--) c.lineTo(...point(j / steps, 1));
      c.closePath();
      c.fillStyle = wash(c, x, y, x + length, y, [rgba(coral,0.91),rgba(gold,0.62),rgba(coral,0.37),rgba(honey,0.06)]);
      c.fill();
      line(c, 1.7, rgba(rim, 0.9));
      for (let k = 0; k <= rays; k++) {
        const v = k / rays;
        c.beginPath();
        for (let j = 0; j <= steps; j++) c.lineTo(...point(j / steps, v));
        line(c, k < 2 ? 3 : 1.25, rgba(k % 4 ? rim : white, 0.31 + 0.26 * cos(1.4 * k + phase)));
        const u = 0.24 + 0.74 * seed(k + x);
        oval(c, ...point(u, v), 2, 1.7, rgba(white, 0.58 + 0.38 * cos(t + k)));
      }
      c.restore();
    }
    glow(c, 229, -30, 386, 153, gold, 0.42);
    veil(355, root - 7, 423, 128, -128, 10, 4.3, 0.88);
    veil(358, root + 4, 496, -118, 145, -47, 4, 1);
    veil(110, -76, 251, -11, 76, -52, 2.4, 0.8);
    veil(225, 30, 141, 66, -63, -9, 3, 0.77);
    c.beginPath();
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 60; i++) {
        const u = side < 0 ? i / 60 : 1 - i / 60;
        c.lineTo(400 * u, spine(u) + side * girth(u));
      }
    }
    c.closePath();
    c.fillStyle = g;
    c.fill();
    line(c, 3, rgba(rim, 0.88));
    c.save();
    c.clip();
    // Pearlescent koi markings refract the light at different depths.
    const turn = 0.12 * cos(t * 0.84);
    for (const [u, angle, radius] of [[0.16,-0.68,36],[0.23,-0.98,20],
      [0.46,0.59,46],[0.53,0.39,36],[0.61,0.83,31],[0.77,-0.58,27],[0.85,-0.69,23]]) {
      const y = spine(u) + girth(u) * sin(angle + turn);
      glow(c, 400 * u, y, radius * 1.9, radius * 1.6, white, 0.93);
    }
    glow(c, 124, -68, 139, 60, white, 0.75);
    glow(c, 370, root - 7, 66, 29, honey, 0.8);
    const roll = 0.23 * sin(0.92 * t);
    for (let row = -5; row <= 5; row++) {
      const a = row * 0.263 + roll;
      for (let k = 0; k < 16; k++) {
        const u = 0.266 + (k + (row & 1) / 2) * 0.044;
        const x = u * 400, r = girth(u), y = spine(u) + sin(a) * r;
        const shine = max(0, cos(a + 0.58 + 0.39 * cos(phase * 0.5 - x / 56))) ** 9;
        const b = 0.142 * r * cos(a);
        c.beginPath();
        c.moveTo(x - 6, y - b);
        c.quadraticCurveTo(x + 15, y, x - 5, y + b);
        line(c, 1.8, rgba(white, 0.17 + 0.64 * shine));
        if (shine > 0.46) oval(c, x + 2, y, 4.5, b * 0.69, rgba(white, shine * 0.64));
      }
    }
    c.restore();
    for (let i = 0; i < (low ? 50 : 116); i++) {
      const [u, v, p] = samples[i];
      const x = 400 * u, y = spine(u) - girth(u) * (1 + v * v * 0.28);
      const r = 0.6 + p * 2;
      oval(c, x, y, r, r, rgba(white, 0.57 + 0.42 * sin(t * 1.8 + i)));
    }
    c.beginPath();
    c.moveTo(90,-76); c.bezierCurveTo(131,-49,116,16,72,30);
    line(c, 3, rgba(white, 0.76));
    c.beginPath();
    c.moveTo(24,3); c.bezierCurveTo(-12,2,-14,39,55,47 + sin(phase)*11);
    line(c, 1.8, rgba(rim, 0.94));
    glow(c, 389, root, 73, 24, gold, 0.82);
    c.beginPath();
    c.moveTo(8, 0); c.bezierCurveTo(22,12,45,6,50,0);
    line(c, 2.4, rgba(white, 0.62));
    oval(c, 53, -31, 14, 14, '#fff4af');
    oval(c, 53, -31, 11, 11, '#452118');
    oval(c, 49, -35, 3.4, 3.4, '#fff');
    veil(107, -5, 145, 118, -90, 7, 0.7, 1);
    star(c, 150 + 57 * cos(0.6 * t), -81, 31, white, 0.82);
  }

  // A contracting bell, with the filaments anchored to its rim. The oral
  // arms are two edges of a turning, pleated strip projected onto the canvas.
  function medusa(c, t, low, light, distant) {
    const mint = light ? '0,95,153' : '124,255,241';
    const orchid = light ? '106,55,170' : '244,167,255';
    const pearl = light ? '44,72,179' : '212,248,255';
    const pulse = t * 1.65, contract = (1 + cos(pulse)) ** 2 / 4;
    const r = 172 - 28 * contract, h = 157 + 22 * contract;
    const drift = a => 0.095 * sin(a * 8 + 0.5 * t);
    const rim = a => [r * cos(a), r * (0.3 * sin(a) + drift(a) * 0.4)];
    const steps = distant ? 18 : low ? 34 : 48;
    glow(c, 0, -56, 319, 258, light ? sky : mint, 0.35);
    // Long hairlike tentacles move in a slow current behind the silk.
    const count = distant ? 6 : low ? 13 : 21;
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count + 0.37 * sin(0.3 * t);
      const [x,y] = rim(a);
      const [l,b,d] = samples[i + 44];
      const length = 241 + 291 * l;
      c.beginPath();
      c.moveTo(x, y);
      for (let j = 1; j <= steps; j++) {
        const u = j / steps;
        const dx = u * ((b - 0.5) * 206 + 39 * sin(9 * u - t + a) + 78 * sin(5 * u - 0.68 * t));
        const px = x * (1 - 0.41 * sin(PI * u)) + dx, py = y + length * u;
        c.lineTo(px, py);
        if (!distant && (j + i) % 9 === 0) {
          c.fillStyle = rgba(pearl, 0.64 + 0.35 * sin(i + j + pulse));
          c.fillRect(px-1.65, py-1.65, 3.3, 3.3);
        }
      }
      line(c, 0.8 + d * 1.8, wash(c, 0, 0, 0, length, [rgba(mint,0.9),rgba(i%2 ? orchid : pearl,0.72),rgba(mint,0)]));
    }
    for (let k = 0; k < (distant ? 2 : 4); k++) {
      const a = k * 1.55;
      const length = 255 + 104 * seed(k+7);
      const breadth = 27 + k * 2;
      const edge = (u, side) => {
        const b = u * 14 + a - pulse;
        const offset = (0.95 - 0.83 * u * u) * breadth;
        const x = (k - 1.5) * 42 + u * 48 * sin(6 * u - 0.68 * t)
          + offset * (sin(b * 0.84) + side * (cos(b) + 0.087 * sin(3 * b)));
        return [x, u * length + side * offset * 0.26 * sin(b)];
      };
      const folds = distant ? 26 : 74;
      c.beginPath();
      for (let j = 0; j <= folds; j++) c.lineTo(...edge(j / folds, -1));
      for (let j = folds; j >= 0; j--) c.lineTo(...edge(j / folds, 1));
      c.closePath();
      c.fillStyle = wash(c, 0, 0, 0, length, [rgba(orchid,0.78), rgba(mint,0.36), rgba(orchid,0.07)]);
      c.fill();
      line(c, 1.7, rgba(k % 2 ? mint : orchid,0.72));
    }

    oval(c, 0, 0, r, r*0.31, rgba(orchid, 0.27));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + 0.29 * t;
      const x = r * 0.44 * sin(a);
      glow(c, x, -52 + 12 * cos(a), r * 0.51, 81, orchid, 0.86);
    }
    c.beginPath();
    c.ellipse(0, 0, r, h, 0, PI, TAU);
    for (let j = 0; j <= steps; j++) c.lineTo(...rim(j * PI / steps));
    c.closePath();
    c.fillStyle = wash(c, 0, -h, 0, r * 0.35, [rgba(pearl,0.95),rgba(mint,0.48),rgba(sky,0.13),rgba(lilac,0.3),rgba(mint,0.7)]);
    c.fill();
    line(c, 3, rgba(mint, 0.87));
    glow(c, -51, -h * 0.76, 92, 49, white, 0.74);
    // Broad, curved bands of reflected light skim the glassy surface.
    c.beginPath();
    c.ellipse(0, -6, r * 0.925, h * 0.9, 0, PI * 1.16, PI * 1.82);
    line(c, 5.5, wash(c,-r,0,r,0,[rgba(pearl,0),rgba(white,0.82),rgba(pearl,0.09),rgba(mint,0)]));
    c.beginPath();
    for (let j = 0; j <= steps; j++) {
      const [x,y] = rim(j * PI / steps);
      c.lineTo(x * 0.982, y - 13);
    }
    line(c, 4, wash(c,-r,0,r,0,[rgba(pearl,0.64),rgba(orchid,0.9),rgba(mint,0.86),rgba(pearl,0.16)]));
    for (let k = 0; k < 16; k++) {
      const a = TAU * k / 16 + 0.14 * t;
      const [x,y] = rim(a);
      c.beginPath();
      c.moveTo(0, -h);
      c.bezierCurveTo(0.59 * x, -h, 1.12 * x, -0.64 * h, x, y);
      line(c, 2, rgba(k % 2 ? mint : pearl, 0.29 + 0.24 * sin(a)));
    }
    for (let i = 0; i < (distant ? 18 : low ? 75 : 155); i++) {
      const [a,b,d] = samples[151 + i];
      const [x, y] = rim(a * PI);
      const z = 1.2 + 2.5 * d ** 3;
      oval(c, x * (1 - 0.09 * b * b), y - b ** 4 * h * 0.65, z, z, rgba(pearl,0.54 + 0.4 * cos(pulse + i)));
    }
    if (!distant) {
      for (let k = 0; k < 5; k++) {
        const [x,y] = rim((0.078 + 0.213 * k) * PI);
        star(c, x, y, 13 + 13 * sin(k + t), white, 0.93);
      }
    }
  }

  function tide(c, f, x, y, size, compact, warm) {
    const {w, h, t, flight = t, bass = 0, beat = 0, light, preview, banner, mobile} = f;
    // Avoid an audible beat making the body jerk. Bass lights the water
    // instead, and only the integrated motion clock changes swimming speed.
    const clock = 0.55 * t + 0.57 * flight;
    const card = preview || banner;
    const span = warm ? size : card ? min(size, h * 1.39) : min(size, h * 0.68);
    const cx = x - span * (card ? 0.02 : 0.091) * sin(clock * 0.25);
    const cy = y + span * 0.026 * cos(clock * 0.57);
    const tone = warm ? (light ? '251,107,20' : '255,76,55') : (light ? sky : '6,216,235');
    glow(c, cx, cy, size * 1.19, size * 0.72, tone, 0.34 + bass * 0.17);
    const alpha = c.globalAlpha;
    // Very soft caustic shafts and rising motes stay visible behind the
    // discovery card even while the creature itself swims in its local canvas.
    for (let i = 0; i < (compact ? 4 : 8); i++) {
      const [a,b,d] = samples[i + 147];
      const px = (a + 0.04 * cos(t * 0.14 + i)) * w;
      c.beginPath();
      c.moveTo(px, 0);
      c.lineTo(px + 0.083 * w * b, 0);
      c.lineTo(px - 0.16 * h, h * 0.76);
      c.lineTo(px - 0.33 * h, h * 0.76);
      c.closePath();
      c.fillStyle = wash(c,0,0,0,h * 0.76,[rgba(warm ? honey : aqua,0.068 * d),rgba(tone,0)]);
      c.fill();
    }
    for (let i = 0; i < (compact ? 42 : 103); i++) {
      const [a,b,d,e] = samples[i + 212];
      const v = fract(b - clock * (0.016 + d * 0.036));
      const px = w * a + 0.029 * h * cos(t * 0.39 + i), py = h * v;
      const r = min(6, size * 0.008) * (0.27 + e * e);
      c.globalAlpha = alpha * sin(v * PI) * (0.49 + 0.35 * cos(t + i));
      if (i % 5 === 0) glow(c, px, py, 3 * r, 3 * r, warm ? honey : aqua, 0.67);
      else oval(c, px, py, r, r, rgba(warm ? honey : aqua,0.7));
    }
    c.globalAlpha = alpha;
    if (f.backdropOnly) return;
    c.save();
    c.translate(cx, cy);
    c.scale(span / 900, span / 900);
    // Foreshorten the body as it turns. Maintain a steady projected head.
    const yaw = 0.5 * sin(clock * 0.51);
    c.scale(1 - 0.44 * yaw * yaw, 1 - 0.084 * yaw);
    if (warm) {
      c.rotate(0.04 + 0.093 * sin(clock * 0.37));
      c.translate(-408, 0);
      glow(c, 147, -63, 274, 130, gold, 0.18 + beat * 0.22);
      const opacity = c.globalAlpha;
      for (let i = 0; i < (compact ? 67 : 165); i++) {
        const [u,v,a,b] = samples[i + 809];
        const drift = fract(u + clock * (0.082 + 0.034 * a));
        const py = (v-0.5) * (88 + drift * 360) + 45 * sin(1.44 * clock - drift * 7 - 4);
        const r = 0.97 + 2.19 * b ** 2;
        c.globalAlpha = opacity * (0.31 + 0.68 * a) * sin(drift * PI);
        oval(c, 356 + drift * 691, py, r, r, '#fff1ad');
      }
      c.globalAlpha = opacity;
      koi(c, clock, compact, light);
    } else {
      if (!mobile || preview) {
        c.save();
        c.translate(-330, 57 + 33 * sin(clock * 0.74));
        c.rotate(-0.61);
        c.scale(0.41, 0.41);
        c.globalAlpha *= 0.53;
        medusa(c, clock + 1.7, true, light, true);
        c.restore();
      }
      c.rotate((card ? -1.07 : -0.79) + 0.083 * sin(clock * 0.34));
      c.translate(0, -118 + 12 * sin(clock * 1.65));
      glow(c, 0, -62, 220, 174, aqua, 0.2 + beat * 0.28);
      medusa(c, clock, compact, light, false);
    }
    c.restore();
  }

  function draw(id, f) {
    const {ctx: c, w, h, t, gain, light, banner, preview, stage, mobile} = f;
    if (!c || w <= 0 || h <= 0) return;
    const living = id === 'veil_koi' || id === 'pearl_jelly';
    const warm = id === 'golden_whale' || id === 'veil_koi';
    const compact = banner || preview || mobile || gain < 0.61;
    const wide = mobile && w >= 560 && w > h;
    const full = preview || (!light && (stage || banner));
    const x = w * (banner ? 0.743 : preview ? 0.5 : mobile ? wide ? 0.28 : 0.5 : 0.711);
    const y = h * (banner || preview ? 0.46 : mobile ? wide ? 0.44 : 0.31 : warm && stage && !living ? 0.175 : 0.267);
    const size = banner ? min(w * 0.465, h * 2.35) : preview ? min(w * 0.76, h * 2.1)
      : mobile ? wide ? min(w * 0.5, h * 1.13) : w * 0.91 : min(w * 0.485, h * 0.91);
    c.save();
    if (full) {
      const skyColor = c.createLinearGradient(0, 0, 0, h);
      if (living && light) {
        skyColor.addColorStop(0, warm ? '#f1b38e' : '#89ceea');
        skyColor.addColorStop(1, warm ? '#fff7e5' : '#e7e4fa');
      } else if (living) {
        skyColor.addColorStop(0, warm ? '#552334' : '#084464');
        skyColor.addColorStop(0.63, warm ? '#281124' : '#071536');
        skyColor.addColorStop(1, warm ? '#0d1023' : '#140d31');
      } else {
        skyColor.addColorStop(0, light ? (warm ? '#ffddd0' : '#b1c6ef') : warm ? '#280f27' : '#040922');
        skyColor.addColorStop(0.61, light ? (warm ? '#ffc194' : '#d4d6f7') : warm ? '#823127' : '#0d204b');
        skyColor.addColorStop(1, light ? (warm ? '#fff6db' : '#ffede0') : warm ? '#ffba78' : '#090d25');
      }
      c.globalAlpha = min(0.96, 0.6 + gain * 0.33);
      c.fillStyle = skyColor;
      c.fillRect(0, 0, w, h);
    }
    c.globalAlpha = min(1, gain * (full ? 1 : light ? (living ? 0.63 : 0.48) : 0.78));
    const alpha = c.globalAlpha;
    c.fillStyle = warm ? '#ffeab8' : '#9fe6ff';
    for (let i = 0; i < (compact ? 95 : 225); i++) {
      const [a, b, d, e] = samples[i];
      const px = w * fract(a + t * 0.006 * d), py = h * fract(b - t * 0.014 * e);
      c.globalAlpha = alpha * (0.43 + 0.32 * cos(t * 0.84 + i)) * sin(PI * py / h);
      const s = 0.65 + 1.98 * d ** 3;
      c.fillRect(px, py, s, s);
      if (i % 17 === 2) star(c, px, py, 4 + 6 * d, warm ? honey : aqua, 0.9);
    }
    c.globalAlpha = alpha;
    if (living) tide(c, f, x, y, size, compact, warm);
    else if (warm) cloudSea(c, f, x, y, size, compact);
    else score(c, f, x, y, size, compact);
    if (banner) {
      const shade = c.createLinearGradient(0, 0, w * 0.68, 0);
      const color = light ? '239,245,255' : warm ? '25,10,30' : '4,7,26';
      shade.addColorStop(0, rgba(color, 0.88));
      shade.addColorStop(0.49, rgba(color, 0.61));
      shade.addColorStop(1, rgba(color, 0));
      c.fillStyle = shade;
      c.fillRect(0, 0, w * 0.68, h);
    }
    c.restore();
  }
  window.AttuneVoyage = {modes, draw};
})();
