import crypto from 'crypto';

export interface PrivacyConfig {
  entityType: 'INTERNAL_FLEET' | 'EXTERNAL_PARTNER';
  useHashedIds: boolean;
  blockchainSalt: string;
  dataMinimization: boolean;
}

export interface EntityIdentity {
  internalId: string;        // Real ID for internal operations
  displayId: string;         // Hashed ID for external display
  blockchainId: string;      // Blockchain-recorded hash
  isExternal: boolean;
  privacyLevel: 'FULL' | 'MINIMAL' | 'HASHED';
}

export interface PrivacyAuditLog {
  id: string;
  entityId: string;
  action: 'HASH_GENERATED' | 'ID_RESOLVED' | 'PRIVACY_APPLIED';
  timestamp: Date;
  context: string;
  complianceLevel: 'TRD_COMPLIANT' | 'INTERNAL_ONLY';
}

export class PrivacyService {
  private blockchainSalt: string;
  private auditLogs: PrivacyAuditLog[] = [];
  private idMappings: Map<string, EntityIdentity> = new Map();

  constructor(blockchainSalt?: string) {
    // Generate blockchain-based salt if not provided
    this.blockchainSalt = blockchainSalt || this.generateBlockchainSalt();
    console.log('🔐 Privacy Service initialized with blockchain-based salt');
  }

  /**
   * Generate cryptographically secure salt using blockchain principles
   */
  private generateBlockchainSalt(): string {
    const timestamp = Date.now().toString();
    const randomBytes = crypto.randomBytes(32).toString('hex');
    const blockchainSeed = `thuranth:${timestamp}:${randomBytes}`;
    
    return crypto.createHash('sha256')
      .update(blockchainSeed)
      .digest('hex')
      .substring(0, 16); // 16-character salt
  }

  /**
   * Determine if entity should use privacy protection
   */
  private shouldUsePrivacy(entityId: string, entityType?: string): boolean {
    // Internal fleet vehicles and parcels use real IDs
    if (entityId.startsWith('vehicle-') && entityType === 'INTERNAL_FLEET') {
      return false;
    }
    if (entityId.startsWith('TH') && entityType === 'INTERNAL_PARCEL') {
      return false;
    }
    
    // External partners use hashed IDs
    if (entityId.startsWith('ext-') || entityType === 'EXTERNAL_PARTNER') {
      return true;
    }
    
    // Default to privacy protection for unknown entities
    return true;
  }

  /**
   * Generate hashed ID for external entities
   */
  hashForExternal(
    realId: string, 
    type: 'vehicle' | 'parcel' | 'driver',
    entityType?: string
  ): EntityIdentity {
    const usePrivacy = this.shouldUsePrivacy(realId, entityType);
    
    if (!usePrivacy) {
      // Internal entity - use real ID
      const identity: EntityIdentity = {
        internalId: realId,
        displayId: realId,
        blockchainId: this.generateBlockchainHash(realId, type),
        isExternal: false,
        privacyLevel: 'FULL'
      };
      
      this.idMappings.set(realId, identity);
      this.auditLog(realId, 'ID_RESOLVED', `Internal ${type} - no privacy applied`);
      return identity;
    }

    // External entity - generate hashed ID
    const prefix = this.getHashPrefix(type);
    const hash = crypto.createHash('sha256')
      .update(`${realId}:${this.blockchainSalt}:${type}`)
      .digest('hex')
      .substring(0, 12);
    
    const hashedId = `${prefix}_${hash}`;
    const blockchainId = this.generateBlockchainHash(realId, type);
    
    const identity: EntityIdentity = {
      internalId: realId,
      displayId: hashedId,
      blockchainId: blockchainId,
      isExternal: true,
      privacyLevel: 'HASHED'
    };
    
    this.idMappings.set(realId, identity);
    this.idMappings.set(hashedId, identity); // Reverse mapping
    
    this.auditLog(realId, 'HASH_GENERATED', `External ${type} hashed for privacy`);
    
    return identity;
  }

  /**
   * Generate blockchain-compatible hash for immutable records
   */
  private generateBlockchainHash(realId: string, type: string): string {
    const blockchainData = {
      entityId: realId,
      entityType: type,
      timestamp: Date.now(),
      salt: this.blockchainSalt,
      version: '1.0'
    };
    
    return crypto.createHash('sha256')
      .update(JSON.stringify(blockchainData))
      .digest('hex');
  }

  /**
   * Get appropriate prefix for hashed IDs
   */
  private getHashPrefix(type: string): string {
    const prefixes = {
      vehicle: 'vh',
      parcel: 'ph',
      driver: 'dh'
    };
    return prefixes[type] || 'eh'; // eh = entity hash
  }

  /**
   * Resolve hashed ID back to internal ID (for operations)
   */
  resolveInternal(displayId: string): string | null {
    const identity = this.idMappings.get(displayId);
    if (identity) {
      this.auditLog(displayId, 'ID_RESOLVED', 'Resolved for internal operations');
      return identity.internalId;
    }
    return null;
  }

