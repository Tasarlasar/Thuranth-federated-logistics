// Vercel Serverless Function - Warehouse Parcels API
export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    switch (req.method) {
      case 'POST':
        // Create new parcel in warehouse (mock)
        const parcelData = {
          id: Date.now().toString(),
          tracking_number: `WH${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
          size_category: req.body.sizeCategory || 'MEDIUM',
          weight: req.body.weight || 1,
          volume: req.body.volume || 1,
          delivery_zone: req.body.deliveryZone || 'Default Zone',
          delivery_address: req.body.deliveryAddress || null,
          delivery_lat: req.body.deliveryLat || null,
          delivery_lng: req.body.deliveryLng || null,
          sla_deadline: req.body.slaDeadline || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          status: 'arrived',
          special_handling: req.body.specialHandling || {},
          warehouse_id: req.body.warehouseId || 'default-warehouse',
          created_at: new Date().toISOString()
        };

        // Log the creation
        console.log('📦 New parcel created:', {
          id: parcelData.id,
          tracking: parcelData.tracking_number,
          zone: parcelData.delivery_zone,
          sla: new Date(parcelData.sla_deadline).toLocaleString()
        });

        return res.status(201).json({
          success: true,
          message: 'Parcel created successfully (mock data)',
          data: parcelData,
          tracking_number: parcelData.tracking_number
        });

      case 'GET':
        // Get warehouse parcels (mock)
        const mockParcels = [
          {
            id: '1',
            tracking_number: 'WH17702714001ABC',
            size_category: 'MEDIUM',
            weight: 5,
            delivery_zone: 'Koramangala',
            status: 'arrived',
            sla_deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date().toISOString()
          },
          {
            id: '2',
            tracking_number: 'WH17702714002DEF',
            size_category: 'LARGE',
            weight: 10,
            delivery_zone: 'Whitefield',
            status: 'available',
            sla_deadline: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
            created_at: new Date().toISOString()
          }
        ];

        return res.status(200).json({
          success: true,
          data: mockParcels,
          count: mockParcels.length,
          summary: {
            total: mockParcels.length,
            by_status: mockParcels.reduce((acc, p) => {
              acc[p.status] = (acc[p.status] || 0) + 1;
              return acc;
            }, {}),
            by_zone: mockParcels.reduce((acc, p) => {
              acc[p.delivery_zone] = (acc[p.delivery_zone] || 0) + 1;
              return acc;
            }, {})
          },
          message: 'Mock data - configure Supabase for live data'
        });

      default:
        return res.status(405).json({
          success: false,
          error: 'Method not allowed'
        });
    }
  } catch (error) {
    console.error('Warehouse Parcels API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}