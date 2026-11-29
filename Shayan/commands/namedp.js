module.exports.config = {
  name: "namedp",
  version: "1.0.0",
  hasPermssion: 0,
  credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
  description: "Make a stylish profile picture (DP) with your name: neon, gold, fire, love, dark, rainbow, islamic",
  commandCategory: "image",
  usages: "[name] | [style] | [small line] | photo | plain  — or: styles",
  cooldowns: 10,
  aliases: ["logo", "dpname", "namepic"]
};

// Made by the bot itself with canvas, so it never breaks because a website is gone
// (the old #textpro / #banner commands used websites that no longer exist).
const STYLES = {
  neon:    "✨ Neon glow",
  gold:    "👑 Gold royal",
  fire:    "🔥 Fire",
  love:    "💖 Love",
  dark:    "🖤 Dark",
  rainbow: "🌈 Rainbow",
  islamic: "🌙 Islamic"
};
const NAMES = Object.keys(STYLES);
const SIZE = 1080;

// Kinds of DP people can ask for: "#namedp boy | Shayan", "#namedp sad", "#namedp couple Ali and Uzma"...
// looks = which text styles (above) suit that kind; people = which photos are allowed (see backgroundPhoto)
const KINDS = {
  boy:    { label: "👦 Boy",    looks: ["dark", "neon", "fire", "gold"],    people: "faceless", queries: ["man silhouette sunset", "boy silhouette", "man alone silhouette", "man silhouette night city", "man silhouette mountain"] },
  girl:   { label: "👧 Girl",   looks: ["love", "rainbow", "neon", "gold"], people: "faceless", queries: ["girl silhouette sunset", "woman silhouette", "girl silhouette", "woman silhouette beach", "girl silhouette flowers"] },
  couple: { label: "💑 Couple", looks: ["love", "gold"],                    people: "faceless", queries: ["couple silhouette sunset", "couple silhouette beach", "holding hands sunset", "couple silhouette night"] },
  sad:    { label: "😢 Sad",    looks: ["dark"],                            people: "faceless-or-none",     queries: ["rain window", "lonely road fog", "rain drops glass", "alone silhouette sunset", "rainy night street"] },
  // the 7 design styles can be asked for directly too
  neon:    { looks: ["neon"],    people: "none", queries: ["neon city night", "neon lights", "cyberpunk city"] },
  gold:    { looks: ["gold"],    people: "none", queries: ["gold luxury", "golden bokeh", "gold texture"] },
  fire:    { looks: ["fire"],    people: "none", queries: ["fire flames", "bonfire night", "fire sparks"] },
  love:    { looks: ["love"],    people: "none", queries: ["red roses", "pink flowers", "heart bokeh"] },
  dark:    { looks: ["dark"],    people: "none", queries: ["dark forest fog", "moody night sky", "dark clouds"] },
  rainbow: { looks: ["rainbow"], people: "none", queries: ["colorful sky", "rainbow sky", "colorful bokeh"] },
  islamic: { looks: ["islamic"], people: "none", queries: ["mosque night", "mosque architecture", "crescent moon night"] }
};
for (const k of NAMES) KINDS[k].label = STYLES[k];
// extra words people may use
const KIND_WORDS = { boys: "boy", larka: "boy", ladka: "boy", munda: "boy", male: "boy", girls: "girl", larki: "girl", ladki: "girl", kuri: "girl", female: "girl", couples: "couple", jori: "couple", jodi: "couple", udaas: "sad", udas: "sad", dukhi: "sad", sadness: "sad", pyar: "love", pyaar: "love", ishq: "love", romantic: "love" };
const kindOf = (w) => { w = String(w || "").toLowerCase(); return KINDS[w] ? w : (KIND_WORDS[w] || null); };

