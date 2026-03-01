module.exports = (bot) => (msg) => {
  const name = msg.from.first_name || 'there';
  bot.sendMessage(
    msg.chat.id,
    `👋 Hello, *${name}*! Welcome to the English Center Bot!\n\nType /help to see all available commands.`,
    { parse_mode: 'Markdown' }
  );
};
