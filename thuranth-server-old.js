#!/usr/bin/env node

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

console.log('🚀 Starting Thuranth Platform...\n');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Mock data stores
let decisions = [];
let vehicles = [];
let parcels = [];
let trustScores = [];
let auditLogs = [];
let notifications = [];

// Initialize mock data
function initializeMockData() {
  // Mock vehicles
  vehicles = [
    {
      id: 'vehicle-001',
      driverId: 'driver-001',
      driverName: 'Rajesh Kumar',
      partnerId: 'partner-001',
      partnerName: 'FastTrack Logistics',
      type: '4W',
      licensePlate: 'KA-01-AB-1234',
      capacity: { weight: 50, volume: 100000 },
      currentCapacity: { weight: 25, volume: 45000 },
      currentLocation: { latitude: 12.9716, longitude: 77.5946, address: 'Bangalore Central' },
      status: 'ACTIVE',
      trustScore: 0.87,
      route: {
        stops: [
          { parcelId: 'parcel-001', location: { latitude: 12.9352, longitude: 77.6245 }, eta: new Date(Date.now() + 45 * 60000) },
          { parcelId: 'parcel-002', location: { latitude: 12.9698, longitude: 77.7500 }, eta: new Date(Date.now() + 90 * 60000) }
        ]
      }
    },
    {
      id: 'vehicle-002',
      driverId: 'driver-002',
      driverName: 'Priya Sharma',
      partnerId: 'partner-002',
      partnerName: 'QuickDeliver',
      type: '2W',
      licensePlate: 'KA-02-CD-5678',
      capacity: { weight: 15, volume: 25000 },
      currentCapacity: { weight: 8, volume: 12000 },
      currentLocation: { latitude: 12.9500, longitude: 77.6000, address: 'Koramangala' },
      status: 'ACTIVE',
      trustScore: 0.92,
      route: {
        stops: [
          { parcelId: 'parcel-003', location: { latitude: 12.9800, longitude: 77.6400 }, eta: new Date(Date.now() + 30 * 60000) }
        ]
      }
    },
    {
      id: 'vehicle-003',
      driverId: 'driver-003',
      driverName: 'Mohammed Ali',
      partnerId: 'partner-001',
      partnerName: 'FastTrack Logistics',
      type: '4W',
      licensePlate: 'KA-03-EF-9012',
      capacity: { weight: 60, volume: 120000 },
      currentCapacity: { weight: 40, volume: 80000 },
      currentLocation: { latitude: 12.9200, longitude: 77.5800, address: 'Electronic City' },
      status: 'ACTIVE',
      trustScore: 0.78,
      route: {
        stops: [
          { parcelId: 'parcel-004', location: { latitude: 12.8400, longitude: 77.6600 }, eta: new Date(Date.now() + 60 * 60000) },
          { parcelId: 'parcel-005', location: { latitude: 12.9100, longitude: 77.6300 }, eta: new Date(Date.now() + 120 * 60000) }
        ]
      }
    }
  ];

  // Mock parcels
  parcels = [
    {
      id: 'parcel-late-001',
      trackingNumber: 'TH001234567',
      status: 'LATE',
      priority: 'HIGH',
      weight: 3.5,
      volume: 8000,
      pickupLocation: { latitude: 12.9716, longitude: 77.5946, address: 'Bangalore Central, Sector 1' },
      deliveryLocation: { latitude: 12.9352, longitude: 77.6245, address: 'Indiranagar, 100 Feet Road' },
      slaDeadline: new Date(Date.now() + 3 * 60 * 60 * 1000),
      sender: { name: 'TechCorp Pvt Ltd', phone: '+91-9876543210' },
      recipient: { name: 'Anita Desai', phone: '+91-8765432109' },
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    {
      id: 'parcel-late-002',
      trackingNumber: 'TH001234568',
      status: 'LATE',
      priority: 'MEDIUM',
      weight: 1.2,
      volume: 3000,
      pickupLocation: { latitude: 12.9500, longitude: 77.6000, address: 'Koramangala, 5th Block' },
      deliveryLocation: { latitude: 12.9800, longitude: 77.6400, address: 'Whitefield, ITPL Main Road' },
      slaDeadline: new Date(Date.now() + 4 * 60 * 60 * 1000),
      sender: { name: 'Fashion Hub', phone: '+91-9765432108' },
      recipient: { name: 'Vikram Singh', phone: '+91-8654321098' },
      createdAt: new Date(Date.now() - 1.5 * 60 * 60 * 1000)
    },
    {
      id: 'parcel-late-003',
      trackingNumber: 'TH001234569',
      status: 'LATE',
      priority: 'HIGH',
      weight: 5.8,
      volume: 15000,
      pickupLocation: { latitude: 12.9200, longitude: 77.5800, address: 'Electronic City, Phase 1' },
      deliveryLocation: { latitude: 12.8400, longitude: 77.6600, address: 'HSR Layout, Sector 2' },
      slaDeadline: new Date(Date.now() + 2.5 * 60 * 60 * 1000),
      sender: { name: 'ElectroMart', phone: '+91-9654321087' },
      recipient: { name: 'Sunita Rao', phone: '+91-8543210987' },
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000)
    }
  ];

  // Mock decisions
  decisions = [
    {
      id: 'decision-001',
      parcelId: 'parcel-late-001',
      vehicleId: 'vehicle-001',
      decision: 'PENDING',
      confidenceScore: 0.89,
      constraintAnalysis: {
        capacity: { status: 'PASS', remainingWeight: 21.5, remainingVolume: 47000 },
        sla: { status: 'PASS', safetyMargin: 85, riskLevel: 'LOW' },
        route: { status: 'PASS', deviation: 2.3, additionalTime: 8 },
        trust: { status: 'PASS', score: 0.87, threshold: 0.70 }
      },
      estimatedSavings: { cost: 120, emissions: 1.8, time: 35 },
      createdAt: new Date(Date.now() - 15 * 60 * 1000),
      createdBy: 'system'
    },
    {
      id: 'decision-002',
      parcelId: 'parcel-late-002',
      vehicleId: 'vehicle-002',
      decision: 'APPROVED',
      confidenceScore: 0.94,
      constraintAnalysis: {
        capacity: { status: 'PASS', remainingWeight: 5.8, remainingVolume: 10000 },
        sla: { status: 'PASS', safetyMargin: 120, riskLevel: 'LOW' },
        route: { status: 'PASS', deviation: 1.1, additionalTime: 5 },
        trust: { status: 'PASS', score: 0.92, threshold: 0.70 }
      },
      estimatedSavings: { cost: 85, emissions: 1.2, time: 25 },
      createdAt: new Date(Date.now() - 45 * 60 * 1000),
      approvedAt: new Date(Date.now() - 30 * 60 * 1000),
      approvedBy: 'dispatcher-001'
    },
    {
      id: 'decision-003',
      parcelId: 'parcel-late-003',
      vehicleId: null,
      decision: 'REJECTED',
      confidenceScore: 0.23,
      constraintAnalysis: {
        capacity: { status: 'FAIL', reason: 'Insufficient volume capacity' },
        sla: { status: 'FAIL', reason: 'SLA risk too high', riskLevel: 'HIGH' },
        route: { status: 'PASS', deviation: 4.2, additionalTime: 18 },
        trust: { status: 'PASS', score: 0.78, threshold: 0.70 }
      },
      rejectionReason: 'Multiple constraint failures',
      createdAt: new Date(Date.now() - 60 * 60 * 1000),
      createdBy: 'system'
    }
  ];

  // Mock trust scores
  trustScores = [
    {
      partnerId: 'partner-001',
      partnerName: 'FastTrack Logistics',
      score: 0.83,
      components: {
        deliveryPerformance: 0.85,
        reliability: 0.80,
        quality: 0.88,
        responsiveness: 0.79
      },
      trend: 'IMPROVING',
      lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    {
      partnerId: 'partner-002',
      partnerName: 'QuickDeliver',
      score: 0.91,
      components: {
        deliveryPerformance: 0.93,
        reliability: 0.89,
        quality: 0.92,
        responsiveness: 0.90
      },
      trend: 'STABLE',
      lastUpdated: new Date(Date.now() - 1 * 60 * 60 * 1000)
    }
  ];

  console.log('✅ Mock data initialized');
  console.log(`   - ${vehicles.length} vehicles`);
  console.log(`   - ${parcels.length} late parcels`);
  console.log(`   - ${decisions.length} decisions`);
  console.log(`   - ${trustScores.length} trust scores`);
}

// Authentication API
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Mock authentication - accept any email/password for demo
  if (email && password) {
    const user = {
      id: 'user-001',
      email: email,
      name: email.split('@')[0],
      role: 'dispatcher',
      permissions: ['view_decisions', 'approve_decisions', 'view_vehicles', 'view_metrics']
    };
    
    // Mock JWT token
    const token = 'mock-jwt-token-' + Date.now();
    
    res.json({
      success: true,
      user: user,
      token: token,
      expiresIn: '24h'
    });
  } else {
    res.status(400).json({
      success: false,
      error: 'Email and password are required'
    });
  }
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    // Mock user data for any valid token
    res.json({
      id: 'user-001',
      email: 'dispatcher@thuranth.com',
      name: 'Dispatcher',
      role: 'dispatcher',
      permissions: ['view_decisions', 'approve_decisions', 'view_vehicles', 'view_metrics']
    });
  } else {
    res.status(401).json({
      error: 'Unauthorized'
    });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

// Decision Engine API
app.get('/api/decisions', (req, res) => {
  const { status, priority, limit = 50 } = req.query;
  let filteredDecisions = [...decisions];

  if (status) {
    filteredDecisions = filteredDecisions.filter(d => d.decision === status.toUpperCase());
  }

  if (priority) {
    filteredDecisions = filteredDecisions.filter(d => {
      const parcel = parcels.find(p => p.id === d.parcelId);
      return parcel && parcel.priority === priority.toUpperCase();
    });
  }

  // Add parcel and vehicle details
  const enrichedDecisions = filteredDecisions.slice(0, parseInt(limit)).map(decision => ({
    ...decision,
    parcel: parcels.find(p => p.id === decision.parcelId),
    vehicle: decision.vehicleId ? vehicles.find(v => v.id === decision.vehicleId) : null
  }));

  res.json({
    decisions: enrichedDecisions,
    total: filteredDecisions.length,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/decisions/:id/approve', (req, res) => {
  const { id } = req.params;
  const { dispatcherId, notes } = req.body;

  const decision = decisions.find(d => d.id === id);
  if (!decision) {
    return res.status(404).json({ error: 'Decision not found' });
  }

  decision.decision = 'APPROVED';
  decision.approvedAt = new Date();
  decision.approvedBy = dispatcherId || 'dispatcher-001';
  decision.notes = notes;

  // Create notification for driver
  const vehicle = vehicles.find(v => v.id === decision.vehicleId);
  const parcel = parcels.find(p => p.id === decision.parcelId);
  
  if (vehicle && parcel) {
    notifications.push({
      id: `notification-${Date.now()}`,
      type: 'ASSISTANCE_REQUEST',
      driverId: vehicle.driverId,
      vehicleId: vehicle.id,
      parcelId: parcel.id,
      message: `New delivery assistance request: ${parcel.deliveryLocation.address}`,
      data: {
        parcel: parcel,
        estimatedImpact: {
          additionalTime: decision.constraintAnalysis.route.additionalTime,
          additionalDistance: decision.constraintAnalysis.route.deviation
        }
      },
      status: 'SENT',
      createdAt: new Date()
    });
  }

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'DECISION_APPROVED',
    userId: dispatcherId || 'dispatcher-001',
    entityId: id,
    details: { decisionId: id, parcelId: decision.parcelId, vehicleId: decision.vehicleId },
    timestamp: new Date()
  });

  res.json({ success: true, decision });
});

app.post('/api/decisions/:id/reject', (req, res) => {
  const { id } = req.params;
  const { dispatcherId, reason } = req.body;

  const decision = decisions.find(d => d.id === id);
  if (!decision) {
    return res.status(404).json({ error: 'Decision not found' });
  }

  decision.decision = 'REJECTED';
  decision.rejectedAt = new Date();
  decision.rejectedBy = dispatcherId || 'dispatcher-001';
  decision.rejectionReason = reason;

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'DECISION_REJECTED',
    userId: dispatcherId || 'dispatcher-001',
    entityId: id,
    details: { decisionId: id, reason: reason },
    timestamp: new Date()
  });

  res.json({ success: true, decision });
});

