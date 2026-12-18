const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000
});
async function test() {
  try {
    const result = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;");
    console.log('Tables in neondb:');
    result.rows.forEach(r => console.log('  - ' + r.table_name));
    pool.end();
  } catch(e) {
    console.error('Error:', e.message);
    pool.end();
  }
}
test();
