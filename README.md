# 🎪 Sambhav Arcade — GTA 1.0

A full-stack secure web arcade for Bennett University's GTA 1.0 event.

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# 3. Open in browser
# http://localhost:3000
```

## 📁 Structure

```
gta-arcade/
├── server.js              ← Express app + security middleware
├── routes/
│   ├── auth.js            ← Register, Login, Logout, /me
│   ├── game.js            ← Roulette, Wheel, Pong, History
│   └── leaderboard.js     ← Top players
├── middleware/
│   ├── db.js              ← NeDB embedded database
│   └── auth.js            ← requireAuth guard
├── public/
│   └── index.html         ← Full SPA (6 pages)
└── db/                    ← Auto-created database files
```

## 🔐 Security Features

- **Helmet.js** — 12 security headers incl. CSP, X-Frame-Options, HSTS
- **bcryptjs** — passwords hashed with 12 rounds
- **express-rate-limit** — 200 req/15m general, 20 req/15m auth, 60 req/min games
- **express-validator** — all inputs validated server-side
- **express-session** — HttpOnly, SameSite=Strict cookies; session regenerated on login
- **Server-side game logic** — all coin outcomes computed on server, never trusted from client
- **CSP headers** — restricts script/style sources to self

## 🎮 6 Pages

1. **Home** — Event info, game cards, Sambhav branding
2. **Auth** — Login + Register with validation
3. **Arcade** — Roulette / Wheel of Fortune / Pong (all server-connected)
4. **Leaderboard** — Live top 20 players
5. **Profile** — Stats + recent transaction history
6. **About** — Event details, stall info, contacts

## 📡 API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/register | — | Create account |
| POST | /api/auth/login | — | Login |
| POST | /api/auth/logout | ✓ | Logout |
| GET | /api/auth/me | ✓ | Current user |
| POST | /api/game/roulette | ✓ | Spin roulette |
| POST | /api/game/wheel | ✓ | Spin wheel |
| POST | /api/game/pong | ✓ | Submit pong result |
| GET | /api/game/history | ✓ | Last 20 transactions |
| GET | /api/leaderboard | — | Top 20 players |

## 🌍 Production

```bash
NODE_ENV=production SESSION_SECRET=your_long_random_secret node server.js
```
