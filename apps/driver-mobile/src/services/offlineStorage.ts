import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

interface OfflineRecord {
  id: string;
  type: 'pickup' | 'delivery' | 'feedback';
  data: any;
  timestamp: string;
  synced: boolean;
  retryCount: number;
  hash: string; // For integrity verification
}

class OfflineStorageService {
  private db: SQLite.WebSQLDatabase | null = null;

  async initialize() {
    try {
      this.db = SQLite.openDatabase('thuranth_offline.db');
      await this.createTables();
      console.log('Offline storage initialized');
    } catch (error) {
      console.error('Failed to initialize offline storage:', error);
      throw error;
    }
  }

  private createTables(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction(
        (tx) => {
          // Create offline records table
          tx.executeSql(`
            CREATE TABLE IF NOT EXISTS offline_records (
              id TEXT PRIMARY KEY,
              type TEXT NOT NULL,
              data TEXT NOT NULL,
              timestamp TEXT NOT NULL,
              synced INTEGER DEFAULT 0,
              retry_count INTEGER DEFAULT 0,
              hash TEXT NOT NULL,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
          `);

          // Create index for faster queries
          tx.executeSql(`
            CREATE INDEX IF NOT EXISTS idx_offline_records_synced 
            ON offline_records(synced);
          `);

          tx.executeSql(`
            CREATE INDEX IF NOT EXISTS idx_offline_records_type 
            ON offline_records(type);
          `);
        },
        (error) => {
          console.error('Failed to create tables:', error);
          reject(error);
        },
        () => {
          resolve();
        }
      );
    });
  }

  private async generateHash(data: any): Promise<string> {
    const dataString = JSON.stringify(data);
    return await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      dataString
    );
  }

  async storeRecord(
    type: 'pickup' | 'delivery' | 'feedback',
    data: any
  ): Promise<string> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const id = await Crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const hash = await this.generateHash({ type, data, timestamp });

    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            `INSERT INTO offline_records 
             (id, type, data, timestamp, synced, retry_count, hash) 
             VALUES (?, ?, ?, ?, 0, 0, ?)`,
            [id, type, JSON.stringify(data), timestamp, hash],
            () => {
              console.log(`Stored offline record: ${type} - ${id}`);
              resolve(id);
            },
            (_, error) => {
              console.error('Failed to store offline record:', error);
              reject(error);
              return false;
            }
          );
        }
      );
    });
  }

  async getUnsyncedRecords(): Promise<OfflineRecord[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            'SELECT * FROM offline_records WHERE synced = 0 ORDER BY created_at ASC',
            [],
            (_, result) => {
              const records: OfflineRecord[] = [];
              for (let i = 0; i < result.rows.length; i++) {
                const row = result.rows.item(i);
                records.push({
                  id: row.id,
                  type: row.type,
                  data: JSON.parse(row.data),
                  timestamp: row.timestamp,
                  synced: row.synced === 1,
                  retryCount: row.retry_count,
                  hash: row.hash,
                });
              }
              resolve(records);
            },
            (_, error) => {
              console.error('Failed to get unsynced records:', error);
              reject(error);
              return false;
            }
          );
        }
      );
    });
  }

  async markRecordSynced(id: string): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            'UPDATE offline_records SET synced = 1 WHERE id = ?',
            [id],
            () => {
              console.log(`Marked record as synced: ${id}`);
              resolve();
            },
            (_, error) => {
              console.error('Failed to mark record as synced:', error);
              reject(error);
              return false;
            }
          );
        }
      );
    });
  }

  async incrementRetryCount(id: string): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            'UPDATE offline_records SET retry_count = retry_count + 1 WHERE id = ?',
            [id],
            () => {
              resolve();
            },
            (_, error) => {
              console.error('Failed to increment retry count:', error);
              reject(error);
              return false;
            }
          );
        }
      );
    });
  }

  async verifyRecordIntegrity(record: OfflineRecord): Promise<boolean> {
    try {
      const expectedHash = await this.generateHash({
        type: record.type,
        data: record.data,
        timestamp: record.timestamp,
      });
      return expectedHash === record.hash;
    } catch (error) {
      console.error('Failed to verify record integrity:', error);
      return false;
    }
  }

  async getRecordCount(): Promise<{ total: number; unsynced: number }> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            'SELECT COUNT(*) as total FROM offline_records',
            [],
            (_, totalResult) => {
              tx.executeSql(
                'SELECT COUNT(*) as unsynced FROM offline_records WHERE synced = 0',
                [],
                (_, unsyncedResult) => {
                  resolve({
                    total: totalResult.rows.item(0).total,
                    unsynced: unsyncedResult.rows.item(0).unsynced,
                  });
                },
                (_, error) => {
                  reject(error);
                  return false;
                }
              );
            },
            (_, error) => {
              reject(error);
              return false;
            }
          );
        }
      );
    });
  }

  async clearSyncedRecords(olderThanDays: number = 30): Promise<void> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            'DELETE FROM offline_records WHERE synced = 1 AND created_at < ?',
            [cutoffDate.toISOString()],
            (_, result) => {
              console.log(`Cleared ${result.rowsAffected} old synced records`);
              resolve();
            },
            (_, error) => {
              console.error('Failed to clear old records:', error);
              reject(error);
              return false;
            }
          );
        }
      );
    });
  }
}

export const offlineStorage = new OfflineStorageService();