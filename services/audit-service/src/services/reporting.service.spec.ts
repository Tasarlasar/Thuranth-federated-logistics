import { Test, TestingModule } from '@nestjs/testing';
import { ReportingService, AuditReportParameters } from './reporting.service';
import { AuditRepository } from '@thuranth/database';

describe('ReportingService', () => {
  let service: ReportingService;
  let mockAuditRepository: jest.Mocked<AuditRepository>;

  const mockAuditLogs = [
    {
      id: 'log-1',
      userId: 'user-1',
      action: 'CREATE',
      resource: 'parcel',
      resourceId: 'parcel-1',
      timestamp: new Date('2023-01-01T10:00:00Z'),
      details: { test: 'data' },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    },
    {
      id: 'log-2',
      userId: 'user-2',
      action: 'UPDATE',
      resource: 'vehicle',
      resourceId: 'vehicle-1',
      timestamp: new Date('2023-01-01T11:00:00Z'),
      details: { test: 'data' },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    },
  ];

  const mockViolations = [
    {
      id: 'violation-1',
      type: 'UNAUTHORIZED_ACCESS',
      severity: 'HIGH',
      description: 'Test violation',
      auditLogId: 'log-1',
      detectedAt: new Date('2023-01-01T10:00:00Z'),
      resolvedAt: new Date('2023-01-01T12:00:00Z'),
    },
    {
      id: 'violation-2',
      type: 'DATA_MODIFICATION',
      severity: 'MEDIUM',
      description: 'Test violation 2',
      auditLogId: 'log-2',
      detectedAt: new Date('2023-01-01T11:00:00Z'),
      resolvedAt: null,
    },
  ];

  beforeEach(async () => {
    const mockRepository = {
      findByQuery: jest.fn(),
      getAuditStatistics: jest.fn(),
      findComplianceViolations: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportingService,
        {
          provide: AuditRepository,
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<ReportingService>(ReportingService);
    mockAuditRepository = module.get(AuditRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateAuditReport', () => {
    it('should generate comprehensive audit report', async () => {
      // Arrange
      const parameters: AuditReportParameters = {
        dateRange: {
          start: new Date('2023-01-01'),
          end: new Date('2023-01-31'),
        },
        includeStatistics: true,
        includeViolations: true,
        groupBy: 'user',
      };

      const mockStatistics = {
        totalLogs: 2,
        actionBreakdown: { CREATE: 1, UPDATE: 1 },
        userActivity: { 'user-1': 1, 'user-2': 1 },
        resourceActivity: { parcel: 1, vehicle: 1 },
      };

      mockAuditRepository.findByQuery.mockResolvedValue(mockAuditLogs);
      mockAuditRepository.getAuditStatistics.mockResolvedValue(mockStatistics);
      mockAuditRepository.findComplianceViolations.mockResolvedValue(mockViolations);

      // Act
      const result = await service.generateAuditReport(parameters, 'test-user');

      // Assert
      expect(result).toBeDefined();
      expect(result.title).toContain('Audit Report');
      expect(result.generatedBy).toBe('test-user');
      expect(result.data.logs).toEqual(mockAuditLogs);
      expect(result.data.statistics).toEqual(mockStatistics);
      expect(result.data.violations).toEqual(mockViolations);
      expect(result.data.groupedData).toBeDefined();
      expect(result.data.groupedData['user-1']).toHaveLength(1);
      expect(result.data.groupedData['user-2']).toHaveLength(1);
    });

    it('should generate report without optional data', async () => {
      // Arrange
      const parameters: AuditReportParameters = {
        dateRange: {
          start: new Date('2023-01-01'),
          end: new Date('2023-01-31'),
        },
        includeStatistics: false,
        includeViolations: false,
      };

      mockAuditRepository.findByQuery.mockResolvedValue(mockAuditLogs);

      // Act
      const result = await service.generateAuditReport(parameters, 'test-user');

      // Assert
      expect(result.data.logs).toEqual(mockAuditLogs);
      expect(result.data.statistics).toEqual({});
      expect(result.data.violations).toEqual([]);
      expect(mockAuditRepository.getAuditStatistics).not.toHaveBeenCalled();
      expect(mockAuditRepository.findComplianceViolations).not.toHaveBeenCalled();
    });
  });

  describe('generateComplianceReport', () => {
    it('should generate compliance report with statistics', async () => {
      // Arrange
      const dateRange = {
        start: new Date('2023-01-01'),
        end: new Date('2023-01-31'),
      };

      mockAuditRepository.findComplianceViolations.mockResolvedValue(mockViolations);
      mockAuditRepository.findByQuery.mockResolvedValue(mockAuditLogs);

      // Act
      const result = await service.generateComplianceReport(dateRange, 'test-user');

      // Assert
      expect(result).toBeDefined();
      expect(result.summary.totalViolations).toBe(2);
      expect(result.summary.resolvedViolations).toBe(1);
      expect(result.summary.unresolvedViolations).toBe(1);
      expect(result.summary.averageResolutionTime).toBeGreaterThan(0);
      expect(result.violationsByType.UNAUTHORIZED_ACCESS).toBe(1);
      expect(result.violationsByType.DATA_MODIFICATION).toBe(1);
      expect(result.violationsBySeverity.HIGH).toBe(1);
      expect(result.violationsBySeverity.MEDIUM).toBe(1);
    });

    it('should handle empty violations', async () => {
      // Arrange
      const dateRange = {
        start: new Date('2023-01-01'),
        end: new Date('2023-01-31'),
      };

      mockAuditRepository.findComplianceViolations.mockResolvedValue([]);
      mockAuditRepository.findByQuery.mockResolvedValue([]);

      // Act
      const result = await service.generateComplianceReport(dateRange, 'test-user');

      // Assert
      expect(result.summary.totalViolations).toBe(0);
      expect(result.summary.resolvedViolations).toBe(0);
      expect(result.summary.unresolvedViolations).toBe(0);
      expect(result.summary.averageResolutionTime).toBe(0);
    });
  });

  describe('generateUserActivityReport', () => {
    it('should generate user activity report', async () => {
      // Arrange
      const userId = 'user-1';
      const dateRange = {
        start: new Date('2023-01-01'),
        end: new Date('2023-01-31'),
      };

      const userLogs = [mockAuditLogs[0]]; // Only logs for user-1
      mockAuditRepository.findByQuery.mockResolvedValue(userLogs);
      mockAuditRepository.findComplianceViolations.mockResolvedValue([mockViolations[0]]);

      // Act
      const result = await service.generateUserActivityReport(userId, dateRange);

      // Assert
      expect(result).toBeDefined();
      expect(result.user).toBe(userId);
      expect(result.totalActions).toBe(1);
      expect(result.actionBreakdown.CREATE).toBe(1);
      expect(result.resourceActivity.parcel).toBe(1);
      expect(result.violations).toBe(1);
      expect(result.timeline).toBeDefined();
      expect(Array.isArray(result.timeline)).toBe(true);
    });
  });

  describe('exportReportToCSV', () => {
    it('should export audit report to CSV format', async () => {
      // Arrange
      const report = {
        id: 'test-report',
        title: 'Test Report',
        description: 'Test',
        generatedAt: new Date(),
        generatedBy: 'test-user',
        parameters: {} as AuditReportParameters,
        data: { logs: mockAuditLogs },
        format: 'CSV' as const,
      };

      // Act
      const result = await service.exportReportToCSV(report);

      // Assert
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(result).toContain('Timestamp,User ID,Action,Resource');
      expect(result).toContain('user-1');
      expect(result).toContain('CREATE');
      expect(result).toContain('parcel');
    });

    it('should handle empty data', async () => {
      // Arrange
      const report = {
        id: 'test-report',
        title: 'Test Report',
        description: 'Test',
        generatedAt: new Date(),
        generatedBy: 'test-user',
        parameters: {} as AuditReportParameters,
        data: { logs: [] },
        format: 'CSV' as const,
      };

      // Act
      const result = await service.exportReportToCSV(report);

      // Assert
      expect(result).toBe('No data available for export');
    });
  });
});