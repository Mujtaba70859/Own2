module.exports.config = {
	name: "unblock",
	version: "1.0.0",
	hasPermssion: 2,
	credits: "𝐓𝐚𝐲𝐲𝐚𝐛",
	description: "Unblock a person blocked with #block",
	commandCategory: "admin",
	usages: "@tag / reply / ID",
	cooldowns: 2
};

// same as "#block del ..."
module.exports.run = (o) => require("./block.js").run({ ...o, args: ["del", ...(o.args || [])] });
