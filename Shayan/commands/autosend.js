const schedule = require('node-schedule');
const moment = require('moment-timezone');
const chalk = require('chalk');

module.exports.config = {
    name: 'autosent',
    version: '10.0.0',
    hasPermssion: 0,
    credits: '𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭',
    description: 'Set Karne Ke Bad Automatically Msg Send Karega',
    commandCategory: 'group messenger',
    usages: '[]',
    cooldowns: 3
};

// Har message: divider / time / Arabic (agar ho) / Urdu / divider: sab alag alag line mein
const LINE = "──── •💜• ────";
const TIME = "𝐍𝐨𝐰 𝐢𝐭𝐬 𝐭𝐢𝐦𝐞 12:00 𝐀𝐌 ⏳";   // bhejte waqt asal Pakistan time se badal jata hai (withCurrentTime)
const card = (arabic, urdu) => [LINE, TIME, arabic, urdu, LINE].filter(Boolean).join("\n");

const T = {
    surprise: card(null, "پھر وہ تمہاری من پسند چیز تمہارے تک لائے گا، مقررہ وقت پر، اور پھر تم حیران رہ جاؤ گے 💯🥀"),
    namaz:    card(null, "نماز قائم کرو اور اللّٰہ کی نافرمانی سے بچو، اسی کی طرف تم سمیٹے جاؤ گے 🎀"),
    nigah:    card("خَائِنَةَ الْأَعْيُنِ 🌼", "وہ نگاہوں کی خیانت کو بھی جانتا ہے ♥🌸"),
    azan:     card(null, "♡ 𝗔𝗭𝗔𝗡 is the most 𝗕𝗲𝗮𝘂𝘁𝗶𝗳𝘂𝗹 𝗦𝗼𝘂𝗻𝗱 in the 𝗪𝗼𝗿𝗹𝗱 🥺🌎🫀"),
    sajda:    card("سُبْحَانَ رَبِّیَ الْاَعْلٰی", "جتنا سکون سجدے میں ہے، دنیا کے کسی کونے میں نہیں ♥️"),
    sajda2:   card(null, "جتنا سکون سجدے میں ہے، دنیا کے کسی کونے میں نہیں ♥️"),
    subhan:   card("سُبْحَانَ رَبِّیَ الْاَعْلٰی", "پاک ہے میرا رب جو سب سے بلند ہے ✨"),
    ahad:     card("قُلْ هُوَ اللّٰهُ أَحَدٌ ۝", "کہو وہ اللّٰہ ﷻ ایک ہے"),
    rabbana:  card("رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ۞", "اے ہمارے رب! ہمیں دنیا میں بھی بھلائی دے اور آخرت میں بھی بھلائی دے اور ہمیں آگ کے عذاب سے بچا ✨🌹"),
    umeed:    card("لَا تَرْجُ إِلَّا رَبَّكَ 🖤", "اپنے رب کے علاوہ کسی سے اُمید مت رکھو 🦋✨"),
    sabr:     card("اِنَّ اللّٰہَ مَعَ الصّٰبِرِیْنَ", "جان لو کہ اللّٰہ صبر کرنے والوں کے ساتھ ہے 📿"),
    gham:     card("لَا تَحْزَنْ إِنَّ اللّٰهَ مَعَنَا", "غم نہ کرو، اللّٰہ ہمارے ساتھ ہے (سورۃ التوبہ) ✨"),
    ibadat:   card("اِیَّاکَ نَعۡبُدُ وَ اِیَّاکَ نَسۡتَعِیۡنُ", "ہم تیری ہی عبادت کرتے ہیں اور تجھ ہی سے مدد مانگتے ہیں 💯❤️✨"),
    zikr:     card("وَرَفَعْنَا لَكَ ذِكْرَكَ", "میرے نبی ﷺ کا ذکر ہمیشہ بلند رہے گا 🥰"),
};

const messages = [
    { time: '12:00 AM', message: T.surprise },
    { time: '1:00 AM',  message: T.namaz },
    { time: '2:00 AM',  message: T.nigah },
    { time: '3:00 AM',  message: T.azan },
    { time: '4:00 AM',  message: T.sajda },
    { time: '5:00 AM',  message: T.ahad },
    { time: '6:00 AM',  message: T.rabbana },
    { time: '7:00 AM',  message: T.umeed },
    { time: '8:00 AM',  message: T.sabr },
    { time: '9:00 AM',  message: T.gham },
    { time: '10:00 AM', message: T.ibadat },
    { time: '11:00 AM', message: T.zikr },
    { time: '12:00 PM', message: T.subhan },
    { time: '1:00 PM',  message: T.ahad },
    { time: '2:00 PM',  message: T.nigah },
    { time: '3:00 PM',  message: T.namaz },
    { time: '4:00 PM',  message: T.azan },
    { time: '5:00 PM',  message: T.sajda2 },
    { time: '6:00 PM',  message: T.ahad },
    { time: '7:00 PM',  message: T.umeed },
    { time: '8:00 PM',  message: T.sabr },
    { time: '9:00 PM',  message: T.gham },
    { time: '10:00 PM', message: T.ibadat },
    { time: '11:00 PM', message: T.zikr }
];

const tz = require("../../utils/tz.js");
const approval = require("../../utils/approval.js");

// "Now its time 11:30 AM" inside a message -> the real Pakistan time when it is sent, same bold style
function withCurrentTime(message) {
    const p = tz.parts();
    const h12 = p.hour % 12 || 12, ampm = p.hour < 12 ? "𝐀𝐌" : "𝐏𝐌";
    return message.replace(/(𝐭𝐢𝐦𝐞\s+)\d{1,2}:\d{2}\s*\S+/u,`$1${h12}:${String(p.minute).padStart(2, "0")} ${ampm}`);
}

module.exports.onLoad = ({ api }) => {
    console.log(chalk.bold.hex("#00c300")("============ SUCCESFULLY LOADED THE AUTOSENT COMMAND ============"));
    // cancel old jobs if the command is reloaded
    (global.__autosendJobs || []).forEach(j => j && j.cancel());
    global.__autosendJobs = [];

    messages.forEach(({ time, message }) => {
        const [hour, minute, period] = time.split(/[: ]/);
        let hour24 = parseInt(hour, 10);
        if (period === 'PM' && hour !== '12') {
            hour24 += 12;
        } else if (period === 'AM' && hour === '12') {
            hour24 = 0;
        }

        // every day at this time, Pakistan time (config.json "timezone")
        const rule = new schedule.RecurrenceRule();
        rule.hour = hour24;
        rule.minute = parseInt(minute, 10);
        rule.tz = tz.zone();

        global.__autosendJobs.push(schedule.scheduleJob(rule, () => {
            const text = withCurrentTime(message);
            // only groups the bot admin approved (when approval mode is on); messages are paced by utils/safety.js
            const groups = global.data.allThreadID.filter(id => !approval.enabled() || approval.isApproved(id));
            groups.forEach(threadID => {
                api.sendMessage(text, threadID, (error) => {
                    if (error) {
                        console.error(`Failed to send message to ${threadID}:`, error);
                    }
                });
            });
        }));
    });
};

module.exports._test = { messages, withCurrentTime };

module.exports.run = () => {
    // This function can be left empty as the main logic is handled in onLoad
};
