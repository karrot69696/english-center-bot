const db = require('../services/database');
const scores = require('../services/scores');
const { isAdmin } = require('../utils/formatters');
const { v4: uuidv4 } = require('crypto').webcrypto ? 
  { v4: () => Math.random().toString(36).slice(2) } : 
  { v4: () => Math.random().toString(36).slice(2) };

const id = () => Math.random().toString(36).slice(2, 10);

/**
 * /rollcall — admin starts roll call
 */
function start(bot) {
  return async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    if (!isAdmin(userId)) {
      return bot.sendMessage(chatId, '⛔ Only admins can start a roll call.');
    }

    // Close any existing active roll call for this group
    const existing = db.get('rollcalls').find({ groupId: chatId, closedAt: null }).value();
    if (existing) {
      db.get('rollcalls').find({ id: existing.id }).assign({ closedAt: new Date().toISOString() }).write();
    }

    const rollcallId = id();
    const date = new Date().toISOString();

    db.get('rollcalls').push({
      id: rollcallId,
      groupId: chatId,
      date,
      presentUserIds: [],
      absentUserIds: [],
      closedAt: null
    }).write();

    const keyboard = {
      inline_keyboard: [[
        { text: '✅ Present', callback_data: `present:${rollcallId}` },
        { text: '❌ Absent', callback_data: `absent:${rollcallId}` }
      ]]
    };

    await bot.sendMessage(
      chatId,
      `📋 *Roll Call Started!*\n\nClick ✅ to mark yourself present.\nPresent students earn *+10 points*!\n\nAdmin: use /endrollcall to close.`,
      { parse_mode: 'Markdown', reply_markup: keyboard }
    );
  };
}

/**
 * /endrollcall — admin closes roll call and shows summary
 */
function end(bot) {
  return async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    if (!isAdmin(userId)) {
      return bot.sendMessage(chatId, '⛔ Only admins can end a roll call.');
    }

    const rollcall = db.get('rollcalls').find({ groupId: chatId, closedAt: null }).value();
    if (!rollcall) {
      return bot.sendMessage(chatId, '⚠️ No active roll call found.');
    }

    db.get('rollcalls').find({ id: rollcall.id }).assign({ closedAt: new Date().toISOString() }).write();

    const presentNames = rollcall.presentUserIds.map(uid => {
      const u = db.get('users').find({ userId: uid }).value();
      return u ? (u.firstName || u.username || String(uid)) : String(uid);
    });

    const summary = presentNames.length
      ? presentNames.map(n => `• ${n}`).join('\n')
      : '_No one marked present._';

    await bot.sendMessage(
      chatId,
      `📋 *Roll Call Closed!*\n\n✅ *Present (${presentNames.length}):*\n${summary}`,
      { parse_mode: 'Markdown' }
    );
  };
}

/**
 * Handle ✅/❌ button presses
 */
function handleCallback(bot) {
  return async (query) => {
    const data = query.data;
    if (!data || (!data.startsWith('present:') && !data.startsWith('absent:'))) return;

    const [action, rollcallId] = data.split(':');
    const userId = query.from.id;
    const chatId = query.message.chat.id;

    const rollcall = db.get('rollcalls').find({ id: rollcallId }).value();
    if (!rollcall || rollcall.closedAt) {
      return bot.answerCallbackQuery(query.id, { text: '⚠️ This roll call is closed.', show_alert: true });
    }

    const alreadyPresent = rollcall.presentUserIds.includes(userId);
    const alreadyAbsent = rollcall.absentUserIds.includes(userId);

    if (action === 'present') {
      if (alreadyPresent) {
        return bot.answerCallbackQuery(query.id, { text: '✅ Already marked present!' });
      }
      // Award points (only first time)
      const updated = db.get('rollcalls').find({ id: rollcallId });
      updated.get('presentUserIds').push(userId).write();
      if (alreadyAbsent) {
        updated.assign({ absentUserIds: rollcall.absentUserIds.filter(id => id !== userId) }).write();
      }
      scores.addPoints(userId, chatId, 10);
      bot.answerCallbackQuery(query.id, { text: '✅ Marked present! +10 points 🎉' });

    } else if (action === 'absent') {
      if (alreadyAbsent) {
        return bot.answerCallbackQuery(query.id, { text: '❌ Already marked absent.' });
      }
      const updated = db.get('rollcalls').find({ id: rollcallId });
      updated.get('absentUserIds').push(userId).write();
      if (alreadyPresent) {
        updated.assign({ presentUserIds: rollcall.presentUserIds.filter(id => id !== userId) }).write();
        // Remove points if they switch to absent
        scores.addPoints(userId, chatId, -10);
      }
      bot.answerCallbackQuery(query.id, { text: '❌ Marked absent.' });
    }
  };
}

module.exports = { start, end, handleCallback };
