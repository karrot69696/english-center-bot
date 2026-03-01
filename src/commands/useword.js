const db = require('../services/database');
const scores = require('../services/scores');
const moment = require('moment');

/**
 * /useword [sentence] — use today's vocab word in a sentence for +5 pts
 */
module.exports = (bot) => async (msg, match) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const sentence = match[1] ? match[1].trim() : null;

  if (!sentence) {
    return bot.sendMessage(chatId, '📝 Usage: `/useword [your sentence using today\'s word]`', { parse_mode: 'Markdown' });
  }

  const today = moment().format('YYYY-MM-DD');
  const todayRecord = db.get('dailyVocab').find({ groupId: chatId, date: today }).value();

  if (!todayRecord) {
    return bot.sendMessage(chatId, `⚠️ No daily vocab word has been posted today. Check back later!`);
  }

  const word = todayRecord.vocabWord.toLowerCase();

  if (!sentence.toLowerCase().includes(word)) {
    return bot.sendMessage(chatId, `❌ Your sentence doesn't seem to include today's word: *${todayRecord.vocabWord}*`, { parse_mode: 'Markdown' });
  }

  // Check if user already claimed bonus today
  const bonusKey = `useword:${userId}:${today}:${chatId}`;
  const claimed = db.get('dailyVocab').find({ bonusKey }).value();

  if (claimed) {
    return bot.sendMessage(chatId, `✅ You've already earned the bonus points for today's word!`);
  }

  // Mark as claimed (simple approach: store in dailyVocab array)
  db.get('dailyVocab').push({ bonusKey, claimedAt: new Date().toISOString() }).write();
  scores.addPoints(userId, chatId, 5);

  const name = msg.from.first_name || 'You';
  await bot.sendMessage(
    chatId,
    `🌟 *Great sentence, ${name}!*\n\n_"${sentence}"_\n\n+5 bonus points added! 🎉`,
    { parse_mode: 'Markdown' }
  );
};
