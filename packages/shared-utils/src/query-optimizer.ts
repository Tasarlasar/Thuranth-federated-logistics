export interface QueryOptimizationConfig {
  enableQueryPlan: boolean;
  slowQueryThreshold: number; // milliseconds
  enableIndexHints: boolean;
  batchSize: number;
}

export class QueryOptimizer {
  private config: QueryOptimizationConfig;
  private queryStats = new Map<string, { count: number; totalTime: number; avgTime: number }>();

  constructor(config: Partial<QueryOptimizationConfig> = {}) {
    this.config = {
      enableQueryPlan: config.enableQueryPlan || false,
      slowQueryThreshold: config.slowQueryThreshold || 1000,
      enableIndexHints: config.enableIndexHints || true,
      batchSize: config.batchSize || 1000,
    };
  }

  // Optimize SELECT queries
  optimizeSelect(baseQuery: string, options: {
    limit?: number;
    offset?: number;
    orderBy?: string;
    indexes?: string[];
    usePartitioning?: boolean;
  } = {}): string {
    let query = baseQuery;

    // Add index hints if enabled
    if (this.config.enableIndexHints && options.indexes?.length) {
      const indexHints = options.indexes.map(idx => `/*+ INDEX(${idx}) */`).join(' ');
      query = query.replace('SELECT', `SELECT ${indexHints}`);
    }

    // Add ORDER BY if specified
    if (options.orderBy) {
      query += ` ORDER BY ${options.orderBy}`;
    }

    // Add LIMIT and OFFSET for pagination
    if (options.limit) {
      query += ` LIMIT ${options.limit}`;
      if (options.offset) {
        query += ` OFFSET ${options.offset}`;
      }
    }

    return query;
  }

