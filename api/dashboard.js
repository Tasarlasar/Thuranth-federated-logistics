// Vercel Serverless Function - Dashboard API
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      // Mock dashboard data
      const dashboardData = {
        activeVehicles: 12,
        pendingDecisions: 3,
        successfulConsolidations: 45,
        slaViolations: 2,
        performanceData: [
          { date: '2026-02-01', consolidations: 8, savings: 1200 },
          { date: '2026-02-02', consolidations: 12, savings: 1800 },
          { date: '2026-02-03', consolidations: 15, savings: 2250 },
          { date: '2026-02-04', consolidations: 10, savings: 1500 },
          { date: '2026-02-05', consolidations: 18, savings: 2700 }
        ],
        recentDecisions: [
          {
            id: '1',
            type: 'CONSOLIDATION',
            status: 'PENDING',
            priority: 'HIGH',
            createdAt: new Date().toISOString(),
            parcels: ['TH001', 'TH002'],
            driver: 'Rajesh Kumar',
            estimatedSavings: 450,
            confidence: 92
          },
          {
            id: '2',
            type: 'ROUTE_OPTIMIZATION',
            status: 'APPROVED',
            priority: 'MEDIUM',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
            parcels: ['TH003'],
            driver: 'Suresh Reddy',
            estimatedSavings: 280,
            confidence: 87
          }
        ],
        systemAlerts: [
          {
            id: '1',
            type: 'warning',
            message: 'High traffic detected in Koramangala area',
            timestamp: new Date().toISOString()
          },
          {
            id: '2',
            type: 'info',
            message: 'New driver registered: Amit Sharma',
            timestamp: new Date(Date.now() - 1800000).toISOString()
          }
        ]
      };

      return res.status(200).json(dashboardData);
    }

    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });

  } catch (error) {
    console.error('Dashboard API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}