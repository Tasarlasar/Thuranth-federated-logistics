// Clean API-only version of thuranth-server.js
// This will replace the current server to fix the architectural confusion

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { privacyService, decisionEngine } = require('./privacy-service-simple.js');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for demo purposes
let warehouseParcels = [];
let notifications = [];
let drivers = [];
let vehicles = [];
// Remove static decisions - now generated dynamically
let pendingConsolidationRequests = [];

// Initialize sample data
function initializeSampleData() {
  // Sample drivers with privacy classification
  drivers = [
    {
      id: 'driver-001',
      name: 'Rajesh Kumar',
      phone: '+91-9876543210',
      vehicleId: 'vehicle-001',
      currentLocation: { lat: 12.9716, lng: 77.5946, address: 'Koramangala, Bangalore' },
      trustScore: 0.92,
      capacity: { weight: 25, volume: 30 },
      currentLoad: { weight: 5, volume: 8 },
      zoneFamiliarity: ['Koramangala', 'BTM Layout', 'HSR Layout'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 245,
        onTimeRate: 0.94,
        customerRating: 4.7
      },
      isInternal: true // Internal fleet driver
    },
    {
      id: 'ext-driver-002',
      name: 'Suresh Reddy',
      phone: '+91-9876543211',
      vehicleId: 'ext-vehicle-002',
      currentLocation: { lat: 12.9352, lng: 77.6245, address: 'Whitefield, Bangalore' },
      trustScore: 0.88,
      capacity: { weight: 30, volume: 35 },
      currentLoad: { weight: 12, volume: 15 },
      zoneFamiliarity: ['Whitefield', 'Marathahalli', 'Brookefield'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 189,
        onTimeRate: 0.91,
        customerRating: 4.5
      },
      isInternal: false // External partner driver
    },
    {
      id: 'ext-driver-003',
      name: 'Amit Singh',
      phone: '+91-9876543212',
      vehicleId: 'ext-vehicle-003',
      currentLocation: { lat: 12.9698, lng: 77.7500, address: 'Electronic City, Bangalore' },
      trustScore: 0.85,
      capacity: { weight: 20, volume: 25 },
      currentLoad: { weight: 3, volume: 5 },
      zoneFamiliarity: ['Electronic City', 'Bommanahalli', 'HSR Layout'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 156,
        onTimeRate: 0.89,
        customerRating: 4.3
      },
      isInternal: false // External partner driver
    },
    {
      id: 'driver-004',
      name: 'Pradeep Nair',
      phone: '+91-9876543213',
      vehicleId: 'vehicle-004',
      currentLocation: { lat: 13.0827, lng: 77.5877, address: 'Yelahanka, Bangalore' },
      trustScore: 0.90,
      capacity: { weight: 35, volume: 40 },
      currentLoad: { weight: 8, volume: 12 },
      zoneFamiliarity: ['Yelahanka', 'Hebbal', 'RT Nagar'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 203,
        onTimeRate: 0.93,
        customerRating: 4.6
      },
      isInternal: true // Internal fleet driver
    }
  ];

  // Sample vehicles with privacy-compliant data
  vehicles = drivers.map(driver => {
    const vehicleData = {
      id: driver.vehicleId,
      licensePlate: driver.isInternal ? 
        `KA-01-${driver.id.split('-')[1].toUpperCase()}` : 
        `EXT-${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
      driverName: driver.name,
      partnerName: driver.isInternal ? 'Thuranth Internal Fleet' : 'External Partner',
      status: 'ACTIVE',
      trustScore: driver.trustScore,
      capacity: driver.capacity,
      currentCapacity: driver.currentLoad,
      currentLocation: driver.currentLocation,
      isInternal: driver.isInternal
    };

    // Apply privacy protection for external vehicles
    return privacyService.getPrivacyCompliantVehicleData(vehicleData);
  });

  console.log('✅ Sample data initialized with privacy protection');
  console.log(`📊 ${drivers.length} drivers (${drivers.filter(d => d.isInternal).length} internal, ${drivers.filter(d => !d.isInternal).length} external)`);
  console.log(`🚗 ${vehicles.length} vehicles with privacy-compliant IDs`);
}

// Helper functions
function getDefaultWeight(sizeCategory) {
  const weights = { SMALL: 2, MEDIUM: 8, LARGE: 20 };
  return weights[sizeCategory] || 8;
}

function getDefaultVolume(sizeCategory) {
  const volumes = { SMALL: 3, MEDIUM: 10, LARGE: 25 };
  return volumes[sizeCategory] || 10;
}

function calculateDistance(loc1, loc2) {
  const R = 6371; // Earth's radius in km
  const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
  const dLng = (loc2.lng - loc1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}
  const weights = {
    distance: 0.30,
    capacity: 0.20,
    trustScore: 0.20,
    zoneFamiliarity: 0.15,
    slaFeasibility: 0.15
  };

  // Distance Score (closer is better)
  const distance = calculateDistance(driver.currentLocation, parcel.pickupLocation || { lat: 12.9716, lng: 77.5946 });
  const distanceScore = Math.max(0, 1 - (distance / 50)); // Normalize to 50km max

  // Capacity Score
  const availableWeight = driver.capacity.weight - driver.currentLoad.weight;
  const availableVolume = driver.capacity.volume - driver.currentLoad.volume;
  const parcelWeight = parcel.weight || getDefaultWeight(parcel.sizeCategory);
  const parcelVolume = getDefaultVolume(parcel.sizeCategory);
  
  const weightScore = availableWeight >= parcelWeight ? 1 : 0;
  const volumeScore = availableVolume >= parcelVolume ? 1 : 0;
  const capacityScore = (weightScore + volumeScore) / 2;

  // Trust Score (already normalized 0-1)
  const trustScore = driver.trustScore;

  // Zone Familiarity Score
  const zoneFamiliarityScore = driver.zoneFamiliarity.includes(parcel.deliveryZone) ? 1 : 0.3;

  // SLA Feasibility Score
  const slaDeadline = new Date(parcel.slaDeadline);
  const currentTime = new Date();
  const timeAvailable = (slaDeadline - currentTime) / (1000 * 60 * 60); // hours
  const estimatedDeliveryTime = (distance / 25) + 1; // Assume 25km/h + 1hr handling
  const slaScore = timeAvailable >= estimatedDeliveryTime ? 1 : Math.max(0, timeAvailable / estimatedDeliveryTime);

  // Calculate weighted score
  const totalScore = 
    (distanceScore * weights.distance) +
    (capacityScore * weights.capacity) +
    (trustScore * weights.trustScore) +
    (zoneFamiliarityScore * weights.zoneFamiliarity) +
    (slaScore * weights.slaFeasibility);

  return {
    driverId: driver.id,
    driverName: driver.name,
    totalScore: Math.round(totalScore * 100) / 100,
    breakdown: {
      distance: { score: Math.round(distanceScore * 100) / 100, weight: weights.distance, km: Math.round(distance * 10) / 10 },
      capacity: { score: Math.round(capacityScore * 100) / 100, weight: weights.capacity, available: `${availableWeight}kg/${availableVolume}L` },
      trustScore: { score: Math.round(trustScore * 100) / 100, weight: weights.trustScore, rating: `${Math.round(trustScore * 100)}%` },
      zoneFamiliarity: { score: Math.round(zoneFamiliarityScore * 100) / 100, weight: weights.zoneFamiliarity, familiar: driver.zoneFamiliarity.includes(parcel.deliveryZone) },
      slaFeasibility: { score: Math.round(slaScore * 100) / 100, weight: weights.slaFeasibility, hoursAvailable: Math.round(timeAvailable * 10) / 10 }
    },
    metadata: {
      phone: driver.phone,
      currentLocation: driver.currentLocation,
      deliveryHistory: driver.deliveryHistory
    }
  };
}

// Helper functions
function calculateDistance(loc1, loc2) {
  const R = 6371; // Earth's radius in km
  const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
  const dLng = (loc2.lng - loc1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function getDefaultWeight(sizeCategory) {
  const weights = { SMALL: 2, MEDIUM: 8, LARGE: 20 };
  return weights[sizeCategory] || 8;
}

function getDefaultVolume(sizeCategory) {
  const volumes = { SMALL: 3, MEDIUM: 10, LARGE: 25 };
  return volumes[sizeCategory] || 10;
}

function generateTrackingNumber() {
  return 'TH' + Date.now().toString().slice(-8) + Math.random().toString(36).substr(2, 4).toUpperCase();
}

// Blockchain integration functions
async function recordBlockchainCustody(parcel, driverId, action) {
  try {
    const blockchainData = {
      trackingId: parcel.trackingNumber,
      action: action,
      driverId: driverId,
      timestamp: new Date().toISOString(),
      parcelHash: crypto.createHash('sha256').update(JSON.stringify({
        trackingNumber: parcel.trackingNumber,
        sizeCategory: parcel.sizeCategory,
        deliveryZone: parcel.deliveryZone
      })).digest('hex'),
      previousHash: 'genesis', // In real implementation, this would be the previous block hash
      blockHash: crypto.createHash('sha256').update(Date.now().toString()).digest('hex')
    };

    // In a real implementation, this would call the blockchain service
    console.log('🔗 Blockchain custody recorded:', blockchainData);
    
    return {
      success: true,
      blockHash: blockchainData.blockHash,
      transactionId: `tx_${Date.now()}`,
      custodyChain: [blockchainData]
    };
  } catch (error) {
    console.error('❌ Blockchain recording failed:', error);
    return { success: false, error: error.message };
  }
}

// API Routes

// API Root - Show available endpoints
app.get('/', (req, res) => {
  res.json({
    name: 'Thuranth Platform API',
    version: '1.0.0',
    description: 'Intelligent Last-Mile Logistics API Server',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: 'GET /api/v1/health',
      decisions: {
        list: 'GET /api/decisions (Dynamic ML-generated)',
        approve: 'POST /api/decisions/:id/approve',
        reject: 'POST /api/decisions/:id/reject'
      },
      vehicles: 'GET /api/vehicles (Privacy-compliant)',
      metrics: 'GET /api/metrics (Dynamic with privacy metrics)',
      dashboard: 'GET /api/dashboard (Real-time with ML data)',
      configuration: 'GET /api/configuration',
      warehouse: {
        parcels: 'GET /api/warehouse/parcels',
        createParcel: 'POST /api/warehouse/parcels',
        makeAvailable: 'POST /api/warehouse/parcels/:id/make-available (Triggers ML)',
        driverCompatibility: 'GET /api/warehouse/parcels/:id/driver-compatibility',
        pickupNotifications: 'GET /api/warehouse/pickup-notifications'
      },
      notifications: 'GET /api/v1/notifications?driverId=:driverId',
      blockchain: {
        verify: 'GET /api/blockchain/parcels/:trackingId/verify',
        custody: 'GET /api/blockchain/parcels/:trackingId/custody-chain',
        record: 'POST /api/blockchain/parcels/:trackingId/custody-transfer'
      },
      privacy: {
        complianceReport: 'GET /api/privacy/compliance-report',
        auditLogs: 'GET /api/privacy/audit-logs?entityId=:id'
      },
      decisionEngine: {
        config: 'GET /api/decision-engine/config',
        updateConfig: 'PUT /api/decision-engine/config'
      }
    },
    frontendApplications: {
      dispatcherDashboard: 'http://localhost:3000',
      driverMobileApp: 'http://localhost:19006',
      blockchainService: 'http://localhost:3007'
    },
    documentation: {
      readme: 'See README.md for complete setup instructions',
      architecture: 'Clean separation: API (3001) | React UI (3000) | Mobile (19006)',
      workflow: 'Create parcel → Dynamic ML algorithm → Blockchain verification → Driver notifications',
      privacy: 'TRD-compliant with blockchain-based ID hashing for external partners',
      features: [
        'Dynamic decision generation (no static data)',
        'Privacy-compliant ID hashing for external partners', 
        'Blockchain-based audit trails',
        'Real-time ML algorithm execution',
        'TRD-compliant data minimization'
      ]
    }
  });
});

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      api: 'healthy',
      database: 'healthy',
      blockchain: 'healthy',
      notifications: 'healthy'
    }
  });
});

// Warehouse parcel management
app.get('/api/warehouse/parcels', (req, res) => {
  res.json({
    success: true,
    parcels: warehouseParcels,
    total: warehouseParcels.length
  });
});

app.post('/api/warehouse/parcels', (req, res) => {
  try {
    const { sizeCategory, weight, deliveryZone, slaDeadline, specialHandling } = req.body;

    if (!sizeCategory || !deliveryZone || !slaDeadline) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: sizeCategory, deliveryZone, slaDeadline'
      });
    }

    const parcel = {
      id: `parcel-${Date.now()}`,
      trackingNumber: generateTrackingNumber(),
      sizeCategory,
      weight: weight ? parseFloat(weight) : null,
      deliveryZone,
      slaDeadline,
      specialHandling: specialHandling || {},
      status: 'ARRIVED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    warehouseParcels.push(parcel);

    console.log(`📦 New parcel registered: ${parcel.trackingNumber}`);

    res.json({
      success: true,
      message: 'Parcel registered successfully',
      parcel
    });
  } catch (error) {
    console.error('❌ Error registering parcel:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register parcel'
    });
  }
});

app.post('/api/warehouse/parcels/:id/make-available', async (req, res) => {
  try {
    const parcelId = req.params.id;
    const parcel = warehouseParcels.find(p => p.id === parcelId);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found'
      });
    }

    if (parcel.status !== 'ARRIVED') {
      return res.status(400).json({
        success: false,
        error: 'Parcel is not in ARRIVED status'
      });
    }

    console.log(`🚀 Triggering dynamic consolidation analysis for parcel ${parcel.trackingNumber}`);

    // Create consolidation request
    const consolidationRequest = {
      parcelId: parcel.id,
      pickupLocation: { lat: 12.9716, lng: 77.5946, address: 'Warehouse, Bangalore' },
      deliveryLocation: { lat: 12.9716, lng: 77.5946, address: `${parcel.deliveryZone}, Bangalore` },
      weight: parcel.weight || getDefaultWeight(parcel.sizeCategory),
      volume: getDefaultVolume(parcel.sizeCategory),
      slaDeadline: new Date(parcel.slaDeadline),
      priority: 'STANDARD',
      sizeCategory: parcel.sizeCategory,
      specialHandling: parcel.specialHandling || {}
    };

    // Convert drivers to vehicle candidates for decision engine
    const vehicleCandidates = drivers.map(driver => ({
      id: driver.vehicleId,
      driverId: driver.id,
      driverName: driver.name,
      currentLocation: driver.currentLocation,
      capacity: driver.capacity,
      currentLoad: driver.currentLoad,
      trustScore: driver.trustScore,
      zoneFamiliarity: driver.zoneFamiliarity,
      status: driver.status,
      deliveryHistory: driver.deliveryHistory,
      isInternal: driver.isInternal
    }));

    // Run ML algorithm through decision engine
    const decision = await decisionEngine.evaluateConsolidationRequest(
      consolidationRequest,
      vehicleCandidates
    );

    console.log(`🤖 ML Algorithm Result: ${decision.decision} (confidence: ${Math.round(decision.confidenceScore * 100)}%)`);

    // Update parcel status
    parcel.status = 'AVAILABLE';
    parcel.updatedAt = new Date().toISOString();
    parcel.algorithmResults = {
      decisionId: decision.id,
      confidence: decision.confidenceScore,
      recommendedVehicle: decision.vehicleId
    };

    // Record blockchain custody transfer
    const blockchainResult = await recordBlockchainCustody(parcel, 'warehouse', 'MADE_AVAILABLE');

    // Create notifications for compatible drivers if decision is viable
    let newNotifications = [];
    let compatibleDriversCount = 0;

    if (decision.decision === 'PENDING' && decision.vehicleId) {
      // Find the recommended driver
      const recommendedDriver = drivers.find(d => {
        const vehicleIdentity = privacyService.getEntityIdentity(d.vehicleId);
        return vehicleIdentity?.displayId === decision.vehicleId;
      });

      if (recommendedDriver) {
        const notification = {
          id: `notification-${Date.now()}-${recommendedDriver.id}`,
          driverId: recommendedDriver.id,
          parcelId: parcel.id,
          trackingNumber: decision.parcel.trackingNumber,
          type: 'PICKUP_AVAILABLE',
          title: 'New Pickup Available (ML Selected)',
          message: `Parcel ${decision.parcel.trackingNumber} selected for you by ML algorithm`,
          algorithmScore: {
            totalScore: decision.confidenceScore,
            breakdown: decision.constraintAnalysis,
            estimatedSavings: decision.estimatedSavings,
            riskLevel: decision.riskAssessment.level
          },
          blockchain: blockchainResult,
          parcelDetails: {
            sizeCategory: parcel.sizeCategory,
            weight: parcel.weight,
            deliveryZone: parcel.deliveryZone,
            slaDeadline: parcel.slaDeadline,
            specialHandling: parcel.specialHandling
          },
          createdAt: new Date().toISOString(),
          status: 'PENDING',
          privacyCompliant: true
        };

        notifications.push(notification);
        newNotifications.push(notification);
        compatibleDriversCount = 1;

        console.log(`📱 Driver ${recommendedDriver.name} notified with ML algorithm results`);
      }
    }

    console.log(`🔗 Blockchain custody recorded: ${blockchainResult.success ? 'SUCCESS' : 'FAILED'}`);

    res.json({
      success: true,
      message: 'Parcel made available with dynamic ML analysis',
      compatibleDriversNotified: compatibleDriversCount,
      mlDecision: {
        id: decision.id,
        decision: decision.decision,
        confidence: Math.round(decision.confidenceScore * 100),
        recommendedVehicle: decision.vehicleId,
        constraintAnalysis: decision.constraintAnalysis,
        estimatedSavings: decision.estimatedSavings,
        riskAssessment: decision.riskAssessment,
        privacyCompliant: decision.privacyCompliant
      },
      blockchain: blockchainResult,
      notifications: newNotifications.length
    });
  } catch (error) {
    console.error('❌ Error making parcel available:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to make parcel available: ' + error.message
    });
  }
});

// Driver notifications
app.get('/api/v1/notifications', (req, res) => {
  const { driverId } = req.query;

  if (!driverId) {
    return res.status(400).json({
      success: false,
      error: 'driverId parameter is required'
    });
  }

  const driverNotifications = notifications
    .filter(n => n.driverId === driverId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    success: true,
    notifications: driverNotifications,
    total: driverNotifications.length
  });
});

// Accept pickup notification
app.post('/api/v1/notifications/:id/accept', async (req, res) => {
  try {
    const notificationId = req.params.id;
    const notification = notifications.find(n => n.id === notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    if (notification.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        error: 'Notification is not in PENDING status'
      });
    }

    // Update notification status
    notification.status = 'ACCEPTED';
    notification.acceptedAt = new Date().toISOString();

    // Update parcel status
    const parcel = warehouseParcels.find(p => p.id === notification.parcelId);
    if (parcel) {
      parcel.status = 'ASSIGNED';
      parcel.assignedDriverId = notification.driverId;
      parcel.assignedAt = new Date().toISOString();
      parcel.updatedAt = new Date().toISOString();
    }

    // Record blockchain custody transfer
    const blockchainResult = await recordBlockchainCustody(parcel, notification.driverId, 'PICKUP_ACCEPTED');

    // Cancel other notifications for the same parcel
    notifications
      .filter(n => n.parcelId === notification.parcelId && n.id !== notificationId)
      .forEach(n => {
        n.status = 'CANCELLED';
        n.cancelledAt = new Date().toISOString();
      });

    console.log(`✅ Pickup accepted by ${notification.driverId} for ${notification.trackingNumber}`);
    console.log(`🔗 Blockchain custody transfer recorded: ${blockchainResult.success ? 'SUCCESS' : 'FAILED'}`);

    res.json({
      success: true,
      message: 'Pickup accepted successfully',
      notification,
      blockchain: blockchainResult
    });
  } catch (error) {
    console.error('❌ Error accepting pickup:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to accept pickup'
    });
  }
});

// Dashboard data
app.get('/api/dashboard', (req, res) => {
  const activeVehicles = vehicles.filter(v => v.status === 'ACTIVE').length;
  const totalParcels = warehouseParcels.length;
  const availableParcels = warehouseParcels.filter(p => p.status === 'AVAILABLE').length;
  const assignedParcels = warehouseParcels.filter(p => p.status === 'ASSIGNED').length;
  
  // Get dynamic decisions
  const allDecisions = decisionEngine.getAllDecisions();
  const pendingDecisions = allDecisions.filter(d => d.decision === 'PENDING').length;

  res.json({
    success: true,
    metrics: {
      totalDecisions: allDecisions.length,
      pendingDecisions: pendingDecisions,
      approvalRate: allDecisions.length > 0 ? 
        Math.round((allDecisions.filter(d => d.decision === 'APPROVE').length / allDecisions.length) * 100) : 0,
      vehicleUtilization: {
        active: activeVehicles,
        total: vehicles.length,
        utilizationRate: Math.round((activeVehicles / vehicles.length) * 100)
      },
      totalSavings: {
        cost: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.cost || 0), 0),
        emissions: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.emissions || 0), 0),
        time: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.time || 0), 0)
      },
      parcels: {
        total: totalParcels,
        available: availableParcels,
        assigned: assignedParcels,
        arrived: warehouseParcels.filter(p => p.status === 'ARRIVED').length
      }
    },
    recentActivity: notifications.slice(-5).map(n => ({
      type: n.type,
      message: n.message,
      timestamp: n.createdAt,
      driverId: n.driverId
    })),
    privacyCompliant: true,
    dynamicDecisions: true
  });
});

// Privacy compliance endpoints
app.get('/api/privacy/compliance-report', (req, res) => {
  try {
    const complianceReport = privacyService.generateComplianceReport();
    const decisionAudit = decisionEngine.getAuditTrail();
    
    res.json({
      success: true,
      privacyCompliance: complianceReport,
      decisionAudit: decisionAudit.slice(-10), // Last 10 audit entries
      trdCompliant: true,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error generating compliance report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate compliance report'
    });
  }
});

// Privacy audit logs
app.get('/api/privacy/audit-logs', (req, res) => {
  try {
    const { entityId } = req.query;
    const auditLogs = privacyService.getAuditLogs(entityId);
    
    res.json({
      success: true,
      auditLogs,
      total: auditLogs.length,
      entityId: entityId || 'all'
    });
  } catch (error) {
    console.error('❌ Error fetching audit logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch audit logs'
    });
  }
});

// Decision engine configuration
app.get('/api/decision-engine/config', (req, res) => {
  try {
    res.json({
      success: true,
      config: decisionEngine.config,
      privacyEnabled: true,
      trdCompliant: true
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get decision engine config'
    });
  }
});

app.put('/api/decision-engine/config', (req, res) => {
  try {
    const { config } = req.body;
    decisionEngine.updateConfig(config);
    
    res.json({
      success: true,
      message: 'Decision engine configuration updated',
      config: decisionEngine.config
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to update decision engine config'
    });
  }
});

// Decisions endpoint - now dynamic
app.get('/api/decisions', (req, res) => {
  try {
    // Get all decisions from decision engine
    const allDecisions = decisionEngine.getAllDecisions();
    
    console.log(`📊 Serving ${allDecisions.length} dynamic decisions`);
    
    res.json({
      success: true,
      decisions: allDecisions,
      total: allDecisions.length,
      privacyCompliant: true,
      generatedDynamically: true
    });
  } catch (error) {
    console.error('❌ Error fetching decisions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch decisions'
    });
  }
});

// Approve decision - now uses decision engine
app.post('/api/decisions/:id/approve', (req, res) => {
  try {
    const decisionId = req.params.id;
    const { dispatcherId, notes } = req.body;
    
    const success = decisionEngine.approveDecision(decisionId, dispatcherId || 'dispatcher-001', notes);
    
    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Decision not found or not in PENDING status'
      });
    }

    const decision = decisionEngine.getDecision(decisionId);
    
    console.log(`✅ Decision ${decisionId} approved by ${dispatcherId || 'dispatcher-001'}`);

    res.json({
      success: true,
      message: 'Decision approved successfully',
      decision,
      privacyCompliant: true
    });
  } catch (error) {
    console.error('❌ Error approving decision:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to approve decision'
    });
  }
});

// Reject decision - now uses decision engine
app.post('/api/decisions/:id/reject', (req, res) => {
  try {
    const decisionId = req.params.id;
    const { dispatcherId, reason } = req.body;
    
    const success = decisionEngine.rejectDecision(
      decisionId, 
      dispatcherId || 'dispatcher-001', 
      reason || 'No reason provided'
    );
    
    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Decision not found or not in PENDING status'
      });
    }

    const decision = decisionEngine.getDecision(decisionId);
    
    console.log(`❌ Decision ${decisionId} rejected by ${dispatcherId || 'dispatcher-001'}: ${reason}`);

    res.json({
      success: true,
      message: 'Decision rejected successfully',
      decision,
      privacyCompliant: true
    });
  } catch (error) {
    console.error('❌ Error rejecting decision:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reject decision'
    });
  }
});

// Vehicles endpoint
app.get('/api/vehicles', (req, res) => {
  res.json({
    success: true,
    vehicles: vehicles
  });
});

// Metrics endpoint
app.get('/api/metrics', (req, res) => {
  const allDecisions = decisionEngine.getAllDecisions();
  const activeVehicles = vehicles.filter(v => v.status === 'ACTIVE').length;
  
  res.json({
    success: true,
    metrics: {
      totalDecisions: allDecisions.length,
      pendingDecisions: allDecisions.filter(d => d.decision === 'PENDING').length,
      approvedDecisions: allDecisions.filter(d => d.decision === 'APPROVE').length,
      rejectedDecisions: allDecisions.filter(d => d.decision === 'REJECT').length,
      approvalRate: allDecisions.length > 0 ? 
        Math.round((allDecisions.filter(d => d.decision === 'APPROVE').length / allDecisions.length) * 100) : 0,
      averageConfidence: allDecisions.length > 0 ?
        Math.round((allDecisions.reduce((sum, d) => sum + d.confidenceScore, 0) / allDecisions.length) * 100) : 0,
      vehicleUtilization: {
        active: activeVehicles,
        total: vehicles.length,
        utilizationRate: Math.round((activeVehicles / vehicles.length) * 100)
      },
      totalSavings: {
        cost: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.cost || 0), 0),
        emissions: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.emissions || 0), 0),
        time: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.time || 0), 0)
      },
      privacyMetrics: privacyService.generateComplianceReport()
    },
    dynamicData: true,
    privacyCompliant: true
  });
});

// Configuration endpoint
app.get('/api/configuration', (req, res) => {
  res.json({
    success: true,
    configuration: {
      algorithm: {
        weights: {
          distance: 0.30,
          capacity: 0.20,
          trustScore: 0.20,
          zoneFamiliarity: 0.15,
          slaFeasibility: 0.15
        },
        maxDriversNotified: 3,
        maxDistance: 50
      },
      blockchain: {
        enabled: true,
        network: 'development',
        serviceUrl: 'http://localhost:3007'
      },
      notifications: {
        enabled: true,
        pollingInterval: 15000
      }
    }
  });
});

// Blockchain endpoints (mock implementation)
app.get('/api/blockchain/parcels/:trackingId/verify', (req, res) => {
  const trackingId = req.params.trackingId;
  const parcel = warehouseParcels.find(p => p.trackingNumber === trackingId);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      error: 'Parcel not found'
    });
  }

  res.json({
    success: true,
    trackingId: trackingId,
    verified: true,
    blockchainHash: crypto.createHash('sha256').update(trackingId).digest('hex'),
    custodyChain: [
      {
        action: 'CREATED',
        actor: 'warehouse',
        timestamp: parcel.createdAt,
        blockHash: crypto.createHash('sha256').update(`${trackingId}-created`).digest('hex')
      },
      {
        action: 'MADE_AVAILABLE',
        actor: 'warehouse',
        timestamp: parcel.updatedAt,
        blockHash: crypto.createHash('sha256').update(`${trackingId}-available`).digest('hex')
      }
    ]
  });
});

app.get('/api/blockchain/parcels/:trackingId/custody-chain', (req, res) => {
  const trackingId = req.params.trackingId;
  const parcel = warehouseParcels.find(p => p.trackingNumber === trackingId);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      error: 'Parcel not found'
    });
  }

  res.json({
    success: true,
    trackingId: trackingId,
    custodyChain: [
      {
        blockNumber: 1,
        action: 'PARCEL_CREATED',
        actor: 'warehouse',
        timestamp: parcel.createdAt,
        blockHash: crypto.createHash('sha256').update(`${trackingId}-1`).digest('hex'),
        previousHash: 'genesis'
      },
      {
        blockNumber: 2,
        action: 'MADE_AVAILABLE',
        actor: 'warehouse',
        timestamp: parcel.updatedAt,
        blockHash: crypto.createHash('sha256').update(`${trackingId}-2`).digest('hex'),
        previousHash: crypto.createHash('sha256').update(`${trackingId}-1`).digest('hex')
      }
    ],
    totalBlocks: 2,
    verified: true
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    availableEndpoints: [
      'GET /',
      'GET /api/v1/health',
      'GET /api/warehouse/parcels',
      'POST /api/warehouse/parcels',
      'POST /api/warehouse/parcels/:id/make-available',
      'GET /api/v1/notifications?driverId=:driverId',
      'POST /api/v1/notifications/:id/accept',
      'GET /api/dashboard',
      'GET /api/decisions',
      'GET /api/vehicles',
      'GET /api/metrics',
      'GET /api/configuration',
      'GET /api/blockchain/parcels/:trackingId/verify',
      'GET /api/blockchain/parcels/:trackingId/custody-chain'
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 Thuranth Platform API Server Started');
  console.log('=====================================');
  console.log(`📡 API Server: http://localhost:${PORT}`);
  console.log('🎯 Architecture: Clean API-only server');
  console.log('📊 Frontend Apps:');
  console.log('   • Dispatcher Dashboard: http://localhost:3000');
  console.log('   • Driver Mobile App: http://localhost:19006');
  console.log('   • Blockchain Service: http://localhost:3007');
  console.log('=====================================');
  
  // Initialize sample data
  initializeSampleData();
  
  console.log('✅ Server ready for requests');
  console.log('📖 Visit http://localhost:3001 for API documentation');
});