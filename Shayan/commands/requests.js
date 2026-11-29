module.exports.config = {
	name: "requests",
	version: "2.0.0",
	hasPermssion: 2,
	credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
	description: "Message requests from people who aren't the bot's friends: list, accept, reject, or auto-accept on/off",
	commandCategory: "admin",
	usages: "| list | accept [ID] | reject [ID] | groups on/off | inbox on/off | all on/off",
	cooldowns: 2
};

// Requests from non-friends (inbox messages, or being added to a group) wait here until a bot admin decides.
// The bot checks every 10 minutes and tells the admins about each new one (utils/msgrequests.js).
// Settings are saved in Shayan/commands/data/requests.json (kept on GitHub).
const store = require("../../utils/store.js");
const DEFAULTS = { groups: false, inbox: false };   // nothing is accepted automatically
const settings = () => Object.assign({}, DEFAULTS, store.load("requests", {}));
module.exports.settings = settings;

module.exports.run = async function ({ api, event, args }) {
	const { threadID, messageID } = event;
	const p = global.config.PREFIX;
	const reqs = require("../../utils/msgrequests.js");
	const sub = (args[0] || "").toLowerCase();
	const s = settings();
	const status = () => `📨 Message requests (people who aren't the bot's friends)\nAuto-accept:\n• Groups: ${s.groups ? "ON ✅" : "OFF ❌ (waits for an admin)"}\n• Inbox: ${s.inbox ? "ON ✅" : "OFF ❌ (waits for an admin)"}\n\n${p}requests list — see who is waiting\n${p}requests accept ID — let one in\n${p}requests reject ID — ignore one\n${p}requests groups on/off — accept all groups by itself\n${p}requests inbox on/off — accept all inbox chats by itself\n${p}requests all on/off`;

	// waiting requests
	if (["list", "pending", "ls"].includes(sub)) {
		const list = await reqs.readRequests(api);
		if (!list.length) return api.sendMessage("✅ No message requests are waiting.", threadID, messageID);
		const lines = list.slice(0, 20).map((t, i) => `${i + 1}. ${t.isGroup ? "👥" : "👤"} ${t.name || "Unknown"}\n   🆔 ${t.threadID}${t.snippet ? `\n   💬 "${String(t.snippet).slice(0, 60)}"` : ""}`);
		return api.sendMessage(`📨 Waiting requests (${list.length}):\n\n${lines.join("\n")}\n\nAccept: ${p}requests accept ID\nIgnore: ${p}requests reject ID`, threadID, messageID);
	}

	// accept / reject one (by ID, or by its number in the list)
	if (["accept", "approve", "ok", "yes", "reject", "ignore", "no", "deny"].includes(sub)) {
		const accepting = ["accept", "approve", "ok", "yes"].includes(sub);
		const key = String(args[1] || "").trim();
		if (!key) return api.sendMessage(`Write the ID (or the number from ${p}requests list), e.g. ${p}requests ${sub} 1234567890`, threadID, messageID);
		const list = await reqs.readRequests(api);
		const t = /^\d{1,2}$/.test(key) ? list[parseInt(key, 10) - 1] : list.find(x => String(x.threadID) == key);
		if (!t) return api.sendMessage(`❓ No waiting request with "${key}". See ${p}requests list`, threadID, messageID);
		const label = `${t.isGroup ? "group" : "chat"} "${t.name || t.threadID}"`;
		if (!accepting) { reqs.markSeen(t.threadID, "rejected"); return api.sendMessage(`🚫 Ignored the ${label}. It stays in requests and you won't be told about it again.`, threadID, messageID); }
		try {
			await reqs.accept(api, t);
			return api.sendMessage(`✅ Accepted the ${label}.${t.isGroup ? `\nIt is now on the approval list: ${p}approve ${t.threadID}` : "\nThe bot will now answer this person."}`, threadID, messageID);
		} catch (e) {
			return api.sendMessage(`❌ Facebook didn't accept it right now (${(e && (e.errorSummary || e.message || e.error)) || "error"}). Try again later.`, threadID, messageID);
		}
	}

	// auto-accept on/off
	const what = sub, onOff = (args[1] || args[0] || "").toLowerCase();
	const value = ["on", "true", "yes", "1"].includes(onOff) ? true : ["off", "false", "no", "0"].includes(onOff) ? false : null;
	const target = ["group", "groups", "grp", "gc"].includes(what) ? "groups" : ["inbox", "dm", "dms", "chat", "chats"].includes(what) ? "inbox" : ["all", "both", "on", "off"].includes(what) ? "all" : null;
	if (!target || value === null) return api.sendMessage(status(), threadID, messageID);
	const data = store.load("requests", {});
	if (target == "all") { data.groups = value; data.inbox = value; } else data[target] = value;
	store.save("requests", 500, 3000);
	Object.assign(s, data);
	return api.sendMessage(`✅ Saved.\n\n${status()}`, threadID, messageID);
};
