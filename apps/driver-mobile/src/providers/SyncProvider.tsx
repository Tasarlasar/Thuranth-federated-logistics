import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { syncService } from '../services/syncService';

interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: Date | null;
  pendingRecords: number;
  failedRecords: number;
}

interface SyncContextType {
  syncStatus: SyncStatus;
  storeOfflineRecord: (type: 'pickup' | 'delivery' | 'feedback', data: any) => Promise<string>;
  forceSync: () => Promise<void>;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

interface SyncProviderProps {
  children: ReactNode;
}

export function SyncProvider({ children }: SyncProviderProps) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: false,
    isSyncing: false,
    lastSyncTime: null,
    pendingRecords: 0,
    failedRecords: 0,
  });

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const initializeSync = async () => {
      try {
        await syncService.initialize();
        
        // Subscribe to sync status updates
        unsubscribe = syncService.addSyncListener((status) => {
          setSyncStatus(status);
        });

        // Get initial status
        setSyncStatus(syncService.getSyncStatus());
      } catch (error) {
        console.error('Failed to initialize sync service:', error);
      }
    };

    initializeSync();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
      syncService.destroy();
    };
  }, []);

  const storeOfflineRecord = async (
    type: 'pickup' | 'delivery' | 'feedback',
    data: any
  ): Promise<string> => {
    return await syncService.storeOfflineRecord(type, data);
  };

  const forceSync = async (): Promise<void> => {
    await syncService.forcSync();
  };

  const value: SyncContextType = {
    syncStatus,
    storeOfflineRecord,
    forceSync,
  };

  return (
    <SyncContext.Provider value={value}>
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const context = useContext(SyncContext);
  if (context === undefined) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
}