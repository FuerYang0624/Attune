/**
 * Lyra Official Open Plugin — Audius Open Music
 * ==============================================
 * 100% Legal Public Developer API (https://docs.audius.org/)
 * Millions of independent tracks (Electronic, Lo-Fi, Hip-Hop, Ambient, Indie, Pop)
 * with high-resolution artwork, trending charts, search, and full-length streaming.
 *
 * License: MIT
 */
const axios = require("axios");

const API_BASE = "https://api.audius.co/v1";
const APP_NAME = "LyraOpenPlayer";

function mapTrack(t) {
  const art = t.artwork || {};
  const cover = art["480x480"] || art["1000x1000"] || art["150x150"] || "";
  return {
    id: String(t.id || ""),
    title: String(t.title || "Untitled").trim(),
    artist: String((t.user && (t.user.name || t.user.handle)) || "Independent Artist").trim(),
    album: String(t.genre || t.mood || "Audius").trim(),
    artwork: cover,
    duration: Number(t.duration || 0),
    url: `${API_BASE}/tracks/${encodeURIComponent(t.id)}/stream?app_name=${APP_NAME}`,
  };
}

module.exports = {
  platform: "Audius 开放音乐",
  version: "1.0.0",
  author: "Lyra Open Source",
  description: "全球独立音乐开放流媒体（Audius Public API · 支持搜索、热门榜与完整播放）",

  async search(query, page = 1, type = "music") {
    if (type !== "music") return { isEnd: true, data: [] };
    const limit = 25;
    const offset = Math.max(0, (page - 1) * limit);
    const res = await axios.get(`${API_BASE}/tracks/search`, {
      params: { query, app_name: APP_NAME, limit, offset },
      timeout: 9000,
    });
    const list = (res.data && Array.isArray(res.data.data)) ? res.data.data : [];
    return {
      isEnd: list.length < limit,
      data: list.filter((x) => x && x.id && x.is_streamable !== false).map(mapTrack),
    };
  },

  async getMediaSource(musicItem) {
    if (!musicItem || !musicItem.id) return null;
    return {
      url: `${API_BASE}/tracks/${encodeURIComponent(musicItem.id)}/stream?app_name=${APP_NAME}`,
    };
  },

  async getTopLists() {
    return [
      {
        title: "Audius 全球独立热门",
        data: [
          { id: "", title: "Audius 全球总榜", description: "全球独立音乐人实时热播榜" },
          { id: "Electronic", title: "电子与合成器", description: "Electronic Trending" },
          { id: "Lo-Fi", title: "Lo-Fi 轻节拍", description: "专注与放松 Lo-Fi 精选" },
          { id: "Ambient", title: "氛围与纯音乐", description: "Ambient & Instrumental" },
          { id: "Pop", title: "独立流行", description: "Indie Pop Trending" },
          { id: "Classical", title: "器乐与古典", description: "Classical & Acoustic" },
        ],
      },
    ];
  },

  async getTopListDetail(topListItem) {
    const genre = (topListItem && topListItem.id) || "";
    const params = { app_name: APP_NAME, time: "week", limit: 30 };
    if (genre) params.genre = genre;
    const res = await axios.get(`${API_BASE}/tracks/trending`, { params, timeout: 9000 });
    const list = (res.data && Array.isArray(res.data.data)) ? res.data.data : [];
    return {
      title: (topListItem && topListItem.title) || "Audius 热门榜",
      musicList: list.filter((x) => x && x.id && x.is_streamable !== false).map(mapTrack),
    };
  },
};
