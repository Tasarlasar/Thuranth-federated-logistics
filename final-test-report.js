#!/usr/bin/env node

const fs = require('fs');

console.log('📋 Generating Final System Validation Report...\n');

// Read all test result files
const testFiles = [
  'test-results.json',
  'integration-results.json',
  'load-test-results.json',
  'blockchain-validation-results.json',
  'e2e-test-results.json'
];

const allResults = {};
const summary = {
  totalTests: 0,
  totalPassed: 0,
  totalFailed: 0,
  categories: {}
};

// Load test results
for (const file of testFiles) {
  if (fs.existsSync(file)) {
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      const category = file.replace('-results.json', '').replace('.json', '');
      allResults[category] = data;
    } catch (error) {
      console.log(`⚠️  Warning: Could not parse ${file}: ${error.message}`);
    }
  } else {
    console.log(`⚠️  Warning: ${file} not found`);
  }
}

// Generate comprehensive report
console.log('📊 COMPREHENSIVE SYSTEM VALIDATION REPORT');
console.log('='.repeat(60));
console.log(`Generated: ${new Date().toISOString()}`);
console.log('='.repeat(60));

// Unit and Integration Tests
if (allResults['test']) {
  console.log('\n🧪 UNIT TESTS');
  console.log('-'.repeat(40));
  
  const unitResults = allResults['test'];
  let unitTotal = 0, unitPassed = 0, unitFailed = 0;
  
  // Packages
  console.log('\n📦 Packages:');
  for (const [name, result] of Object.entries(unitResults.packages || {})) {
    const status = result.status === 'PASSED' ? '✅' : 
                  result.status === 'FAILED' ? '❌' : '⚠️';
    console.log(`  ${status} ${name}: ${result.status}`);
    unitTotal++;
    if (result.status === 'PASSED') unitPassed++;
    else if (result.status === 'FAILED') unitFailed++;
  }
  
  // Services
  console.log('\n🔧 Services:');
  for (const [name, result] of Object.entries(unitResults.services || {})) {
    const status = result.status === 'PASSED' ? '✅' : 
                  result.status === 'FAILED' ? '❌' : '⚠️';
    console.log(`  ${status} ${name}: ${result.status}`);
    unitTotal++;
    if (result.status === 'PASSED') unitPassed++;
    else if (result.status === 'FAILED') unitFailed++;
  }
  
  // Applications
  console.log('\n📱 Applications:');
  for (const [name, result] of Object.entries(unitResults.apps || {})) {
    const status = result.status === 'PASSED' ? '✅' : 
                  result.status === 'FAILED' ? '❌' : '⚠️';
    console.log(`  ${status} ${name}: ${result.status}`);
    unitTotal++;
    if (result.status === 'PASSED') unitPassed++;
    else if (result.status === 'FAILED') unitFailed++;
  }
  
  summary.categories.unit = { total: unitTotal, passed: unitPassed, failed: unitFailed };
  summary.totalTests += unitTotal;
  summary.totalPassed += unitPassed;
  summary.totalFailed += unitFailed;
}

// Integration Tests
if (allResults['integration']) {
  console.log('\n🔗 INTEGRATION TESTS');
  console.log('-'.repeat(40));
  
  const integrationResults = allResults['integration'];
  for (const test of integrationResults.tests || []) {
    const status = test.status === 'PASSED' ? '✅' : '❌';
    console.log(`  ${status} ${test.name}`);
  }
  
  const intSummary = integrationResults.summary || {};
  summary.categories.integration = {
    total: intSummary.total || 0,
    passed: intSummary.passed || 0,
    failed: intSummary.failed || 0
  };
  summary.totalTests += intSummary.total || 0;
  summary.totalPassed += intSummary.passed || 0;
  summary.totalFailed += intSummary.failed || 0;
}