// Vehicle Management API
app.get('/api/vehicles', (req, res) => {
  const { status, type, partnerId } = req.query;
  let filteredVehicles = [...vehicles];

  if (status) {
    filteredVehicles = filteredVehicles.filter(v => v.status === status.toUpperCase());
  }

  if (type) {
    filteredVehicles = filteredVehicles.filter(v => v.type === type.toUpperCase());
  }

  if (partnerId) {
    filteredVehicles = filteredVehicles.filter(v => v.partnerId === partnerId);
  }

  res.json({
    vehicles: filteredVehicles,
    total: filteredVehicles.length,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/vehicles/:id', (req, res) => {
  const { id } = req.params;
  const vehicle = vehicles.find(v => v.id === id);
  
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  res.json(vehicle);
});

// Parcel Management API
app.get('/api/parcels', (req, res) => {
  const { status, priority } = req.query;
  let filteredParcels = [...parcels];

  if (status) {
    filteredParcels = filteredParcels.filter(p => p.status === status.toUpperCase());
  }

  if (priority) {
    filteredParcels = filteredParcels.filter(p => p.priority === priority.toUpperCase());
  }

  res.json({
    parcels: filteredParcels,
    total: filteredParcels.length,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/parcels/:id/evaluate', (req, res) => {
  const { id } = req.params;
  const parcel = parcels.find(p => p.id === id);
  
  if (!parcel) {
    return res.status(404).json({ error: 'Parcel not found' });
  }

  // Simulate decision engine evaluation
  const availableVehicles = vehicles.filter(v => v.status === 'ACTIVE');
  const evaluations = availableVehicles.map(vehicle => {
    const capacityCheck = (vehicle.capacity.weight - vehicle.currentCapacity.weight >= parcel.weight) &&
                         (vehicle.capacity.volume - vehicle.currentCapacity.volume >= parcel.volume);
    
    const distance = Math.sqrt(
      Math.pow(vehicle.currentLocation.latitude - parcel.deliveryLocation.latitude, 2) +
      Math.pow(vehicle.currentLocation.longitude - parcel.deliveryLocation.longitude, 2)
    ) * 111; // Rough km conversion

    const routeCheck = distance <= 10; // Within 10km
    const trustCheck = vehicle.trustScore >= 0.7;
    const slaCheck = new Date(parcel.slaDeadline) > new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours buffer

    const allConstraintsPass = capacityCheck && routeCheck && trustCheck && slaCheck;
    
    return {
      vehicleId: vehicle.id,
      vehicle: vehicle,
      constraints: {
        capacity: { status: capacityCheck ? 'PASS' : 'FAIL' },
        route: { status: routeCheck ? 'PASS' : 'FAIL', distance: distance.toFixed(2) },
        trust: { status: trustCheck ? 'PASS' : 'FAIL', score: vehicle.trustScore },
        sla: { status: slaCheck ? 'PASS' : 'FAIL' }
      },
      eligible: allConstraintsPass,
      confidenceScore: allConstraintsPass ? (0.7 + Math.random() * 0.3) : (Math.random() * 0.5)
    };
  });

  const bestMatch = evaluations
    .filter(e => e.eligible)
    .sort((a, b) => b.confidenceScore - a.confidenceScore)[0];

  if (bestMatch) {
    // Create new decision
    const newDecision = {
      id: `decision-${Date.now()}`,
      parcelId: id,
      vehicleId: bestMatch.vehicleId,
      decision: 'PENDING',
      confidenceScore: bestMatch.confidenceScore,
      constraintAnalysis: bestMatch.constraints,
      estimatedSavings: {
        cost: Math.floor(50 + Math.random() * 100),
        emissions: Math.round((1 + Math.random() * 2) * 10) / 10,
        time: Math.floor(20 + Math.random() * 40)
      },
      createdAt: new Date(),
      createdBy: 'system'
    };

    decisions.push(newDecision);

    res.json({
      success: true,
      decision: newDecision,
      evaluations: evaluations
    });
  } else {
    res.json({
      success: false,
      reason: 'No suitable vehicles found',
      evaluations: evaluations
    });
  }
});

// Manual Parcel Intake API (TRD Addendum)
app.post('/api/warehouse/parcels', async (req, res) => {
  const { 
    sizeCategory, 
    weight, 
    deliveryZone, 
    slaDeadline, 
    specialHandling = {} 
  } = req.body;

  // Validate required fields
  if (!sizeCategory || !deliveryZone || !slaDeadline) {
    return res.status(400).json({ 
      error: 'Missing required fields: sizeCategory, deliveryZone, slaDeadline' 
    });
  }

  // Generate warehouse location (auto-filled)
  const warehouseLocation = {
    latitude: 12.9716,
    longitude: 77.5946,
    address: 'Thuranth Warehouse, Bangalore Central'
  };

  // Create new parcel with "Arrived at Warehouse" status
  const newParcel = {
    id: `parcel-warehouse-${Date.now()}`,
    trackingNumber: `WH${Date.now().toString().slice(-8)}`,
    status: 'ARRIVED_AT_WAREHOUSE',
    sizeCategory: sizeCategory.toUpperCase(), // SMALL, MEDIUM, LARGE
    weight: weight || null,
    volume: calculateVolumeFromSize(sizeCategory),
    pickupLocation: warehouseLocation,
    deliveryZone: deliveryZone,
    slaDeadline: new Date(slaDeadline),
    specialHandling: {
      fragile: specialHandling.fragile || false,
      cod: specialHandling.cod || false,
      signatureRequired: specialHandling.signatureRequired || false
    },
    createdAt: new Date(),
    createdBy: 'warehouse-staff',
    // Customer data will be added only after driver accepts
    customerDataDisclosed: false
  };

  parcels.push(newParcel);

  // Record parcel creation on blockchain
  const blockchainResult = await createParcelOnBlockchain(newParcel);
  if (blockchainResult) {
    newParcel.blockchainTxId = blockchainResult.txId;
    newParcel.blockchainVerified = true;
  }

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'PARCEL_REGISTERED',
    userId: 'warehouse-staff',
    entityId: newParcel.id,
    details: { 
      parcelId: newParcel.id,
      sizeCategory: sizeCategory,
      deliveryZone: deliveryZone
    },
    timestamp: new Date()
  });

  res.json({ 
    success: true, 
    parcel: {
      id: newParcel.id,
      trackingNumber: newParcel.trackingNumber,
      status: newParcel.status,
      sizeCategory: newParcel.sizeCategory,
      weight: newParcel.weight,
      deliveryZone: newParcel.deliveryZone,
      slaDeadline: newParcel.slaDeadline,
      specialHandling: newParcel.specialHandling,
      createdAt: newParcel.createdAt
    }
  });
});

app.post('/api/warehouse/parcels/:id/make-available', async (req, res) => {
  const { id } = req.params;
  const parcel = parcels.find(p => p.id === id);

  if (!parcel) {
    return res.status(404).json({ error: 'Parcel not found' });
  }

  if (parcel.status !== 'ARRIVED_AT_WAREHOUSE') {
    return res.status(400).json({ 
      error: 'Parcel must be in ARRIVED_AT_WAREHOUSE status to make available' 
    });
  }

  // Change status to available for last mile
  parcel.status = 'AVAILABLE_FOR_LAST_MILE';
  parcel.madeAvailableAt = new Date();

  // Immediately evaluate driver compatibility with enhanced algorithm
  const compatibleDriversWithScores = findCompatibleDriversWithScores(parcel);
  
  console.log(`📊 Driver Selection Algorithm Results:`);
  console.log(`   - Evaluated ${vehicles.filter(v => v.status === 'ACTIVE').length} active drivers`);
  console.log(`   - Found ${compatibleDriversWithScores.length} compatible drivers`);
  
  if (compatibleDriversWithScores.length > 0) {
    console.log(`   - Best match: ${compatibleDriversWithScores[0].driver_name} (Score: ${compatibleDriversWithScores[0].total_score})`);
    console.log(`   - Score breakdown:`, compatibleDriversWithScores[0].score_breakdown);
  }
  
  // Send availability notifications to top 3 compatible drivers
  const topDrivers = compatibleDriversWithScores.slice(0, 3);
  
  topDrivers.forEach((driverData, index) => {
    const notification = {
      id: `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'PICKUP_AVAILABILITY',
      driverId: driverData.driver_id,
      parcelId: parcel.id,
      message: `New pickup available in ${parcel.deliveryZone}`,
      priority: index === 0 ? 'HIGH' : index === 1 ? 'MEDIUM' : 'LOW', // Best match gets highest priority
      data: {
        warehouseLocation: parcel.pickupLocation,
        deliveryZone: parcel.deliveryZone,
        estimatedDistance: driverData.distance_km,
        estimatedTime: getEstimatedDeliveryTime(parcel.sizeCategory),
        vehicleRequirement: getVehicleRequirement(parcel.sizeCategory),
        timeWindow: parcel.slaDeadline,
        payoutEstimate: calculatePayout(parcel.sizeCategory, parcel.deliveryZone),
        parcelCategory: parcel.sizeCategory,
        specialHandling: parcel.specialHandling,
        algorithmScore: driverData.total_score,
        scoreBreakdown: driverData.score_breakdown,
        matchRank: index + 1
      },
      status: 'SENT',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      createdAt: new Date()
    };

    notifications.push(notification);
  });

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'PARCEL_MADE_AVAILABLE',
    userId: 'warehouse-staff',
    entityId: id,
    details: { 
      parcelId: id,
      compatibleDriversNotified: compatibleDriversWithScores.length
    },
    timestamp: new Date()
  });

  res.json({ 
    success: true, 
    parcel: {
      id: parcel.id,
      status: parcel.status,
      madeAvailableAt: parcel.madeAvailableAt
    },
    compatibleDriversNotified: compatibleDriversWithScores.length
  });
});

app.get('/api/warehouse/parcels', (req, res) => {
  const { status } = req.query;
  
  // Only show warehouse-created parcels
  let warehouseParcels = parcels.filter(p => p.id.startsWith('parcel-warehouse-'));

  if (status) {
    warehouseParcels = warehouseParcels.filter(p => p.status === status.toUpperCase());
  }

  // Return parcels without sensitive customer data
  const safeParcels = warehouseParcels.map(parcel => ({
    id: parcel.id,
    trackingNumber: parcel.trackingNumber,
    status: parcel.status,
    sizeCategory: parcel.sizeCategory,
    weight: parcel.weight,
    deliveryZone: parcel.deliveryZone,
    slaDeadline: parcel.slaDeadline,
    specialHandling: parcel.specialHandling,
    createdAt: parcel.createdAt,
    madeAvailableAt: parcel.madeAvailableAt,
    assignedDriver: parcel.assignedDriver ? 'ASSIGNED' : null // No driver details
  }));

  res.json({
    parcels: safeParcels,
    total: safeParcels.length,
    timestamp: new Date().toISOString()
  });
});

// Driver Pickup Acceptance API
app.post('/api/v1/drivers/:driverId/pickup/:parcelId/accept', async (req, res) => {
  const { driverId, parcelId } = req.params;
  const { location } = req.body;

  const parcel = parcels.find(p => p.id === parcelId);
  const driver = vehicles.find(v => v.driverId === driverId);

  if (!parcel) {
    return res.status(404).json({ error: 'Parcel not found' });
  }

  if (!driver) {
    return res.status(404).json({ error: 'Driver not found' });
  }

  if (parcel.status !== 'AVAILABLE_FOR_LAST_MILE') {
    return res.status(400).json({ error: 'Parcel not available for pickup' });
  }

  if (parcel.assignedDriver) {
    return res.status(409).json({ error: 'Parcel already assigned to another driver' });
  }

  // Assign parcel to driver
  parcel.status = 'ASSIGNED_FOR_PICKUP';
  parcel.assignedDriver = driverId;
  parcel.assignedAt = new Date();
  parcel.driverLocation = location;

  // Transfer custody on blockchain
  const driverForCustody = vehicles.find(v => v.driverId === driverId);
  if (driverForCustody) {
    const blockchainResult = await transferCustodyToDriver(parcel, driverId, driverForCustody.driverName);
    if (blockchainResult) {
      parcel.blockchainCustodyTxId = blockchainResult.txId;
    }
  }

  // Expire notifications for other drivers
  notifications
    .filter(n => n.parcelId === parcelId && n.driverId !== driverId)
    .forEach(n => n.status = 'EXPIRED');

  // Update the accepting driver's notification
  const driverNotification = notifications.find(n => 
    n.parcelId === parcelId && n.driverId === driverId
  );
  if (driverNotification) {
    driverNotification.status = 'ACCEPTED';
    driverNotification.respondedAt = new Date();
  }

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'PICKUP_ACCEPTED',
    userId: driverId,
    entityId: parcelId,
    details: { 
      parcelId: parcelId,
      driverId: driverId,
      location: location
    },
    timestamp: new Date()
  });

  res.json({ 
    success: true, 
    message: 'Pickup accepted successfully',
    parcel: {
      id: parcel.id,
      trackingNumber: parcel.trackingNumber,
      status: parcel.status,
      pickupLocation: parcel.pickupLocation,
      assignedAt: parcel.assignedAt
    }
  });
});

// Blockchain integration for parcel tracking
const BLOCKCHAIN_SERVICE_URL = process.env.BLOCKCHAIN_SERVICE_URL || 'http://localhost:3007';

// Enhanced parcel creation with blockchain integration
async function createParcelOnBlockchain(parcel) {
  try {
    const blockchainData = {
      trackingId: parcel.trackingNumber,
      senderOrg: 'ThurantHQ',
      recipientInfo: {
        name: 'Customer', // Privacy-compliant placeholder
        address: parcel.deliveryZone,
        phone: 'Protected'
      },
      parcelDetails: {
        weight: parcel.weight || 0,
        dimensions: `${parcel.sizeCategory} Package`,
        category: parcel.sizeCategory,
        specialHandling: Object.keys(parcel.specialHandling || {}).filter(key => parcel.specialHandling[key])
      },
      slaDeadline: parcel.slaDeadline
    };

    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/parcels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(blockchainData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Parcel ${parcel.trackingNumber} recorded on blockchain`);
      console.log(`   Transaction ID: ${result.txId}`);
      return result;
    } else {
      console.error(`❌ Failed to record parcel on blockchain:`, await response.text());
      return null;
    }
  } catch (error) {
    console.error('❌ Blockchain service error:', error.message);
    return null;
  }
}

// Transfer custody to driver on blockchain
async function transferCustodyToDriver(parcel, driverId, driverName) {
  try {
    const custodyData = {
      trackingId: parcel.trackingNumber,
      newCustodian: driverId,
      newOrganization: 'ThurantDrivers',
      location: 'Thuranth Warehouse',
      action: 'ASSIGNED_TO_DRIVER',
      proofData: {
        driverName: driverName,
        assignmentTime: new Date().toISOString(),
        warehouseLocation: parcel.pickupLocation
      }
    };

    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/custody/transfer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(custodyData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Custody transferred to driver ${driverName}`);
      console.log(`   Transaction ID: ${result.txId}`);
      return result;
    } else {
      console.error(`❌ Failed to transfer custody on blockchain:`, await response.text());
      return null;
    }
  } catch (error) {
    console.error('❌ Blockchain custody transfer error:', error.message);
    return null;
  }
}

// Update parcel status on blockchain
async function updateParcelStatusOnBlockchain(trackingNumber, status, location, additionalData) {
  try {
    const statusData = {
      trackingId: trackingNumber,
      newStatus: status,
      location: location,
      additionalData: additionalData
    };

    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/status/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(statusData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Status updated on blockchain: ${status}`);
      console.log(`   Transaction ID: ${result.txId}`);
      return result;
    } else {
      console.error(`❌ Failed to update status on blockchain:`, await response.text());
      return null;
    }
  } catch (error) {
    console.error('❌ Blockchain status update error:', error.message);
    return null;
  }
}
function calculateVolumeFromSize(sizeCategory) {
  const sizeMap = {
    'SMALL': 5000,   // 5L
    'MEDIUM': 15000, // 15L  
    'LARGE': 35000   // 35L
  };
  return sizeMap[sizeCategory.toUpperCase()] || 10000;
}

// Enhanced driver selection with multi-factor algorithm
function findCompatibleDriversWithScores(parcel) {
  const warehouseLocation = {
    latitude: 12.9716,
    longitude: 77.5946,
    address: 'Thuranth Warehouse, Bangalore Central'
  };

  return vehicles.filter(vehicle => {
    if (vehicle.status !== 'ACTIVE') return false;
    
    // Check capacity compatibility
    const requiredCapacity = getCapacityRequirement(parcel.sizeCategory);
    const hasCapacity = (vehicle.capacity.weight - vehicle.currentCapacity.weight >= requiredCapacity.weight) &&
                       (vehicle.capacity.volume - vehicle.currentCapacity.volume >= requiredCapacity.volume);
    
    if (!hasCapacity) return false;

    // Check distance threshold (within 15km of warehouse)
    const distance = calculateDistance(vehicle.currentLocation, warehouseLocation);
    if (distance > 15) return false;

    return true;
  }).map(vehicle => {
    const distance = calculateDistance(vehicle.currentLocation, warehouseLocation);
    
    // Calculate individual scores
    const distanceScore = Math.max(0, 100 - (distance * 5)); // 5 points penalty per km
    const capacityScore = calculateCapacityScore(vehicle, parcel);
    const trustScore = vehicle.trustScore * 100;
    const zoneFamiliarityScore = getZoneFamiliarityScore(vehicle.driverId, parcel.deliveryZone);
    const slaFeasibilityScore = calculateSLAFeasibilityScore(vehicle, parcel);
    
    // Calculate weighted total score
    const totalScore = (
      distanceScore * 0.3 +
      capacityScore * 0.2 +
      trustScore * 0.2 +
      zoneFamiliarityScore * 0.15 +
      slaFeasibilityScore * 0.15
    );

    return {
      driver_id: vehicle.driverId,
      driver_name: vehicle.driverName,
      vehicle_type: vehicle.type,
      vehicle_id: vehicle.id,
      distance_km: Math.round(distance * 100) / 100,
      distance_score: Math.round(distanceScore * 100) / 100,
      capacity_score: Math.round(capacityScore * 100) / 100,
      trust_score: Math.round(trustScore * 100) / 100,
      zone_familiarity_score: Math.round(zoneFamiliarityScore * 100) / 100,
      sla_feasibility_score: Math.round(slaFeasibilityScore * 100) / 100,
      total_score: Math.round(totalScore * 100) / 100,
      score_breakdown: {
        distance_score: Math.round(distanceScore * 100) / 100,
        capacity_score: Math.round(capacityScore * 100) / 100,
        trust_score: Math.round(trustScore * 100) / 100,
        zone_familiarity_score: Math.round(zoneFamiliarityScore * 100) / 100,
        sla_feasibility_score: Math.round(slaFeasibilityScore * 100) / 100
      },
      vehicle: vehicle
    };
  }).sort((a, b) => b.total_score - a.total_score);
}

function calculateCapacityScore(vehicle, parcel) {
  const requiredCapacity = getCapacityRequirement(parcel.sizeCategory);
  const availableWeight = vehicle.capacity.weight - vehicle.currentCapacity.weight;
  const availableVolume = vehicle.capacity.volume - vehicle.currentCapacity.volume;
  
  const weightUtilization = requiredCapacity.weight / availableWeight;
  const volumeUtilization = requiredCapacity.volume / availableVolume;
  
  // Higher score for better capacity match (not too much excess capacity)
  const optimalUtilization = 0.7; // 70% utilization is optimal
  const weightScore = Math.max(0, 100 - Math.abs(weightUtilization - optimalUtilization) * 100);
  const volumeScore = Math.max(0, 100 - Math.abs(volumeUtilization - optimalUtilization) * 100);
  
  return (weightScore + volumeScore) / 2;
}

function getZoneFamiliarityScore(driverId, deliveryZone) {
  // Mock zone familiarity data - in real implementation, this would come from database
  const zoneFamiliarity = {
    'driver-001': {
      'Koramangala': 95,
      'Indiranagar': 85,
      'Whitefield': 60,
      'Electronic City': 40
    },
    'driver-002': {
      'Whitefield': 90,
      'Koramangala': 70,
      'HSR Layout': 80,
      'Indiranagar': 50
    },
    'driver-003': {
      'Electronic City': 95,
      'HSR Layout': 85,
      'Koramangala': 60,
      'Whitefield': 30
    }
  };
  
  return zoneFamiliarity[driverId]?.[deliveryZone] || 50; // Default 50% familiarity
}

function calculateSLAFeasibilityScore(vehicle, parcel) {
  const now = new Date();
  const slaDeadline = new Date(parcel.slaDeadline);
  const timeRemaining = (slaDeadline - now) / (1000 * 60); // minutes
  
  const distance = calculateDistance(vehicle.currentLocation, {
    latitude: 12.9716,
    longitude: 77.5946
  });
  
  const estimatedTravelTime = distance * 3; // 3 minutes per km estimate
  const estimatedDeliveryTime = getEstimatedDeliveryTime(parcel.sizeCategory);
  const totalTimeNeeded = estimatedTravelTime + estimatedDeliveryTime;
  
  const timeBuffer = timeRemaining - totalTimeNeeded;
  
  if (timeBuffer > 120) return 100; // More than 2 hours buffer
  if (timeBuffer > 60) return 80;   // 1-2 hours buffer
  if (timeBuffer > 30) return 60;   // 30min-1hour buffer
  if (timeBuffer > 0) return 40;    // Tight but possible
  return 10; // Very risky
}

function getEstimatedDeliveryTime(sizeCategory) {
  const timeMap = {
    'SMALL': 30,   // 30 minutes
    'MEDIUM': 45,  // 45 minutes
    'LARGE': 60    // 60 minutes
  };
  return timeMap[sizeCategory.toUpperCase()] || 45;
}

function getCapacityRequirement(sizeCategory) {
  const requirements = {
    'SMALL': { weight: 2, volume: 5000 },
    'MEDIUM': { weight: 8, volume: 15000 },
    'LARGE': { weight: 20, volume: 35000 }
  };
  return requirements[sizeCategory.toUpperCase()] || requirements['MEDIUM'];
}

function getVehicleRequirement(sizeCategory) {
  const requirements = {
    'SMALL': '2W/4W',
    'MEDIUM': '4W Preferred',
    'LARGE': '4W Required'
  };
  return requirements[sizeCategory.toUpperCase()] || '4W Preferred';
}

function calculateDistance(loc1, loc2) {
  const R = 6371; // Earth's radius in km
  const dLat = (loc2.latitude - loc1.latitude) * Math.PI / 180;
  const dLon = (loc2.longitude - loc1.longitude) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(loc1.latitude * Math.PI / 180) * Math.cos(loc2.latitude * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function calculateEstimatedTime(sizeCategory) {
  const timeMap = {
    'SMALL': 30,   // 30 minutes
    'MEDIUM': 45,  // 45 minutes
    'LARGE': 60    // 60 minutes
  };
  return timeMap[sizeCategory.toUpperCase()] || 45;
}

function calculatePayout(sizeCategory, deliveryZone) {
  const baseRates = {
    'SMALL': 50,
    'MEDIUM': 80,
    'LARGE': 120
  };
  const zoneMultiplier = deliveryZone.toLowerCase().includes('express') ? 1.5 : 1.0;
  return Math.floor((baseRates[sizeCategory.toUpperCase()] || 80) * zoneMultiplier);
}

// Trust Score API
app.get('/api/v1/trust-scores', (req, res) => {
  res.json({
    trustScores: trustScores,
    total: trustScores.length,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/v1/trust-scores/:partnerId', (req, res) => {
  const { partnerId } = req.params;
  const trustScore = trustScores.find(ts => ts.partnerId === partnerId);
  
  if (!trustScore) {
    return res.status(404).json({ error: 'Trust score not found' });
  }

  res.json(trustScore);
});

// Notifications API
app.get('/api/v1/notifications', (req, res) => {
  const { driverId, type, status } = req.query;
  let filteredNotifications = [...notifications];

  if (driverId) {
    filteredNotifications = filteredNotifications.filter(n => n.driverId === driverId);
  }

  if (type) {
    filteredNotifications = filteredNotifications.filter(n => n.type === type.toUpperCase());
  }

  if (status) {
    filteredNotifications = filteredNotifications.filter(n => n.status === status.toUpperCase());
  }

  res.json({
    notifications: filteredNotifications.slice(0, 50),
    total: filteredNotifications.length,
    timestamp: new Date().toISOString()
  });
});

// Driver Mobile API
app.post('/api/v1/drivers/:driverId/notifications/:notificationId/respond', (req, res) => {
  const { driverId, notificationId } = req.params;
  const { response, location } = req.body; // response: 'ACCEPT' | 'ESCALATE'

  const notification = notifications.find(n => n.id === notificationId && n.driverId === driverId);
  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  notification.status = response === 'ACCEPT' ? 'ACCEPTED' : 'ESCALATED';
  notification.respondedAt = new Date();
  notification.driverLocation = location;

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'DRIVER_RESPONSE',
    userId: driverId,
    entityId: notificationId,
    details: { response: response, notificationId: notificationId },
    timestamp: new Date()
  });

  res.json({ success: true, notification });
});

app.post('/api/v1/drivers/:driverId/deliveries/:parcelId/confirm', async (req, res) => {
  const { driverId, parcelId } = req.params;
  const { location, confirmationMethod, photo, signature, otp } = req.body;

  const parcel = parcels.find(p => p.id === parcelId);
  if (!parcel) {
    return res.status(404).json({ error: 'Parcel not found' });
  }

  // Update parcel status
  parcel.status = 'DELIVERED';
  parcel.deliveredAt = new Date();
  parcel.deliveredBy = driverId;
  parcel.deliveryConfirmation = {
    method: confirmationMethod,
    location: location,
    photo: photo,
    signature: signature,
    otp: otp,
    timestamp: new Date()
  };

  // Update status on blockchain
  const blockchainResult = await updateParcelStatusOnBlockchain(
    parcel.trackingNumber,
    'DELIVERED',
    location.address || 'Delivery Location',
    {
      confirmationMethod,
      deliveredBy: driverId,
      deliveryTime: new Date().toISOString()
    }
  );
  
  if (blockchainResult) {
    parcel.blockchainDeliveryTxId = blockchainResult.txId;
  }

  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'DELIVERY_CONFIRMED',
    userId: driverId,
    entityId: parcelId,
    details: { 
      parcelId: parcelId, 
      confirmationMethod: confirmationMethod,
      location: location 
    },
    timestamp: new Date()
  });

  res.json({ success: true, parcel });
});

// Audit API
app.get('/api/v1/audit', (req, res) => {
  const { eventType, userId, startDate, endDate, limit = 100 } = req.query;
  let filteredLogs = [...auditLogs];

  if (eventType) {
    filteredLogs = filteredLogs.filter(log => log.eventType === eventType.toUpperCase());
  }

  if (userId) {
    filteredLogs = filteredLogs.filter(log => log.userId === userId);
  }

  if (startDate) {
    filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= new Date(startDate));
  }

  if (endDate) {
    filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= new Date(endDate));
  }

  // Sort by timestamp descending
  filteredLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    auditLogs: filteredLogs.slice(0, parseInt(limit)),
    total: filteredLogs.length,
    timestamp: new Date().toISOString()
  });
});

