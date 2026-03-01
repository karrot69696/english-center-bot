require('dotenv').config();
const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const db = require('./services/database');
const scheduler = require('./services/scheduler');
const registerHandlers = require('./handlers');

const app = express();
app.use(express.json());

const TOKEN = process.env.BOT_TOKEN;
const WEBHOOK_URL = process.env.WEBHOOK_URL;
const PORT = process.env.PORT || 3000;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'default_secret';

if (!TOKEN) {
  console.error('❌ BOT_TOKEN is missing in .env');
  process.exit(1);
}

// Create bot instance 
const bot = new TelegramBot(TOKEN, { polling: false });

// Register all command/message handlers
registerHandlers(bot);

// Webhook route — Telegram sends updates here
app.post(`/webhook/${WEBHOOK_SECRET}`, (req, res) => {
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);

  // Set webhook
  const webhookEndpoint = `${WEBHOOK_URL}/webhook/${WEBHOOK_SECRET}`;
  try {
    await bot.setWebHook(webhookEndpoint);
    console.log(`✅ Webhook set to: ${webhookEndpoint}`);
  } catch (err) {
    console.error('❌ Failed to set webhook:', err.message);
  }

  // Start scheduled jobs (daily vocab, reminders, etc.)
  scheduler.init(bot);
  console.log('⏰ Scheduler initialized');
});

module.exports = { bot };
