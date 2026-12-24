<div align="center">
  <img src="attune/web/assets/icons/attune_zen_ink.png" width="104" height="104" alt="Attune 知音">
  <h1>Attune · 知音</h1>
  <p><strong>Attune: music that understands you.</strong></p>
  <p><em>巍巍乎志在高山，洋洋乎志在流水 —— 伯牙鼓琴，所念皆有回响。</em></p>
  <p>
    <a href="https://github.com/FuerYang0624/Attune/releases/latest">下载最新版 (v3.2.0)</a> ·
    <a href="./README_EN.md">English</a>
  </p>
</div>

---

## 关于 Attune（知音）

两千年前，伯牙鼓琴而子期知音——好的音乐从来不是单向的播放，而是一场恰好同频的共鸣。

**Attune · 知音** 是一款融合东方「高山流水」单线极简美学与 macOS 液态磨砂玻璃质感的跨平台音乐播放器（macOS / Windows / Linux / Android 手机·平板·车机三合一），面向个人自用与开源学习交流，底层聚合 `musicdl` 等公开开源接口。

## 核心体验

- **知音灵感空间（搜索首页）**：每小时更新的中英双语名言/哲思/电影台词（精确标注出处）、**知音盲盒**、**此刻热搜 6 首即播**、**音乐时光机（6 大黄金年代）**、双列 **8 声景 Web Audio 伴听白噪音与组合预设**、**听词猜歌** 与 **灵魂热评签**。
- **手机 · 平板 · 车载三形态通用包**：同一个 Android APK 自动适配手机紧凑布局、**平板左侧玻璃导航栏 + 双栏播放页**，并内置一键切换的 **车载驾驶大屏模式**（超大防误触按键、实时大号简体歌词、滑动切歌与驾车兜风歌单）。
- **五大主流平台正式原版主导 & 两步确认选源下载**：重构多平台音频引擎，彻底消除 QQ 音乐歌单与搜索「歌不对版 / 翻唱冒充」，QQ 音乐、网易云、酷狗、酷我、汽水音乐正式发行原版占绝对主导（咪咕仅作兜底），Live / DJ / 翻唱自动后移；底部控制栏内置一键**「换源」**胶囊并全程透明标注音源平台，下载弹窗支持**先选音质档位（标准 / 极高 / 无损 / Hi-Res）与具体平台版本、再点立即下载**。
- **完整 300–1000 首长歌单导入 & 多平台热评留念**：修复 QQ 音乐 30 首分页截断，支持各主流平台完整长歌单并发导入并保留曲目时长；并发聚合 **网易云 + QQ 音乐 + 酷狗** 评论数最多的正式原版热评，按赞排序展示来源徽章，支持切换平台、模拟点赞与**永久保存个人听歌留念**。
- **可调式 Apple 液态玻璃 & 全新雕塑级「高山流水」图标**：全新重绘 9 套雕塑感「高山流水 × 律动声波」全端图标，偏好设置内置 **Apple 液态玻璃质感调校**（通透度 / 模糊度 / 边缘高光三滑块实时调节），搭配 30 张高清壁纸、18 款音乐联动动效与全平台应用内自动更新。

## 安装方式

前往 [Releases 页面](https://github.com/FuerYang0624/Attune/releases/latest) 下载对应安装包：

| 平台 | 文件 | 说明 |
| :--- | :--- | :--- |
| **macOS (Apple Silicon)** | [Attune-macOS-arm64.dmg](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-macOS-arm64.dmg) | 拖入 `Attune.app` 至「应用程序」；支持应用内一键自动下载安装与重启 |
| **Windows (x64)** | [Attune-Windows-x64.zip](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-Windows-x64.zip) | 解压后运行 `Attune.exe`；支持应用内自动下载更新 |
| **Linux (x86_64)** | [Attune-Linux-x86_64.tar.gz](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-Linux-x86_64.tar.gz) | 解压后运行 `Attune` |
| **Android（手机 / 平板 / 车机）** | [Attune-Android.apk](https://github.com/FuerYang0624/Attune/releases/download/v3.2.0/Attune-Android.apk) | 三形态通用安装包，支持手机、平板横竖屏分栏、车载驾驶大屏与应用内直装更新 |
| **iOS (iPhone / iPad)** | Xcode / Capacitor 源码 | 支持通过 `mobile/` 目录本地构建或局域网访问桌面端添加到主屏幕（PWA） |

### 源码运行

```bash
git clone https://github.com/FuerYang0624/Attune.git
cd Attune
pip install -r requirements.txt
python run.py
```

## 开源与免责声明

- 本项目仅用于个人学习与自用交流，所有音频与数据版权均归原平台及权利人所有，请勿用于商业用途。
- 代码采用 [MIT License](./LICENSE)，上游多源聚合组件基于 [musicdl](https://github.com/CharlesPikachu/musicdl)（Apache-2.0），详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
