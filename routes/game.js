'use strict';
const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const supabase = require('../middleware/supabase');
const { requireAuth } = require('../middleware/auth');

// ── HELPERS ───────────────────────────────────────────────────────────────────

async function adjustCoins(userId, username, delta, gameType, detail, extra = {}) {
  // 1. Update user coins
  const { data: user, error: uErr } = await supabase.rpc('increment_coins', { 
    user_id: userId, 
    amount: delta 
  });
  if (uErr) throw uErr;

  // 2. Record transaction
  await supabase.from('transactions').insert({
    user_id: userId, username, delta, type: gameType, detail
  });

  // 3. Global leaderboard update
  const won = delta > 0;
  await supabase.rpc('update_leaderboard', {
    u_id: userId,
    u_name: username,
    won: won,
    coins_won: won ? delta : 0
  });

  // 4. Per-game record
  await supabase.from('game_records').insert({
    game: gameType, user_id: userId, username, delta, won, detail, extra
  });

  // 5. Per-game leaderboard (game_leaderboard table)
  await supabase.rpc('update_game_leaderboard', {
    g_name: gameType,
    u_id: userId,
    u_name: username,
    won: won,
    coins_won: won ? delta : 0,
    u_score: extra.score || 0
  });

  return user; // returns updated coin count
}

// ── ROULETTE ──────────────────────────────────────────────────────────────────
router.post('/roulette', requireAuth, [
  body('bet').isInt({ min: 10, max: 1000 }),
  body('type').isIn(['red','black','green','odd','even','1-18','19-36']),
], async (req, res) => {
  const { bet, type } = req.body;
  try {
    const { data: user } = await supabase.from('users').select('coins').eq('id', req.session.userId).single();
    if (!user || user.coins < bet) return res.status(400).json({ error: 'Insufficient coins' });

    const RED = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
    const NUMBERS = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
    const idx = Math.floor(Math.random() * 37);
    const landed = NUMBERS[idx];
    const color = landed === 0 ? 'green' : RED.includes(landed) ? 'red' : 'black';
    const isOdd = landed > 0 && landed % 2 !== 0;

    let win = false, mult = 0;
    if      (type === 'red'   && color === 'red')   { win = true; mult = 2; }
    else if (type === 'black' && color === 'black') { win = true; mult = 2; }
    else if (type === 'green' && color === 'green') { win = true; mult = 14; }
    else if (type === 'odd'   && isOdd)             { win = true; mult = 2; }
    else if (type === 'even'  && landed > 0 && !isOdd){ win = true; mult = 2; }
    else if (type === '1-18'  && landed >= 1 && landed <= 18) { win = true; mult = 2; }
    else if (type === '19-36' && landed >= 19 && landed <= 36){ win = true; mult = 2; }

    const delta = win ? bet * (mult - 1) : -bet;
    const coins = await adjustCoins(req.session.userId, req.session.username, delta, 'roulette', `Landed ${landed} (${color})`, { bet, landed, color });
    res.json({ landed, color, win, delta, coins });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// ── WHEEL ─────────────────────────────────────────────────────────────────────
router.post('/wheel', requireAuth, async (req, res) => {
  const COST = 10;
  try {
    const { data: user } = await supabase.from('users').select('coins').eq('id', req.session.userId).single();
    if (!user || user.coins < COST) return res.status(400).json({ error: 'Insufficient coins' });

    const SEGS = [50,0,20,200,10,0,30,5,100,0,15,25];
    const idx = Math.floor(Math.random() * SEGS.length);
    const prize = SEGS[idx];
    const delta = prize > 0 ? prize - COST : -COST;
    const coins = await adjustCoins(req.session.userId, req.session.username, delta, 'wheel', `Segment ${idx}, prize ${prize}`, { segment: idx, prize });
    res.json({ segment: idx, prize, delta, coins });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// ── PONG ──────────────────────────────────────────────────────────────────────
router.post('/pong', requireAuth, [body('won').isBoolean()], async (req, res) => {
  const { won } = req.body;
  const delta = won ? 30 : -5;
  try {
    const coins = await adjustCoins(req.session.userId, req.session.username, delta, 'pong', won ? 'Won match' : 'Lost match', { won });
    res.json({ delta, coins });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// ── ULTIMATUM ─────────────────────────────────────────────────────────────────
router.post('/ultimatum', requireAuth, [body('offer').isInt({ min: 0, max: 50 })], async (req, res) => {
  const { offer } = req.body;
  const cost = 10;
  try {
    const acceptThreshold = 10 + Math.floor(Math.random() * 15);
    const accepted = offer >= acceptThreshold;
    let delta = -cost;
    if (accepted) delta += (50 - offer);
    const coins = await adjustCoins(req.session.userId, req.session.username, delta, 'ultimatum', accepted ? 'Accepted' : 'Rejected', { offer, accepted });
    res.json({ accepted, delta, coins, cpusWanted: acceptThreshold });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// ── P-RUN ─────────────────────────────────────────────────────────────────────
router.post('/prun', requireAuth, [body('score').isInt({ min: 0 })], async (req, res) => {
  const { score } = req.body;
  const cost = 5;
  try {
    const reward = Math.min(50, Math.floor(score / 10));
    const delta = reward - cost;
    const coins = await adjustCoins(req.session.userId, req.session.username, delta, 'prun', `Score ${score}`, { score, reward });
    res.json({ delta, reward, coins });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// ── ONE BP ────────────────────────────────────────────────────────────────────
router.post('/bp', requireAuth, [body('won').isBoolean()], async (req, res) => {
  const { won } = req.body;
  const cost = 10;
  const delta = won ? 20 - cost : -cost;
  try {
    const coins = await adjustCoins(req.session.userId, req.session.username, delta, 'bp', won ? 'Won' : 'Lost', { won });
    res.json({ delta, coins });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// ── RECORDS & LEADERBOARDS ────────────────────────────────────────────────────

router.get('/all-records', async (req, res) => {
  try {
    const { data } = await supabase.from('game_records').select('*').order('at', { ascending: false }).limit(50);
    res.json({ records: data || [] });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/records/:game', async (req, res) => {
  const { game } = req.params;
  try {
    const { data } = await supabase.from('game_records').select('*').eq('game', game).order('at', { ascending: false }).limit(20);
    res.json({ records: data || [] });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/game-leaderboard/:game', async (req, res) => {
  const { game } = req.params;
  try {
    const { data } = await supabase.from('game_leaderboard').select('*').eq('game_name', game).order('total_coins', { ascending: false }).limit(20);
    res.json({ leaderboard: (data || []).map((e, i) => ({
      rank: i + 1, username: e.username, totalCoins: e.total_coins, totalWins: e.total_wins, gamesPlayed: e.games_played, bestScore: e.best_score
    }))});
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.post('/manual-entry', [
  body('game').isIn(['roulette', 'wheel', 'pong', 'ultimatum', 'prun', 'bp']),
  body('username').trim().notEmpty(),
  body('delta').isInt(),
], async (req, res) => {
  const { game, username, delta, score } = req.body;
  try {
    await supabase.from('game_records').insert({
      game, username, delta, won: delta > 0, detail: 'Manual Entry', user_id: null, extra: { manual: true, score: score || 0 }
    });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
