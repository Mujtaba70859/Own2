const fs = require("fs");
const path = require("path");

module.exports.config = {
	name: "tayyab",
	version: "1.0.0",
	hasPermssion: 0,
	credits: "Tayyab",
	description: "Says who the owner is (picture) when someone writes the owner's name",
	commandCategory: "no prefix",
	usages: "(automatic: just write Tayyab) | tayyab",
	cooldowns: 5
};

const TEXT = "My owner Tayyab 👑⚡";
const PICTURE = path.join(__dirname, "noprefix", "Tayyab.jpg");
const CHAT_COOLDOWN = 30 * 1000; // the name is answered at most once per 30 seconds in the same chat
const lastReply = new Map();     // threadID -> time of the last reply

// Tayyab / Tayyub / طیب as a whole word, any case, also "@Tayyab"
const NAME = /(?<![\p{L}\p{N}_])(?:tayyub|tayyab|ط[یي]ب)(?![\p{L}\p{N}_])/iu;
// NFKC turns fancy letters (𝙏𝙖𝙮𝙮𝙖𝙗) into normal ones; Urdu vowel marks and links are ignored
const hasName = (text) => NAME.test(String(text).normalize("NFKC").replace(/[\u064B-\u065F]/g, "").replace(/https?:\/\/\S+/gi, " "));

function reply(api, event) {
	const { threadID, messageID } = event;
	lastReply.set(String(threadID), Date.now());

	const send = (msg, callback) => {
		try {
			const sent = api.sendMessage(msg, threadID, callback, messageID);
			if (sent && typeof sent.catch == "function") sent.catch(callback);
		} catch (e) { callback(e); }
	};
	// the picture could not be sent: send the text alone (once)
	let textSent = false;
	const textOnly = (err) => {
		if (!err || textSent) return;
		textSent = true;
		send(TEXT, () => { });
	};

	if (!fs.existsSync(PICTURE)) return textOnly(new Error("picture not found"));
	const attachment = fs.createReadStream(PICTURE);
	attachment.on("error", textOnly);
	send({ body: TEXT, attachment }, textOnly);
}

module.exports.handleEvent = function ({ api, event }) {
	const { body, threadID, senderID } = event;
	if (!body || !hasName(body)) return;
	if (String(senderID) == String(api.getCurrentUserID())) return;
	// only the bot's own name ("Tayyab Ka Bot"): bot.js answers that
	if (body.trim().toLowerCase() == String(global.config.BOTNAME || "").trim().toLowerCase()) return;
	// "#tayyab" and other commands are answered by the command itself
	const prefix = (global.data.threadData.get(String(threadID)) || {}).PREFIX || global.config.PREFIX;
	if (prefix && body.startsWith(prefix)) return;
	// a reply to a bot message that a command is waiting for (e.g. a game answer): let that command answer
	if (event.messageReply && (global.client.handleReply || []).some(h => h.messageID == event.messageReply.messageID)) return;
	if (Date.now() - (lastReply.get(String(threadID)) || 0) < CHAT_COOLDOWN) return;
	reply(api, event);
};

module.exports.run = function ({ api, event }) {
	reply(api, event);
};
