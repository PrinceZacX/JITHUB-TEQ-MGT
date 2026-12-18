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

async function testSidebarImplementation() {
  console.log('=== TESTING SIDEBAR IMPLEMENTATION ===\n');

  try {
    // Test 1: Home page loads
    console.log('1. Testing home page load...');
    const homeRes = await makeRequest('/');
    console.log(`   Status: ${homeRes.status}`);
    
    if (homeRes.status === 200) {
      console.log('   ✅ Home page loads successfully\n');
      
      // Check for navigation components
      const hasDesktopSidebar = homeRes.body.includes('DesktopSidebar') || homeRes.body.includes('lg:block');
      const hasMobileNav = homeRes.body.includes('MobileSidebarNav') || homeRes.body.includes('lg:hidden');
      
      console.log(`   Desktop sidebar present: ${hasDesktopSidebar ? '✅' : '❌'}`);
      console.log(`   Mobile nav present: ${hasMobileNav ? '✅' : '❌'}\n`);
    } else {
      console.log(`   ❌ Home page failed to load\n`);
    }

    // Test 2: Sign-in page loads
    console.log('2. Testing sign-in page load...');
    const signInRes = await makeRequest('/sign-in');
    console.log(`   Status: ${signInRes.status}`);
    
    if (signInRes.status === 200) {
      console.log('   ✅ Sign-in page loads successfully\n');
    } else {
      console.log(`   ❌ Sign-in page failed to load\n`);
    }

    console.log('=== BASIC TESTS COMPLETE ===');
    console.log('\nManual testing required:');
    console.log('  1. Desktop: Test collapse/expand functionality');
    console.log('  2. Desktop: Test hover auto-expand when collapsed');
    console.log('  3. Desktop: Verify smooth width transitions (250-300ms)');
    console.log('  4. Mobile: Test drawer open/close');
    console.log('  5. Mobile: Test backdrop click to close');
    console.log('  6. Mobile: Test Escape key to close');
    console.log('  7. All: Test keyboard navigation');
    console.log('  8. All: Verify no hydration errors in console');
    console.log('  9. All: Test responsive breakpoints (640px, 1024px)');

  } catch (error) {
    console.error('Test error:', error.message);
  }
}

testSidebarImplementation();