// Background photos from Pixabay (free to use, no credit needed). safesearch is on.
// Key: config.json "namedp": { "PIXABAY_KEY" } or the PIXABAY_API_KEY secret on GitHub.
// Never put a stranger's recognisable face on someone's DP (it would look like it is them):
//  - "none":     no pictures tagged with people at all
//  - "faceless": only silhouettes / back views / hands, nothing tagged portrait, face, model...
const PEOPLE = /\b(woman|women|girl|girls|man|men|boy|boys|person|people|model|portrait|face|lady|ladies|couple|child|children|kid|kids|human|bride|groom|female|male|selfie|beauty|fashion|body|hand|hands)\b/i;
const FACELESS = /silhouette|back view|backlight|shadow|from behind|rear view|holding hands/i;
const NOT_OK = /portrait|face|smile|smiling|model|beauty|selfie|eyes|lips|makeup|bride|nude|bikini|sexy|lingerie|naked|erotic|cleavage|child|children|kid|kids|baby|little girl|little boy|toddler|infant|childhood|daughter/i;
// a "boy" DP shouldn't show a couple or a woman, a "girl" DP not a man or a couple
const WRONG_FOR = {
  boy: /\b(woman|women|girl|girls|lady|female|couple|kiss|kissing|romance|romantic|wedding|love)\b/i,
  girl: /\b(man|men|boy|boys|male|couple|kiss|kissing|romance|romantic|wedding)\b/i
};
const allowed = (kind, tags) => {
  if (WRONG_FOR[kind] && WRONG_FOR[kind].test(tags)) return false;
  const mode = KINDS[kind].people, faceless = FACELESS.test(tags) && !NOT_OK.test(tags);
  return mode == "faceless" ? faceless : mode == "faceless-or-none" ? faceless || !PEOPLE.test(tags) : !PEOPLE.test(tags);
};

const found = new Map();   // search -> { at, hits } (kept 1 hour, so Pixabay isn't asked every time)
async function backgroundPhoto(kind) {
  const key = process.env.PIXABAY_API_KEY || ((global.config || {}).namedp || {}).PIXABAY_KEY;
  if (!key) return null;
  const axios = require("axios");
  const qs = KINDS[kind].queries;
  const q = qs[Math.floor(Math.random() * qs.length)];
  try {
    let c = found.get(q);
    if (!c || Date.now() - c.at > 60 * 60 * 1000) {
      const res = await axios.get("https://pixabay.com/api/", { params: { key, q, image_type: "photo", safesearch: true, per_page: 100, min_width: 1080, min_height: 1080 }, timeout: 20000 });
      c = { at: Date.now(), hits: ((res.data && res.data.hits) || []).filter(h => allowed(kind, h.tags || "")) };
      found.set(q, c);
    }
    if (!c.hits.length) return null;
    // Pixabay lists the most liked photos first: pick from the best ones
    const best = c.hits.slice(0, 40);
    const hit = best[Math.floor(Math.random() * best.length)];
    return Buffer.from((await axios.get(hit.largeImageURL, { responseType: "arraybuffer", timeout: 25000 })).data);
  } catch (e) {
    console.log(`[ namedp ] Pixabay photo not available (${e.response ? "HTTP " + e.response.status : e.message}), using the plain design`);
    return null;
  }
}

// fancy letters (𝐒𝐡𝐚𝐲𝐚𝐧) -> normal letters; no emojis (the server fonts can't draw them)
const plain = (s) => String(s || "").normalize("NFKC").replace(/[\p{Extended_Pictographic}‍️\u{1F1E6}-\u{1F1FF}]/gu, "").replace(/\s+/g, " ").trim();
const rand = (a, b) => a + Math.random() * (b - a);

function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.fill();
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function crown(ctx, cx, y, w) {
  const h = w * 0.55;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, y + h); ctx.lineTo(cx - w / 2, y + h * 0.3); ctx.lineTo(cx - w / 4, y + h * 0.65);
  ctx.lineTo(cx, y); ctx.lineTo(cx + w / 4, y + h * 0.65); ctx.lineTo(cx + w / 2, y + h * 0.3); ctx.lineTo(cx + w / 2, y + h);
  ctx.closePath(); ctx.fill();
}

