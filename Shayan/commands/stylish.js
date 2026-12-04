module.exports.config = {
	name: "stylish",
	version: "1.1.0",
	hasPermssion: 0,
	credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
	description: "Kisi bhi naam ke stylish versions (FB name + bio)",
	commandCategory: "other",
	usages: "stylish <naam>",
	cooldowns: 5
};

// Unicode font: capital A, small a aur 0 ka code point; exceptions = wo harf jo alag jagah par hain
function font(upper, lower, digit, exceptions = {}) {
	return (text) => Array.from(text).map(ch => {
		if (exceptions[ch]) return exceptions[ch];
		const c = ch.codePointAt(0);
		if (c >= 65 && c <= 90 && upper) return String.fromCodePoint(upper + c - 65);
		if (c >= 97 && c <= 122 && lower) return String.fromCodePoint(lower + c - 97);
		if (c >= 48 && c <= 57 && digit) return String.fromCodePoint(digit + c - 48);
		return ch;
	}).join("");
}
function mapChars(from, to) {
	const a = Array.from(from), b = Array.from(to);
	return (text) => Array.from(text).map(ch => { const i = a.indexOf(ch); return i < 0 ? ch : b[i]; }).join("");
}
const combine = (mark) => (text) => Array.from(text).map(ch => ch === " " ? ch : ch + mark).join("");

