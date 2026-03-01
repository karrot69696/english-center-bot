const db = require('../services/database');
const { isAdmin } = require('../utils/formatters');

const id = () => Math.random().toString(36).slice(2, 10);

/**
 * /challenge [question | answer | points]
 * Example: /challenge What is the past tense of "go"? | went | 20
 */
function post(bot) {
  return async (msg, match) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    if (!isAdmin(userId)) {
      return bot.sendMessage(chatId, '⛔ Only admins can post challenges.');
    }

    const input = match[1];
    if (!input) {
      return bot.sendMessage(
        chatId,
        '📝 Usage: `/challenge [question] | [answer] | [points]`\n\nExample:\n`/challenge What is the past tense of "go"? | went | 20`',
        { parse_mode: 'Markdown' }
      );
    }

    const parts = input.split('|').map(p => p.trim());
    if (parts.length < 2) {
      return bot.sendMessage(chatId, '⚠️ Please separate question and answer with `|`\nExample: `/challenge Question | answer | 15`', { parse_mode: 'Markdown' });
    }

    const [question, answer, rawPoints] = parts;
    const points = parseInt(rawPoints) || 15;

    // Close existing active challenge
    const existing = db.get('challenges').find({ groupId: chatId, active: true }).value();
    if (existing) {
      db.get('challenges').find({ id: existing.id }).assign({ active: false }).write();
    }

    const challengeId = id();
    db.get('challenges').push({
      id: challengeId,
      groupId: chatId,
      question,
      answer: answer.toLowerCase().trim(),
      points,
      postedAt: new Date().toISOString(),
      active: true
    }).write();

    await bot.sendMessage(
      chatId,
      `🧩 *New Challenge!*\n\n*Q:* ${question}\n\n💰 *Reward:* ${points} points\n\nSubmit your answer with:\n\`/answer [your answer]\``,
      { parse_mode: 'Markdown' }
    );
  };
}

/**
 * /endchallenge — close active challenge
 */
function end(bot) {
  return async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    if (!isAdmin(userId)) {
      return bot.sendMessage(chatId, '⛔ Only admins can end challenges.');
    }

    const challenge = db.get('challenges').find({ groupId: chatId, active: true }).value();
    if (!challenge) {
      return bot.sendMessage(chatId, '⚠️ No active challenge found.');
    }

    db.get('challenges').find({ id: challenge.id }).assign({ active: false }).write();

    // Show who answered correctly
    const correct = db.get('submissions').filter({ challengeId: challenge.id, correct: true }).value();
    const names = correct.map(s => {
      const u = db.get('users').find({ userId: s.userId }).value();
      return u ? (u.firstName || u.username) : String(s.userId);
    });

    const summary = names.length
      ? names.map(n => `• ${n}`).join('\n')
      : '_No correct answers._';

    await bot.sendMessage(
      chatId,
      `🧩 *Challenge Closed!*\n\n*Q:* ${challenge.question}\n*A:* ${challenge.answer}\n\n✅ *Correct answers (${names.length}):*\n${summary}`,
      { parse_mode: 'Markdown' }
    );
  };
}

module.exports = { post, end };
