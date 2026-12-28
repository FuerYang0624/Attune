# 知音 · iPhone 和 iPad

支持 iOS / iPadOS 15.4 及以上。完整应用装好就能独立使用。GitHub 上的 IPA 未签名，直接点文件无法安装。

## 用免费 Apple 账号安装

**已装 SideStore 或 AltStore Classic**　复制下面的地址，在工具里打开「Sources → ＋」，粘贴并添加。找到「知音 · Attune」里的「知音」，确认安装。

~~~text
https://raw.githubusercontent.com/FuerYang0624/Attune/main/ios.json
~~~

在电脑上看这页，也可以用装有 SideStore 的手机相机扫描下面的码，确认添加安装源。如果相机没有识别，改用上面的地址。

<img src="ios-source.png" width="184" height="184" alt="用 SideStore 添加知音安装源">

**还没装工具**　跟着 [SideStore 准备工作](https://docs.sidestore.io/docs/installation/prerequisites)和[安装步骤](https://docs.sidestore.io/docs/installation/install)操作一次。准备一台 Windows、Mac 或 Linux 电脑、一根数据线、Wi‑Fi 和自己的 Apple 账号。完成后回到这里添加安装源。

- **安装和续签**　SideStore 使用本机 VPN 与设备通信。操作时连接 Wi‑Fi 并启用该配置，听歌时知音不用它。免费签名有效期 [7 天](https://developer.apple.com/cn/help/account/basics/about-your-developer-account/)，请在到期前打开 SideStore 检查剩余天数，必要时点「Refresh All」。配对失效时可能需要[重新连接电脑](https://docs.sidestore.io/docs/advanced/pairing-file)。
- **更新知音**　到原安装工具里更新，保留原账号和应用数据。用 [AltStore Classic](https://faq.altstore.io/altstore-classic/your-altstore) 的用户还需要能连接运行 AltServer 的电脑。
- **安装包**　安装源只指向本项目的 [GitHub 正式版](https://github.com/FuerYang0624/Attune/releases/latest)。核对名称和来源，不要把 Apple 密码、验证码或设备配对文件发送给任何人。

<details>
<summary>已有 Mac，想用 Xcode 安装</summary>

[下载 Xcode 工程](https://github.com/FuerYang0624/Attune/releases/latest/download/Attune-iOS-Xcode.zip)　·　[下载未签名 IPA](https://github.com/FuerYang0624/Attune/releases/latest/download/Attune-iOS-Unsigned.ipa)

使用支持你设备系统版本的 Xcode 15 或更新版本。工程已带齐手机页面和 Capacitor 运行库。

1. 在 Mac 上解压 `Attune-iOS-Xcode.zip`，打开里面的 `App.xcodeproj`。在 Xcode 设置的 Accounts 里登录自己的 Apple 账号。
2. 左侧选蓝色的 App 工程，在 TARGETS 里选 App。进入 Signing & Capabilities，勾选 Automatically manage signing，Team 选自己的团队。个人测试可以用 Personal Team。
3. 如果提示标识已占用，把 Bundle Identifier 改成自己的唯一标识，例如 `com.yourname.attune`，把 yourname 换成自己的名字和一串数字。记下这个标识。
4. 连接 iPhone 或 iPad，在设备上信任这台 Mac。Xcode 顶栏选中这台设备，按 ⌘R。系统如提示开发者模式，按设备指引开启后再运行。

装好后可断开 Mac。只有从电脑同步或接力播放时才需要连接电脑。个人签名到期时，用原来的 Team 和 Bundle Identifier 重新运行。**升级时也保持这两项不变，不要先卸载旧版。**

[Apple 账号和个人团队](https://developer.apple.com/help/account/basics/about-your-developer-account)　·　[Apple 的设备运行说明](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices)

</details>

## 打开之后

- 「我的 → 本地 → 从『文件』导入」支持多选。也可以在「文件」里把音频放入「我的 iPhone → 知音 → Music」。导入时会复制文件，原件保留。回到「本地」即可更新列表。
- 支持保存的在线音频也会收进「本地」。播放时自动预读的文件只供临时续播，系统可能清理，出门前要长期保留的音频请单独保存。
- 播放页左滑看歌词，右滑看评论。在「发现」横滑切换推荐、歌曲和歌单。
- 在「发现」搜歌。点歌名只插播这一首，点封面才打开播放页。点右侧队列图标可设为下一首。
- 在「我的」打开歌单。左滑移出歌曲或取消喜欢，误操作可以撤销。
- 同步时让电脑和手机连接同一局域网。电脑打开「多端同步 → 配对电脑」，手机点「我的 → 同步电脑」。允许本地网络访问，扫码或输入短码。同步后可以关闭电脑。
- 在「我的 → 设置 → 更新与关于」查看版本。用 SideStore 或 AltStore Classic 安装的用户，在原工具里更新。用 Xcode 安装的用户保持原签名信息覆盖运行。

## 出门前检查缓存

播放一首歌，进入「我的 → 设置 → 网络与自检」，展开「网络自检」查看「整曲缓存与预读」。iOS 会尝试完整缓存当前曲和后面最多五首，遇到不允许缓存的服务、长度不明、低数据模式或空间不足时，部分歌曲仍需联网。在缓存信息里确认已完成的首数后再断网。退出进程后请使用「本地」里保存的文件。

电脑同步的是曲目信息。只在电脑硬盘上的音频需要另行导入，在线录音受账号、地区和服务可用性影响。应用不会把电脑的登录凭据或本地文件路径当作手机播放地址。
