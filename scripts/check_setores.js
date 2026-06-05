const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const url = process.env.WAR_ROOM_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY;
const schema = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || 'chatbot';
const table = 'setores_diarios';

if (!url || !key) {
  console.error('Missing WAR_ROOM_SUPABASE_URL or WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(2);
}

const client = createClient(url, key);

(async () => {
  try {
    const { data, error } = await client.from(`${schema}.${table}`).select('id', { head: false, count: 'exact' }).limit(1);
    // If PostgREST returns count via headers, supabase-js may not return it here. Use a simple count query.
    const res = await client.rpc('count_rows', { p_table := `${schema}.${table}` }).catch(() => null);

    // Fallback: run a simple select count via SQL (requires service role)
    const sql = `SELECT count(*)::bigint as cnt FROM ${schema}.${table}`;
    const { data: raw, error: sqlErr } = await client.rpc('sql', { q: sql }).catch(() => ({ data: null, error: 'rpc-failed' }));

    // Prefer raw if available
    if (sqlErr) {
      // Try simple select
      const { data: rows, error: selErr } = await client.from(`${schema}.${table}`).select('id');
      if (selErr) throw selErr;
      console.log('Rows sample count:', (rows || []).length);
    } else {
      console.log('Count result:', raw);
    }
  } catch (e) {
    console.error('Error checking table:', e.message || e);
    process.exit(1);
  }
})();
