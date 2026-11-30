// Kill switch: lets the owner (Shayan BuTt) stop copies of this bot that are used for wrong things
// (spam, harassment, 18+...). Every copy reads blocklist.json from the owner's repo when it starts and
// then every hour. If this copy's bot account or GitHub repo is listed there, it stops itself.
// It can't see or change anything in another repo (no code, cookies or keys) — it only stops this program.
// If the list can't be read (no internet, GitHub down), the bot just keeps running.
const axios = require("axios");

const OWNER_REPO = "muji29-coder/Own";
const LIST_URL = `https://raw.githubusercontent.com/${OWNER_REPO}/main/blocklist.json`;
const EVERY_MS = 60 * 60 * 1000;

const log = (m) => console.log(`[ KILL SWITCH ] ${m}`);
const norm = (s) => String(s || "").trim().toLowerCase();

async function check(api) {
    let list;
    try { list = (await axios.get(LIST_URL, { timeout: 15000, headers: { "Cache-Control": "no-cache" } })).data; }
    catch (e) { return; }                                   // can't read it: keep running
    if (!list || typeof list != "object") return;
    const repo = norm(process.env.GITHUB_REPOSITORY);
    if (repo == norm(OWNER_REPO)) return;                   // never stops the owner's own bot
    const botID = String(api.getCurrentUserID());
    const byBot = (list.bots || []).map(String).includes(botID);
    const byRepo = repo && (list.repos || []).map(norm).includes(repo);
    if (!byBot && !byRepo) return;
    log(`This copy of the bot was stopped by the owner (Shayan BuTt).`);
    log(`Reason: ${list.message || "it was used in a way the owner does not allow (spam, harassment, 18+...)."}`);
    log(`Bot account: ${botID}${repo ? ` | Repo: ${process.env.GITHUB_REPOSITORY}` : ""}`);
    setTimeout(() => process.exit(0), 1000);                // exit code 0: index.js does not restart it
}

function start(api) {
    const run = () => check(api).catch(() => { });
    setTimeout(run, 30 * 1000);                             // shortly after login
    setInterval(run, EVERY_MS);
}

module.exports = { start, check, LIST_URL };
