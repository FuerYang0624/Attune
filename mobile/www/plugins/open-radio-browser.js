/**
 * Lyra Official Example Plugin — Open Radio Browser
 * =================================================
 * 100% Legal Open-Data Community Internet Radio Directory (https://www.radio-browser.info/)
 * Demonstrates the standard MusicFree-compatible plugin interface supported by Lyra v2.0.0+.
 *
 * License: MIT
 */
const axios = require("axios");

const API_BASE = "https://de1.api.radio-browser.info/json";

function mapStation(st) {
  return {
    id: st.stationuuid || st.url_resolved || st.name,
    title: (st.name || "Open Radio").trim(),
    artist: [st.country || "Global", st.tags ? st.tags.split(",").slice(0, 2).join(" · ") : "Live Radio"]
      .filter(Boolean)
      .join(" · "),
    album: st.codec ? `LIVE · ${String(st.codec).toUpperCase()} ${st.bitrate || ""}kbps`.trim() : "Open Radio",
    artwork: st.favicon && /^https?:\/\//i.test(st.favicon) ? st.favicon : "",
    duration: 0,
    url: st.url_resolved || st.url || "",
  };
}

module.exports = {
  platform: "Open Radio",
  version: "1.0.0",
  author: "Lyra Open Source",
  description: "全球开源社区网络电台检索（Radio Browser Public API，完全合法示例插件）",

  async search(query, page = 1, type = "music") {
    if (type !== "music") return { isEnd: true, data: [] };
    const limit = 25;
    const offset = Math.max(0, (page - 1) * limit);
    const res = await axios.get(`${API_BASE}/stations/search`, {
      params: {
        name: query,
        hidebroken: true,
        order: "clickcount",
        reverse: true,
        limit,
        offset,
      },
      timeout: 8000,
    });
    const list = Array.isArray(res.data) ? res.data : [];
    const playable = list.filter((s) => s && (s.url_resolved || s.url));
    return {
      isEnd: playable.length < limit,
      data: playable.map(mapStation),
    };
  },

  async getMediaSource(musicItem) {
    if (!musicItem || !musicItem.url) return null;
    return { url: musicItem.url };
  },

  async getTopLists() {
    return [
      {
        title: "全球开放电台精选",
        data: [
          { id: "lofi", title: "Lo-Fi 专注学习", description: "全球高人气 Lo-Fi Beats 直播电台" },
          { id: "classical", title: "古典钢琴与交响", description: "无损感古典乐与器乐直播流" },
          { id: "jazz", title: "深夜爵士咖啡", description: "Smooth Jazz & Late Night Radio" },
          { id: "ambient", title: "白噪音与氛围", description: "深度冥想与纯净氛围音景" },
          { id: "pop", title: "全球流行热台", description: "世界各地热门公开广播电台" },
        ],
      },
    ];
  },

  async getTopListDetail(topListItem) {
    const tag = (topListItem && topListItem.id) || "lofi";
    const res = await axios.get(`${API_BASE}/stations/bytag/${encodeURIComponent(tag)}`, {
      params: {
        hidebroken: true,
        order: "votes",
        reverse: true,
        limit: 30,
      },
      timeout: 8000,
    });
    const list = Array.isArray(res.data) ? res.data : [];
    return {
      title: (topListItem && topListItem.title) || tag,
      musicList: list.filter((s) => s && (s.url_resolved || s.url)).map(mapStation),
    };
  },
};
