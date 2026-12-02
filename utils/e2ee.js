// Messenger end-to-end encrypted (🔒) chats.
// Messenger now encrypts personal chats by default, and the normal library (shayan-fca) can't read them,
// so the bot never saw inbox messages. FME (fme/, fb-messenger-e2ee, AGPL-3.0) connects as an extra
// encrypted "device" of the bot account, using the bot's OWN login (no second login).
// - incoming encrypted inbox messages are turned into normal bot events (commands, inbox AI chat work)
// - replies to those chats go back through the encrypted connection (text, photos, videos, audio, files)
// - encrypted (🔒) GROUPS work too: messages become normal group events (threadID = the group number);
//   replies go back to the group JID: text, and photos/videos/audio/files through sendE2EEMediaGroup
//   (our own addition in fme/dist/index.cjs; upstream FME had no group media). If media fails, the text is sent.
// Normal (not encrypted) groups keep using the normal library.
// Turn on/off: config.json -> "e2ee": true / false
//
// The device identity (fme keys) must survive restarts, otherwise a new device is registered every time.
// It is kept in Shayan/commands/data/e2ee-device.json (never committed) and, on GitHub, saved encrypted
// with the E2EE_KEY secret as e2ee-device.enc (safe to keep in a public repo).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DIR = path.join(__dirname, "..", "Shayan", "commands", "data");
const DEVICE = path.join(DIR, "e2ee-device.json");
const DEVICE_ENC = path.join(DIR, "e2ee-device.enc");

const log = (m) => console.log(`[ E2EE ] ${m}`);
const errText = (e) => (e && (e.message || e.error || (typeof e == "string" ? e : JSON.stringify(e)))) || "unknown error";
const enabled = () => !!(global.config && global.config.e2ee === true);

let client = null;
let connected = false;
let botID = "";
const e2eeChats = new Set();          // user IDs whose inbox chat is encrypted (they wrote to us over E2EE)
// Encrypted groups: FME gives them as "<number>@g.us". The bot itself uses only the number as threadID
// (so approval, thread settings etc. work as usual); replies to that number go back to the group JID.
const e2eeGroups = new Map();         // group number -> group JID
const groupNumber = (jid) => String(jid).split("@")[0].split(".")[0];
const messages = new Map();           // E2EE message ID -> { threadId, senderJid } (for replies/reactions)
function remember(id, info) {
    messages.set(String(id), info);
    if (messages.size > 3000) messages.delete(messages.keys().next().value);
}

// ---------- device file: keep it across restarts (encrypted with E2EE_KEY) ----------
function key() {
    const k = process.env.E2EE_KEY || "";
    return k ? crypto.createHash("sha256").update(k).digest() : null;
}
function encrypt(buf) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
    const data = Buffer.concat([c.update(buf), c.final()]);
    return JSON.stringify({ v: 1, iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") });
}
function decrypt(text) {
    const j = JSON.parse(text);
    const d = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(j.iv, "base64"));
    d.setAuthTag(Buffer.from(j.tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(j.data, "base64")), d.final()]);
}
function restoreDevice() {
    if (fs.existsSync(DEVICE) || !fs.existsSync(DEVICE_ENC) || !key()) return;
    try { fs.writeFileSync(DEVICE, decrypt(fs.readFileSync(DEVICE_ENC, "utf8")), { mode: 0o600 }); log("Device restored from e2ee-device.enc"); }
    catch (e) { log(`Could not restore the device (wrong E2EE_KEY?): ${errText(e)}`); }
}
function saveDevice() {
    if (!key() || !fs.existsSync(DEVICE)) return;
    try {
        fs.writeFileSync(DEVICE_ENC, encrypt(fs.readFileSync(DEVICE)));
        require("./gitsave.js").save([DEVICE_ENC], "Update E2EE device", 10 * 1000); // save soon: a lost key breaks inbox decryption
    } catch (e) { log(`Could not save the device: ${errText(e)}`); }
}