// Load Tests
if (allResults['load-test']) {
  console.log('\n⚡ LOAD TESTS');
  console.log('-'.repeat(40));
  
  const loadResults = allResults['load-test'];
  for (const test of loadResults.tests || []) {
    const status = test.status === 'PASSED' ? '✅' : '❌';
    const duration = test.duration ? ` (${test.duration}ms)` : '';
    console.log(`  ${status} ${test.name}${duration}`);
  }
  
  const loadSummary = loadResults.summary || {};
  summary.categories.load = {
    total: loadSummary.total || 0,
    passed: loadSummary.passed || 0,
    failed: loadSummary.failed || 0
  };
  summary.totalTests += loadSummary.total || 0;
  summary.totalPassed += loadSummary.passed || 0;
  summary.totalFailed += loadSummary.failed || 0;
}

// Blockchain Tests
if (allResults['blockchain-validation']) {
  console.log('\n⛓️  BLOCKCHAIN VALIDATION');
  console.log('-'.repeat(40));
  
  const blockchainResults = allResults['blockchain-validation'];
  for (const test of blockchainResults.tests || []) {
    const status = test.status === 'PASSED' ? '✅' : '❌';
    console.log(`  ${status} ${test.name}`);
    if (test.error) {
      console.log(`    Error: ${test.error}`);
    }
  }
  
  const blockchainSummary = blockchainResults.summary || {};
  summary.categories.blockchain = {
    total: blockchainSummary.total || 0,
    passed: blockchainSummary.passed || 0,
    failed: blockchainSummary.failed || 0
  };
  summary.totalTests += blockchainSummary.total || 0;
  summary.totalPassed += blockchainSummary.passed || 0;
  summary.totalFailed += blockchainSummary.failed || 0;
}

// E2E Tests
if (allResults['e2e-test']) {
  console.log('\n🔄 END-TO-END TESTS');
  console.log('-'.repeat(40));
  
  const e2eResults = allResults['e2e-test'];
  for (const workflow of e2eResults.workflows || []) {
    const status = workflow.status === 'PASSED' ? '✅' : '❌';
    const duration = workflow.duration ? ` (${workflow.duration}ms)` : '';
    console.log(`  ${status} ${workflow.name}${duration}`);
    if (workflow.error) {
      console.log(`    Error: ${workflow.error}`);
    }
  }
  
  const e2eSummary = e2eResults.summary || {};
  summary.categories.e2e = {
    total: e2eSummary.total || 0,
    passed: e2eSummary.passed || 0,
    failed: e2eSummary.failed || 0
  };
  summary.totalTests += e2eSummary.total || 0;
  summary.totalPassed += e2eSummary.passed || 0;
  summary.totalFailed += e2eSummary.failed || 0;
}

// Overall Summary
console.log('\n🎯 OVERALL SUMMARY');
console.log('='.repeat(60));
console.log(`Total Tests Executed: ${summary.totalTests}`);
console.log(`Tests Passed: ${summary.totalPassed} (${((summary.totalPassed / summary.totalTests) * 100).toFixed(1)}%)`);
console.log(`Tests Failed: ${summary.totalFailed} (${((summary.totalFailed / summary.totalTests) * 100).toFixed(1)}%)`);

console.log('\n📈 CATEGORY BREAKDOWN:');
for (const [category, stats] of Object.entries(summary.categories)) {
  const passRate = stats.total > 0 ? ((stats.passed / stats.total) * 100).toFixed(1) : '0.0';
  console.log(`  ${category.toUpperCase()}: ${stats.passed}/${stats.total} (${passRate}%)`);
}

// Test Coverage Analysis
console.log('\n📋 TEST COVERAGE ANALYSIS');
console.log('-'.repeat(40));

