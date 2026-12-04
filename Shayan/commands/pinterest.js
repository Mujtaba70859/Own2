module.exports.config = {
    name: "pinterest",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
    description: "Pinterest se pictures search karo",
    commandCategory: "Search",
    usages: "[text] - [kitni pictures, 1-10]",
    cooldowns: 5,
};

module.exports.run = async function ({ api, event, args }) {
    const fs = require("fs-extra");
    const path = require("path");
    const { searchPinterest, downloadImage } = require("../../utils/pinterest.js");
    const { threadID, messageID } = event;
    const prefix = global.config.PREFIX || "#";

    const input = args.join(" ").trim();
    if (!input) return api.sendMessage("🔎 Please write what to search.\nExample: " + prefix + "pinterest cute cat - 5", threadID, messageID);

    // "cute cat - 5" -> query "cute cat", 5 pictures. "-" na ho to 6 pictures.
    let query = input, count = 6;
    const dash = input.lastIndexOf("-");
    if (dash > 0 && /^\s*\d+\s*$/.test(input.slice(dash + 1))) {
        query = input.slice(0, dash).trim();
        count = parseInt(input.slice(dash + 1));
    }
    count = Math.min(Math.max(count || 6, 1), 10);
    if (!query) return api.sendMessage("🔎 Please write what to search.\nExample: " + prefix + "pinterest cute cat - 5", threadID, messageID);

    let urls;
    try { urls = await searchPinterest(query, 25); }
    catch (e) { return api.sendMessage("⚠️ Pinterest se connect nahi ho saka, thori der baad try karo.", threadID, messageID); }
    if (!urls.length) return api.sendMessage("❌ \"" + query + "\" ki koi picture nahi mili.", threadID, messageID);

    const cacheDir = path.join(__dirname, "cache");
    fs.ensureDirSync(cacheDir);
    const files = [];
    for (const url of urls) {                       // koi picture fail ho to agli le lo
        if (files.length >= count) break;
        try {
            const buf = await downloadImage(url);
            const file = path.join(cacheDir, "pin_" + Date.now() + "_" + files.length + (url.endsWith(".png") ? ".png" : ".jpg"));
            fs.writeFileSync(file, buf);
            files.push(file);
        } catch (e) {}
    }
    if (!files.length) return api.sendMessage("⚠️ Pictures download nahi ho sakin, dobara try karo.", threadID, messageID);

    const cleanup = () => files.forEach(f => { try { fs.unlinkSync(f); } catch (e) {} });
    return api.sendMessage({
        body: "📌 Pinterest: " + query + " (" + files.length + " pictures)",
        attachment: files.map(f => fs.createReadStream(f))
    }, threadID, cleanup, messageID);
};
