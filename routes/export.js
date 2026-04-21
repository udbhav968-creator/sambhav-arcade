'use strict';
const router = require('express').Router();
const ExcelJS = require('exceljs');
const supabase = require('../middleware/supabase');

router.get('/all-data', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    
    // ── USERS SHEET ──
    const userSheet = workbook.addWorksheet('Users');
    userSheet.columns = [
      { header: 'ID', key: 'id', width: 40 },
      { header: 'Username', key: 'username', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Coins', key: 'coins', width: 10 },
      { header: 'Created At', key: 'created_at', width: 25 }
    ];
    const { data: allUsers, error: uErr } = await supabase.from('users').select('*');
    if (!uErr && allUsers) userSheet.addRows(allUsers);

    // ── LEADERBOARD SHEET ──
    const lbSheet = workbook.addWorksheet('Global Leaderboard');
    lbSheet.columns = [
      { header: 'Rank', key: 'rank', width: 8 },
      { header: 'Username', key: 'username', width: 20 },
      { header: 'Total Coins Won', key: 'total_coins', width: 15 },
      { header: 'Total Wins', key: 'total_wins', width: 12 },
      { header: 'Games Played', key: 'games_played', width: 12 }
    ];
    const { data: top, error: lErr } = await supabase.from('leaderboard').select('*').order('total_coins', { ascending: false });
    if (!lErr && top) {
      lbSheet.addRows(top.map((e, i) => ({ ...e, rank: i + 1 })));
    }

    // ── GAME RECORDS SHEET (ALL SESSIONS) ──
    const gameSheet = workbook.addWorksheet('Game Sessions');
    gameSheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Game', key: 'game', width: 15 },
      { header: 'Username', key: 'username', width: 20 },
      { header: 'Δ Coins', key: 'delta', width: 10 },
      { header: 'Result', key: 'won', width: 10 },
      { header: 'Detail', key: 'detail', width: 30 },
      { header: 'Manual?', key: 'is_manual', width: 10 },
      { header: 'Time', key: 'at', width: 25 }
    ];
    const { data: records, error: rErr } = await supabase.from('game_records').select('*').order('at', { ascending: false });
    if (!rErr && records) {
      gameSheet.addRows(records.map(r => ({
        ...r,
        won: r.won ? 'WIN' : 'LOSS',
        is_manual: r.extra && r.extra.manual ? 'YES' : 'NO'
      })));
    }

    // ── TRANSACTIONS SHEET ──
    const txSheet = workbook.addWorksheet('Transactions');
    txSheet.columns = [
      { header: 'Username', key: 'username', width: 20 },
      { header: 'Δ Coins', key: 'delta', width: 10 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Detail', key: 'detail', width: 30 },
      { header: 'Time', key: 'at', width: 25 }
    ];
    const { data: txs, error: tErr } = await supabase.from('transactions').select('*').order('at', { ascending: false });
    if (!tErr && txs) txSheet.addRows(txs);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Sambhav_Arcade_Full_Records.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    console.error('Export Error:', e);
    res.status(500).json({ error: 'Export failed: ' + e.message });
  }
});

module.exports = router;