// background + decorations of each style; returns how the name should be painted
function paintStyle(ctx, style, hasPhoto) {
  const S = SIZE, bg = (stops) => { const g = ctx.createLinearGradient(0, 0, S, S); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); };
  const radial = (c1, c2) => { const g = ctx.createRadialGradient(S / 2, S / 2, 50, S / 2, S / 2, S * 0.75); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); };
  const textGrad = (stops, y1 = 380, y2 = 700) => { const g = ctx.createLinearGradient(0, y1, 0, y2); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  switch (style) {
    case "neon":
      radial("#1b0b3a", "#05010f");
      ctx.strokeStyle = "rgba(0,229,255,0.15)"; ctx.lineWidth = 2;
      for (let i = 0; i < S; i += 60) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke(); }
      ctx.save(); ctx.shadowColor = "#ff00e6"; ctx.shadowBlur = 40; ctx.strokeStyle = "#ff00e6"; ctx.lineWidth = 8; ctx.strokeRect(60, 60, S - 120, S - 120); ctx.restore();
      return { fill: "#ffffff", glow: "#00e5ff", blur: 45, sub: "#ff8af5" };
    case "gold":
      radial("#2b2412", "#050505");
      ctx.fillStyle = "rgba(255,215,0,0.08)"; for (let i = 0; i < 70; i++) star(ctx, rand(0, S), rand(0, S), rand(3, 9));
      if (!hasPhoto) { ctx.fillStyle = textGrad(["#fff3a6", "#ffd700", "#b8860b"], 150, 300); crown(ctx, S / 2, 170, 230); }
      ctx.save(); ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 6; ctx.strokeRect(50, 50, S - 100, S - 100); ctx.lineWidth = 2; ctx.strokeRect(70, 70, S - 140, S - 140); ctx.restore();
      return { fillStops: ["#fff7c2", "#ffd700", "#b8860b"], glow: "rgba(255,215,0,0.6)", blur: 25, sub: "#f5deb3", stroke: "#5c4400" };
    case "fire":
      bg(["#1a0000", "#5c0a00", "#b32400"]);
      for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,${Math.floor(rand(90, 200))},0,${rand(0.2, 0.8)})`; ctx.beginPath(); ctx.arc(rand(0, S), rand(S * 0.35, S), rand(2, 7), 0, Math.PI * 2); ctx.fill(); }
      return { fillStops: ["#fff59d", "#ffb300", "#ff3d00"], glow: "#ff6d00", blur: 50, sub: "#ffd180", stroke: "#3e0000" };
    case "love":
      bg(["#ff4e8a", "#ff8fb1", "#ffc3d8"]);
      for (let i = 0; i < 45; i++) { ctx.fillStyle = `rgba(255,255,255,${rand(0.15, 0.5)})`; heart(ctx, rand(0, S), rand(0, S), rand(20, 70)); }
      if (!hasPhoto) { ctx.fillStyle = "rgba(255,0,80,0.9)"; heart(ctx, S / 2, 150, 150); }
      return { fill: "#ffffff", glow: "rgba(200,0,70,0.8)", blur: 25, sub: "#ad1457", stroke: "#c2185b" };
    case "dark":
      radial("#2a2a2a", "#000000");
      ctx.strokeStyle = "rgba(255,255,255,0.05)"; ctx.lineWidth = 2;
      for (let x = -S; x < S; x += 40) { ctx.beginPath(); ctx.moveTo(x, S); ctx.lineTo(x + S, 0); ctx.stroke(); }
      ctx.fillStyle = "#e0e0e0"; ctx.fillRect(S / 2 - 160, 330, 320, 4); ctx.fillRect(S / 2 - 160, 760, 320, 4);
      return { fill: "#ffffff", glow: "rgba(255,255,255,0.5)", blur: 20, sub: "#9e9e9e" };
    case "rainbow": {
      radial("#1d1d3a", "#06060f");
      const colors = ["#ff0000", "#ff7f00", "#ffff00", "#00ff00", "#00bfff", "#4b0082", "#ee82ee"];
      ctx.lineWidth = 14; colors.forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(S / 2, S + 150, 700 - i * 18, Math.PI, 2 * Math.PI); ctx.stroke(); }); ctx.globalAlpha = 1;
      const g = ctx.createLinearGradient(150, 0, S - 150, 0); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return { fill: g, glow: "rgba(255,255,255,0.4)", blur: 20, sub: "#ffffff" };
    }
    case "islamic":
    default:
      radial("#0b3d2e", "#021510");
      ctx.fillStyle = "rgba(255,215,0,0.5)"; for (let i = 0; i < 40; i++) star(ctx, rand(40, S - 40), rand(40, S * 0.45), rand(3, 8));
      // crescent moon: cut on its own small layer, so the background stays untouched
      if (!hasPhoto) {
        const { createCanvas } = require("canvas");
        const m = createCanvas(300, 300), mx = m.getContext("2d");
        mx.fillStyle = "#ffd700"; mx.beginPath(); mx.arc(150, 150, 90, 0, Math.PI * 2); mx.fill();
        mx.globalCompositeOperation = "destination-out"; mx.beginPath(); mx.arc(190, 130, 80, 0, Math.PI * 2); mx.fill();
        ctx.save(); ctx.shadowColor = "#ffd700"; ctx.shadowBlur = 30; ctx.drawImage(m, S / 2 - 160, 50); ctx.restore();
        ctx.fillStyle = "#ffd700"; star(ctx, S / 2 + 60, 190, 26);
      }
      ctx.strokeStyle = "rgba(255,215,0,0.6)"; ctx.lineWidth = 4; ctx.strokeRect(50, 50, S - 100, S - 100);
      return { fillStops: ["#fff7c2", "#ffd700", "#c9a227"], glow: "rgba(255,215,0,0.5)", blur: 25, sub: "#d7f5e6", stroke: "#1b3a2a" };
  }
}

// break a long name into 1-2 lines and find the biggest font that fits
function layoutName(ctx, name, maxW) {
  let lines = [name];
  const words = name.split(" ");
  const fits = (ls, size) => { ctx.font = `bold ${size}px Sans`; return ls.every(l => ctx.measureText(l).width <= maxW); };
  let size = 220;
  while (size > 60 && !fits(lines, size)) size -= 4;
  if (size < 130 && words.length > 1) {          // too small on one line: try two lines
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      let s2 = 200; while (s2 > 60 && !fits(two, s2)) s2 -= 4;
      if (!best || s2 > best.size) best = { lines: two, size: s2 };
    }
    if (best && best.size > size) { lines = best.lines; size = best.size; }
  }
  // couple names: keep the heart with the first name ("Ali ♥" / "Uzma"), never at the start of a line
  if (lines.length == 2 && name.includes(" ♥ ")) {
    const [a, b] = name.split(" ♥ ");
    lines = [`${a} ♥`, b];
    while (size > 60 && !fits(lines, size)) size -= 4;
  }
  return { lines, size };
}

async function drawDP({ name, sub, style, avatar, background }) {
  const { createCanvas, loadImage } = require("canvas");
  const c = createCanvas(SIZE, SIZE), ctx = c.getContext("2d");
  const look = paintStyle(ctx, style, !!avatar || !!background);
  if (background) {
    // the photo covers the designed background, with a little of the style's colour showing through
    const bg = await loadImage(background), s = Math.min(bg.width, bg.height);
    ctx.globalAlpha = 0.82;
    ctx.drawImage(bg, (bg.width - s) / 2, (bg.height - s) / 2, s, s, 0, 0, SIZE, SIZE);
    ctx.globalAlpha = 1;
    // darker toward the name, so it is always easy to read
    const shade = ctx.createLinearGradient(0, 0, 0, SIZE);
    shade.addColorStop(0, "rgba(0,0,0,0.15)"); shade.addColorStop(0.45, "rgba(0,0,0,0.35)"); shade.addColorStop(1, "rgba(0,0,0,0.65)");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, SIZE, SIZE);
  }

  let nameTop = SIZE / 2 + 40;
  if (avatar) {                                   // round photo above the name
    const img = await loadImage(avatar), r = 190, cx = SIZE / 2, cy = style == "islamic" || style == "gold" || style == "love" ? 400 : 330;
    ctx.save(); ctx.shadowColor = look.glow; ctx.shadowBlur = 40; ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    const s = Math.min(img.width, img.height); ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    nameTop = cy + r + 45;   // the name starts just below the photo (never on top of it)
  }

  const { lines, size } = layoutName(ctx, name, SIZE - 160);
  const realSize = avatar ? Math.min(size, 150) : size;
  ctx.font = `bold ${realSize}px Sans`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const lineH = realSize * 1.05, total = lineH * lines.length;
  let y = avatar ? nameTop + lineH / 2 : SIZE / 2 + 30 - total / 2 + lineH / 2;
  for (const l of lines) {
    ctx.save(); ctx.shadowColor = look.glow; ctx.shadowBlur = look.blur;
    if (look.stroke) { ctx.lineWidth = Math.max(4, realSize / 18); ctx.strokeStyle = look.stroke; ctx.strokeText(l, SIZE / 2, y); }
    // top-to-bottom colours are fitted to where this line really is (it moves down when there is a photo)
    if (look.fillStops) { const g = ctx.createLinearGradient(0, y - realSize / 2, 0, y + realSize / 2); look.fillStops.forEach((c, i) => g.addColorStop(i / (look.fillStops.length - 1), c)); ctx.fillStyle = g; }
    else ctx.fillStyle = look.fill;
    ctx.fillText(l, SIZE / 2, y);
    ctx.restore();
    y += lineH;
  }
  if (sub) {
    ctx.font = `${Math.max(34, Math.min(64, realSize * 0.35))}px Sans`;
    let sz = parseInt(ctx.font); while (ctx.measureText(sub).width > SIZE - 200 && sz > 26) { sz -= 2; ctx.font = `${sz}px Sans`; }
    ctx.fillStyle = background ? "#f5f5f5" : look.sub; ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = background ? 12 : 8;
    ctx.fillText(sub, SIZE / 2, Math.min(y + 30, SIZE - 120));
  }
  return c.toBuffer("image/png");
}

module.exports.run = async function ({ api, event, args, Users }) {
  const { threadID, messageID, senderID } = event;
  const p = global.config.PREFIX;
  const input = (args || []).join(" ").trim();
  if (/^(styles?|themes?|list|help|kinds?)$/i.test(input))
    return api.sendMessage(`🎨 Kinds of DP:\n• boy, girl, couple, sad, love\n• ${NAMES.filter(n => n != "love").join(", ")}\n\nExamples:\n${p}namedp boy | Shayan\n${p}namedp girl | Ayesha\n${p}namedp sad\n${p}namedp love\n${p}namedp couple Ali and Uzma\n${p}namedp Ali | gold | Attitude King\n${p}namedp Hansal | love | photo   (adds your picture)\n${p}namedp Ali | dark | plain   (no background photo)`, threadID, messageID);

  const mentionIDs = Object.keys(event.mentions || {});
  const uid = mentionIDs[0] || (event.type == "message_reply" && event.messageReply ? event.messageReply.senderID : senderID);
  let text = input;
  for (const id of mentionIDs) text = text.replace(event.mentions[id], "");

  // the kind can be the first word ("boy Shayan", "boy | Shayan") or any part ("Shayan | boy")
  let parts = text.split("|").map(x => x.trim()).filter(Boolean);
  let kind = null;
  if (parts.length) { const first = parts[0].split(/\s+/); const k = kindOf(first[0]); if (k) { kind = k; parts[0] = first.slice(1).join(" "); } }
  const PHOTO = ["photo", "pic", "dp", "picture", "tasveer"], PLAIN = ["plain", "simple", "nobg"];
  const lower = parts.map(x => x.toLowerCase());
  const withPhoto = lower.some(x => PHOTO.includes(x));
  const plainDesign = lower.some(x => PLAIN.includes(x));
  let look = null;   // a style word next to the kind changes only the look, e.g. "boy | Shayan | neon"
  for (const x of lower) { const k = kindOf(x); if (!k) continue; if (!kind) kind = k; else if (NAMES.includes(k) && k != kind) look = k; }
  parts = parts.filter(x => x && !kindOf(x) && !PHOTO.includes(x.toLowerCase()) && !PLAIN.includes(x.toLowerCase()));
  if (!kind) kind = NAMES[Math.floor(Math.random() * NAMES.length)];
  const looks = KINDS[kind].looks;
  const style = look || looks[Math.floor(Math.random() * looks.length)];

  // "ayesha" -> "Ayesha" (only words typed all in small letters; styled names like "BuTt" stay as typed)
  const nice = (n) => String(n || "").split(" ").map(w => w && w == w.toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w).join(" ");
  const myName = async (id) => { try { return plain(await Users.getNameUser(id)); } catch (e) { return ""; } };
  let name, sub = "";
  if (kind == "couple") {
    // "Ali and Uzma", "Ali | Uzma", "@Uzma" (you + Uzma), "Uzma" (you + Uzma)
    let names = parts.length >= 2 ? parts.slice(0, 2) : String(parts[0] || "").split(/\s+(?:and|aur|or|with|n)\s+|\s*[&+♥❤]\s*/i).filter(Boolean);
    names = names.map(plain).filter(Boolean);
    if (names.length < 2 && mentionIDs[0]) names.push(plain(String(event.mentions[mentionIDs[0]]).replace(/^@/, "")) || await myName(mentionIDs[0]));
    if (names.length < 2) names.unshift(await myName(senderID));
    names = names.filter(Boolean).slice(0, 2);
    if (names.length < 2) return api.sendMessage(`Write two names, e.g. ${p}namedp couple Ali and Uzma`, threadID, messageID);
    name = `${nice(names[0]).slice(0, 18)} ♥ ${nice(names[1]).slice(0, 18)}`;
    sub = plain(parts.slice(2).join(" | ")).slice(0, 60);
  } else {
    name = nice(plain(parts[0])) || await myName(uid);
    if (!name) return api.sendMessage(`Write a name, e.g. ${p}namedp boy | Shayan\nAll kinds: ${p}namedp styles`, threadID, messageID);
    name = name.slice(0, 40);
    sub = plain(parts.slice(1).join(" | ")).slice(0, 60);
  }

  const fs = require("fs"), path = require("path");
  const file = path.join(__dirname, "cache", `namedp_${Date.now()}_${Math.floor(Math.random() * 1e6)}.png`);
  try {
    api.setMessageReaction("⌛", messageID, () => { }, true);
    const avatar = withPhoto ? await require("../../utils/pairgif.js").getAvatar(api, uid) : null;
    const background = plainDesign ? null : await backgroundPhoto(kind);
    fs.writeFileSync(file, await drawDP({ name, sub, style, avatar, background }));
    api.setMessageReaction("✅", messageID, () => { }, true);
    return api.sendMessage({ body: `🖼️ Your ${KINDS[kind].label} DP is ready!\nMore kinds: ${p}namedp styles`, attachment: fs.createReadStream(file) }, threadID, () => { try { fs.unlinkSync(file); } catch (e) { } }, messageID);
  } catch (e) {
    try { fs.unlinkSync(file); } catch (err) { }
    console.log(`[ namedp ] Failed: ${e.message}`);
    api.setMessageReaction("❌", messageID, () => { }, true);
    return api.sendMessage("Couldn't make the picture, please try again in a little while.", threadID, messageID);
  }
};

module.exports.drawDP = drawDP;
module.exports.backgroundPhoto = backgroundPhoto;
module.exports.STYLES = NAMES;
