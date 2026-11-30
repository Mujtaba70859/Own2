module.exports.config = {
    name: "igautodownload",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "Shayan BuTt",
    description: "Send an Instagram reel/video link in the chat and the bot sends the video",
    commandCategory: "utility",
    usages: "(automatic: just send an Instagram reel/post link)",
    cooldowns: 5
};

// Same downloader as #fbautodownload (yt-dlp). Instagram often needs a login for some posts.
const LINK = /https?:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p|tv|share)\/\S+/i;

module.exports.handleEvent = function ({ api, event }) {
    if (!event.body || String(event.senderID) == String(api.getCurrentUserID())) return;
    const m = String(event.body).match(LINK);
    if (m) return require("./fbautodownload.js").sendVideo(api, event, m[0], "Instagram");
};

module.exports.run = function ({ api, event }) {
    return api.sendMessage("Just send an Instagram reel or post link in the chat, and I'll send the video.", event.threadID, event.messageID);
};
