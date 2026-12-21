module.exports.config = {
	name: "load",
	version: "1.0.0",
	hasPermssion: 2,
	credits: "𝐓𝐚𝐲𝐲𝐚𝐛",
	description: "reload config file data",
	commandCategory: "Admin",
	usages: "[]",
	cooldowns: 30
};
module.exports.run = async function({ api, event, args,Threads, Users }) {
delete require.cache[require.resolve(global.client.configPath)];
global.config = require(global.client.configPath);
require("../../utils/botlock.js").addOwnerToAdmins(global.config); // keep the owner an admin
return api.sendMessage("[OK] Reloading config...", event.threadID, event.messageID);    
} 