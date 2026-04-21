'use strict';
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const supabase = require('../middleware/supabase');

// ── REGISTER ────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { username, password, email } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    // Check if exists
    const { data: existing } = await supabase.from('users').select('id').eq('username', username).single();
    if (existing) return res.status(400).json({ error: 'Username already taken' });

    const hashedPassword = await bcrypt.hash(password, 12);
    const { data: user, error } = await supabase
      .from('users')
      .insert({ username, password_hash: hashedPassword, email, coins: 500 })
      .select()
      .single();

    if (error) throw error;

    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ success: true, user: { username: user.username, coins: user.coins } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// ── LOGIN ───────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();

    if (error || !user) return res.status(401).json({ error: 'Invalid username or password' });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid username or password' });

    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ success: true, user: { username: user.username, coins: user.coins } });
  } catch (e) {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', async (req, res) => {
  if (!req.session.userId) return res.json({ loggedIn: false });
  try {
    const { data: user } = await supabase.from('users').select('username, coins').eq('id', req.session.userId).single();
    if (!user) return res.json({ loggedIn: false });
    res.json({ loggedIn: true, user });
  } catch (e) { res.json({ loggedIn: false }); }
});

router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

module.exports = router;
