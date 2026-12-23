# Lyra 插件开发与订阅协议规范 / Plugin Specification (v2.0)

Lyra（天琴）从 `v2.0.0` 起全面转型为**纯净跨端音乐播放器外壳**：应用本身仅内置本地 Hi-Fi 曲库扫描、个人私有云（WebDAV / Subsonic / Navidrome）以及合法的开源社区网络电台，不内置任何商业音乐平台的抓取逻辑或接口。

用户可在 **「偏好设置 → 音源插件」**（桌面端与手机端完全一致）中，通过以下任意方式自行加载第三方或个人编写的插件：

1. **粘贴插件订阅链接 (`.json`)**：一键批量导入与刷新订阅源中的所有插件；
2. **粘贴单个插件脚本链接 (`.js`)** 或 **本地拖入 `.js` 文件**；
3. **跨端自动同步**：通过 GitHub Private Gist / WebDAV / Supabase 同步你的歌单、历史与**插件订阅列表**，在一台设备配好后，Mac、Windows、Linux 与 Android 手机一键同步生效。

---

## 1. 兼容协议 / Protocol Compatibility

Lyra 内置纯 JavaScript 沙箱插件运行时（`plugin_runtime.js`），**无需安装 Node.js**，在桌面端（WKWebView / Chromium）和手机端（Android WebView）均可直接运行符合 **MusicFree 插件协议** 的标准 CommonJS `.js` 插件。

### 内置 `require()` 模块 / Built-in Shims

| 模块名 | 说明 |
| :--- | :--- |
| `axios` | 完整 HTTP 客户端（桌面端经 SSRF 防护代理中继，手机端经 CapacitorHttp 原生请求，自动突破跨域限制） |
| `crypto-js` | 纯 JS 实现的 `MD5` / `SHA1` / `SHA256` / `HmacMD5` / `HmacSHA1` / `HmacSHA256` / `AES` (CBC/ECB + PKCS7) 及 `Utf8`/`Hex`/`Base64`/`Latin1` 编码 |
| `cheerio` | 基于浏览器原生 `DOMParser` 的轻量 DOM 选择器（`cheerio.load(html)`） |
| `qs` / `querystring` | URL 参数序列化与解析 |
| `he` | HTML 实体编解码 |
| `dayjs` | 日期时间格式化 |
| `big-integer` | 基于原生 `BigInt` 的大数运算（支持 `modPow`） |
| `buffer` / `Buffer` | `Buffer.from` / `Buffer.alloc` / `Buffer.concat` / `toString('hex'\|'base64'\|'utf8')` |
| `crypto` | `createHash` / `createHmac` / `randomBytes` |

---

## 2. 插件模块导出格式 / Plugin Module Interface

参考官方合法示例 [plugins/open-radio-browser.js](../plugins/open-radio-browser.js)：

```js
const axios = require("axios");

module.exports = {
  platform: "My Custom Source",   // 必填：插件显示名称
  version: "1.0.0",               // 选填：版本号
  author: "Your Name",            // 选填：作者
  description: "个人私有源或开放音频目录",

  // 1. 搜索曲目（选填）
  async search(query, page, type) {
    // type === "music"
    return {
      isEnd: true,
      data: [
        {
          id: "unique-id",
          title: "Track Title",
          artist: "Artist Name",
          album: "Album Name",
          artwork: "https://example.com/cover.jpg",
          duration: 215, // 秒
        },
      ],
    };
  },

  // 2. 解析可播放音频流地址（选填）
  async getMediaSource(musicItem, quality) {
    // quality: "low" | "standard" | "high" | "super"
    return {
      url: "https://example.com/stream.mp3",
      headers: { /* 可选自定义请求头 */ },
    };
  },

  // 3. 获取同步歌词（选填；不实现时 Lyra 自动回退开放 lrclib.net）
  async getLyric(musicItem) {
    return {
      rawLrc: "[00:00.00]Lyric line...",
      translation: "",
    };
  },

  // 4. 榜单列表与详情（选填）
  async getTopLists() {
    return [
      {
        title: "精选榜单",
        data: [{ id: "top1", title: "热门精选", coverImg: "" }],
      },
    ];
  },

  async getTopListDetail(topListItem, page) {
    return {
      title: topListItem.title,
      musicList: [/* 同 search.data 曲目结构 */],
    };
  },

  // 5. 导入歌单链接（选填）
  async importMusicSheet(urlOrId) {
    return [/* 曲目数组 */];
  },

  // 6. 曲目评论（可选扩展，用于沉浸模式漂浮气泡与右侧栏）
  async getComments(musicItem) {
    return {
      total: 1,
      comments: [{ user: "Listener", content: "Great track!", likes: 12 }],
    };
  },
};
```

---

## 3. 插件订阅源格式 / Subscription JSON Format

```json
{
  "name": "My Open Audio Plugins",
  "plugins": [
    {
      "name": "Open Radio",
      "url": "https://raw.githubusercontent.com/FuerYang0624/Lyra/main/plugins/open-radio-browser.js",
      "version": "1.0.0"
    }
  ]
}
```

---

## 4. 安全与合规声明 / Security & Compliance

- 桌面端代理接口 `POST /api/plugin/http` 仅用于绕过浏览器跨域限制，严格拦截本机回环 (`127.0.0.0/8`, `::1`) 与局域网私网段 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`)，防止 SSRF 攻击。
- 插件代码由用户自行选择、导入并在本地运行。请仅导入可信来源的合法音频插件，并遵守所在国家/地区的著作权法律法规。
