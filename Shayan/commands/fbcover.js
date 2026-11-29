module.exports.config = {
  name: "fbcover",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
  description: "Make a Facebook cover photo with your picture, name and a line of text",
  commandCategory: "image",
  usages: "[name] | [text] | [theme]  — or @tag someone — or: themes",
  cooldowns: 10
};

// Made by the bot itself with canvas (the old version used websites that are gone).
const THEMES = {
  dark:   { bg: ["#0f0c29", "#302b63", "#24243e"], accent: "#00e5ff", text: "#ffffff", sub: "#b8c7ff" },
  blue:   { bg: ["#0052d4", "#4364f7", "#6fb1fc"], accent: "#ffffff", text: "#ffffff", sub: "#e3f0ff" },
  pink:   { bg: ["#ff5f9e", "#ff8fb1", "#ffc3d8"], accent: "#ffffff", text: "#ffffff", sub: "#fff0f6" },
  gold:   { bg: ["#1a1a1a", "#3a2d0f", "#8a6d1d"], accent: "#ffd700", text: "#ffe680", sub: "#f5e6b3" },
  green:  { bg: ["#0f3d2e", "#11998e", "#38ef7d"], accent: "#eaffef", text: "#ffffff", sub: "#e6fff0" },
  purple: { bg: ["#41295a", "#6a3093", "#a044ff"], accent: "#f3d1ff", text: "#ffffff", sub: "#efd9ff" },
  red:    { bg: ["#3a0000", "#8e0e00", "#e52d27"], accent: "#ffd1d1", text: "#ffffff", sub: "#ffe0e0" },
  sky:    { bg: ["#2193b0", "#6dd5ed", "#c9f1ff"], accent: "#ffffff", text: "#073b4c", sub: "#0b4f63" }
};
const NAMES = Object.keys(THEMES);

// fancy letters (𝐒𝐡𝐚𝐲𝐚𝐧) -> normal letters, and no emojis: the server fonts can't draw them
const plain = (s) => String(s || "").normalize("NFKC").replace(/[\p{Extended_Pictographic}‍️]/gu, "").replace(/\s+/g, " ").trim();

function fitFont(ctx, text, weight, maxSize, minSize, maxWidth) {
  let size = maxSize;
  do { ctx.font = `${weight} ${size}px Sans`; if (ctx.measureText(text).width <= maxWidth) break; size -= 2; } while (size > minSize);
  return size;
}

async function drawCover({ avatar, name, line, extra, theme }) {
  const { createCanvas, loadImage } = require("canvas");
  const W = 1640, H = 624, t = THEMES[theme];
  const c = createCanvas(W, H), ctx = c.getContext("2d");

  // background: gradient + soft circles + thin diagonal lines
  const g = ctx.createLinearGradient(0, 0, W, H);
  t.bg.forEach((col, i) => g.addColorStop(i / (t.bg.length - 1), col));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.10; ctx.fillStyle = "#ffffff";
  [[1450, 90, 230], [1250, 560, 170], [120, 560, 140], [900, -40, 120]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
  ctx.globalAlpha = 0.06; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  for (let x = -H; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); }
  ctx.globalAlpha = 1;

  // round profile picture with a glowing ring
  const cx = 330, cy = 312, r = 190;
  ctx.save(); ctx.shadowColor = t.accent; ctx.shadowBlur = 45;
  ctx.beginPath(); ctx.arc(cx, cy, r + 12, 0, Math.PI * 2); ctx.fillStyle = t.accent; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const img = await loadImage(avatar);
  const s = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // text block
  const left = 620, maxW = W - left - 70;
  ctx.textBaseline = "alphabetic"; ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
  ctx.fillStyle = t.text; fitFont(ctx, name, "bold", 104, 44, maxW); ctx.fillText(name, left, line ? 300 : 345);
  // accent bar under the name
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.fillStyle = t.accent;
  ctx.fillRect(left, line ? 330 : 375, 150, 8);
  if (line) { ctx.fillStyle = t.sub; fitFont(ctx, line, "", 52, 26, maxW); ctx.fillText(line, left, 410); }
  if (extra) { ctx.fillStyle = t.sub; ctx.globalAlpha = 0.85; fitFont(ctx, extra, "", 34, 20, maxW); ctx.fillText(extra, left, line ? 470 : 440); ctx.globalAlpha = 1; }
  return c.toBuffer("image/png");
}

module.exports.run = async function ({ api, event, args, Users }) {
  const { threadID, messageID, senderID } = event;
  const p = global.config.PREFIX;
  const input = (args || []).join(" ").trim();
  if (/^(themes?|list|help)$/i.test(input))
    return api.sendMessage(`🎨 Themes: ${NAMES.join(", ")}\n\nHow to use:\n${p}fbcover  (your name, random theme)\n${p}fbcover Name | Your line | blue\n${p}fbcover @tag | Best friend | pink`, threadID, messageID);

  // whose picture: tagged person, the person you replied to, or you
  const mentionIDs = Object.keys(event.mentions || {});
  const uid = mentionIDs[0] || (event.type == "message_reply" && event.messageReply ? event.messageReply.senderID : senderID);
  let text = input;
  for (const id of mentionIDs) text = text.replace(event.mentions[id], "");   // remove "@Name" from the text

  // "name | line | theme" (any part may be left out; a theme name can be anywhere)
  let parts = text.split("|").map(x => x.trim()).filter(Boolean);
  let theme = parts.map(x => x.toLowerCase()).find(x => NAMES.includes(x));
  parts = parts.filter(x => x.toLowerCase() !== theme);
  if (!theme) theme = NAMES[Math.floor(Math.random() * NAMES.length)];
  let name = plain(parts[0]);
  if (!name) { try { name = plain(await Users.getNameUser(uid)); } catch (e) { } }
  if (!name) name = "Facebook User";
  const line = plain(parts[1]), extra = plain(parts.slice(2).join(" | "));

  const fs = require("fs"), path = require("path");
  const file = path.join(__dirname, "cache", `fbcover_${Date.now()}_${Math.floor(Math.random() * 1e6)}.png`);
  try {
    api.setMessageReaction("⌛", messageID, () => { }, true);
    const avatar = await require("../../utils/pairgif.js").getAvatar(api, uid);
    fs.writeFileSync(file, await drawCover({ avatar, name, line, extra, theme }));
    api.setMessageReaction("✅", messageID, () => { }, true);
    return api.sendMessage({ body: `🖼️ Your Facebook cover is ready! (theme: ${theme})\nOther themes: ${p}fbcover themes`, attachment: fs.createReadStream(file) }, threadID, () => { try { fs.unlinkSync(file); } catch (e) { } }, messageID);
  } catch (e) {
    try { fs.unlinkSync(file); } catch (err) { }
    console.log(`[ fbcover ] Failed: ${e.message}`);
    api.setMessageReaction("❌", messageID, () => { }, true);
    return api.sendMessage("Couldn't make the cover, please try again in a little while.", threadID, messageID);
  }
};

module.exports.drawCover = drawCover;
module.exports.THEMES = NAMES;