  // Optimize INSERT operations with batching
  optimizeInsert(table: string, columns: string[], data: any[]): {
    queries: string[];
    paramSets: any[][];
  } {
    const queries: string[] = [];
    const paramSets: any[][] = [];

    if (data.length === 0) {
      return { queries, paramSets };
    }

    // Use batch inserts for better performance
    for (let i = 0; i < data.length; i += this.config.batchSize) {
      const batch = data.slice(i, i + this.config.batchSize);
      const placeholders = batch.map((_, rowIndex) => {
        const rowPlaceholders = columns.map((_, colIndex) => {
          return `$${rowIndex * columns.length + colIndex + 1}`;
        });
        return `(${rowPlaceholders.join(', ')})`;
      }).join(', ');

      const query = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders}`;
      const params = batch.flat();

      queries.push(query);
      paramSets.push(params);
    }

    return { queries, paramSets };
  }

  // Optimize UPDATE operations
  optimizeUpdate(table: string, updates: Record<string, any>, conditions: Record<string, any>): {
    query: string;
    params: any[];
  } {
    const updateClauses: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    // Build SET clause
    for (const [column, value] of Object.entries(updates)) {
      updateClauses.push(`${column} = $${paramIndex}`);
      params.push(value);
      paramIndex++;
    }

    // Build WHERE clause
    const whereClauses: string[] = [];
    for (const [column, value] of Object.entries(conditions)) {
      if (Array.isArray(value)) {
        const placeholders = value.map(() => `$${paramIndex++}`).join(', ');
        whereClauses.push(`${column} IN (${placeholders})`);
        params.push(...value);
      } else {
        whereClauses.push(`${column} = $${paramIndex}`);
        params.push(value);
        paramIndex++;
      }
    }

    const query = `UPDATE ${table} SET ${updateClauses.join(', ')} WHERE ${whereClauses.join(' AND ')}`;
    
    return { query, params };
  }

  // Generate optimized queries for common patterns
  generateVehicleQuery(filters: {
    region?: string;
    vehicleType?: string;
    status?: string;
    minTrustScore?: number;
    maxDistance?: number;
    location?: { lat: number; lng: number };
  }): { query: string; params: any[] } {
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    let query = `
      SELECT v.*, vl.latitude, vl.longitude, vl.updated_at as location_updated_at
      FROM vehicles v
      LEFT JOIN vehicle_locations vl ON v.id = vl.vehicle_id
    `;

    // Add spatial index hint for location-based queries
    if (filters.location && this.config.enableIndexHints) {
      query = query.replace('SELECT', 'SELECT /*+ INDEX(vehicle_locations_spatial_idx) */');
    }

    if (filters.region) {
      conditions.push(`v.region = $${paramIndex++}`);
      params.push(filters.region);
    }

    if (filters.vehicleType) {
      conditions.push(`v.type = $${paramIndex++}`);
      params.push(filters.vehicleType);
    }

    if (filters.status) {
      conditions.push(`v.status = $${paramIndex++}`);
      params.push(filters.status);
    }

    if (filters.minTrustScore) {
      conditions.push(`v.trust_score >= $${paramIndex++}`);
      params.push(filters.minTrustScore);
    }

    // Spatial query for location-based filtering
    if (filters.location && filters.maxDistance) {
      conditions.push(`
        ST_DWithin(
          ST_Point(vl.longitude, vl.latitude)::geography,
          ST_Point($${paramIndex}, $${paramIndex + 1})::geography,
          $${paramIndex + 2}
        )
      `);
      params.push(filters.location.lng, filters.location.lat, filters.maxDistance * 1000); // Convert km to meters
      paramIndex += 3;
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    // Add performance optimizations
    query += ` ORDER BY v.trust_score DESC, vl.updated_at DESC`;

    return { query, params };
  }

  // Generate optimized parcel queries
  generateParcelQuery(filters: {
    status?: string;
    priority?: string;
    slaDeadlineBefore?: Date;
    region?: string;
    limit?: number;
    offset?: number;
  }): { query: string; params: any[] } {
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    let query = `
      SELECT p.*, pl_pickup.latitude as pickup_lat, pl_pickup.longitude as pickup_lng,
             pl_delivery.latitude as delivery_lat, pl_delivery.longitude as delivery_lng
      FROM parcels p
      LEFT JOIN parcel_locations pl_pickup ON p.id = pl_pickup.parcel_id AND pl_pickup.type = 'pickup'
      LEFT JOIN parcel_locations pl_delivery ON p.id = pl_delivery.parcel_id AND pl_delivery.type = 'delivery'
    `;

    if (filters.status) {
      conditions.push(`p.status = $${paramIndex++}`);
      params.push(filters.status);
    }

    if (filters.priority) {
      conditions.push(`p.priority = $${paramIndex++}`);
      params.push(filters.priority);
    }

    if (filters.slaDeadlineBefore) {
      conditions.push(`p.sla_deadline < $${paramIndex++}`);
      params.push(filters.slaDeadlineBefore);
    }

    if (filters.region) {
      conditions.push(`p.region = $${paramIndex++}`);
      params.push(filters.region);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` ORDER BY p.priority DESC, p.sla_deadline ASC`;

    if (filters.limit) {
      query += ` LIMIT ${filters.limit}`;
      if (filters.offset) {
        query += ` OFFSET ${filters.offset}`;
      }
    }

    return { query, params };
  }

  // Track query performance
  trackQuery(queryId: string, executionTime: number): void {
    const stats = this.queryStats.get(queryId) || { count: 0, totalTime: 0, avgTime: 0 };
    stats.count++;
    stats.totalTime += executionTime;
    stats.avgTime = stats.totalTime / stats.count;
    
    this.queryStats.set(queryId, stats);

    // Log slow queries
    if (executionTime > this.config.slowQueryThreshold) {
      console.warn(`Slow query detected: ${queryId} took ${executionTime}ms`);
    }
  }

  // Get query performance statistics
  getQueryStats(): Map<string, { count: number; totalTime: number; avgTime: number }> {
    return new Map(this.queryStats);
  }

  // Generate database indexes recommendations
  generateIndexRecommendations(): string[] {
    return [
      // Vehicle indexes
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_vehicles_region_status ON vehicles(region, status);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_vehicles_type_trust_score ON vehicles(type, trust_score DESC);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_vehicles_status_updated_at ON vehicles(status, updated_at DESC);',
      
      // Vehicle location spatial index
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_vehicle_locations_spatial ON vehicle_locations USING GIST(ST_Point(longitude, latitude));',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_vehicle_locations_vehicle_updated ON vehicle_locations(vehicle_id, updated_at DESC);',
      
      // Parcel indexes
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_parcels_status_priority ON parcels(status, priority DESC);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_parcels_sla_deadline ON parcels(sla_deadline ASC) WHERE status IN (\'PENDING\', \'ASSIGNED\');',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_parcels_region_status ON parcels(region, status);',
      
      // Decision indexes
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_decisions_created_at ON consolidation_decisions(created_at DESC);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_decisions_parcel_vehicle ON consolidation_decisions(parcel_id, vehicle_id);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_decisions_status_confidence ON consolidation_decisions(decision, confidence_score DESC);',
      
      // Trust score indexes
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_trust_scores_partner_calculated ON trust_scores(partner_id, calculated_at DESC);',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_trust_scores_score_valid ON trust_scores(score DESC, valid_until DESC);',
    ];
  }

  // Clear query statistics
  clearStats(): void {
    this.queryStats.clear();
  }
}

export function createQueryOptimizer(config?: Partial<QueryOptimizationConfig>): QueryOptimizer {
  return new QueryOptimizer(config);
}