const db = require('../services/database');
const { isAdmin } = require('../utils/formatters');
const { getDailyVocabWord } = require('../services/scheduler');
const moment = require('moment');

/**
 * /vocab — show today's vocabulary word
 */
function send(bot) {
  return async (msg) => {
    const chatId = msg.chat.id;
    const today = moment().format('YYYY-MM-DD');

    const todayRecord = db.get('dailyVocab').find({ groupId: chatId, date: today }).value();
    let vocab = null;

    if (todayRecord) {
      vocab = db.get('vocab').find({ word: todayRecord.vocabWord }).value();
    } else {
      vocab = getDailyVocabWord();
    }

    if (!vocab) {
      return bot.sendMessage(chatId, `📚 No vocabulary words available yet. Admin: use /addvocab to add words!`);
    }

    await bot.sendMessage(
      chatId,
      `📚 *Today's Vocabulary*\n\n` +
      `*Word:* ${vocab.word} _(${vocab.partOfSpeech})_\n` +
      `*Definition:* ${vocab.definition}\n` +
      `*Example:* _"${vocab.example}"_\n\n` +
      `💡 Use this word in a sentence with /useword for *+5 bonus points!*`,
      { parse_mode: 'Markdown' }
    );
  };
}

/**
 * /addvocab [word] | [part of speech] | [definition] | [example]
 * Example: /addvocab Eloquent | adjective | fluent or persuasive in speaking | She gave an eloquent speech
 */
function add(bot) {
  return async (msg, match) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    if (!isAdmin(userId)) {
      return bot.sendMessage(chatId, '⛔ Only admins can add vocabulary words.');
    }

    const input = match[1];
    if (!input) {
      return bot.sendMessage(
        chatId,
        '📝 Usage: `/addvocab [word] | [part of speech] | [definition] | [example sentence]`\n\n' +
        'Example:\n`/addvocab Eloquent | adjective | fluent and persuasive | She gave an eloquent speech.`',
        { parse_mode: 'Markdown' }
      );
    }

    const parts = input.split('|').map(p => p.trim());
    if (parts.length < 4) {
      return bot.sendMessage(chatId, '⚠️ Please provide all 4 parts separated by `|`', { parse_mode: 'Markdown' });
    }

    const [word, partOfSpeech, definition, example] = parts;

    const exists = db.get('vocab').find({ word: word.toLowerCase() }).value();
    if (exists) {
      return bot.sendMessage(chatId, `⚠️ "${word}" already exists in the vocabulary list.`);
    }

    db.get('vocab').push({
      word: word.charAt(0).toUpperCase() + word.slice(1),
      partOfSpeech,
      definition,
      example
    }).write();

    await bot.sendMessage(chatId, `✅ Vocabulary word *${word}* added successfully!`, { parse_mode: 'Markdown' });
  };
}

module.exports = { send, add };
