import { Injectable, Logger } from '@nestjs/common';
import { FabricService } from './fabric.service';
import { BackupService } from './backup.service';
import { RetryService } from './retry.service';

export interface CustodyTransferRequest {
  parcelId: string;
  fromEntity: string;
  toEntity: string;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  metadata?: {
    transferType: string;
    notes?: string;
    witnesses?: string[];
    [key: string]: any;
  };
}

export interface CustodyTransferRecord {
  transferId: string;
  parcelId: string;
  fromEntity: string;
  toEntity: string;
  location: any;
  metadata: any;
  timestamp: string;
  txId: string;
  eventType: string;
  signature: string;
}

@Injectable()
export class CustodyService {
  private readonly logger = new Logger(CustodyService.name);
  private readonly CONTRACT_NAME = 'CustodyContract';

  constructor(
    private fabricService: FabricService,
    private backupService: BackupService,
    private retryService: RetryService,
  ) {}

  /**
   * Record a custody transfer
   */
  async recordCustodyTransfer(request: CustodyTransferRequest): Promise<CustodyTransferRecord> {
    this.logger.log(`Recording custody transfer for parcel ${request.parcelId}`);

    const operation = async () => {
      const result = await this.fabricService.submitTransaction(
        this.CONTRACT_NAME,
        'recordCustodyTransfer',
        request.parcelId,
        request.fromEntity,
        request.toEntity,
        JSON.stringify(request.location || {}),
        JSON.stringify(request.metadata || {}),
      );

      return JSON.parse(result.toString());
    };

    try {
      // Try blockchain operation with retry
      const record = await this.retryService.executeWithRetry(operation, {
        maxAttempts: 3,
        delayMs: 1000,
        backoffMultiplier: 2,
      });

      this.logger.log(`Custody transfer recorded successfully: ${record.transferId}`);
      return record;
    } catch (error) {
      this.logger.error('Failed to record custody transfer on blockchain:', error);

      // Store in local backup
      const backupRecord = await this.backupService.storeCustodyTransfer(request);
      this.logger.warn(`Custody transfer stored in local backup: ${backupRecord.id}`);

      throw new Error('Blockchain unavailable. Transfer stored locally for retry.');
    }
  }

  /**
   * Get custody transfer by ID
   */
  async getCustodyTransfer(transferId: string): Promise<CustodyTransferRecord> {
    this.logger.log(`Getting custody transfer: ${transferId}`);

    try {
      const result = await this.fabricService.evaluateTransaction(
        this.CONTRACT_NAME,
        'getCustodyTransfer',
        transferId,
      );

      return JSON.parse(result.toString());
    } catch (error) {
      this.logger.error(`Failed to get custody transfer ${transferId}:`, error);

      // Try local backup
      const backupRecord = await this.backupService.getCustodyTransfer(transferId);
      if (backupRecord) {
        this.logger.warn(`Retrieved custody transfer from local backup: ${transferId}`);
        return backupRecord;
      }

      throw error;
    }
  }

  /**
   * Get complete custody history for a parcel
   */
  async getParcelCustodyHistory(parcelId: string): Promise<CustodyTransferRecord[]> {
    this.logger.log(`Getting custody history for parcel: ${parcelId}`);

    try {
      const result = await this.fabricService.evaluateTransaction(
        this.CONTRACT_NAME,
        'getParcelCustodyHistory',
        parcelId,
      );

      return JSON.parse(result.toString());
    } catch (error) {
      this.logger.error(`Failed to get custody history for parcel ${parcelId}:`, error);

      // Try local backup
      const backupHistory = await this.backupService.getParcelCustodyHistory(parcelId);
      if (backupHistory.length > 0) {
        this.logger.warn(`Retrieved custody history from local backup for parcel: ${parcelId}`);
        return backupHistory;
      }

      throw error;
    }
  }

  /**
   * Get current custody holder for a parcel
   */
  async getCurrentCustodyHolder(parcelId: string): Promise<{
    parcelId: string;
    currentHolder: string;
    lastTransferTime: string;
    transferId: string;
  }> {
    this.logger.log(`Getting current custody holder for parcel: ${parcelId}`);

    try {
      const result = await this.fabricService.evaluateTransaction(
        this.CONTRACT_NAME,
        'getCurrentCustodyHolder',
        parcelId,
      );

      return JSON.parse(result.toString());
    } catch (error) {
      this.logger.error(`Failed to get current custody holder for parcel ${parcelId}:`, error);

      // Try local backup
      const backupHolder = await this.backupService.getCurrentCustodyHolder(parcelId);
      if (backupHolder) {
        this.logger.warn(`Retrieved current custody holder from local backup for parcel: ${parcelId}`);
        return backupHolder;
      }

      throw error;
    }
  }

