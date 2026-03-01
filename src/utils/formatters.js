const MEDAL = ['🥇', '🥈', '🥉'];

function formatLeaderboard(entries, title = '🏆 Leaderboard') {
  if (!entries.length) return `${title}\n\n_No scores yet this week._`;

  const rows = entries.map(e => {
    const medal = MEDAL[e.rank - 1] || `${e.rank}.`;
    return `${medal} *${escapeMd(e.name)}* — ${e.weeklyPoints} pts`;
  });

  return `${title}\n\n${rows.join('\n')}`;
}

function formatAllTimeLeaderboard(entries) {
  if (!entries.length) return `🏅 *All-Time Leaderboard*\n\n_No scores yet._`;

  const rows = entries.map(e => {
    const medal = MEDAL[e.rank - 1] || `${e.rank}.`;
    return `${medal} *${escapeMd(e.name)}* — ${e.totalPoints} pts total`;
  });

  return `🏅 *All-Time Leaderboard*\n\n${rows.join('\n')}`;
}

function escapeMd(text) {
  return String(text).replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&');
}

function isAdmin(userId) {
  const adminIds = (process.env.ADMIN_IDS || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean);
  return adminIds.includes(String(userId));
}

function getRankEmoji(points) {
  if (points >= 500) return '💎 Diamond';
  if (points >= 300) return '🏅 Gold';
  if (points >= 150) return '🥈 Silver';
  if (points >= 50)  return '🥉 Bronze';
  return '🌱 Beginner';
}

module.exports = { formatLeaderboard, formatAllTimeLeaderboard, escapeMd, isAdmin, getRankEmoji };
