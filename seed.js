'use strict';
const Datastore = require('nedb-promises');
const path = require('path');
const bcrypt = require('bcryptjs');

async function seed() {
  const dbPath = path.join(__dirname, '..', 'db');
  const users = Datastore.create({ filename: path.join(dbPath, 'users.db'), autoload: true });
  const lb = Datastore.create({ filename: path.join(dbPath, 'leaderboard.db'), autoload: true });
  const trans = Datastore.create({ filename: path.join(dbPath, 'transactions.db'), autoload: true });
  const rouletteRec = Datastore.create({ filename: path.join(dbPath, 'records_roulette.db'), autoload: true });
  const rouletteLB = Datastore.create({ filename: path.join(dbPath, 'lb_roulette.db'), autoload: true });

  console.log('Seed: Clearing old data...');
  await Promise.all([users.remove({}, { multi: true }), lb.remove({}, { multi: true }), trans.remove({}, { multi: true }), rouletteRec.remove({}, { multi: true }), rouletteLB.remove({}, { multi: true })]);

  console.log('Seed: Creating user...');
  const hash = await bcrypt.hash('password123', 12);
  const u = await users.insert({ username: 'udbhav Bu@#0095', email: 'udbhav@example.com', passwordHash: hash, coins: 1500, createdAt: new Date().toISOString() });
  
  await lb.insert({ userId: u._id, username: u.username, totalWins: 10, totalCoins: 1500, gamesPlayed: 25 });
  
  console.log('Seed: Creating records...');
  for(let i=0; i<10; i++) {
    await trans.insert({ userId: u._id, username: u.username, delta: 50, type: 'roulette', detail: 'Won on red', at: new Date(Date.now() - i*1000000).toISOString() });
    await rouletteRec.insert({ userId: u._id, username: u.username, delta: 50, won: true, detail: 'Landed 14 (Red)', at: new Date(Date.now() - i*1000000).toISOString() });
  }
  
  await rouletteLB.insert({ userId: u._id, username: u.username, totalCoins: 500, totalWins: 10, gamesPlayed: 20, bestScore: 0 });

  console.log('Seed: Done!');
}

seed().catch(console.error);
