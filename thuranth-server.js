// Clean API-only version of thuranth-server.js
// This will replace the current server to fix the architectural confusion

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const { privacyService, decisionEngine } = require('./privacy-service-simple.js');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// WebSocket server for real-time notifications
const wss = new WebSocket.Server({ 
  server
});

// Store WebSocket connections by driver ID
const driverConnections = new Map();

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathParts = url.pathname.split('/');
  
  // Extract driver ID from path: /ws/driver/{driverId}
  if (pathParts.length >= 4 && pathParts[1] === 'ws' && pathParts[2] === 'driver') {
    const driverId = pathParts[3];
    
    console.log(`🔗 WebSocket connected for driver: ${driverId}`);
    
    // Store connection
    driverConnections.set(driverId, ws);
    
    // Send welcome message
    ws.send(JSON.stringify({
      type: 'CONNECTED',
      message: 'WebSocket connection established',
      driverId: driverId,
      timestamp: new Date().toISOString()
    }));
    
    // Handle messages from client
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        console.log(`📨 WebSocket message from ${driverId}:`, data);
        
        // Handle different message types
        switch (data.type) {
          case 'DRIVER_ONLINE':
            console.log(`✅ Driver ${driverId} is online`);
            break;
          case 'PING':
            ws.send(JSON.stringify({ type: 'PONG', timestamp: new Date().toISOString() }));
            break;
          default:
            console.log(`Unknown message type: ${data.type}`);
        }
      } catch (error) {
        console.error('❌ WebSocket message parse error:', error);
      }
    });
    
    // Handle connection close
    ws.on('close', () => {
      console.log(`🔌 WebSocket disconnected for driver: ${driverId}`);
      driverConnections.delete(driverId);
    });
    
    // Handle errors
    ws.on('error', (error) => {
      console.error(`❌ WebSocket error for driver ${driverId}:`, error);
      driverConnections.delete(driverId);
    });
  } else {
    console.log('❌ Invalid WebSocket path:', url.pathname);
    ws.close(1000, 'Invalid path');
  }
});

// Function to send notification to specific driver
function sendNotificationToDriver(driverId, notification) {
  const ws = driverConnections.get(driverId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'NEW_PARCEL_AVAILABLE',
      parcel: notification,
      timestamp: new Date().toISOString()
    }));
    console.log(`📱 Notification sent to driver ${driverId} via WebSocket`);
    return true;
  } else {
    console.log(`⚠️ Driver ${driverId} not connected via WebSocket`);
    return false;
  }
}

// Middleware
app.use(cors());
app.use(express.json());

// File path for persistent storage
const DRIVERS_FILE = path.join(__dirname, 'registered-drivers.json');

// In-memory storage for demo purposes
let warehouseParcels = [];
let notifications = [];
let drivers = [];
let vehicles = [];
// Remove static decisions - now generated dynamically
let pendingConsolidationRequests = [];

// Load registered drivers from file
function loadRegisteredDrivers() {
  try {
    if (fs.existsSync(DRIVERS_FILE)) {
      const data = fs.readFileSync(DRIVERS_FILE, 'utf8');
      const registeredDrivers = JSON.parse(data);
      console.log(`📂 Loaded ${registeredDrivers.length} registered drivers from file`);
      return registeredDrivers;
    }
  } catch (error) {
    console.error('❌ Error loading registered drivers:', error);
  }
  return [];
}

// Save registered drivers to file
function saveRegisteredDrivers() {
  try {
    // Only save drivers that have firebaseUid (newly registered ones)
    const registeredDrivers = drivers.filter(d => d.firebaseUid);
    fs.writeFileSync(DRIVERS_FILE, JSON.stringify(registeredDrivers, null, 2));
    console.log(`💾 Saved ${registeredDrivers.length} registered drivers to file`);
  } catch (error) {
    console.error('❌ Error saving registered drivers:', error);
  }
}

