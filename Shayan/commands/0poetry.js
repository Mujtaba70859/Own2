module.exports.config = {
  name: "poetry",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
  description: "Shayari by mood: the bot asks which kind (sad, romantic, friendship...) and sends a fresh one with emojis",
  commandCategory: "group",
  usages: "poetry | poetry sad / romantic / dosti / attitude ... (also works without the prefix)",
  cooldowns: 5,
};

// Moods people can ask for (English + Roman Urdu words). emoji = the feel of that mood.
const MOODS = {
  sad:          { label: "Sad 😢",          emoji: "💔🥀😢", words: ["sad", "dukh", "dukhi", "udaas", "udas", "gham", "ghum", "rona", "tanha", "tanhai", "alone", "dard"] },
  romantic:     { label: "Romantic ❤️",     emoji: "❤️🌹😍", words: ["romantic", "love", "pyar", "pyaar", "ishq", "mohabbat", "muhabbat", "mehboob", "jaan", "dil"] },
  broken:       { label: "Broken heart 💔", emoji: "💔🖤🥺", words: ["broken", "breakup", "bewafa", "bewafai", "dhoka", "toota", "tuta", "judai"] },
  friendship:   { label: "Friendship 🤝",   emoji: "🤝💛😊", words: ["friend", "friendship", "dost", "dosti", "yaar", "yari", "yaari"] },
  attitude:     { label: "Attitude 😎",     emoji: "😎🔥👑", words: ["attitude", "swag", "akad", "rob", "royal"] },
  motivational: { label: "Motivation 💪",   emoji: "💪🌟🔥", words: ["motivation", "motivational", "himmat", "hosla", "kamyabi", "success", "zindagi", "life"] },
  funny:        { label: "Funny 😂",        emoji: "😂🤣😜", words: ["funny", "mazahiya", "mazaq", "comedy", "hasi", "joke"] },
  islamic:      { label: "Islamic 🤲",      emoji: "🤲🕌✨", words: ["islamic", "islam", "deeni", "allah", "naat", "dua", "rab", "khuda"] },
  family:       { label: "Maa / Family 👨‍👩‍👧", emoji: "🤍🏡🙏", words: ["maa", "ammi", "mother", "baap", "abbu", "father", "family", "ghar", "walid", "walida"] },
  jaun:         { label: "Jaun Elia 🖋️",    emoji: "🖋️🥀🚬", words: ["jaun", "john", "jon", "jon elia", "elia", "eliya", "jaunelia", "جون"] },
};

