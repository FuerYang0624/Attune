# Attune · 知音移动端指南 · v3.6.3

## 1. 连接电脑曲库

让设备处在同一可信网络中，保持电脑端运行。从「偏好设置 → 跨端同步」查看局域网地址，使用手机浏览器打开。源码用户可以在项目根目录运行 `python run.py --lan`。局域网服务仅适合可信网络，请勿映射到公网。

iPhone 和 iPad 可以通过 Safari 的分享菜单添加到主屏幕。Android 浏览器也可以创建主屏幕快捷方式。网页功能受浏览器和网络环境限制。下文的播放界面指独立手机应用。

## 2. Android 独立应用

从 [v3.6.3 发布页](https://github.com/FuerYang0624/Attune/releases/tag/v3.6.3) 的 **Assets** 下载 `Attune-Android.apk`，按系统提示安装。独立应用无需电脑配合即可使用。

播放页底部从左到右是「发现」「上一首」「播放 / 暂停」「下一首」「我的」。在「发现」或「我的」点底部曲名即可回到播放页。上一首按钮会直接切到前一曲。

使用手势时，请在播放页封面或空白处单指起滑。按钮与进度条保留点按和拖动操作。

| 播放页操作 | 作用 |
| --- | --- |
| 右滑 | 选择推荐播放模式 |
| 左滑 | 打开全屏歌词 |
| 上滑 / 下滑 | 下一首 / 上一首 |
| 点星光图标 | 选择背景场景和前景天气，分别调整强度 |
| 点封面区域的缩放按钮 | 切换大封面与小封面 |
| 全屏歌词页点星光图标 | 调整前景，退出歌词后继续显示背景场景 |

可选 **20 种背景场景**和 **6 种前景天气**。选「无场景」可以只看雨雪，选「无前景」可以单独显示场景。「全部关闭」会同时停用两层，下次启动仍保持关闭。

<p align="center">
  <img src="../docs/attune-player-android.png" width="32%" alt="新版播放页示例">
  <img src="../docs/attune-phone.png" width="32%" alt="手机播放页">
  <img src="../docs/attune-phone-weather.png" width="32%" alt="双层特效选择">
</p>

### 播放自检和悬浮歌词

- 「我的 → 设置 → 播放自检」会用本机静音样本检查解码和播放进度。测试期间听不到声音是正常的。自检通过后，如果只有在线曲目失败，请试同一首的其他可用音源。各平台能提供的版本会受网络、地区和曲库影响。
- 同一录音已下载到本机时优先读本机文件。弱网恢复失败时停留在当前曲目，用「重试」或「换源」继续。
- 点击「词」后按系统提示开启悬浮窗。在悬浮歌词上拖动可定位，轻点可调整行距、颜色和时间偏移。锁定后可通过边缘小锁或播放页上的锁解锁。
- 启动、恢复联网和回到前台时会检查更新。可以跳过当前版本，手动检查时仍可重新选择安装。

### 搜索与音乐时光机

<img src="../docs/attune-discover.png" width="36%" alt="发现页、年份和可滑动的唱片封面，封面为示意图">

在「发现」里，歌曲和歌单可以沿用同一搜索词，滑到结果底部时自动加载下一页，也可以手动点「加载更多」。添加歌单时可粘贴多条公开分享链接。

在「音乐时光机」的刻度上左右滑动切年，在下方封面区左右滑动浏览。完整的新年榜发布后会自动补入，离线时保留已存的曲目资料。内置 1998 至 2025 年的 [Hit FM 年榜](https://www.hitoradio.com/newweb/chart_2.php?ch_year=2004)，每年 100 首。年份指上榜年。点「年榜 100」选年份，按歌名、歌手或名次搜索，点任意一首从这里开始听，也可以点「播放全年」。

「原榜」按名次播放，「综合」错开重复歌手，「我的偏好」参考本机收藏与最近播放。数字始终表示原名次。「换一批」只移动封面列表。「此刻热听」和「灵魂热评」每半小时更新，离开发现页后暂停。热评下方的爱心动效只记录在本机，不会发到原平台。

### 查看播放音质

点播放页的音质按钮，查看当前音频格式、可用参数和在线优先档位。码率前的「约」表示估算。播放器从音频头确认无损编码和参数，达到 **24 bit 和 48 kHz** 才显示 Hi-Res。显示「待确认」时，无法仅凭文件大小或扩展名判断音质。切换时找不到目标版本会保留当前音频。本地文件按原音质播放。

汽水音乐支持导入公开歌单，播放取决于其他可用音源的匹配结果。

### 设置外观和壁纸

「我的 → 设置 → 主题与壁纸」提供 **12 种配色**和「轻透」「柔雾」「静读」**3 种玻璃质感**。默认图标为「雨过天青」，在「应用内图标」里另有 19 款可选。切换只影响应用内标识，手机桌面图标保持不变。

进入「我的 → 设置 → 主题与壁纸 → 高清壁纸」，输入中文或英文，可按图源选择 Wallhaven、必应、Core Builds、KDE Plasma 或开放图库。选「竖屏」可快速找到手机壁纸。预览时左右滑动切图，点心形收藏，或将原图保存到设备。在线找图会将关键词发送给所选图源，部分专名会通过 Wikidata 查询英文名。使用前请查看作品来源和授权。设置应用壁纸只改变知音的背景。

### 本地调试

在项目根目录执行以下命令。需要 Node.js、JDK 和 Android SDK。已有 `mobile/android` 目录时跳过 `npx cap add android`。

```bash
python3 scripts/sync_gallery.py
cd mobile
npm install
npx cap add android
npm run build:android
```

此命令构建 Capacitor 调试包。发布包还会注入原生插件、配置权限及签名，步骤见[构建工作流](../.github/workflows/release.yml)。

## 3. iOS Xcode 侧载（个人免费 Apple ID 可用）
```bash
cd mobile
npm install
npx cap add ios
npx cap sync ios
npx cap open ios   # 在 Xcode 中连接 iPhone 选择自己的 Apple ID 直接运行安装
```

## 4. 可选：Supabase 云同步建表 SQL
若希望使用自己的免费 Supabase 账号登录同步，在 Supabase SQL Editor 执行一次：
```sql
create table if not exists public.attune_sync (
  user_id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);
alter table public.attune_sync enable row level security;
create policy "Users manage own sync" on public.attune_sync
  for all using (auth.uid()::text = user_id) with check (auth.uid()::text = user_id);
```
