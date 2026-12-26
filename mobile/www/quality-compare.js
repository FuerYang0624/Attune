// A four-row log for one queue item. Never persist media URLs, tokens, audio
// identifiers or samples. Looking at the log must not fetch a second stream.
(() => {
  'use strict';
  const labels = {standard:'标准', high:'极高', lossless:'无损', hires:'Hi-Res'};
  const root = document.getElementById('qualityCompare');
  root.innerHTML = '<label><input id="compareLock" type="checkbox">只在当前版本内切换</label>' +
    '<details><summary>本曲切换记录</summary><div class="qc-table"></div>' +
    '<div class="qc-note">锁定后只查同一平台的同一曲目。相同地址、文件头或规格都不能证明整首音频相同。</div></details>';
  const lock = root.querySelector('input'), details = root.querySelector('details');
  const list = root.querySelector('.qc-table'), rows = new Map();
  const summary = root.querySelector('summary');
  const redraw = () => {
    summary.textContent = '本曲切换记录' + (rows.size ? ' · ' + rows.size : '');
    list.replaceChildren();
    if (!rows.size) list.textContent = '开始播放后，切换档位可在这里对比。';
    for (const [key,label] of Object.entries(labels)) {
      const row = rows.get(key);
      if (!row) continue;
      const li = document.createElement('div');
      for (const value of [label, row.format, row.note]) {
        const span = document.createElement('span');
        span.textContent = value;
        li.appendChild(span);
      }
      list.appendChild(li);
    }
  };
  function note(tier, stream, status) {
    if (!labels[tier]) return;
    const rate = stream?.sample_rate || stream?.sampleRate;
    const bits = stream?.bit_depth || stream?.bitDepth;
    const codec = (stream?.codec || stream?.ext || '').toUpperCase();
    const br = stream?.bitrate_kbps || stream?.bitrate;
    const declared = stream?.quality_basis === 'declared' || stream?.quality === 'unknown';
    const format = [codec, bits ? bits + ' bit' : br ? (declared ? '标称 ' : stream.estimated || stream.bitrate_estimated ? '≈' : '') + br + ' kbps' : '', rate ? rate/1000 + ' kHz' : ''].filter(Boolean).join(' · ');
    const origin = stream?.sourceLabel || stream?.source;
    rows.set(tier, {format:format || '—',note:origin ? origin + ' · ' + status : status});
    redraw();
  }
  function relation(before, after, observed, sameId, proof = {}) {
    const basis = observed ? '实播' : '探测';
    const label = sameId === true ? '同一曲目' : sameId === false ? '来源或版本已变' : '版本未确认';
    const changed = proof.different_audio ? 'FLAC 音频标识不同' :
      proof.same_audio ? 'FLAC 音频标识相同' :
      proof.same_prefix ? '文件头相同，整首待确认' :
      before !== after ? '编码或规格不同' : '规格相同，内容待确认';
    return [basis, label, changed].join(' · ');
  }
  window.AttuneComparison = {
    note, relation,
    reset() { rows.clear(); lock.checked=false; details.open=false; redraw(); },
    visible(available) { root.hidden = !available; },
    get locked() { return !root.hidden && lock.checked; }
  };
  redraw();
})();
