import { Test, TestingModule } from '@nestjs/testing';
import { AuditService, CreateAuditLogRequest, AuditContext } from './audit.service';
import { AuditRepository } from '@thuranth/database';
import { AuditAction } from '@thuranth/shared-types';

describe('AuditService', () => {
  let service: AuditService;
  let mockAuditRepository: jest.Mocked<AuditRepository>;

  const mockAuditLog = {
    id: 'test-audit-id',
    userId: 'test-user',
    action: 'CREATE' as AuditAction,
    resource: 'test-resource',
    resourceId: 'test-resource-id',
    details: { test: 'data' },
    ipAddress: '127.0.0.1',
    userAgent: 'test-agent',
    timestamp: new Date(),
  };

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      findByQuery: jest.fn(),
      getAuditStatistics: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        {
          provide: AuditRepository,
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    mockAuditRepository = module.get(AuditRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('logAction', () => {
    it('should create audit log successfully', async () => {
      // Arrange
      const context: AuditContext = {
        userId: 'test-user',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        sessionId: 'test-session',
      };

      const request: CreateAuditLogRequest = {
        action: 'CREATE',
        resource: 'test-resource',
        resourceId: 'test-resource-id',
        details: { test: 'data' },
        context,
      };

      mockAuditRepository.create.mockResolvedValue(mockAuditLog);

      // Act
      const result = await service.logAction(request);

      // Assert
      expect(result).toEqual(mockAuditLog);
      expect(mockAuditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: context.userId,
          action: request.action,
          resource: request.resource,
          resourceId: request.resourceId,
          details: request.details,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          sessionId: context.sessionId,
        })
      );
    });

    it('should handle database errors gracefully', async () => {
      // Arrange
      const context: AuditContext = {
        userId: 'test-user',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      };

      const request: CreateAuditLogRequest = {
        action: 'CREATE',
        resource: 'test-resource',
        resourceId: 'test-resource-id',
        details: { test: 'data' },
        context,
      };

      mockAuditRepository.create.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(service.logAction(request)).rejects.toThrow('Database error');
    });
  });

  describe('logDecision', () => {
    it('should log consolidation decision', async () => {
      // Arrange
      const context: AuditContext = {
        userId: 'test-user',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      };

      const constraints = { capacity: { passed: true }, sla: { passed: true } };
      mockAuditRepository.create.mockResolvedValue(mockAuditLog);

      // Act
      const result = await service.logDecision(
        'decision-id',
        'parcel-id',
        'vehicle-id',
        'APPROVE',
        constraints,
        context,
        'Test rationale'
      );

      // Assert
      expect(result).toEqual(mockAuditLog);
      expect(mockAuditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'APPROVE',
          resource: 'consolidation_decision',
          resourceId: 'decision-id',
          details: expect.objectContaining({
            metadata: expect.objectContaining({
              parcelId: 'parcel-id',
              vehicleId: 'vehicle-id',
              decision: 'APPROVE',
              constraints,
              rationale: 'Test rationale',
            }),
          }),
        })
      );
    });
  });

  describe('logDataModification', () => {
    it('should log data modifications with change tracking', async () => {
      // Arrange
      const context: AuditContext = {
        userId: 'test-user',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      };

      const before = { name: 'old-name', value: 100 };
      const after = { name: 'new-name', value: 200 };

      mockAuditRepository.create.mockResolvedValue(mockAuditLog);

      // Act
      const result = await service.logDataModification(
        'test-resource',
        'test-id',
        before,
        after,
        context,
        'Update reason'
      );

      // Assert
      expect(result).toEqual(mockAuditLog);
      expect(mockAuditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'UPDATE',
          resource: 'test-resource',
          resourceId: 'test-id',
          details: expect.objectContaining({
            before,
            after,
            reason: 'Update reason',
            metadata: expect.objectContaining({
              changeSet: expect.objectContaining({
                type: 'UPDATE',
                changes: {
                  name: { from: 'old-name', to: 'new-name' },
                  value: { from: 100, to: 200 },
                },
                changeCount: 2,
              }),
            }),
          }),
        })
      );
    });

    it('should sanitize sensitive data', async () => {
      // Arrange
      const context: AuditContext = {
        userId: 'test-user',
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      };

      const before = { name: 'test', password: 'secret123' };
      const after = { name: 'test', password: 'newsecret456' };

      mockAuditRepository.create.mockResolvedValue(mockAuditLog);

      // Act
      await service.logDataModification(
        'user',
        'user-id',
        before,
        after,
        context
      );

      // Assert
      expect(mockAuditRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            before: { name: 'test', password: '[REDACTED]' },
            after: { name: 'test', password: '[REDACTED]' },
          }),
        })
      );
    });
  });

  describe('queryAuditLogs', () => {
    it('should query audit logs with filters', async () => {
      // Arrange
      const query = {
        userId: 'test-user',
        action: ['CREATE', 'UPDATE'] as AuditAction[],
        dateRange: {
          start: new Date('2023-01-01'),
          end: new Date('2023-12-31'),
        },
      };

      const mockLogs = [mockAuditLog];
      mockAuditRepository.findByQuery.mockResolvedValue(mockLogs);

      // Act
      const result = await service.queryAuditLogs(query);

      // Assert
      expect(result).toEqual(mockLogs);
      expect(mockAuditRepository.findByQuery).toHaveBeenCalledWith(query);
    });
  });
});