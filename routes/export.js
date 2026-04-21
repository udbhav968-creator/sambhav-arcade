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
    const { data: allUsers } = await supabase.from('users').select('*');
    userSheet.addRows(allUsers || []);

    // ── LEADERBOARD SHEET ──
    const lbSheet = workbook.addWorksheet('Global Leaderboard');
    lbSheet.columns = [
      { header: 'Rank', key: 'rank', width: 8 },
      { header: 'Username', key: 'username', width: 20 },
      { header: 'Total Coins Won', key: 'total_coins', width: 15 },
      { header: 'Total Wins', key: 'total_wins', width: 12 },
      { header: 'Games Played', key: 'games_played', width: 12 }
    ];
    const { data: top } = await supabase.from('leaderboard').select('*').order('total_coins', { ascending: false });
    lbSheet.addRows((top || []).map((e, i) => ({ ...e, rank: i + 1 })));

    // ── TRANSACTIONS SHEET ──
    const txSheet = workbook.addWorksheet('Transactions');
    txSheet.columns = [
      { header: 'Username', key: 'username', width: 20 },
      { header: 'Δ Coins', key: 'delta', width: 10 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Detail', key: 'detail', width: 30 },
      { header: 'Time', key: 'at', width: 25 }
    ];
    const { data: txs } = await supabase.from('transactions').select('*').order('at', { ascending: false });
    txSheet.addRows(txs || []);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Arcade_Supabase_Export.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Export failed' });
  }
});

module.exports = router;
