const { Pool } = require('pg');
const fs = require('fs');
const t = fs.readFileSync('.env.local','utf8');
const m = t.match(/DATABASE_URL="([^"]+)"/);
if (!m) { console.log('no url'); process.exit(1); }
const pool = new Pool({ connectionString: m[1], connectionTimeoutMillis: 10000 });
async function check() {
  try {
    const r = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;");
    console.log('Tables in database:');
    r.rows.forEach((r) => console.log('  - ' + r.table_name));
    pool.end();
  } catch(e) {
    console.error('Error:', e.message);
    pool.end();
  }
}
check();