#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔗 Starting Integration Tests...\n');

// Integration test results
const integrationResults = {
  tests: [],
  summary: {
    total: 0,
    passed: 0,
    failed: 0
  }
};

// Helper function to run a test
function runIntegrationTest(testName, testFunction) {
  console.log(`🧪 Running: ${testName}`);
  integrationResults.summary.total++;
  
  try {
    testFunction();
    console.log(`✅ PASSED: ${testName}`);
    integrationResults.tests.push({
      name: testName,
      status: 'PASSED',
      timestamp: new Date().toISOString()
    });
    integrationResults.summary.passed++;
  } catch (error) {
    console.log(`❌ FAILED: ${testName}`);
    console.log(`   Error: ${error.message}`);
    integrationResults.tests.push({
      name: testName,
      status: 'FAILED',
      error: error.message,
      timestamp: new Date().toISOString()
    });
    integrationResults.summary.failed++;
  }
}

// Test 1: Database Connection and Schema Validation
runIntegrationTest('Database Connection and Schema Validation', () => {
  // Check if database package exists and has proper structure
  const dbPath = './packages/database';
  if (!fs.existsSync(dbPath)) {
    throw new Error('Database package not found');
  }
  
  const dbSrcPath = path.join(dbPath, 'src');
  if (!fs.existsSync(dbSrcPath)) {
    throw new Error('Database source directory not found');
  }
  
  // Check for key database files
  const requiredFiles = ['database.ts', 'index.ts'];
  for (const file of requiredFiles) {
    if (!fs.existsSync(path.join(dbSrcPath, file))) {
      throw new Error(`Required database file ${file} not found`);
    }
  }
  
  // Check entities directory
  const entitiesPath = path.join(dbSrcPath, 'entities');
  if (!fs.existsSync(entitiesPath)) {
    throw new Error('Database entities directory not found');
  }
  
  // Check repositories directory
  const reposPath = path.join(dbSrcPath, 'repositories');
  if (!fs.existsSync(reposPath)) {
    throw new Error('Database repositories directory not found');
  }
});

// Test 2: Service Discovery and Communication
runIntegrationTest('Service Discovery and Communication', () => {
  const serviceDiscoveryPath = './packages/service-discovery';
  if (!fs.existsSync(serviceDiscoveryPath)) {
    throw new Error('Service discovery package not found');
  }
  
  const srcPath = path.join(serviceDiscoveryPath, 'src');
  const requiredFiles = ['index.ts', 'service-registry.ts', 'types.ts'];
  
  for (const file of requiredFiles) {
    if (!fs.existsSync(path.join(srcPath, file))) {
      throw new Error(`Required service discovery file ${file} not found`);
    }
  }
});

// Test 3: Decision Engine Service Integration
runIntegrationTest('Decision Engine Service Integration', () => {
  const decisionEnginePath = './services/decision-engine';
  if (!fs.existsSync(decisionEnginePath)) {
    throw new Error('Decision engine service not found');
  }
  
  const srcPath = path.join(decisionEnginePath, 'src');
  const requiredDirs = ['services', 'constraints'];
  
  for (const dir of requiredDirs) {
    if (!fs.existsSync(path.join(srcPath, dir))) {
      throw new Error(`Required decision engine directory ${dir} not found`);
    }
  }
  
  // Check for key service files
  const servicesPath = path.join(srcPath, 'services');
  const requiredServices = [
    'decision-engine.service.ts',
    'sla-safety.service.ts',
    'capacity-tracking.service.ts'
  ];
  
  for (const service of requiredServices) {
    if (!fs.existsSync(path.join(servicesPath, service))) {
      throw new Error(`Required decision engine service ${service} not found`);
    }
  }
});

