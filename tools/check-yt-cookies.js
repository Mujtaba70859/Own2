// Runs before the bot starts (GitHub workflow): repairs cookies.txt and says whether YouTube accepts it.
// - pasted with spaces instead of Tabs, or as a JSON list: rewritten in the format yt-dlp reads
// - prints only cookie NAMES and yes/no results, never a value (the log of a public repo is public)
// The bot starts whatever the result is.
const fs = require("fs");
const path = require("path");
const FILE = path.resolve(process.argv[2] || path.join(__dirname, "..", "cookies.txt"));

const say = (level, text) => console.log(process.env.GITHUB_ACTIONS ? `::${level} title=YouTube cookies::${text}` : `[${level}] ${text}`);

// text -> { cookies: [[domain, sub, path, secure, expires, name, value]], repaired }
function parse(text) {
    text = text.replace(/^\uFEFF/, "").trim();
    if (text.startsWith("[") || text.startsWith("{")) {
        const data = JSON.parse(text);
        const list = Array.isArray(data) ? data : data.cookies || [];
        const cookies = list.filter((c) => c && (c.name || c.key)).map((c) => {
            const domain = String(c.domain || ".youtube.com");
            return [domain, domain.startsWith(".") ? "TRUE" : "FALSE", c.path || "/", c.secure === false ? "FALSE" : "TRUE",
                String(Math.floor(Number(c.expirationDate || c.expires) || 0)), String(c.name || c.key), String(c.value)];
        });
        return { cookies, repaired: true };
    }
    const cookies = [];
    let repaired = false;
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim().replace(/^#HttpOnly_/, "");
        if (!line || line.startsWith("#")) continue;
        let f = line.split("\t");
        if (f.length !== 7) {
            const m = line.match(/^(\S+)\s+(TRUE|FALSE)\s+(\S+)\s+(TRUE|FALSE)\s+(\d+)\s+(\S+)\s+(.*)$/i);
            if (!m) continue;
            f = m.slice(1);
            repaired = true;
        }
        cookies.push(f);
    }
    return { cookies, repaired };
}

async function loggedIn(cookies) {
    const header = cookies.filter((c) => /(^|\.)youtube\.com$/.test(c[0])).map((c) => `${c[5]}=${c[6]}`).join("; ");
    const res = await fetch("https://www.youtube.com/?hl=en", {
        headers: { cookie: header, "accept-language": "en", "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" },
        signal: AbortSignal.timeout(20000)
    });
    const m = (await res.text()).match(/"LOGGED_IN":\s*(true|false)/);
    return m ? m[1] === "true" : null;
}

async function main() {
    if (!fs.existsSync(FILE) || !fs.statSync(FILE).size) return say("warning", "NOT SET. Add the YT_COOKIES repository secret, then run the workflow again.");
    let cookies, repaired;
    try { ({ cookies, repaired } = parse(fs.readFileSync(FILE, "utf8"))); } catch (e) { cookies = []; }
    if (!cookies.length) return say("warning", "UNREADABLE. The secret is not a cookies.txt file: copy the whole exported file into YT_COOKIES.");
    if (repaired) fs.writeFileSync(FILE, "# Netscape HTTP Cookie File\n\n" + cookies.map((c) => c.join("\t")).join("\n") + "\n");
    const info = `${cookies.length} cookies${repaired ? ", format repaired" : ""}`;

    const names = new Set(cookies.filter((c) => /(^|\.)youtube\.com$/.test(c[0])).map((c) => c[5]));
    const missing = [];
    if (!names.has("LOGIN_INFO")) missing.push("LOGIN_INFO");
    if (!["SAPISID", "__Secure-1PAPISID", "__Secure-3PAPISID"].some((n) => names.has(n))) missing.push("SAPISID");
    if (!["SID", "__Secure-1PSID", "__Secure-3PSID"].some((n) => names.has(n))) missing.push("SID");
    if (missing.length) return say("warning", `INCOMPLETE (${info}). Missing: ${missing.join(", ")}. Log in on youtube.com first, then export again.`);

    let ok = null;
    try { ok = await loggedIn(cookies); } catch (e) { }
    if (ok === true) return say("notice", `LOGIN OK (${info}).`);
    if (ok === false) return say("warning", `REJECTED (${info}). YouTube no longer accepts these cookies: export new ones in a private window and close it without logging out.`);
    say("notice", `COULD NOT TEST (${info}). YouTube gave no clear answer.`);
}

if (require.main === module) main().catch((e) => say("warning", `Check failed: ${e.name}`));
module.exports = { parse };