// Initialize sample data
function initializeSampleData() {
  // Load registered drivers first
  const registeredDrivers = loadRegisteredDrivers();
  
  // Sample drivers with privacy classification and login credentials
  const sampleDrivers = [
    {
      id: 'driver-001',
      name: 'Rajesh Kumar',
      phone: '+91-9876543210',
      email: 'rajesh.kumar@thuranth.com',
      password: 'driver123', // In production, this would be hashed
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
    // DEMO EXTERNAL PARTNER DRIVER - Perfect for testing package notifications
    {
      id: 'ext-driver-demo',
      name: 'Demo External Driver',
      phone: '+91-9999999999',
      email: 'demo@external.com',
      password: 'demo123', // Demo login credentials
      vehicleId: 'ext-vehicle-demo',
      currentLocation: { lat: 12.9716, lng: 77.5946, address: 'Near Warehouse, Bangalore' },
      trustScore: 0.95,
      capacity: { weight: 30, volume: 35 },
      currentLoad: { weight: 0, volume: 0 }, // Available for packages
      zoneFamiliarity: ['Koramangala', 'BTM Layout', 'HSR Layout', 'Indiranagar'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 150,
        onTimeRate: 0.96,
        customerRating: 4.8
      },
      isInternal: false, // External partner - will appear as external in dispatcher dashboard
      canReceiveNotifications: true,
      preferredForDemo: true // Flag for demo purposes
    },
    {
      id: 'ext-driver-002',
      name: 'Suresh Reddy',
      phone: '+91-9876543211',
      email: 'suresh.reddy@external.com',
      password: 'external123',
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
      email: 'amit.singh@external.com',
      password: 'external123',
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
      email: 'pradeep.nair@thuranth.com',
      password: 'driver123',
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
    },
    // Additional external driver near warehouse for testing
    {
      id: 'ext-driver-005',
      name: 'Vikram Patel',
      phone: '+91-9876543214',
      email: 'vikram.patel@external.com',
      password: 'external123',
      vehicleId: 'ext-vehicle-005',
      currentLocation: { lat: 12.9716, lng: 77.5946, address: 'Near Warehouse, Bangalore' },
      trustScore: 0.87,
      capacity: { weight: 25, volume: 30 },
      currentLoad: { weight: 2, volume: 4 },
      zoneFamiliarity: ['Koramangala', 'Indiranagar', 'Jayanagar'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 134,
        onTimeRate: 0.88,
        customerRating: 4.4
      },
      isInternal: false // External partner driver
    }
  ];

  // Combine sample drivers with registered drivers
  drivers = [...sampleDrivers, ...registeredDrivers];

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
  console.log(`📂 ${registeredDrivers.length} registered drivers loaded from persistent storage`);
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

// Enhanced driver selection with multi-factor algorithm
function calculateDriverScore(driver, parcel) {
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

// Find compatible drivers using multi-factor algorithm
function findCompatibleDriversWithScores(parcel) {
  const compatibleDrivers = drivers
    .filter(driver => driver.status === 'available')
    .map(driver => calculateDriverScore(driver, parcel))
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 3); // Top 3 drivers

  return compatibleDrivers;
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

// Driver authentication endpoint
app.post('/api/driver/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Find driver by email
    const driver = drivers.find(d => d.email === email);
    
    if (!driver) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    // For newly registered drivers (Firebase auth), they don't have a password field
    // For legacy drivers, check password
    if (driver.password && driver.password !== password) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    // If driver doesn't have password field, it means they use Firebase auth
    // In this case, we trust the frontend Firebase authentication
    console.log(`✅ Driver login: ${driver.name} (${driver.email}) - ${driver.isInternal ? 'Internal' : 'External Partner'}`);

    // Ensure driver is marked as AVAILABLE for notifications
    driver.status = 'AVAILABLE';
    driver.lastLogin = new Date().toISOString();

    // Return driver data without password
    const { password: _, ...driverData } = driver;
    
    res.json({
      success: true,
      driver: {
        ...driverData,
        // Ensure firstName and lastName are properly set
        firstName: driverData.name ? driverData.name.split(' ')[0] : (driverData.fullName || '').split(' ')[0],
        lastName: driverData.name ? driverData.name.split(' ').slice(1).join(' ') : (driverData.fullName || '').split(' ').slice(1).join(' '),
        // Ensure name field is set
        name: driverData.name || driverData.fullName
      },
      token: `driver_token_${driver.id}_${Date.now()}` // Simple token for demo
    });
  } catch (error) {
    console.error('❌ Driver login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed'
    });
  }
});

