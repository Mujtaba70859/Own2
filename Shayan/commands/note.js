module.exports.config = {
	name: "note",
	version: "2.0.0",
	hasPermssion: 0,
	credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
	description: "Notes for each group (rules, info...). Anyone can read them; group admins add/remove.",
	commandCategory: "Box chat",
	usages: "| add [text] | remove [number] | remove all",
	cooldowns: 3
};

// Saved in Shayan/commands/data/notes.json (and in the repo on GitHub), so notes survive restarts.
// (Before, they were in cache/notes.json, which GitHub reset on every restart.)
const store = require("../../utils/store.js");
const all = () => store.load("notes", {});
const save = () => store.save("notes", 500, 3000);

// one-time: bring over notes from the old file, if there are any
module.exports.onLoad = () => {
	try {
		const fs = require("fs"), path = require("path");
		const old = path.join(__dirname, "cache", "notes.json");
		if (!fs.existsSync(old)) return;
		const list = JSON.parse(fs.readFileSync(old, "utf8"));
		if (!Array.isArray(list) || !list.length) return;
		const data = all();
		let moved = 0;
		for (const t of list) if (t && t.threadID && Array.isArray(t.listRule) && t.listRule.length && !data[t.threadID]) { data[t.threadID] = t.listRule; moved++; }
		if (moved) { save(); fs.writeFileSync(old, "[]"); console.log(`[ note ] Moved notes of ${moved} group(s) to data/notes.json`); }
	} catch (e) { console.log(`[ note ] Could not read the old notes: ${e.message}`); }
};

module.exports.run = ({ event, api, args, permssion }) => {
	const { threadID, messageID } = event;
	const p = global.config.PREFIX;
	const data = all();
	const notes = data[threadID] || [];
	const sub = (args[0] || "").toLowerCase();
	const rest = args.slice(1).join(" ").trim();
	const canEdit = permssion >= 1;   // group admin or bot admin
	const show = () => notes.length
		? api.sendMessage(`📝 Notes of this group:\n\n${notes.map((n, i) => `${i + 1}. ${n}`).join("\n")}`, threadID, messageID)
		: api.sendMessage(`📝 This group has no notes yet.\nGroup admins can add one: ${p}note add [text]`, threadID, messageID);

	if (["add", "+"].includes(sub)) {
		if (!canEdit) return api.sendMessage("⛔ Only group admins can add notes.", threadID, messageID);
		const lines = rest.split("\n").map(s => s.trim()).filter(Boolean);
		if (!lines.length) return api.sendMessage(`Write the note after "add", e.g.\n${p}note add No spam in this group`, threadID, messageID);
		data[threadID] = notes.concat(lines);
		save();
		return api.sendMessage(`✅ Added ${lines.length} note${lines.length > 1 ? "s" : ""}. This group now has ${data[threadID].length}.\nSee them: ${p}note`, threadID, messageID);
	}

	if (["remove", "rm", "delete", "del", "-"].includes(sub)) {
		if (!canEdit) return api.sendMessage("⛔ Only group admins can remove notes.", threadID, messageID);
		if (!notes.length) return api.sendMessage("📝 This group has no notes to remove.", threadID, messageID);
		if (rest.toLowerCase() == "all") {
			delete data[threadID];
			save();
			return api.sendMessage(notes.length == 1 ? "🗑️ Removed the only note of this group." : `🗑️ Removed all ${notes.length} notes of this group.`, threadID, messageID);
		}
		const n = parseInt(rest, 10);
		if (!(n >= 1 && n <= notes.length)) return api.sendMessage(`Write the note number (1-${notes.length}), e.g. ${p}note remove 2\nOr remove everything: ${p}note remove all`, threadID, messageID);
		const [removed] = notes.splice(n - 1, 1);
		if (notes.length) data[threadID] = notes; else delete data[threadID];
		save();
		return api.sendMessage(`🗑️ Removed note ${n}: "${removed}"`, threadID, messageID);
	}

	// "#note", "#note list", "#note all" or anything else: show the notes
	return show();
};
