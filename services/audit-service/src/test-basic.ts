// Basic test to verify audit service functionality
import { AuditService } from './services/audit.service';

// Mock the AuditRepository for testing
class MockAuditRepository {
  async create(data: any) {
    return {
      id: 'test-id',
      ...data,
      timestamp: new Date(),
    };
  }

  async findByQuery(query: any) {
    return [];
  }

  async getAuditStatistics() {
    return {
      totalLogs: 0,
      actionBreakdown: {},
      userActivity: {},
      resourceActivity: {},
    };
  }
}

// Test the audit service
async function testAuditService() {
  const mockRepo = new MockAuditRepository();
  const auditService = new AuditService(mockRepo as any);

  try {
    const result = await auditService.logAction({
      action: 'CREATE' as any,
      resource: 'test-resource',
      resourceId: 'test-id',
      details: { test: 'data' },
      context: {
        userId: 'test-user',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      },
    });

    console.log('✅ Audit service test passed:', result.id);
    return true;
  } catch (error) {
    console.error('❌ Audit service test failed:', error.message);
    return false;
  }
}

// Run the test
testAuditService().then(success => {
  process.exit(success ? 0 : 1);
});