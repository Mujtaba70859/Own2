module.exports.config = {
    name: "ai",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
    description: "Ask the AI anything (Gemini, or Groq when Gemini is not available)",
    commandCategory: "ai",
    usages: "[question] (or reply to a message with #ai [question])",
    cooldowns: 3
};

// The old free API this command used (blackboxai on onrender) is gone (404),
// so it now uses the bot's own AI chain: utils/gemini.js (Gemini -> Groq).
const SYSTEM = [
    "You are a helpful, friendly assistant inside a Facebook Messenger group bot.",
    "Answer in the same language and script the user writes in (English, Urdu, Roman Urdu, Hindi...).",
    "Keep answers clear and reasonably short for chat; use lists only when they really help.",
    "You may talk about any topic, but never produce sexual/18+ content; politely refuse that.",
    "Be respectful about all religions; treat Islam with respect."
].join(" ");

module.exports.run = async function ({ api, event, args }) {
    const { threadID, messageID } = event;
    let question = args.join(" ").trim();
    // reply to a message with "#ai ..." to ask about that message
    const quoted = event.type == "message_reply" && event.messageReply && event.messageReply.body ? event.messageReply.body.trim() : "";
    if (!question && !quoted) return api.sendMessage(`Ask me something, e.g. ${global.config.PREFIX}ai what is the capital of Japan?`, threadID, messageID);
    if (quoted) question = `${question || "Explain this"}\n\nMessage:\n"""${quoted.slice(0, 3000)}"""`;

    api.setMessageReaction("⌛", messageID, () => { }, true);
    const res = await require("../../utils/gemini.js").ask({
        system: SYSTEM,
        messages: [{ role: "user", text: question.slice(0, 6000) }],
        temperature: 0.7,
        maxOutputTokens: 1500
    });
    if (res.text) {
        api.setMessageReaction("✅", messageID, () => { }, true);
        // Messenger doesn't show markdown: drop **bold**, __bold__, # headings and ``` fences
        const clean = res.text.trim()
            .replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1")
            .replace(/^#{1,6}\s+/gm, "").replace(/^```[a-z]*\s*$/gim, "");
        return api.sendMessage(clean.slice(0, 9000), threadID, messageID);
    }
    api.setMessageReaction("❌", messageID, () => { }, true);
    console.log(`[ ai ] No answer: ${res.error}${res.detail ? " " + res.detail : ""}`);
    const msg = res.error == "nokey" ? "AI is not set up yet (no API key)."
        : res.error == "busy" ? "The AI is busy right now, please try again in a minute."
        : "Couldn't get an answer, please try again later.";
    return api.sendMessage(msg, threadID, messageID);
};
