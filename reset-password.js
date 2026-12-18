const { Pool } = require('pg');
const fs = require('fs');
const crypto = require('crypto');

// Load database URL
const t = fs.readFileSync('.env.local', 'utf8');
const m = t.match(/DATABASE_URL="([^"]+)"/);
if (!m) {
  console.error('DATABASE_URL not found in .env.local');
  process.exit(1);
}

const pool = new Pool({ connectionString: m[1], max: 5 });

// Generate a temporary password
function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password + '1!';
}

// Hash password using scrypt (Better Auth's default)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function resetPassword() {
  const email = 'isaacasiire@gmail.com';
  const tempPassword = generateTempPassword();
  const passwordHash = hashPassword(tempPassword);

  console.log('=== Resetting Password ===\n');
  console.log('Email:', email);
  console.log('Temporary Password:', tempPassword);
  console.log('\nUpdating database...\n');

  try {
    // First, check if user exists
    const userCheck = await pool.query(
      'SELECT id, email, name FROM "user" WHERE email = $1',
      [email]
    );

    if (userCheck.rows.length === 0) {
      console.error('❌ User not found with email:', email);
      await pool.end();
      process.exit(1);
    }

    const userId = userCheck.rows[0].id;
    console.log('Found user ID:', userId);

    // Update the password in the account table
    const updateResult = await pool.query(
      `UPDATE account 
       SET password = $1, "updatedAt" = NOW()
       WHERE "userId" = $2 AND providerId = 'credential'
       RETURNING id`,
      [passwordHash, userId]
    );

    if (updateResult.rows.length === 0) {
      // If no credential account exists, create one
      console.log('No credential account found, creating one...');
      await pool.query(
        `INSERT INTO account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
         VALUES (gen_random_text(), $1, 'credential', $2, $3, NOW(), NOW())`,
        [userId, userId, passwordHash]
      );
    }

    console.log('✅ Password reset successful!\n');
    console.log('=== Login Credentials ===');
    console.log('Email:', email);
    console.log('Password:', tempPassword);
    console.log('\nYou can now log in with these credentials.');
    console.log('⚠️  Please change this password after first login.');

  } catch (error) {
    console.error('❌ Error resetting password:', error.message);
  } finally {
    await pool.end();
  }
}

// Helper function to generate random text IDs (Better Auth style)
function gen_random_text() {
  return crypto.randomBytes(16).toString('hex');
}

// Override the query to handle gen_random_text
pool.query = (function(original) {
  return function(text, params) {
    text = text.replace(/gen_random_text\(\)/g, () => `'${gen_random_text()}'`);
    return original.call(this, text, params);
  };
})(pool.query);

resetPassword().catch(console.error);