const fs = require("fs");
module.exports.config = {
	name: "wednesday",
	version: "1.0.2",
	hasPermssion: 0,
	credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
	description: "hihihihi",
	commandCategory: "no prefix",
	usages: "wednesday",
	cooldowns: 5,
};

function sendWednesday(api, event) {
	const { threadID, messageID } = event;
	const file = __dirname + "/noprefix/wednesday.mp4";
	const msg = { body: "Wednesday 🧛🏻‍♀️" };
	if (fs.existsSync(file)) msg.attachment = fs.createReadStream(file);
	api.sendMessage(msg, threadID, messageID);
	api.setMessageReaction("🧛🏻‍♀️", messageID, () => {}, true);
}

// Bina prefix: "wednesday" se shuru hone wala message (kisi bhi case mein)
module.exports.handleEvent = function ({ api, event }) {
	const body = (event.body || "").trim().toLowerCase();
	if (body.startsWith("wednesday")) sendWednesday(api, event);
};

// Prefix ke saath: #wednesday
module.exports.run = function ({ api, event }) {
	sendWednesday(api, event);
};
