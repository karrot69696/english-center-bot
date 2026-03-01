const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '../../data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const adapter = new FileSync(path.join(DATA_DIR, 'db.json'));
const db = low(adapter);

// Default schema
db.defaults({
  users: [],         // { userId, username, firstName, groupId, joinedAt }
  groups: [],        // { groupId, groupName, registeredAt }
  scores: [],        // { userId, groupId, points, weeklyPoints, lastUpdated }
  rollcalls: [],     // { id, groupId, date, presentUserIds, absentUserIds, closedAt }
  challenges: [],    // { id, groupId, question, answer, points, postedAt, active }
  submissions: [],   // { challengeId, userId, answer, correct, submittedAt }
  vocab: [],         // { word, definition, example, partOfSpeech }
  dailyVocab: [],    // { groupId, date, vocabWord }
  weeklyReset: null  // ISO date string of last weekly reset
}).write();

module.exports = db;
