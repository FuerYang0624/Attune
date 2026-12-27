"""Prepare a separate Android project in a scratch directory. No signing credentials here."""
import json
import re
import shutil
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
PRODUCTION = 'io.github.fueryang0624.attune'
APPLICATION = PRODUCTION + '.fieldtest'


def change(path, before, after):
    original = path.read_text()
    if original.count(before) != 1:
        raise RuntimeError(f'Expected a single {before} in {path.name}')
    path.write_text(original.replace(before, after))


def stage(out):
    if out == ROOT or ROOT in out.parents or (out / '.git').exists():
        raise ValueError("Use a separate scratch directory")
    out.mkdir(parents=True, exist_ok=True)
    for name in ('www','android_native'):
        shutil.copytree(ROOT/name, out/name, dirs_exist_ok=True)
    for name in ('package.json', 'package-lock.json', 'prepare_android.py'):
        shutil.copyfile(ROOT/name, out/name)
    config = json.loads((ROOT/'capacitor.config.json').read_text())
    if config['appId'] != PRODUCTION:
        raise RuntimeError('Unexpected application ID')
    config.update(appId=APPLICATION, appName='知音·独立测试', loggingBehavior='none')
    (out/'capacitor.config.json').write_text(json.dumps(config, ensure_ascii=False, indent=2))
    native = out/'android_native'
    for java in native.glob('*.java'):
        if java.name!='FieldTestPlugin.java':
            java.write_text(java.read_text().replace(PRODUCTION, APPLICATION))
    shutil.copyfile(SRC/'FieldTestPlugin.java', native/'FieldTestPlugin.java')
    change(native/'MainActivity.java', 'registerPlugin(AttuneNativePlugin.class);',
           'registerPlugin(AttuneNativePlugin.class);\n        registerPlugin(FieldTestPlugin.class);')
    change(out/'prepare_android.py', 'app.set(A + "resizeableActivity", "true")',
           'app.set(A + "resizeableActivity", "true")\n    app.set(A + "allowBackup", "false")')
    change(out/'prepare_android.py', '"WAKE_LOCK", "REQUEST_INSTALL_PACKAGES",', '"WAKE_LOCK",')
    www = out/'www'
    for name in ('field.js', 'field.css'):
        shutil.copyfile(SRC/name, www/name)
    change(www/'index.html', '</head>', '  <link rel="stylesheet" href="./field.css">\n</head>')
    change(www/'index.html', '</body>', '  <script src="./field.js"></script>\n</body>')
    index=www/'index.html'
    index.write_text(index.read_text().replace('Attune · 知音','知音 · 独立测试'))
    change(index, '手机和电脑连接同一 Wi-Fi，在电脑上打开「多端同步」。可自动搜索或扫码，同步收藏、歌单、历史和评论。',
           '手机和电脑连接同一 Wi-Fi，在电脑上打开「多端同步」。读完歌单后即可关闭电脑。')
    change(index, '同步时会合并两端的收藏。', '只读取歌单，不上传手机收藏、历史或评论。')
    change(index, '零账号 · 无损合并', '只读')
    change(index, '接力与备份', '读取测试歌单')
    app = www/'app.js'
    change(app,'mobileUpdates.start();', '')
    change(app, '正在与电脑双向合并歌单与收藏…', '正在读取电脑歌单…')
    change(app, "$('#mobCheckUpdateBtn').onclick = () => checkMobileUpdates(true);",
           "$('#mobCheckUpdateBtn').hidden = true;")
    change(app, '    updatePairedRows(res.baseUrl,res.desktopTracks || [],null,res.sources);',
           "    window.dispatchEvent(new Event('attune-field-ready'));")
    old_note = next(line for line in app.read_text().splitlines() if '成功！已合并' in line)
    change(app,old_note,"  const msg = '已读取电脑歌单，可以断开连接。';")
    change(app, 'bootAttuneMobile();', """if (!localStorage.getItem('attune_mob_last_queue_v1'))
  localStorage.setItem('attune_mob_last_queue_v1', JSON.stringify({cleared:true,tracks:[]}));
bootAttuneMobile();""")
    change(www/'engine.js', '  async function lanJsonRequest(url, opts = {}) {',
           """  async function lanJsonRequest(url, opts = {}) {
    if (window.attuneFieldRunning) throw Error('测试时不连接电脑');""")
    pkg = json.loads((out/'package.json').read_text())
    if not re.fullmatch(r'\d+\.\d+\.\d+',pkg['version']):
        raise ValueError('Use a numeric app version')
    print('Staged', APPLICATION, pkg['version'])


if __name__ == '__main__':
    stage(Path(sys.argv[1]).resolve())
