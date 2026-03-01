const db = require('./database');

/**
 * Add points to a user. Creates score record if not exists.
 */
function addPoints(userId, groupId, points) {
  const existing = db.get('scores').find({ userId, groupId }).value();
  if (existing) {
    db.get('scores')
      .find({ userId, groupId })
      .assign({
        points: existing.points + points,
        weeklyPoints: existing.weeklyPoints + points,
        lastUpdated: new Date().toISOString()
      })
      .write();
  } else {
    db.get('scores').push({
      userId,
      groupId,
      points,
      weeklyPoints: points,
      lastUpdated: new Date().toISOString()
    }).write();
  }
}

/**
 * Get leaderboard for a group (top N users, sorted by weekly points).
 */
function getWeeklyLeaderboard(groupId, limit = 10) {
  const scores = db.get('scores')
    .filter({ groupId })
    .orderBy(['weeklyPoints'], ['desc'])
    .take(limit)
    .value();

  return scores.map((s, i) => {
    const user = db.get('users').find({ userId: s.userId }).value();
    return {
      rank: i + 1,
      userId: s.userId,
      name: user ? (user.firstName || user.username || 'Unknown') : 'Unknown',
      weeklyPoints: s.weeklyPoints,
      totalPoints: s.points
    };
  });
}

/**
 * Get all-time leaderboard for a group.
 */
function getAllTimeLeaderboard(groupId, limit = 10) {
  const scores = db.get('scores')
    .filter({ groupId })
    .orderBy(['points'], ['desc'])
    .take(limit)
    .value();

  return scores.map((s, i) => {
    const user = db.get('users').find({ userId: s.userId }).value();
    return {
      rank: i + 1,
      userId: s.userId,
      name: user ? (user.firstName || user.username || 'Unknown') : 'Unknown',
      weeklyPoints: s.weeklyPoints,
      totalPoints: s.points
    };
  });
}

/**
 * Get a user's score in a group.
 */
function getUserScore(userId, groupId) {
  return db.get('scores').find({ userId, groupId }).value() || { points: 0, weeklyPoints: 0 };
}

/**
 * Reset weekly points for all users (called by scheduler every Monday).
 */
function resetWeeklyPoints() {
  db.get('scores').each(s => {
    s.weeklyPoints = 0;
  }).write();
  db.set('weeklyReset', new Date().toISOString()).write();
  console.log('✅ Weekly points reset');
}

module.exports = { addPoints, getWeeklyLeaderboard, getAllTimeLeaderboard, getUserScore, resetWeeklyPoints };
