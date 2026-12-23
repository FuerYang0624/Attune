# Lyra · 天琴 (v2.1.0)

<p align="center">
  <img src="lyra/web/assets/icons/mac_classic.png" width="108" height="108" alt="Lyra App Icon">
</p>

<p align="center">
  <strong>纯净跨端 Hi-Fi 本地音乐、私有云与可扩展插件播放器</strong><br>
  macOS · Windows · Linux · Android · iOS
</p>

<p align="center">
  <a href="README_EN.md">English</a> ·
  <a href="docs/PLUGIN_SPEC.md">插件协议与开发规范</a> ·
  <a href="https://github.com/FuerYang0624/Lyra/releases/latest">下载安装包</a>
</p>

---

## 核心特性

- **开箱即用的纯净本地与私有云体验**：
  - **本地多目录 Hi-Fi 曲库**：原生扫描 `FLAC / WAV / ALAC / MP3 / M4A / AAC / OGG`，自动提取内嵌专辑封面与同目录 `.lrc` 歌词，支持批量管理、单曲查重清理与自定义关联多个本地音乐文件夹（如 `~/Music`）。
  - **个人私有云直连**：内置 **WebDAV**（支持 Alist / 坚果云 / 群晖 NAS / Nextcloud）与 **Navidrome / Subsonic** 协议，直接串流你自己的无损收藏。
  - **全球开放网络电台**：内置合法开源社区电台目录（Radio Browser Public API），提供 Lo-Fi 专注、古典钢琴、深夜爵士、白噪音氛围、律动电子、全球流行 6 大开箱即听场景台。
- **跨端通用的纯 JS 沙箱插件引擎（零 Node.js 依赖）**：
  - 桌面端与手机端共用同一套纯 JavaScript 插件运行时（`plugin_runtime.js`），兼容社区标准 **MusicFree `.js` 插件** 与 **`.json` 插件订阅链接**。
  - 桌面端内置带严格 **SSRF 内网防护** 的出站代理中继，手机端使用原生网络层；所有插件仅由用户自行导入并在本地运行。
  - **一次配置，全端生效**：通过局域网直连、WebDAV 或 GitHub Private Gist 跨端同步时，除合并歌单、收藏与播放历史外，还可同步你的**插件订阅列表**，换设备无需重新配置。
- **实时播放音质切换与完整沉浸体验**：
  - **四档在线播放音质实时切换**：桌面播放栏与手机播放页均可一键在 `标准 128k / 极高 320k / 无损 FLAC / Hi-Res 臻品` 之间无中断切换，并自动按当前播放进度无缝续播；支持单曲下载三档音质自选与自动查重。
  - **智能精选与时变广场**：内置「今日精选」「私人漫游 FM」「品味定制」与每 4 小时随清晨/午后/深夜自动轮换的策展主题歌单广场，融合本地曲库、私有云与已启用插件动态编排。
  - **无框悬浮桌面歌词**：macOS 原生 CoreGraphics 渲染，支持横向单/双行、竖向单/双行四向排版、0–64pt 行间距、次行比例调节、卡拉 OK 逐字染色与鼠标穿透锁定；Android 支持原生悬浮窗锁定与触摸穿透。
  - **黑胶沉浸视图**：仿真黑胶唱盘与唱臂动画、支持滑动与方向键切歌、沉浸排版自定义（封面缩放 / 歌词字号 / 行距 / 对齐）及 10 段实时均衡器。
  - **外观与动效**：16 套明暗玻璃主题、自定义壁纸、6 套全局顶层诗意动效（飘雪、落樱、琴键声浪、丝绸光波等）及 11 套精选应用图标。

---

## 快速安装指南

前往 [Releases 页面](https://github.com/FuerYang0624/Lyra/releases/latest) 下载对应系统的安装包：

### macOS (Apple Silicon / Intel)
1. 下载 `Lyra-macOS-arm64.dmg`，双击挂载并将 `Lyra.app` 拖入「应用程序」文件夹。
2. 首次打开若提示「无法验证开发者」，在终端执行以下命令即可放行：
   ```bash
   xattr -cr /Applications/Lyra.app
   ```
3. 或从源码启动本地服务与原生客户端：
   ```bash
   python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   python run.py          # 仅本机访问 http://127.0.0.1:5050
   python run.py --lan    # 同 Wi-Fi 下允许手机局域网同步
   ```

### Windows
1. 下载 `Lyra-Windows-x64.zip` 并解压到任意文件夹。
2. 双击 `Lyra.exe` 即可运行（无需安装 Python 环境）。

### Linux
1. 下载 `Lyra-Linux-x86_64.tar.gz`，解压后运行目录内的 `./Lyra`。

### Android
1. 下载 `Lyra-Android.apk` 直接安装。
2. 如需开启跨应用悬浮歌词，在「设置 → 横排桌面歌词」中按提示授予「显示在其他应用上层」权限即可。
3. 后续版本支持在「设置 → 版本与自动更新」中应用内检测并直接安装更新。

### iOS
1. 下载 `Lyra-iOS-Unsigned.ipa`，使用 AltStore / SideStore / Sideloadly 自签安装；或直接在 Safari 打开电脑端 `--lan` 局域网地址并「添加到主屏幕」作为 PWA 使用。

---

## 插件与私有云使用说明

1. **导入外部音源插件**：打开「偏好设置 → 音源插件」（手机端在「设置 → 音源插件管理」），点击 **「一键装齐 4 个官方开放插件」** 即可立刻使用 Audius 开放音乐、Open Radio 全球电台、公开播客 RSS 与互联网档案馆公版音频库（官方订阅地址：`https://raw.githubusercontent.com/FuerYang0624/Lyra/main/plugins/open-subscription.json`），亦支持一键插件测速、拖入本地 `.js` 文件或粘贴兼容 MusicFree 协议的 `.json` 订阅链接。
2. **连接私有云盘**：打开「偏好设置 → 私有云盘」，填入你的 WebDAV（Alist / 坚果云 / NAS）或 Navidrome 服务器地址与账号，测试通过后即可在「本地与云盘」及搜索中直接播放。
3. **开发自己的插件**：详见双语开发文档 [`docs/PLUGIN_SPEC.md`](docs/PLUGIN_SPEC.md)。

---

## 合规与开源声明

- Lyra（天琴）采用 **MIT License** 完全开源，不含任何广告或付费门槛。
- **本软件本体不包含任何商业音乐平台的抓取代码、解密密钥或版权音频资源。** 软件仅提供播放器外壳、本地音频管理、个人私有云协议及通用沙箱插件运行时。
- 用户自行导入的第三方插件及相关网络内容均由用户本人负责，请仅从可信渠道导入合法插件，并严格遵守所在国家或地区的著作权法律法规。