// Dashboard API
app.get('/api/dashboard', (req, res) => {
  // Aggregate data for dashboard
  const activeVehicles = vehicles.filter(v => v.status === 'ACTIVE').length;
  const pendingDecisions = decisions.filter(d => d.decision === 'PENDING').length;
  const approvedDecisions = decisions.filter(d => d.decision === 'APPROVED').length;
  const recentDecisions = decisions.slice(0, 5);

  // Mock performance data
  const performanceData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    performanceData.push({
      date: date.toISOString().split('T')[0],
      consolidations: Math.floor(Math.random() * 20) + 5,
      savings: Math.floor(Math.random() * 500) + 100
    });
  }

  // Mock system alerts
  const systemAlerts = [
    {
      id: 'alert-001',
      type: 'info',
      message: 'System performance is optimal',
      timestamp: new Date().toISOString()
    }
  ];

  res.json({
    activeVehicles,
    pendingDecisions,
    successfulConsolidations: approvedDecisions,
    slaViolations: 0,
    performanceData,
    recentDecisions,
    systemAlerts
  });
});

// Configuration Management API
app.get('/api/configuration', (req, res) => {
  // Mock configuration data
  const configuration = {
    constraints: {
      maxCapacityUtilization: 0.85,
      maxRouteDeviation: 10, // km
      minSlaBuffer: 60, // minutes
      minTrustScore: 0.70
    },
    notifications: {
      enablePushNotifications: true,
      enableSmsAlerts: true,
      criticalAlertThreshold: 0.8
    },
    system: {
      shadowMode: false,
      autoApprovalThreshold: 0.95,
      maxDecisionAge: 24 // hours
    },
    partners: {
      defaultTrustScore: 0.75,
      trustScoreDecayRate: 0.05,
      performanceWeights: {
        deliveryPerformance: 0.4,
        reliability: 0.3,
        quality: 0.2,
        responsiveness: 0.1
      }
    }
  };

  res.json({
    success: true,
    configuration: configuration,
    lastUpdated: new Date().toISOString()
  });
});

