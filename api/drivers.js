// Vercel Serverless Function - Drivers API
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    // Mock data for now since Supabase env vars might not be set
    const mockDrivers = [
      {
        id: '1',
        dispatcher_id: 'default',
        name: 'Rajesh Kumar',
        phone: '+91-9876543210',
        vehicle_type: 'MEDIUM',
        vehicle_license_plate: 'KA01AB1234',
        capacity_weight: 500,
        capacity_volume: 2,
        status: 'available',
        current_zone: 'Koramangala',
        created_at: new Date().toISOString(),
        current_location: {
          lat: 12.9352,
          lng: 77.6245,
          speed: 0,
          heading: 0,
          updated_at: new Date().toISOString()
        }
      },
      {
        id: '2',
        dispatcher_id: 'default',
        name: 'Suresh Reddy',
        phone: '+91-9876543211',
        vehicle_type: 'LARGE',
        vehicle_license_plate: 'KA01CD5678',
        capacity_weight: 1000,
        capacity_volume: 5,
        status: 'busy',
        current_zone: 'Whitefield',
        created_at: new Date().toISOString(),
        current_location: {
          lat: 12.9698,
          lng: 77.7500,
          speed: 25,
          heading: 90,
          updated_at: new Date().toISOString()
        }
      }
    ];

    switch (req.method) {
      case 'GET':
        return res.status(200).json({
          success: true,
          data: mockDrivers,
          count: mockDrivers.length,
          message: 'Mock data - configure Supabase environment variables for live data'
        });

      case 'POST':
        const newDriver = {
          id: Date.now().toString(),
          ...req.body,
          created_at: new Date().toISOString()
        };

        return res.status(201).json({
          success: true,
          data: newDriver,
          message: 'Mock creation - configure Supabase for persistence'
        });

      default:
        return res.status(405).json({
          success: false,
          error: 'Method not allowed'
        });
    }
  } catch (error) {
    console.error('Drivers API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}