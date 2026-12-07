// Small wrapper around the yt-dlp program for downloading YouTube audio/video (and SoundCloud songs as backup).
// - Downloads the official standalone yt-dlp binary into ./bin on first use (no Python needed).
// - Checks for a yt-dlp update once per bot start (YouTube changes often).
// - Uses Node.js as the JavaScript runtime that yt-dlp needs for YouTube.
// - Uses YouTube cookies if available (needed on servers like GitHub Actions):
//     YT_COOKIES_FILE env variable, or a cookies.txt file in the project root.
const fs = require("fs");
const path = require("path");
const https = require("https");
const { execFile } = require("child_process");

const ROOT = path.join(__dirname, "..");
const BIN_DIR = path.join(ROOT, "bin");
const ASSET = process.platform == "win32" ? "yt-dlp.exe" : process.platform == "darwin" ? "yt-dlp_macos" : "yt-dlp_linux";
const BIN_PATH = path.join(BIN_DIR, ASSET);
// nightly builds get YouTube fixes first (YouTube changes often)
const DOWNLOAD_URL = `https://github.com/yt-dlp/yt-dlp-nightly-builds/releases/latest/download/${ASSET}`;

// Messenger rejects attachments bigger than ~25MB
const MAX_FILESIZE = "25M";
const LIMITS = {
    // fallbackFormat: used with the other YouTube players, which often only offer video+audio files
    audio: { format: "bestaudio[ext=m4a]/bestaudio", fallbackFormat: "bestaudio/18/91/92/worst[ext=mp4]", maxSeconds: 20 * 60 },
    video: { format: "18/best[ext=mp4][height<=480]/best[ext=mp4]", fallbackFormat: "18/92/91/best[ext=mp4][height<=360]", maxSeconds: 10 * 60 }
};
// If YouTube hides the formats (common on servers like GitHub Actions), try other YouTube players.
const PLAYER_TRIES = [null, "tv,web_safari", "mweb,web_embedded", "android_vr,ios"];

let readyPromise = null;

function downloadFile(url, dest, redirects = 0) {
    return new Promise((resolve, reject) => {
        https.get(url, { headers: { "User-Agent": "messenger-bot" } }, (res) => {
            if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && redirects < 10) {
                res.resume();
                return resolve(downloadFile(res.headers.location, dest, redirects + 1));
            }
            if (res.statusCode != 200) {
                res.resume();
                return reject(new Error(`yt-dlp download failed (HTTP ${res.statusCode})`));
            }
            const tmp = dest + ".tmp";
            const file = fs.createWriteStream(tmp);
            res.pipe(file);
            file.on("finish", () => file.close(() => {
                fs.renameSync(tmp, dest);
                resolve();
            }));
            file.on("error", reject);
        }).on("error", reject);
    });
}

function run(args, timeoutMs) {
    return new Promise((resolve) => {
        execFile(BIN_PATH, args, { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024, windowsHide: true }, (error, stdout, stderr) => {
            resolve({ error, stdout: String(stdout || ""), stderr: String(stderr || "") });
        });
    });
}

// Make sure the yt-dlp binary exists (download it if missing) and try to update it once per start.
function ensureReady() {
    if (!readyPromise) {
        readyPromise = (async () => {
            if (!fs.existsSync(BIN_PATH)) {
                fs.mkdirSync(BIN_DIR, { recursive: true });
                console.log("[ yt-dlp ] Downloading yt-dlp...");
                await downloadFile(DOWNLOAD_URL, BIN_PATH);
                if (process.platform != "win32") fs.chmodSync(BIN_PATH, 0o755);
            } else {
                const upd = await run(["--update-to", "nightly"], 120000);
                const line = (upd.stdout + upd.stderr).trim().split("\n").pop();
                if (line) console.log("[ yt-dlp ] " + line);
            }
        })().catch((e) => {
            readyPromise = null; // try again next time
            throw e;
        });
    }
    return readyPromise;
}

function cookiesFile() {
    const candidates = [process.env.YT_COOKIES_FILE, path.join(ROOT, "cookies.txt")].filter(Boolean);
    return candidates.find((p) => fs.existsSync(p) && fs.statSync(p).size > 0);
}

function cleanup(prefix) {
    const dir = path.dirname(prefix), base = path.basename(prefix);
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
        if (f.startsWith(base)) try { fs.unlinkSync(path.join(dir, f)); } catch (e) { }
    }
}

/**
 * Download a YouTube video as audio (m4a) or video (mp4).
 * Resolves to the downloaded file path. Rejects with a user-friendly Error.
 */
