#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://rrhyprstuvudbwwxzfxx.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDIxNTE5OSwiZXhwIjoyMDg1NzkxMTk5fQ.TucIS5Qd5SIw8OACGeoclf3xdm2yCx7_8J8VL9fKL5A';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Bangalore area coordinates for realistic testing
const bangaloreLocations = [
  { lat: 12.9716, lng: 77.5946, name: 'Bangalore Central' },
  { lat: 12.9352, lng: 77.6245, name: 'Koramangala' },
  { lat: 12.9698, lng: 77.7500, name: 'Whitefield' },
  { lat: 12.9279, lng: 77.6271, name: 'Indiranagar' },
  { lat: 12.9165, lng: 77.6101, name: 'BTM Layout' },
  { lat: 12.9082, lng: 77.6476, name: 'HSR Layout' },
  { lat: 12.9237, lng: 77.4987, name: 'Rajajinagar' },
  { lat: 12.9591, lng: 77.6974, name: 'Marathahalli' }
];

async function simulateLocationUpdates() {
  console.log('🚀 Starting location simulation...\n');

  try {
    // Get all drivers
    const { data: drivers, error: driversError } = await supabase
      .from('drivers')
      .select('*');

    if (driversError) {
      throw new Error(`Failed to fetch drivers: ${driversError.message}`);
    }

    console.log(`Found ${drivers.length} drivers to simulate\n`);

    // Update locations for each driver
    for (const driver of drivers) {
      // Pick a random location around Bangalore
      const baseLocation = bangaloreLocations[Math.floor(Math.random() * bangaloreLocations.length)];
      
      // Add some random offset (within ~2km)
      const latOffset = (Math.random() - 0.5) * 0.02; // ~1km
      const lngOffset = (Math.random() - 0.5) * 0.02; // ~1km
      
      const location = {
        lat: baseLocation.lat + latOffset,
        lng: baseLocation.lng + lngOffset,
        speed: Math.floor(Math.random() * 60), // 0-60 km/h
        heading: Math.floor(Math.random() * 360), // 0-360 degrees
        accuracy: Math.floor(Math.random() * 20) + 5 // 5-25 meters
      };

      // Update or insert location
      const { error: locationError } = await supabase
        .from('driver_locations')
        .upsert({
          driver_id: driver.id,
          lat: location.lat,
          lng: location.lng,
          speed: location.speed,
          heading: location.heading,
          accuracy: location.accuracy,
          updated_at: new Date().toISOString()
        });

      if (locationError) {
        console.error(`Failed to update location for ${driver.name}:`, locationError.message);
      } else {
        console.log(`✅ Updated location for ${driver.name} (${driver.vehicle_type})`);
        console.log(`   Location: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
        console.log(`   Speed: ${location.speed} km/h, Heading: ${location.heading}°\n`);
      }
    }

    console.log('🎉 Location simulation completed!');
    console.log('\n📍 Next steps:');
    console.log('   1. Open http://localhost:3000/map to see the updated locations');
    console.log('   2. The map should show all drivers with their current positions');
    console.log('   3. Click on driver markers to see detailed information');

  } catch (error) {
    console.error('❌ Simulation failed:', error.message);
  }
}

// Run simulation
simulateLocationUpdates();