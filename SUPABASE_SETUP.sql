-- ══════════════════════════════════════════════════════
--  SAMBHAV ARCADE — Supabase Schema
--  Paste this entire file into Supabase SQL Editor and RUN
-- ══════════════════════════════════════════════════════

-- 1. Users
create table if not exists users (
  id           uuid primary key default gen_random_uuid(),
  username     text unique not null,
  email        text unique not null,
  password_hash text not null,
  coins        int not null default 500,
  created_at   timestamptz not null default now()
);

-- 2. Transactions (coin history)
create table if not exists transactions (
  id         bigserial primary key,
  user_id    uuid references users(id) on delete cascade,
  username   text not null,
  delta      int not null,
  type       text not null,   -- game name
  detail     text,
  at         timestamptz not null default now()
);

-- 3. Global leaderboard
create table if not exists leaderboard (
  user_id      uuid primary key references users(id) on delete cascade,
  username     text not null,
  total_wins   int not null default 0,
  total_coins  int not null default 500,
  games_played int not null default 0
);

-- 4. Game records (every single play session)
create table if not exists game_records (
  id         bigserial primary key,
  game       text not null,
  user_id    uuid references users(id) on delete set null,  -- nullable for manual entries
  username   text not null,
  delta      int not null,
  won        boolean not null default false,
  detail     text,
  extra      jsonb,
  at         timestamptz not null default now()
);

-- 5. Per-game leaderboard
create table if not exists game_leaderboard (
  id           bigserial primary key,
  game         text not null,
  user_id      uuid references users(id) on delete cascade,
  username     text not null,
  total_coins  int not null default 0,
  total_wins   int not null default 0,
  games_played int not null default 0,
  best_score   int not null default 0,
  unique(game, user_id)
);

-- ── Indexes for performance ──
create index if not exists idx_transactions_user on transactions(user_id);
create index if not exists idx_game_records_game on game_records(game);
create index if not exists idx_game_records_at   on game_records(at desc);
create index if not exists idx_game_lb_game      on game_leaderboard(game);

-- ── Row Level Security: disable for server-side usage (service role key bypasses anyway) ──
alter table users          disable row level security;
alter table transactions   disable row level security;
alter table leaderboard    disable row level security;
alter table game_records   disable row level security;
alter table game_leaderboard disable row level security;

-- ── Stored Procedures (RPCs) ──

-- A. Atomically increment coins and return new total
create or replace function increment_coins(user_id uuid, amount int)
returns int as $$
declare
  new_coins int;
begin
  update users set coins = coins + amount where id = user_id returning coins into new_coins;
  return new_coins;
end;
$$ language plpgsql;

-- B. Update global leaderboard
create or replace function update_leaderboard(u_id uuid, u_name text, won boolean, coins_won int)
returns void as $$
begin
  insert into leaderboard (user_id, username, total_wins, total_coins, games_played)
  values (u_id, u_name, case when won then 1 else 0 end, coins_won, 1)
  on conflict (user_id) do update set
    username = excluded.username,
    total_wins = leaderboard.total_wins + (case when won then 1 else 0 end),
    total_coins = leaderboard.total_coins + coins_won,
    games_played = leaderboard.games_played + 1;
end;
$$ language plpgsql;

-- C. Update per-game leaderboard
create or replace function update_game_leaderboard(g_name text, u_id uuid, u_name text, won boolean, coins_won int, u_score int)
returns void as $$
begin
  insert into game_leaderboard (game, user_id, username, total_coins, total_wins, games_played, best_score)
  values (g_name, u_id, u_name, coins_won, case when won then 1 else 0 end, 1, u_score)
  on conflict (game, user_id) do update set
    username = excluded.username,
    total_wins = game_leaderboard.total_wins + (case when won then 1 else 0 end),
    total_coins = game_leaderboard.total_coins + coins_won,
    games_played = game_leaderboard.games_played + 1,
    best_score = greatest(game_leaderboard.best_score, u_score);
end;
$$ language plpgsql;
