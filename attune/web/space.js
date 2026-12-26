/* Attune · orbital scenes. The host owns the clock, canvas, masks and frame budget. */
(() => {
  'use strict';

  const modes = [
    { id: 'corona_eclipse', name: '熔金日蚀', desc: '金色日冕沿暗面流动，钻石般的日光从边缘透出', scifi: true, stage: false },
    { id: 'prism_transit', name: '棱镜航道', desc: '穿行于折射蓝紫光的晶体之间，向远处的光核靠近', scifi: true, stage: false },
    { id: 'tidal_orbit', name: '霜蓝星环', desc: '冰晶环带横过晨昏线，卫星沿轨道掠过', scifi: true, stage: false },
  ];
  const { sin, cos, PI, min, max, pow, hypot } = Math;
  const TAU = 2 * PI;
  const white = '238,250,255';
  const ice = '116,217,255';
  const blue = '69,107,255';
  const violet = '165,110,255';
  const gold = '255,176,76';
  const warm = '255,235,184';
  const amber = '255,100,30';
  const rgba = (c, a) => 'rgba(' + c + ',' + min(1, max(0, a)) + ')';
  const fract = v => v - Math.floor(v);
  // Fixed samples avoid frame-to-frame shimmer and are shared by every preview.
  const seed = i => fract(sin(78.233 * i + 12.9898) * 43758.5453);
  const dust = Array.from({ length: 320 }, (_, i) =>
    [seed(i), seed(i + 400), seed(i + 800), seed(i + 1200)]);

  function glow(c, x, y, rx, ry, rgb, a) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(rgb, a));
    g.addColorStop(0.4, rgba(rgb, a * 0.36));
    g.addColorStop(1, rgba(rgb, 0));
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  function disk(c, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
  }

  function glint(c, x, y, r, tint, alpha) {
    glow(c, x, y, r, r, tint, alpha * 0.64);
    glow(c, x, y, r * 2.9, r * 0.042, tint, alpha * 0.6);
    glow(c, x, y, r * 0.19, r * 0.19, white, alpha);
  }

  function eclipse(c, r, { t, flight, beat, bass, high, preview }) {
    const phase = flight * 0.25;
    const sun = -0.76 + 0.48 * sin(phase * 0.58);
    const flare = 1 + 0.08 * bass + 0.04 * beat;
    glow(c, 0, 0, r * 4, r * 3.7, amber, 0.32);
    glow(c, 0, 0, r * 2.8, r * 2.4, gold, 0.42);
    const corona = c.createRadialGradient(0, 0, r * 0.98, 0, 0, r * 1.92);
    corona.addColorStop(0, '#fff1b6');
    corona.addColorStop(0.06, rgba(gold, 0.88));
    corona.addColorStop(0.27, rgba(amber, 0.52));
    corona.addColorStop(0.65, rgba(amber, 0.11));
    corona.addColorStop(1, rgba(amber, 0));
    disk(c, r * 1.92, corona);

    // Broad magnetic streamers, split into curved filaments near the limb.
    c.save();
    c.globalCompositeOperation = 'lighter';
    const count = preview ? 160 : 300;
    for (let i = 0; i < count; i++) {
      const [a, b, d, f] = dust[i];
      const theta = a * TAU + 0.045 * sin(phase + a * 14);
      const fan = pow(0.5 + 0.5 * cos(2 * theta + 1.15), 2);
      const plume = 0.48 + 0.28 * cos(7 * theta - phase) + 0.22 * sin(13 * theta + 0.6 * phase);
      const len = (0.14 + (0.65 + 1.1 * fan) * plume) * (0.36 + b) * flare;
      const twist = len * (0.16 * sin(3 * theta + phase * 0.73) + 0.09 * (d - 0.5));
      const x = cos(theta), y = sin(theta);
      const ex = r * (1 + len) * cos(theta + twist);
      const ey = r * (1 + len) * sin(theta + twist);
      const col = f < 0.55 ? gold : warm;
      const strand = c.createLinearGradient(r * x, r * y, ex, ey);
      strand.addColorStop(0, rgba(col, 0.08 + f * 0.11));
      strand.addColorStop(1, rgba(col, 0));
      c.strokeStyle = strand;
      c.lineWidth = max(0.55, (d < 0.7 ? 0.003 + d * 0.01 : 0.035 + b * 0.06) * r);
      c.beginPath();
      c.moveTo(r * x * 0.98, r * y * 0.98);
      c.quadraticCurveTo(r * x * (1 + len * 0.55), r * y * (1 + len * 0.55), ex, ey);
      c.stroke();
    }
    // A few loops lift from the rim, contracting back to the surface.
    c.lineWidth = max(0.6, r * 0.006);
    for (let i = 0; i < 25; i++) {
      const [a, b, d] = dust[i];
      c.save();
      c.rotate(a * TAU + phase * 0.065);
      const height = r * (0.026 + d ** 3 * (0.12 + 0.06 * sin(t * 0.58 + i)));
      const spread = r * (0.02 + b * 0.07);
      c.beginPath();
      c.moveTo(r * 0.99, -spread);
      c.bezierCurveTo(r + height, -spread * 2, r + height * 1.5, spread, r * 0.99, spread);
      c.strokeStyle = rgba(gold, 0.13 + b * 0.24);
      c.stroke();
      c.restore();
    }
    c.restore();

    disk(c, r * 1.012, '#ffe9ba');
    const umbra = c.createRadialGradient(-r * 0.14, r * 0.14, 0, 0, 0, r);
    umbra.addColorStop(0, '#090b18');
    umbra.addColorStop(0.84, '#100d19');
    umbra.addColorStop(0.98, '#301d23');
    umbra.addColorStop(1, '#ab6734');
    disk(c, r, umbra);
    const sx = cos(sun) * r, sy = sin(sun) * r;
    c.save();
    c.globalCompositeOperation = 'lighter';
    glow(c, sx, sy, r * 1.15, r * 1.15, gold, 0.49);
    glint(c, sx, sy, r * (0.64 + high * 0.05), warm, 1);
    glow(c, sx, sy, r * 0.095, r * 0.08, white, 1);
    glow(c, -sx, -sy, r * 0.38, r * 0.38, amber, 0.44);
    c.restore();
  }

  function orbit(c, r, { t, flight, bass, beat, high, preview, light: pale }) {
    const phase = flight * 0.17;
    const tilt = -0.36 + 0.048 * sin(phase * 0.44);
    const sine = 0.214 + 0.038 * cos(phase * 0.68);
    glow(c, 0, 0, r * 2.8, r * 2.8, blue, 0.42);
    glow(c, -r * 0.45, -r * 0.6, r * 1.56, r * 1.56, ice, 0.45);
    c.rotate(tilt);

    // Ring segments are painted back-to-front. Gaps separate the broad ice
    // bands, and the planet casts a moving shadow across the right ansa.
    const shadow = 0.88 + 0.05 * sin(phase);
    const light = c.createLinearGradient(-r * 2.6, 0, r * 2.6, 0);
    light.addColorStop(0, pale ? '#5269cc' : '#8da8ff');
    light.addColorStop(0.135, pale ? '#5767b5' : '#eefaff');
    light.addColorStop(0.36, pale ? '#3879ca' : '#99d9ff');
    light.addColorStop(0.58, pale ? '#99d9ff' : '#87bcf7');
    light.addColorStop(shadow - 0.16, '#254075');
    light.addColorStop(shadow, pale ? '#4198ce' : '#c6e8ff');
    light.addColorStop(1, pale ? '#5542a2' : '#8194ff');
    const belts = [[1.2, 1.5, 0.12], [1.52, 1.94, 0.54], [1.96, 2.04, 0.72],
      [2.13, 2.39, 0.37], [2.41, 2.46, 0.43], [2.58, 2.61, 0.18]];
    function rings(front) {
      c.save();
      c.scale(1, sine);
      const alpha = c.globalAlpha;
      c.strokeStyle = light;
      function line(rad, width, opacity) {
        c.globalAlpha = alpha * opacity;
        c.lineWidth = r * width;
        c.beginPath();
        c.arc(0, 0, r * rad, front ? 0 : PI, front ? PI : TAU);
        c.stroke();
      }
      for (const [inner, outer, opacity] of belts) {
        line((inner + outer) * 0.5, outer - inner, opacity);
        const n = Math.ceil((outer - inner) * (preview ? 35 : 65));
        for (let i = 0; i < n; i++) {
          const [a, b, d] = dust[i];
          line(inner + (outer - inner) * a, 0.004 + b * 0.013, opacity * (0.24 + d));
        }
      }
      c.restore();
    }
    rings(false);

    // Cloud belts curve around the globe. A displaced radial ramp projects the terminator.
    c.save();
    disk(c, r, '#79c4ef');
    c.clip();
    for (let i = 0; i < 46; i++) {
      const [a, b, d] = dust[i];
      const y = (2 * a - 1) * r * Math.sqrt(1 - sine * sine);
      const width = r * Math.sqrt(1 - (2 * a - 1) ** 2);
      c.beginPath();
      c.ellipse(0, y, width, width * sine, 0, 0, PI);
      c.strokeStyle = rgba(b < 0.43 ? white : blue, 0.08 + b * 0.19);
      c.lineWidth = r * (0.006 + d ** 2 * 0.07);
      c.stroke();
    }
    const sx = -r * (0.61 + 0.08 * sin(phase * 0.61)), sy = -r * 0.95;
    const shade = c.createRadialGradient(sx, sy, 0, sx, sy, r * 2.24);
    shade.addColorStop(0, rgba(white, 0.76));
    shade.addColorStop(0.21, rgba(blue, 0.18));
    shade.addColorStop(0.38, 'rgba(17,38,95,0.8)');
    shade.addColorStop(0.54, 'rgba(4,10,35,0.98)');
    shade.addColorStop(0.83, '#0d1634');
    shade.addColorStop(1, '#334f85');
    disk(c, r, shade);
    c.save();
    c.scale(1, sine);
    c.beginPath();
    c.arc(0, 0, r * 2.26, 0, PI);
    c.lineWidth = r * 0.7;
    c.strokeStyle = 'rgba(2,6,28,0.57)';
    c.stroke();
    c.restore();
    const air = c.createRadialGradient(0, 0, r * 0.83, 0, 0, r);
    air.addColorStop(0, rgba(ice, 0));
    air.addColorStop(0.8, rgba(ice, 0.16));
    air.addColorStop(1, rgba(white, 0.8));
    disk(c, r, air);
    c.restore();

    rings(true);
    // Fine fragments orbit faster inside. Hide fragments behind the sphere.
    for (let i = 0; i < 84; i++) {
      const [a, b, d] = dust[i];
      const radius = 1.5 + d;
      const angle = TAU * a + phase / radius ** 1.5;
      const x = radius * cos(angle), y = radius * sine * sin(angle);
      if (y < 0 && hypot(x, y) < 1) continue;
      const size = r * (0.003 + 0.009 * b);
      c.fillStyle = rgba(white, 0.22 + 0.28 * (1 + sin(t * 0.86 + i)) + 0.1 * high);
      c.fillRect(x * r, y * r, size, size);
    }
    const mx = cos(phase * 0.39 + 3.8) * 2.85, my = sin(phase * 0.39 + 3.8) * 1.38;
    c.save();
    c.translate(r * mx, r * my);
    const moon = c.createRadialGradient(-0.047 * r, -0.061 * r, 0, 0, 0, 0.085 * r);
    moon.addColorStop(0, '#e6faff');
    moon.addColorStop(0.62, '#415b99');
    moon.addColorStop(1, '#111b43');
    disk(c, r * 0.085, moon);
    c.restore();
    c.rotate(-tilt);
    glint(c, -r * 0.84, -r * 0.54, r * (0.45 + 0.08 * bass + 0.04 * beat), ice, 0.95);
  }

  function prism(c, unit, { w, h, t, flight, bass, mid, beat, preview, light }) {
    const travel = flight * 0.83;
    const core = unit * 0.058;
    const range = 2.4 * hypot(w, h) / core;
    const turn = 0.13 * sin(t * 0.22) - 0.14;
    const colors = light ? ['19,105,191', '101,58,194', '44,88,196'] : [ice, violet, '92,157,255'];
    const point = (depth, side, scale = 1) => {
      const radius = core * range ** depth;
      const angle = turn - PI / 2 + TAU * side / 3 + depth * 0.65;
      return [
        radius * (scale * cos(angle) - 0.17 * sin(3.8 * depth + t * 0.28)),
        radius * (scale * sin(angle) + 0.12 * cos(4.1 * depth - t * 0.36)),
      ];
    };
    function stroke(a, b, width, color) {
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    glow(c, 0, 0, unit * 0.9, unit * 0.8, blue, 0.56);
    if (!light) c.globalCompositeOperation = 'lighter';
    glow(c, -unit * 0.12, unit * 0.19, unit * 0.56, unit * 0.46, violet, 0.33);
    glow(c, 0, 0, core * 4.5, core * 3.5, ice, 0.52);
    glint(c, 0, 0, core * (1.45 + 0.15 * bass), white, 0.99);

    // Swept glass vanes link the three corners in depth. Each face catches
    // light near the edge and fades toward its middle.
    for (let s = 0; s < 3; s++) {
      for (const offset of [-0.022, 0, 0.026]) {
        c.beginPath();
        for (let i = 0; i <= 32; i++) {
          const p = point(i / 32, s + offset);
          if (i === 0) c.moveTo(...p);
          else c.lineTo(...p);
        }
        c.lineWidth = offset ? 0.75 : 1.3;
        c.strokeStyle = rgba(colors[s], offset ? 0.14 : 0.46);
        c.stroke();
      }
    }
    const count = preview ? 7 : 9;
    for (let i = 0; i < count; i++) {
      const depth = (i + fract(travel)) / count;
      const power = sin(depth * PI) ** 1.4;
      const radius = core * range ** depth;
      for (let j = 0; j < 3; j++) {
        const a = point(depth, j), b = point(depth, j + 1);
        const u = point(depth, j, 1.105), v = point(depth, j + 1, 1.105);
        const tint = colors[j], next = colors[(j + 1) % 3];
        const face = c.createLinearGradient(...a, ...b);
        face.addColorStop(0, rgba(tint, 0.48 * power));
        face.addColorStop(0.26, rgba(tint, 0.065 * power));
        face.addColorStop(0.62, rgba(next, 0.018 * power));
        face.addColorStop(1, rgba(next, 0.3 * power));
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.lineTo(...v);
        c.lineTo(...u);
        c.closePath();
        c.fillStyle = face;
        c.fill();
        stroke(a, b, 1.1 + radius * 0.003, rgba(tint, power * 0.72));
        stroke(a, b, 3 + radius * 0.018, rgba(tint, power * 0.08));
        stroke(u, v, 0.95, rgba(next, power * 0.25));
        stroke(a, u, 1.4, rgba(white, power * 0.78));
        if (power > 0.1) glow(c, ...a, radius * 0.14, radius * 0.14, tint, power * 0.48);
      }
    }
    // Sparing tracer highlights taper off at both ends of the flight.
    for (let i = 0; i < (preview ? 31 : 62); i++) {
      const [a, b, d] = dust[i];
      const depth = fract(a + travel * (0.11 + b * 0.09));
      const side = i % 3 + (d - 0.5) * 0.67;
      const from = point(depth, side);
      const to = point(depth + 0.012 + d * 0.022, side);
      const light = c.createLinearGradient(...from, ...to);
      light.addColorStop(0, rgba(colors[i % 3], 0));
      light.addColorStop(1, rgba(white, sin(depth * PI) * (0.48 + beat * 0.1 + mid * 0.06)));
      stroke(from, to, 0.55 + b, light);
    }
  }

  function draw(id, frame) {
    const { ctx: c, w, h, t, gain, light, preview, stage, mobile } = frame;
    if (!c || w <= 0 || h <= 0) return;
    const full = preview || (stage && !light);
    const transit = id === 'prism_transit';
    const solar = id === 'corona_eclipse';
    const unit = min(w, h);
    const power = min(1.25, gain) * (full ? 1 : light ? 0.48 : 0.72);
    const portrait = w < h * 0.86;
    const planet = id === 'tidal_orbit';
    let x = portrait ? 0.69 : 0.785;
    let y = portrait ? 0.204 : transit ? 0.325 : 0.257;
    let size = portrait ? 0.132 : 0.141;
    if (frame.banner) {
      x = 0.76;
      y = 0.49;
      size = 0.243;
    } else if (preview) {
      x = y = 0.5;
      size = 0.232;
    } else if (mobile) {
      const wide = w >= 560 && w > h;
      x = wide ? 0.28 : 0.5;
      y = wide ? 0.44 : 0.31;
      size = wide ? 0.187 : 0.206;
    }
    const radius = min(unit * size, planet ? w * min(x, 0.5) / 2.68 : unit);
    const cx = min(w * x, w - (planet ? 2.68 : 1.15) * radius);
    c.save();
    if (full) {
      c.fillStyle = rgba(light ? (solar ? '255,222,184' : '178,199,233') : solar ? '10,7,17' : '3,6,24', min(0.87, 0.51 + 0.3 * power));
      c.fillRect(0, 0, w, h);
    }
    c.globalAlpha *= min(1, power);
    const alpha = c.globalAlpha;
    c.fillStyle = light ? '#4e66ab' : solar ? '#fff1d6' : '#d9f2ff';
    for (let i = 0; i < (preview ? 90 : 230); i++) {
      const [a, b, d, f] = dust[i];
      const size = 0.6 + d ** 4 * 1.4;
      c.globalAlpha = alpha * (0.24 + d * 0.38 + 0.18 * sin(t * 0.64 + i));
      c.fillRect(a * w + 5 * sin(t * 0.07 + f), b * h - 4 * cos(t * 0.11 + i), size, size);
    }
    c.globalAlpha = alpha;
    c.translate(cx + unit * 0.017 * sin(t * 0.16), h * y + unit * 0.015 * cos(t * 0.22));
    if (solar) eclipse(c, radius, frame);
    else if (transit) prism(c, mobile ? unit * 1.18 : unit, frame);
    else if (planet) orbit(c, radius, frame);
    c.restore();
  }

  window.AttuneSpace = { modes, draw };
})();