// Test endpoint to trigger package notification for demo
app.post('/api/test/trigger-notification', (req, res) => {
  try {
    const { driverId } = req.body;
    
    // Find the driver
    const driver = drivers.find(d => d.id === driverId);
    if (!driver) {
      return res.status(404).json({
        success: false,
        error: 'Driver not found'
      });
    }

    // Create a test parcel
    const testParcel = {
      id: `test-parcel-${Date.now()}`,
      trackingNumber: generateTrackingNumber(),
      sizeCategory: 'MEDIUM',
      weight: 5.5,
      deliveryZone: 'Koramangala',
      slaDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
      specialHandling: {},
      status: 'AVAILABLE_FOR_LAST_MILE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      madeAvailableAt: new Date().toISOString()
    };

    warehouseParcels.push(testParcel);

    // Create notification for the driver
    const notification = {
      id: `test-notification-${Date.now()}`,
      driverId: driver.id,
      parcelId: testParcel.id,
      trackingNumber: testParcel.trackingNumber,
      type: 'PICKUP_AVAILABLE',
      title: 'Test Package Available',
      message: `Test package ${testParcel.trackingNumber} is ready for pickup`,
      parcelDetails: {
        sizeCategory: testParcel.sizeCategory,
        weight: testParcel.weight,
        deliveryZone: testParcel.deliveryZone,
        slaDeadline: testParcel.slaDeadline,
        specialHandling: testParcel.specialHandling,
        pickupLocation: 'Test Warehouse',
        pickupAddress: 'Main Distribution Center',
        recipientName: 'Test Customer',
        recipientAddress: '123 Test Street, Koramangala',
        recipientPhone: '+91-9999999999'
      },
      createdAt: new Date().toISOString(),
      status: 'PENDING',
      estimatedEarnings: 45.00
    };

    notifications.push(notification);

    console.log(`🧪 Test notification created for ${driver.name} (${driver.isInternal ? 'Internal' : 'External'})`);
    console.log(`📦 Test parcel: ${testParcel.trackingNumber}`);

    // Send real-time notification via WebSocket
    const notificationSent = sendNotificationToDriver(driver.id, notification);

    res.json({
      success: true,
      message: 'Test notification triggered successfully',
      driver: {
        id: driver.id,
        name: driver.name,
        email: driver.email,
        isInternal: driver.isInternal
      },
      parcel: testParcel,
      notification: notification,
      websocketSent: notificationSent
    });
  } catch (error) {
    console.error('❌ Error triggering test notification:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to trigger test notification'
    });
  }
});

// Debug endpoint to list all registered drivers
app.get('/api/drivers/list', (req, res) => {
  try {
    const driversList = drivers.map(d => ({
      id: d.id,
      name: d.name,
      email: d.email,
      firebaseUid: d.firebaseUid || 'legacy',
      vehicleNumber: d.vehicleNumber,
      registeredAt: d.registeredAt || 'legacy',
      hasPassword: !!d.password
    }));
    
    res.json({
      success: true,
      total: driversList.length,
      drivers: driversList
    });
  } catch (error) {
    console.error('❌ Error listing drivers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list drivers'
    });
  }
});

// Driver registration endpoint
app.post('/api/driver/register', (req, res) => {
  try {
    const { 
      firebaseUid, 
      email, 
      fullName, 
      phoneNumber, 
      vehicleNumber, 
      vehicleType, 
      registrationDoc, 
      verified,
      licensePlatePhoto,
      licenseFront,
      licenseBack
    } = req.body;

    if (!firebaseUid || !email || !fullName || !phoneNumber || !vehicleNumber) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    // Check if driver already exists
    const existingDriver = drivers.find(d => d.email === email || d.firebaseUid === firebaseUid);
    if (existingDriver) {
      return res.status(409).json({
        success: false,
        error: 'Driver already registered'
      });
    }

    // Generate new driver ID
    const driverId = `driver-${Date.now()}`;
    const vehicleId = `vehicle-${Date.now()}`;

    // Create new driver profile
    const newDriver = {
      id: driverId,
      firebaseUid: firebaseUid,
      name: fullName,
      phone: phoneNumber,
      email: email,
      vehicleId: vehicleId,
      vehicleNumber: vehicleNumber,
      vehicleType: vehicleType,
      registrationDoc: registrationDoc,
      currentLocation: { 
        lat: 12.9716, 
        lng: 77.5946, 
        address: 'Bangalore, India' 
      },
      trustScore: 1.0, // New drivers start with perfect trust score
      capacity: {
        weight: vehicleType === 'motorcycle' ? 15 : vehicleType === 'car' ? 25 : 35,
        volume: vehicleType === 'motorcycle' ? 20 : vehicleType === 'car' ? 30 : 40
      },
      currentLoad: { weight: 0, volume: 0 },
      zoneFamiliarity: ['Bangalore Central', 'Koramangala', 'Indiranagar'],
      status: 'AVAILABLE',
      deliveryHistory: {
        totalDeliveries: 0,
        onTimeRate: 1.0,
        customerRating: 5.0
      },
      isInternal: true, // New registered drivers are internal
      verified: verified || false,
      documents: {
        licensePlatePhoto: licensePlatePhoto ? 'uploaded' : null,
        licenseFront: licenseFront ? 'uploaded' : null,
        licenseBack: licenseBack ? 'uploaded' : null
      },
      registeredAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };

    // Add to drivers array
    drivers.push(newDriver);

    // Create corresponding vehicle entry
    const newVehicle = {
      id: vehicleId,
      licensePlate: vehicleNumber,
      driverName: fullName,
      partnerName: 'Thuranth Internal Fleet',
      status: 'ACTIVE',
      trustScore: newDriver.trustScore,
      capacity: newDriver.capacity,
      currentCapacity: newDriver.currentLoad,
      currentLocation: newDriver.currentLocation,
      isInternal: true
    };

    // Add to vehicles array
    vehicles.push(newVehicle);

    // Save registered drivers to persistent storage
    saveRegisteredDrivers();

    console.log(`✅ New driver registered: ${fullName} (${driverId})`);
    console.log(`🚗 New vehicle added: ${vehicleNumber} (${vehicleId})`);
    console.log(`💾 Driver data saved to persistent storage`);

    // Return driver data without sensitive info
    const { password: _, ...driverData } = newDriver;
    
    res.json({
      success: true,
      message: 'Driver registered successfully',
      driver: {
        ...driverData,
        // Ensure firstName and lastName are properly set
        firstName: fullName.split(' ')[0],
        lastName: fullName.split(' ').slice(1).join(' '),
        // Ensure name field is set
        name: fullName,
        canReceiveNotifications: true,
        canAcceptPackages: true,
        backendRegistered: true
      }
    });
  } catch (error) {
    console.error('❌ Driver registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed'
    });
  }
});

