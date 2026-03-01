const scores = require('../services/scores');
const { getRankEmoji } = require('../utils/formatters');
/**
 * @param {import('node-telegram-bot-api')} bot
 */
module.exports = (bot) => async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const name = msg.from.first_name || 'You';

  const score = scores.getUserScore(userId, chatId);
  const rank = getRankEmoji(score.points);

  await bot.sendMessage(
    chatId,
    `📊 *Your Score, ${name}*\n\n` +
    `🏅 Rank: ${rank}\n` +
    `⭐ Total Points: ${score.points}\n` +
    `📅 This Week: ${score.weeklyPoints} pts\n\n` +
    `Keep it up! Check /leaderboard to see where you stand.`,
    { parse_mode: 'Markdown' }
  );
};
