// Vercel Serverless Function - Decision Engine API
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Simple decision algorithm
function calculateDriverScore(driver, parcel, warehouseLocation = { lat: 12.9716, lng: 77.5946 }) {
  const driverLat = driver.current_location?.lat || warehouseLocation.lat;
  const driverLng = driver.current_location?.lng || warehouseLocation.lng;
  
  // Calculate distance to warehouse (simplified)
  const distance = Math.sqrt(
    Math.pow(driverLat - warehouseLocation.lat, 2) + 
    Math.pow(driverLng - warehouseLocation.lng, 2)
  ) * 111; // Rough km conversion

  // Scoring factors
  const distanceScore = Math.max(0, 100 - distance * 2); // Closer is better
  const capacityScore = getCapacityScore(driver.vehicle_type, parcel.size_category);
  const statusScore = driver.status === 'available' ? 100 : 0;
  const trustScore = 85; // Default trust score

  const totalScore = (distanceScore * 0.3) + (capacityScore * 0.25) + (statusScore * 0.3) + (trustScore * 0.15);

  return {
    driver_id: driver.id,
    driver_name: driver.name,
    vehicle_type: driver.vehicle_type,
    distance_km: Math.round(distance * 100) / 100,
    distance_score: Math.round(distanceScore),
    capacity_score: capacityScore,
    trust_score: trustScore,
    status_score: statusScore,
    total_score: Math.round(totalScore),
    score_breakdown: {
      distance_score: Math.round(distanceScore),
      capacity_score: capacityScore,
      trust_score: trustScore,
      status_score: statusScore
    }
  };
}

function getCapacityScore(vehicleType, parcelSize) {
  const compatibility = {
    'SMALL': { 'SMALL': 100, 'MEDIUM': 80, 'LARGE': 60 },
    'MEDIUM': { 'SMALL': 90, 'MEDIUM': 100, 'LARGE': 85 },
    'LARGE': { 'SMALL': 70, 'MEDIUM': 90, 'LARGE': 100 }
  };
  
  return compatibility[vehicleType]?.[parcelSize] || 50;
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'POST' && req.url?.includes('/find-compatible-drivers')) {
      const { parcel_id } = req.body;

      if (!parcel_id) {
        return res.status(400).json({
          success: false,
          error: 'parcel_id is required'
        });
      }

      // Get parcel details
      const { data: parcel, error: parcelError } = await supabase
        .from('parcels')
        .select('*')
        .eq('id', parcel_id)
        .single();

      if (parcelError || !parcel) {
        return res.status(404).json({
          success: false,
          error: 'Parcel not found'
        });
      }

      // Get available drivers
      const { data: drivers, error: driversError } = await supabase
        .from('drivers')
        .select(`
          *,
          driver_locations (
            lat,
            lng,
            speed,
            heading,
            updated_at
          )
        `)
        .eq('status', 'available');

      if (driversError) throw driversError;

      // Transform and score drivers
      const compatibleDrivers = drivers
        .map(driver => ({
          ...driver,
          current_location: driver.driver_locations?.[0] || null
        }))
        .map(driver => calculateDriverScore(driver, parcel))
        .sort((a, b) => b.total_score - a.total_score)
        .slice(0, 5); // Top 5 drivers

      return res.status(200).json({
        success: true,
        data: {
          parcel_id,
          parcel_info: {
            tracking_number: parcel.tracking_number,
            size_category: parcel.size_category,
            delivery_zone: parcel.delivery_zone,
            sla_deadline: parcel.sla_deadline
          },
          compatible_drivers: compatibleDrivers,
          algorithm_version: '1.0.0',
          timestamp: new Date().toISOString()
        }
      });
    }

    // Default decision engine status
    return res.status(200).json({
      success: true,
      service: 'decision-engine',
      version: '1.0.0',
      status: 'active',
      endpoints: [
        'POST /api/decision-engine/find-compatible-drivers'
      ],
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Decision Engine API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}