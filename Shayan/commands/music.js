const fetch = require("node-fetch");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const ytSearch = require("yt-search");
const { downloadYouTube, downloadSoundCloud } = require("../../utils/ytdlp.js");

const RETRY_WAIT = 10 * 1000; // pause before the second YouTube try

// Search YouTube: official YouTube Data API first (key from config.json), yt-search as backup.
async function searchYouTube(query, moduleName) {
  const conf = (global.configModule && global.configModule[moduleName]) || {};
  const key = process.env.YOUTUBE_API_KEY || conf.YOUTUBE_API;
  if (key) {
    try {
      const { data } = await axios.get("https://www.googleapis.com/youtube/v3/search", {
        params: { part: "snippet", type: "video", maxResults: 5, q: query, key },
        timeout: 15000,
      });
      const item = (data.items || []).find((it) => it.id && it.id.videoId);
      if (item) {
        const title = item.snippet.title
          .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
          .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
        return { videoId: item.id.videoId, title };
      }
    } catch (e) {
      const reason = e.response && e.response.data && e.response.data.error && e.response.data.error.message;
      console.log(`[ ${moduleName} ] YouTube API search failed (${reason || e.message}), using yt-search instead`);
    }
  }
  const searchResults = await ytSearch(query);
  if (!searchResults || !searchResults.videos.length) return null;
  return { videoId: searchResults.videos[0].videoId, title: searchResults.videos[0].title };
}

module.exports = {
  config: {
    name: "music",
    version: "1.1.0",
    hasPermssion: 0,
    credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
    description: "Download a song from YouTube (SoundCloud is the backup when YouTube fails)",
    commandCategory: "Media",
    usages: "[songName] [type]",
    cooldowns: 5,
    dependencies: {
      "node-fetch": "",
      "yt-search": "",
    },
    envConfig: {
      // Set in config.json -> "music": { "YOUTUBE_API": "..." } or YOUTUBE_API_KEY env variable
      YOUTUBE_API: "",
    },
  },

  run: async function ({ api, event, args }) {
    let songName, type;

    if (
      args.length > 1 &&
      (args[args.length - 1] === "audio" || args[args.length - 1] === "video")
    ) {
      type = args.pop();
      songName = args.join(" ");
    } else {
      songName = args.join(" ");
      type = "audio";
    }

    const processingMessage = await api.sendMessage(
      "✅ Processing your request. Please wait...",
      event.threadID,
      null,
      event.messageID
    );

    let downloadPath = null;
    try {
      if (!songName) throw new Error("Please enter a song name.");

      api.setMessageReaction("⌛", event.messageID, () => {}, true);

      const cacheDir = path.join(__dirname, "cache");
      let topResult = null, title, source = "YouTube";
      const fromYouTube = async () => {
        // Search for the song on YouTube (once)
        if (!topResult) topResult = await searchYouTube(songName, module.exports.config.name);
        if (!topResult) throw new Error("No results found for your search query.");
        // Download with yt-dlp (audio: m4a, video: mp4)
        downloadPath = await downloadYouTube(topResult.videoId, type, cacheDir);
        title = topResult.title;
      };
      // Order for songs: YouTube -> SoundCloud -> YouTube once more
      try {
        await fromYouTube();
      } catch (ytError) {
        // YouTube didn't work: take the song from SoundCloud (audio only; a too long song stays too long)
        if (type !== "audio" || ytError.tooBig) throw ytError;
        console.log(`[ music ] YouTube failed (${ytError.message}), trying SoundCloud`);
        // a pasted link can't be searched on SoundCloud: use the video's title instead
        const isLink = /^https?:\/\//i.test(songName);
        const query = isLink ? (topResult && topResult.title) : songName;
        try {
          if (!query) throw new Error("no song name to search for");
          const sc = await downloadSoundCloud(query, cacheDir);
          downloadPath = sc.file;
          title = sc.title;
          source = "SoundCloud";
        } catch (scError) {
          // not on SoundCloud: YouTube's blocks are often short, so try it one more time
          console.log(`[ music ] SoundCloud failed too (${scError.message}), trying YouTube again`);
          await new Promise((r) => setTimeout(r, RETRY_WAIT));
          await fromYouTube();
        }
      }

      api.setMessageReaction("✅", event.messageID, () => {}, true);

      // Send the downloaded file to the user
      const sentPath = downloadPath;
      await api.sendMessage(
        {
          attachment: fs.createReadStream(sentPath),
          body: `🖤 Title: ${title}\n🎵 From: ${source}\n\n Here is your ${
            type === "audio" ? "audio" : "video"
          } 🎧:`,
        },
        event.threadID,
        () => {
          try { fs.unlinkSync(sentPath); } catch (e) {} // Cleanup after sending
          if (processingMessage) api.unsendMessage(processingMessage.messageID);
        },
        event.messageID
      );
    } catch (error) {
      console.error(`Failed to download and send song: ${error.message}`);
      if (downloadPath) try { fs.unlinkSync(downloadPath); } catch (e) {}
      api.setMessageReaction("❌", event.messageID, () => {}, true);
      if (processingMessage) api.unsendMessage(processingMessage.messageID);
      api.sendMessage(
        `Failed to download song: ${error.message}`,
        event.threadID,
        event.messageID
      );
    }
  },
};