  /**
   * Verify custody chain integrity
   */
  async verifyCustodyChain(parcelId: string): Promise<{
    parcelId: string;
    isValid: boolean;
    totalTransfers: number;
    verificationDetails: any[];
    errors: string[];
  }> {
    this.logger.log(`Verifying custody chain for parcel: ${parcelId}`);

    try {
      const result = await this.fabricService.evaluateTransaction(
        this.CONTRACT_NAME,
        'verifyCustodyChain',
        parcelId,
      );

      return JSON.parse(result.toString());
    } catch (error) {
      this.logger.error(`Failed to verify custody chain for parcel ${parcelId}:`, error);
      throw error;
    }
  }

  /**
   * Query custody transfers by entity
   */
  async queryCustodyTransfersByEntity(
    entityId: string,
    role: 'from' | 'to' | 'any' = 'any',
  ): Promise<CustodyTransferRecord[]> {
    this.logger.log(`Querying custody transfers for entity: ${entityId}, role: ${role}`);

    try {
      const result = await this.fabricService.evaluateTransaction(
        this.CONTRACT_NAME,
        'queryCustodyTransfersByEntity',
        entityId,
        role,
      );

      return JSON.parse(result.toString());
    } catch (error) {
      this.logger.error(`Failed to query custody transfers for entity ${entityId}:`, error);

      // Try local backup
      const backupTransfers = await this.backupService.queryCustodyTransfersByEntity(entityId, role);
      if (backupTransfers.length > 0) {
        this.logger.warn(`Retrieved custody transfers from local backup for entity: ${entityId}`);
        return backupTransfers;
      }

      throw error;
    }
  }

  /**
   * Get custody statistics for a time period
   */
  async getCustodyStatistics(startDate: string, endDate: string): Promise<{
    totalTransfers: number;
    uniqueParcels: number;
    uniqueEntities: number;
    transfersByType: Record<string, number>;
    period: { startDate: string; endDate: string };
  }> {
    this.logger.log(`Getting custody statistics from ${startDate} to ${endDate}`);

    try {
      // Query all transfers in the time period
      const queryString = JSON.stringify({
        selector: {
          eventType: 'CUSTODY_TRANSFER',
          timestamp: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      });

      const result = await this.fabricService.evaluateTransaction(
        this.CONTRACT_NAME,
        'queryCustodyTransfersByEntity',
        '', // Empty entity to get all
        'any',
      );

      const transfers: CustodyTransferRecord[] = JSON.parse(result.toString());

      // Filter by date range
      const filteredTransfers = transfers.filter(
        (transfer) =>
          transfer.timestamp >= startDate && transfer.timestamp <= endDate,
      );

      // Calculate statistics
      const uniqueParcels = new Set(filteredTransfers.map((t) => t.parcelId)).size;
      const uniqueEntities = new Set([
        ...filteredTransfers.map((t) => t.fromEntity),
        ...filteredTransfers.map((t) => t.toEntity),
      ]).size;

      const transfersByType: Record<string, number> = {};
      filteredTransfers.forEach((transfer) => {
        const type = transfer.metadata?.transferType || 'unknown';
        transfersByType[type] = (transfersByType[type] || 0) + 1;
      });

      return {
        totalTransfers: filteredTransfers.length,
        uniqueParcels,
        uniqueEntities,
        transfersByType,
        period: { startDate, endDate },
      };
    } catch (error) {
      this.logger.error('Failed to get custody statistics:', error);
      throw error;
    }
  }

  /**
   * Sync pending local backups to blockchain
   */
  async syncPendingTransfers(): Promise<{
    synced: number;
    failed: number;
    errors: string[];
  }> {
    this.logger.log('Syncing pending custody transfers to blockchain');

    const pendingTransfers = await this.backupService.getPendingCustodyTransfers();
    const results = {
      synced: 0,
      failed: 0,
      errors: [] as string[],
    };

    for (const backup of pendingTransfers) {
      try {
        const record = await this.recordCustodyTransfer(backup.data);
        await this.backupService.markCustodyTransferSynced(backup.id, record.transferId);
        results.synced++;
        this.logger.log(`Synced custody transfer: ${backup.id} -> ${record.transferId}`);
      } catch (error) {
        results.failed++;
        results.errors.push(`Failed to sync ${backup.id}: ${error.message}`);
        this.logger.error(`Failed to sync custody transfer ${backup.id}:`, error);
      }
    }

    this.logger.log(`Sync completed: ${results.synced} synced, ${results.failed} failed`);
    return results;
  }
}