const { Pool } = require('pg');
const fs = require('fs');
const crypto = require('crypto');

const t = fs.readFileSync('.env.local', 'utf8');
const m = t.match(/DATABASE_URL="([^"]+)"/);
const pool = new Pool({ connectionString: m[1], max: 5 });

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password + '1!';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

async function resetPassword() {
  const email = 'isaacasiire@gmail.com';
  const tempPassword = generateTempPassword();
  const passwordHash = hashPassword(tempPassword);

  console.log('=== Password Reset ===\n');
  console.log('Email:', email);
  console.log('Temp Password:', tempPassword);

  try {
    const userResult = await pool.query(
      'SELECT id FROM "user" WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      console.error('User not found');
      await pool.end();
      return;
    }

    const userId = userResult.rows[0].id;
    console.log('User ID:', userId);

    await pool.query(
      'UPDATE account SET password = $1 WHERE "userId" = $2',
      [passwordHash, userId]
    );

    console.log('\n✓ Password updated successfully!\n');
    console.log('=== Login Credentials ===');
    console.log('Email:', email);
    console.log('Password:', tempPassword);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

resetPassword();