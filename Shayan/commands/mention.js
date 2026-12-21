module.exports.config = {
  name: "goiadmin",
  version: "1.0.0",
  hasPermssion: 0,
  credits: "𝐓𝐚𝐲𝐲𝐚𝐛",
  description: "Bot will rep ng tag admin or rep ng tagbot ",
  commandCategory: "Other",
  usages: "",
  cooldowns: 1
};
module.exports.handleEvent = function({ api, event }) {
  if (/tayyub|tayyab|طیب/i.test(event.body || "")) return; // tayyab.js answers the owner's name
  var aid = (global.config.ADMINBOT || []).map(String); // bot admins from config.json
  if (!aid.includes(String(event.senderID))) {
    for (const id of aid) {
    if (Object.keys(event.mentions || {}).includes(id)) {
      var msg = ["Wo Busy H mujhe Bolo Kya Bolna H?", "Kya Hua Boss ko q Bula Rhe Ho?", "Wo Shayad Busy hoga", "Tayyab Toh Chala gaya"];
      return api.sendMessage({body: msg[Math.floor(Math.random()*msg.length)]}, event.threadID, event.messageID);
    }
    }}
};
module.exports.run = async function({}) {
        }