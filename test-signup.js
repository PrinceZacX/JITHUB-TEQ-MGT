const http = require('http');

const BASE_URL = 'http://localhost:3000';

function makeRequest(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function testSignUp() {
  console.log('=== Testing Sign-Up Flow ===\n');

  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'testpass123';
  const testName = 'Test User';

  console.log('1. Testing sign-up...');
  console.log(`   Email: ${testEmail}`);
  console.log(`   Name: ${testName}`);
  
  try {
    const signUpRes = await makeRequest('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
        name: testName
      })
    });
    
    console.log(`   Status: ${signUpRes.status}`);
    
    if (signUpRes.status === 200) {
      const signUpData = JSON.parse(signUpRes.body);
      console.log('   ✅ Sign-up successful!');
      console.log(`   User ID: ${signUpData.user?.id || 'N/A'}`);
      console.log(`   Email: ${signUpData.user?.email || 'N/A'}`);
    } else {
      console.log('   ❌ Sign-up failed');
      console.log('   Response:', signUpRes.body.substring(0, 200));
      return;
    }
  } catch (err) {
    console.log(`   ❌ Sign-up error: ${err.message}`);
    return;
  }

  console.log('\n2. Testing sign-in with new account...');
  
  try {
    const signInRes = await makeRequest('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword
      })
    });
    
    console.log(`   Status: ${signInRes.status}`);
    
    if (signInRes.status === 200) {
      const signInData = JSON.parse(signInRes.body);
      console.log('   ✅ Sign-in successful!');
      console.log(`   User ID: ${signInData.user?.id || 'N/A'}`);
    } else {
      console.log('   ❌ Sign-in failed');
      console.log('   Response:', signInRes.body.substring(0, 200));
    }
  } catch (err) {
    console.log(`   ❌ Sign-in error: ${err.message}`);
  }

  console.log('\n=== Test Complete ===');
}

testSignUp().catch(console.error);
