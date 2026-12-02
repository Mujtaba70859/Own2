module.exports.config = {
	name: "botlock",
	version: "1.0.0",
	hasPermssion: 0,
	credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
	description: "Owner only: lock the whole bot (it stops answering everyone) or unlock it",
	commandCategory: "owner",
	usages: "on | off",
	cooldowns: 2
};

// See utils/botlock.js. Only the owner (OWNER_ID secret) can use this; bot admins can't.
module.exports.run = function ({ api, event, args }) {
	const { threadID, messageID, senderID } = event;
	const lock = require("../../utils/botlock.js");
	if (!lock.ownerID()) return api.sendMessage("Owner is not set yet (OWNER_ID secret).", threadID, messageID);
	if (!lock.isOwner(senderID)) return api.sendMessage("⛔ Only the bot owner can use this command.", threadID, messageID);
	const p = global.config.PREFIX, sub = String(args[0] || "").toLowerCase();
	lock.allowChat(threadID);
	if (["on", "lock", "block", "stop"].includes(sub)) {
		if (lock.isLocked()) return api.sendMessage("🔒 The bot is already locked.", threadID, messageID);
		api.sendMessage(`🔒 Bot locked. It will ignore everyone (except the owner) and send nothing until you write ${p}botlock off`, threadID, messageID);
		return lock.setLocked(true, senderID);
	}
	if (["off", "unlock", "start", "open"].includes(sub)) {
		if (!lock.isLocked()) return api.sendMessage("🔓 The bot is not locked.", threadID, messageID);
		lock.setLocked(false, senderID);
		return api.sendMessage("🔓 Bot unlocked. It works normally again.", threadID, messageID);
	}
	return api.sendMessage(`Bot is ${lock.isLocked() ? "🔒 LOCKED" : "🔓 working normally"}.\n\n${p}botlock on — lock the bot\n${p}botlock off — unlock it`, threadID, messageID);
};
