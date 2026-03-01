# 🤖 English Center Bot — Setup & Deployment Guide

node src/index.js

## 📁 Project Structure

```
english-center-bot/
├── src/
│   ├── index.js                  ← App entry point, webhook setup
│   ├── handlers/
│   │   └── index.js              ← Registers all commands
│   ├── commands/
│   │   ├── start.js              ← /start
│   │   ├── rollcall.js           ← /rollcall, /endrollcall + inline buttons
│   │   ├── challenge.js          ← /challenge, /endchallenge
│   │   ├── answer.js             ← /answer
│   │   ├── vocab.js              ← /vocab, /addvocab
│   │   ├── useword.js            ← /useword (bonus points)
│   │   ├── score.js              ← /score
│   │   ├── leaderboard.js        ← /leaderboard, /alltime
│   │   └── admin.js              ← /addpoints, /removepoints, /announce
│   ├── services/
│   │   ├── database.js           ← lowdb (JSON file database)
│   │   ├── scores.js             ← Point system logic
│   │   └── scheduler.js          ← Cron jobs (daily vocab, reminders)
│   └── utils/
│       └── formatters.js         ← Text formatting helpers
├── data/
│   └── db.json                   ← Database file (auto-created, gitignored)
├── .env                          ← Your secrets (never commit this)
├── .env.example                  ← Template for .env
├── package.json
└── SETUP.md
```

---

## 🚀 Phase 1 — Local Development with ngrok

### Step 1: Create Your Bot

1. Open Telegram and search for **@BotFather**
2. Send `/newbot`
3. Choose a name (e.g., `My English Center`)
4. Choose a username ending in `bot` (e.g., `MyEnglishCenterBot`)
5. **Copy the token** — you'll need it in `.env`

### Step 2: Get Your Admin Telegram ID

1. Search for **@userinfobot** on Telegram
2. Send `/start` — it will reply with your user ID
3. Copy the number (e.g., `123456789`)

### Step 3: Install Dependencies

```bash
# Clone or unzip the project
cd english-center-bot

# Install Node dependencies
npm install
```

### Step 4: Configure Environment

```bash
# Copy the example env file
cp .env.example .env
```

Edit `.env`:
```env
BOT_TOKEN=your_bot_token_from_botfather
WEBHOOK_URL=https://xxxx-xx-xx-xxx-xx.ngrok-free.app   # fill in after step 5
PORT=3000
NODE_ENV=development
ADMIN_IDS=123456789          # your Telegram user ID
WEBHOOK_SECRET=mysecrettoken123
```

### Step 5: Start ngrok

```bash
# Install ngrok if you haven't: https://ngrok.com/download
# Or via npm:
npm install -g ngrok

# Start tunnel on port 3000
ngrok http 3000
```

You'll see output like:
```
Forwarding  https://abc123.ngrok-free.app -> http://localhost:3000
```

Copy the `https://...ngrok-free.app` URL and paste it into `.env` as `WEBHOOK_URL`.

### Step 6: Run the Bot

```bash
# Development mode (auto-restarts on file changes)
npm run dev

# Or production mode
npm start
```

You should see:
```
🚀 Server running on port 3000
✅ Webhook set to: https://abc123.ngrok-free.app/webhook/mysecrettoken123
⏰ Scheduler initialized
```

### Step 7: Add the Bot to Your Group

1. Go to your Telegram group
2. Click the group name → **Add Members**
3. Search for your bot's username
4. Add it, then **make it an admin** (so it can read messages)

### Step 8: Test It

Send these in your group:
- `/start` — should greet you
- `/help` — shows all commands
- `/rollcall` — starts attendance (you must be in `ADMIN_IDS`)
- `/vocab` — shows today's vocabulary

---

## 🌐 Phase 2 — VPS Deployment (DigitalOcean / Linode / Hetzner)

### Step 1: Provision a Server

- Any Ubuntu 22.04 VPS works (cheapest tier is fine, ~$4–6/month)
- Get a domain or use the VPS IP address

### Step 2: Point a Domain (optional but recommended)

In your DNS settings, create an A record:
```
bot.yourdomain.com  →  your-vps-ip
```

### Step 3: Install Node.js on VPS

```bash
# SSH into your server
ssh root@your-vps-ip

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 (process manager)
npm install -g pm2
```

### Step 4: Install Nginx + SSL (HTTPS is required by Telegram)

```bash
sudo apt install -y nginx certbot python3-certbot-nginx

# Configure Nginx as reverse proxy
sudo nano /etc/nginx/sites-available/bot
```