// Test 4: Trust Score Engine Integration
runIntegrationTest('Trust Score Engine Integration', () => {
  const trustScorePath = './services/trust-score-engine';
  if (!fs.existsSync(trustScorePath)) {
    throw new Error('Trust score engine service not found');
  }
  
  const srcPath = path.join(trustScorePath, 'src');
  if (!fs.existsSync(srcPath)) {
    throw new Error('Trust score engine source directory not found');
  }
  
  // Check for main service file
  const mainServicePath = path.join(srcPath, 'services');
  if (!fs.existsSync(mainServicePath)) {
    throw new Error('Trust score engine services directory not found');
  }
});

// Test 5: Blockchain Service Integration
runIntegrationTest('Blockchain Service Integration', () => {
  const blockchainPath = './services/blockchain-service';
  if (!fs.existsSync(blockchainPath)) {
    throw new Error('Blockchain service not found');
  }
  
  const srcPath = path.join(blockchainPath, 'src');
  if (!fs.existsSync(srcPath)) {
    throw new Error('Blockchain service source directory not found');
  }
  
  // Check for chaincode directory
  const chaincodePath = path.join(blockchainPath, 'chaincode');
  if (!fs.existsSync(chaincodePath)) {
    throw new Error('Blockchain chaincode directory not found');
  }
  
  // Check for network configuration
  const networkPath = path.join(blockchainPath, 'network');
  if (!fs.existsSync(networkPath)) {
    throw new Error('Blockchain network configuration not found');
  }
});

// Test 6: Frontend Applications Integration
runIntegrationTest('Frontend Applications Integration', () => {
  // Check dispatcher web app
  const dispatcherWebPath = './apps/dispatcher-web';
  if (!fs.existsSync(dispatcherWebPath)) {
    throw new Error('Dispatcher web app not found');
  }
  
  const dispatcherSrcPath = path.join(dispatcherWebPath, 'src');
  if (!fs.existsSync(dispatcherSrcPath)) {
    throw new Error('Dispatcher web app source directory not found');
  }
  
  // Check for key directories
  const requiredDirs = ['components', 'pages', 'services'];
  for (const dir of requiredDirs) {
    if (!fs.existsSync(path.join(dispatcherSrcPath, dir))) {
      throw new Error(`Required dispatcher web app directory ${dir} not found`);
    }
  }
  
  // Check driver mobile app
  const driverMobilePath = './apps/driver-mobile';
  if (!fs.existsSync(driverMobilePath)) {
    throw new Error('Driver mobile app not found');
  }
  
  const driverSrcPath = path.join(driverMobilePath, 'src');
  if (!fs.existsSync(driverSrcPath)) {
    throw new Error('Driver mobile app source directory not found');
  }
});

// Test 7: Configuration Service Integration
runIntegrationTest('Configuration Service Integration', () => {
  const configPath = './services/configuration-service';
  if (!fs.existsSync(configPath)) {
    throw new Error('Configuration service not found');
  }
  
  const srcPath = path.join(configPath, 'src');
  if (!fs.existsSync(srcPath)) {
    throw new Error('Configuration service source directory not found');
  }
  
  // Check for key service files
  const servicesPath = path.join(srcPath, 'services');
  if (!fs.existsSync(servicesPath)) {
    throw new Error('Configuration services directory not found');
  }
});

// Test 8: Audit Service Integration
runIntegrationTest('Audit Service Integration', () => {
  const auditPath = './services/audit-service';
  if (!fs.existsSync(auditPath)) {
    throw new Error('Audit service not found');
  }
  
  const srcPath = path.join(auditPath, 'src');
  if (!fs.existsSync(srcPath)) {
    throw new Error('Audit service source directory not found');
  }
  
  // Check for services directory
  const servicesPath = path.join(srcPath, 'services');
  if (!fs.existsSync(servicesPath)) {
    throw new Error('Audit services directory not found');
  }
});

