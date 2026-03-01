const db = require('../services/database');
const scores = require('../services/scores');

/**
 * /answer [text] — submit answer to active challenge
 */
module.exports = (bot) => async (msg, match) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const userAnswer = match[1] ? match[1].toLowerCase().trim() : null;

  if (!userAnswer) {
    return bot.sendMessage(chatId, '📝 Usage: `/answer [your answer]`', { parse_mode: 'Markdown' });
  }

  const challenge = db.get('challenges').find({ groupId: chatId, active: true }).value();
  if (!challenge) {
    return bot.sendMessage(chatId, '⚠️ No active challenge right now. Stay tuned!');
  }

  // Check if user already submitted correctly
  const alreadyCorrect = db.get('submissions').find({
    challengeId: challenge.id,
    userId,
    correct: true
  }).value();

  if (alreadyCorrect) {
    return bot.sendMessage(chatId, `✅ You already answered correctly! Points have been awarded.`);
  }

  // Check if already submitted (wrong)
  const prevSubmissions = db.get('submissions').filter({ challengeId: challenge.id, userId }).value();
  const attemptCount = prevSubmissions.length;

  // Max 3 attempts
  if (attemptCount >= 3) {
    return bot.sendMessage(chatId, `❌ You've used all 3 attempts for this challenge.`);
  }

  const correct = userAnswer === challenge.answer ||
    challenge.answer.split('/').map(a => a.trim()).includes(userAnswer); // Support multiple correct answers with /

  db.get('submissions').push({
    challengeId: challenge.id,
    userId,
    answer: userAnswer,
    correct,
    submittedAt: new Date().toISOString()
  }).write();

  if (correct) {
    scores.addPoints(userId, chatId, challenge.points);
    const name = msg.from.first_name || 'You';
    return bot.sendMessage(
      chatId,
      `🎉 *Correct, ${name}!* +${challenge.points} points added to your score!`,
      { parse_mode: 'Markdown' }
    );
  } else {
    const remaining = 3 - (attemptCount + 1);
    return bot.sendMessage(
      chatId,
      `❌ Not quite! ${remaining > 0 ? `You have ${remaining} attempt(s) left.` : 'No more attempts.'}`,
      { parse_mode: 'Markdown' }
    );
  }
};
