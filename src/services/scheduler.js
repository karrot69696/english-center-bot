const cron = require('node-cron');
const db = require('./database');
const scores = require('./scores');
const { formatLeaderboard } = require('../utils/formatters');
const moment = require('moment');

/**
 * Pick a random unused vocab word for today, or cycle back.
 */
function getDailyVocabWord() {
  const allVocab = db.get('vocab').value();
  if (!allVocab.length) return null;

  const today = moment().format('YYYY-MM-DD');
  const usedToday = db.get('dailyVocab').filter({ date: today }).map('vocabWord').value();

  const unused = allVocab.filter(v => !usedToday.includes(v.word));
  const pool = unused.length ? unused : allVocab; // cycle if all used
  return pool[Math.floor(Math.random() * pool.length)];
}

function init(bot) {
  const groups = () => db.get('groups').value();

  // 🕗 Daily vocab — every day at 7:00 AM (server time)
  cron.schedule('0 7 * * *', async () => {
    const vocab = getDailyVocabWord();
    if (!vocab) return;

    const today = moment().format('YYYY-MM-DD');
    const msg =
      `📚 *Daily Vocabulary*\n\n` +
      `*Word:* ${vocab.word} _(${vocab.partOfSpeech})_\n` +
      `*Definition:* ${vocab.definition}\n` +
      `*Example:* _"${vocab.example}"_\n\n` +
      `💡 Use this word in a sentence today for *+5 bonus points!*\n` +
      `Reply: /useword [your sentence]`;

    for (const group of groups()) {
      try {
        await bot.sendMessage(group.groupId, msg, { parse_mode: 'Markdown' });
        db.get('dailyVocab').push({ groupId: group.groupId, date: today, vocabWord: vocab.word }).write();
      } catch (e) {
        console.error(`Failed to send vocab to ${group.groupId}:`, e.message);
      }
    }
  });

  // 🕗 Roll call reminder — every day at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    for (const group of groups()) {
      try {
        await bot.sendMessage(
          group.groupId,
          `📋 *Roll Call Time!*\n\nTeacher: use /rollcall to start attendance.\nStudents: click ✅ to mark present!\n\n_Attendance gives you +10 points per session._`,
          { parse_mode: 'Markdown' }
        );
      } catch (e) {
        console.error(`Roll call reminder failed for ${group.groupId}:`, e.message);
      }
    }
  });

  // 🏆 Weekly leaderboard — every Sunday at 9:00 PM
  cron.schedule('0 21 * * 0', async () => {
    for (const group of groups()) {
      try {
        const leaderboard = scores.getWeeklyLeaderboard(group.groupId);
        const msg = formatLeaderboard(leaderboard, '🏆 Weekly Leaderboard');
        await bot.sendMessage(group.groupId, msg, { parse_mode: 'Markdown' });
      } catch (e) {
        console.error(`Leaderboard failed for ${group.groupId}:`, e.message);
      }
    }
  });

  // 🔄 Reset weekly points — every Monday at midnight
  cron.schedule('0 0 * * 1', () => {
    scores.resetWeeklyPoints();
  });

  // 💬 Daily challenge reminder — every day at 10:00 AM
  cron.schedule('0 10 * * *', async () => {
    for (const group of groups()) {
      const active = db.get('challenges').find({ groupId: group.groupId, active: true }).value();
      if (active) {
        try {
          await bot.sendMessage(
            group.groupId,
            `⏰ *Challenge Reminder!*\n\nThere's still an active challenge.\nSubmit your answer with:\n\`/answer [your answer]\``,
            { parse_mode: 'Markdown' }
          );
        } catch (e) {}
      }
    }
  });
}

module.exports = { init, getDailyVocabWord };