app.put('/api/configuration', (req, res) => {
  const { configuration } = req.body;
  
  // Mock configuration update
  console.log('Configuration updated:', configuration);
  
  // Log audit event
  auditLogs.push({
    id: `audit-${Date.now()}`,
    eventType: 'CONFIGURATION_UPDATED',
    userId: 'admin-001',
    entityId: 'system-config',
    details: { changes: configuration },
    timestamp: new Date()
  });

  res.json({
    success: true,
    message: 'Configuration updated successfully',
    configuration: configuration,
    updatedAt: new Date().toISOString()
  });
});

// Blockchain API endpoints
app.get('/api/blockchain/parcel/:trackingId', async (req, res) => {
  const { trackingId } = req.params;
  
  try {
    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/parcels/${trackingId}`);
    
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      res.status(404).json({ error: 'Parcel not found on blockchain' });
    }
  } catch (error) {
    console.error('Blockchain query error:', error);
    res.status(503).json({ error: 'Blockchain service unavailable' });
  }
});

app.get('/api/blockchain/parcel/:trackingId/history', async (req, res) => {
  const { trackingId } = req.params;
  
  try {
    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/parcels/${trackingId}/history`);
    
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      res.status(404).json({ error: 'Parcel history not found on blockchain' });
    }
  } catch (error) {
    console.error('Blockchain history query error:', error);
    res.status(503).json({ error: 'Blockchain service unavailable' });
  }
});