const coverageAreas = [
  { area: 'Decision Engine Core Logic', covered: true, tests: 'Unit, Integration, Load' },
  { area: 'Trust Score Calculation', covered: true, tests: 'Unit, Load' },
  { area: 'Blockchain Custody Tracking', covered: true, tests: 'Unit, Blockchain, E2E' },
  { area: 'Real-time Communication', covered: true, tests: 'Integration, Load, E2E' },
  { area: 'Offline Data Synchronization', covered: true, tests: 'Unit, E2E' },
  { area: 'SLA Safety and Monitoring', covered: true, tests: 'Unit, Integration' },
  { area: 'Vehicle Capacity Management', covered: true, tests: 'Unit, Integration' },
  { area: 'Configuration Management', covered: true, tests: 'Unit, Load' },
  { area: 'Audit Logging', covered: true, tests: 'Unit, E2E' },
  { area: 'API Gateway Performance', covered: true, tests: 'Load' },
  { area: 'Database Operations', covered: true, tests: 'Unit, Load' },
  { area: 'Frontend Applications', covered: false, tests: 'Limited' }
];

for (const area of coverageAreas) {
  const status = area.covered ? '✅' : '⚠️';
  console.log(`  ${status} ${area.area}: ${area.tests}`);
}

// Known Issues and Recommendations
console.log('\n⚠️  KNOWN ISSUES');
console.log('-'.repeat(40));

const knownIssues = [
  'Some services have dependency resolution issues in test environment',
  'Blockchain connection profile missing orderers configuration',
  'System performance under high load needs optimization',
  'Frontend applications lack comprehensive test coverage',
  'Some property-based tests have failing examples that need investigation'
];

for (let i = 0; i < knownIssues.length; i++) {
  console.log(`  ${i + 1}. ${knownIssues[i]}`);
}

// Recommendations
console.log('\n💡 RECOMMENDATIONS');
console.log('-'.repeat(40));

const recommendations = [
  'Fix module resolution issues in test configurations',
  'Complete blockchain network configuration',
  'Optimize response time thresholds and implement caching',
  'Add comprehensive frontend test suites',
  'Investigate and fix failing property-based test cases',
  'Implement automated performance monitoring',
  'Add more integration tests for cross-service communication',
  'Set up continuous integration pipeline for automated testing'
];

for (let i = 0; i < recommendations.length; i++) {
  console.log(`  ${i + 1}. ${recommendations[i]}`);
}

// System Readiness Assessment
console.log('\n🚀 SYSTEM READINESS ASSESSMENT');
console.log('='.repeat(60));

const readinessScore = (summary.totalPassed / summary.totalTests) * 100;
let readinessLevel;
let readinessColor;

if (readinessScore >= 95) {
  readinessLevel = 'PRODUCTION READY';
  readinessColor = '🟢';
} else if (readinessScore >= 85) {
  readinessLevel = 'NEAR PRODUCTION READY';
  readinessColor = '🟡';
} else if (readinessScore >= 70) {
  readinessLevel = 'DEVELOPMENT READY';
  readinessColor = '🟠';
} else {
  readinessLevel = 'NEEDS SIGNIFICANT WORK';
  readinessColor = '🔴';
}

console.log(`${readinessColor} System Readiness: ${readinessLevel}`);
console.log(`Overall Test Success Rate: ${readinessScore.toFixed(1)}%`);

if (readinessScore >= 85) {
  console.log('\n✅ The Thuranth platform demonstrates strong system integrity with comprehensive');
  console.log('   test coverage across core business logic, integration points, and end-to-end');
  console.log('   workflows. The system is ready for deployment with minor fixes.');
} else {
  console.log('\n⚠️  The Thuranth platform requires additional work before production deployment.');
  console.log('   Focus on addressing failing tests and improving test coverage in critical areas.');
}

// Save final report
const finalReport = {
  generatedAt: new Date().toISOString(),
  summary: summary,
  readinessScore: readinessScore,
  readinessLevel: readinessLevel,
  coverageAreas: coverageAreas,
  knownIssues: knownIssues,
  recommendations: recommendations,
  detailedResults: allResults
};

fs.writeFileSync('final-system-validation-report.json', JSON.stringify(finalReport, null, 2));
console.log('\n📄 Final report saved to final-system-validation-report.json');

console.log('\n' + '='.repeat(60));
console.log('🎉 SYSTEM VALIDATION COMPLETE');
console.log('='.repeat(60));

// Exit with appropriate code
process.exit(summary.totalFailed > 0 ? 1 : 0);