<div align="center">
  <img src="lyra/web/assets/icons/mac_classic.png" width="96" height="96" alt="Lyra">
  <h1>Lyra · 天琴</h1>
  <p>跨平台音乐播放器（macOS / Windows / Linux / Android）</p>
  <p>
    <a href="https://github.com/FuerYang0624/Lyra/releases/latest">下载最新版 (v2.3.0)</a> ·
    <a href="./README_EN.md">English</a>
  </p>
</div>

---

## 简介

**Lyra（天琴）** 是一款面向个人自用与学习交流的跨平台音乐播放工具，前端采用原生风格界面，底层聚合 `musicdl` 等公开开源接口。

## 核心功能

- **多平台检索与实时音质**：支持歌名、歌手、拼音首字母与歌词检索；播放中可实时切换 **标准 / 极高 / 无损 / Hi-Res** 音质并无感续播。
- **个性推荐与跨平台 Top 100**：整合多平台热歌、新歌、经典老歌与飙升榜生成 Top 100，并结合日常听歌记录与收藏习惯动态推荐。
- **五大平台歌单广场 & 歌单导入**：按平台（网易云 / QQ / 汽水 / 酷狗 / 酷我）与 20 种风格场景浏览歌单，支持粘贴分享链接或文本一键导入。
- **桌面歌词 & 沉浸模式**：无框可穿透四向桌面歌词；全屏黑胶沉浸模式内置慢速丝滑热评气泡与排版调节。
- **本地下载与跨端同步**：支持批量多选下载、自动查重清理、10 段均衡器，以及局域网 / WebDAV / GitHub Gist 跨设备同步。

## 安装方式

前往 [Releases 页面](https://github.com/FuerYang0624/Lyra/releases/latest) 下载对应安装包：

| 平台 | 文件 | 说明 |
| :--- | :--- | :--- |
| **macOS** | `Lyra-macOS-arm64.dmg` | 拖入「应用程序」；如遇未签名提示，运行 `xattr -cr /Applications/Lyra.app` 后打开 |
| **Windows** | `Lyra-Windows-x64.zip` | 解压后直接运行 `Lyra.exe` |
| **Linux** | `Lyra-Linux-x86_64.tar.gz` | 解压后运行 `./Lyra` |
| **Android** | `Lyra-Android.apk` | 直接安装；支持应用内检测更新与横排悬浮桌面歌词 |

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
