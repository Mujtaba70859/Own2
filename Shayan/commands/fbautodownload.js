module.exports.config = {
    name: "fbautodownload",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "Shayan BuTt",
    description: "Send a Facebook video link in the chat and the bot sends the video",
    commandCategory: "utility",
    usages: "(automatic: just send a Facebook video/reel link)",
    cooldowns: 5
};

// Downloads with yt-dlp (utils/ytdlp.js), the same tool #music and #video use.
const LINK = /https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com\/(?:share\/(?:v|r)\/|reel\/|watch\/?\?v=|[^\s/]+\/videos\/|video\.php\?v=)|fb\.watch\/)\S+/i;

async function sendVideo(api, event, url, site) {
    const fs = require("fs"), path = require("path");
    api.setMessageReaction("⌛", event.messageID, () => { }, true);
    let file;
    try {
        file = await require("../../utils/ytdlp.js").downloadLink(url, path.join(__dirname, "cache"));
        api.setMessageReaction("✅", event.messageID, () => { }, true);
        return api.sendMessage({ body: `🎬 Here is the ${site} video:`, attachment: fs.createReadStream(file) }, event.threadID, () => { try { fs.unlinkSync(file); } catch (e) { } }, event.messageID);
    } catch (e) {
        if (file) try { fs.unlinkSync(file); } catch (err) { }
        api.setMessageReaction("❌", event.messageID, () => { }, true);
        return api.sendMessage(`❌ ${e.message}`, event.threadID, event.messageID);
    }
}
module.exports.sendVideo = sendVideo;

module.exports.handleEvent = function ({ api, event }) {
    if (!event.body || String(event.senderID) == String(api.getCurrentUserID())) return;
    const m = String(event.body).match(LINK);
    if (m) return sendVideo(api, event, m[0], "Facebook");
};

module.exports.run = function ({ api, event }) {
    return api.sendMessage("Just send a Facebook video or reel link in the chat, and I'll send the video.", event.threadID, event.messageID);
};
