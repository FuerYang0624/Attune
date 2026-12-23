/**
 * Lyra Official Open Plugin — Internet Archive Audio
 * ==================================================
 * 100% Legal Public-Domain & Open-License Audio Archive (https://archive.org/)
 * Classical piano, symphonies, vintage jazz, ambient soundscapes & Creative Commons music.
 *
 * License: MIT
 */
const axios = require("axios");

function mapDoc(d) {
  const id = String(d.identifier || "").trim();
  const creator = Array.isArray(d.creator) ? d.creator.join(", ") : String(d.creator || "Internet Archive");
  return {
    id,
    title: String(d.title || id).trim(),
    artist: creator.trim() || "Public Domain",
    album: "Internet Archive",
    artwork: `https://archive.org/services/img/${encodeURIComponent(id)}`,
    duration: 0,
  };
}

async function searchArchive(rawQuery, page = 1, rows = 20) {
  const q = `mediatype:audio AND format:("VBR MP3" OR "MP3" OR "Flac") AND (${rawQuery})`;
  const res = await axios.get("https://archive.org/advancedsearch.php", {
    params: {
      q,
      "fl[]": ["identifier", "title", "creator"],
      "sort[]": "downloads desc",
      rows,
      page,
      output: "json",
    },
    timeout: 9000,
  });
  const docs = (res.data && res.data.response && Array.isArray(res.data.response.docs))
    ? res.data.response.docs
    : [];
  return docs.filter((d) => d && d.identifier).map(mapDoc);
}

module.exports = {
  platform: "互联网档案馆",
  version: "1.0.0",
  author: "Lyra Open Source",
  description: "Internet Archive 公版与开源音频库（古典钢琴、交响乐、爵士与 CC 音乐）",

  async search(query, page = 1, type = "music") {
    if (type !== "music") return { isEnd: true, data: [] };
    const safeQ = String(query || "").replace(/[()"]/g, " ").trim();
    if (!safeQ) return { isEnd: true, data: [] };
    const data = await searchArchive(safeQ, page, 20);
    return { isEnd: data.length < 20, data };
  },

  async getMediaSource(musicItem, quality) {
    if (!musicItem || !musicItem.id) return null;
    const id = String(musicItem.id);
    const meta = await axios.get(`https://archive.org/metadata/${encodeURIComponent(id)}`, { timeout: 9000 });
    const files = (meta.data && Array.isArray(meta.data.files)) ? meta.data.files : [];
    const wantFlac = quality === "super";
    const audioFiles = files.filter((f) => f && typeof f.name === "string" && /\.(mp3|flac|ogg|m4a)$/i.test(f.name));
    if (!audioFiles.length) return null;
    const pick = (wantFlac && audioFiles.find((f) => /\.flac$/i.test(f.name)))
      || audioFiles.find((f) => /\.mp3$/i.test(f.name))
      || audioFiles[0];
    return {
      url: `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(pick.name).replace(/%2F/g, "/")}`,
    };
  },

  async getTopLists() {
    return [
      {
        title: "Internet Archive 公版经典",
        data: [
          { id: "piano classical", title: "古典钢琴名曲" },
          { id: "symphony orchestra", title: "交响乐团现场" },
          { id: "jazz vintage", title: "复古爵士录音" },
          { id: "ambient meditation", title: "冥想与自然音景" },
        ],
      },
    ];
  },

  async getTopListDetail(topListItem) {
    const q = (topListItem && topListItem.id) || "piano classical";
    const musicList = await searchArchive(q, 1, 24);
    return {
      title: (topListItem && topListItem.title) || "公版经典",
      musicList,
    };
  },
};
