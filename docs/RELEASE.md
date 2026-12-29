## 知音 4.3.7

### 下载

- **iPhone / iPad**　[手机安装](https://fueryang0624.github.io/Attune/ios/) · [首次设置](https://github.com/FuerYang0624/Attune/blob/main/mobile/IOS.md) · [Xcode 工程](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-iOS-Xcode.zip) · [未签名 IPA](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-iOS-Unsigned.ipa)
- **Android**　[正式版 APK](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-Android.apk) · [独立测试包](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-Android-FieldTest.apk)
- **Mac**　[Apple 芯片版 DMG](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-macOS-arm64.dmg)，需要 macOS 15 或更新系统
- **Windows**　[64 位 EXE](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-Windows-x64.exe) · [自动更新用 ZIP](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-Windows-x64.zip)
- **Linux**　[x86_64 压缩包](https://github.com/FuerYang0624/Attune/releases/download/v4.3.7/Attune-Linux-x86_64.tar.gz)

**iOS / iPadOS 15.4 起**　用 Safari 打开「手机安装」，点「用 SideStore 安装」并确认。首次设置可用 Windows、Mac 或 Linux。免费签名有效期 7 天，未签名 IPA 无法直接安装。也可以在 SideStore 或 AltStore Classic 的「Sources → ＋」里粘贴以下地址，添加后选择「知音」。

~~~text
https://raw.githubusercontent.com/FuerYang0624/Attune/main/ios.json
~~~

**安卓**　日常使用选正式版，独立测试包与正式版分开保存数据。

### 这一版改了什么

- **Mac 首次打开**　知音会检查本次启动的播放器和版本。遇到端口占用会自动换端口，后台异常退出会尝试恢复。如果页面仍然打不开，可以直接重试、在浏览器打开或查看启动日志。
- **Mac 播放**　其他应用使用麦克风时，知音默认继续播放。需要开会或录音时自动暂停，可以在「偏好设置 → 播放与曲库」开启。手动点播放可以随时继续。
- **Windows 和其他桌面端**　点歌时优先尝试所选音质，暂时不可用时也会检查同一录音的其他音质。播放链接失效时自动重试一次，手动选定的音源保持不变。改善了部分服务器不能按字节分段读取时的播放兼容性。
- **首次加载**　先显示可操作的界面，推荐和榜单在后台更新。列表按需加载封面，减少封面占用播放连接的情况。
- **安装包瘦身**　桌面安装包移除了 48 张壁纸原图，保留小预览。首次预览或使用时联网下载，校验后缓存在本机。升级后，旧版选过的背景可能需要联网加载一次。个人图片不受影响。
- **手机和平板**　Android、iPhone 和 iPad 同步更新版本。手机端原本就没有打包这批桌面壁纸。

搜到歌名只代表平台提供了曲目信息。完整播放还取决于平台授权、网络和设备支持的格式。

[安装与升级](https://github.com/FuerYang0624/Attune/blob/v4.3.7/README.md#安装与升级) · [手机端指南](https://github.com/FuerYang0624/Attune/blob/v4.3.7/mobile/MOBILE_GUIDE.md) · [桌面指南](https://github.com/FuerYang0624/Attune/blob/v4.3.7/docs/GUIDE.md) · [使用声明](https://github.com/FuerYang0624/Attune/blob/v4.3.7/README.md#使用与权利声明)
