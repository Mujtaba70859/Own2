module.exports.config = {
    name: "teach",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
    description: "Teach the bot: when someone says X, the sim chat answers Y",
    commandCategory: "AI",
    usages: "| [question] => [answer] | list | del [question]",
    cooldowns: 3
};

// Saved in Shayan/commands/data/teach.json (and in the repo on GitHub), so it survives restarts.
// The #sim / inbox chat answer checks these first (Shayan/commands/sim_.js).
// (Before, this used an outside website that is gone.)
const store = require("../../utils/store.js");
const load = () => store.load("teach", {});
const key = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const BAD = /\b(sex|nude|porn|xxx|fuck|chut|lund|gand|bhosd|madarchod|behenchod|randi)\b/i;   // no 18+ / abuse

// a taught answer for this text (random one if several were taught)
module.exports.answerFor = (text) => {
    const list = load()[key(text)];
    return list && list.length ? list[Math.floor(Math.random() * list.length)].a : null;
};

function save(q, a, by) {
    const data = load(), k = key(q);
    if (!k || !a) return false;
    data[k] = (data[k] || []).filter(x => x.a !== a).concat({ a, by: String(by), at: Date.now() }).slice(-10);
    store.save("teach", 1000, 5 * 60 * 1000);
    return true;
}

module.exports.run = function ({ api, event, args, permssion }) {
    const { threadID, messageID, senderID } = event;
    const p = global.config.PREFIX;
    const text = (args || []).join(" ").trim();

    if (/^list$/i.test(text)) {
        const data = load(), keys = Object.keys(data);
        if (!keys.length) return api.sendMessage(`Nothing taught yet. Example: ${p}teach hello => hi, how are you? 😊`, threadID, messageID);
        return api.sendMessage(`📚 Taught answers (${keys.length}):\n\n` + keys.slice(-30).map((k, i) => `${i + 1}. ${k} → ${data[k].map(x => x.a).join(" | ").slice(0, 80)}`).join("\n"), threadID, messageID);
    }
    const del = text.match(/^(?:del|delete|remove)\s+(.+)$/i);
    if (del) {
        if (permssion < 1) return api.sendMessage("⛔ Only group admins can delete taught answers.", threadID, messageID);
        const data = load(), k = key(del[1]);
        if (!data[k]) return api.sendMessage(`Nothing taught for "${del[1]}".`, threadID, messageID);
        delete data[k]; store.save("teach", 1000, 5 * 60 * 1000);
        return api.sendMessage(`🗑️ Removed the answers for "${del[1]}".`, threadID, messageID);
    }

    // one line: "#teach question => answer"
    const one = text.match(/^(.+?)\s*(?:=>|->|=|\|)\s*(.+)$/);
    if (one) {
        if (BAD.test(one[1] + " " + one[2])) return api.sendMessage("⛔ I can't learn that (no 18+ or abuse).", threadID, messageID);
        save(one[1], one[2].slice(0, 300), senderID);
        return api.sendMessage(`✅ Learned!\n🗨️ ${one[1]}\n💬 ${one[2].slice(0, 300)}`, threadID, messageID);
    }

    // step by step: the bot asks for the question, then the answer
    return api.sendMessage(`📚 Teach me: reply to this message with what someone says.\n(Or in one line: ${p}teach hello => hi, how are you?)`, threadID, (err, info) => {
        if (err || !info) return;
        global.client.handleReply.push({ name: module.exports.config.name, messageID: info.messageID, author: String(senderID), step: 1 });
    }, messageID);
};

module.exports.handleReply = function ({ api, event, handleReply }) {
    const { threadID, messageID, senderID, body } = event;
    if (String(senderID) !== handleReply.author) return;
    const input = String(body || "").trim();
    if (!input) return;
    const done = () => { const i = global.client.handleReply.indexOf(handleReply); if (i > -1) global.client.handleReply.splice(i, 1); };
    if (handleReply.step == 1) {
        done();
        return api.sendMessage(`👍 Now reply to this message with my answer to:\n"${input.slice(0, 200)}"`, threadID, (err, info) => {
            if (err || !info) return;
            global.client.handleReply.push({ name: module.exports.config.name, messageID: info.messageID, author: String(senderID), step: 2, ask: input });
        }, messageID);
    }
    if (handleReply.step == 2) {
        done();
        if (BAD.test(handleReply.ask + " " + input)) return api.sendMessage("⛔ I can't learn that (no 18+ or abuse).", threadID, messageID);
        save(handleReply.ask, input.slice(0, 300), senderID);
        return api.sendMessage(`✅ Learned!\n🗨️ ${handleReply.ask}\n💬 ${input.slice(0, 300)}`, threadID, messageID);
    }
};
