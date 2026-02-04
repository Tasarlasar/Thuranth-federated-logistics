import NetInfo from '@react-native-community/netinfo';
import { api } from './api';
import { offlineStorage } from './offlineStorage';

interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: Date | null;
  pendingRecords: number;
  failedRecords: number;
}

class SyncService {
  private syncStatus: SyncStatus = {
    isOnline: false,
    isSyncing: false,
    lastSyncTime: null,
    pendingRecords: 0,
    failedRecords: 0,
  };

  private syncListeners: Array<(status: SyncStatus) => void> = [];
  private syncInterval: NodeJS.Timeout | null = null;
  private maxRetries = 3;

  async initialize() {
    try {
      await offlineStorage.initialize();
      
      // Listen for network changes
      NetInfo.addEventListener((state) => {
        const wasOnline = this.syncStatus.isOnline;
        this.syncStatus.isOnline = state.isConnected === true;
        
        if (!wasOnline && this.syncStatus.isOnline) {
          console.log('Network restored, starting sync...');
          this.startSync();
        }
        
        this.notifyListeners();
      });

      // Start periodic sync when online
      this.startPeriodicSync();
      
      // Initial sync status update
      await this.updateSyncStatus();
      
      console.log('Sync service initialized');
    } catch (error) {
      console.error('Failed to initialize sync service:', error);
      throw error;
    }
  }

  private startPeriodicSync() {
    // Sync every 30 seconds when online
    this.syncInterval = setInterval(async () => {
      if (this.syncStatus.isOnline && !this.syncStatus.isSyncing) {
        await this.sync();
      }
    }, 30000);
  }

  private stopPeriodicSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  async storeOfflineRecord(
    type: 'pickup' | 'delivery' | 'feedback',
    data: any
  ): Promise<string> {
    try {
      const recordId = await offlineStorage.storeRecord(type, data);
      await this.updateSyncStatus();
      
      // Try immediate sync if online
      if (this.syncStatus.isOnline && !this.syncStatus.isSyncing) {
        this.sync(); // Don't await to avoid blocking
      }
      
      return recordId;
    } catch (error) {
      console.error('Failed to store offline record:', error);
      throw error;
    }
  }

  async sync(): Promise<void> {
    if (this.syncStatus.isSyncing) {
      console.log('Sync already in progress');
      return;
    }

    if (!this.syncStatus.isOnline) {
      console.log('Cannot sync: offline');
      return;
    }

    this.syncStatus.isSyncing = true;
    this.notifyListeners();

    try {
      const unsyncedRecords = await offlineStorage.getUnsyncedRecords();
      console.log(`Syncing ${unsyncedRecords.length} records...`);

      let successCount = 0;
      let failureCount = 0;

      for (const record of unsyncedRecords) {
        try {
          // Verify record integrity before syncing
          const isValid = await offlineStorage.verifyRecordIntegrity(record);
          if (!isValid) {
            console.error(`Record integrity check failed: ${record.id}`);
            failureCount++;
            continue;
          }

          // Skip records that have exceeded max retries
          if (record.retryCount >= this.maxRetries) {
            console.log(`Skipping record ${record.id} - max retries exceeded`);
            failureCount++;
            continue;
          }

          // Sync the record based on its type
          await this.syncRecord(record);
          await offlineStorage.markRecordSynced(record.id);
          successCount++;
          
        } catch (error) {
          console.error(`Failed to sync record ${record.id}:`, error);
          await offlineStorage.incrementRetryCount(record.id);
          failureCount++;
        }
      }

      this.syncStatus.lastSyncTime = new Date();
      console.log(`Sync completed: ${successCount} success, ${failureCount} failed`);

      // Clean up old synced records
      await offlineStorage.clearSyncedRecords(30);

    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      this.syncStatus.isSyncing = false;
      await this.updateSyncStatus();
      this.notifyListeners();
    }
  }

  private async syncRecord(record: any): Promise<void> {
    switch (record.type) {
      case 'pickup':
        await api.confirmPickup(record.data.parcelId, {
          location: record.data.location,
          timestamp: record.data.timestamp,
          photo: record.data.photo,
        });
        break;

      case 'delivery':
        await api.confirmDelivery(record.data.parcelId, {
          location: record.data.location,
          timestamp: record.data.timestamp,
          photo: record.data.photo,
          signature: record.data.signature,
          otp: record.data.otp,
          recipientName: record.data.recipientName,
        });
        break;

      case 'feedback':
        await api.submitFeedback(record.data);
        break;

      default:
        throw new Error(`Unknown record type: ${record.type}`);
    }
  }

  private async updateSyncStatus(): Promise<void> {
    try {
      const counts = await offlineStorage.getRecordCount();
      this.syncStatus.pendingRecords = counts.unsynced;
      
      // Count failed records (those with retry count >= max retries)
      const unsyncedRecords = await offlineStorage.getUnsyncedRecords();
      this.syncStatus.failedRecords = unsyncedRecords.filter(
        record => record.retryCount >= this.maxRetries
      ).length;
      
    } catch (error) {
      console.error('Failed to update sync status:', error);
    }
  }

  addSyncListener(listener: (status: SyncStatus) => void): () => void {
    this.syncListeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.syncListeners.indexOf(listener);
      if (index > -1) {
        this.syncListeners.splice(index, 1);
      }
    };
  }

  private notifyListeners(): void {
    this.syncListeners.forEach(listener => {
      try {
        listener({ ...this.syncStatus });
      } catch (error) {
        console.error('Sync listener error:', error);
      }
    });
  }

  getSyncStatus(): SyncStatus {
    return { ...this.syncStatus };
  }

  async forcSync(): Promise<void> {
    await this.sync();
  }

  destroy(): void {
    this.stopPeriodicSync();
    this.syncListeners = [];
  }
}

export const syncService = new SyncService();