async function downloadYouTube(videoId, type, outDir) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error("Invalid YouTube video id.");
    const limit = LIMITS[type] || LIMITS.audio;
    await ensureReady();
    fs.mkdirSync(outDir, { recursive: true });

    const prefix = path.join(outDir, `yt_${videoId}_${type}_${Date.now()}`);
    const dir = path.dirname(prefix), base = path.basename(prefix);
    const cookies = cookiesFile();
    let out = "", res = {};
    for (const players of PLAYER_TRIES) {
        const args = [
            "--js-runtimes", "node", // Deno is used too when it is installed (GitHub workflow installs it)
            "--no-playlist", "--no-progress", "--no-warnings", "--no-mtime",
            "-f", players ? limit.fallbackFormat : limit.format,
            "--max-filesize", MAX_FILESIZE,
            "--match-filters", `duration<=${limit.maxSeconds}`,
            "-o", prefix + ".%(ext)s"
        ];
        if (players) args.push("--extractor-args", `youtube:player_client=${players}`);
        // other players may only give a video file: keep just the sound (needs ffmpeg, installed on GitHub)
        if (players && type == "audio") args.push("-x", "--audio-format", "m4a");
        if (cookies) args.push("--cookies", cookies);
        args.push(`https://www.youtube.com/watch?v=${videoId}`);

        res = await run(args, 5 * 60 * 1000);
        out = res.stdout + "\n" + res.stderr;
        const file = fs.readdirSync(dir).find((f) => f.startsWith(base) && !f.endsWith(".part") && !f.endsWith(".ytdl"));
        if (file && !res.error) return path.join(dir, file);
        cleanup(prefix);
        // only "YouTube hid the formats" problems are worth another player; others won't change
        // ("content isn't available, try again later" / 429 / 403 = YouTube limiting this server: another player may get through)
        if (!/format is not available|n challenge|signature|confirm you.?re not a bot|Sign in to confirm|only images are available|player response|content isn.?t available|try again later|HTTP Error 429|HTTP Error 403/i.test(out)) break;
        console.log(`[ yt-dlp ] ${videoId}: no usable format with player ${players || "default"}, trying another...`);
    }
    if (/larger than max-filesize/i.test(out)) throw Object.assign(new Error(`File is bigger than ${MAX_FILESIZE}B (Messenger limit). Try a shorter one.`), { tooBig: true });
    if (/does not pass filter/i.test(out)) throw Object.assign(new Error(`Too long. Max length is ${limit.maxSeconds / 60} minutes for ${type}.`), { tooBig: true });
    if (/confirm you.?re not a bot/i.test(out)) {
        console.log("[ yt-dlp ] YouTube is blocking this server. Add YouTube cookies (YT_COOKIES secret / cookies.txt).");
        throw new Error("YouTube blocked the download on this server. Bot admin needs to add YouTube cookies.");
    }
    const errLine = out.split("\n").filter((l) => /ERROR/.test(l)).pop();
    console.log("[ yt-dlp ] " + (errLine || (res.error && res.error.message) || "unknown error"));
    if (/format is not available|only images are available/i.test(out)) throw new Error("YouTube refused this song right now. Try again later or try another song.");
    // YouTube's "This content isn't available, try again later" means it is limiting this server, not that the song is gone
    if (/content isn.?t available|try again later|HTTP Error 429|too many requests/i.test(out)) throw new Error("YouTube is limiting this server right now. Please try again in a few minutes.");
    if (/age[- ]restricted|confirm your age|inappropriate for some users/i.test(out)) throw new Error("This video is age-restricted on YouTube, so it can't be downloaded. Try another one.");
    if (/private video|video is private|has been removed|video unavailable|copyright/i.test(out)) throw new Error("This video is not available (private or deleted). Try another one.");
    throw new Error("Download failed, please try again in a little while.");
}

/**
 * Download the video of a Facebook / Instagram (or other site) link as mp4.
 * Resolves to the downloaded file path. Rejects with a user-friendly Error.
 */
async function downloadLink(url, outDir, { maxSeconds = 10 * 60 } = {}) {
    if (!/^https?:\/\/\S+$/i.test(String(url))) throw new Error("That doesn't look like a link.");
    await ensureReady();
    fs.mkdirSync(outDir, { recursive: true });
    const prefix = path.join(outDir, `link_${Date.now()}_${Math.floor(Math.random() * 1e6)}`);
    const dir = path.dirname(prefix), base = path.basename(prefix);
    const args = [
        "--no-playlist", "--no-progress", "--no-warnings", "--no-mtime",
        "-f", "best[ext=mp4]/bestvideo[ext=mp4]+bestaudio[ext=m4a]/best",
        "--merge-output-format", "mp4",
        "--max-filesize", MAX_FILESIZE,
        "--match-filters", `duration<=${maxSeconds}`,
        "-o", prefix + ".%(ext)s"
    ];
    const cookies = cookiesFile();
    if (cookies) args.push("--cookies", cookies);
    args.push(url);
    const res = await run(args, 3 * 60 * 1000);
    const out = res.stdout + "\n" + res.stderr;
    const file = fs.readdirSync(dir).find((f) => f.startsWith(base) && !f.endsWith(".part") && !f.endsWith(".ytdl"));
    if (file && !res.error) return path.join(dir, file);
    cleanup(prefix);
    if (/larger than max-filesize/i.test(out)) throw new Error(`The video is bigger than ${MAX_FILESIZE}B (Messenger limit).`);
    if (/does not pass filter/i.test(out)) throw new Error(`The video is too long (max ${maxSeconds / 60} minutes).`);
    if (/only works when logged-in|login required|log in to|account credentials|this video is private|private video|age[- ]restricted|confirm your age/i.test(out)) throw new Error("This video is private or needs a login, so it can't be downloaded.");
    if (/unsupported url|no video formats|no video could be found|video unavailable|not available/i.test(out)) throw new Error("No video was found at this link (it may be deleted or private).");
    if (/timed out|unable to download webpage|connection|temporarily unavailable|HTTP Error 5\d\d/i.test(out)) throw new Error("Couldn't reach the website right now, please try again later.");
    const errLine = out.split("\n").filter((l) => /ERROR/.test(l)).pop();
    console.log("[ yt-dlp ] link: " + (errLine || (res.error && res.error.message) || "unknown error"));
    throw new Error("Couldn't download this video, please try again later.");
}

