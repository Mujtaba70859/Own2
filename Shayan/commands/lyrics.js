module.exports.config = {
  name: "lyrics",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
  description: "Get the lyrics of a song",
  commandCategory: "music",
  usages: "[song name] (optionally: song - singer)",
  cooldowns: 5
};

// Lyrics from lrclib.net (free, no key). The old website this command used is gone.
module.exports.run = async function ({ api, event, args }) {
  const { threadID, messageID } = event;
  const q = (args || []).join(" ").trim();
  if (!q) return api.sendMessage(`Write a song name, e.g. ${global.config.PREFIX}lyrics tum hi ho`, threadID, messageID);
  api.setMessageReaction("⌛", messageID, () => { }, true);
  try {
    const res = await require("axios").get("https://lrclib.net/api/search", { params: { q: q.replace(/\s+-\s+/, " ") }, timeout: 20000, headers: { "User-Agent": "shayan-bot (Messenger bot)" } });
    const hit = (res.data || []).find(h => h.plainLyrics && h.plainLyrics.trim());
    if (!hit) {
      api.setMessageReaction("❌", messageID, () => { }, true);
      return api.sendMessage(`😕 No lyrics found for "${q}". Try the exact song name, maybe with the singer: ${global.config.PREFIX}lyrics song - singer`, threadID, messageID);
    }
    api.setMessageReaction("✅", messageID, () => { }, true);
    const lyrics = hit.plainLyrics.trim();
    const body = `🎵 ${hit.trackName}\n🎤 ${hit.artistName}${hit.albumName ? `\n💿 ${hit.albumName}` : ""}\n\n${lyrics.length > 6000 ? lyrics.slice(0, 6000) + "\n..." : lyrics}`;
    return api.sendMessage(body, threadID, messageID);
  } catch (e) {
    console.log(`[ lyrics ] ${e.message}`);
    api.setMessageReaction("❌", messageID, () => { }, true);
    return api.sendMessage("Couldn't get the lyrics right now, please try again in a little while.", threadID, messageID);
  }
};