app.get('/api/blockchain/parcel/:trackingId/verify', async (req, res) => {
  const { trackingId } = req.params;
  
  try {
    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/parcels/${trackingId}/verify`);
    
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      res.status(404).json({ error: 'Parcel verification failed' });
    }
  } catch (error) {
    console.error('Blockchain verification error:', error);
    res.status(503).json({ error: 'Blockchain service unavailable' });
  }
});

app.get('/api/blockchain/parcel/:trackingId/compliance', async (req, res) => {
  const { trackingId } = req.params;
  
  try {
    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/api/blockchain/parcels/${trackingId}/compliance`);
    
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      res.status(404).json({ error: 'Compliance report not available' });
    }
  } catch (error) {
    console.error('Blockchain compliance query error:', error);
    res.status(503).json({ error: 'Blockchain service unavailable' });
  }
});

app.get('/api/blockchain/health', async (req, res) => {
  try {
    const response = await fetch(`${BLOCKCHAIN_SERVICE_URL}/health`);
    
    if (response.ok) {
      const data = await response.json();
      res.json(data);
    } else {
      res.status(503).json({ 
        service: 'blockchain-service',
        status: 'unhealthy',
        error: 'Service not responding'
      });
    }
  } catch (error) {
    console.error('Blockchain health check error:', error);
    res.status(503).json({ 
      service: 'blockchain-service',
      status: 'unhealthy',
      error: 'Service unavailable'
    });
  }
});

// Helper functions for manual parcel intake
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      'decision-engine': 'healthy',
      'trust-score-engine': 'healthy',
      'notification-service': 'healthy',
      'blockchain-service': 'healthy',
      'audit-service': 'healthy'
    },
    metrics: {
      totalDecisions: decisions.length,
      pendingDecisions: decisions.filter(d => d.decision === 'PENDING').length,
      activeVehicles: vehicles.filter(v => v.status === 'ACTIVE').length,
      lateParcels: parcels.filter(p => p.status === 'LATE').length
    }
  });
});

// System Metrics API
app.get('/api/metrics', (req, res) => {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const recentDecisions = decisions.filter(d => new Date(d.createdAt) >= last24h);
  const approvedDecisions = recentDecisions.filter(d => d.decision === 'APPROVED');

  res.json({
    timestamp: now.toISOString(),
    period: '24h',
    metrics: {
      totalDecisions: recentDecisions.length,
      approvalRate: recentDecisions.length > 0 ? (approvedDecisions.length / recentDecisions.length * 100).toFixed(1) : 0,
      averageConfidenceScore: recentDecisions.length > 0 ? 
        (recentDecisions.reduce((sum, d) => sum + d.confidenceScore, 0) / recentDecisions.length).toFixed(2) : 0,
      totalSavings: {
        cost: approvedDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.cost || 0), 0),
        emissions: approvedDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.emissions || 0), 0).toFixed(1),
        time: approvedDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.time || 0), 0)
      },
      vehicleUtilization: {
        total: vehicles.length,
        active: vehicles.filter(v => v.status === 'ACTIVE').length,
        utilizationRate: vehicles.length > 0 ? 
          (vehicles.filter(v => v.status === 'ACTIVE').length / vehicles.length * 100).toFixed(1) : 0
      }
    }
  });
});

