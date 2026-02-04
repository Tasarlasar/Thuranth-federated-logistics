#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Test results tracking
const testResults = {
  packages: {},
  services: {},
  apps: {},
  summary: {
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0
  }
};

// Function to run tests for a project
function runTests(projectPath, projectName, category) {
  console.log(`\n🧪 Testing ${category}/${projectName}...`);
  
  try {
    const result = execSync('npm test', { 
      cwd: projectPath, 
      stdio: 'pipe',
      encoding: 'utf8'
    });
    
    // Parse test results from output
    const lines = result.split('\n');
    let testsPassed = 0;
    let testsFailed = 0;
    let testsSkipped = 0;
    
    for (const line of lines) {
      if (line.includes('Tests:')) {
        const match = line.match(/(\d+) passed/);
        if (match) testsPassed = parseInt(match[1]);
        
        const failMatch = line.match(/(\d+) failed/);
        if (failMatch) testsFailed = parseInt(failMatch[1]);
        
        const skipMatch = line.match(/(\d+) skipped/);
        if (skipMatch) testsSkipped = parseInt(skipMatch[1]);
      }
    }
    
    testResults[category][projectName] = {
      status: 'PASSED',
      passed: testsPassed,
      failed: testsFailed,
      skipped: testsSkipped,
      output: result
    };
    
    testResults.summary.passed += testsPassed;
    testResults.summary.failed += testsFailed;
    testResults.summary.skipped += testsSkipped;
    
    console.log(`✅ ${projectName}: ${testsPassed} passed, ${testsFailed} failed, ${testsSkipped} skipped`);
    
  } catch (error) {
    console.log(`❌ ${projectName}: FAILED`);
    
    testResults[category][projectName] = {
      status: 'FAILED',
      error: error.message,
      output: error.stdout || error.stderr || ''
    };
    
    testResults.summary.failed++;
  }
  
  testResults.summary.total++;
}

// Function to check if project has tests
function hasTests(projectPath) {
  const packageJsonPath = path.join(projectPath, 'package.json');
  if (!fs.existsSync(packageJsonPath)) return false;
  
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  return packageJson.scripts && packageJson.scripts.test;
}

// Main execution
console.log('🚀 Starting Comprehensive Test Suite...\n');

// Test packages
const packagesDir = './packages';
if (fs.existsSync(packagesDir)) {
  const packages = fs.readdirSync(packagesDir).filter(dir => 
    fs.statSync(path.join(packagesDir, dir)).isDirectory()
  );
  
  for (const pkg of packages) {
    const pkgPath = path.join(packagesDir, pkg);
    if (hasTests(pkgPath)) {
      runTests(pkgPath, pkg, 'packages');
    } else {
      console.log(`⚠️  packages/${pkg}: No tests found`);
      testResults.packages[pkg] = { status: 'NO_TESTS' };
    }
  }
}

// Test services
const servicesDir = './services';
if (fs.existsSync(servicesDir)) {
  const services = fs.readdirSync(servicesDir).filter(dir => 
    fs.statSync(path.join(servicesDir, dir)).isDirectory()
  );
  
  for (const service of services) {
    const servicePath = path.join(servicesDir, service);
    if (hasTests(servicePath)) {
      runTests(servicePath, service, 'services');
    } else {
      console.log(`⚠️  services/${service}: No tests found`);
      testResults.services[service] = { status: 'NO_TESTS' };
    }
  }
}

// Test apps
const appsDir = './apps';
if (fs.existsSync(appsDir)) {
  const apps = fs.readdirSync(appsDir).filter(dir => 
    fs.statSync(path.join(appsDir, dir)).isDirectory()
  );
  
  for (const app of apps) {
    const appPath = path.join(appsDir, app);
    if (hasTests(appPath)) {
      runTests(appPath, app, 'apps');
    } else {
      console.log(`⚠️  apps/${app}: No tests found`);
      testResults.apps[app] = { status: 'NO_TESTS' };
    }
  }
}

// Generate summary report
console.log('\n📊 TEST SUMMARY REPORT');
console.log('='.repeat(50));

console.log('\n📦 PACKAGES:');
for (const [name, result] of Object.entries(testResults.packages)) {
  const status = result.status === 'PASSED' ? '✅' : 
                result.status === 'FAILED' ? '❌' : '⚠️';
  console.log(`  ${status} ${name}: ${result.status}`);
  if (result.passed) console.log(`    Tests: ${result.passed} passed, ${result.failed} failed`);
}

console.log('\n🔧 SERVICES:');
for (const [name, result] of Object.entries(testResults.services)) {
  const status = result.status === 'PASSED' ? '✅' : 
                result.status === 'FAILED' ? '❌' : '⚠️';
  console.log(`  ${status} ${name}: ${result.status}`);
  if (result.passed) console.log(`    Tests: ${result.passed} passed, ${result.failed} failed`);
}

console.log('\n📱 APPLICATIONS:');
for (const [name, result] of Object.entries(testResults.apps)) {
  const status = result.status === 'PASSED' ? '✅' : 
                result.status === 'FAILED' ? '❌' : '⚠️';
  console.log(`  ${status} ${name}: ${result.status}`);
  if (result.passed) console.log(`    Tests: ${result.passed} passed, ${result.failed} failed`);
}

console.log('\n🎯 OVERALL SUMMARY:');
console.log(`  Total Projects: ${testResults.summary.total}`);
console.log(`  Tests Passed: ${testResults.summary.passed}`);
console.log(`  Tests Failed: ${testResults.summary.failed}`);
console.log(`  Tests Skipped: ${testResults.summary.skipped}`);

// Save detailed results to file
fs.writeFileSync('test-results.json', JSON.stringify(testResults, null, 2));
console.log('\n📄 Detailed results saved to test-results.json');

// Exit with appropriate code
const hasFailures = Object.values(testResults.packages).some(r => r.status === 'FAILED') ||
                   Object.values(testResults.services).some(r => r.status === 'FAILED') ||
                   Object.values(testResults.apps).some(r => r.status === 'FAILED');

if (hasFailures) {
  console.log('\n❌ Some tests failed. Check individual project outputs for details.');
  process.exit(1);
} else {
  console.log('\n✅ All tests passed successfully!');
  process.exit(0);
}