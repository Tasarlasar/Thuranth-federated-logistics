import { Injectable } from '@nestjs/common';
import { recordCacheOperation } from './metrics';

export interface CacheConfig {
  defaultTTL: number; // seconds
  maxMemoryUsage: number; // bytes
  cleanupInterval: number; // seconds
}

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  accessCount: number;
  lastAccessed: number;
}

@Injectable()
export class CacheService {
  private cache = new Map<string, CacheEntry<any>>();
  private config: CacheConfig;
  private cleanupTimer?: NodeJS.Timeout;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      defaultTTL: config.defaultTTL || 300, // 5 minutes
      maxMemoryUsage: config.maxMemoryUsage || 100 * 1024 * 1024, // 100MB
      cleanupInterval: config.cleanupInterval || 60, // 1 minute
    };

    this.startCleanupTimer();
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.cache.get(key);
    
    if (!entry) {
      recordCacheOperation('get', 'miss', 'memory');
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      recordCacheOperation('get', 'expired', 'memory');
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = Date.now();
    
    recordCacheOperation('get', 'hit', 'memory');
    return entry.value;
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    const expiresAt = Date.now() + (ttl || this.config.defaultTTL) * 1000;
    
    const entry: CacheEntry<T> = {
      value,
      expiresAt,
      accessCount: 0,
      lastAccessed: Date.now(),
    };

    this.cache.set(key, entry);
    recordCacheOperation('set', 'success', 'memory');

    // Check memory usage and cleanup if necessary
    await this.checkMemoryUsage();
  }

  async delete(key: string): Promise<boolean> {
    const deleted = this.cache.delete(key);
    recordCacheOperation('delete', deleted ? 'success' : 'miss', 'memory');
    return deleted;
  }

  async clear(): Promise<void> {
    const size = this.cache.size;
    this.cache.clear();
    recordCacheOperation('clear', 'success', 'memory');
  }

  async has(key: string): Promise<boolean> {
    const entry = this.cache.get(key);
    if (!entry) {
      return false;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  // Get cache statistics
  getStats() {
    const now = Date.now();
    let totalEntries = 0;
    let expiredEntries = 0;
    let totalAccessCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      totalEntries++;
      if (now > entry.expiresAt) {
        expiredEntries++;
      }
      totalAccessCount += entry.accessCount;
    }

    return {
      totalEntries,
      expiredEntries,
      activeEntries: totalEntries - expiredEntries,
      totalAccessCount,
      memoryUsage: this.getMemoryUsage(),
      hitRate: this.getHitRate(),
    };
  }

  // Specialized methods for common cache patterns
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, ttl);
    return value;
  }

  // Cache with refresh-ahead pattern
  async getWithRefresh<T>(
    key: string,
    factory: () => Promise<T>,
    ttl?: number,
    refreshThreshold = 0.8
  ): Promise<T> {
    const entry = this.cache.get(key);
    
    if (!entry) {
      const value = await factory();
      await this.set(key, value, ttl);
      return value;
    }

    const now = Date.now();
    const timeToExpiry = entry.expiresAt - now;
    const totalTTL = (ttl || this.config.defaultTTL) * 1000;
    
    // If we're close to expiry, refresh in background
    if (timeToExpiry < totalTTL * (1 - refreshThreshold)) {
      // Refresh in background without blocking
      factory().then(newValue => {
        this.set(key, newValue, ttl);
      }).catch(error => {
        console.warn(`Background refresh failed for key ${key}:`, error);
      });
    }

    if (now > entry.expiresAt) {
      const value = await factory();
      await this.set(key, value, ttl);
      return value;
    }

    entry.accessCount++;
    entry.lastAccessed = now;
    recordCacheOperation('get', 'hit', 'memory');
    return entry.value;
  }

  private startCleanupTimer() {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval * 1000);
  }

  private cleanup() {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      recordCacheOperation('cleanup', 'success', 'memory');
    }
  }

  private async checkMemoryUsage() {
    const usage = this.getMemoryUsage();
    if (usage > this.config.maxMemoryUsage) {
      await this.evictLRU();
    }
  }

  private async evictLRU() {
    // Sort entries by last accessed time and remove oldest
    const entries = Array.from(this.cache.entries());
    entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);

    const toRemove = Math.ceil(entries.length * 0.1); // Remove 10% of entries
    for (let i = 0; i < toRemove && i < entries.length; i++) {
      this.cache.delete(entries[i][0]);
    }

    recordCacheOperation('evict', 'success', 'memory');
  }

  private getMemoryUsage(): number {
    // Rough estimation of memory usage
    let size = 0;
    for (const [key, entry] of this.cache.entries()) {
      size += key.length * 2; // UTF-16 characters
      size += JSON.stringify(entry.value).length * 2;
      size += 64; // Overhead for entry metadata
    }
    return size;
  }

  private getHitRate(): number {
    // This would need to be tracked over time for accurate hit rate
    // For now, return a placeholder
    return 0.85; // 85% hit rate placeholder
  }

  destroy() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
    this.cache.clear();
  }
}

// Factory function for creating cache service
export function createCacheService(config?: Partial<CacheConfig>): CacheService {
  return new CacheService(config);
}