import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { CustodyTransferRequest, CustodyTransferRecord } from './custody.service';

export interface BackupRecord {
  id: string;
  type: 'custody' | 'decision' | 'trust';
  data: any;
  timestamp: string;
  synced: boolean;
  syncedAt?: string;
  blockchainId?: string;
  retryCount: number;
  lastRetryAt?: string;
}

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);
  private readonly backupDir = path.join(process.cwd(), 'backup');

  constructor() {
    this.initializeBackupDirectory();
  }

  private async initializeBackupDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.backupDir, { recursive: true });
      await fs.mkdir(path.join(this.backupDir, 'custody'), { recursive: true });
      await fs.mkdir(path.join(this.backupDir, 'decisions'), { recursive: true });
      await fs.mkdir(path.join(this.backupDir, 'trust'), { recursive: true });
      this.logger.log('Backup directories initialized');
    } catch (error) {
      this.logger.error('Failed to initialize backup directories:', error);
      throw error;
    }
  }

  /**
   * Store custody transfer in local backup
   */
  async storeCustodyTransfer(request: CustodyTransferRequest): Promise<BackupRecord> {
    const record: BackupRecord = {
      id: this.generateId('custody'),
      type: 'custody',
      data: request,
      timestamp: new Date().toISOString(),
      synced: false,
      retryCount: 0,
    };

    const filePath = path.join(this.backupDir, 'custody', `${record.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(record, null, 2));

    this.logger.log(`Custody transfer stored in backup: ${record.id}`);
    return record;
  }

  /**
   * Get custody transfer from backup
   */
  async getCustodyTransfer(transferId: string): Promise<CustodyTransferRecord | null> {
    try {
      const filePath = path.join(this.backupDir, 'custody', `${transferId}.json`);
      const data = await fs.readFile(filePath, 'utf8');
      const record: BackupRecord = JSON.parse(data);
      
      // Convert backup record to custody transfer record format
      return this.convertBackupToCustodyRecord(record);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        this.logger.error(`Failed to get custody transfer from backup ${transferId}:`, error);
      }
      return null;
    }
  }

  /**
   * Get parcel custody history from backup
   */
  async getParcelCustodyHistory(parcelId: string): Promise<CustodyTransferRecord[]> {
    try {
      const custodyDir = path.join(this.backupDir, 'custody');
      const files = await fs.readdir(custodyDir);
      const history: CustodyTransferRecord[] = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const filePath = path.join(custodyDir, file);
            const data = await fs.readFile(filePath, 'utf8');
            const record: BackupRecord = JSON.parse(data);
            
            if (record.data.parcelId === parcelId) {
              const custodyRecord = this.convertBackupToCustodyRecord(record);
              if (custodyRecord) {
                history.push(custodyRecord);
              }
            }
          } catch (error) {
            this.logger.warn(`Failed to read backup file ${file}:`, error);
          }
        }
      }

      // Sort by timestamp
      history.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      return history;
    } catch (error) {
      this.logger.error(`Failed to get parcel custody history from backup for ${parcelId}:`, error);
      return [];
    }
  }

  /**
   * Get current custody holder from backup
   */
  async getCurrentCustodyHolder(parcelId: string): Promise<{
    parcelId: string;
    currentHolder: string;
    lastTransferTime: string;
    transferId: string;
  } | null> {
    const history = await this.getParcelCustodyHistory(parcelId);
    
    if (history.length === 0) {
      return null;
    }

    const latestTransfer = history[history.length - 1];
    return {
      parcelId,
      currentHolder: latestTransfer.toEntity,
      lastTransferTime: latestTransfer.timestamp,
      transferId: latestTransfer.transferId,
    };
  }

  /**
   * Query custody transfers by entity from backup
   */
  async queryCustodyTransfersByEntity(
    entityId: string,
    role: 'from' | 'to' | 'any' = 'any',
  ): Promise<CustodyTransferRecord[]> {
    try {
      const custodyDir = path.join(this.backupDir, 'custody');
      const files = await fs.readdir(custodyDir);
      const transfers: CustodyTransferRecord[] = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const filePath = path.join(custodyDir, file);
            const data = await fs.readFile(filePath, 'utf8');
            const record: BackupRecord = JSON.parse(data);
            
            const custodyRecord = this.convertBackupToCustodyRecord(record);
            if (custodyRecord) {
              const matchesEntity = 
                role === 'any' && (custodyRecord.fromEntity === entityId || custodyRecord.toEntity === entityId) ||
                role === 'from' && custodyRecord.fromEntity === entityId ||
                role === 'to' && custodyRecord.toEntity === entityId;

              if (matchesEntity) {
                transfers.push(custodyRecord);
              }
            }
          } catch (error) {
            this.logger.warn(`Failed to read backup file ${file}:`, error);
          }
        }
      }

      // Sort by timestamp
      transfers.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      return transfers;
    } catch (error) {
      this.logger.error(`Failed to query custody transfers by entity from backup for ${entityId}:`, error);
      return [];
    }
  }

  /**
   * Get pending custody transfers for sync
   */
  async getPendingCustodyTransfers(): Promise<BackupRecord[]> {
    try {
      const custodyDir = path.join(this.backupDir, 'custody');
      const files = await fs.readdir(custodyDir);
      const pending: BackupRecord[] = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const filePath = path.join(custodyDir, file);
            const data = await fs.readFile(filePath, 'utf8');
            const record: BackupRecord = JSON.parse(data);
            
            if (!record.synced) {
              pending.push(record);
            }
          } catch (error) {
            this.logger.warn(`Failed to read backup file ${file}:`, error);
          }
        }
      }

      return pending;
    } catch (error) {
      this.logger.error('Failed to get pending custody transfers:', error);
      return [];
    }
  }

  /**
   * Mark custody transfer as synced
   */
  async markCustodyTransferSynced(backupId: string, blockchainId: string): Promise<void> {
    try {
      const filePath = path.join(this.backupDir, 'custody', `${backupId}.json`);
      const data = await fs.readFile(filePath, 'utf8');
      const record: BackupRecord = JSON.parse(data);
      
      record.synced = true;
      record.syncedAt = new Date().toISOString();
      record.blockchainId = blockchainId;
      
      await fs.writeFile(filePath, JSON.stringify(record, null, 2));
      this.logger.log(`Marked custody transfer as synced: ${backupId} -> ${blockchainId}`);
    } catch (error) {
      this.logger.error(`Failed to mark custody transfer as synced ${backupId}:`, error);
      throw error;
    }
  }

  /**
   * Store decision in local backup
   */
  async storeDecision(decisionData: any): Promise<BackupRecord> {
    const record: BackupRecord = {
      id: this.generateId('decision'),
      type: 'decision',
      data: decisionData,
      timestamp: new Date().toISOString(),
      synced: false,
      retryCount: 0,
    };

    const filePath = path.join(this.backupDir, 'decisions', `${record.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(record, null, 2));

    this.logger.log(`Decision stored in backup: ${record.id}`);
    return record;
  }

  /**
   * Store trust score in local backup
   */
  async storeTrustScore(trustData: any): Promise<BackupRecord> {
    const record: BackupRecord = {
      id: this.generateId('trust'),
      type: 'trust',
      data: trustData,
      timestamp: new Date().toISOString(),
      synced: false,
      retryCount: 0,
    };

    const filePath = path.join(this.backupDir, 'trust', `${record.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(record, null, 2));

    this.logger.log(`Trust score stored in backup: ${record.id}`);
    return record;
  }

  /**
   * Clean up old synced backup files
   */
  async cleanupOldBackups(olderThanDays: number = 30): Promise<{
    cleaned: number;
    errors: string[];
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
    
    const results = {
      cleaned: 0,
      errors: [] as string[],
    };

    const directories = ['custody', 'decisions', 'trust'];
    
    for (const dir of directories) {
      try {
        const dirPath = path.join(this.backupDir, dir);
        const files = await fs.readdir(dirPath);
        
        for (const file of files) {
          if (file.endsWith('.json')) {
            try {
              const filePath = path.join(dirPath, file);
              const data = await fs.readFile(filePath, 'utf8');
              const record: BackupRecord = JSON.parse(data);
              
              const recordDate = new Date(record.timestamp);
              if (record.synced && recordDate < cutoffDate) {
                await fs.unlink(filePath);
                results.cleaned++;
                this.logger.log(`Cleaned up old backup file: ${file}`);
              }
            } catch (error) {
              results.errors.push(`Failed to clean up ${file}: ${error.message}`);
            }
          }
        }
      } catch (error) {
        results.errors.push(`Failed to clean up directory ${dir}: ${error.message}`);
      }
    }

    this.logger.log(`Cleanup completed: ${results.cleaned} files cleaned, ${results.errors.length} errors`);
    return results;
  }

  /**
   * Get backup statistics
   */
  async getBackupStatistics(): Promise<{
    custody: { total: number; pending: number; synced: number };
    decisions: { total: number; pending: number; synced: number };
    trust: { total: number; pending: number; synced: number };
  }> {
    const stats = {
      custody: { total: 0, pending: 0, synced: 0 },
      decisions: { total: 0, pending: 0, synced: 0 },
      trust: { total: 0, pending: 0, synced: 0 },
    };

    const directories = [
      { name: 'custody', key: 'custody' as keyof typeof stats },
      { name: 'decisions', key: 'decisions' as keyof typeof stats },
      { name: 'trust', key: 'trust' as keyof typeof stats },
    ];

    for (const { name, key } of directories) {
      try {
        const dirPath = path.join(this.backupDir, name);
        const files = await fs.readdir(dirPath);
        
        for (const file of files) {
          if (file.endsWith('.json')) {
            try {
              const filePath = path.join(dirPath, file);
              const data = await fs.readFile(filePath, 'utf8');
              const record: BackupRecord = JSON.parse(data);
              
              stats[key].total++;
              if (record.synced) {
                stats[key].synced++;
              } else {
                stats[key].pending++;
              }
            } catch (error) {
              this.logger.warn(`Failed to read backup file ${file}:`, error);
            }
          }
        }
      } catch (error) {
        this.logger.error(`Failed to get statistics for ${name}:`, error);
      }
    }

    return stats;
  }

  private generateId(type: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `${type}-${timestamp}-${random}`;
  }

  private convertBackupToCustodyRecord(backup: BackupRecord): CustodyTransferRecord | null {
    if (backup.type !== 'custody') {
      return null;
    }

    const request = backup.data as CustodyTransferRequest;
    return {
      transferId: backup.blockchainId || backup.id,
      parcelId: request.parcelId,
      fromEntity: request.fromEntity,
      toEntity: request.toEntity,
      location: request.location || {},
      metadata: request.metadata || {},
      timestamp: backup.timestamp,
      txId: backup.id,
      eventType: 'CUSTODY_TRANSFER',
      signature: this.generateSignature(backup.id, request.parcelId, request.fromEntity, request.toEntity, backup.timestamp),
    };
  }

  private generateSignature(transferId: string, parcelId: string, fromEntity: string, toEntity: string, timestamp: string): string {
    const crypto = require('crypto');
    const data = `${transferId}:${parcelId}:${fromEntity}:${toEntity}:${timestamp}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }
}