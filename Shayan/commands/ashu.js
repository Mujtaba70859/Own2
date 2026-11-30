module.exports.config = {
  name: "ashu",
  version: "1.0.0",
  hasPermssion: 0,
  credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
  description: "When someone writes Ashu, the bot sends Ashu's picture",
  commandCategory: "no prefix",
  usages: "ashu (works without the prefix too)",
  cooldowns: 5
};

const fs = require("fs");
const path = require("path");
const PIC = path.join(__dirname, "noprefix", "ashu.jpg");
const CAPTION = "Cute girl Ashu 🤍";
const GAP_MS = 60 * 1000;          // at most once a minute per chat (no flooding if people keep saying it)
const lastSent = new Map();        // threadID -> time

function send(api, event) {
  const now = Date.now(), t = String(event.threadID);
  if (now - (lastSent.get(t) || 0) < GAP_MS) return;
  lastSent.set(t, now);
  return api.sendMessage({ body: CAPTION, attachment: fs.createReadStream(PIC) }, event.threadID, event.messageID);
}

// "ashu" / "Ashu" anywhere in a message, as its own word (not inside other words like "Ashura")
module.exports.handleEvent = function ({ api, event }) {
  const text = String(event.body || "");
  if (!text || String(event.senderID) == String(api.getCurrentUserID())) return;
  if (text.startsWith(global.config.PREFIX)) return;   // "#ashu" is handled by run()
  if (/(^|[^\p{L}\p{N}])ashu([^\p{L}\p{N}]|$)/iu.test(text)) return send(api, event);
};

module.exports.run = function ({ api, event }) {
  lastSent.delete(String(event.threadID));            // the command itself always answers
  return send(api, event);
};
