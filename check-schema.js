const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000
});
async function test() {
  try {
    const tables = ['user', 'session', 'account', 'verification', 'businesses', 'invoices'];
    for (const table of tables) {
      const result = await pool.query(
        "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = $1 AND table_schema = 'public' ORDER BY ordinal_position;",
        [table]
      );
      console.log(`\n=== ${table} ===`);
      result.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type} ${r.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}${r.column_default ? ' DEFAULT ' + r.column_default : ''}`));
    }
    pool.end();
  } catch(e) {
    console.error('Error:', e.message);
    pool.end();
  }
}
test();
