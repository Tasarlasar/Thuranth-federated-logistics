const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('apps/dispatcher-web/dist'));

// Mock data
const mockUser = {
  id: 'user-001',
  email: 'admin@thuranth.com',
  name: 'Admin User',
  role: 'dispatcher',
  permissions: ['decisions:read', 'decisions:approve', 'decisions:reject', 'vehicles:read', 'analytics:read']
};

const mockDecisions = [
  {
    id: '1',
    parcelId: 'PKG-001',
    vehicleId: 'VH-001',
    status: 'pending',
    confidenceScore: 0.85,
    estimatedSavings: { cost: 150, time: 25, distance: 8.5 },
    constraints: {
      capacity: { passed: true, utilization: 0.75 },
      sla: { passed: true, riskLevel: 0.15 },
      route: { passed: true, deviationKm: 3.2 },
      trust: { passed: true, score: 78 }
    },
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    parcelId: 'PKG-002',
    vehicleId: 'VH-002',
    status: 'approved',
    confidenceScore: 0.92,
    estimatedSavings: { cost: 200, time: 30, distance: 12.1 },
    constraints: {
      capacity: { passed: true, utilization: 0.68 },
      sla: { passed: true, riskLevel: 0.08 },
      route: { passed: true, deviationKm: 2.8 },
      trust: { passed: true, score: 85 }
    },
    createdAt: new Date(Date.now() - 3600000).toISOString()
  }
];

const mockVehicles = [
  {
    id: 'VH-001',
    driverId: 'DR-001',
    type: '2W',
    licensePlate: 'KA01AB1234',
    currentLocation: { lat: 12.9716, lng: 77.5946 },
    status: 'active',
    capacity: { weight: 15, volume: 40000 },
    trustScore: 78
  },
  {
    id: 'VH-002',
    driverId: 'DR-002',
    type: '4W',
    licensePlate: 'KA02CD5678',
    currentLocation: { lat: 12.9352, lng: 77.6245 },
    status: 'active',
    capacity: { weight: 350, volume: 1500000 },
    trustScore: 85
  }
];

// API Routes
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', service: 'Thuranth Demo Server', timestamp: new Date().toISOString() });
});

// Authentication endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Demo authentication - accept admin@thuranth.com / admin123
  if (email === 'admin@thuranth.com' && password === 'admin123') {
    const token = 'demo-jwt-token-' + Date.now();
    res.json({
      user: mockUser,
      token: token
    });
  } else {
    res.status(401).json({ message: 'Invalid credentials' });
  }
});

app.get('/api/auth/me', (req, res) => {
  // Simple token validation for demo
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer demo-jwt-token-')) {
    res.json(mockUser);
  } else {
    res.status(401).json({ message: 'Unauthorized' });
  }
});

// Dashboard endpoint
app.get('/api/dashboard', (req, res) => {
  res.json({
    activeVehicles: 12,
    pendingDecisions: 3,
    successfulConsolidations: 89,
    slaViolations: 2,
    performanceData: [
      { date: '2026-01-28', consolidations: 15, savings: 2340 },
      { date: '2026-01-29', consolidations: 18, savings: 2890 },
      { date: '2026-01-30', consolidations: 22, savings: 3120 },
      { date: '2026-01-31', consolidations: 19, savings: 2750 },
      { date: '2026-02-01', consolidations: 25, savings: 3450 },
      { date: '2026-02-02', consolidations: 21, savings: 3200 },
      { date: '2026-02-03', consolidations: 24, savings: 3680 }
    ],
    recentDecisions: mockDecisions.slice(0, 5),
    systemAlerts: [
      {
        id: 'alert-001',
        type: 'warning',
        message: 'Vehicle VH-003 approaching SLA risk threshold',
        timestamp: new Date(Date.now() - 1800000).toISOString()
      },
      {
        id: 'alert-002',
        type: 'info',
        message: 'New consolidation opportunity detected for PKG-003',
        timestamp: new Date(Date.now() - 3600000).toISOString()
      }
    ]
  });
});

app.get('/api/v1/decisions', (req, res) => {
  res.json({ decisions: mockDecisions, total: mockDecisions.length });
});

app.get('/api/v1/decisions/:id', (req, res) => {
  const decision = mockDecisions.find(d => d.id === req.params.id);
  if (!decision) {
    return res.status(404).json({ error: 'Decision not found' });
  }
  res.json(decision);
});

app.post('/api/v1/decisions/:id/approve', (req, res) => {
  const decision = mockDecisions.find(d => d.id === req.params.id);
  if (!decision) {
    return res.status(404).json({ error: 'Decision not found' });
  }
  decision.status = 'approved';
  decision.approvedAt = new Date().toISOString();
  res.json({ message: 'Decision approved', decision });
});

app.post('/api/v1/decisions/:id/reject', (req, res) => {
  const decision = mockDecisions.find(d => d.id === req.params.id);
  if (!decision) {
    return res.status(404).json({ error: 'Decision not found' });
  }
  decision.status = 'rejected';
  decision.rejectedAt = new Date().toISOString();
  decision.rejectionReason = req.body.reason || 'No reason provided';
  res.json({ message: 'Decision rejected', decision });
});

app.get('/api/v1/vehicles', (req, res) => {
  res.json({ vehicles: mockVehicles, total: mockVehicles.length });
});

app.get('/api/v1/vehicles/:id', (req, res) => {
  const vehicle = mockVehicles.find(v => v.id === req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  res.json(vehicle);
});

// Analytics endpoints
app.get('/api/v1/analytics/performance', (req, res) => {
  res.json({
    totalDecisions: 156,
    approvedDecisions: 142,
    rejectedDecisions: 14,
    averageConfidenceScore: 0.87,
    totalSavings: { cost: 23400, time: 1250, distance: 890.5 },
    slaCompliance: 0.96
  });
});

// Serve React app
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'apps/dispatcher-web/dist/index.html'));
});

// Serve mobile demo
app.get('/mobile', (req, res) => {
  res.sendFile(path.join(__dirname, 'mobile-demo.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Thuranth Demo Server running on port ${PORT}`);
  console.log(`📊 Dispatcher Web App: http://localhost:${PORT}`);
  console.log(`🔧 API Health Check: http://localhost:${PORT}/api/v1/health`);
  console.log(`📋 Mock Decisions API: http://localhost:${PORT}/api/v1/decisions`);
  console.log(`🚛 Mock Vehicles API: http://localhost:${PORT}/api/v1/vehicles`);
});