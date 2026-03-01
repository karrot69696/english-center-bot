const db = require('../services/database');
const scores = require('../services/scores');
const { isAdmin } = require('../utils/formatters');

/**
 * Find user by @username or reply
 */
function resolveTarget(msg, input) {
  // If replying to a message
  if (msg.reply_to_message) {
    return msg.reply_to_message.from;
  }
  // Find by @username in input
  if (input) {
    const usernameMatch = input.match(/@(\w+)/);
    if (usernameMatch) {
      const username = usernameMatch[1];
      const user = db.get('users').find(u => 
        u.username && u.username.toLowerCase() === username.toLowerCase()
      ).value();
      return user ? { id: user.userId, first_name: user.firstName } : null;
    }
  }
  return null;
}

/**
 * /addpoints @username [points] or reply to user
 */
function addPoints(bot) {
  return async (msg, match) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '⛔ Admins only.');

    const input = match[1];
    const target = resolveTarget(msg, input);
    if (!target) return bot.sendMessage(chatId, '⚠️ Usage: `/addpoints @username [points]` or reply to a user', { parse_mode: 'Markdown' });

    const pointsMatch = input ? input.match(/(\d+)/) : null;
    const points = pointsMatch ? parseInt(pointsMatch[1]) : 10;

    scores.addPoints(target.id, chatId, points);
    await bot.sendMessage(chatId, `✅ Added *${points} points* to ${target.first_name || target.id}.`, { parse_mode: 'Markdown' });
  };
}

/**
 * /removepoints @username [points]
 */
function removePoints(bot) {
  return async (msg, match) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '⛔ Admins only.');

    const input = match[1];
    const target = resolveTarget(msg, input);
    if (!target) return bot.sendMessage(chatId, '⚠️ Usage: `/removepoints @username [points]`', { parse_mode: 'Markdown' });

    const pointsMatch = input ? input.match(/(\d+)/) : null;
    const points = pointsMatch ? parseInt(pointsMatch[1]) : 10;

    scores.addPoints(target.id, chatId, -points);
    await bot.sendMessage(chatId, `✅ Removed *${points} points* from ${target.first_name || target.id}.`, { parse_mode: 'Markdown' });
  };
}

/**
 * /announce [message] — broadcast message to all registered groups
 */
function announce(bot) {
  return async (msg, match) => {
    const chatId = msg.chat.id;
    if (!isAdmin(msg.from.id)) return bot.sendMessage(chatId, '⛔ Admins only.');

    const text = match[1];
    if (!text) return bot.sendMessage(chatId, '📢 Usage: `/announce [your message]`', { parse_mode: 'Markdown' });

    const groups = db.get('groups').value();
    let sent = 0;

    for (const group of groups) {
      try {
        await bot.sendMessage(group.groupId, `📢 *Announcement*\n\n${text}`, { parse_mode: 'Markdown' });
        sent++;
      } catch (e) {
        console.error(`Announce failed for ${group.groupId}:`, e.message);
      }
    }

    await bot.sendMessage(chatId, `✅ Announcement sent to ${sent} group(s).`);
  };
}

module.exports = { addPoints, removePoints, announce };