Paste this config (replace `bot.yourdomain.com`):
```nginx
server {
    listen 80;
    server_name bot.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/bot /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Get free SSL certificate
sudo certbot --nginx -d bot.yourdomain.com
```

### Step 5: Deploy the Bot

```bash
# On your server
git clone your-repo-url /opt/english-bot
cd /opt/english-bot
npm install

# Create .env
cp .env.example .env
nano .env  # fill in your values, set WEBHOOK_URL=https://bot.yourdomain.com
```

### Step 6: Start with PM2

```bash
pm2 start src/index.js --name "english-bot"
pm2 save
pm2 startup  # run the printed command to auto-start on reboot
```

Useful PM2 commands:
```bash
pm2 logs english-bot    # view logs
pm2 restart english-bot # restart
pm2 stop english-bot    # stop
pm2 status              # show all processes
```

---

## ☁️ Phase 3 — AWS Deployment

### Option A: EC2 (simplest migration from VPS)

1. Launch an EC2 instance (Ubuntu 22.04, t2.micro for free tier)
2. Open inbound ports: **22** (SSH), **80** (HTTP), **443** (HTTPS)
3. Follow the same VPS steps above
4. Use Elastic IP so your IP doesn't change

### Option B: Elastic Beanstalk

1. Install EB CLI: `pip install awsebcli`
2. Run `eb init` in your project folder
3. Add a `Procfile`:
   ```
   web: node src/index.js
   ```
4. Deploy: `eb create english-bot-env && eb deploy`

### Option C: Lambda + API Gateway (serverless)

> ⚠️ Requires refactoring — the scheduler (cron jobs) won't work in Lambda.
> Use EventBridge for scheduled events separately.
> Recommended only if you want zero server management.

---

## 🗃️ Upgrading the Database

The bot uses `lowdb` (JSON file) which is perfect for small-to-medium groups.
When you're ready to scale, swap it out:

### Migrate to SQLite (hundreds of users)

```bash
npm install better-sqlite3
```

Replace `src/services/database.js` with a SQLite adapter — the rest of the code stays the same.

### Migrate to PostgreSQL (large scale)

```bash
npm install pg knex
```

Use the same interface but backed by Postgres. Good for 1000+ concurrent users.

---

## 🎮 Scoring System Summary

| Action | Points |
|---|---|
| Mark present at roll call | +10 |
| Correctly answer a challenge | +15 (configurable per challenge) |
| Use today's vocab word in /useword | +5 |
| Admin manually adds points | Custom |

**Leaderboard resets** every Monday at midnight automatically.
**Weekly leaderboard** is announced every Sunday at 9 PM.

---

## 🔧 Customizing Scheduled Times

Edit `src/services/scheduler.js`. Cron format: `minute hour day month weekday`

```js
// Change daily vocab to 6 AM
cron.schedule('0 6 * * *', ...)

// Change leaderboard to Friday 8 PM
cron.schedule('0 20 * * 5', ...)
```

---

## 🛠️ Admin Commands Reference

| Command | Description |
|---|---|
| `/rollcall` | Start a roll call with ✅ button |
| `/endrollcall` | Close roll call, show summary |
| `/challenge Q \| A \| pts` | Post a challenge (answer hidden) |
| `/endchallenge` | Close challenge, reveal answer |
| `/addvocab word \| pos \| def \| example` | Add vocabulary word |
| `/addpoints @user 20` | Manually add points |
| `/removepoints @user 10` | Remove points |
| `/announce message` | Broadcast to all groups |

---

## 🐛 Troubleshooting

**Bot doesn't respond:**
- Check your `BOT_TOKEN` in `.env`
- Make sure ngrok is running and `WEBHOOK_URL` is correct
- Run `curl https://your-ngrok-url/health` — should return `{"status":"ok"}`

**"Only admins can..." for everyone:**
- Your `ADMIN_IDS` in `.env` must match your Telegram user ID exactly
- Get your ID from @userinfobot

**Webhook not updating after ngrok restart:**
- ngrok gives a new URL each restart
- Update `WEBHOOK_URL` in `.env` and restart the bot
- Pro tip: Use ngrok's paid plan for a fixed subdomain

**Data not persisting:**
- Check that `data/db.json` exists and is writable
- Never gitignore `data/` if you want to back up data

---

## 📦 Future Enhancements

- [ ] Add homework submission with photo/file support
- [ ] Google Sheets sync for attendance export
- [ ] MongoDB integration for multi-school deployment
- [ ] Web dashboard for teachers (admin panel)
- [ ] Voice message pronunciation practice
- [ ] Integration with Claude AI for auto-grading open-ended answers
