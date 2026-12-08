module.exports.config = {
  name: "tictactoe",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "MR CHAND",
  description: "Play Tic Tac Toe against the bot",
  commandCategory: "game",
  usages: "[x | o | continue | delete]",
  cooldowns: 5
};

// The bot draws the board itself (the old version used pictures from a website that deleted them).
const fs = require("fs");
const path = require("path");

const EMPTY = 0, BOT = 1, PLAYER = 2;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const HOW = "Reply to this message with a number from 1 to 9.";

// ---------- game rules ----------
const freeCells = (board) => board.map((v, i) => (v == EMPTY ? i : -1)).filter((i) => i >= 0);
const winLine = (board, who) => LINES.find((l) => l.every((i) => board[i] == who));

// best possible result for the bot from here: 10 - moves = win, 0 = tie, moves - 10 = loss
function score(board, turn, depth) {
  if (winLine(board, BOT)) return 10 - depth;
  if (winLine(board, PLAYER)) return depth - 10;
  const free = freeCells(board);
  if (!free.length) return 0;
  const results = free.map((i) => {
    board[i] = turn;
    const s = score(board, turn == BOT ? PLAYER : BOT, depth + 1);
    board[i] = EMPTY;
    return s;
  });
  return turn == BOT ? Math.max(...results) : Math.min(...results);
}

function botMove(board) {
  if (freeCells(board).length == 9) { board[[0, 2, 6, 8][Math.floor(Math.random() * 4)]] = BOT; return; }   // empty board: any corner
  let best = -Infinity, cells = [];
  for (const i of freeCells(board)) {
    board[i] = BOT;
    const s = score(board, PLAYER, 1);
    board[i] = EMPTY;
    if (s > best) { best = s; cells = [i]; }
    else if (s == best) cells.push(i);
  }
  board[cells[Math.floor(Math.random() * cells.length)]] = BOT;
}

// ---------- board picture ----------
const markOf = (game, who) => ((who == PLAYER) == game.playerIsX ? "X" : "O");

// digits drawn as lines (like a calculator), so no font is needed on the server
const SEGMENTS = { 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
const SEGMENT_LINES = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };

function drawBoard(game) {
  const { createCanvas } = require("canvas");
  const size = 900, cell = 280, pad = 30;
  const canvas = createCanvas(size, size), c = canvas.getContext("2d");
  const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  c.lineCap = "round";
  c.fillStyle = "#14213d";
  c.fillRect(0, 0, size, size);

  c.strokeStyle = "#8d99ae";
  c.lineWidth = 10;
  for (const k of [1, 2]) {
    line(pad + k * cell, pad, pad + k * cell, size - pad);
    line(pad, pad + k * cell, size - pad, pad + k * cell);
  }

  const center = (i) => [pad + (i % 3) * cell + cell / 2, pad + Math.floor(i / 3) * cell + cell / 2];
  game.board.forEach((who, i) => {
    const [x, y] = center(i);
    if (who == EMPTY) {
      c.strokeStyle = "#5c6b8a";
      c.lineWidth = 9;
      for (const s of SEGMENTS[i + 1]) {
        const [x1, y1, x2, y2] = SEGMENT_LINES[s];
        line(x - 22 + x1 * 44, y - 44 + y1 * 44, x - 22 + x2 * 44, y - 44 + y2 * 44);
      }
    } else if (markOf(game, who) == "X") {
      c.strokeStyle = "#ff4d6d";
      c.lineWidth = 28;
      line(x - 75, y - 75, x + 75, y + 75);
      line(x + 75, y - 75, x - 75, y + 75);
    } else {
      c.strokeStyle = "#4cc9f0";
      c.lineWidth = 28;
      c.beginPath(); c.arc(x, y, 80, 0, Math.PI * 2); c.stroke();
    }
  });

  const won = winLine(game.board, BOT) || winLine(game.board, PLAYER);
  if (won) {
    c.strokeStyle = "#ffd60a";
    c.lineWidth = 16;
    line(...center(won[0]), ...center(won[2]));
  }
  return canvas.toBuffer("image/png");
}

