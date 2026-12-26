// Original line symbols. Tint them with the current text colour so they stay
// legible in light and dark themes. Never interpolate imported labels into SVG.
const sourceEmblem = (() => {
  const marks = [
    [/^(网易|netease|163)/, '#ee5662', 'M14 3c-6 1-3 7-2 9s-1 5-3 4c-3-2 0-8 5-8 6 0 7 9 1 12C7 24-1 15 5 8l2-2'],
    [/^(qq|企鹅)/, '#1abc8e', 'M13 15.5a4.5 3.6-24 1 1-4-2.4M13 15.5V3c2 4 9 4 6 10m-6-5 4 3'],
    [/^(酷狗|kugou)/, '#459aff', 'M7 4v16m10-16L7 13m4-3 7 10'],
    [/^(酷我|kuwo)/, '#ed9c33', 'M3 6l3 13 6-10 6 10 3-13M9 4l3 2 3-2'],
    [/^(汽水|qishui|soda)/, '#39bfd0', 'M5 8h9l-5 8h10M4 13l1-1M19 10l1-1M16 4h2M6 20h2'],
    [/^(咪咕|migu)/, '#cf72d5', 'M3 18V6l9 9 9-9v12m-9-8V4'],
    [/^(苹果|apple|itunes)/, '#ec6389', 'M8.5 17.5a3.3 2.7-15 1 1-3.5-2.7h3.5v-9L19 3v12a3.3 2.7-15 1 1-3.5-2.7H19M9 9l10-2.6'],
    [/^(波点|bodian)/, '#15bdbf', 'M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4'],
    [/^(千千|qianqian)/, '#5495db', 'M6 6l12-3M3 11h18m-9-6v15m-5-4h10'],
    [/^deezer/, '#ac75e1', 'M3 14l3 3V6l4 14 3-16 3 14 3-12v9l2-2'],
    [/^audius/, '#9479ef', 'M3 19l9-15 9 15H9l3-5 1 2'],
    [/^soundcloud/, '#f48b4b', 'M3 12v4m4-7v10m4-1h7a3.5 3.5 0 0 0 0-7 5 5 0 0 0-7-5z'],
    [/^spotify/, '#30ba67', 'M3 7c6-2 13-2 18 1M5 12c4-1.5 10-1 14 1M7 17c3-1 7-.7 10 1'],
    [/^youtube/, '#ec5551', 'M16 12l-6-4v8zM6 5a9 9 0 1 0 6-2'],
    [/^(哔哩哔哩|b站|bili)/, '#e379a6', 'M6 8h12q3 0 3 3v6q0 3-3 3H6q-3 0-3-3v-6q0-3 3-3M7 3l4 5m6-5-4 5m-5 5v2m8-2v2'],
    [/^(抖音|douyin)/, '#3bc0c5', 'M13 5v11a4 4 0 1 1-4-4m4-7q1 5 6 5M16 4l3 2'],
  ];
  const disc = 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z';
  const swap = 'M3 8h17l-4-4M21 16H4l4 4';
  return (name, fallback = true) => {
    const label = String(name || '').replace(/\s/g,'').toLowerCase();
    const mark = marks.find(([pattern]) => pattern.test(label));
    if (!mark && !fallback) return '';
    const path = mark ? mark[2] : /^(本地|local)/.test(label) ? disc : swap;
    const tint = mark ? ` style="color:color-mix(in srgb,var(--text) 34%,${mark[1]})"` : '';
    return `<svg class="source-emblem" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${mark ? 2.45 : 1.8}" stroke-linecap="round" stroke-linejoin="round"${tint}><path d="${path}"/></svg>`;
  };
})();
