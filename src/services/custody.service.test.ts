import { Test, TestingModule } from '@nestjs/testing';
import { CustodyService } from './custody.service';
import { FabricService } from './fabric.service';
import { BackupService } from './backup.service';
import { RetryService } from './retry.service';

describe('CustodyService', () => {
  let service: CustodyService;
  let fabricService: jest.Mocked<FabricService>;
  let backupService: jest.Mocked<BackupService>;
  let retryService: jest.Mocked<RetryService>;

  beforeEach(async () => {
    const mockFabricService = {
      submitTransaction: jest.fn(),
      evaluateTransaction: jest.fn(),
    };

    const mockBackupService = {
      storeCustodyTransfer: jest.fn(),
      getCustodyTransfer: jest.fn(),
      getParcelCustodyHistory: jest.fn(),
      getCurrentCustodyHolder: jest.fn(),
      queryCustodyTransfersByEntity: jest.fn(),
      getPendingCustodyTransfers: jest.fn(),
      markCustodyTransferSynced: jest.fn(),
    };

    const mockRetryService = {
      executeWithRetry: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustodyService,
        { provide: FabricService, useValue: mockFabricService },
        { provide: BackupService, useValue: mockBackupService },
        { provide: RetryService, useValue: mockRetryService },
      ],
    }).compile();

    service = module.get<CustodyService>(CustodyService);
    fabricService = module.get(FabricService);
    backupService = module.get(BackupService);
    retryService = module.get(RetryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('recordCustodyTransfer', () => {
    it('should record custody transfer successfully', async () => {
      const request = {
        parcelId: 'test-parcel-1',
        fromEntity: 'entity-a',
        toEntity: 'entity-b',
        location: { latitude: 12.9716, longitude: 77.5946 },
        metadata: { transferType: 'pickup' },
      };

      const mockRecord = {
        transferId: 'transfer-123',
        parcelId: request.parcelId,
        fromEntity: request.fromEntity,
        toEntity: request.toEntity,
        location: request.location,
        metadata: request.metadata,
        timestamp: '2024-01-01T00:00:00.000Z',
        txId: 'tx-123',
        eventType: 'CUSTODY_TRANSFER',
        signature: 'signature-123',
      };

      retryService.executeWithRetry.mockResolvedValue(mockRecord);

      const result = await service.recordCustodyTransfer(request);

      expect(result).toEqual(mockRecord);
      expect(retryService.executeWithRetry).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({
          maxAttempts: 3,
          delayMs: 1000,
          backoffMultiplier: 2,
        }),
      );
    });

    it('should store in backup when blockchain fails', async () => {
      const request = {
        parcelId: 'test-parcel-1',
        fromEntity: 'entity-a',
        toEntity: 'entity-b',
      };

      const mockBackupRecord = {
        id: 'backup-123',
        type: 'custody' as const,
        data: request,
        timestamp: '2024-01-01T00:00:00.000Z',
        synced: false,
        retryCount: 0,
      };

      retryService.executeWithRetry.mockRejectedValue(new Error('Blockchain unavailable'));
      backupService.storeCustodyTransfer.mockResolvedValue(mockBackupRecord);

      await expect(service.recordCustodyTransfer(request)).rejects.toThrow(
        'Blockchain unavailable. Transfer stored locally for retry.',
      );

      expect(backupService.storeCustodyTransfer).toHaveBeenCalledWith(request);
    });
  });

  describe('getCustodyTransfer', () => {
    it('should get custody transfer from blockchain', async () => {
      const transferId = 'transfer-123';
      const mockRecord = {
        transferId,
        parcelId: 'test-parcel-1',
        fromEntity: 'entity-a',
        toEntity: 'entity-b',
        location: {},
        metadata: {},
        timestamp: '2024-01-01T00:00:00.000Z',
        txId: 'tx-123',
        eventType: 'CUSTODY_TRANSFER',
        signature: 'signature-123',
      };

      fabricService.evaluateTransaction.mockResolvedValue(Buffer.from(JSON.stringify(mockRecord)));

      const result = await service.getCustodyTransfer(transferId);

      expect(result).toEqual(mockRecord);
      expect(fabricService.evaluateTransaction).toHaveBeenCalledWith(
        'CustodyContract',
        'getCustodyTransfer',
        transferId,
      );
    });

    it('should fallback to backup when blockchain fails', async () => {
      const transferId = 'transfer-123';
      const mockRecord = {
        transferId,
        parcelId: 'test-parcel-1',
        fromEntity: 'entity-a',
        toEntity: 'entity-b',
        location: {},
        metadata: {},
        timestamp: '2024-01-01T00:00:00.000Z',
        txId: 'tx-123',
        eventType: 'CUSTODY_TRANSFER',
        signature: 'signature-123',
      };

      fabricService.evaluateTransaction.mockRejectedValue(new Error('Blockchain unavailable'));
      backupService.getCustodyTransfer.mockResolvedValue(mockRecord);

      const result = await service.getCustodyTransfer(transferId);

      expect(result).toEqual(mockRecord);
      expect(backupService.getCustodyTransfer).toHaveBeenCalledWith(transferId);
    });
  });
});