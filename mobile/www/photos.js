'use strict';

// Keep one wallpaper per installation. A failed write leaves the last selection intact.
(() => {
  const legacyKey = 'attune_mob_wp';
  let objectUrl = '';
  let pending = Promise.resolve();
  function inOrder(job) {
    const next = pending.then(job);
    pending = next.catch(() => {});
    return next;
  }

  function wallpaperRecord(operation, value) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('attune-wallpapers', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('photos');
      open.onerror = () => reject(open.error);
      open.onblocked = () => reject(new Error('请关闭其他知音窗口后重试'));
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('photos', operation === 'read' ? 'readonly' : 'readwrite');
        const photos = tx.objectStore('photos');
        const req = operation === 'read' ? photos.get('active')
          : operation === 'clear' ? photos.delete('active') : photos.put(value, 'active');
        tx.oncomplete = () => { db.close(); resolve(req.result); };
        tx.onabort = () => { db.close(); reject(tx.error || new Error('壁纸保存失败')); };
      };
    });
  }

  function display(url = '', title = '') {
    const previous = objectUrl;
    objectUrl = url.startsWith('blob:') ? url : '';
    $('#bgWallpaper').style.backgroundImage = url ? 'url(' + JSON.stringify(url) + ')' : '';
    document.documentElement.classList.toggle('has-wp', Boolean(url));
    $('#wpClearBtn').hidden = $('#wpSliders').hidden = !url;
    $('#wpStatus').textContent = url ? (title || '自定义壁纸') : '跟随专辑封面取色';
    if (previous && previous !== objectUrl) URL.revokeObjectURL(previous);
  }

  for (const [name, key, initial] of [['Blur', 'attune_mob_wp_blur', 0], ['Dim', 'attune_mob_wp_dim', 50]]) {
    const range = $('#wp' + name + 'Range');
    range.value = localStorage.getItem(key) ?? initial;
    const render = () => {
      $('#wp' + name + 'Val').textContent = range.value;
      const amount = name === 'Blur' ? range.value + 'px' : String(Number(range.value) / 100);
      document.documentElement.style.setProperty('--wp-' + name.toLowerCase(), amount);
    };
    range.oninput = () => { render(); localStorage.setItem(key, range.value); };
    render();
  }

  const legacy = localStorage.getItem(legacyKey);
  if (legacy) display(legacy);
  inOrder(async () => {
    const saved = await wallpaperRecord('read');
    if (saved?.blob) display(URL.createObjectURL(saved.blob), saved.meta?.title);
  }).catch(() => {}); // Older WebViews can continue displaying a legacy wallpaper.

  window.attuneApplyPhoto = (blob, meta = {}) => inOrder(async () => {
    if (!blob?.size) throw new Error('壁纸数据为空');
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (!image.naturalWidth) throw new Error('无法读取壁纸');
      await wallpaperRecord('write', { blob, meta });
      display(url, meta.title);
      localStorage.removeItem(legacyKey);
    } catch (error) {
      URL.revokeObjectURL(url);
      if (error.name === 'QuotaExceededError') throw new Error('设备空间不足，未更换壁纸');
      throw error;
    }
  });

  $('#wpGalleryBtn').onclick = () => window.AttuneGallery.open();
  $('#wpPickBtn').onclick = () => $('#wpFileInput').click();
  $('#wpFileInput').onchange = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      await window.attuneApplyPhoto(file, { title: '相册壁纸', source: 'album' });
      toast('已应用相册壁纸');
    } catch (error) { toast(error.message || '无法使用这张图片'); }
  };
  $('#wpClearBtn').onclick = () => inOrder(async () => {
    if (objectUrl) await wallpaperRecord('clear');
    localStorage.removeItem(legacyKey);
    display();
    toast('已恢复封面取色');
  }).catch(() => toast('恢复失败，请重试'));

  function dataChunk(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  window.attuneSavePhoto = async (blob, filename) => {
    if (!blob?.size) throw new Error('图片数据为空');
    const name = String(filename || 'Attune.jpg').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
    if (Native && typeof Native.savePhotoChunk === 'function') {
      // Bound the bridge payload and process chunks in order, preserving the original bytes.
      const step = 256 * 1024;
      let token = '';
      try {
        for (let offset = 0; offset < blob.size; offset += step) {
          const data = await dataChunk(blob.slice(offset, offset + step));
          const result = await Native.savePhotoChunk({
            token, offset, data, size: blob.size, filename: name, mime: blob.type,
          });
          token = result.token;
          if (offset + step >= blob.size && !result.saved) throw new Error('原图未完整写入');
        }
      } catch (error) {
        if (token) await Native.savePhotoChunk({ token, cancel: true }).catch(() => {});
        throw error;
      }
      return true;
    }
    if (navigator.share && navigator.canShare && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      const files = [new File([blob], name, { type: blob.type })];
      if (navigator.canShare({ files })) return navigator.share({ files });
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    try { link.click(); } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }
  };
})();
