const { Pool } = require('pg');
const fs = require('fs');
const t = fs.readFileSync('.env.local','utf8');
const m = t.match(/DATABASE_URL="([^"]+)"/);
if (!m) { console.log('no url'); process.exit(1); }
const pool = new Pool({ connectionString: m[1], connectionTimeoutMillis: 10000 });
async function check() {
  try {
    const r = await pool.query("SELECT id, name, email, email_verified FROM \"user\" WHERE email = $1", ['isaacasiire@gmail.com']);
    console.log('User rows:', r.rows.length);
    if (r.rows.length > 0) {
      console.log('User:', JSON.stringify(r.rows[0], null, 2));
    }
    const r2 = await pool.query("SELECT id, account_id, provider_id, password, created_at FROM account WHERE user_id = $1 AND provider_id = 'credential'", [r.rows[0].id]);
    if (r2.rows.length > 0) {
      console.log('Account rows:', r2.rows.length);
      r2.rows.forEach(r => {
        console.log('  account id:', r.id);
        console.log('  user_id:', r.user_id);
        console.log('  provider_id:', r.provider_id);
        console.log('  has_password:', !!r.password);
        console.log('  password_length:', r.password ? r.password.length : 0);
      });
    }
    pool.end();
  } catch(e) {
    console.error('Error:', e.message);
    pool.end();
  }
}
check();