'use strict';
const { createClient } = require('@supabase/supabase-js');

// ── SUPABASE CLIENT ─────────────────────────────────────────────────────────
// Using Service Role Key for server-side administrative access.

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('\n⚠️  Supabase URL or Service Key missing in .env!\n');
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

module.exports = supabase;