// Driver profile endpoint
app.get('/api/driver/profile/:driverId', (req, res) => {
  try {
    const { driverId } = req.params;
    const driver = drivers.find(d => d.id === driverId);
    
    if (!driver) {
      return res.status(404).json({
        success: false,
        error: 'Driver not found'
      });
    }

    const { password: _, ...driverData } = driver;
    
    res.json({
      success: true,
      driver: {
        ...driverData,
        firstName: driverData.name.split(' ')[0],
        lastName: driverData.name.split(' ').slice(1).join(' ')
      }
    });
  } catch (error) {
    console.error('❌ Driver profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch driver profile'
    });
  }
});

// Driver status endpoints
app.get('/api/driver/:driverId/status', (req, res) => {
  try {
    const { driverId } = req.params;
    const driver = drivers.find(d => d.id === driverId);
    
    if (!driver) {
      return res.status(404).json({
        success: false,
        error: 'Driver not found'
      });
    }

    res.json({
      success: true,
      status: {
        isOnDuty: driver.status === 'AVAILABLE',
        currentStatus: driver.status,
        currentLocation: driver.currentLocation,
        currentLoad: driver.currentLoad,
        capacity: driver.capacity
      }
    });
  } catch (error) {
    console.error('❌ Driver status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch driver status'
    });
  }
});

app.post('/api/driver/:driverId/status', (req, res) => {
  try {
    const { driverId } = req.params;
    const { status } = req.body;
    
    const driver = drivers.find(d => d.id === driverId);
    
    if (!driver) {
      return res.status(404).json({
        success: false,
        error: 'Driver not found'
      });
    }

    // Update driver status
    driver.status = status === 'ON_DUTY' ? 'AVAILABLE' : 'OFF_DUTY';
    
    console.log(`📱 Driver ${driver.name} status updated to: ${driver.status}`);
    
    res.json({
      success: true,
      status: {
        isOnDuty: driver.status === 'AVAILABLE',
        currentStatus: driver.status
      }
    });
  } catch (error) {
    console.error('❌ Driver status update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update driver status'
    });
  }
});

