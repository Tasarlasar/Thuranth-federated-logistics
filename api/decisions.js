// Vercel Serverless Function - Decisions API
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
      // Mock decisions data
      const decisions = [
        {
          id: '1',
          type: 'CONSOLIDATION',
          status: 'PENDING',
          priority: 'HIGH',
          createdAt: new Date().toISOString(),
          parcels: [
            { id: 'TH001', zone: 'Koramangala', weight: 5 },
            { id: 'TH002', zone: 'Koramangala', weight: 3 }
          ],
          recommendedDriver: {
            id: 'driver-1',
            name: 'Rajesh Kumar',
            vehicle: 'KA01AB1234',
            currentLocation: 'Koramangala'
          },
          estimatedSavings: 450,
          confidence: 92,
          reasoning: 'Both parcels are in the same delivery zone with compatible delivery windows',
          slaImpact: 'POSITIVE',
          costBenefit: {
            savings: 450,
            additionalCost: 50,
            netBenefit: 400
          }
        },
        {
          id: '2',
          type: 'ROUTE_OPTIMIZATION',
          status: 'APPROVED',
          priority: 'MEDIUM',
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          parcels: [
            { id: 'TH003', zone: 'Whitefield', weight: 8 }
          ],
          recommendedDriver: {
            id: 'driver-2',
            name: 'Suresh Reddy',
            vehicle: 'KA01CD5678',
            currentLocation: 'Whitefield'
          },
          estimatedSavings: 280,
          confidence: 87,
          reasoning: 'Driver is already in the delivery zone, optimal route available',
          slaImpact: 'NEUTRAL',
          costBenefit: {
            savings: 280,
            additionalCost: 30,
            netBenefit: 250
          }
        },
        {
          id: '3',
          type: 'CONSOLIDATION',
          status: 'REJECTED',
          priority: 'LOW',
          createdAt: new Date(Date.now() - 7200000).toISOString(),
          parcels: [
            { id: 'TH004', zone: 'HSR Layout', weight: 12 },
            { id: 'TH005', zone: 'BTM Layout', weight: 15 }
          ],
          recommendedDriver: {
            id: 'driver-3',
            name: 'Amit Sharma',
            vehicle: 'KA01EF9012',
            currentLocation: 'Warehouse'
          },
          estimatedSavings: 320,
          confidence: 65,
          reasoning: 'Different delivery zones with tight SLA requirements',
          slaImpact: 'NEGATIVE',
          costBenefit: {
            savings: 320,
            additionalCost: 200,
            netBenefit: 120
          },
          rejectionReason: 'SLA risk too high for consolidation'
        }
      ];

      // Apply filters from query parameters
      const { status, priority, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
      
      let filteredDecisions = decisions;
      
      if (status && status !== 'all') {
        filteredDecisions = filteredDecisions.filter(d => d.status.toLowerCase() === status.toLowerCase());
      }
      
      if (priority && priority !== 'all') {
        filteredDecisions = filteredDecisions.filter(d => d.priority.toLowerCase() === priority.toLowerCase());
      }
      
      if (search) {
        filteredDecisions = filteredDecisions.filter(d => 
          d.recommendedDriver.name.toLowerCase().includes(search.toLowerCase()) ||
          d.parcels.some(p => p.id.toLowerCase().includes(search.toLowerCase()))
        );
      }
      
      // Sort decisions
      filteredDecisions.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        return sortOrder === 'desc' ? -comparison : comparison;
      });

      return res.status(200).json({
        decisions: filteredDecisions,
        total: filteredDecisions.length,
        summary: {
          pending: decisions.filter(d => d.status === 'PENDING').length,
          approved: decisions.filter(d => d.status === 'APPROVED').length,
          rejected: decisions.filter(d => d.status === 'REJECTED').length,
          totalSavings: decisions.reduce((sum, d) => sum + d.estimatedSavings, 0)
        }
      });
    }

    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });

  } catch (error) {
    console.error('Decisions API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}