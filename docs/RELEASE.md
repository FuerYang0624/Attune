## 知音 4.3.5 正式版

[Android 常规版](https://github.com/FuerYang0624/Attune/releases/download/v4.3.5/Attune-Android.apk)　[Android 独立测试版](https://github.com/FuerYang0624/Attune/releases/download/v4.3.5/Attune-Android-FieldTest.apk)　[Mac · Apple 芯片](https://github.com/FuerYang0624/Attune/releases/download/v4.3.5/Attune-macOS-arm64.dmg)　[Windows x64](https://github.com/FuerYang0624/Attune/releases/download/v4.3.5/Attune-Windows-x64.exe)　[Linux x86_64](https://github.com/FuerYang0624/Attune/releases/download/v4.3.5/Attune-Linux-x86_64.tar.gz)

日常使用选常规 APK。想保留现有应用和数据，另装独立测试版。Mac 需要 macOS 15 或更高版本。iOS 附件是未签名的开发包，无法直接安装。

### 在手机上点歌

- 点歌名只插播这一首，页面留在原处。比如正在听自己的歌单，搜到一首想听的歌，插播结束就接着原来的队列放。点封面会同时打开播放器。想连听整个列表，点「播放全部」或「连播」。
- 点歌曲右侧的队列图标设为「下一首播放」。随机播放或单曲循环时，手动指定的歌也会优先播放。
- 在自己的歌单里左滑曲目，点「移出歌单」。喜欢列表里是「取消喜欢」。可以撤销，已下载文件和其他歌单都会保留。

### 搜歌和连续播放

- 手机和电脑会自动核验屏幕附近的歌曲，同一时间最多查两首。点「只看可播」可以筛选结果。点歌时优先复用已经检查过的地址，找不到完整录音时，原曲继续播放。
- 电脑同步过来的歌曲可以在手机上独立匹配。新增 5SING、喜马拉雅的公开音频解析，部分目录返回的曲目编号会再向原平台核对。手机有 57 个搜索入口，其中 16 个能尝试获取音频，其余提供曲目信息。实际能播放的版本取决于平台、账号和网络。
- 安卓解码器回读相邻音频片段时会复用刚读过的数据，减少切歌时重复请求文件头的次数。
- 安卓可在「我的 → 设置 → 播放与下载」开启或关闭与其他应用同时播放。安卓和 Mac 收到录音开始通知时会暂停，录音结束后继续。期间手动暂停或换歌会取消自动恢复。iOS 按系统音频中断和恢复许可处理。

### 验证范围

Android 15 模拟器使用本地生成的测试信号验证歌单同步、连续解码和缓存后断网播放，覆盖 MP3、AAC、24 位 / 96 kHz FLAC 和 WAV。实际歌曲的播放权限取决于平台和账号。真机蜂窝网络尚未验证。要在自己的手机上复测，可以用独立测试包打开「我的 → 移动网络连播测试」。

[安装和 Mac 首次打开](https://github.com/FuerYang0624/Attune/blob/v4.3.5/README.md#安装与升级) · [手机端指南](https://github.com/FuerYang0624/Attune/blob/v4.3.5/mobile/MOBILE_GUIDE.md) · [桌面端指南](https://github.com/FuerYang0624/Attune/blob/v4.3.5/docs/GUIDE.md) · [使用声明](https://github.com/FuerYang0624/Attune/blob/v4.3.5/README.md#使用与权利声明)
