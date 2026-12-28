# 知音 · iPhone 和 iPad

[下载 Xcode 工程](https://github.com/FuerYang0624/Attune/releases/download/v4.3.6/Attune-iOS-Xcode.zip)　·　[下载未签名 IPA](https://github.com/FuerYang0624/Attune/releases/download/v4.3.6/Attune-iOS-Unsigned.ipa)　·　[版本说明与校验值](https://github.com/FuerYang0624/Attune/releases/tag/v4.3.6)

**第一次装，选 Xcode 工程。** 需要一台装有 Xcode 15 或更新版本的 Mac，设备系统为 iOS 或 iPadOS 15.4 及以上。使用支持你设备系统版本的 Xcode。工程已带齐手机页面和 Capacitor 运行库。

IPA 留给能自行签名的开发者。GitHub 发布的 IPA 尚未签名，点开无法安装。当前没有 App Store 或 TestFlight 下载链接。

## 在自己的设备上安装

1. 在 Mac 上解压 `Attune-iOS-Xcode.zip`，打开里面的 `App.xcodeproj`。在 Xcode 设置的 Accounts 里登录自己的 Apple 账号。
2. 左侧选蓝色的 App 工程，在 TARGETS 里选 App。进入 Signing & Capabilities，勾选 Automatically manage signing，Team 选自己的团队。个人测试可以用 Personal Team。
3. 如果提示标识已占用，把 Bundle Identifier 改成自己的唯一标识，例如 `com.yourname.attune`，把 yourname 换成自己的名字和一串数字。记下这个标识。
4. 连接 iPhone 或 iPad，在设备上信任这台 Mac。Xcode 顶栏选中这台设备，按 ⌘R。系统如提示开发者模式，按设备指引开启后再运行。

装好后可断开 Mac。只有从电脑同步或接力播放时才需要连接电脑。个人签名到期时，用原来的 Team 和 Bundle Identifier 重新运行。**升级时也保持这两项不变，不要先卸载旧版。**

[Apple 账号和个人团队](https://developer.apple.com/help/account/basics/about-your-developer-account)　·　[Apple 的设备运行说明](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices)

## 打开之后

- 「我的 → 本地 → 从『文件』导入」支持多选。也可以在「文件」里把音频放入「我的 iPhone → 知音 → Music」。导入时会复制文件，原件保留。回到「本地」即可更新列表。
- 支持保存的在线音频也会收进「本地」。播放时自动预读的文件只供临时续播，系统可能清理，出门前要长期保留的音频请单独保存。
- 播放页左滑看歌词，右滑看评论。在「发现」横滑切换推荐、歌曲和歌单。

- 在「发现」搜歌。点歌名只插播这一首，点封面才打开播放页。点右侧队列图标可设为下一首。
- 在「我的」打开歌单。左滑移出歌曲或取消喜欢，误操作可以撤销。
- 同步时让电脑和手机连接同一局域网。电脑打开「多端同步 → 配对电脑」，手机点「我的 → 同步电脑」。允许本地网络访问，扫码或输入短码。同步后可以关闭电脑。
- 在「我的 → 设置 → 更新与关于」查看版本。有更新时回到这份安装说明，下载新版工程并覆盖运行。

## 出门前检查缓存

播放一首歌，进入「我的 → 设置 → 网络与自检」，展开「网络自检」查看「整曲缓存与预读」。iOS 会尝试完整缓存当前曲和后面最多五首，遇到不允许缓存的服务、长度不明、低数据模式或空间不足时，部分歌曲仍需联网。在缓存信息里确认已完成的首数后再断网。退出进程后请使用「本地」里保存的文件。

电脑同步的是曲目信息。只在电脑硬盘上的音频需要另行导入，在线录音受账号、地区和服务可用性影响。应用不会把电脑的登录凭据或本地文件路径当作手机播放地址。
