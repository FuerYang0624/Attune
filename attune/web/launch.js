'use strict';

// Only installed clients start by default. Opening a LAN link, refreshing the web
// UI or switching back from another app must not restart a song.
window.AttuneLaunch = function launchPreference(media, current, installed) {
  const toggle = document.getElementById('launchPlay');
  const key = 'attune_launch_play_v1';
  let previous;
  try { previous = localStorage.getItem(key); } catch {}
  toggle.checked = previous == null ? installed : previous === '1';
  toggle.onchange = () => {
    try { localStorage.setItem(key, toggle.checked ? '1' : '0'); } catch {}
  };
  const quiet = window.__attuneQuietLaunch === true ||
    performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';
  const id = t => JSON.stringify([t.song_name, t.singers, t.track_id || t.id, t.local_path || t.localUri]);
  const cursor = 'attune_last_position_v1';
  let lastWrite = -Infinity;
  function save() {
    const track = current();
    if (!track || media.readyState < 1 || media.seeking || !Number.isFinite(media.currentTime)) return;
    const time = media.ended || media.duration - media.currentTime < 2 ? 0 : Math.floor(media.currentTime);
    try { localStorage.setItem(cursor, JSON.stringify([id(track), time])); } catch {}
    lastWrite = performance.now();
  }
  function progress() {
    if (!media.paused && performance.now() - lastWrite >= 6000) save();
  }
  function events(method) {
    media[method]('timeupdate', progress);
    for (const name of ['pause','seeked','ended']) media[method](name, save);
  }
  events('addEventListener');
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  return {
    useMedia(next) {
      events('removeEventListener');
      media = next;
      events('addEventListener');
    },
    enabled: () => toggle.checked && !quiet,
    clear() {
      try { localStorage.removeItem(cursor); } catch {}
    },
    position(track) {
      try {
        const [identity, seconds] = JSON.parse(localStorage.getItem(cursor));
        if (track && id(track) === identity && Number.isFinite(seconds) && seconds > 0) return seconds;
      } catch {}
      return 0;
    },
  };
};

// Timing lines are sorted. Most animation ticks stay on the same line.
// A seek, an offset edit or a long gap needs at most log2(n) comparisons.
window.attuneLyricIndex = (lines, time, active) => {
  const t = time + .001;
  if (active >= 0 && lines[active]?.t <= t &&
      (active + 1 === lines.length || lines[active + 1]?.t > t)) return active;
  let low = 0, high = lines.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (lines[mid].t <= t) low = mid + 1;
    else high = mid;
  }
  return low - 1;
};
