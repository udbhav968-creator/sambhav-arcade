'use strict';
const router = require('express').Router();
const supabase = require('../middleware/supabase');

router.get('/', async (req, res) => {
  try {
    const { data } = await supabase.from('leaderboard').select('*').order('total_coins', { ascending: false }).limit(100);
    const mapped = (data || []).map((e, i) => ({
      rank: i + 1,
      username: e.username,
      totalCoins: e.total_coins,
      totalWins: e.total_wins,
      gamesPlayed: e.games_played
    }));
    res.json({ leaderboard: mapped });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
