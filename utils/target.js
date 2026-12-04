// Command kis bande ke liye hai (hug, kiss, pair waghera).
// Encrypted (E2EE) chats mein bot ko mentions nahi milte, is liye 3 tareeqe:
//   1) @mention   2) jis message ka reply kiya us ka likhne wala   3) inbox chat mein samne wala banda
// Kuch na mile to null.
function pickTarget(event) {
	const sender = String(event.senderID);
	const mentioned = Object.keys(event.mentions || {}).find(id => String(id) !== sender);
	if (mentioned) return String(mentioned);
	const reply = event.messageReply && event.messageReply.senderID;
	if (reply && String(reply) !== sender) return String(reply);
	if (event.isGroup === false && String(event.threadID) !== sender) return String(event.threadID);
	return null;
}

module.exports = { pickTarget };