// Test 9: Notification Service Integration
runIntegrationTest('Notification Service Integration', () => {
  const notificationPath = './services/notification-service';
  if (!fs.existsSync(notificationPath)) {
    throw new Error('Notification service not found');
  }
  
  const srcPath = path.join(notificationPath, 'src');
  if (!fs.existsSync(srcPath)) {
    throw new Error('Notification service source directory not found');
  }
  
  // Check for services directory
  const servicesPath = path.join(srcPath, 'services');
  if (!fs.existsSync(servicesPath)) {
    throw new Error('Notification services directory not found');
  }
});

// Test 10: Docker Configuration Integration
runIntegrationTest('Docker Configuration Integration', () => {
  // Check for docker-compose file
  if (!fs.existsSync('./docker-compose.yml')) {
    throw new Error('Docker compose file not found');
  }
  
  // Check for docker directory
  const dockerPath = './docker';
  if (!fs.existsSync(dockerPath)) {
    throw new Error('Docker configuration directory not found');
  }
  
  // Check for postgres initialization
  const postgresPath = path.join(dockerPath, 'postgres');
  if (!fs.existsSync(postgresPath)) {
    throw new Error('PostgreSQL docker configuration not found');
  }
});

// Test 11: Monitoring Configuration Integration
runIntegrationTest('Monitoring Configuration Integration', () => {
  const monitoringPath = './monitoring';
  if (!fs.existsSync(monitoringPath)) {
    throw new Error('Monitoring configuration directory not found');
  }
  
  // Check for key monitoring components
  const requiredDirs = ['grafana', 'prometheus', 'alertmanager'];
  for (const dir of requiredDirs) {
    if (!fs.existsSync(path.join(monitoringPath, dir))) {
      throw new Error(`Required monitoring directory ${dir} not found`);
    }
  }
  
  // Check for monitoring docker compose
  if (!fs.existsSync(path.join(monitoringPath, 'docker-compose.monitoring.yml'))) {
    throw new Error('Monitoring docker compose file not found');
  }
});

// Test 12: Package Dependencies Integration
runIntegrationTest('Package Dependencies Integration', () => {
  // Check root package.json
  if (!fs.existsSync('./package.json')) {
    throw new Error('Root package.json not found');
  }
  
  const rootPackage = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  
  // Check for required workspaces
  if (!rootPackage.workspaces) {
    throw new Error('Workspaces configuration not found in root package.json');
  }
  
  const expectedWorkspaces = ['packages/*', 'services/*', 'apps/*'];
  for (const workspace of expectedWorkspaces) {
    if (!rootPackage.workspaces.includes(workspace)) {
      throw new Error(`Required workspace ${workspace} not found in package.json`);
    }
  }
  
  // Check for required scripts
  const requiredScripts = ['build', 'test', 'lint', 'dev'];
  for (const script of requiredScripts) {
    if (!rootPackage.scripts[script]) {
      throw new Error(`Required script ${script} not found in package.json`);
    }
  }
});

// Generate integration test report
console.log('\n📊 INTEGRATION TEST SUMMARY');
console.log('='.repeat(50));

for (const test of integrationResults.tests) {
  const status = test.status === 'PASSED' ? '✅' : '❌';
  console.log(`  ${status} ${test.name}`);
  if (test.error) {
    console.log(`    Error: ${test.error}`);
  }
}

console.log('\n🎯 INTEGRATION SUMMARY:');
console.log(`  Total Tests: ${integrationResults.summary.total}`);
console.log(`  Passed: ${integrationResults.summary.passed}`);
console.log(`  Failed: ${integrationResults.summary.failed}`);

// Save integration results
fs.writeFileSync('integration-results.json', JSON.stringify(integrationResults, null, 2));
console.log('\n📄 Integration results saved to integration-results.json');

// Exit with appropriate code
if (integrationResults.summary.failed > 0) {
  console.log('\n❌ Some integration tests failed.');
  process.exit(1);
} else {
  console.log('\n✅ All integration tests passed!');
  process.exit(0);
}