// ---------- SoundCloud: backup for songs when YouTube doesn't work (no API key needed) ----------
const REMIX_WORDS = /\b(remix|slowed|reverb|lo-?fi|8d|flip|mashup|cover|karaoke|instrumental|nightcore|sped|bass boosted|boosted|acoustic|live)\b/gi;
const SKIP_WORDS = new Set(["song", "songs", "audio", "video", "official", "full", "lyrics", "lyrical", "music", "the", "and", "feat"]);
const wordsOf = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) || [];

// Best full-length match for the query, or null. tracks = [{ title, uploader, duration, format_id, webpage_url }]
function pickTrack(tracks, query, maxSeconds) {
    let wanted = [...new Set(wordsOf(query))].filter((w) => w.length > 1 && !SKIP_WORDS.has(w));
    if (!wanted.length) wanted = [...new Set(wordsOf(query))];
    const askedFor = new Set((String(query).match(REMIX_WORDS) || []).map((w) => w.toLowerCase()));
    let best = null;
    tracks.forEach((t, i) => {
        // 30-second previews (paid songs) are not the song
        if (!t || !t.webpage_url || /preview/i.test(t.format_id || "") || !(t.duration > 31) || t.duration > maxSeconds) return;
        const have = new Set(wordsOf(`${t.title} ${t.uploader}`));
        const match = wanted.length ? wanted.filter((w) => have.has(w)).length / wanted.length : 0;
        if (match < 0.5) return;                                   // a different song
        const changed = (String(t.title).match(REMIX_WORDS) || []).some((w) => !askedFor.has(w.toLowerCase()));
        const score = match * 10 - (changed ? 4 : 0) - i * 0.3;    // the original before remixes, then SoundCloud's own order
        if (!best || score > best.score) best = { score, track: t };
    });
    return best && best.track;
}

/**
 * Search a song on SoundCloud and download it.
 * Resolves to { file, title }. Rejects with a user-friendly Error.
 */
async function downloadSoundCloud(query, outDir) {
    const q = String(query || "").replace(/\s+/g, " ").trim().slice(0, 150);
    if (!q) throw new Error("Please enter a song name.");
    const { maxSeconds } = LIMITS.audio;
    await ensureReady();
    const found = await run(["--no-warnings", "--ignore-errors", "--skip-download",
        "--print", "%(.{title,uploader,duration,format_id,webpage_url})j", `scsearch8:${q}`], 90 * 1000);
    const tracks = found.stdout.split("\n").map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
    const track = pickTrack(tracks, q, maxSeconds);
    if (!track) {
        if (!tracks.length && found.error) console.log("[ yt-dlp ] SoundCloud search: " + (found.stderr.trim().split("\n").pop() || found.error.message));
        throw new Error("This song was not found on SoundCloud.");
    }

    fs.mkdirSync(outDir, { recursive: true });
    const prefix = path.join(outDir, `sc_${Date.now()}_${Math.floor(Math.random() * 1e6)}`);
    const base = path.basename(prefix);
    const res = await run(["--no-playlist", "--no-progress", "--no-warnings", "--no-mtime",
        "-f", "bestaudio[ext=m4a][format_id!*=preview]/bestaudio[ext=mp3][format_id!*=preview]/bestaudio[format_id!*=preview]",
        "--max-filesize", MAX_FILESIZE, "-o", prefix + ".%(ext)s", track.webpage_url], 3 * 60 * 1000);
    const file = fs.readdirSync(outDir).find((f) => f.startsWith(base) && !/\.(part|ytdl)/.test(f));
    if (file && !res.error && fs.statSync(path.join(outDir, file)).size <= 25 * 1024 * 1024) return { file: path.join(outDir, file), title: track.title };
    cleanup(prefix);
    console.log("[ yt-dlp ] SoundCloud: " + (res.stderr.trim().split("\n").pop() || (res.error && res.error.message) || "no usable file"));
    throw new Error("SoundCloud download failed.");
}

module.exports = { downloadYouTube, downloadLink, downloadSoundCloud, ensureReady, _test: { pickTrack } };