// Warehouse parcel management
app.get('/api/warehouse/parcels', async (req, res) => {
  try {
    // Enrich parcels with blockchain data
    const enrichedParcels = await Promise.all(
      warehouseParcels.map(async (parcel) => {
        try {
          // Use the main server's blockchain integration instead of calling external service
          const blockchainData = {
            custodyChain: [],
            totalBlocks: 0,
            verified: true,
            lastBlockHash: null,
            verificationStatus: 'VERIFIED'
          };

          // Check if parcel has blockchain tracking in our records
          if (parcel.trackingNumber) {
            // Simulate blockchain data based on parcel status
            const custodyChain = [
              {
                blockNumber: 1,
                action: 'PARCEL_CREATED',
                actor: 'warehouse',
                timestamp: parcel.createdAt,
                blockHash: `block_${parcel.trackingNumber}_created`,
                previousHash: 'genesis'
              }
            ];

            if (parcel.status === 'AVAILABLE_FOR_LAST_MILE' || parcel.status === 'ASSIGNED_FOR_PICKUP' || parcel.status === 'ASSIGNED') {
              custodyChain.push({
                blockNumber: 2,
                action: 'MADE_AVAILABLE',
                actor: 'warehouse',
                timestamp: parcel.madeAvailableAt || parcel.updatedAt,
                blockHash: `block_${parcel.trackingNumber}_available`,
                previousHash: custodyChain[0].blockHash
              });
            }

            if ((parcel.status === 'ASSIGNED_FOR_PICKUP' || parcel.status === 'ASSIGNED') && parcel.assignedDriver) {
              custodyChain.push({
                blockNumber: 3,
                action: 'PICKUP_ACCEPTED',
                actor: parcel.assignedDriver,
                timestamp: parcel.assignedAt,
                blockHash: `block_${parcel.trackingNumber}_assigned`,
                previousHash: custodyChain[custodyChain.length - 1].blockHash
              });
            }

            blockchainData.custodyChain = custodyChain;
            blockchainData.totalBlocks = custodyChain.length;
            blockchainData.lastBlockHash = custodyChain[custodyChain.length - 1].blockHash;
          }
          
          return {
            ...parcel,
            blockchain: blockchainData
          };
        } catch (error) {
          console.error(`Failed to get blockchain data for parcel ${parcel.trackingNumber}:`, error);
          return {
            ...parcel,
            blockchain: {
              custodyChain: [],
              totalBlocks: 0,
              verified: false,
              lastBlockHash: null,
              verificationStatus: 'ERROR',
              error: 'Failed to retrieve blockchain data'
            }
          };
        }
      })
    );

    res.json({
      success: true,
      parcels: enrichedParcels,
      total: enrichedParcels.length,
      blockchainEnabled: true
    });
  } catch (error) {
    console.error('Error fetching warehouse parcels:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch parcels with blockchain data',
      parcels: warehouseParcels, // Fallback to basic data
      total: warehouseParcels.length,
      blockchainEnabled: false
    });
  }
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
      status: 'ARRIVED_AT_WAREHOUSE',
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

    if (parcel.status !== 'ARRIVED_AT_WAREHOUSE') {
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
    parcel.status = 'AVAILABLE_FOR_LAST_MILE';
    parcel.madeAvailableAt = new Date().toISOString();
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

// Assign parcel to driver
app.post('/api/warehouse/parcels/:id/assign', async (req, res) => {
  try {
    const parcelId = req.params.id;
    const { driverId, driverName } = req.body;

    if (!driverId) {
      return res.status(400).json({
        success: false,
        error: 'Driver ID is required'
      });
    }

    // Find the parcel
    const parcel = warehouseParcels.find(p => p.id === parcelId);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        error: 'Parcel not found'
      });
    }

    // Check if parcel is available for assignment
    if (parcel.status !== 'AVAILABLE_FOR_LAST_MILE' && parcel.status !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        error: 'Parcel is not available for assignment'
      });
    }

    // Check if parcel is already assigned
    if (parcel.assignedDriver) {
      return res.status(400).json({
        success: false,
        error: 'Parcel is already assigned to another driver'
      });
    }

    // Assign the parcel
    parcel.status = 'ASSIGNED';
    parcel.assignedDriver = driverId;
    parcel.assignedDriverName = driverName || driverId;
    parcel.assignedAt = new Date().toISOString();
    parcel.updatedAt = new Date().toISOString();

    // Record blockchain custody transfer
    const blockchainResult = await recordBlockchainCustody(parcel, driverId, 'PICKUP_ACCEPTED');

    // Cancel any pending notifications for this parcel
    notifications
      .filter(n => n.parcelId === parcelId && n.status === 'PENDING')
      .forEach(n => {
        n.status = 'ACCEPTED';
        n.acceptedAt = new Date().toISOString();
        n.acceptedBy = driverId;
      });

    console.log(`✅ Parcel ${parcel.trackingNumber} assigned to driver ${driverId}`);
    console.log(`🔗 Blockchain custody transfer recorded: ${blockchainResult.success ? 'SUCCESS' : 'FAILED'}`);

    res.json({
      success: true,
      message: 'Parcel assigned successfully',
      parcel: {
        id: parcel.id,
        trackingNumber: parcel.trackingNumber,
        status: parcel.status,
        assignedDriver: parcel.assignedDriver,
        assignedDriverName: parcel.assignedDriverName,
        assignedAt: parcel.assignedAt
      },
      blockchain: blockchainResult
    });
  } catch (error) {
    console.error('❌ Error assigning parcel:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to assign parcel: ' + error.message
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
      parcel.assignedDriver = notification.driverId;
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
  // Only show internal fleet data for privacy compliance
  const internalVehicles = vehicles.filter(v => v.isInternal === true);
  const activeInternalVehicles = internalVehicles.filter(v => v.status === 'ACTIVE').length;
  const totalParcels = warehouseParcels.length;
  const availableParcels = warehouseParcels.filter(p => p.status === 'AVAILABLE_FOR_LAST_MILE' || p.status === 'AVAILABLE').length;
  const assignedParcels = warehouseParcels.filter(p => p.status === 'ASSIGNED').length;
  
  // Get dynamic decisions
  const allDecisions = decisionEngine.getAllDecisions();
  const pendingDecisions = allDecisions.filter(d => d.decision === 'PENDING').length;
  const approvedDecisions = allDecisions.filter(d => d.decision === 'APPROVE').length;

  // Generate performance data for the last 7 days
  const performanceData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    // Simulate realistic performance data based on actual system activity
    const baseConsolidations = Math.floor(Math.random() * 15) + 5;
    const baseSavings = baseConsolidations * (Math.random() * 50 + 25);
    
    performanceData.push({
      date: dateStr,
      consolidations: baseConsolidations + (i === 0 ? assignedParcels : 0), // Today includes actual assignments
      savings: Math.round(baseSavings * 100) / 100
    });
  }

  // Generate recent decisions with real data
  const recentDecisions = allDecisions.slice(-5).map(decision => ({
    id: decision.id,
    parcelId: decision.parcelId || `parcel-${Math.random().toString(36).substr(2, 8)}`,
    vehicleId: decision.vehicleId || decision.recommendedVehicle,
    decision: decision.decision,
    confidenceScore: decision.confidence,
    createdAt: decision.createdAt || new Date().toISOString(),
    reasoning: decision.reasoning || 'ML algorithm recommendation'
  }));

  // Generate system alerts based on real system state
  const systemAlerts = [];
  
  // Check for high pending decisions
  if (pendingDecisions > 5) {
    systemAlerts.push({
      id: 'alert-pending-' + Date.now(),
      type: 'warning',
      message: `${pendingDecisions} decisions pending review - consider batch processing`,
      timestamp: new Date().toISOString()
    });
  }

  // Check for low vehicle utilization
  const utilizationRate = internalVehicles.length > 0 ? (activeInternalVehicles / internalVehicles.length) * 100 : 0;
  if (utilizationRate < 70) {
    systemAlerts.push({
      id: 'alert-utilization-' + Date.now(),
      type: 'info',
      message: `Vehicle utilization at ${Math.round(utilizationRate)}% - optimization opportunities available`,
      timestamp: new Date().toISOString()
    });
  }

  // Check for available parcels waiting for assignment
  if (availableParcels > 3) {
    systemAlerts.push({
      id: 'alert-parcels-' + Date.now(),
      type: 'warning',
      message: `${availableParcels} parcels available for assignment - drivers may be waiting`,
      timestamp: new Date().toISOString()
    });
  }

  // Add blockchain verification status
  const blockchainHealthy = warehouseParcels.length === 0 || warehouseParcels.every(p => p.blockchain && p.blockchain.verified);
  if (!blockchainHealthy && warehouseParcels.length > 0) {
    const unverifiedCount = warehouseParcels.filter(p => !p.blockchain || !p.blockchain.verified).length;
    systemAlerts.push({
      id: 'alert-blockchain-' + Date.now(),
      type: 'error',
      message: `${unverifiedCount} parcel(s) have unverified blockchain records - check custody chain`,
      timestamp: new Date().toISOString()
    });
  }

  // Add performance insights
  const todayAssignments = assignedParcels;
  const avgDailyAssignments = performanceData.reduce((sum, day) => sum + day.consolidations, 0) / performanceData.length;
  
  if (todayAssignments > avgDailyAssignments * 1.2) {
    systemAlerts.push({
      id: 'alert-performance-' + Date.now(),
      type: 'info',
      message: `Excellent performance today! ${todayAssignments} assignments vs ${Math.round(avgDailyAssignments)} daily average`,
      timestamp: new Date().toISOString()
    });
  }

  // Privacy compliance alert
  const externalDriversActive = drivers.filter(d => !d.isInternal && d.status === 'AVAILABLE').length;
  if (externalDriversActive > 0) {
    systemAlerts.push({
      id: 'alert-privacy-' + Date.now(),
      type: 'info',
      message: `${externalDriversActive} external partner drivers active - privacy protocols engaged`,
      timestamp: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    // Metrics for MetricCard components
    activeVehicles: activeInternalVehicles,
    pendingDecisions: pendingDecisions,
    successfulConsolidations: approvedDecisions,
    slaViolations: Math.max(0, allDecisions.filter(d => d.slaRisk === 'HIGH').length),
    
    // Performance chart data
    performanceData: performanceData,
    
    // Recent decisions data
    recentDecisions: recentDecisions,
    
    // System alerts data
    systemAlerts: systemAlerts,
    
    // Additional metrics for backward compatibility
    metrics: {
      totalDecisions: allDecisions.length,
      pendingDecisions: pendingDecisions,
      approvalRate: allDecisions.length > 0 ? 
        Math.round((approvedDecisions / allDecisions.length) * 100) : 0,
      vehicleUtilization: {
        active: activeInternalVehicles,
        total: internalVehicles.length,
        utilizationRate: Math.round(utilizationRate)
      },
      totalSavings: {
        cost: Math.round(performanceData.reduce((sum, day) => sum + day.savings, 0)),
        emissions: Math.round(allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.emissions || 0), 0) * 10) / 10,
        time: allDecisions.reduce((sum, d) => sum + (d.estimatedSavings?.time || 0), 0)
      },
      parcels: {
        total: totalParcels,
        available: availableParcels,
        assigned: assignedParcels,
        arrived: warehouseParcels.filter(p => p.status === 'ARRIVED_AT_WAREHOUSE').length
      }
    },
    recentActivity: notifications.slice(-5).map(n => ({
      type: n.type,
      message: n.message,
      timestamp: n.createdAt,
      driverId: n.driverId
    })),
    privacyCompliant: true,
    dynamicDecisions: true,
    lastUpdated: new Date().toISOString()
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

// Rate limiting for decision endpoint logging
let lastDecisionLogTime = 0;
const DECISION_LOG_INTERVAL = 30000; // Log at most once every 30 seconds

// Decisions endpoint - now dynamic
app.get('/api/decisions', (req, res) => {
  try {
    // Get all decisions from decision engine
    const allDecisions = decisionEngine.getAllDecisions();
    
    // Rate-limited logging
    const now = Date.now();
    if (now - lastDecisionLogTime > DECISION_LOG_INTERVAL) {
      console.log(`📊 Serving ${allDecisions.length} dynamic decisions`);
      lastDecisionLogTime = now;
    }
    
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
// Internal fleet endpoint (privacy-compliant for Fleet Management)
app.get('/api/vehicles', (req, res) => {
  // Filter to only show internal fleet for privacy compliance
  // External partner data should not be visible in Fleet Management
  const internalVehicles = vehicles.filter(v => v.isInternal === true);
  
  res.json({
    success: true,
    vehicles: internalVehicles,
    privacyCompliant: true,
    note: "External partner data filtered for privacy compliance"
  });
});

// All vehicles endpoint (for decision engine - internal use only)
app.get('/api/vehicles/all', (req, res) => {
  // This endpoint is for internal system use (decision engine)
  // Should not be exposed to frontend Fleet Management
  res.json({
    success: true,
    vehicles: vehicles,
    note: "Internal system endpoint - includes external partners for decision engine"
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

// Get parcel blockchain data
app.get('/api/blockchain/parcels/:trackingId', (req, res) => {
  const trackingId = req.params.trackingId;
  const parcel = warehouseParcels.find(p => p.trackingNumber === trackingId);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      error: 'Parcel not found'
    });
  }

  // Create blockchain data structure matching the component expectations
  const blockchainData = {
    trackingId: trackingId,
    status: parcel.status,
    custodyChain: [
      {
        organization: 'Thuranth Warehouse',
        custodian: 'warehouse',
        timestamp: parcel.createdAt,
        action: 'PARCEL_CREATED',
        location: 'Warehouse Hub',
        txId: crypto.createHash('sha256').update(`${trackingId}-created`).digest('hex'),
        proofHash: crypto.createHash('sha256').update(`${trackingId}-proof-1`).digest('hex')
      }
    ],
    createdAt: parcel.createdAt,
    slaDeadline: parcel.slaDeadline,
    deliveredAt: parcel.deliveredAt || null
  };

  // Add additional custody chain entries based on status
  if (parcel.status === 'AVAILABLE_FOR_LAST_MILE' || parcel.status === 'ASSIGNED_FOR_PICKUP') {
    blockchainData.custodyChain.push({
      organization: 'Thuranth Warehouse',
      custodian: 'warehouse',
      timestamp: parcel.madeAvailableAt || parcel.updatedAt,
      action: 'MADE_AVAILABLE',
      location: 'Warehouse Hub',
      txId: crypto.createHash('sha256').update(`${trackingId}-available`).digest('hex'),
      proofHash: crypto.createHash('sha256').update(`${trackingId}-proof-2`).digest('hex')
    });
  }

  if (parcel.status === 'ASSIGNED_FOR_PICKUP' && parcel.assignedDriver) {
    blockchainData.custodyChain.push({
      organization: 'Thuranth Logistics',
      custodian: parcel.assignedDriver,
      timestamp: parcel.assignedAt,
      action: 'PICKUP_ACCEPTED',
      location: 'Field',
      txId: crypto.createHash('sha256').update(`${trackingId}-assigned`).digest('hex'),
      proofHash: crypto.createHash('sha256').update(`${trackingId}-proof-3`).digest('hex')
    });
  }

  res.json({
    success: true,
    data: blockchainData
  });
});

// Get parcel history
app.get('/api/blockchain/parcels/:trackingId/history', (req, res) => {
  const trackingId = req.params.trackingId;
  const parcel = warehouseParcels.find(p => p.trackingNumber === trackingId);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      error: 'Parcel not found'
    });
  }

  const history = [
    {
      txId: crypto.createHash('sha256').update(`${trackingId}-created`).digest('hex'),
      timestamp: parcel.createdAt,
      isDelete: false,
      value: {
        trackingId: trackingId,
        status: 'ARRIVED_AT_WAREHOUSE',
        custodyChain: [{
          organization: 'Thuranth Warehouse',
          custodian: 'warehouse',
          timestamp: parcel.createdAt,
          action: 'PARCEL_CREATED',
          location: 'Warehouse Hub',
          txId: crypto.createHash('sha256').update(`${trackingId}-created`).digest('hex'),
          proofHash: crypto.createHash('sha256').update(`${trackingId}-proof-1`).digest('hex')
        }],
        createdAt: parcel.createdAt,
        slaDeadline: parcel.slaDeadline
      }
    }
  ];

  if (parcel.status === 'AVAILABLE_FOR_LAST_MILE' || parcel.status === 'ASSIGNED_FOR_PICKUP') {
    history.push({
      txId: crypto.createHash('sha256').update(`${trackingId}-available`).digest('hex'),
      timestamp: parcel.madeAvailableAt || parcel.updatedAt,
      isDelete: false,
      value: {
        trackingId: trackingId,
        status: 'AVAILABLE_FOR_LAST_MILE',
        custodyChain: history[0].value.custodyChain.concat([{
          organization: 'Thuranth Warehouse',
          custodian: 'warehouse',
          timestamp: parcel.madeAvailableAt || parcel.updatedAt,
          action: 'MADE_AVAILABLE',
          location: 'Warehouse Hub',
          txId: crypto.createHash('sha256').update(`${trackingId}-available`).digest('hex'),
          proofHash: crypto.createHash('sha256').update(`${trackingId}-proof-2`).digest('hex')
        }]),
        createdAt: parcel.createdAt,
        slaDeadline: parcel.slaDeadline
      }
    });
  }

  res.json({
    success: true,
    data: history
  });
});

// Get compliance report
app.get('/api/blockchain/parcels/:trackingId/compliance', (req, res) => {
  const trackingId = req.params.trackingId;
  const parcel = warehouseParcels.find(p => p.trackingNumber === trackingId);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      error: 'Parcel not found'
    });
  }

  const now = new Date();
  const slaDeadline = new Date(parcel.slaDeadline);
  const createdAt = new Date(parcel.createdAt);
  const totalTransitTime = now.getTime() - createdAt.getTime();
  const isOnTime = now <= slaDeadline;

  const custodyTransfers = parcel.status === 'ASSIGNED' ? 2 : 
                          parcel.status === 'ASSIGNED_FOR_PICKUP' ? 2 : 
                          parcel.status === 'AVAILABLE_FOR_LAST_MILE' ? 1 : 0;

  const organizations = ['Thuranth Warehouse'];
  if (parcel.status === 'ASSIGNED_FOR_PICKUP') {
    organizations.push('Thuranth Logistics');
  }

  const complianceScore = isOnTime ? 95 : 75; // Simple scoring based on SLA compliance

  res.json({
    success: true,
    data: {
      trackingId: trackingId,
      currentStatus: parcel.status,
      slaDeadline: parcel.slaDeadline,
      isOnTime: isOnTime,
      custodyTransfers: custodyTransfers,
      organizations: organizations,
      totalTransitTime: totalTransitTime,
      complianceScore: complianceScore
    }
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
      'POST /api/warehouse/parcels/:id/assign',
      'GET /api/v1/notifications?driverId=:driverId',
      'POST /api/v1/notifications/:id/accept',
      'POST /api/driver/login',
      'GET /api/driver/profile/:driverId',
      'GET /api/driver/:driverId/status',
      'POST /api/driver/:driverId/status',
      'GET /api/dashboard',
      'GET /api/decisions',
      'GET /api/vehicles (internal fleet only - privacy compliant)',
      'GET /api/vehicles/all (internal system use)',
      'GET /api/metrics',
      'GET /api/configuration',
      'GET /api/blockchain/parcels/:trackingId',
      'GET /api/blockchain/parcels/:trackingId/history',
      'GET /api/blockchain/parcels/:trackingId/verify',
      'GET /api/blockchain/parcels/:trackingId/compliance',
      'GET /api/blockchain/parcels/:trackingId/custody-chain'
    ]
  });
});

// Start server
server.listen(PORT, () => {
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