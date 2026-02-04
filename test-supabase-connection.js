#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Test the connection that the React app will use
const SUPABASE_URL = 'https://rrhyprstuvudbwwxzfxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyMTUxOTksImV4cCI6MjA4NTc5MTE5OX0.U3o9XTXT1U3ALfKClj33sQh8EgocFLVbYBFEAPb61iQ';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testConnection() {
  console.log('🧪 Testing Supabase connection for React app...\n');

  try {
    // Test drivers query (what the React app will do)
    console.log('1. Testing drivers query...');
    const { data: drivers, error: driversError } = await supabase
      .from('drivers')
      .select(`
        *,
        driver_locations (
          lat,
          lng,
          speed,
          heading,
          accuracy,
          updated_at
        )
      `)
      .eq('dispatcher_id', '550e8400-e29b-41d4-a716-446655440000');

    if (driversError) {
      throw new Error(`Drivers query failed: ${driversError.message}`);
    }

    console.log(`✅ Found ${drivers.length} drivers for dispatcher`);
    
    // Show driver details
    drivers.forEach(driver => {
      const location = driver.driver_locations?.[0];
      console.log(`   - ${driver.name} (${driver.vehicle_type}) - Status: ${driver.status}`);
      if (location) {
        console.log(`     Location: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${location.speed} km/h)`);
      } else {
        console.log(`     Location: No location data`);
      }
    });

    // Test parcels query
    console.log('\n2. Testing parcels query...');
    const { data: parcels, error: parcelsError } = await supabase
      .from('parcels')
      .select('*')
      .limit(5);

    if (parcelsError) {
      throw new Error(`Parcels query failed: ${parcelsError.message}`);
    }

    console.log(`✅ Found ${parcels.length} parcels`);
    parcels.forEach(parcel => {
      console.log(`   - ${parcel.tracking_number} (${parcel.size_category}) - Status: ${parcel.status}`);
    });

    console.log('\n🎉 Supabase connection test successful!');
    console.log('\n🗺️ Ready for Google Maps integration:');
    console.log('   1. Open http://localhost:3000');
    console.log('   2. Login with any email/password');
    console.log('   3. Go to Vehicle Map (/map)');
    console.log('   4. You should see Google Maps with driver markers!');

  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
  }
}

testConnection();