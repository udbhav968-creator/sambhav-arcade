'use strict';
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet  = require('helmet');
const cors    = require('cors');
const rateLimit = require('express-rate-limit');
const path    = require('path');
const { v4: uuidv4 } = require('uuid');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc:  ["'self'", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc:   ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:    ["'self'", "https://fonts.gstatic.com"],
      imgSrc:     ["'self'", "data:", "https://media.giphy.com", "https://i.giphy.com"],
      connectSrc: ["'self'"],
    }
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({ origin: false }));

// Rate limiting
const generalLimiter = rateLimit({ windowMs: 15*60*1000, max: 300, message: { error: 'Too many requests' } });
const authLimiter    = rateLimit({ windowMs: 15*60*1000, max: 1000, message: { error: 'Too many auth attempts' } });
const gameLimiter    = rateLimit({ windowMs:  1*60*1000, max: 500,  message: { error: 'Slow down!' } });
const exportLimiter  = rateLimit({ windowMs:  1*60*1000, max: 20,  message: { error: 'Export rate limit' } });

app.use(generalLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

// Session
app.use(session({
  genid: () => uuidv4(),
  secret: process.env.SESSION_SECRET || uuidv4() + uuidv4(),
  resave: false,
  saveUninitialized: false,
  name: 'gta_sid',
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 * 2  // 2 h
  }
}));

// Static files
app.use(express.static(path.join(__dirname, 'public'), { dotfiles: 'deny' }));

// Simple request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/auth',        authLimiter,   require('./routes/auth'));
app.use('/api/game',        gameLimiter,   require('./routes/game'));
app.use('/api/leaderboard',                require('./routes/leaderboard'));
app.use('/api/export',      exportLimiter, require('./routes/export'));

// SPA fallback
app.get(/^(?!\/api).+/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🎪 GTA 1.0 Sambhav Arcade (Supabase) → http://localhost:${PORT}\n`);
});

module.exports = app;
