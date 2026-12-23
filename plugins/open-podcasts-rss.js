/**
 * Lyra Official Open Plugin — Open Podcasts (Public RSS)
 * ======================================================
 * 100% Legal Public Podcast Directory & RSS Audio Enclosure Player.
 * Uses Apple's official public iTunes Podcast Search API to locate open RSS feeds
 * and plays public <enclosure> audio episodes directly.
 *
 * License: MIT
 */
const axios = require("axios");
const he = require("he");

function parseDurationToSec(raw) {
  const s = String(raw || "").trim();
  if (!s) return 0;
  if (/^\d+$/.test(s)) return Number(s);
  const parts = s.split(":").map((x) => Number(x));
  if (parts.some((x) => Number.isNaN(x))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))</${tag}>`, "i");
  const m = block.match(re);
  return he.decode(String((m && (m[1] || m[2])) || "").trim());
}

function parseRssEpisodes(xmlText, showTitle, showArt, limit = 12) {
  const items = [];
  const matches = String(xmlText || "").match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const blk of matches) {
    if (items.length >= limit) break;
    const enc = blk.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
    if (!enc || !/^https?:\/\//i.test(enc[1])) continue;
    const epTitle = extractTag(blk, "title") || showTitle;
    const dur = parseDurationToSec(extractTag(blk, "itunes:duration"));
    const epArtM = blk.match(/<itunes:image[^>]+href=["']([^"']+)["']/i);
    const url = he.decode(enc[1]);
    items.push({
      id: `${showTitle}:${items.length}:${url.slice(-24)}`,
      title: epTitle,
      artist: showTitle,
      album: "公开播客 RSS",
      artwork: (epArtM && epArtM[1]) || showArt || "",
      duration: dur,
      url,
    });
  }
  return items;
}

async function fetchShowsAsTracks(term, maxShows = 3, perShow = 8) {
  const res = await axios.get("https://itunes.apple.com/search", {
    params: { media: "podcast", term, limit: maxShows + 2 },
    timeout: 8000,
  });
  const shows = (res.data && Array.isArray(res.data.results)) ? res.data.results : [];
  const valid = shows.filter((s) => s && s.feedUrl && /^https?:\/\//i.test(s.feedUrl)).slice(0, maxShows);
  const results = [];
  await Promise.all(
    valid.map(async (show) => {
      try {
        const xmlRes = await axios.get(show.feedUrl, { responseType: "text", timeout: 7000 });
        const eps = parseRssEpisodes(
          xmlRes.data,
          show.collectionName || show.trackName || "Podcast",
          show.artworkUrl600 || show.artworkUrl100 || "",
          perShow
        );
        results.push(...eps);
      } catch (_) {}
    })
  );
  return results;
}

module.exports = {
  platform: "公开播客 RSS",
  version: "1.0.0",
  author: "Lyra Open Source",
  description: "全球中英文公开播客与音乐电台节目（Public Podcast RSS · 完全合法）",

  async search(query, page = 1, type = "music") {
    if (type !== "music" || page > 1) return { isEnd: true, data: [] };
    const data = await fetchShowsAsTracks(query, 3, 8);
    return { isEnd: true, data };
  },

  async getMediaSource(musicItem) {
    if (!musicItem || !musicItem.url) return null;
    return { url: musicItem.url };
  },

  async getTopLists() {
    return [
      {
        title: "精选公开播客电台",
        data: [
          { id: "华语音乐 电台", title: "华语音乐电台" },
          { id: "古典音乐 钢琴", title: "古典与钢琴赏析" },
          { id: "助眠 白噪音 轻音乐", title: "深夜助眠与轻音乐" },
          { id: "科技 人文 播客", title: "中文人文科技播客" },
        ],
      },
    ];
  },

  async getTopListDetail(topListItem) {
    const term = (topListItem && topListItem.id) || "华语音乐 电台";
    const musicList = await fetchShowsAsTracks(term, 3, 8);
    return {
      title: (topListItem && topListItem.title) || "公开播客",
      musicList,
    };
  },
};