// ---------- outgoing: send to encrypted chats through FME ----------
const KIND = (file) => {
    const ext = path.extname(String(file || "")).toLowerCase();
    if ([".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext)) return "image";
    if ([".mp4", ".mov", ".mkv", ".webm"].includes(ext)) return "video";
    if ([".mp3", ".m4a", ".ogg", ".wav", ".aac", ".opus"].includes(ext)) return "audio";
    return "file";
};
const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp", ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".aac": "audio/aac", ".pdf": "application/pdf" };

// file type from the first bytes (for attachments without a file name, e.g. downloads straight from a URL)
function sniffExt(b) {
    if (!b || b.length < 12) return "";
    const hex = b.subarray(0, 4).toString("hex"), s4 = b.subarray(0, 4).toString("latin1");
    if (hex.startsWith("ffd8ff")) return ".jpg";
    if (hex == "89504e47") return ".png";
    if (s4 == "GIF8") return ".gif";
    if (s4 == "RIFF" && b.subarray(8, 12).toString("latin1") == "WEBP") return ".webp";
    if (s4 == "RIFF" && b.subarray(8, 12).toString("latin1") == "WAVE") return ".wav";
    if (b.subarray(4, 8).toString("latin1") == "ftyp") return /^M4A/.test(b.subarray(8, 11).toString("latin1")) ? ".m4a" : ".mp4";
    if (s4.startsWith("ID3") || (b[0] == 0xff && (b[1] & 0xe0) == 0xe0)) return ".mp3";
    if (s4 == "OggS") return ".ogg";
    if (s4 == "%PDF") return ".pdf";
    if (hex == "1a45dfa3") return ".webm";
    return "";
}
const EXT_OF_TYPE = { "image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp", "video/mp4": ".mp4", "video/webm": ".webm", "audio/mpeg": ".mp3", "audio/mp4": ".m4a", "audio/ogg": ".ogg", "audio/wav": ".wav", "application/pdf": ".pdf" };

async function readStream(s) {
    let data, name = "";
    if (Buffer.isBuffer(s)) data = s;
    else if (s && s.path && typeof s.path == "string" && fs.existsSync(s.path)) {
        try { s.destroy && s.destroy(); } catch (e) { }
        data = fs.readFileSync(s.path); name = path.basename(s.path);
    } else {
        const chunks = [];
        for await (const c of s) chunks.push(Buffer.from(c));
        data = Buffer.concat(chunks);
        // axios/http streams: name from the URL, type from the response header
        const url = String((s && (s.responseUrl || (s.req && s.req.path) || s.path)) || "").split("?")[0];
        if (path.extname(url)) name = path.basename(url);
        const type = String((s && s.headers && s.headers["content-type"]) || "").split(";")[0].trim();
        if (!path.extname(name) && EXT_OF_TYPE[type]) name = "file" + EXT_OF_TYPE[type];
    }
    if (!MIME[path.extname(name).toLowerCase()]) { const ext = sniffExt(data); if (ext) name = (path.basename(name, path.extname(name)) || "file") + ext; }
    return { data, name: name || "file.bin" };
}

// make a fresh stream from data that was already read (for sending the normal way after an E2EE failure)
function streamOf(file) {
    const p = path.join(require("os").tmpdir(), `e2ee_${Date.now()}_${Math.floor(Math.random() * 1e6)}_${file.name}`);
    fs.writeFileSync(p, file.data);
    const s = fs.createReadStream(p);
    s.on("close", () => fs.unlink(p, () => { }));
    setTimeout(() => fs.unlink(p, () => { }), 10 * 60 * 1000).unref();   // in case the stream is never read
    return s;
}

// state: filled in while sending, so a failed DM can be resent the normal way without repeating what arrived
async function sendE2EE(msg, threadId, replyTo, state = {}) {
    const body = typeof msg === "string" ? msg : (msg && (msg.body || msg.emoji)) || "";
    const atts = msg && typeof msg === "object" && msg.attachment ? [].concat(msg.attachment).filter(Boolean) : [];
    const reply = replyTo && messages.get(String(replyTo));
    const replyOpts = reply ? { replyToMessageId: String(replyTo), replyToSenderJid: reply.senderJid } : {};
    let last = null;
    const isGroup = e2eeGroups.has(threadId);
    const to = isGroup ? e2eeGroups.get(threadId) : threadId;    // encrypted groups: send to the group JID
    state.body = body; state.textSent = false; state.sent = 0;
    state.files = [];
    for (const a of atts) state.files.push(await readStream(a));  // read everything first (streams can be read once)
    for (let i = 0; i < state.files.length; i++) {
        const { data, name } = state.files[i];
        const kind = KIND(name);
        // only photos and videos show a caption in Messenger; audio/files get the text as a separate message
        const caption = i == 0 && body && (kind == "image" || kind == "video") ? body : undefined;
        const input = { threadId: to, data, fileName: name, mimeType: MIME[path.extname(name).toLowerCase()], caption, ...(i == 0 ? replyOpts : {}) };
        try {
            last = await (kind == "image" ? client.sendImage(input) : kind == "video" ? client.sendVideo(input) : kind == "audio" ? client.sendAudio(input) : client.sendFile(input));
            state.sent = i + 1;
            if (caption) state.textSent = true;
        } catch (e) {
            if (!isGroup) throw e;
            // group media is our own addition to FME: if it fails, at least the text arrives
            log(`Group ${kind} send to ${to} failed: ${errText(e)}`);
            if (!state.textSent) { last = await client.sendMessage({ threadId: to, text: body || `⚠️ Couldn't send the ${kind} in this encrypted group.`, ...replyOpts }); state.textSent = true; }
            continue;
        }
        if (i == 0 && body && !state.textSent) { last = await client.sendMessage({ threadId: to, text: body }); state.textSent = true; }
    }
    if (!atts.length && body) { last = await client.sendMessage({ threadId: to, text: String(body), ...replyOpts }); state.textSent = true; }
    const id = last && (last.messageId || last.messageID);
    if (id) remember(id, { threadId: to, senderJid: `${botID}.0@msgr`, fromBot: true });
    return { threadID: threadId, messageID: id, timestamp: (last && last.timestampMs) || Date.now() };
}

// Call BEFORE utils/safety.js wraps the api, so the human-like send queue still applies.
function wrapApi(api) {
    if (!api || api.__e2eeWrapped) return api;
    api.__e2eeWrapped = true;
    const origSend = api.sendMessage.bind(api);
    api.sendMessage = function (msg, threadID, cb, reply, isGroup) {
        const tid = String(threadID);
        const group = e2eeGroups.has(tid);
        // an encrypted group exists only on the encrypted connection: never send its number the normal way
        if (group && (!connected || !client)) {
            if (typeof cb === "string" && !reply) cb = undefined;
            log(`Not connected: message to encrypted group ${tid} was not sent`);
            const err = new Error("E2EE is not connected");
            if (typeof cb === "function") { try { cb(err); } catch (e) { } return Promise.resolve(); }
            return Promise.reject(err);
        }
        if (!connected || !client || !e2eeChats.has(tid) && !group) return origSend(msg, threadID, cb, reply, isGroup);
        if (typeof cb === "string" && !reply) { reply = cb; cb = undefined; }
        const state = {};
        const p = sendE2EE(msg, tid, reply, state).catch((e) => {
            if (group) { log(`Encrypted send to group ${tid} failed: ${errText(e)}`); throw e; }
            log(`Encrypted send to ${tid} failed (${errText(e)}), sending the normal way`);
            // resend only what didn't arrive, from the data already read (the original streams are used up)
            let again = msg;
            if (state.files) {
                const rest = state.files.slice(state.sent || 0).map(streamOf);
                again = { body: state.textSent ? "" : (state.body || "") };
                if (rest.length) again.attachment = rest;
                if (!again.body && !rest.length) return { threadID: tid };
            }
            return new Promise((res, rej) => origSend(again, threadID, (err, info) => err ? rej(err) : res(info), reply, isGroup));
        });
        if (typeof cb === "function") { p.then(d => cb(null, d), e => cb(e)); return p.catch(() => undefined); }
        return p;
    };
    // Reactions and typing are NOT wrapped: FME's sendReaction/sendTyping just call the bot's own
    // api.setMessageReaction / api.sendTypingIndicator again, so wrapping them made an endless loop
    // ("Maximum call stack size exceeded"). They go the normal way.
    return api;
}

// ---------- incoming: encrypted inbox messages -> normal bot events ----------
function toBotEvent(d) {
    const event = {
        type: d.replyTo ? "message_reply" : "message",
        threadID: d.isGroup ? groupNumber(d.threadId) : String(d.threadId),
        senderID: String(d.senderId),
        messageID: String(d.id),
        body: d.text || "",
        isGroup: !!d.isGroup,
        mentions: {},
        attachments: [],
        timestamp: d.timestampMs || Date.now(),
        isE2EE: true
    };
    if (d.replyTo) event.messageReply = { messageID: String(d.replyTo.messageId), senderID: String(d.replyTo.senderId || ""), body: d.replyTo.text || "", attachments: [], mentions: {} };
    return event;
}

function handleEvent(ev, dispatch) {
    if (!ev || !ev.type) return;
    if (ev.type === "e2ee_connected") { if (connected) return; connected = true; return log("Connected: encrypted inbox chats are on"); }
    if (ev.type === "disconnected") { if (connected) log("Disconnected"); connected = false; return scheduleReconnect(); }
    if (ev.type === "error") return log(`Error: ${ev.data && ev.data.message}`);
    if (ev.type !== "e2ee_message") return;
    const d = ev.data || {};
    if (!d.id || !d.threadId) return;
    if (String(d.senderId) === botID) return;                      // our own messages
    if (!["text", "image", "video", "audio", "document", "sticker"].includes(d.kind)) return;
    if (d.isGroup) {
        const num = groupNumber(d.threadId);
        if (!e2eeGroups.has(num)) log(`Encrypted group ${d.threadId} -> thread ${num}`);
        e2eeGroups.set(num, String(d.threadId));
    } else e2eeChats.add(String(d.threadId));
    remember(d.id, { threadId: String(d.threadId), senderJid: d.senderJid });
    if (!d.text) return;                                           // media without text: nothing for commands to read
    try { dispatch(toBotEvent(d)); } catch (e) { log(`Could not handle a message: ${errText(e)}`); }
}

let reconnectTimer = null, reconnectDelay = 60 * 1000;
function scheduleReconnect() {
    if (reconnectTimer || !client) return;
    reconnectTimer = setTimeout(async () => {
        reconnectTimer = null;
        try { await client.connectE2EE(DEVICE, botID); connected = true; reconnectDelay = 60 * 1000; log("Reconnected"); }
        catch (e) { log(`Reconnect failed: ${errText(e)}`); reconnectDelay = Math.min(reconnectDelay * 2, 30 * 60 * 1000); scheduleReconnect(); }
    }, reconnectDelay);
}

async function start(api, dispatch) {
    if (!enabled()) return log('Off (config.json "e2ee": false)');
    if (process.env.GITHUB_ACTIONS === "true" && !key()) return log("Off: add the E2EE_KEY secret first (otherwise a new device would be registered on every restart)");
    try {
        fs.mkdirSync(DIR, { recursive: true });
        restoreDevice();
        const { FBClient } = require("../fme/dist/index.cjs");
        client = new FBClient({ platform: "messenger" });
        client.controller.api = api;                               // reuse the bot's own login (no second login)
        botID = String(api.getCurrentUserID());
        client.onEvent((ev) => handleEvent(ev, dispatch));
        await client.connectE2EE(DEVICE, botID);
        connected = true;
        log("Started");
        saveDevice();
        fs.watchFile(DEVICE, { interval: 5 * 1000 }, saveDevice); // keys change over time: keep the saved copy fresh
    } catch (e) {
        log(`Could not start: ${errText(e)}`);
        scheduleReconnect();
    }
}

module.exports = { wrapApi, start, _test: { handleEvent, toBotEvent, encrypt, decrypt, e2eeChats, messages, setClient: (c, id) => { client = c; botID = id; connected = !!c; } } };
