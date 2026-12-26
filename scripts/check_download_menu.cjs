// Offline regression for the desktop download list, notifications and floating menu.
const {chromium} = require('playwright-core');
const {launchApp} = require('./check_lyrics.cjs');

async function lifecycle() {
  const calls = [], channels = new Map();
  const fixture = id => ({track_id:id, song_name:id, singers:'Test', token:id});
  let reply;
  window.fetch = async (url, init) => {
    calls.push(url);
    if (url !== '/api/download') return Response.json({});
    if (reply instanceof Error) throw reply;
    return Response.json(reply || {download_id:JSON.parse(init.body).track_id});
  };
  window.EventSource = class extends EventTarget {
    constructor(url) {
      super();
      if (url.includes('/reject/')) throw new Error('unavailable');
      channels.set(url.split('/')[3], this);
    }
    emit(value) {
      const data = typeof value === 'string' ? value : JSON.stringify(value);
      this.dispatchEvent(new MessageEvent('progress', {data}));
    }
    close() { this.closed = true; }
  };
  const more = $('#playerMoreBtn'), menu = $('#playerMoreMenu'), dot = $('#moreActiveDot');
  const count = $('#tabDlCount'), clear = $('#dlClearBtn'), button = $('#npDlBtn');
  const hint = () => $('#playerMoreMenu [data-live-hint]').textContent;
  const openList = () => $('#playerMoreMenu [data-live-hint]').closest('button').click();
  hasDesktopLyrics = true;
  playQueue = [fixture('first')]; queueIndex = 0;
  eqEnabled = true; eqGains[0] = 1; playbackSpeed = 1.25; sleepMode = 'track';
  updateMoreDot();
  more.click();
  check(dot.hidden && !hint() && menu.textContent.includes('EQ') && menu.textContent.includes('播完本首'), 'idle and saved settings');
  const first = startDownload(fixture('first'),button);
  const second = startDownload(fixture('second'));
  await flush();
  check(hint().includes('2') && count.textContent === '2' && clear.hidden, 'active in open menu');
  channels.get('first').emit({status:'downloading',downloaded:200,total:400});
  channels.get('first').emit({status:'done',downloaded:400,total:400});
  await first;
  channels.get('first').onerror();
  check(hint().includes('1') && count.textContent === '1' && dot.hidden && !button.classList.contains('busy'),'completion and late error');
  check(channels.get('first').closed && isTrackDownloaded(fixture('first')), 'saved and disconnected');
  openList();
  check(!clear.hidden && $('#paneDownloads').classList.contains('active'), 'menu opens list');
  const callsBeforeClear = calls.length;
  clear.click();
  check(callsBeforeClear === calls.length && isTrackDownloaded(fixture('first')), 'clear never deletes files or local index');
  check($$('#dlList .dl-item').length === 1 && !channels.get('second').closed, 'keep active task');
  channels.get('second').emit({status:'error', message:'fixture error'});
  await second;
  check(dot.hidden && count.hidden && !count.textContent && $('#dlList .error'), 'visible errors already read');
  clear.click();
  check(clear.hidden && $('#dlList .dl-empty') && $('#liveDlCapsule').hidden, 'restore empty list');
  $('#dockCloseBtn').click();
  const disconnected = startDownload(fixture('third'),button);
  await flush();
  channels.get('third').onerror();
  await disconnected;
  check(!dot.hidden && count.hidden && $('#dlList .prog').textContent === '进度中断', 'unread disconnected task');
  more.click();
  check(dot.hidden && hint() === '有异常', 'menu acknowledges issue');
  more.click(); more.click();
  check(!hint() && dot.hidden, 'no stale number or dot');
  more.click();
  const malformed = startDownload(fixture('malformed'));
  await flush(); channels.get('malformed').emit('{'); await malformed;
  check(!dot.hidden && count.hidden, 'malformed event is terminal');
  $('#liveDlHideBtn').click();
  check(dot.hidden, 'dismiss issue');
  await startDownload(fixture('reject'),button);
  check(count.hidden && !button.classList.contains('busy') && !dot.hidden, 'stream setup failure');
  $('#queueToggle').click(); $('#tabDownloads').click();
  check(dot.hidden, 'viewing from queue reads issue');
  clear.click();
  reply = {skipped:true,already_exists:false};
  await startDownload(fixture('duplicate'));
  check(!isTrackDownloaded(fixture('duplicate')) && !$('#dlList .dl-item'), 'in progress is not on disk');
  reply = {skipped:true,already_exists:true};
  await startDownload(fixture('existing'));
  check(isTrackDownloaded(fixture('existing')) && !$('#dlList .dl-item'), 'existing file');
  for (reply of [{error:'未找到音源'}, {}, new Error('offline')]) await startDownload(fixture('failed'),button,true);
  check($$('#dlList .error').length === 3 && dot.hidden && count.hidden, 'silent batch start failures recorded');
  clear.click(); $('#dockCloseBtn').click();
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--disable-background-networking']});
  try {
    const page = await launchApp(browser, 'attune/web');
    page.setDefaultTimeout(4000);
    await page.evaluate(lifecycle);
    for (const [width,height] of [[1580,960],[1280,650],[960,520],[721,370]]) {
      await page.setViewportSize({width,height});
      await page.locator('#playerMoreBtn').click();
      await page.waitForTimeout(165); // Check final geometry after menuPop.
      await page.evaluate(() => {
        const menu = $('#playerMoreMenu'), rect = menu.getBoundingClientRect();
        const player = $('#player').getBoundingClientRect();
        check(!menu.hidden && $('#playerMoreBtn').getAttribute('aria-expanded') === 'true', 'menu expanded');
        check(player.top - rect.bottom >= 11 && rect.top >= 11 && rect.right <= innerWidth - 11 && rect.left >= 11, 'menu margins '+innerWidth);
        check(menu.scrollWidth <= menu.clientWidth + 1, 'no horizontal scroll');
        menu.scrollTop = menu.scrollHeight;
        check(menu.lastElementChild.getBoundingClientRect().bottom <= rect.bottom, 'short window can reach last action');
      });
      await page.keyboard.press('Escape');
      await page.evaluate(() => check($('#playerMoreMenu').hidden && $('#playerMoreBtn').getAttribute('aria-expanded') === 'false', 'Escape closes menu'));
    }
    console.log('PASS download activity, failures, read state, file-safe cleanup, player menu in four window sizes');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
