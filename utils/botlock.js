// Owner lock: the bot OWNER (signed OWNER_ID secret, see below) can lock the whole bot
// with "#botlock on". While locked the bot ignores everyone except the owner and sends nothing by itself
// (no replies, no reminders, no auto messages). "#botlock off" unlocks it.
// The state is saved in Shayan/commands/data/botlock.json (kept on GitHub), so a restart doesn't unlock it.
// Bot admins keep all their normal powers; only this lock is owner-only.
const store = require("./store.js");
const crypto = require("crypto");

// OWNER_ID must be signed JSON: {"owner":"<facebook id>","sig":"<signature>"}.
// The signature is made with the owner's private key (kept only on the owner's computer, never in a repo),
// so just typing another ID into the secret does not make someone the owner.
const OWNER_PUBLIC_KEY = "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA/p/v6XU4o9O48J/TmrvcHEtRetuvcH3iLAQ6a3eUr24=\n-----END PUBLIC KEY-----\n";
let cachedOwner;
function ownerID() {
    if (cachedOwner !== undefined) return cachedOwner;
    cachedOwner = "";
    try {
        const { owner, sig } = JSON.parse(String(process.env.OWNER_ID || ""));
        const id = String(owner || "").trim();
        if (/^\d{5,20}$/.test(id) && crypto.verify(null, Buffer.from("shayan-owner:" + id), OWNER_PUBLIC_KEY, Buffer.from(String(sig || ""), "base64"))) cachedOwner = id;
        else console.log("[ OWNER ] OWNER_ID signature is not valid, #botlock is disabled.");
    } catch (e) {
        if (process.env.OWNER_ID) console.log("[ OWNER ] OWNER_ID is not valid signed JSON, #botlock is disabled.");
    }
    return cachedOwner;
}
const isOwner = (id) => !!ownerID() && String(id) === ownerID();
const state = () => store.load("botlock", { locked: false });
const isLocked = () => !!state().locked;

function setLocked(value, by) {
    const s = state();
    s.locked = !!value; s.by = String(by || ""); s.at = Date.now();
    store.save("botlock", 300, 2000);
}

// while locked, the bot may still answer in a chat where the owner just wrote (for 2 minutes)
const ownerChats = new Map();
const allowChat = (threadID) => ownerChats.set(String(threadID), Date.now());
function canSend(threadID) {
    if (!isLocked()) return true;
    const at = ownerChats.get(String(threadID));
    return !!at && Date.now() - at < 2 * 60 * 1000;
}

// Outermost wrapper (installed after utils/safety.js): while locked, drop every message and reaction
// except answers in a chat where the owner just wrote. Dropped sends resolve quietly (callback is not called).
function wrapApi(api) {
    if (!api || api.__lockWrapped) return api;
    api.__lockWrapped = true;
    const send = api.sendMessage.bind(api);
    api.sendMessage = function (msg, threadID, ...rest) {
        if (!canSend(threadID)) return Promise.resolve();
        return send(msg, threadID, ...rest);
    };
    if (api.setMessageReaction) {
        const react = api.setMessageReaction.bind(api);
        api.setMessageReaction = function (...args) {
            if (isLocked()) return Promise.resolve();
            return react(...args);
        };
    }
    return api;
}

// give the verified owner every admin power (new arrays, so #admin never writes the owner into config.json)
function addOwnerToAdmins(config) {
    const owner = ownerID();
    for (const list of ["ADMINBOT", "NDH"]) {
        const ids = (config[list] || []).map(String);
        if (owner && !ids.includes(owner)) ids.push(owner);
        config[list] = ids;
    }
}

module.exports = { addOwnerToAdmins, ownerID, isOwner, isLocked, setLocked, allowChat, canSend, wrapApi };
