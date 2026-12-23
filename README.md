<div align="center">
  <img src="lyra/web/assets/icons/attune_ink.png" width="104" height="104" alt="Attune 知音">
  <h1>Attune · 知音</h1>
  <p><strong>Attune: music that understands you.</strong></p>
  <p><em>巍巍乎志在高山，洋洋乎志在流水 —— 伯牙鼓琴，所念皆有回响。</em></p>
  <p>
    <a href="https://github.com/FuerYang0624/Lyra/releases/latest">下载最新版 (v2.4.0)</a> ·
    <a href="./README_EN.md">English</a>
  </p>
</div>

---

## 关于 Attune（知音）

两千年前，伯牙鼓琴而子期知音——好的音乐从来不是单向的播放，而是一场恰好同频的共鸣。

**Attune · 知音** 是一款融合东方「高山流水」留白美学与原生桌面/移动质感的跨平台音乐播放器（macOS / Windows / Linux / Android），面向个人自用与开源学习交流，底层聚合 `musicdl` 等公开开源接口。

## 核心体验

- **知音灵感空间（搜索首页）**：每小时更新的中英双语名言/哲思/电影台词（精确标注出处）、**知音盲盒**、可与歌曲混听的 **Web Audio 白噪音伴听台**（细雨/潮汐/壁炉/山风）、**听词猜歌** 与 **灵魂热评签**。
- **全网多源检索与实时音质**：支持歌名、歌手、拼音首字母与歌词检索，播放中实时切换 **标准 / 极高 / 无损 / Hi-Res** 音质无感续播。
- **全网公开歌单广场 & 14 套时变策展**：打通网易云精品、QQ、咪咕、酷狗、酷我、汽水/抖音及海外 Deezer / Audius 公开歌单，支持无限翻页与链接一键导入。
- **东方极简视觉系统**：9 套「高山流水」极简图标自由切换、20 张高清摄影壁纸（含东方山水/宇宙/自然/萌宠/光影）、全部主题亮/暗双模式与 **15 款音乐实时联动动效**。
- **桌面歌词 & 沉浸体验**：无框可穿透四向桌面歌词、全屏黑胶沉浸模式（慢速丝滑热评气泡 + 点击轻抖点赞 + 滚轮翻阅）、10 段均衡器、批量下载查重与跨端云同步。

## 安装方式

前往 [Releases 页面](https://github.com/FuerYang0624/Lyra/releases/latest) 下载对应安装包：

| 平台 | 文件 | 说明 |
| :--- | :--- | :--- |
| **macOS** | `Lyra-macOS-arm64.dmg` | 拖入 `Attune.app` 至「应用程序」；如遇未签名提示，运行 `xattr -cr /Applications/Attune.app` 后打开 |
| **Windows** | `Lyra-Windows-x64.zip` | 解压后直接运行程序 |
| **Linux** | `Lyra-Linux-x86_64.tar.gz` | 解压后运行启动脚本 |
| **Android** | `Lyra-Android.apk` | 直接安装；支持应用内检测更新、横排悬浮歌词与双语一言 |

### 源码运行

```bash
git clone https://github.com/FuerYang0624/Lyra.git
cd Lyra
pip install -r requirements.txt
python run.py
```

## 开源与免责声明

- 本项目仅用于个人学习与自用交流，所有音频与数据版权均归原平台及权利人所有，请勿用于商业用途。
- 代码采用 [MIT License](./LICENSE)，上游多源聚合组件基于 [musicdl](https://github.com/CharlesPikachu/musicdl)（Apache-2.0），详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
