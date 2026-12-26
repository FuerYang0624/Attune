'use strict';

// Apply the saved material before the first paint, independently of palette,
// wallpaper and effect preferences. A missing value is the existing glass UI.
window.AttuneSurface = (() => {
  const root = document.documentElement;
  const key = 'attune_surface';
  const lastKey = 'attune_last_solid';
  // Keep each light palette directly above its night partner in groups of four.
  const pairs = [
    [['paper', '简约白'], ['ink', '简约黑']],
    [['linen', '暖纸'], ['umber', '檀棕']],
    [['celadon', '青瓷'], ['pine', '松绿']],
    [['mist', '雾蓝'], ['indigo', '暮靛']],
    [['lotus', '藕粉'], ['garnet', '绛夜']],
    [['wisteria', '藤雾'], ['violet', '堇紫']],
    [['apricot', '杏黄'], ['amber', '琥珀']],
    [['salt', '海盐'], ['cove', '深湾']],
  ];
  const palettes = new Map();
  for (let offset = 0; offset < pairs.length; offset += 4) {
    for (const [index, tone] of ['light','dark'].entries()) {
      for (const pair of pairs.slice(offset, offset+4)) {
        const [id, label] = pair[index];
        palettes.set(id, {label, tone, partner:pair[1-index][0]});
      }
    }
  }
  let changed;
  let previous;
  try {
    const stored = localStorage.getItem(key);
    if (palettes.has(stored)) {
      root.dataset.surface = stored;
      root.dataset.theme = palettes.get(stored).tone;
    }
    const saved = root.dataset.surface || localStorage.getItem(lastKey);
    if (palettes.has(saved)) previous = saved;
  } catch {}

  function markButtons() {
    const selected = root.dataset.surface || 'glass';
    document.querySelectorAll('[data-surface-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.surfaceChoice === selected));
    });
    const recall = document.querySelector('[data-surface-recall]');
    const grid = document.querySelector('.surface-choices');
    grid.hidden = selected === 'glass';
    recall.setAttribute('aria-pressed', String(!grid.hidden));
    recall.setAttribute('aria-expanded', String(!grid.hidden));
  }
  function select(value) {
    if (value === (root.dataset.surface || 'glass')) return;
    if (palettes.has(value)) root.dataset.surface = previous = value;
    else if (value === 'glass') delete root.dataset.surface;
    else return;
    try {
      if (previous) localStorage.setItem(lastKey, previous);
      if (value === 'glass') localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {}
    markButtons();
    changed?.();
  }
  return {
    get flat() { return palettes.has(root.dataset.surface); },
    get tone() { return palettes.get(root.dataset.surface)?.tone || ''; },
    swapTone() { select(palettes.get(root.dataset.surface)?.partner); },
    select,
    bind(handler, preferDark = () => getComputedStyle(root).colorScheme === 'dark') {
      changed = handler;
      const grid = document.querySelector('.surface-choices');
      for (const [id, palette] of palettes) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.surfaceChoice = id;
        button.title = palette.label + (palette.tone === 'light' ? ' · 浅色' : ' · 深色');
        const sample = document.createElement('i');
        sample.dataset.surfaceSample = id;
        sample.setAttribute('aria-hidden','true');
        button.append(sample, palette.label);
        grid.append(button);
      }
      document.querySelector('[data-surface-recall]').addEventListener('click', () => {
        select(previous || (preferDark() ? 'ink' : 'paper'));
      });
      markButtons();
      document.querySelectorAll('[data-surface-choice], [data-restore-glass]').forEach(button => {
        button.addEventListener('click', () => select(button.dataset.surfaceChoice || 'glass'));
      });
    }
  };
})();