// Jaun Elia ke asal sher (AI se nahi: AI apne banaye sher un ke naam se likh deta hai)
const JAUN = [
  "میں بھی بہت عجیب ہوں اتنا عجیب ہوں کہ بس\nخود کو تباہ کر لیا اور ملال بھی نہیں",
  "کتنی دلکش ہو تم کتنا دل جو ہوں میں\nکیا ستم ہے کہ ہم لوگ مر جائیں گے",
  "شاید مجھے کسی سے محبت نہیں ہوئی\nلیکن یقین سب کو دلاتا رہا ہوں میں",
  "کون اس گھر کی دیکھ بھال کرے\nروز اک چیز ٹوٹ جاتی ہے",
  "یہ مجھے چین کیوں نہیں پڑتا\nایک ہی شخص تھا جہان میں کیا",
  "علاج یہ ہے کہ مجبور کر دیا جاؤں\nوگرنہ یوں تو کسی کی نہیں سنی میں نے",
  "زندگی کس طرح بسر ہوگی\nدل نہیں لگ رہا محبت میں",
  "اب نہیں کوئی بات خطرے کی\nاب سبھی کو سبھی سے خطرہ ہے",
  "بہت نزدیک آتی جا رہی ہو\nبچھڑنے کا ارادہ کر لیا کیا",
  "جو گزاری نہ جا سکی ہم سے\nہم نے وہ زندگی گزاری ہے",
  "کیسے کہیں کہ تجھ کو بھی ہم سے ہے واسطہ کوئی\nتو نے تو ہم سے آج تک کوئی گلہ نہیں کیا",
  "مستقل بولتا ہی رہتا ہوں\nکتنا خاموش ہوں میں اندر سے",
  "میں رہا عمر بھر جدا خود سے\nیاد میں خود کو عمر بھر آیا",
  "ہم کو یاروں نے یاد بھی نہ رکھا\nجونؔ یاروں کے یار تھے ہم تو",
  "اپنا رشتہ زمیں سے ہی رکھو\nکچھ نہیں آسمان میں رکھا",
  "کیا تکلف کریں یہ کہنے میں\nجو بھی خوش ہے ہم اس سے جلتے ہیں",
  "حاصلِ کن ہے یہ جہانِ خراب\nیہی ممکن تھا اتنی عجلت میں",
  "نیا اک رشتہ پیدا کیوں کریں ہم\nبچھڑنا ہے تو جھگڑا کیوں کریں ہم",
  "خموشی سے ادا ہو رسمِ دوری\nکوئی ہنگامہ برپا کیوں کریں ہم",
  "نہیں دنیا کو جب پروا ہماری\nتو پھر دنیا کی پروا کیوں کریں ہم",
  "اور تو کیا تھا بیچنے کے لیے\nاپنی آنکھوں کے خواب بیچے ہیں",
  "دل کی تکلیف کم نہیں کرتے\nاب کوئی شکوہ ہم نہیں کرتے",
  "ایک ہی حادثہ تو ہے اور وہ یہ کہ آج تک\nبات نہیں کہی گئی بات نہیں سنی گئی",
  "ساری دنیا کے غم ہمارے ہیں\nاور ستم یہ کہ ہم تمہارے ہیں",
  "گاہے گاہے بس اب یہی ہو کیا\nتم سے مل کر بہت خوشی ہو کیا",
  "اب مری کوئی زندگی ہی نہیں\nاب بھی تم میری زندگی ہو کیا",
  "کیا کہا عشق جاودانی ہے!\nآخری بار مل رہی ہو کیا",
  "اس گلی نے یہ سن کے صبر کیا\nجانے والے یہاں کے تھے ہی نہیں",
  "جان لیوا تھیں خواہشیں ورنہ\nوصل سے انتظار اچھا تھا",
  "کس لیے دیکھتی ہو آئینہ\nتم تو خود سے بھی خوبصورت ہو",
  "ہم جی رہے ہیں کوئی بہانہ کیے بغیر\nاس کے بغیر اس کی تمنا کیے بغیر",
  "میں جو ہوں جونؔ ایلیا ہوں جناب\nاس کا بے حد لحاظ کیجئے گا",
  "یوں جو تکتا ہے آسمان کو تو\nکوئی رہتا ہے آسمان میں کیا",
  "بولتے کیوں نہیں مرے حق میں\nآبلے پڑ گئے زبان میں کیا",
  "کتنے عیش سے رہتے ہوں گے کتنے اتراتے ہوں گے\nجانے کیسے لوگ وہ ہوں گے جو اس کو بھاتے ہوں گے",
  "ٹھیک ہے خود کو ہم بدلتے ہیں\nشکریہ مشورت کا چلتے ہیں",
  "وہ جو نہ آنے والا ہے نا اس سے مجھ کو مطلب تھا\nآنے والوں سے کیا مطلب آتے ہیں آتے ہوں گے",
  "تم جب آؤ گی تو کھویا ہوا پاؤ گی مجھے\nمیری تنہائی میں خوابوں کے سوا کچھ بھی نہیں"
];
const jaunSher = () => "🖋️ " + JAUN[Math.floor(Math.random() * JAUN.length)].replace("\n", "\n🥀 ") + "\n\n— جونؔ ایلیا";
const ORDER = Object.keys(MOODS);

