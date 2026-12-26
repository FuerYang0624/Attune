/* Attune · procedural stage scenes. All motion comes from the shared frame clock. */
(() => {
  'use strict';
  const modes = [
    {id: 'moon_lanterns', name: '千灯入夜', desc: '千盏天灯映亮檐角，纸上的梅枝随烛火明灭', stage: true, scifi: false},
    {id: 'azure_wings', name: '蝶梦花溪', desc: '蓝色蝶翼掠过溪面，紫藤落花荡开涟漪', stage: true, scifi: false},
    {id: 'aurora_peaks', name: '雪岭极光', desc: '翡翠光幕拂过雪岭，松林与星光倒映在冰湖', stage: true, scifi: false},
    {id: 'jade_sails', name: '云帆济海', desc: '朱帆迎风展开，长舟越过层叠的青绿浪花', stage: true, scifi: false},
    {id: 'dune_bells', name: '沙海驼铃', desc: '驼队踏过连绵的金沙，西沉的落日勾出长影', stage: true, scifi: false},
    {id: 'starlight_rail', name: '星穹列车', desc: '银色列车驶过高架桥，行星光环横过暮色', stage: true, scifi: true},
    {id: 'crimson_cranes', name: '赤霞云鹤', desc: '丹顶鹤掠过朱红落日，远山与云海在金光中展开', stage: true, scifi: false},
    {id: 'river_fireworks', name: '江城焰火', desc: '烟花在江面上空绽开，灯影和余焰随波摇曳', stage: true, scifi: false},
    {id: 'prism_rose', name: '万华镜', desc: '琉璃花窗层层旋转，彩色棱面随低音开合', stage: true, scifi: false},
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
  let mist, haze;
  function clouds() {
    if (mist) return mist;
    const w = 768, h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    // Keep the noise tile CPU-backed so its first scaled draw matches the
    // later snapshots, including software-rendered gallery thumbnails.
    const c = canvas.getContext('2d', {willReadFrequently:true});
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

  // The lower edge of the original tile is normally below the viewport.
  // Feather it once for mid-air wisps or clouds threading between summits.
  function cloudVeil() {
    if (haze) return haze;
    const mist = clouds();
    haze = document.createElement('canvas');
    haze.width = mist.width;
    haze.height = mist.height;
    const c = haze.getContext('2d', {willReadFrequently:true});
    c.drawImage(mist,0,0);
    c.globalCompositeOperation='destination-in';
    c.fillStyle=wash(c,0,haze.height*.56,0,haze.height,['#000','#0008','#0000']);
    c.fillRect(0,0,haze.width,haze.height);
    return haze;
  }

  function cloudBank(c, w, h, offset, opacity, feather = false) {
    const tile = feather ? cloudVeil() : clouds();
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

  // Three stage pieces share the same clock as the rest of the gallery. A
  // quote card positions its subject on the clear side of the text column.
  function theatre(f, paint) {
    const {ctx:c,w,h,gain,light,banner,preview,mobile,stage} = f;
    const portrait = h > w;
    const x = w * (banner ? .75 : preview || portrait ? .5 : mobile ? .28 : .675);
    const y = h * (portrait ? .305 : stage && !preview ? .34 : .425);
    const radius = min(h, w * (mobile ? .96 : banner ? .6 : .75));
    const compact = mobile || preview || gain < .61;
    const opacity = min(1, gain * (stage || preview ? 1.36 : light ? .63 : .87));
    c.save();
    c.globalAlpha = opacity;
    paint(c, f, x, y, radius, compact);
    if (banner) {
      c.globalAlpha = 1;
      const ink = light ? '245,247,252' : '9,12,29';
      c.fillStyle = wash(c, 0, 0, .69*w, 0, [rgba(ink,.96), rgba(ink,.85), rgba(ink,0)]);
      c.fillRect(0, 0, w*.69, h);
    }
    c.restore();
  }

  // Body coordinates run from the trailing toes (-116) to the bill (112).
  // Each wing has a shoulder, a folding wrist and a fan of lagging primaries.
  function crane(c, x, y, size, phase, far) {
    const ink = '#171523', ivory = '#fff6dc';
    c.save();
    c.translate(x, y + 2.6*size*sin(phase-.45));
    c.scale(size,size);
    c.rotate(-.065 + .045*cos(phase));
    function wing(back) {
      const lift = .23 + sin(phase - .12);
      const sweep = .14*cos(phase);
      c.save();
      c.translate(back ? 9 : 2, -3);
      c.transform(1, -.07, (back ? -.42 : .62) + sweep,
        (back ? .56 : -.25) + lift*.7, 0, 0);
      const wrist = 10*cos(phase-.56);
      // Black-tipped fingers separate on the upstroke.
      for (let i=0; i<10; i++) {
        const angle = .63 - i*.147;
        const px = 10 - i*4.4;
        const tx = px + 29*sin(angle) + wrist;
        const ty = -82 + i*2.95 - 20*cos(angle);
        c.beginPath();
        c.moveTo(px-4, -47 + i);
        c.quadraticCurveTo(px-6, ty+8, tx, ty);
        c.quadraticCurveTo(px+5, ty+13, px+5, -44+i);
        c.fillStyle = i < 6 ? ink : '#40303a';
        c.fill();
        line(c,.58,'#ffda92');
      }
      c.beginPath();
      c.moveTo(-26,1);
      c.bezierCurveTo(-40,-14, -46,-46, -32,-64);
      c.quadraticCurveTo(-12,-74, 15+wrist*.48,-72);
      c.bezierCurveTo(10+wrist*.43,-50, 33,-32, 12,1);
      c.closePath();
      c.fillStyle = wash(c,0,-75,12,1,back ? ['#ddb8ab','#956867','#513c48'] : ['#fff7e5','#f0d9cc','#fffbee']);
      c.fill();
      line(c,1.3,'#fff5c5');
      if (!far) {
        c.beginPath();
        for (let i=0;i<13;i++) {
          c.moveTo(11-i*2.9, -11);
          c.quadraticCurveTo(-1-i*2.7,-33, 13-i*3.8+wrist*.46,-69+i*.64);
        }
        line(c,.8,'#97605450');
      }
      c.restore();
    }
    c.beginPath();
    for (const side of [-1,1]) {
      c.moveTo(-21,3*side);
      c.lineTo(-72,7+side*2.4);
      c.lineTo(-110,10+side*4);
      c.lineTo(-116,12+side*4);
    }
    line(c,2.1,ink);
    wing(true);
    // A continuous black neck, white nape and red crown distinguish the crane.
    c.beginPath();
    c.moveTo(6,-6);
    c.bezierCurveTo(36,4, 59,-18, 82,-15);
    line(c,8.4,ink);
    c.beginPath();
    c.moveTo(17,-8);
    c.bezierCurveTo(32,1, 60,-22, 82,-18);
    line(c,2.8,ivory);
    c.beginPath();
    c.moveTo(81,-19); c.lineTo(112,-15); c.lineTo(82,-13);
    c.fillStyle='#32202b'; c.fill(); line(c,.8,'#f2b270');
    oval(c,82,-16,7,5.3,ink);
    oval(c,81,-20,5.2,2.4,'#fb3721');
    oval(c,85,-17,1.1,1.1,'#ffdb87');
    c.beginPath();
    c.moveTo(-56,11);
    c.bezierCurveTo(-33,1, -8,-25, 24,-6);
    c.bezierCurveTo(14,13, -12,11, -35,4);
    c.fillStyle=wash(c,0,-13,5,11,['#fffef9','#ffecce','#c99071']); c.fill();
    line(c,.9,'#fbeaad');
    wing(false);
    c.restore();
  }

  function cranes(c, f, x, y, r, low) {
    const {w,h,t,light,banner,backdropOnly,bass=0,beat=0,high=0} = f;
    const sun = .307*r, horizon = y + r*.37, base = c.globalAlpha;
    c.fillStyle=wash(c,0,0,0,horizon,light
      ? ['#df8d69','#ffd7a3','#fff1c8','#ffe4b8']
      : ['#210d26','#a52d34','#f97643','#ffd878']);
    c.fillRect(0,0,w,h);
    glow(c,x,y,sun*2.5,sun*2, gold,.63+bass*.24);
    oval(c,x,y,sun,sun,wash(c,x,y-sun,x,y+sun, light
      ? ['#ffbb59','#fc4724','#c41330'] : ['#fffce5','#ffe188','#ff9130']));
    c.beginPath(); c.arc(x,y,sun*1.035,0,TAU);
    line(c,max(.7,sun*.004),'#ffedc090');
    // Stratus banks and distant foothills travel at different rates.
    c.save();
    c.translate(0,y-.51*r);
    cloudBank(c,w,r*.30,t*.004,.24,true);
    c.restore();
    for (let layer=0;layer<4;layer++) {
      const near = layer/3;
      const s = low ? 192 : 326;
      c.beginPath();
      for(let i=0;i<=s;i++) {
        const u=i/s, v=(u*w-x)/r;
        const k=v + t*.008*(layer+1) + layer*31;
        const slope=min(1,Math.abs(v)*1.17);
        const height=.065*sin(k*7.4)+.038*sin(15*k+.7)+.022*cos(42*k)+.01*sin(k*115)+.016*samples[i+layer*240][3];
        const top=y+r*(.188 + near*.252 - slope*(.26+near*.045) + height);
        c.lineTo(w*u,top);
      }
      c.lineTo(w,h);c.lineTo(0,h);c.closePath();
      c.fillStyle=wash(c,0,y-.06*r,0,h,[['#ae3637','#ffaf65'],['#82223b','#ec6a38'],
        ['#4f1832','#952835'],['#210e24','#080812']][layer]);
      c.fill();line(c,max(.62,.0016*r),'#ffd778c2');
      if (layer < 3) {
        c.save();c.clip();
        const rim=y+r*(.18+near*.25), shadow=rim-r*.36;
        c.fillStyle=wash(c,0,shadow,0,rim,['#29162b66','#7f133100','#ffc77378']);
        c.fillRect(0,shadow,w,r*.7);
        c.restore();
      }
      if (layer===1 || layer===2) {
        c.save();
        c.translate(0, horizon-.52*r+layer*.055*r);
        cloudBank(c,w,r*.479,t*(.006+layer*.003),.68,true);
        c.restore();
      }
    }
    c.save();
    c.translate(0,horizon-.25*r);
    cloudBank(c,w,r*.30,t*.018,.17,true);
    c.restore();
    c.fillStyle=wash(c,0,horizon-.09*r,0,horizon+.056*r,['#160c2300','#160c2322','#0c0b1b']);
    c.fillRect(0,horizon-.09*r,w,h);
    // Flowing gold flecks like fine metal on lacquer.
    c.fillStyle='#ffe494';
    for (let i=0;i<(low?68:144);i++) {
      const [a,b,d,e]=samples[350+i];
      const px=w*fract(a+t*.015*(d+.4)), py=h*fract(b-t*.007*d);
      const k= (.65+2.9*e*e)*max(.7,r/620);
      c.globalAlpha=base*(.43+.31*sin(t*(d+.9)+i)+.16*high);
      c.fillRect(px,py,k*1.45,k);
      if(i%16===2)star(c,px,py,k*4,honey,.88);
    }
    c.globalAlpha=base;
    if (backdropOnly) return;
    const lead = x + r*.025*cos(t*.41), altitude = y + r*(.029*sin(t*.54)-.012*beat);
    const k = r*.00247*(banner ? 1.08 : 1);
    for (const [dx,dy,z,p] of [[-.42,-.16,.22,1.03],[-.344,-.086,.28,.45],[.36,-.154,.34,2.1],[-.37,.17,.39,2.85]]) {
      crane(c,lead+r*(dx+.03*cos(t*.26+p)),altitude+r*(dy+.037*sin(t*.53+p)),
        k*z,1.83*t+p,true);
    }
    crane(c,lead,altitude,k,t*1.85-1.25,false);
  }

  // Shells are sampled in three dimensions. Each trail follows the same
  // ballistic path as its tip, with exponential drag and quadratic fall.
  function shell(c,x,y,r,age,color,beat,high,low,offset) {
    const base=c.globalAlpha;
    const radius = u => 1.05*(1-Math.exp(-4.7*u));
    const fall = u => r*.68*u*u;
    const count = low?105:164;
    const fade = min(1,age*15,(1-age)*2.84);
    glow(c,x,y+fall(age),r*1.38,r*1.38,color,fade*(.48+.24*beat));
    glow(c,x,y,r*.46,r*.46,white,fade*.48*(1-age));
    const front=radius(age);
    for (let k=0;k<3;k++) {
      const end=max(0,age-.074*k), start=max(0,end-.078);
      const a=radius(end), b=radius(start);
      const ya=y+fall(end), yb=y+fall(start);
      if (!a) break;
      c.beginPath();
      for (let i=0;i<count;i++) {
        const [d,p,q]=samples[i+offset];
        const angle = (i+.52*p)*TAU/count;
        const l=r*sqrt(1-(1.7*q-.85)**2)*(.77+.3*d);
        const dx=l*cos(angle),dy=l*sin(angle);
        c.moveTo(x+dx*a,ya+dy*a);c.lineTo(x+dx*b,yb+dy*b);
      }
      line(c,max(.72,r*.009),rgba(color,fade*(1.1-k*.375)));
      if (!k) line(c,max(1.6,r*.033),rgba(color,fade*.29));
    }
    // A few warmer trails stay alight and sag into the wind after the
    // faster sparks disperse. Sample those trajectories again for embers.
    const willow=offset===3*173 || offset===0;
    if(willow){
      const count=low ? 24 : 43, curl=age*age;
      const span=min(.49,age);
      glow(c,x,y,r*.85,r*.77,'255,123,44',fade*.48);
      for(let k=0;k<count;k++){
        const [a,b,d,z]=samples[offset+k+961];
        const theta=(k+a)*TAU/count;
        const vx=cos(theta)*r*(.68+.56*d),vy=sin(theta)*r*(.74+.42*d);
        const gravity=.66+.96*z;
        const ex=x+front*vx+r*curl*(.25+.18*a);
        const ey=y+front*vy+gravity*fall(age);
        const spark=age*(2.4+b*3.6)+a;
        c.globalAlpha=base*fade*(.32+.65*b);
        c.beginPath();
        for(let s=0;s<=8;s++){
          const u=s/8, sec=age-span*(1-u);
          const travel=radius(sec);
          const px=x+travel*vx+r*sec*sec*(.25+.18*a);
          const py=y+travel*vy+gravity*fall(sec);
          c.lineTo(px,py);
          const ember=(spark+u)*6;
          if(s>3 && sin(ember+k)>.13){
            c.fillStyle='#ffefa7';
            c.fillRect(px+r*.012*cos(k+s),py+r*.034*b*(1-u),1+r*.004,1+r*.005);
          }
        }
        line(c,max(.75,r*.006),rgba(honey,.45+.33*sin(k*132+age*7)));
        if(k%3===0)line(c,max(1.6,r*.034),rgba(gold,.32));
        if(k%4===0)glow(c,ex,ey,r*.11,r*.09,gold,.9);
      }
      c.globalAlpha=base;
    }
    const cy=y+fall(age);
    c.fillStyle='#fff9d7';
    for (let i=0;i<count;i++) {
      const [d,p,q,z]=samples[i+offset];
      const angle=(i+.52*p)*TAU/count;
      const l=front*r*sqrt(1-(1.7*q-.85)**2)*(.77+.3*d);
      const px=x+l*cos(angle),py=cy+l*sin(angle);
      const u=max(1.15,r*.014)*(1+.36*high);
      c.globalAlpha=base*fade*(.65+.34*sin(21*age+199*z));
      c.fillRect(px-u/2,py-u/2,u,u);
      if(i%12===0)star(c,px,py,u*5,color,1);
    }
    c.globalAlpha=base;
    c.beginPath();
    for(let i=0;i<40;i++){
      const angle=i*TAU/40;
      const r1=r*front*(.42+.035*sin(5*angle));
      const r2=r1*(.68+.1*beat);
      c.moveTo(x+r1*cos(angle),cy+r1*sin(angle));
      c.lineTo(x+r2*cos(angle),cy+r2*sin(angle));
    }
    line(c,max(.8,r*.008),rgba(white,fade*.86));
  }

  function pagoda(c,x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    c.fillStyle='#0d0f28';c.fillRect(-1,-126,2,38);
    for (let j=0;j<5;j++) {
      c.translate(0,-18);
      const k=36-j*4;
      c.fillStyle='#14132c';c.fillRect(-k*.54,0,k*1.08,19);
      c.fillStyle='#ffb459';
      for(let i=-3;i<=3;i++) c.fillRect(k*.139*i-1.4,6,2.8,8);
      c.beginPath();
      c.moveTo(-k,-4); c.quadraticCurveTo(-k*.51,2,0,-17);
      c.quadraticCurveTo(k*.51,2,k,-4);
      c.quadraticCurveTo(k*.77,8,0,4);
      c.quadraticCurveTo(-k*.77,8,-k,-4);
      c.fillStyle='#09112b'; c.fill();line(c,1.05,'#ffc774');
      glow(c,0,8,k*1.2,10,gold,.56);
    }
    star(c,0,-38,10,honey,1);
    c.restore();
  }

  function fireworks(c,f,x,y,r,low) {
    const {w,h,t,light,backdropOnly,beat=0,high=0,flight=0}=f;
    const base=c.globalAlpha;
    const water=y+.355*r;
    c.fillStyle=wash(c,0,0,0,water,light
      ? ['#4450aa','#af5b9b','#ffad77'] : ['#070724','#271343','#873463']);
    c.fillRect(0,0,w,h);
    c.fillStyle='#ffe0ba';
    for(let i=0;i<120;i++){
      const [a,b,d]=samples[i+680];
      c.globalAlpha=base*(.45+.3*cos(i+t));
      c.fillRect(a*w,b*water,.6+1.4*d,.6+1.4*d);
    }
    c.globalAlpha=base;
    // In portrait, put the skyline near the bottom of the cover.
    const resolution = max(.75, r/590);
    for(let i=0;i<88;i++){
      const [a,b,d,e]=samples[178+i];
      const width=w/72, height=(.014+.085*b)*r;
      const px=i*w/88,top=water-height;
      c.fillStyle=d<.55?'#26163c':'#10102a';
      c.fillRect(px,top,width+1,height+1);
      c.fillStyle=a>.7?'#ffc078':'#eb6a75';
      for(let j=0;j<4;j++) if (fract(j*.69+e)<.73)
        c.fillRect(px+width*.25,top+height*(.16+.2*j),width*.24,resolution);
    }
    pagoda(c,x+r*.28,water,r*.00194);
    c.fillStyle=wash(c,0,water,0,h,['#542356','#170e31','#04051a']);
    c.fillRect(0,water,w,h-water);
    const clock=t*.211+flight*.052;
    // Non-integer delays keep at least two shells lit while others rise.
    const shells = [
      [-.655,-.068,.286,'70,230,255',.27], [.45,-.138,.206,'147,168,255',.05],
      [-.158,-.145,.268,'255,78,138',.18], [.163,-.04,.298,'255,185,79',.105],
      [-.325,.112,.18,'255,121,77',.755]
    ];
    for(let j=0;j<shells.length;j++){
      const [dx,dy,rad,rgb,lag]=shells[j];
      const age=fract(clock+lag);
      const px=x+r*(dx * min(1.44,w/r*.48) + .042*sin(53*floor(clock+lag+1)+j*11));
      const py=y+r*dy;
      if (!backdropOnly) {
        if(age<.2){
          const up=age*5, tip=water-(water-py)*(1-(1-up)**2);
          const trail=c.createLinearGradient(px,tip,px,water);
          trail.addColorStop(0,rgba(honey,.92));trail.addColorStop(1,rgba(rgb,0));
          c.beginPath();c.moveTo(px,tip);c.lineTo(px,water);
          line(c,resolution*1.5,trail);
          star(c,px,tip,r*.022,honey,1);
        } else shell(c,px,py,r*rad,(age-.2)*1.25,rgb,beat,high,low,j*173);
      }
      // Broken columns of reflected colour. Offset and length grow with distance.
      const height=h-water;
      const energy=age<.2?.13:.18+.76*sin(PI*(age-.2)*1.25);
      glow(c,px,water,r*rad*.66,height*1.27,rgb,.45*energy);
      for(let k=0;k<(low?42:80);k++) {
        const [a,b,d,e]=samples[k+1140+j*144];
        const py=water+height*a*a;
        const shift=r*rad*((b-.5)*(.22+a*.83)+.13*sin(t*1.6+89*a));
        c.fillStyle=rgba(k%6===0 ? white : rgb,energy*(.16+.7*e)*(1-.6*a));
        c.fillRect(px+shift,py,r*(.008+.075*a*d),resolution*(.8+1.3*e));
      }
    }
    // Discontinuous glints travel across the wind-ruffled river surface.
    for (let k=0;k<(low?58:112);k++){
      const [a,b,d,e]=samples[1547+k];
      const sy=water+(h-water)*a*a;
      const sx=w*fract(b+.012*t*(.35+d));
      const flicker=.53+.42*sin(72*d+t*(1.12+1.75*e));
      c.globalAlpha=base*flicker*(.76-.55*a);
      c.fillStyle=d>.67?'#ffe484':d>.48?'#ff8085':'#90bbff';
      c.fillRect(sx,sy,r*(.012+.048*a*e),resolution*(.45+.7*d));
      if(k%7===0)glow(c,sx,sy,.047*r,resolution*2.5,honey,.54);
    }
    c.globalAlpha=base;
    for(let j=0;j<88;j++) {
      const b=samples[327+j][1];
      const px=w*j/88;
      c.fillStyle=rgba(honey,.33+.65*b);
      c.fillRect(px,water-3*resolution, .0035*w,2*resolution);
      if (j%9===0)glow(c,px,water,16*resolution,6*resolution,gold,.69);
    }
  }

  // A rotating stained-glass rose. Facets are true moving polygons around a
  // shared hinge, with separate specular glints along their leading ridges.
  function rose(c,f,x,y,r,low) {
    const {w,h,t,banner,preview,mobile,light,backdropOnly,bass=0,mid=0,high=0,beat=0}=f;
    const base=c.globalAlpha;
    if (!mobile && !preview) { x=w*.5; y=h*.49; }
    if (preview) y=h*.5;
    c.fillStyle=wash(c,0,0,w,h,light?['#a8c8ff','#efd3ed','#96f0ec']:['#020a1c','#160824','#010b18']);
    c.fillRect(0,0,w,h);
    glow(c,x,y,r*.82,r*.75,'106,50,255',.36+.16*mid);
    const radius=r*(banner ? .47 : .49);
    const palette=['224,105,255','74,147,255','59,246,232','255,181,98'];
    const axis=t*.073;
    for (let j=0;j<36;j++) {
      const angle=TAU*j/36+axis;
      const rgb=palette[j%4], wave=.5+.5*cos(t*.98+j*4.1);
      const cosA=cos(angle),sinA=sin(angle);
      const reach=Math.hypot(w,h);
      const ray=c.createLinearGradient(x,y,x+reach*.65*cosA,y+reach*.65*sinA);
      ray.addColorStop(0,rgba(rgb,.15));ray.addColorStop(.36,rgba(rgb,.075+.11*wave));ray.addColorStop(1,rgba(rgb,0));
      c.beginPath();c.moveTo(x,y);c.lineTo(x+reach*cosA,y+reach*sinA);
      const da=.007+.028*wave;
      c.lineTo(x+reach*cos(angle+da),y+reach*sin(angle+da));
      c.fillStyle=ray;c.fill();
    }
    if (backdropOnly) return;
    c.save();
    c.translate(x,y);
    c.scale(radius/300,radius/300);
    c.lineCap='round';
    for(let i=0;i<5;i++){
      const rad=280+i*48+7*sin(t*.56+i);
      c.beginPath();c.arc(0,0,rad,0,TAU);
      line(c,.72,rgba(aqua,.37));
      c.save();c.rotate(t*(i%2===0?-.04:.043));
      c.beginPath();
      for(let j=0;j<84;j++){
        const a=j*TAU/84, d=j%7?4:11;
        c.moveTo(rad*cos(a),rad*sin(a));c.lineTo((rad+d)*cos(a),(rad+d)*sin(a));
      }
      line(c,1.28,rgba(white,.61));
      c.restore();
    }
    const bands=low ? 4 : 5;
    for (let j=bands-1;j>=0;j--) {
      const n=[8,12,12,18,24][j];
      const u=[68,131,208,310,458][j];
      const hinge=u*(.28+.057*sin(t*.8+j));
      const movement=sin(t*.68+j*1.42);
      const opening=.9+.074*movement+.06*bass+.038*beat;
      const d=u*opening, half=d*PI/n;
      const rgb=palette[j%4],edge=palette[(j+1)%4];
      c.save();
      c.rotate((j%2?-1:1)*t*(.08+.027*j)+.14*movement);
      const glass=wash(c,hinge,0,d,0,['#24185e',rgba(rgb,.75),rgba(edge,.46),rgba(white,.85)]);
      const cut=wash(c,hinge,0,d,0,[rgba(edge,.3),rgba(rgb,.42),'#321871b0',rgba(edge,.8)]);
      for(let i=0;i<n;i++){
        c.rotate(TAU/n);
        const glint=.5+.5*sin(t*1.1+i*7*TAU/n+j);
        const valley=d*.74, ridge=d*(.48+.055*sin(t+j));
        const width=half*(.77+.17*mid+.18*sin(.55*t+j));
        c.globalAlpha=base*(.72+.28*glint)*(j>3?.44:j===3?.72:1);
        c.beginPath();
        c.moveTo(hinge,0);c.lineTo(valley,-width);c.lineTo(d,0);
        c.lineTo(ridge,width*.1);c.closePath();
        c.fillStyle=glass;c.fill();line(c,.82,rgba(white,.9));
        c.beginPath();
        c.moveTo(hinge,0);c.lineTo(valley,width);c.lineTo(d,0);
        c.lineTo(ridge,width*.1);c.closePath();
        c.fillStyle=cut;c.fill();line(c,.75,rgba(edge,.84));
        c.beginPath();c.moveTo(valley,-width);
        c.lineTo(ridge,width*.1);c.lineTo(valley,width);
        c.lineTo(d*.865,0);c.closePath();
        c.fillStyle=rgba(rgb,.17+.29*glint); c.fill();
        line(c,1.16,rgba(white,.42+.31*glint));
        c.beginPath();c.moveTo(hinge,0);c.lineTo(d*.824,-width*1.01);
        c.lineTo(d*1.06,0);c.lineTo(d*.824,width*1.01);c.closePath();
        line(c,.87,rgba(honey,.81));
        if (glint>.71)star(c,d,0,17+18*high,white,(glint-.71)*3.4);
      }
      c.restore();
    }
    c.globalAlpha=base;
    glow(c,0,0,125,125,aqua,.71+.19*bass);
    c.beginPath();
    for(let k=0;k<48;k++){
      const angle=k*TAU/48-t*.27;
      const end=(k%4===0?103:68)*(1+.18*mid);
      c.moveTo(8*cos(angle),8*sin(angle));
      c.lineTo(end*cos(angle),end*sin(angle));
    }
    line(c,1.07,rgba(white,.55+.23*high));
    glow(c,0,0,81,81,white,.61+.23*bass);
    star(c,0,0,67+beat*31,white,.91);
    oval(c,0,0,10,10,'#fff');
    c.restore();
    for(let j=0;j<(low?64:144);j++){
      const [a,b,d,e]=samples[792+j];
      const u=fract(t*.083*(d+.74)+a), angle=b*TAU-axis;
      const px=x+u*w*cos(angle),py=y+u*h*sin(angle);
      c.globalAlpha=base*sin(PI*u)*(.42+.36*high);
      c.fillStyle='#fff4dd';
      c.fillRect(px,py,1.2+2.9*e,1.2+2.9*e);
    }
  }

  // Six journeys. Reuse vector outlines for repeated subjects, never bitmaps of
  // moving objects. All transforms are relative to the scene's own clock.
  const outlines = new Map();
  function motif(c, shape, fill, stroke, width = 1) {
    // Only pass literal SVG paths here. Changing geometry uses beginPath().
    if (!outlines.has(shape)) outlines.set(shape, new Path2D(shape));
    const path = outlines.get(shape);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path); }
  }

  function dust(c, w, height, r, t, count, rgb, speed = 0) {
    const base = c.globalAlpha;
    c.fillStyle = rgba(rgb, 1);
    for (let j = 0; j < count; j++) {
      const [a,b,d,e] = samples[1400+j];
      const x = fract(a + t*speed*(.3+e))*w, y = b*height;
      const s = max(.7,r*.0014)*(1+d*d*1.8);
      c.globalAlpha = base*(.55 + .39*sin(t*(.8+e)+j));
      c.fillRect(x,y,s,s);
      if (j%19 === 0) star(c,x,y,s*5,rgb,.8);
    }
    c.globalAlpha = base;
  }

  function paperLantern(c, x, y, size, tilt, fire, near) {
    c.save();
    c.translate(x,y);
    c.rotate(tilt);
    c.scale(size,size);
    glow(c,0,15,165,157,'255,68,10',.32+.34*fire);
    const paper = wash(c,0,-67,0,60,['#ed5531','#dd230e','#ff8321','#fff89c']);
    motif(c,'M-55-55Q-52-70 0-70T55-55Q60-20 40 57Q0 74-40 57Q-60-20-55-55Z',
      paper,'#ffbe62',1.5);
    glow(c,0,31,56,78,'255,213,52',.66+.3*fire);
    if (near) {
      // Thin bamboo seams on translucent paper and a plum blossom print.
      for(let i=-2;i<=2;i++){
        c.beginPath();
        c.moveTo(20*i,-67+.78*i*i);
        c.quadraticCurveTo(22*i,-12,15*i,56);
        line(c,1.2,'#b8321e66');
      }
      motif(c,'M-55-32Q0-43 55-32 M-54-20Q0-31 54-20 M-43 44Q0 53 43 44',
        null,'#ffda79a8',1.5);
      motif(c,'M-48 22Q-24 17-14 6T28-8M-29 17L-13-14M-9 3L16 13L30 10',
        null,'#862421c7',2.2);
      for(const [u,v,s] of [[-34,9,7],[-18,-6,5],[2,8,6],[13,-7,8],[28,-9,4],[23,13,5]]){
        for(let j=0;j<5;j++) oval(c,u+s*cos(j*TAU/5),v+s*sin(j*TAU/5),s*.65,s*.65,'#b83222');
        oval(c,u,v,s*.37,s*.37,'#ffe289');
      }
    }
    oval(c,0,57,40,8,'#ffef93');
    line(c,2,'#ff7e2a');
    glow(c,0,46,47,34,honey,.78);
    oval(c,0,55,8,9+6*fire,'#fffdd5');
    c.restore();
  }

  function lanternSky(c, f, x, y, r, low) {
    const {w,h,t,light,backdropOnly,beat=0,bass=0}=f;
    const base=c.globalAlpha, ridge=y+.372*r;
    c.fillStyle=wash(c,0,0,0,ridge,light?['#7c78a7','#f0a796','#ffefaa']
      :['#080c33','#411b46','#932f49','#ff8e4d']);
    c.fillRect(0,0,w,h);
    dust(c,w,ridge,r,t,low?80:186,honey);
    const moonX=x-.36*r, moonY=y-.19*r;
    glow(c,moonX,moonY,r*.26,r*.25,'255,194,167',.52);
    oval(c,moonX,moonY,.082*r,.082*r,'#fff3d2');
    c.save();
    c.translate(0,moonY-.13*r);
    cloudBank(c,w,r*.34,t*.006,.59,true);
    c.restore();
    // Little pools of fire recede into the warm haze at the skyline.
    for(let i=0;i<(low?76:153);i++){
      const [a,b,d,e]=samples[618+i];
      const v=fract(b+t*(.009+.043*d));
      const px=w*a+r*.042*sin(t*.5+i), py=ridge*(1-v*v);
      const s=r*.0028*(.45+2.2*e*e);
      c.globalAlpha=base*min(1,(1-v)*10)*(.65+.31*sin(t*2+i));
      c.fillStyle=i%3?'#ffae56':'#ffe898';
      c.fillRect(px,py,s,s*1.36);
      if(i%2)glow(c,px,py,5*s,5*s,'255,92,16',.85);
    }
    c.globalAlpha=base;
    const buildings=min(144,Math.ceil(w/(r*.082)));
    for(let i=0;i<=buildings;i++){
      const [a,b]=samples[i%210];
      const dx=max(w/buildings,r*.082), u=i*dx, top=ridge-r*(.016+.062*b);
      c.fillStyle=a>.5?'#441737':'#230f2d';
      c.fillRect(u,top,dx+1,ridge-top);
      c.beginPath(); c.moveTo(u-dx*.19,top);
      c.quadraticCurveTo(u+dx*.15,top+3,u+dx*.5,top-r*.027);
      c.quadraticCurveTo(u+.79*dx,top+3,u+dx*1.19,top);
      c.fillStyle='#26112b'; c.fill(); line(c,.9,'#ff9558');
      c.fillStyle='#ffc05f';
      for(let j=0;j<6;j++) if (j%3!==0 || a>.5) c.fillRect(u+dx*(j+.5)/6,top+3,dx*.066,r*.012);
    }
    pagoda(c,x-.24*r,ridge,r*.00265);
    pagoda(c,x+.396*r,ridge,r*.00166);
    c.fillStyle=wash(c,0,ridge,0,h,['#43152d','#1c0e22','#0c0719']);
    c.fillRect(0,ridge,w,h-ridge);
    const reflections=[x-.24*r,x+.396*r,moonX,x];
    for(const u of reflections) glow(c,u,ridge,.146*r,(h-ridge)*.92,'255,99,38',.48);
    for(let i=0;i<(low?110:214);i++){
      const [a,b,d,e]=samples[918+i];
      const u=fract(b+t*.033*d);
      const px=i%3?reflections[i%4]+r*(a-.5)*(.059+.255*u):w*a;
      c.fillStyle=rgba(i%3?honey:gold,(1-u)*(.57+.29*sin(t+30*e)));
      c.fillRect(px+r*.014*sin(32*u),ridge+(h-ridge)*u*u,r*(.013+.068*u*d),r*.0036);
    }
    if(backdropOnly) return;
    for(let j=0;j<(low?14:22);j++){
      const [a,b,d,e]=samples[j+96];
      const v=fract(b+t*(.047+.021*e)), px=a*w+.057*r*sin(t*.65+j);
      const py=(1-v)*(ridge+r*.18)-r*.09;
      const fade=min(1,Math.hypot(px-x,py-y)/r*3);
      c.globalAlpha=base*min(1,v*9)*fade*fade;
      paperLantern(c,px,py,r*(.00019+.00064*d*d),.17*sin(j+t*.86),e,false);
    }
    c.globalAlpha=base;
    for(const [dx,dy,s] of [[-.334,.11,.49],[.244,-.119,.61],[0,0,1]]){
      const phase=t*.64+dx*8;
      paperLantern(c,x+r*(dx+.032*sin(phase)),y+r*(dy-.057*sin(phase*.72)),
        r*.0026*s,.13*sin(phase+.81),.46+.24*beat+.18*bass+.11*sin(t*12),true);
    }
  }

  function morpho(c, x, y, s, phase, roll, detail) {
    c.save();
    c.translate(x,y);
    c.rotate(roll);
    c.scale(s,s);
    const lift=.51+.49*cos(phase);
    const fore=wash(c,4,12,78,-91,['#241152','#1655d9','#51f1ff','#9e8afa']);
    const hind=wash(c,0,0,45,84,['#2f1154','#248cee','#57fbfa','#8140e7']);
    for(const side of [-1,1]){
      c.save();
      // As the wing comes up its leading edge rises and foreshortens.
      c.transform(side*(.32+.68*lift+side*.095*sin(roll)),-.49*(1-lift),0,1,0,0);
      motif(c,'M0 2Q97-12 66 54Q47 78 27 62L19 89L15 59Q8 55 0 2Z',
        '#091b48','#95eaff',1.6);
      motif(c,'M2 6Q81-8 61 49Q32 78 16 43Z',hind);
      motif(c,'M3 13Q4-27 71-77Q127-114 106-46Q90 4 51 6Z',
        '#09183e','#a4f3ff',1.1);
      motif(c,'M4 8Q27-49 93-75Q109-41 77-12Q68 0 4 8Z',fore);
      if(detail){
        motif(c,'M4 7Q27-12 93-75M4 7L101-44M4 7L87-23M4 7L62 37M4 7L45 65M4 7L28 61',
          null,'#29226388',1.5);
        for(let i=0;i<8;i++){
          oval(c,98-42*(i-2)**2/25,-78+11*i,2.1,3.6,'#ddffff');
          oval(c,22+i*6,61-.017*(i*6-13)**2,1.3,1.3,'#fff1c8');
        }
        oval(c,49,39,9,9,'#123969');
        oval(c,49,39,5.5,5.5,'#ffd691');
        oval(c,49,39,3.5,3.5,'#281938');
      }
      c.restore();
    }
    oval(c,0,8,5.2,33,'#161845');
    oval(c,0,-19,6,6,'#14264c');
    motif(c,'M0-17Q-3-44-16-45M0-17Q3-44 16-45M-2-9L-2 28',null,'#cbfffd',1.3);
    c.restore();
  }

  function butterflies(c, f, x, y, r, low) {
    const {w,h,t,light,backdropOnly,beat=0,high=0}=f;
    const base=c.globalAlpha, water=y+.255*r;
    c.fillStyle=wash(c,0,0,0,h,light?['#789ca5','#bbf8d9','#ffe4f8','#a9d1ef']
      :['#120e41','#106778','#195770','#19153e','#0a152d']);
    c.fillRect(0,0,w,h);
    glow(c,x,y,r*.75,r*.75,'138,255,208',.82);
    for(let j=0;j<28;j++){
      const [a,b,d,e]=samples[j+823];
      const u=w*a, v=(water+.1*r)*b;
      oval(c,u,v,r*.078*d,r*.078*d,rgba(e>.4?'134,255,232':'255,226,140',.12+.1*sin(j+.76*t)));
    }
    // Sun shafts through lilac flowers and gently swinging hanging racemes.
    for(let j=0;j<8;j++){
      const a=seed(j+52), u=w*a+.025*r*cos(t*.41+j);
      c.beginPath();c.moveTo(u,0);c.lineTo(u+r*.09,0);
      c.lineTo(u-r*.37,water);c.lineTo(u-r*.57,water);
      c.fillStyle=wash(c,u,0,u,water,['#fffbc450','#93ffff10','#b6ffff00']);c.fill();
    }
    const count=low?16:26;
    for(let j=0;j<count;j++){
      const [a,b,d]=samples[j+123];
      const px=(j+a)*w/count, span=y*(.29+b*.69)*min(1,.22+Math.abs((px-x)/r)*1.5);
      c.save(); c.translate(px,-.02*r); c.rotate(.078*sin(t*.68+3*d));
      c.fillStyle='#314471'; c.fillRect(0,0,r*.002,span);
      const n=low?10:16;
      for(let i=0;i<n;i++){
        const z=i/n, size=r*(.028-.021*z)*(.64+.45*d);
        const dx=cos(i*3.6)*size*.74;
        oval(c,dx,z*span,size,size*1.31,['#47448f','#9767e3','#8751ba','#b08af5'][i%4]);
        oval(c,dx+size*.28,z*span+size*.52,size*.75,size*.69,'#efceff96');
      }
      c.restore();
    }
    c.fillStyle=wash(c,0,water,0,h,['#59c6cc35','#0b47708f','#210c4a82']);
    c.fillRect(0,water,w,h-water);
    glow(c,x,water,r*.44,r*.19,'169,253,255',.63);
    for(let j=0;j<8;j++){
      const v=fract(j*.375+.195*t), u=j<3?x:w*samples[j][2];
      const k=water+(h-water)*(j<3?.42:seed(j));
      for(let i=0;i<3;i++){
        const dx=r*(.025+v*.32)*(1-.19*i);
        c.beginPath();
        c.ellipse(u,k,dx,.18*dx,0,t*.4+j+i,t*.4+j+i+5.22);
        line(c,r*.0025,rgba(aqua,(1-v)*(.72-.21*i)));
      }
    }
    dust(c,w,h,r,t,low?68:136,honey,.01);
    for(let i=0;i<36;i++){
      const [a,b,d,e]=samples[802+i];
      const x1=w*fract(a+.029*t)+r*.032*sin(t+i);
      const y1=h*fract(b+t*.08*(.59+d));
      c.save(); c.translate(x1,y1); c.rotate(i+t*1.7);
      oval(c,0,0,r*(.004+.015*e),r*.009*(.6+.54*sin(.8*t+i)),i%2?'#d293ff':'#ffe2fa');
      c.restore();
    }
    if(backdropOnly) return;
    for(const [dx,dy,s,ph] of [[-.34,-.109,.33,3],[.343,.11,.38,2.6],[0,0,1,0]]){
      const phase=t*(4.4+ph)+ph, roll=-.26+.32*sin(t*.8+3*ph);
      const px=x+r*(dx+(.039+ph*.009)*sin(.647*t+ph));
      const py=y+r*(dy+.029*cos(t*1.66+ph)+.021*sin(phase-.6));
      glow(c,px,py,r*.38*s,r*.34*s,'123,185,255',.67+.27*beat);
      morpho(c,px,py,r*.00231*s,phase,roll,s===1);
      star(c,px,py,r*.057*s,aqua,.42+.58*high);
      if(s===1){
        c.globalAlpha=base*.19;
        c.save(); c.translate(px,water+(water-py)*.68); c.scale(1,-.66);
        morpho(c,0,0,r*.00223,phase,roll,false);
        c.restore();
        c.globalAlpha=base;
      }
    }
  }

  // The lights fold back on themselves. Sample the lower edge once per band
  // and join adjacent sections with fans of translucent, nearly vertical rays.
  function polarNight(c, f, x, y, r, low) {
    const {w,h,t,light,backdropOnly,bass=0,beat=0}=f;
    const base=c.globalAlpha, horizon=y+.265*r;
    c.fillStyle=wash(c,0,0,0,horizon,light?['#313977','#6c96ec','#afedf7','#ffe1ec']
      :['#050626','#122669','#174fa0','#fd89ba']);
    c.fillRect(0,0,w,h);
    dust(c,w,horizon,r,t,low?122:242,white);
    const n=low?136:244;
    if(!backdropOnly) for(let j=0;j<3;j++){
      const rgb=['130,107,255','42,239,255','46,255,163'][j];
      const phase=.36*t+.93*j;
      const edge=i=>{
        const v=i/n;
        const u=v*1.36-.18+.112*sin(v*18+phase)+.019*sin(v*43+phase*2.1);
        const k=y-r*(.24-.069*j+.092*sin(v*10+phase)+.076*cos(v*22+phase*1.2));
        return [w*u,k];
      };
      let [a,b]=edge(0);
      for(let i=1;i<=n;i++){
        const [u,v]=edge(i), ray=r*(.28+.24*sin(i/n*12+phase)**2+.14*bass);
        const depth=.68+.084*sin(i*17.11+phase+.3*j)+.21*cos(i/n*34+phase);
        c.globalAlpha=base*depth;
        c.fillStyle=wash(c,0,b,0,b-ray,[rgba(rgb,.85),rgba(rgb,.34),rgba(rgb,.13),rgba(rgb,0)]);
        const tilt=(x-u)*.32;
        c.beginPath(); c.moveTo(a,b); c.lineTo(u,v);
        c.lineTo(u+tilt,v-ray); c.lineTo(a+(x-a)*.32,b-ray); c.fill();
        c.beginPath();c.moveTo(a,b);c.lineTo(u,v);
        line(c,r*.0035,rgba(j===2?'204,255,217':aqua,.46+.34*beat));
        a=u; b=v;
      }
    }
    c.globalAlpha=base;
    // Mirror the skyline in a narrow band of lake. Polygon ridges create
    // snow faces at different pitches and navy rock below the snowline.
    const lake=wash(c,0,horizon,0,h,['#489fbc','#14396d','#09182b','#07091f']);
    c.fillStyle=lake; c.fillRect(0,horizon,w,h-horizon);
    const peaks=min(52,Math.ceil(w/(r*.29)));
    // Smaller broken crags behind the primary cirque.
    c.beginPath();
    for(let j=0;j<=124;j++){
      const v=j*w/(124*r), d=.139+.046*cos(v*9)+.033*cos(v*22)+seed(j+63)*.04;
      c.lineTo(w*j/124,horizon-r*d);
    }
    c.lineTo(w,horizon); c.lineTo(0,horizon);
    c.fillStyle=wash(c,0,horizon-r*.23,0,horizon,['#f5c2ed','#7476bd','#303b80']);
    c.fill();
    for(let i=-1;i<=peaks;i++){
      const px=x+(i-Math.round(peaks*x/w)+.25*sin(i*2.4))*max(r*.29,w/peaks);
      const height=r*(.125+.19*seed(i+6)), width=r*(.19+.16*seed(i+125));
      for(let j=0;j<2;j++){
        c.save(); c.translate(px,horizon);
        c.scale((i%2?1:-1)*width/100,j===0?height/100:-height*.0077);
        c.globalAlpha=base*(j===0?1:.42);
        motif(c,'M-124 1L-59-36L-47-38L-25-73L-18-69L0-100L18-65L29-59L36-62L78-14L91-18L120 1Z',
          wash(c,0,-100,0,0,['#967bb9','#364293','#142853']));
        motif(c,'M0-100L-17-72L-24-76L-47-38L-59-36L-105-11L-59-26L-54-22L-32-40L-27-58L-19-51L-7-79L-13-36L-5-43L-7-17L3-57L9-50L4-71L16-65Z',
          wash(c,0,-99,0,-18,['#fff5f1','#8dcbfc','#3871c9']));
        motif(c,'M16-65L31-44L27-52L37-59L56-28L53-43L36-62L29-59Z M-23-42L-37-17L-31-22L-51-6L-38-20Z',
          '#a1daff');
        if(!low && j===0){
          c.beginPath();
          for(let k=0;k<24;k++){
            const [a,b]=samples[k+i+300], u=47*a;
            c.moveTo(u,-72+u*1.08); c.lineTo(u+12*b,-69+u*1.08+23*b);
          }
          line(c,.84,'#acdcff66');
        }
        c.restore();
      }
    }
    for(let j=0;j<7;j++){
      const u=x+r*(.612*sin(j+t*.125)+cos(j*6.1+t*.12)*.36);
      glow(c,u,horizon+r*.092,r*.169,r*.421,j%2?'81,250,180':'107,125,255',.43);
    }
    for(let i=0;i<(low?73:144);i++){
      const [a,b,d,e]=samples[1144+i];
      c.fillStyle=rgba(i%3?aqua:lilac,(1-a)*(.34+.28*sin(i*45+t*1.8)));
      c.fillRect(w*b+r*.014*sin(t+50*d),horizon+(h-horizon)*a*a,r*(.012+.12*e*a),r*.0018);
    }
    for(const side of [-1,1]){
      const foot=side===1?w:0;
      const shore=v=>horizon+(h-horizon)*(.43-.39*v+.026*sin(13*v));
      c.beginPath(); c.moveTo(foot,shore(0));
      for(let i=0;i<=24;i++){
        const v=i/24;
        c.lineTo(foot-side*w*.26*v,shore(v));
      }
      c.lineTo(foot,horizon+.24*(h-horizon));
      c.fillStyle='#081a3b'; c.fill();
      for(let i=0;i<22;i++){
        const [a,b,d]=samples[(side+1)*24+i];
        const v=i/22, s=(1-v)*r*(.00056+.0026*a);
        c.save();
        c.translate(w*(side===1?1-v*.24:v*.24),shore(v)-s*(14+9*b));
        c.scale(s,s);
        motif(c,'M-3 25L-3 0H-26L-12-26L-22-22L-9-48L-16-45L-4-75L-10-69L0-108L10-69L4-75L16-45L9-48L22-22L12-26L26 0H3V25Z',
          d>.62?'#0d2251':'#091a3c');
        c.restore();
      }
    }
    c.globalAlpha=base;
  }

  function junkSail(c, x, y, size, t, wind) {
    c.save();
    c.translate(x,y);
    c.scale(size,size);
    motif(c,'M0 12L0-195',null,'#372a2c',3.6);
    // Each horizontal batten flexes less at the mast than at the leech.
    const edge = j => {
      const u=j/9, flare=sin(u*PI), bulge=sin(2*t-j*.38);
      return [-52-50*flare+(4*bulge-4*wind)*flare,-18-148*u+7*sin(PI*u), 29+7*flare+bulge,-28-116*u];
    };
    for(let j=0;j<9;j++){
      const [a,b,d,e]=edge(j), [k,l,m,n]=edge(j+1);
      const dx=8+6*sin(t-j*.55)+7*wind;
      c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(-8,b+dx,d,e);
      c.lineTo(m,n);c.quadraticCurveTo(-8,l+dx,k,l);c.closePath();
      c.fillStyle=wash(c,a,b,d,e,['#ffab43','#ed4715','#af1421','#e5351e','#ffb95d']); c.fill();
      line(c,1,'#731f24');
      c.beginPath();c.moveTo(a,b-1);c.quadraticCurveTo(-8,b+dx-1,d,e-1);
      line(c,1.2,'#ffaf55');
    }
    motif(c,'M-52-166L0-189L29-144 M-52-18L0-6L29-28 M0-176L0-18',null,'#4a2621',1.2);
    c.beginPath();
    c.moveTo(0,-193);
    c.quadraticCurveTo(-32,-197+6*sin(2*t),-61,-188+8*sin(2*t-1.3));
    c.quadraticCurveTo(-28,-186+4*sin(2*t),0,-183);
    c.fillStyle='#d72721'; c.fill();
    c.restore();
  }

  function sailboat(c, f, x, y, r, low) {
    const {w,h,t,light,backdropOnly,bass=0,beat=0}=f;
    y = max(y,r*.416);
    const edge=y+r*.146, base=c.globalAlpha;
    c.fillStyle=wash(c,0,0,0,edge,light?['#8cd1d5','#ffeec3','#fff5dc']
      :['#153c57','#498c90','#facc8c','#fff1bf']);
    c.fillRect(0,0,w,h);
    glow(c,x+.102*r,y-.072*r,.44*r,.41*r,'255,184,113',.87);
    oval(c,x+.102*r,y-.072*r,.208*r,.208*r,wash(c,0,y-.25*r,0,y+r*.13,['#fffcdc','#ffd274','#ec7250']));
    c.save(); c.translate(0,y-r*.356);
    cloudBank(c,w,.285*r,t*.006,.49,true);
    c.restore();
    for(let i=0;i<3;i++){
      const color=['#46757a77','#215a657e','#125269ae'][i];
      c.beginPath();
      for(let j=0;j<=184;j++){
        const u=(w*j/184-x)/r, v=u*6+t*.015*(1+i)+32*i;
        const k=min(1,Math.abs(u)*1.55);
        const top=(.09+.12*(1+cos(v))+.047*sin(v*3)+.017*sin(v*8)+.009*sin(v*24))*k;
        c.lineTo(w*j/184,edge-r*(top-.043*i));
      }
      c.lineTo(w,h); c.lineTo(0,h); c.closePath();
      c.fillStyle=color; c.fill();
    }
    for(let j=0;j<8;j++){
      const [a,b,d]=samples[983+j];
      const u=x+r*(.184+.49*a+.053*sin(t*.5+j)), v=y-r*(.085+b*.22)+r*.016*cos(t*1.5+j);
      const len=r*(.012+.021*d), wing=len*(.41+.26*cos(t*3+j));
      c.beginPath(); c.moveTo(u-len,v-wing); c.quadraticCurveTo(u-len*.38,v-wing,u,v);
      c.quadraticCurveTo(u+len*.54,v-wing,u+len,v-wing*.6);
      line(c,r*.0022,'#1d3645');
    }
    c.fillStyle=wash(c,0,edge,0,h,['#59b7b1','#136885','#042c4e']);c.fillRect(0,edge,w,h-edge);
    const n=low?76:137;
    if(!backdropOnly){
      c.save();
      c.translate(x+.054*r*sin(.6*t),edge+.021*r*cos(1.35*t));
      c.rotate(-.037+.059*sin(1.35*t-.63));
      c.scale(r*.00239,r*.00239);
      motif(c,'M-115-7L-17-205L106-24L66-133L144-49M-85-159L-150-20 M-94-139L79-105',
        null,'#31272c',.95);
      junkSail(c,-79,-12,.72,t-.4,bass);
      junkSail(c,68,-4,.63,t+.49,bass);
      junkSail(c,-11,-4,1,t,bass);
      motif(c,'M-115-7V-37H-65V-12 M-133-35L-90-48L-46-35Z','#36252a','#ffbd55',2);
      for(let j=0;j<5;j++){
        c.fillStyle='#ffac37'; c.fillRect(-109+9*j,-32,4,12);
      }
      motif(c,'M-149-30Q-26 1 122-31L159-52Q133-18 109 8Q20 30-121 17Z',
        wash(c,0,-27,0,21,['#1b1d2a','#8f3620','#211527']),'#fbc477',2.3);
      motif(c,'M-136-10Q-29 11 126-18M-131 3Q-34 20 119-6M67-13L182-64',null,'#e7a458',2.2);
      oval(c,105,-13,5.2,5.2,'#fff3c6');
      oval(c,106,-13,3.2,3.2,'#172032');
      for(let i=0;i<12;i++){
        const [a,b,d]=samples[i+446];
        oval(c,111+60*a,4-24*fract(t*.83+b),3*d,2.1*d,'#fffce0');
      }
      c.restore();
    }
    // Successive crests trace the swell toward the viewer. Additional curved
    // threads ride the slopes, breaking into foam as they approach the lens.
    for(let band=0;band<7;band++){
      const v=band/6;
      const amplitude=r*(.014+.038*v+.005*beat);
      const gap=(h-edge)*(.029+.71*v**1.41);
      const cross=j=>{
        const pos=j/n, a=pos*w*(11-5*v)/r+t*(1.32+.37*v)+band*3.75;
        const crest=sin(a)+.42*sin(2*a+.15)+.25*cos(3*a-.6)+.12*sin(a*6);
        return edge+gap+amplitude*crest;
      };
      c.beginPath();
      for(let j=0;j<=n;j++) c.lineTo(w*j/n,cross(j));
      c.lineTo(w,h); c.lineTo(0,h); c.closePath();
      c.fillStyle=wash(c,0,edge+gap-amplitude,0,edge+gap+(h-edge)*.21,
        ['#9fe2c6',band%2?'#087b82':'#085570','#042a47']);
      c.fill();
      c.beginPath();
      for(let j=0;j<=n;j++) c.lineTo(w*j/n,cross(j));
      line(c,r*.0034,'#fff6ca');
      for(let i=0;i<3;i++){
        c.beginPath();
        for(let j=0;j<=n;j++){
          const px=w*j/n, ripple=amplitude*(.36+.18*sin(j*TAU/n*3+t))*(1+i);
          c.lineTo(px,cross(j)+ripple);
        }
        line(c,r*.0018,i===0?'#e5f7ddbc':'#c4fcdf79');
      }
      for(let i=0;i<(low?24:48);i++){
        const [a,b,d,e]=samples[31+band*48+i];
        const px=w*fract(a-.013*t);
        const v1=fract(b+t*.65);
        const py=cross(n*px/w)-amplitude*(sin(PI*v1)*e+.13);
        c.globalAlpha=base*(1-v1);
        oval(c,px,py,r*(.002+.006*d),r*.003,'#fffbdf');
      }
      c.globalAlpha=base;
    }
  }

  // Place each hoof along a planted-stance segment followed by a lifted
  // return. The paired legs on one side move together in a camel's pace.
  function camel(c, x, y, size, phase, shade, rider) {
    c.save(); c.translate(x,y);
    c.scale(size,size);
    const color=shade?'#4c163a6b':'#301632', lift=2.5*cos(phase*2);
    for(let side=0;side<2;side++){
      for(let leg=0;leg<2;leg++){
        const walk=fract(phase/TAU+side*.5+leg*.083);
        const stance=walk<.58;
        const swing=stance ? walk/.58 : (walk-.58)/.42;
        const thigh=leg?28:-29, reach=stance?1-swing*2:-cos(swing*PI);
        const toe=thigh+reach*19, ankle=stance?0:-12*sin(swing*PI);
        const knee=.5*(thigh+toe)+(leg?1:-1)*(6-ankle*.42);
        c.beginPath(); c.moveTo(thigh,-57+lift); c.lineTo(knee,-30+ankle*.35); c.lineTo(toe,ankle);
        c.lineTo(toe+8,ankle); line(c,5.2,color);
      }
    }
    c.translate(0,lift);
    motif(c,'M-43-69Q-43-83-23-86Q-5-119 15-89L37-84C52-82 50-108 63-119L71-124L86-115L86-109L70-110C58-94 61-58 40-60L33-42L23-41L18-54Q0-48-18-56L-23-42L-32-42L-37-58Q-43-61-43-69Z M63-118L60-130L70-121Z',color);
    c.beginPath(); c.moveTo(-38,-78); c.quadraticCurveTo(-55,-72,-48+6*sin(phase),-43); line(c,3.3,color);
    if(rider){
      oval(c,8,-123,8.5,9,color);
      motif(c,'M5-118L15-117L28-82H-19Q2-106 5-118Z',color);
      motif(c,'M9-112L27-98L41-105M22-90L12-68',null,color,5.2);
    }
    if(!shade){
      motif(c,'M-34-84Q-9-95 25-84L21-58L-27-58Z','#a83b29','#ffba53',1.8);
      motif(c,'M-32-76L-21-64L-9-77L3-64L13-77L22-66 M-33-81H24 M66-115Q48-84 35-102',null,'#ffc768',1.84);
      for(let i=0;i<8;i++){
        c.fillStyle='#fe9230'; c.fillRect(-25+6*i,-57,1.8,7+2*sin(phase+i));
      }
      if(rider){
        motif(c,'M0-124Q6-130 18-124',null,'#fff1bd',4.1);
        c.beginPath(); c.moveTo(1,-124);
        c.quadraticCurveTo(-21,-109+8*sin(phase),-42,-121+6*sin(phase-.7));
        line(c,4.5,'#e23d1d');
      }
    }
    c.restore();
  }

  function caravan(c, f, x, y, r, low) {
    const {w,h,t,light,backdropOnly,bass=0,beat=0}=f;
    const base=c.globalAlpha, horizon=y+.204*r;
    c.fillStyle=wash(c,0,0,0,horizon,light?['#7877a4','#ffad78','#fff3ac']
      :['#2c113f','#a7426b','#ff833e','#ffd275']);
    c.fillRect(0,0,w,h);
    dust(c,w,y,r,t,low?56:115,honey);
    glow(c,x,y,.66*r,.66*r,gold,.56+.28*bass);
    const sun = r*(.253+.017*bass+.004*beat);
    oval(c,x,y,sun,sun,wash(c,0,y-.26*r,0,y+.19*r,['#fffde5','#fff095','#ffa138']));
    for(let i=0;i<16;i++){
      const [a,b,d]=samples[473+i];
      c.fillStyle=rgba('255,218,156',.38*b);
      c.fillRect(w*fract(a-t*.012)-r*.17,y+r*(.17-.43*d),r*.34,r*.004);
    }
    const n=low?92:136;
    const sand=['#ffb061','#ed7546','#df5637','#a93843','#501835','#210e2a'];
    for(let band=0;band<5;band++){
      const v=band/4;
      const far = band<3 ? r*(.087*band-.218) : (h-horizon)*(.95*v*v-.255);
      const ridge=px=>{
        const a=px/r*(6-3.5*v)+3.82*band+t*.074*(1+v);
        return horizon+far+r*(.079*sin(a)+.042*cos(a*2+.5)+.018*sin(a*4));
      };
      c.beginPath();
      for(let j=0;j<=n;j++) c.lineTo(j*w/n,ridge(j*w/n));
      c.lineTo(w,h);c.lineTo(0,h);c.closePath();
      c.fillStyle=wash(c,0,horizon+far-.09*r,0,horizon+far+.18*r,[sand[band],sand[band+1]]);
      c.fill(); line(c,r*.0021,'#ffb461');
      c.save();c.clip();
      for(let j=0;j<9;j++){
        c.beginPath();
        for(let k=0;k<=n;k++){
          const px=w*k/n;
          c.lineTo(px,ridge(px+r*.004*j)+r*(.01+.012*j));
        }
        line(c,r*.0012,'#ffbc7433');
      }
      c.restore();
    }
    if(!backdropOnly){
      const phase=t*2.72, lead=x+r*(.199+.058*sin(t*.145));
      for(let j=2;j>=0;j--){
        const u=lead-r*.245*j, v=horizon+r*(.021+.022*sin(j*1.16-t*.51));
        // A soft footprint under each animal grounds it even mid-stride.
        glow(c,u,v,r*.14,r*.012,'64,15,40',.37);
        const s=r*(.00139+.00021*(2-j));
        c.save(); c.translate(u,v);c.transform(1,0,.59,-.29,0,0);
        camel(c,0,0,s,phase+4*j,true,j===0);
        c.restore();
        camel(c,u,v,s,phase+4*j,false,j===0);
        if(j>0){
          c.beginPath(); c.moveTo(u+70*s,v-109*s+2.5*s*cos(phase*2+8*j));
          const nearY=horizon+r*(.021+.022*sin((j-1)*1.16-t*.51));
          c.quadraticCurveTo(u+.135*r,v-.091*r,u+.245*r-25*s,nearY-78*(s+.00021*r));
          line(c,.0016*r,'#512134');
        }
      }
    }
    for(let j=0;j<(low?67:161);j++){
      const [a,b,d,e] = samples[j+890];
      const v=fract(a-t*(.029+.061*d));
      const k=horizon+(h-horizon)*b*b;
      c.globalAlpha=base*(.56+.22*sin(t*2+j)+.22*beat);
      c.fillStyle='#ffe18b';
      c.fillRect(v*w,k,r*(.003+.03*e),r*.0024);
      if(j%17===0)star(c,v*w,k,r*.019,gold,.96);
    }
    c.globalAlpha=base;
  }

  function ringWorld(c, x, y, r, t, beat) {
    c.save(); c.translate(x,y); c.rotate(-.315); c.scale(r,r);
    glow(c,0,0,1.9,1.9,'82,160,255',.58+.22*beat);
    for(const near of [false,true]){
      if(near){
        oval(c,0,0,1,1,wash(c,0,-1,0,1,['#fff0ca','#eb87ab','#9658cf','#281767','#040930']));
        c.save(); c.clip();
        for(let i=0;i<34;i++){
          const [u,v,d,e]=samples[i+444];
          const shift=-1+2*u;
          c.beginPath();
          c.ellipse(0,shift,1.1,.117+.12*d,0,0,PI);
          line(c,.065*e,rgba(v>.49?'89,46,155':'255,181,129',.22));
        }
        const shade=c.createRadialGradient(.42,.26,.25,.02,.11,1);
        shade.addColorStop(0,'#0a124a91');shade.addColorStop(.85,'#2b15573a');
        shade.addColorStop(1,'#ffcdba5d');
        c.fillStyle=shade; c.fillRect(-1,-1,2,2);
        c.restore();
        c.beginPath(); c.arc(0,0,1,0,TAU); line(c,.014,'#ffd2e1');
      }
      for(let i=0;i<22;i++){
        const s=1.29+i*.051;
        c.beginPath(); c.ellipse(0,0,s,s*.209,0,near?0:PI,near?PI:TAU);
        line(c,.036+.013*cos(i),rgba(i%6>2?'255,205,133':'199,234,255',.62+.35*cos(1.53*i)));
      }
      for(let i=0;i<9;i++){
        const theta=TAU*fract(i*.486+t*.027);
        if ((theta<PI)!==near) continue;
        const a=1.52+.84*seed(i+127);
        star(c,a*cos(theta),a*.209*sin(theta),.136+.07*beat,honey,.97);
      }
    }
    c.restore();
  }

  function skyRail(c,f,x,y,r,low){
    const {w,h,t,light,backdropOnly,beat=0,high=0}=f;
    y=max(y,r*.381);
    const track=y+r*.279;
    c.fillStyle=wash(c,0,0,0,track,light?['#406096','#9674de','#ecaae2','#ffdfb8']
      :['#070a29','#271d7c','#9249c1','#ff7793','#ffe7b0']);
    c.fillRect(0,0,w,h);
    dust(c,w,track,r,t,low?120:247,white,-.002);
    ringWorld(c,x,y-.086*r,.229*r,t,beat);
    c.save(); c.translate(0,track-.296*r);
    cloudBank(c,w,.32*r,t*.024,.81,true);
    c.restore();
    // An elevated line seen from a parallel train. The nearer viaduct
    // columns rush past faster than the two layers of city behind it.
    c.fillStyle=wash(c,0,track,0,h,['#f66799','#33218a','#040724']);
    c.fillRect(0,track,w,h-track);
    for(let layer=0;layer<2;layer++){
      const count=low?42:76;
      const dx=w/count;
      for(let j=0;j<=count;j++){
        const [u,v,d,e]=samples[322+layer*100+j];
        const px=fract((j-t*(.27+layer*.81))/(count+1))*(w+dx)-dx;
        const top=track+r*(layer*.107-.172*u*u-.012);
        c.fillStyle=layer===0?'#58297c':'#17184e';
        c.fillRect(px,top,dx+1,h-top);
        if(u>.85)c.fillRect(px+dx*.2,top-dx*.63,dx*.6,dx*.63);
        for(let k=0;k<(low?10:18);k++){
          if(fract(v*k+.44*d)<.37) continue;
          c.fillStyle=e>.55?'#ff9f8b':'#919dff';
          c.fillRect(px+dx*.19,top+r*(.013+.017*k),dx*.54,r*.004);
        }
      }
    }
    // The rail deck cuts over a second, more distant span below the city.
    const viaduct=track+.56*(h-track);
    c.fillStyle=wash(c,0,track,0,h,['#070d2d00','#364a9b9c','#120833']);
    c.fillRect(0,track,w,h-track);
    for(let j=0;j<6;j++){
      const px=fract(j/6-t*.026)*(w+.48*r)-.24*r;
      const span=(w+.48*r)/6;
      c.beginPath();
      c.moveTo(px,viaduct); c.lineTo(px,viaduct-.14*r); c.lineTo(px+span,viaduct-.14*r);
      c.lineTo(px+span,viaduct);c.quadraticCurveTo(px+span*.5,viaduct-.25*r,px,viaduct);
      c.fillStyle='#101042'; c.fill();
      c.fillStyle='#ff9cc1'; c.fillRect(px,viaduct-.145*r,span*.87,r*.002);
      c.fillStyle='#180f3b'; c.fillRect(px-r*.012,viaduct-.08*r,r*.024,h);
    }
    c.fillStyle=wash(c,0,viaduct,0,h,['#09053100','#1909329c','#05051c']);
    c.fillRect(0,viaduct,w,h-viaduct);
    const rail=track+.032*r;
    const piers=min(44,Math.ceil(w/(.357*r))+1);
    for(let j=0;j<piers;j++){
      const px=fract(j/piers-t*.77/piers)*(w+.128*r)-.064*r;
      c.fillStyle='#0b1036';c.fillRect(px-.019*r,rail,.038*r,h-rail);
      c.fillStyle='#2b2860';c.fillRect(px,rail,.011*r,h-rail);
      c.beginPath();c.moveTo(px-.061*r,rail);c.lineTo(px,rail+.107*r);c.lineTo(px+.061*r,rail);
      c.fillStyle='#141540';c.fill();
    }
    c.fillStyle='#0e0a2b';c.fillRect(0,track,w,r*.048);
    c.fillStyle='#8cd8ff';c.fillRect(0,track+.006*r,w,.006*r);
    if(backdropOnly)return;
    const head=x+r*(.237+.11*sin(t*.47));
    c.save(); c.translate(head,track);
    const scale=r*.00114;
    c.scale(scale,scale);
    const hull=wash(c,0,-108,0,0,['#fff0ea','#b9c6fd','#6576be','#141f5e']);
    const glass=wash(c,0,-85,0,-29,['#1e2051','#3b4687','#f2bead']);
    for(let j=1;j<=min(36,Math.ceil((head/scale-226)/360));j++){
      const u=-226-360*j;
      c.fillStyle=hull; c.fillRect(u,-103,355,94);
      c.fillStyle='#251951'; c.fillRect(u,-82,355,55);
      c.fillStyle='#fb4783'; c.fillRect(u,-22,355,6);
      for(let i=0;i<8;i++){
        c.fillStyle=i%3?'#ffcd85':'#fbb478';
        c.fillRect(u+11+43*i,-74,33,34);
        c.fillStyle='#ffe5ba'; c.fillRect(u+11+43*i,-74,33,8);
      }
      c.fillStyle='#171639'; c.fillRect(u,-10,355,8);
    }
    motif(c,'M-230-103H-152Q-99-103-64-71L-13-36Q14-16-20-8H-230Z',hull,'#ffe1ba',2);
    motif(c,'M-230-82H-120C-87-79-78-73-61-62L-33-42Q-35-32-69-32H-230Z',glass);
    motif(c,'M-230-23H-161L-58-18L-29-13L-230-15Z','#fb4b79');
    c.fillStyle='#ffda91';
    for(let i=0;i<3;i++) c.fillRect(-222+i*43,-74,33,34);
    motif(c,'M-64-71L-18-39L-75-49L-97-74Z','#111244','#ffe1cf',1.3);
    motif(c,'M-60-63L-32-46L-49-49L-79-67Z','#91d9ff');
    glow(c,-15,-24,96,42,'126,224,255',.78+.19*high);
    oval(c,-21,-24,13,5,'#fffedc');
    c.fillStyle=wash(c,0,0,336,0,['#fff3d180','#fff2d040','#fff1c000']);
    c.beginPath();c.moveTo(-15,-26);c.lineTo(336,-88);c.lineTo(336,0);c.lineTo(-15,-20);c.fill();
    star(c,-19,-25,48+23*beat,white,.95);
    c.restore();
    for(let i=0;i<(low?16:38);i++){
      const [u,v,d]=samples[i+590];
      const px=fract(u-t*(.52+d*.12))*(w+r*.38)-r*.38;
      c.fillStyle=i%2?'#ffe899a4':'#90e0ff9a';
      c.fillRect(px,track+r*(.027+.254*v),r*(.072+.306*d),r*.0025);
    }
  }

  function draw(id, f) {
    const {ctx: c, w, h, t, gain, light, banner, preview, stage, mobile} = f;
    if (!c || w <= 0 || h <= 0) return;
    if (id === 'moon_lanterns') return theatre(f, lanternSky);
    if (id === 'azure_wings') return theatre(f, butterflies);
    if (id === 'aurora_peaks') return theatre(f, polarNight);
    if (id === 'jade_sails') return theatre(f, sailboat);
    if (id === 'dune_bells') return theatre(f, caravan);
    if (id === 'starlight_rail') return theatre(f, skyRail);
    if (id === 'crimson_cranes') return theatre(f, cranes);
    if (id === 'river_fireworks') return theatre(f, fireworks);
    if (id === 'prism_rose') return theatre(f, rose);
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
