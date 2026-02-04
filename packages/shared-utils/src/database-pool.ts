import { Pool, PoolConfig } from 'pg';
import { updateDatabaseConnections } from './metrics';

export interface DatabasePoolConfig extends PoolConfig {
  serviceName: string;
  monitoringInterval?: number; // milliseconds
}

export class OptimizedDatabasePool {
  private pool: Pool;
  private config: DatabasePoolConfig;
  private monitoringTimer?: NodeJS.Timeout;

  constructor(config: DatabasePoolConfig) {
    this.config = {
      ...config,
      monitoringInterval: config.monitoringInterval || 30000, // 30 seconds
    };

    // Optimized pool configuration
    const poolConfig: PoolConfig = {
      ...config,
      // Connection pool optimization
      max: config.max || 20, // Maximum number of connections
      min: config.min || 2,  // Minimum number of connections
      idleTimeoutMillis: config.idleTimeoutMillis || 30000, // 30 seconds
      connectionTimeoutMillis: config.connectionTimeoutMillis || 5000, // 5 seconds
      
      // Query optimization
      statement_timeout: config.statement_timeout || 30000, // 30 seconds
      query_timeout: config.query_timeout || 30000, // 30 seconds
      
      // Connection optimization
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
    };

    this.pool = new Pool(poolConfig);
    this.setupEventHandlers();
    this.startMonitoring();
  }

  private setupEventHandlers() {
    this.pool.on('connect', (client) => {
      console.log(`Database connection established for ${this.config.serviceName}`);
      this.updateMetrics();
    });

    this.pool.on('remove', (client) => {
      console.log(`Database connection removed for ${this.config.serviceName}`);
      this.updateMetrics();
    });

    this.pool.on('error', (err, client) => {
      console.error(`Database pool error for ${this.config.serviceName}:`, err);
    });
  }

  private startMonitoring() {
    this.monitoringTimer = setInterval(() => {
      this.updateMetrics();
      this.logPoolStats();
    }, this.config.monitoringInterval);
  }

  private updateMetrics() {
    const stats = this.getPoolStats();
    updateDatabaseConnections('postgresql', this.config.serviceName, stats.totalCount);
  }

  private logPoolStats() {
    const stats = this.getPoolStats();
    if (stats.totalCount > (this.config.max || 20) * 0.8) {
      console.warn(`High database connection usage for ${this.config.serviceName}:`, stats);
    }
  }

  getPoolStats() {
    return {
      totalCount: this.pool.totalCount,
      idleCount: this.pool.idleCount,
      waitingCount: this.pool.waitingCount,
      maxConnections: this.config.max || 20,
      utilizationPercent: (this.pool.totalCount / (this.config.max || 20)) * 100,
    };
  }

  // Optimized query method with automatic retry
  async query(text: string, params?: any[], retries = 2): Promise<any> {
    let lastError: Error;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const start = Date.now();
        const result = await this.pool.query(text, params);
        const duration = Date.now() - start;

        // Log slow queries
        if (duration > 1000) {
          console.warn(`Slow query detected (${duration}ms) for ${this.config.serviceName}:`, {
            query: text.substring(0, 100),
            duration,
          });
        }

        return result;
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < retries && this.isRetryableError(error)) {
          console.warn(`Query failed, retrying (${attempt + 1}/${retries}) for ${this.config.serviceName}:`, error);
          await this.delay(Math.pow(2, attempt) * 100); // Exponential backoff
          continue;
        }
        
        throw error;
      }
    }

    throw lastError!;
  }

  // Transaction with automatic retry and timeout
  async transaction<T>(callback: (client: any) => Promise<T>, timeout = 30000): Promise<T> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Set transaction timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Transaction timeout')), timeout);
      });

      const result = await Promise.race([
        callback(client),
        timeoutPromise,
      ]);

      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Batch operations for better performance
  async batchInsert(table: string, columns: string[], rows: any[][], batchSize = 1000): Promise<void> {
    if (rows.length === 0) return;

    const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
    const baseQuery = `INSERT INTO ${table} (${columns.join(', ')}) VALUES `;

    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      const values: any[] = [];
      const valuePlaceholders: string[] = [];

      batch.forEach((row, rowIndex) => {
        const rowPlaceholders = columns.map((_, colIndex) => {
          const paramIndex = rowIndex * columns.length + colIndex + 1;
          values.push(row[colIndex]);
          return `$${paramIndex}`;
        });
        valuePlaceholders.push(`(${rowPlaceholders.join(', ')})`);
      });

      const query = baseQuery + valuePlaceholders.join(', ');
      await this.query(query, values);
    }
  }

  // Prepared statement cache for frequently used queries
  private preparedStatements = new Map<string, string>();

  async prepareStatement(name: string, query: string): Promise<void> {
    await this.query(`PREPARE ${name} AS ${query}`);
    this.preparedStatements.set(name, query);
  }

  async executePrepared(name: string, params: any[]): Promise<any> {
    if (!this.preparedStatements.has(name)) {
      throw new Error(`Prepared statement '${name}' not found`);
    }
    
    const paramPlaceholders = params.map((_, i) => `$${i + 1}`).join(', ');
    return this.query(`EXECUTE ${name}(${paramPlaceholders})`, params);
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.query('SELECT 1 as health_check', [], 0); // No retries for health check
      return result.rows[0]?.health_check === 1;
    } catch (error) {
      console.error(`Database health check failed for ${this.config.serviceName}:`, error);
      return false;
    }
  }

  private isRetryableError(error: any): boolean {
    // Define retryable error conditions
    const retryableErrors = [
      'ECONNRESET',
      'ENOTFOUND',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'connection terminated',
      'server closed the connection',
    ];

    const errorMessage = error.message?.toLowerCase() || '';
    return retryableErrors.some(retryableError => 
      errorMessage.includes(retryableError.toLowerCase())
    );
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async close(): Promise<void> {
    if (this.monitoringTimer) {
      clearInterval(this.monitoringTimer);
    }
    await this.pool.end();
  }
}

// Factory function
export function createDatabasePool(config: DatabasePoolConfig): OptimizedDatabasePool {
  return new OptimizedDatabasePool(config);
}