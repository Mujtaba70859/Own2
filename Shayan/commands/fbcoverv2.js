module.exports.config = {
  name: "fbcoverv2",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "𝐒𝐡𝐚𝐲𝐚𝐧 𝐁𝐮𝐓𝐭",
  description: "Same as fbcover (the old website it used is gone)",
  commandCategory: "image",
  usages: "[name] | [text] | [theme]",
  cooldowns: 10
};

module.exports.run = (o) => require("./fbcover.js").run(o);
