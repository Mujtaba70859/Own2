// Facebook puts chats from people who are NOT the bot's friends into "Message requests"
// (also groups that such people add the bot to). The bot does not receive those messages live.
// Every 10 minutes this looks at the requests:
// - by default NOTHING is accepted automatically: the bot admins get a notice for each NEW request
//   and decide with  #requests accept <ID>  /  #requests reject <ID>
// - with "#requests groups on" / "#requests inbox on" that kind is accepted automatically
// When a request is accepted:
// - inbox chats: the next messages reach the bot, and the person gets a short hello
// - groups: put on the approval waiting list (#approve), and the bot admins are told
// Turn off completely: config.json -> "autoAcceptRequests": false
const approval = require("./approval.js");
const store = require("./store.js");

const FIRST_CHECK_MS = 60 * 1000;      // 1 minute after login
const EVERY_MS = 10 * 60 * 1000;       // then every 10 minutes
const handled = new Set();             // accepted in this run

const log = (msg) => console.log(`[ REQUESTS ] ${msg}`);
const errText = (e) => (e && (e.message || e.error || (typeof e == "string" ? e : JSON.stringify(e)))) || "unknown error";
const admins = () => (global.config.ADMINBOT || []).map(String);

// what to accept automatically: set with the #requests command (default: nothing)
function wanted() {
    try { return require("../Shayan/commands/requests.js").settings(); }
    catch (e) { return { groups: false, inbox: false }; }
}
// requests the admins were already told about / rejected (kept on GitHub, so no repeats after a restart)
const seen = () => store.load("requests_seen", {});
const markSeen = (id, how) => { seen()[String(id)] = { how, at: Date.now() }; store.save("requests_seen", 1000, 10 * 60 * 1000); };

async function readRequests(api) {
    let threads = [];
    for (const tag of ["PENDING", "OTHER"]) {
        try { threads = threads.concat((await api.getThreadList(30, null, [tag])) || []); }
        catch (e) { log(`Could not read ${tag} requests: ${errText(e)}`); }
    }
    const list = [];
    for (const t of threads) {
        const id = t && t.threadID && String(t.threadID);
        if (id && !list.some(x => String(x.threadID) == id)) list.push(t);
    }
    return list;
}

async function nameOf(api, id) {
    try { const u = await api.getUserInfo(id); return (u && u[id] && u[id].name) || ""; } catch (e) { return ""; }
}

// accept one request (used automatically and by "#requests accept")
async function accept(api, t) {
    await api.handleMessageRequest([String(t.threadID)], true);
    handled.add(String(t.threadID));
    markSeen(t.threadID, "accepted");
    const prefix = global.config.PREFIX;
    if (t.isGroup) {
        log(`Accepted group ${t.threadID} (${t.name || "no name"})`);
        if (approval.enabled() && !approval.isApproved(t.threadID)) {
            approval.addPending(t.threadID);
            api.sendMessage(`👋 Thanks for adding ${global.config.BOTNAME || "the bot"}!\n⏳ This group is waiting for approval from the bot admin.\nCommands will start working once it is approved.`, t.threadID);
            for (const a of admins()) api.sendMessage(`🔔 Group accepted, now waiting for approval\n📛 ${t.name || "Unnamed group"}\n🆔 ${t.threadID}\n\n✅ Approve: ${prefix}approve ${t.threadID}\n❌ Remove: ${prefix}approve del ${t.threadID}`, a);
        }
    } else {
        log(`Accepted inbox chat ${t.threadID}`);
        if (global.config.allowInbox !== false)
            api.sendMessage(`👋 Hi! Sorry for the late reply, I'm here now.\nSend your message again, or type ${prefix}guide to see what I can do.`, t.threadID);
    }
}

// tell the admins about a new request that waits for them
async function notify(api, t) {
    const prefix = global.config.PREFIX;
    let who = t.isGroup ? `👥 Group: ${t.name || "Unnamed group"}` : `👤 From: ${t.name || await nameOf(api, t.threadID) || "Unknown"}`;
    if (t.isGroup && t.snippetSender) { const n = await nameOf(api, t.snippetSender); if (n) who += `\n👤 Added/last message by: ${n} (${t.snippetSender})`; }
    const said = t.snippet ? `\n💬 "${String(t.snippet).slice(0, 120)}"` : "";
    for (const a of admins())
        api.sendMessage(`📨 New message request (not a friend of the bot)\n${who}\n🆔 ${t.threadID}${said}\n\n✅ Accept: ${prefix}requests accept ${t.threadID}\n❌ Ignore: ${prefix}requests reject ${t.threadID}\n📋 All waiting: ${prefix}requests list`, a);
    markSeen(t.threadID, "notified");
}

async function checkOnce(api) {
    const want = wanted(), s = seen();
    for (const t of await readRequests(api)) {
        const id = String(t.threadID);
        if (handled.has(id)) continue;
        if (s[id] && s[id].how == "rejected") continue;    // an admin said no: never accept it by itself
        const auto = t.isGroup ? want.groups : want.inbox;
        try {
            if (auto) await accept(api, t);
            else if (!s[id]) await notify(api, t);   // only once per request
        } catch (e) { log(`Could not handle request ${id}: ${errText(e)}`); }
    }
}

function start(api) {
    if (global.config.autoAcceptRequests === false) return log("Turned off (autoAcceptRequests: false)");
    const run = () => checkOnce(api).catch(e => log(`Check failed: ${errText(e)}`));
    setTimeout(() => { run(); setInterval(run, EVERY_MS); }, FIRST_CHECK_MS);
    const w = wanted();
    log(`Checking message requests every 10 minutes (auto-accept groups: ${w.groups ? "on" : "off"}, inbox: ${w.inbox ? "on" : "off"}; change with ${global.config.PREFIX}requests)`);
}

module.exports = { start, checkOnce, readRequests, accept, markSeen };