function findMood(text) {
  const t = String(text || "").toLowerCase();
  const n = parseInt(t, 10);
  if (n >= 1 && n <= ORDER.length) return ORDER[n - 1];
  for (const key of ORDER) if (MOODS[key].words.some(w => new RegExp(`(^|\\s)${w}`, "i").test(t))) return key;
  return null;
}

async function makeShayri(mood) {
  const m = MOODS[mood];
  if (mood === "jaun") return jaunSher();
  try {
    const res = await require("../../utils/gemini.js").ask({
      system: [
        "You are a skilled Urdu poet writing for a Pakistani Messenger group.",
        "Write ONE short original shayari (2 or 4 lines) in proper Urdu script (اردو, Nastaliq/Arabic letters).",
        "Never use Roman Urdu (English letters) and never use Hindi/Devanagari.",
        "Put fitting emojis at the start and the end of lines, matching the mood.",
        "Reply with only the shayari: no title, no explanation, no quotes, no poet name.",
        "Never write sexual/18+ content. Be respectful about religion."
      ].join(" "),
      messages: [{ role: "user", text: `Mood: ${m.label}. Make it touching and natural, the way people share shayari on WhatsApp/Facebook.` }],
      temperature: 1.0,
      maxOutputTokens: 2000   // the Groq model "thinks" first; a small limit cuts the shayari off or leaves it empty
    });
    if (res.text) return res.text.trim().replace(/\*\*(.+?)\*\*/g, "$1").replace(/^["'“]|["'”]$/g, "");
  } catch (e) { console.log(`[ poetry ] AI failed: ${e.message}`); }
  return jaunSher();   // AI not available: Urdu mein Jaun Elia ka sher (purani Roman list ab use nahi hoti)
}

async function send(api, event, mood) {
  api.setMessageReaction("⌛", event.messageID, () => { }, true);
  const text = await makeShayri(mood);
  api.setMessageReaction(MOODS[mood].emoji.split(/(?=\p{Extended_Pictographic})/u)[0] || "❤", event.messageID, () => { }, true);
  // Jaun Elia ke sher ke neeche shayar ka naam pehle se hai
  return api.sendMessage(mood === "jaun" ? text : `${text}\n\n— ${MOODS[mood].label}`, event.threadID, event.messageID);
}

function ask(api, event) {
  const p = global.config.PREFIX;
  const list = ORDER.map((k, i) => `${i + 1}. ${MOODS[k].label}`).join("\n");
  return api.sendMessage(`📜 Which shayari should I send?\n\n${list}\n\nReply to this message with a number or a word (e.g. sad, pyar, dosti).\nTip: ${p}poetry sad`, event.threadID, (err, info) => {
    if (err || !info) return;
    global.client.handleReply.push({ name: module.exports.config.name, messageID: info.messageID, author: String(event.senderID) });
  }, event.messageID);
}

// "#poetry" or "#poetry sad"
module.exports.run = function ({ api, event, args }) {
  const mood = findMood((args || []).join(" "));
  return mood ? send(api, event, mood) : ask(api, event);
};

// "poetry" / "poetry sad" written WITHOUT the prefix works the same
module.exports.handleEvent = function ({ api, event }) {
  const text = String(event.body || "").trim();
  const m = text.match(/^poetry(?:\s+(.*))?$/i);
  if (!m) return;
  const mood = findMood(m[1] || "");
  return mood ? send(api, event, mood) : ask(api, event);
};

// the reply to "Which shayari should I send?"
module.exports.handleReply = async function ({ api, event, handleReply }) {
  const mood = findMood(event.body);
  if (!mood) return api.sendMessage(`I didn't get that 🙂 Reply with a number (1-${ORDER.length}) or a word like sad, pyar, dosti, attitude.`, event.threadID, event.messageID);
  const i = global.client.handleReply.findIndex(h => h.messageID == handleReply.messageID);
  if (i > -1) global.client.handleReply.splice(i, 1);
  return send(api, event, mood);
};