const bold = font(0x1D400, 0x1D41A, 0x1D7CE);
const italic = font(0x1D434, 0x1D44E, 0, { h: "ℎ" });
const boldItalic = font(0x1D468, 0x1D482, 0x1D7CE);
const script = font(0x1D4D0, 0x1D4EA, 0x1D7CE);
const fraktur = font(0x1D56C, 0x1D586, 0x1D7CE);
const doubleStruck = font(0x1D538, 0x1D552, 0x1D7D8, { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" });
const sansBold = font(0x1D5D4, 0x1D5EE, 0x1D7EC);
const sansBoldItalic = font(0x1D63C, 0x1D656, 0x1D7EC);
const sansItalic = font(0x1D608, 0x1D622, 0);
const lambda = (t) => t.toUpperCase().replace(/A/g, "Λ");
const mono = font(0x1D670, 0x1D68A, 0x1D7F6);
const fullwidth = font(0xFF21, 0xFF41, 0xFF10);
const circled = font(0x24B6, 0x24D0, 0, { "0": "⓪" });
const negCircled = (t) => font(0x1F150, 0x1F150, 0)(t);
const smallCaps = mapChars("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
	"ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ");

// "aá eé" jaisi list se map banata hai (har jor: asal harf + naya harf)
function pairs(list) {
	const m = {};
	list.split(/\s+/).filter(Boolean).forEach(p => { const [a, b] = Array.from(p); m[a] = b; });
	return (text) => Array.from(text).map(ch => m[ch] || ch).join("");
}
const both = (lower) => lower + " " + lower.split(/\s+/).filter(Boolean).map(p => Array.from(p).map(c => c.toUpperCase()).join("")).join(" ");

// --- FB profile name ke liye: sirf asal Latin haroof (accent wale), koi symbol nahi ---
const vAcute = pairs(both("aá eé ií oó uú yý"));
const vUmlaut = pairs(both("aä eë iï oö uü yÿ"));
const vCirc = pairs(both("aâ eê iî oô uû yŷ"));
const vGrave = pairs(both("aà eè iì oò uù yỳ"));
const vTilde = pairs(both("aã eẽ iĩ oõ uũ yỹ nñ"));
const fAcute = pairs(both("aá eé ií oó uú yý nń sś zź cć lĺ rŕ gǵ kḱ wẃ"));
const fCaron = pairs(both("aǎ eě iǐ oǒ uǔ cč dď gǧ hȟ kǩ lľ nň rř sš tť zž"));
const fDot = pairs("aȧ bḃ cċ dḋ eė fḟ gġ hḣ mṁ nṅ oȯ pṗ rṙ sṡ tṫ wẇ xẋ yẏ zż AȦ BḂ CĊ DḊ EĖ FḞ GĠ HḢ IÍ MṀ NṄ OȮ PṖ RṘ SṠ TṪ WẆ XẊ YẎ ZŻ");
const fCedilla = pairs(both("aą cç eę gģ kķ lļ nņ rŗ sş tţ uų"));
const fStroke = pairs("oø dđ lł hħ bƀ iɨ zƶ tŧ OØ DĐ LŁ HĦ BɃ IƗ ZƵ TŦ");
const fbStyles = [vAcute, vUmlaut, vCirc, vGrave, vTilde, fAcute, fCaron, fDot, fCedilla, fStroke];

// --- Bio / nickname / post ke liye (FB profile name mein aksar reject) ---
const styles = [
	(t) => bold(t),
	(t) => italic(t),
	(t) => boldItalic(t),
	(t) => script(t),
	(t) => fraktur(t),
	(t) => doubleStruck(t),
	(t) => sansBold(t),
	(t) => sansBoldItalic(t),
	(t) => mono(t),
	(t) => smallCaps(t),
	(t) => fullwidth(t),
	(t) => circled(t),
	(t) => negCircled(t),
	(t) => "꧁༺ " + script(t) + " ༻꧂",
	(t) => "★彡 " + combine("̲")(sansBold(t)) + " 彡★",
	(t) => "꧁𓊈𒆜 " + fraktur(t) + " 𒆜𓊉꧂",
	(t) => "•°•✾ " + script(t) + " ✾•°•",
	(t) => "『 " + bold(t) + " 』",
	(t) => "【 " + smallCaps(t) + " 】",
	(t) => "ミ★ " + sansBoldItalic(t) + " ★彡",
	(t) => "✦ " + doubleStruck(t) + " ✦",
	(t) => "▄︻デ " + sansBold(t) + " ══━一",
	(t) => "亗 " + boldItalic(t) + " 亗",
	(t) => "𓆩♡𓆪 " + italic(t) + " 𓆩♡𓆪",
	(t) => "⚡ " + mono(t) + " ⚡",
	// --- Shayan ke diye hue styles ---
	(t) => "🚩 " + bold(t) + " | ظالم | 🚩",
	(t) => "👑 بادشاہ " + sansItalic(t) + " 👑",
	(t) => doubleStruck(t) + " ❤🦋",
	(t) => "ྀི༄●⃝ " + sansBold(t) + " ࿐",
	(t) => "༄●⃝ " + sansBold(t) + " ࿐🦋",
	(t) => "𝄟⃝ ᴠͥɪͣᴘͫ " + smallCaps(t),
	(t) => "꧁♛ " + italic(t) + " ♛꧂",
	(t) => "̶ͨ ̶ͧ ̶ͭ ̶ͤ➸⃝ " + sansBoldItalic(t),
	(t) => "༒͢🦋⃟ " + doubleStruck(t) + " 🦋⃟💙࿐",
	(t) => lambda(t)
];

module.exports.run = ({ api, event, args }) => {
	const { threadID, messageID } = event;
	const name = args.join(" ").trim();
	if (!name) return api.sendMessage("✨ Please write a name with the command.\nExample: " + (global.config.PREFIX || "#") + "stylish Shayan", threadID, messageID);
	if (name.length > 40) return api.sendMessage("⚠️ Name is too long, please keep it under 40 letters.", threadID, messageID);
	const fbList = fbStyles.map((s, i) => `${i + 1}. ${s(name)}`).join("\n");
	const list = styles.map((s, i) => `${i + 1 + fbStyles.length}. ${s(name)}`).join("\n");
	return api.sendMessage(
		`✨ Stylish Names for "${name}" ✨\n\n` +
		`✅ FB PROFILE NAME (zyada chance accept hone ka):\n${fbList}\n\n` +
		`🎨 BIO / NICKNAME / POST KE LIYE:\n${list}\n\n` +
		`📋 Jo pasand aaye copy kar lo.`, threadID, messageID);
};
