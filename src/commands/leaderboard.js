const scores = require('../services/scores');
const { formatLeaderboard, formatAllTimeLeaderboard } = require('../utils/formatters');

function weekly(bot) {
  return async (msg) => {
    const chatId = msg.chat.id;
    const board = scores.getWeeklyLeaderboard(chatId);
    const text = formatLeaderboard(board, '🏆 Weekly Leaderboard');
    await bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
  };
}

function allTime(bot) {
  return async (msg) => {
    const chatId = msg.chat.id;
    const board = scores.getAllTimeLeaderboard(chatId);
    const text = formatAllTimeLeaderboard(board);
    await bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
  };
}

module.exports = { weekly, allTime };