  /**
   * Get entity identity information
   */
  getEntityIdentity(id: string): EntityIdentity | null {
    return this.idMappings.get(id) || null;
  }

  /**
   * Check if entity is external partner
   */
  isExternal(entityId: string): boolean {
    const identity = this.idMappings.get(entityId);
    return identity?.isExternal || false;
  }

  /**
   * Apply data minimization for external entities
   */
  applyDataMinimization<T extends Record<string, any>>(
    data: T, 
    entityId: string,
    allowedFields: string[]
  ): Partial<T> {
    const identity = this.getEntityIdentity(entityId);
    
    if (!identity?.isExternal) {
      // Internal entity - return full data
      return data;
    }

    // External entity - apply data minimization
    const minimizedData: Partial<T> = {};
    allowedFields.forEach(field => {
      if (data[field] !== undefined) {
        minimizedData[field] = data[field];
      }
    });

    this.auditLog(entityId, 'PRIVACY_APPLIED', `Data minimized to ${allowedFields.length} fields`);
    
    return minimizedData;
  }

  /**
   * Generate privacy-compliant vehicle data for external display
   */
  getPrivacyCompliantVehicleData(vehicle: any): any {
    const identity = this.hashForExternal(vehicle.id, 'vehicle', 
      vehicle.isInternal ? 'INTERNAL_FLEET' : 'EXTERNAL_PARTNER');
    
    if (!identity.isExternal) {
      // Internal vehicle - full data
      return {
        ...vehicle,
        id: identity.displayId,
        blockchainId: identity.blockchainId
      };
    }

    // External vehicle - minimized data
    return this.applyDataMinimization(
      {
        ...vehicle,
        id: identity.displayId,
        blockchainId: identity.blockchainId
      },
      vehicle.id,
      ['id', 'blockchainId', 'status', 'capacity', 'trustScore', 'currentLocation']
    );
  }

  /**
   * Generate privacy-compliant parcel data for external display
   */
  getPrivacyCompliantParcelData(parcel: any): any {
    const identity = this.hashForExternal(parcel.id, 'parcel',
      parcel.isInternal ? 'INTERNAL_PARCEL' : 'EXTERNAL_PARTNER');
    
    if (!identity.isExternal) {
      // Internal parcel - full data
      return {
        ...parcel,
        id: identity.displayId,
        trackingNumber: parcel.trackingNumber,
        blockchainId: identity.blockchainId
      };
    }

    // External parcel - minimized data with hashed tracking
    const hashedTracking = this.hashForExternal(parcel.trackingNumber, 'parcel', 'EXTERNAL_PARTNER');
    
    return this.applyDataMinimization(
      {
        ...parcel,
        id: identity.displayId,
        trackingNumber: hashedTracking.displayId,
        blockchainId: identity.blockchainId
      },
      parcel.id,
      ['id', 'trackingNumber', 'blockchainId', 'sizeCategory', 'deliveryZone', 'status', 'slaDeadline']
    );
  }

  /**
   * Audit logging for privacy compliance
   */
  private auditLog(entityId: string, action: PrivacyAuditLog['action'], context: string): void {
    const log: PrivacyAuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      entityId,
      action,
      timestamp: new Date(),
      context,
      complianceLevel: this.isExternal(entityId) ? 'TRD_COMPLIANT' : 'INTERNAL_ONLY'
    };
    
    this.auditLogs.push(log);
    console.log(`🔍 Privacy Audit: ${action} for ${entityId} - ${context}`);
  }

  /**
   * Get privacy audit logs for compliance reporting
   */
  getAuditLogs(entityId?: string): PrivacyAuditLog[] {
    if (entityId) {
      return this.auditLogs.filter(log => log.entityId === entityId);
    }
    return [...this.auditLogs];
  }

  /**
   * Generate privacy compliance report
   */
  generateComplianceReport(): {
    totalEntities: number;
    externalEntities: number;
    internalEntities: number;
    privacyActionsCount: number;
    complianceLevel: string;
    auditTrail: PrivacyAuditLog[];
  } {
    const totalEntities = this.idMappings.size;
    const externalEntities = Array.from(this.idMappings.values())
      .filter(identity => identity.isExternal).length;
    const internalEntities = totalEntities - externalEntities;
    
    return {
      totalEntities,
      externalEntities,
      internalEntities,
      privacyActionsCount: this.auditLogs.length,
      complianceLevel: 'TRD_COMPLIANT',
      auditTrail: this.auditLogs
    };
  }

  /**
   * Clear sensitive data (for testing or reset)
   */
  clearSensitiveData(): void {
    this.idMappings.clear();
    this.auditLogs.length = 0;
    console.log('🧹 Privacy Service: Sensitive data cleared');
  }
}

// Global privacy service instance
export const privacyService = new PrivacyService();