'use strict';
const Datastore = require('nedb-promises');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'db');

// ── LOCAL DATABASE (NeDB) ──────────────────────────────────────────────────
// No cloud login required. Works instantly.

const users        = Datastore.create({ filename: path.join(dbPath, 'users.db'),       autoload: true });
const transactions = Datastore.create({ filename: path.join(dbPath, 'transactions.db'),autoload: true });
const leaderboard  = Datastore.create({ filename: path.join(dbPath, 'leaderboard.db'), autoload: true });

// Game records and leaderboards
const gameRecords = {
  roulette:  Datastore.create({ filename: path.join(dbPath, 'records_roulette.db'),  autoload: true }),
  wheel:     Datastore.create({ filename: path.join(dbPath, 'records_wheel.db'),      autoload: true }),
  pong:      Datastore.create({ filename: path.join(dbPath, 'records_pong.db'),       autoload: true }),
  ultimatum: Datastore.create({ filename: path.join(dbPath, 'records_ultimatum.db'),  autoload: true }),
  prun:      Datastore.create({ filename: path.join(dbPath, 'records_prun.db'),       autoload: true }),
  bp:        Datastore.create({ filename: path.join(dbPath, 'records_bp.db'),         autoload: true }),
};

const gameLB = {
  roulette:  Datastore.create({ filename: path.join(dbPath, 'lb_roulette.db'),  autoload: true }),
  wheel:     Datastore.create({ filename: path.join(dbPath, 'lb_wheel.db'),      autoload: true }),
  pong:      Datastore.create({ filename: path.join(dbPath, 'lb_pong.db'),       autoload: true }),
  ultimatum: Datastore.create({ filename: path.join(dbPath, 'lb_ultimatum.db'),  autoload: true }),
  prun:      Datastore.create({ filename: path.join(dbPath, 'lb_prun.db'),       autoload: true }),
  bp:        Datastore.create({ filename: path.join(dbPath, 'lb_bp.db'),         autoload: true }),
};

// Ensure indexes
users.ensureIndex({ fieldName: 'username', unique: true });
leaderboard.ensureIndex({ fieldName: 'userId', unique: true });
Object.values(gameLB).forEach(db => db.ensureIndex({ fieldName: 'userId', unique: true }));

module.exports = { users, transactions, leaderboard, gameRecords, gameLB };
