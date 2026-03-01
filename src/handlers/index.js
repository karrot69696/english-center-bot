const db = require('../services/database');

// Import command handlers
const startCmd = require('../commands/start');
const rollcallCmd = require('../commands/rollcall');
const challengeCmd = require('../commands/challenge');
const answerCmd = require('../commands/answer');
const vocabCmd = require('../commands/vocab');
const scoreCmd = require('../commands/score');
const leaderboardCmd = require('../commands/leaderboard');
const adminCmd = require('../commands/admin');
const usewordCmd = require('../commands/useword');

function registerHandlers(bot) {
  // Auto-register groups and users when they send messages
  bot.on('message', (msg) => {
    if (!msg.from || msg.from.is_bot) return;

    const { id: userId, username, first_name } = msg.from;
    const { id: groupId, title: groupName, type } = msg.chat;

    // Register group (supergroup or group only)
    if (type === 'group' || type === 'supergroup') {

      // Handle migration
      if (msg.migrate_to_chat_id) {
        const oldId = groupId;
        const newId = msg.migrate_to_chat_id;

        db.get('groups')
          .find({ groupId: oldId })
          .assign({ groupId: newId })
          .write();

        console.log(`🔄 Migrated group ${oldId} → ${newId}`);
        return;
      }

      const exists = db.get('groups').find({ groupId }).value();
      
      if (!exists) {
        db.get('groups').push({ groupId, groupName: groupName || 'Unknown', registeredAt: new Date().toISOString() }).write();
        console.log(`✅ Registered new group: ${groupName} (${groupId})`);
      }
    }

    // Register user
    const userExists = db.get('users').find({ userId }).value();
    if (!userExists) {
      db.get('users').push({
        userId,
        username: username || null,
        firstName: first_name || 'Unknown',
        groupId,
        joinedAt: new Date().toISOString()
      }).write();
    }
  });

  // Commands
  bot.onText(/\/start/, startCmd(bot));
  bot.onText(/\/rollcall/, rollcallCmd.start(bot));
  bot.onText(/\/endrollcall/, rollcallCmd.end(bot));
  bot.onText(/\/challenge(?:\s+(.+))?/, challengeCmd.post(bot));
  bot.onText(/\/endchallenge/, challengeCmd.end(bot));
  bot.onText(/\/answer(?:\s+(.+))?/, answerCmd(bot));
  bot.onText(/\/vocab/, vocabCmd.send(bot));
  bot.onText(/\/addvocab(?:\s+(.+))?/, vocabCmd.add(bot));
  bot.onText(/\/useword(?:\s+(.+))?/, usewordCmd(bot));
  bot.onText(/\/score/, scoreCmd(bot));
  bot.onText(/\/leaderboard/, leaderboardCmd.weekly(bot));
  bot.onText(/\/alltime/, leaderboardCmd.allTime(bot));
  bot.onText(/\/addpoints(?:\s+(.+))?/, adminCmd.addPoints(bot));
  bot.onText(/\/removepoints(?:\s+(.+))?/, adminCmd.removePoints(bot));
  bot.onText(/\/announce(?:\s+(.+))?/, adminCmd.announce(bot));
  bot.onText(/\/help/, (msg) => {
    bot.sendMessage(msg.chat.id, HELP_TEXT, { parse_mode: 'Markdown' });
  });

  // Handle callback queries (inline button presses — for roll call ✅)
  bot.on('callback_query', rollcallCmd.handleCallback(bot));

  console.log('✅ All handlers registered');
}

const HELP_TEXT = `
🤖 *English Center Bot Commands*

*📋 Attendance*
/rollcall — Start a roll call (admin)
/endrollcall — Close current roll call (admin)

*🧩 Challenges*
/challenge [question | answer | points] — Post a challenge (admin)
/answer [your answer] — Submit answer to active challenge
/endchallenge — Close challenge manually (admin)

*📚 Vocabulary*
/vocab — Show today's vocab word
/addvocab [word | part of speech | definition | example] — Add vocab (admin)
/useword [sentence] — Use today's word for bonus points

*🏆 Scores & Leaderboard*
/score — Check your score
/leaderboard — Weekly top 10
/alltime — All-time top 10

*⚙️ Admin*
/addpoints @username [points]
/removepoints @username [points]
/announce [message]
`;

module.exports = registerHandlers;
