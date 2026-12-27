// Exercise controls through real taps. launchApp blocks requests outside the local bundle.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const {launchApp} = require('./check_lyrics.cjs');

async function inspect(page, root) {
  const errors = await page.locator(root).evaluate(node => {
    const errors = [];
    if (node.scrollWidth > node.clientWidth + 1) errors.push('horizontal overflow');
    for (const button of node.querySelectorAll('button,summary')) {
      if (!button.offsetWidth) continue;
      const label = button.getAttribute('aria-label') || button.textContent.trim();
      if (!label) errors.push('missing label on ' + button.id);
      if (button.offsetHeight < 40 || button.offsetWidth < 40) errors.push('small target ' + label);
      if (button.scrollWidth > button.clientWidth + 1) errors.push('clipped ' + label);
    }
    for (const item of node.querySelectorAll('#settingsIndex button,.pref-name,.pmore-btn')) {
      if (!item.offsetWidth) continue;
      const icons = [...item.querySelectorAll('svg')].filter(svg => svg.getBoundingClientRect().width);
      if (icons.length !== 1 || !icons[0].closest('[aria-hidden="true"]')) {
        errors.push('ambiguous icon ' + item.textContent.trim());
      }
    }
    for (const group of node.querySelectorAll('[role="group"]')) {
      if (!group.offsetWidth) continue;
      const pressed = group.querySelectorAll('button[aria-pressed="true"]');
      if (!group.getAttribute('aria-label') || pressed.length !== 1) errors.push('invalid selection ' + group.id);
    }
    return errors;
  });
  assert.deepEqual(errors, [], root + ' ' + errors.join(', '));
}

async function run(browser,width,height,mode) {
  const p = await launchApp({newPage: options => browser.newPage({
    ...options, isMobile:true, hasTouch:true, viewport:{width,height}, reducedMotion:'reduce',
  })}, 'mobile/www');
  p.setDefaultTimeout(3000);
  const tap = selector => p.locator(selector).tap();
  const back = () => tap('#settingsBackBtn');
  await p.evaluate(mode => {
    document.querySelector('[data-tone='+mode+']').click();
    document.querySelector('#playbackTestCard').hidden = false;
    document.querySelector('#queueWarmCheck').hidden = false;
    switchTab('player');
  },mode);
  await tap('#plMoreMenuBtn');
  await inspect(p, '#playerMoreModal');
  for (const id of ['npShuffleBtn','npRepeatBtn','pmoreSleepBtn']) {
    const old = await p.textContent('#'+id);
    await tap('#'+id);
    assert.notEqual(await p.textContent('#'+id), old);
  }
  await inspect(p, '#playerMoreModal');
  await tap('#playerMoreCloseBtn');
  await tap('#stbMine');
  await tap('#mineSettingsBtn');
  await inspect(p, '#settingsIndex');
  for (const section of ['audio','lyrics','network','about','appearance']) {
    await tap('[data-pref='+section+']');
    const panel = '[data-settings-page='+section+']';
    assert.ok(await p.isVisible(panel));
    if (section === 'audio') {
      const enabled = await p.isChecked('#launchPlay');
      await tap('.launch-setting .pref-name');
      assert.notEqual(await p.isChecked('#launchPlay'), enabled);
      await tap('[data-mdlq=lossless]');
      assert.equal(await p.getAttribute('[data-mdlq=lossless]','aria-pressed'),'true');
    }
    if (section === 'lyrics') {
      await tap('[data-mlrc-mode=triple]');
      await tap('#mobDeskLrcColors [aria-label="薄荷"]');
      assert.equal(await p.getAttribute('#mobDeskLrcColors [aria-label="薄荷"]','aria-pressed'),'true');
    }
    await inspect(p, panel);
    await back();
  }
  await tap('#openSyncSubPageBtn');
  await inspect(p, '#syncSubOverlay');
  await tap('[data-smode=gist]');
  assert.ok(await p.isVisible('#syncForm'));
  await inspect(p, '#syncSubOverlay');
  await tap('#syncSubBackBtn');
  await back();
  assert.ok(await p.isVisible('#mineSettingsBtn'));
  await p.close();
}

(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--disable-background-networking']});
  try {
    await run(browser,320,568,'light');
    await run(browser,390,844,'dark');
    console.log('Mobile controls, icon visibility, touch targets and selected states OK');
  } finally { await browser.close(); }
})();
