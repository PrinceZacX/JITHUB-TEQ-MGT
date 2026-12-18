const http = require('http');

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    }).on('error', reject);
  });
}

async function testFinalFix() {
  console.log('=== Testing Final Navigation Fix ===\n');

  try {
    console.log('1. Testing home page...');
    const homeRes = await makeRequest('/');
    console.log(`   Status: ${homeRes.status}`);
    
    if (homeRes.status === 200) {
      console.log('   [OK] Home page loaded');
      
      // Check for specific errors
      if (homeRes.body.includes('Element type is invalid')) {
        console.log('   [FAIL] Still seeing Element type invalid error');
      } else if (homeRes.body.includes('TabletNavRail')) {
        console.log('   [FAIL] TabletNavRail error detected');
      } else if (homeRes.body.includes('Objects are not valid as a React child')) {
        console.log('   [FAIL] Still seeing React child error');
      } else {
        console.log('   [OK] No React errors detected');
      }
      
      // Check if navigation is present
      if (homeRes.body.includes('nav') || homeRes.body.includes('NAVIGATION')) {
        console.log('   [OK] Navigation structure present');
      }
    } else {
      console.log(`   [FAIL] Home page returned ${homeRes.status}`);
    }

    console.log('\n=== Test Complete ===');
    console.log('Visit http://localhost:3000 in your browser to verify.');

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testFinalFix();