const DIGITS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"];
function textBoard(game) {
  const cells = game.board.map((who, i) => (who == EMPTY ? DIGITS[i] : markOf(game, who) == "X" ? "❌" : "⭕"));
  return [0, 3, 6].map((i) => cells.slice(i, i + 3).join(" ")).join("\n");
}

// ---------- messages ----------
function games() {
  if (!global.moduleData.tictactoe) global.moduleData.tictactoe = new Map();
  return global.moduleData.tictactoe;
}

async function sendBoard(api, event, game, text) {
  const { threadID, messageID, senderID } = event;
  const file = path.join(__dirname, "cache", `ttt_${threadID}_${Date.now()}.png`);
  let info;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, drawBoard(game));
    info = await api.sendMessage({ body: text, attachment: fs.createReadStream(file) }, threadID, null, messageID);
  } catch (e) {
    // no picture? the game still works with an emoji board
    console.log(`[ tictactoe ] Picture not sent (${(e && (e.message || e.error)) || e}), sending a text board`);
    info = await api.sendMessage(`${text}\n\n${textBoard(game)}`, threadID, null, messageID);
  } finally {
    try { fs.unlinkSync(file); } catch (e) { }
  }
  if (info && info.messageID) global.client.handleReply.push({ name: module.exports.config.name, author: senderID, messageID: info.messageID });
}

module.exports.handleReply = async function ({ event, api }) {
  const { body, threadID, messageID } = event;
  const game = games().get(threadID);
  if (!game) return;
  const text = String(body || "").trim();
  if (!/^[1-9]$/.test(text)) return api.sendMessage("Please reply with a number from 1 to 9.", threadID, messageID);
  const cell = Number(text) - 1;
  if (game.board[cell] != EMPTY) return api.sendMessage("This box is already taken, choose another number.", threadID, messageID);

  game.board[cell] = PLAYER;
  if (!winLine(game.board, PLAYER) && freeCells(game.board).length) botMove(game.board);

  let message = HOW;
  if (winLine(game.board, PLAYER)) message = "🎉 You win!";
  else if (winLine(game.board, BOT)) message = "😎 You lose! Try again.";
  else if (!freeCells(game.board).length) message = "🤝 It's a tie!";
  if (message != HOW) games().delete(threadID);
  return sendBoard(api, event, game, message);
};

module.exports.run = async function ({ event, api, args }) {
  const { threadID, messageID } = event;
  const prefix = (global.data.threadData.get(threadID) || {}).PREFIX || global.config.PREFIX;
  const command = prefix + module.exports.config.name;
  const choice = String(args[0] || "").toLowerCase();
  const game = games().get(threadID);

  if (choice == "delete") {
    games().delete(threadID);
    return api.sendMessage("Game deleted.", threadID, messageID);
  }
  if (choice == "continue") {
    if (!game) return api.sendMessage(`No game is running. Start one with: ${command}`, threadID, messageID);
    return sendBoard(api, event, game, `You are ${markOf(game, PLAYER)}. ${HOW}`);
  }
  if (choice && choice != "x" && choice != "o") {
    return api.sendMessage(`${command} → new game, you go first\n${command} x → you are X, bot goes first\n${command} o → you are O, you go first\n${command} continue → show the board again\n${command} delete → end the game`, threadID, messageID);
  }
  if (game) return api.sendMessage(`A game is already running in this chat.\n${command} continue → show the board\n${command} delete → end it`, threadID, messageID);

  const botFirst = choice == "x";
  const fresh = { board: new Array(9).fill(EMPTY), playerIsX: choice != "o" };
  if (botFirst) botMove(fresh.board);
  games().set(threadID, fresh);
  return sendBoard(api, event, fresh, `${botFirst ? "Bot played first, now your turn!" : "You go first!"} You are ${markOf(fresh, PLAYER)}.\n${HOW}`);
};
