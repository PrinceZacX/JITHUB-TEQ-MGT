const { Pool } = require('pg');
const fs = require('fs');

const envContent = fs.readFileSync('.env.local', 'utf8');
const match = envContent.match(/DATABASE_URL="([^"]+)"/);
const connectionString = match[1];

console.log('Testing database connection...');
console.log('Connection string:', connectionString.replace(/:[^:@]+@/, ':****@'));

const pool = new Pool({ 
  connectionString,
  connectionTimeoutMillis: 10000 
});

pool.query('SELECT NOW() as time, version() as version')
  .then(result => {
    console.log('✅ Database connected successfully');
    console.log('Time:', result.rows[0].time);
    console.log('Version:', result.rows[0].version.split(' ')[0]);
    pool.end();
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Database connection failed:', error.message);
    if (error.code) console.error('Error code:', error.code);
    pool.end();
    process.exit(1);
  });