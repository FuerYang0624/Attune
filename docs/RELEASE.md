## 知音 4.3.4 正式版

[Android 常规版](https://github.com/FuerYang0624/Attune/releases/download/v4.3.4/Attune-Android.apk)　[Android 独立测试版](https://github.com/FuerYang0624/Attune/releases/download/v4.3.4/Attune-Android-FieldTest.apk)　[Mac · Apple 芯片](https://github.com/FuerYang0624/Attune/releases/download/v4.3.4/Attune-macOS-arm64.dmg)　[Windows x64](https://github.com/FuerYang0624/Attune/releases/download/v4.3.4/Attune-Windows-x64.exe)　[Linux x86_64](https://github.com/FuerYang0624/Attune/releases/download/v4.3.4/Attune-Linux-x86_64.tar.gz)

日常使用选常规 APK。想保留现有应用和数据，另装独立测试版。Mac 需要 macOS 15 或更高版本。iOS 附件是未签名的开发包，无法直接安装。

### 搜歌和播放

- 点歌时原曲继续播放。等新曲通过音频检查再切换，取消或匹配失败会保留原队列。连续点几首时，以最后一次选择为准。
- 手机上和桌面上都可以点「检查可播」，每次核验 8 首。点「再查一批」继续，点「返回全部」退出。核验结果反映当时的连接和权限，无法代替完整下载。
- 手机和桌面都列出 57 个搜索来源。手机有 14 个来源可以尝试获取音频，另外 43 个提供曲目资料。电脑还可使用搜索插件直接返回的音频。知音会比较同一录音的候选版本，过滤已知的试听片段。手动指定来源时会保留你的选择。
- QQ 音乐在手机和电脑上使用同一套完整搜索接口。修正手机只收到几条搜索建议、缺少歌曲时长的问题。
- 同步歌单后可以关掉电脑。手机会复用刚刚在本机搜到的匹配结果，不沿用电脑的临时地址。修正了汽水长编号和部分曲目时长的处理。换源时会继续补入稍晚返回的候选，优先保留同一歌手的版本。
- 手机可核验汽水返回的完整音频、部分公开播客单集和具有开放许可的单文件作品。Apple Music 继续用于查找曲目信息。

### 验证范围

Android 15 模拟器使用独立测试音频验证歌单同步、连续解码和缓存后断网播放。实际歌曲的播放权限取决于平台和账号。真机蜂窝网络尚未验证。要在自己的手机上复测，可以用独立测试包打开「我的 → 移动网络连播测试」。

[安装和 Mac 首次打开](https://github.com/FuerYang0624/Attune/blob/v4.3.4/README.md#安装与升级) · [手机端指南](https://github.com/FuerYang0624/Attune/blob/v4.3.4/mobile/MOBILE_GUIDE.md) · [桌面端指南](https://github.com/FuerYang0624/Attune/blob/v4.3.4/docs/GUIDE.md) · [使用声明](https://github.com/FuerYang0624/Attune/blob/v4.3.4/README.md#使用与权利声明)
