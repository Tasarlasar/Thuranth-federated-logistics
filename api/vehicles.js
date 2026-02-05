// Vercel Serverless Function - Vehicles API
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
      // Mock vehicles data
      const vehiclesData = {
        vehicles: [
          {
            id: '1',
            licensePlate: 'KA01AB1234',
            driverName: 'Rajesh Kumar',
            partnerName: 'Thuranth Fleet',
            status: 'available',
            trustScore: 92,
            isInternal: true,
            capacity: { weight: 500, volume: 2 },
            currentCapacity: { weight: 150, volume: 0.5 },
            currentLocation: {
              lat: 12.9352,
              lng: 77.6245,
              address: 'Koramangala, Bangalore'
            },
            route: {
              origin: 'Warehouse',
              destination: 'Koramangala',
              estimatedTime: '25 mins',
              distance: '8.5 km'
            }
          },
          {
            id: '2',
            licensePlate: 'KA01CD5678',
            driverName: 'Suresh Reddy',
            partnerName: 'External Partner A',
            status: 'busy',
            trustScore: 87,
            isInternal: false,
            capacity: { weight: 1000, volume: 5 },
            currentCapacity: { weight: 750, volume: 3.5 },
            currentLocation: {
              lat: 12.9698,
              lng: 77.7500,
              address: 'Whitefield, Bangalore'
            },
            route: {
              origin: 'Koramangala',
              destination: 'Whitefield',
              estimatedTime: '15 mins',
              distance: '12.3 km'
            }
          },
          {
            id: '3',
            licensePlate: 'KA01EF9012',
            driverName: 'Amit Sharma',
            partnerName: 'Thuranth Fleet',
            status: 'available',
            trustScore: 95,
            isInternal: true,
            capacity: { weight: 750, volume: 3 },
            currentCapacity: { weight: 0, volume: 0 },
            currentLocation: {
              lat: 12.9716,
              lng: 77.5946,
              address: 'Warehouse, Bangalore'
            },
            route: null
          }
        ],
        summary: {
          total: 3,
          available: 2,
          busy: 1,
          offline: 0,
          internal: 2,
          external: 1
        }
      };

      return res.status(200).json(vehiclesData);
    }

    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });

  } catch (error) {
    console.error('Vehicles API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}