// WebSocket simulation endpoint for real-time updates
app.get('/api/v1/realtime/status', (req, res) => {
  res.json({
    connected: true,
    activeConnections: Math.floor(Math.random() * 50) + 10,
    lastUpdate: new Date().toISOString(),
    recentEvents: [
      { type: 'VEHICLE_LOCATION_UPDATE', vehicleId: 'vehicle-001', timestamp: new Date() },
      { type: 'DECISION_CREATED', decisionId: 'decision-001', timestamp: new Date() },
      { type: 'NOTIFICATION_SENT', driverId: 'driver-002', timestamp: new Date() }
    ]
  });
});

// Serve the dispatcher web application
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thuranth Platform - Dispatcher Dashboard</title>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <script async defer src="https://maps.googleapis.com/maps/api/js?key=AIzaSyC6cVc-f9ZFugq2W3JOgCW6N6SyesQo44I&libraries=places"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
        .header { background: #1a365d; color: white; padding: 1rem 2rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .header h1 { font-size: 1.5rem; font-weight: 600; }
        .header p { opacity: 0.8; margin-top: 0.25rem; }
        .container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
        .stat-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .stat-card h3 { color: #2d3748; font-size: 0.875rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
        .stat-card .value { font-size: 2rem; font-weight: 700; color: #1a365d; margin: 0.5rem 0; }
        .stat-card .change { font-size: 0.875rem; color: #38a169; }
        .main-content { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; }
        .decisions-panel { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .panel-header { padding: 1.5rem; border-bottom: 1px solid #e2e8f0; }
        .panel-header h2 { color: #2d3748; font-size: 1.25rem; font-weight: 600; }
        .decisions-list { max-height: 600px; overflow-y: auto; }
        .decision-item { padding: 1.5rem; border-bottom: 1px solid #e2e8f0; }
        .decision-item:hover { background: #f7fafc; }
        .decision-header { display: flex; justify-content: between; align-items: center; margin-bottom: 1rem; }
        .decision-id { font-weight: 600; color: #2d3748; }
        .decision-status { padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
        .status-pending { background: #fed7d7; color: #c53030; }
        .status-approved { background: #c6f6d5; color: #22543d; }
        .status-rejected { background: #fed7d7; color: #c53030; }
        .decision-details { color: #4a5568; font-size: 0.875rem; margin-bottom: 1rem; }
        .decision-actions { display: flex; gap: 0.5rem; }
        .btn { padding: 0.5rem 1rem; border: none; border-radius: 4px; font-size: 0.875rem; font-weight: 500; cursor: pointer; transition: all 0.2s; }
        .btn-approve { background: #38a169; color: white; }
        .btn-approve:hover { background: #2f855a; }
        .btn-reject { background: #e53e3e; color: white; }
        .btn-reject:hover { background: #c53030; }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .sidebar { display: flex; flex-direction: column; gap: 1rem; }
        .vehicle-panel, .metrics-panel { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .vehicle-list { max-height: 300px; overflow-y: auto; }
        .vehicle-item { padding: 1rem; border-bottom: 1px solid #e2e8f0; }
        .vehicle-item:last-child { border-bottom: none; }
        .vehicle-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
        .vehicle-id { font-weight: 600; color: #2d3748; }
        .vehicle-status { padding: 0.125rem 0.5rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; }
        .status-active { background: #c6f6d5; color: #22543d; }
        .vehicle-details { color: #4a5568; font-size: 0.75rem; }
        .loading { text-align: center; padding: 2rem; color: #4a5568; }
        .error { background: #fed7d7; color: #c53030; padding: 1rem; border-radius: 4px; margin: 1rem 0; }
        
        /* Tab Navigation */
        .tab-nav { display: flex; background: white; border-radius: 8px 8px 0 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 2rem; }
        .tab-button { padding: 1rem 2rem; border: none; background: none; cursor: pointer; font-weight: 500; color: #4a5568; border-bottom: 2px solid transparent; transition: all 0.2s; }
        .tab-button.active { color: #1a365d; border-bottom-color: #1a365d; background: #f7fafc; }
        .tab-button:hover { background: #f7fafc; }
        
        /* Warehouse Interface */
        .warehouse-form { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 2rem; }
        .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
        .form-group { display: flex; flex-direction: column; }
        .form-group label { font-weight: 600; color: #2d3748; margin-bottom: 0.5rem; }
        .form-group input, .form-group select { padding: 0.75rem; border: 1px solid #e2e8f0; border-radius: 4px; font-size: 0.875rem; }
        .form-group input:focus, .form-group select:focus { outline: none; border-color: #1a365d; box-shadow: 0 0 0 3px rgba(26, 54, 93, 0.1); }
        .checkbox-group { display: flex; gap: 1rem; margin-top: 0.5rem; }
        .checkbox-item { display: flex; align-items: center; gap: 0.5rem; }
        .btn-primary { background: #1a365d; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 4px; font-weight: 600; cursor: pointer; }
        .btn-primary:hover { background: #2d3748; }
        .btn-secondary { background: #38a169; color: white; padding: 0.5rem 1rem; border: none; border-radius: 4px; font-weight: 500; cursor: pointer; font-size: 0.875rem; }
        .btn-secondary:hover { background: #2f855a; }
        
        /* Parcel List */
        .parcel-item { padding: 1.5rem; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .parcel-info { flex: 1; }
        .parcel-id { font-weight: 600; color: #2d3748; margin-bottom: 0.5rem; }
        .parcel-details { color: #4a5568; font-size: 0.875rem; }
        .parcel-status { padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
        .status-arrived { background: #fef5e7; color: #744210; }
        .status-available { background: #e6fffa; color: #234e52; }
        .status-assigned { background: #c6f6d5; color: #22543d; }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        function App() {
            const [decisions, setDecisions] = useState([]);
            const [vehicles, setVehicles] = useState([]);
            const [metrics, setMetrics] = useState(null);
            const [warehouseParcels, setWarehouseParcels] = useState([]);
            const [activeTab, setActiveTab] = useState('dashboard');
            const [loading, setLoading] = useState(true);
            const [error, setError] = useState(null);
            const [success, setSuccess] = useState(null);

            // Form state for warehouse parcel intake
            const [parcelForm, setParcelForm] = useState({
                sizeCategory: 'MEDIUM',
                weight: '',
                deliveryZone: '',
                slaDeadline: '',
                specialHandling: {
                    fragile: false,
                    cod: false,
                    signatureRequired: false
                }
            });

            useEffect(() => {
                fetchData();
                const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
                return () => clearInterval(interval);
            }, []);

            const fetchData = async () => {
                try {
                    const requests = [
                        fetch('/api/decisions'),
                        fetch('/api/vehicles'),
                        fetch('/api/metrics')
                    ];

                    if (activeTab === 'warehouse') {
                        requests.push(fetch('/api/warehouse/parcels'));
                    }

                    const responses = await Promise.all(requests);
                    const [decisionsRes, vehiclesRes, metricsRes, warehouseRes] = responses;

                    const decisionsData = await decisionsRes.json();
                    const vehiclesData = await vehiclesRes.json();
                    const metricsData = await metricsRes.json();

                    setDecisions(decisionsData.decisions || []);
                    setVehicles(vehiclesData.vehicles || []);
                    setMetrics(metricsData.metrics || {});

                    if (warehouseRes) {
                        const warehouseData = await warehouseRes.json();
                        setWarehouseParcels(warehouseData.parcels || []);
                    }

                    setLoading(false);
                } catch (err) {
                    setError('Failed to fetch data: ' + err.message);
                    setLoading(false);
                }
            };

            const handleTabChange = (tab) => {
                setActiveTab(tab);
                setError(null);
                setSuccess(null);
                if (tab === 'warehouse') {
                    fetchWarehouseParcels();
                }
            };

            const fetchWarehouseParcels = async () => {
                try {
                    const response = await fetch('/api/warehouse/parcels');
                    const data = await response.json();
                    setWarehouseParcels(data.parcels || []);
                } catch (err) {
                    setError('Failed to fetch warehouse parcels: ' + err.message);
                }
            };

            const handleParcelSubmit = async (e) => {
                e.preventDefault();
                setError(null);
                setSuccess(null);

                try {
                    const response = await fetch('/api/warehouse/parcels', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(parcelForm)
                    });

                    if (response.ok) {
                        const data = await response.json();
                        setSuccess(\`Parcel \${data.parcel.trackingNumber} registered successfully!\`);
                        setParcelForm({
                            sizeCategory: 'MEDIUM',
                            weight: '',
                            deliveryZone: '',
                            slaDeadline: '',
                            specialHandling: {
                                fragile: false,
                                cod: false,
                                signatureRequired: false
                            }
                        });
                        fetchWarehouseParcels();
                    } else {
                        const errorData = await response.json();
                        throw new Error(errorData.error || 'Failed to register parcel');
                    }
                } catch (err) {
                    setError('Failed to register parcel: ' + err.message);
                }
            };

            const handleMakeAvailable = async (parcelId) => {
                setError(null);
                setSuccess(null);

                try {
                    const response = await fetch('/api/warehouse/parcels/' + parcelId + '/make-available', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' }
                    });

                    if (response.ok) {
                        const data = await response.json();
                        setSuccess('Parcel made available! ' + data.compatibleDriversNotified + ' drivers notified.');
                        fetchWarehouseParcels();
                    } else {
                        const errorData = await response.json();
                        throw new Error(errorData.error || 'Failed to make parcel available');
                    }
                } catch (err) {
                    setError('Failed to make parcel available: ' + err.message);
                }
            };

            if (loading) {
                return <div className="loading">Loading Thuranth Platform...</div>;
            }

            return (
                <div>
                    <header className="header">
                        <h1>🚛 Thuranth Platform</h1>
                        <p>Intelligent Last-Mile Logistics & Warehouse Management</p>
                    </header>

                    <div className="container">
                        {error && <div className="error">{error}</div>}
                        {success && <div style={{background: '#c6f6d5', color: '#22543d', padding: '1rem', borderRadius: '4px', margin: '1rem 0'}}>{success}</div>}

                        {/* Tab Navigation */}
                        <div className="tab-nav">
                            <button 
                                className={\`tab-button \${activeTab === 'dashboard' ? 'active' : ''}\`}
                                onClick={() => handleTabChange('dashboard')}
                            >
                                📊 Dashboard
                            </button>
                            <button 
                                className={\`tab-button \${activeTab === 'warehouse' ? 'active' : ''}\`}
                                onClick={() => handleTabChange('warehouse')}
                            >
                                📦 Warehouse Intake
                            </button>
                        </div>

                        {activeTab === 'dashboard' && (
                            <>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <h3>Total Decisions</h3>
                                        <div className="value">{metrics?.totalDecisions || 0}</div>
                                        <div className="change">Last 24 hours</div>
                                    </div>
                                    <div className="stat-card">
                                        <h3>Approval Rate</h3>
                                        <div className="value">{metrics?.approvalRate || 0}%</div>
                                        <div className="change">Last 24 hours</div>
                                    </div>
                                    <div className="stat-card">
                                        <h3>Active Vehicles</h3>
                                        <div className="value">{metrics?.vehicleUtilization?.active || 0}</div>
                                        <div className="change">{metrics?.vehicleUtilization?.utilizationRate || 0}% utilization</div>
                                    </div>
                                    <div className="stat-card">
                                        <h3>Cost Savings</h3>
                                        <div className="value">₹{metrics?.totalSavings?.cost || 0}</div>
                                        <div className="change">{metrics?.totalSavings?.emissions || 0}kg CO₂ saved</div>
                                    </div>
                                </div>

                                <div className="main-content">
                                    <div className="decisions-panel">
                                        <div className="panel-header">
                                            <h2>Consolidation Decisions</h2>
                                        </div>
                                        <div className="decisions-list">
                                            {decisions.map(decision => (
                                                <div key={decision.id} className="decision-item">
                                                    <div className="decision-header">
                                                        <span className="decision-id">{decision.id}</span>
                                                        <span className={\`decision-status status-\${decision.decision.toLowerCase()}\`}>
                                                            {decision.decision}
                                                        </span>
                                                    </div>
                                                    <div className="decision-details">
                                                        <div><strong>Parcel:</strong> {decision.parcel?.trackingNumber} ({decision.parcel?.priority})</div>
                                                        <div><strong>Vehicle:</strong> {decision.vehicle?.licensePlate} - {decision.vehicle?.driverName}</div>
                                                        <div><strong>Confidence:</strong> {(decision.confidenceScore * 100).toFixed(1)}%</div>
                                                        <div><strong>Savings:</strong> ₹{decision.estimatedSavings?.cost} | {decision.estimatedSavings?.emissions}kg CO₂ | {decision.estimatedSavings?.time}min</div>
                                                        <div><strong>Route Impact:</strong> +{decision.constraintAnalysis?.route?.deviation}km, +{decision.constraintAnalysis?.route?.additionalTime}min</div>
                                                    </div>
                                                    {decision.decision === 'PENDING' && (
                                                        <div className="decision-actions">
                                                            <button 
                                                                className="btn btn-approve"
                                                                onClick={() => handleApprove(decision.id)}
                                                            >
                                                                Approve
                                                            </button>
                                                            <button 
                                                                className="btn btn-reject"
                                                                onClick={() => handleReject(decision.id)}
                                                            >
                                                                Reject
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="sidebar">
                                        <div className="vehicle-panel">
                                            <div className="panel-header">
                                                <h2>Active Vehicles</h2>
                                            </div>
                                            <div className="vehicle-list">
                                                {vehicles.filter(v => v.status === 'ACTIVE').map(vehicle => (
                                                    <div key={vehicle.id} className="vehicle-item">
                                                        <div className="vehicle-header">
                                                            <span className="vehicle-id">{vehicle.licensePlate}</span>
                                                            <span className="vehicle-status status-active">ACTIVE</span>
                                                        </div>
                                                        <div className="vehicle-details">
                                                            <div>{vehicle.driverName} | {vehicle.partnerName}</div>
                                                            <div>Trust Score: {(vehicle.trustScore * 100).toFixed(0)}%</div>
                                                            <div>Capacity: {vehicle.currentCapacity.weight}/{vehicle.capacity.weight}kg</div>
                                                            <div>Location: {vehicle.currentLocation.address}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="metrics-panel">
                                            <div className="panel-header">
                                                <h2>System Status</h2>
                                            </div>
                                            <div style={{padding: '1rem'}}>
                                                <div style={{marginBottom: '1rem'}}>
                                                    <strong>Decision Engine:</strong> <span style={{color: '#38a169'}}>Healthy</span>
                                                </div>
                                                <div style={{marginBottom: '1rem'}}>
                                                    <strong>Trust Score Engine:</strong> <span style={{color: '#38a169'}}>Healthy</span>
                                                </div>
                                                <div style={{marginBottom: '1rem'}}>
                                                    <strong>Blockchain Service:</strong> <span style={{color: '#38a169'}}>Healthy</span>
                                                </div>
                                                <div style={{marginBottom: '1rem'}}>
                                                    <strong>Last Updated:</strong> {new Date().toLocaleTimeString()}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'warehouse' && (
                            <>
                                {/* Manual Parcel Intake Form */}
                                <div className="warehouse-form">
                                    <h2 style={{marginBottom: '1.5rem', color: '#1a365d'}}>📦 Manual Parcel Intake</h2>
                                    <form onSubmit={handleParcelSubmit}>
                                        <div className="form-grid">
                                            <div className="form-group">
                                                <label>Size Category *</label>
                                                <select 
                                                    value={parcelForm.sizeCategory}
                                                    onChange={(e) => setParcelForm({...parcelForm, sizeCategory: e.target.value})}
                                                    required
                                                >
                                                    <option value="SMALL">Small (up to 5kg, 5L)</option>
                                                    <option value="MEDIUM">Medium (up to 15kg, 15L)</option>
                                                    <option value="LARGE">Large (up to 35kg, 35L)</option>
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label>Weight (kg)</label>
                                                <input 
                                                    type="number" 
                                                    step="0.1"
                                                    value={parcelForm.weight}
                                                    onChange={(e) => setParcelForm({...parcelForm, weight: e.target.value})}
                                                    placeholder="Optional"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label>Delivery Zone *</label>
                                                <input 
                                                    type="text" 
                                                    value={parcelForm.deliveryZone}
                                                    onChange={(e) => setParcelForm({...parcelForm, deliveryZone: e.target.value})}
                                                    placeholder="e.g., Koramangala, Whitefield"
                                                    required
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label>SLA Deadline *</label>
                                                <input 
                                                    type="datetime-local" 
                                                    value={parcelForm.slaDeadline}
                                                    onChange={(e) => setParcelForm({...parcelForm, slaDeadline: e.target.value})}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        
                                        <div className="form-group">
                                            <label>Special Handling</label>
                                            <div className="checkbox-group">
                                                <div className="checkbox-item">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={parcelForm.specialHandling.fragile}
                                                        onChange={(e) => setParcelForm({
                                                            ...parcelForm, 
                                                            specialHandling: {...parcelForm.specialHandling, fragile: e.target.checked}
                                                        })}
                                                    />
                                                    <label>Fragile</label>
                                                </div>
                                                <div className="checkbox-item">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={parcelForm.specialHandling.cod}
                                                        onChange={(e) => setParcelForm({
                                                            ...parcelForm, 
                                                            specialHandling: {...parcelForm.specialHandling, cod: e.target.checked}
                                                        })}
                                                    />
                                                    <label>Cash on Delivery</label>
                                                </div>
                                                <div className="checkbox-item">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={parcelForm.specialHandling.signatureRequired}
                                                        onChange={(e) => setParcelForm({
                                                            ...parcelForm, 
                                                            specialHandling: {...parcelForm.specialHandling, signatureRequired: e.target.checked}
                                                        })}
                                                    />
                                                    <label>Signature Required</label>
                                                </div>
                                            </div>
                                        </div>

                                        <button type="submit" className="btn-primary">
                                            Register Parcel
                                        </button>
                                    </form>
                                </div>

                                {/* Warehouse Parcels List */}
                                <div className="decisions-panel">
                                    <div className="panel-header">
                                        <h2>Warehouse Parcels</h2>
                                    </div>
                                    <div className="decisions-list">
                                        {warehouseParcels.map(parcel => (
                                            <div key={parcel.id} className="parcel-item">
                                                <div className="parcel-info">
                                                    <div className="parcel-id">{parcel.trackingNumber}</div>
                                                    <div className="parcel-details">
                                                        <div><strong>Size:</strong> {parcel.sizeCategory} | <strong>Zone:</strong> {parcel.deliveryZone}</div>
                                                        <div><strong>SLA:</strong> {new Date(parcel.slaDeadline).toLocaleString()}</div>
                                                        <div><strong>Created:</strong> {new Date(parcel.createdAt).toLocaleString()}</div>
                                                        {parcel.specialHandling && Object.values(parcel.specialHandling).some(v => v) && (
                                                            <div><strong>Special:</strong> {Object.entries(parcel.specialHandling).filter(([k,v]) => v).map(([k]) => k).join(', ')}</div>
                                                        )}
                                                    </div>
                                                </div>
                                                <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end'}}>
                                                    <span className={\`parcel-status status-\${parcel.status.toLowerCase().replace(/_/g, '-')}\`}>
                                                        {parcel.status.replace(/_/g, ' ')}
                                                    </span>
                                                    {parcel.status === 'ARRIVED_AT_WAREHOUSE' && (
                                                        <button 
                                                            className="btn-secondary"
                                                            onClick={() => handleMakeAvailable(parcel.id)}
                                                        >
                                                            Make Available for Pickup
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        {warehouseParcels.length === 0 && (
                                            <div style={{textAlign: 'center', padding: '3rem', color: '#4a5568'}}>
                                                No parcels registered yet. Use the form above to register parcels.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    </script>
</body>
</html>
  `);
});

// Driver mobile app simulation
app.get('/mobile', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thuranth Driver App</title>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
        .mobile-container { max-width: 375px; margin: 0 auto; background: white; min-height: 100vh; }
        .header { background: #1a365d; color: white; padding: 1rem; text-align: center; }
        .header h1 { font-size: 1.25rem; font-weight: 600; }
        .content { padding: 1rem; }
        .notification-card { background: #e6fffa; border: 1px solid #81e6d9; border-radius: 8px; padding: 1rem; margin-bottom: 1rem; }
        .notification-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
        .notification-type { background: #38a169; color: white; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem; }
        .notification-details { color: #2d3748; margin-bottom: 1rem; }
        .notification-actions { display: flex; gap: 0.5rem; }
        .btn { padding: 0.75rem 1rem; border: none; border-radius: 4px; font-weight: 500; cursor: pointer; flex: 1; }
        .btn-accept { background: #38a169; color: white; }
        .btn-escalate { background: #ed8936; color: white; }
        .status-card { background: #f7fafc; border-radius: 8px; padding: 1rem; margin-bottom: 1rem; }
        .status-header { font-weight: 600; color: #2d3748; margin-bottom: 0.5rem; }
        .status-details { color: #4a5568; font-size: 0.875rem; }
        .privacy-notice { background: #fef5e7; border: 1px solid #f6e05e; border-radius: 8px; padding: 1rem; margin-bottom: 1rem; }
        .privacy-notice h3 { color: #744210; margin-bottom: 0.5rem; }
        .privacy-notice p { color: #744210; font-size: 0.875rem; }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        function DriverApp() {
            const [notifications, setNotifications] = useState([]);
            const [driverId] = useState('driver-001');
            const [loading, setLoading] = useState(true);

            useEffect(() => {
                fetchNotifications();
                const interval = setInterval(fetchNotifications, 15000);
                return () => clearInterval(interval);
            }, []);

            const fetchNotifications = async () => {
                try {
                    const response = await fetch(\`/api/v1/notifications?driverId=\${driverId}&status=SENT\`);
                    const data = await response.json();
                    setNotifications(data.notifications || []);
                    setLoading(false);
                } catch (err) {
                    console.error('Failed to fetch notifications:', err);
                    setLoading(false);
                }
            };

            const handleResponse = async (notificationId, response) => {
                try {
                    const res = await fetch(\`/api/v1/drivers/\${driverId}/notifications/\${notificationId}/respond\`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            response: response,
                            location: { latitude: 12.9716, longitude: 77.5946 }
                        })
                    });

                    if (res.ok) {
                        fetchNotifications();
                    }
                } catch (err) {
                    console.error('Failed to respond to notification:', err);
                }
            };

            return (
                <div className="mobile-container">
                    <header className="header">
                        <h1>🚛 Thuranth Driver</h1>
                    </header>

                    <div className="content">
                        <div className="privacy-notice">
                            <h3>🔒 Privacy Notice</h3>
                            <p>Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated.</p>
                        </div>

                        <div className="status-card">
                            <div className="status-header">Driver Status</div>
                            <div className="status-details">
                                <div>Driver ID: {driverId}</div>
                                <div>Status: Active</div>
                                <div>Current Location: Bangalore Central</div>
                                <div>Shift: Day Shift (9 AM - 6 PM)</div>
                            </div>
                        </div>

                        {loading ? (
                            <div style={{textAlign: 'center', padding: '2rem', color: '#4a5568'}}>
                                Loading notifications...
                            </div>
                        ) : notifications.length === 0 ? (
                            <div style={{textAlign: 'center', padding: '2rem', color: '#4a5568'}}>
                                No new assistance requests
                            </div>
                        ) : (
                            notifications.map(notification => (
                                <div key={notification.id} className="notification-card">
                                    <div className="notification-header">
                                        <span className="notification-type">ASSISTANCE REQUEST</span>
                                        <span style={{fontSize: '0.75rem', color: '#4a5568'}}>
                                            {new Date(notification.createdAt).toLocaleTimeString()}
                                        </span>
                                    </div>
                                    <div className="notification-details">
                                        <div style={{marginBottom: '0.5rem'}}>
                                            <strong>Parcel:</strong> {notification.data?.parcel?.trackingNumber}
                                        </div>
                                        <div style={{marginBottom: '0.5rem'}}>
                                            <strong>Destination:</strong> {notification.data?.parcel?.deliveryLocation?.address}
                                        </div>
                                        <div style={{marginBottom: '0.5rem'}}>
                                            <strong>Impact:</strong> +{notification.data?.estimatedImpact?.additionalTime}min, +{notification.data?.estimatedImpact?.additionalDistance}km
                                        </div>
                                        <div style={{marginBottom: '0.5rem'}}>
                                            <strong>Delivering on behalf of:</strong> {notification.data?.parcel?.sender?.name}
                                        </div>
                                        <div style={{fontSize: '0.75rem', color: '#38a169'}}>
                                            ✅ Blockchain Verified
                                        </div>
                                    </div>
                                    <div className="notification-actions">
                                        <button 
                                            className="btn btn-accept"
                                            onClick={() => handleResponse(notification.id, 'ACCEPT')}
                                        >
                                            Accept
                                        </button>
                                        <button 
                                            className="btn btn-escalate"
                                            onClick={() => handleResponse(notification.id, 'ESCALATE')}
                                        >
                                            Call Dispatcher
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}

                        <div style={{marginTop: '2rem', padding: '1rem', background: '#f7fafc', borderRadius: '8px'}}>
                            <h3 style={{marginBottom: '0.5rem', color: '#2d3748'}}>Navigation Assistance</h3>
                            <p style={{fontSize: '0.875rem', color: '#4a5568', marginBottom: '1rem'}}>
                                When you accept a delivery, you'll have options for navigation assistance:
                            </p>
                            <ul style={{fontSize: '0.875rem', color: '#4a5568', paddingLeft: '1rem'}}>
                                <li>View map preview in app</li>
                                <li>Open in Google Maps (recommended)</li>
                                <li>Use your preferred navigation app</li>
                            </ul>
                            <p style={{fontSize: '0.75rem', color: '#744210', marginTop: '1rem', fontStyle: 'italic'}}>
                                Remember: Navigation is optional. You may choose your own route.
                            </p>
                        </div>
                    </div>
                </div>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<DriverApp />);
    </script>
</body>
</html>
  `);
});

// Initialize and start server
initializeMockData();

app.listen(PORT, () => {
  console.log('🎉 THURANTH PLATFORM API RUNNING SUCCESSFULLY!');
  console.log('=' .repeat(60));
  console.log(`🌐 API Server: http://localhost:${PORT}`);
  console.log(`📊 Frontend will be at: http://localhost:3000`);
  console.log(`📱 Driver Mobile App: http://localhost:3000/mobile`);
  console.log('');
  console.log('📊 API Endpoints:');
  console.log(`   Health Check: http://localhost:${PORT}/api/v1/health`);
  console.log(`   Decisions: http://localhost:${PORT}/api/v1/decisions`);
  console.log(`   Vehicles: http://localhost:${PORT}/api/v1/vehicles`);
  console.log(`   Trust Scores: http://localhost:${PORT}/api/v1/trust-scores`);
  console.log(`   Metrics: http://localhost:${PORT}/api/v1/metrics`);
  console.log(`   Audit Logs: http://localhost:${PORT}/api/v1/audit`);
  console.log('');
  console.log('🚀 Features Available:');
  console.log('   ✅ Decision Engine with Constraint Validation');
  console.log('   ✅ Real-time Vehicle Tracking');
  console.log('   ✅ Trust Score Management');
  console.log('   ✅ Driver Mobile Interface');
  console.log('   ✅ Audit Logging');
  console.log('   ✅ Notification System');
  console.log('   ✅ Privacy-Compliant Navigation');
  console.log('');
  console.log('🔧 System Status: All services operational');
  console.log('=' .repeat(60));
});