#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://rrhyprstuvudbwwxzfxx.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDIxNTE5OSwiZXhwIjoyMDg1NzkxMTk5fQ.TucIS5Qd5SIw8OACGeoclf3xdm2yCx7_8J8VL9fKL5A';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function createSampleData() {
  console.log('🚀 Creating sample data for Thuranth platform...\n');

  try {
    // Create sample dispatchers
    console.log('1. Creating dispatchers...');
    const dispatchers = [
      {
        id: '550e8400-e29b-41d4-a716-446655440000',
        company_name: 'FastTrack Logistics',
        coverage_zones: ['Koramangala', 'Whitefield', 'Indiranagar']
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        company_name: 'QuickDelivery Services',
        coverage_zones: ['Jayanagar', 'BTM Layout', 'HSR Layout']
      }
    ];

    for (const dispatcher of dispatchers) {
      const { error } = await supabase
        .from('dispatchers')
        .upsert(dispatcher);
      
      if (error && !error.message.includes('duplicate')) {
        console.error('Error creating dispatcher:', error.message);
      } else {
        console.log(`✅ Created dispatcher: ${dispatcher.company_name}`);
      }
    }

    // Create sample drivers
    console.log('\n2. Creating drivers...');
    const drivers = [
      {
        id: '660e8400-e29b-41d4-a716-446655440000',
        dispatcher_id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Rajesh Kumar',
        phone: '+91-9876543210',
        vehicle_type: 'MEDIUM',
        vehicle_license_plate: 'KA-01-AB-1234',
        capacity_weight: 50,
        capacity_volume: 100,
        status: 'available',
        current_zone: 'Koramangala'
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440001',
        dispatcher_id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Suresh Reddy',
        phone: '+91-9876543211',
        vehicle_type: 'LARGE',
        vehicle_license_plate: 'KA-01-CD-5678',
        capacity_weight: 100,
        capacity_volume: 200,
        status: 'busy',
        current_zone: 'Whitefield'
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440002',
        dispatcher_id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Amit Singh',
        phone: '+91-9876543212',
        vehicle_type: 'SMALL',
        vehicle_license_plate: 'KA-02-EF-9012',
        capacity_weight: 25,
        capacity_volume: 50,
        status: 'available',
        current_zone: 'Indiranagar'
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440003',
        dispatcher_id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'Priya Sharma',
        phone: '+91-9876543213',
        vehicle_type: 'MEDIUM',
        vehicle_license_plate: 'KA-03-GH-3456',
        capacity_weight: 60,
        capacity_volume: 120,
        status: 'offline',
        current_zone: 'Jayanagar'
      }
    ];

    for (const driver of drivers) {
      const { error } = await supabase
        .from('drivers')
        .upsert(driver);
      
      if (error && !error.message.includes('duplicate')) {
        console.error('Error creating driver:', error.message);
      } else {
        console.log(`✅ Created driver: ${driver.name} (${driver.vehicle_type})`);
      }
    }

    // Create sample locations
    console.log('\n3. Creating driver locations...');
    const locations = [
      {
        driver_id: '660e8400-e29b-41d4-a716-446655440000',
        lat: 12.9352,
        lng: 77.6245,
        speed: 0,
        heading: 0,
        accuracy: 10
      },
      {
        driver_id: '660e8400-e29b-41d4-a716-446655440001',
        lat: 12.9698,
        lng: 77.7500,
        speed: 25,
        heading: 90,
        accuracy: 8
      },
      {
        driver_id: '660e8400-e29b-41d4-a716-446655440002',
        lat: 12.9279,
        lng: 77.6271,
        speed: 0,
        heading: 0,
        accuracy: 12
      },
      {
        driver_id: '660e8400-e29b-41d4-a716-446655440003',
        lat: 12.9165,
        lng: 77.6101,
        speed: 15,
        heading: 180,
        accuracy: 15
      }
    ];

    for (const location of locations) {
      const { error } = await supabase
        .from('driver_locations')
        .upsert({
          ...location,
          updated_at: new Date().toISOString()
        });
      
      if (error && !error.message.includes('duplicate')) {
        console.error('Error creating location:', error.message);
      } else {
        console.log(`✅ Created location for driver: ${location.driver_id.slice(-4)}`);
      }
    }

    // Create sample parcels
    console.log('\n4. Creating sample parcels...');
    const parcels = [
      {
        tracking_number: 'WH' + Date.now().toString().slice(-8),
        size_category: 'MEDIUM',
        weight: 5.5,
        delivery_zone: 'Koramangala',
        sla_deadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
        status: 'available',
        special_handling: { fragile: false, cod: false, signatureRequired: false }
      },
      {
        tracking_number: 'WH' + (Date.now() + 1).toString().slice(-8),
        size_category: 'LARGE',
        weight: 12.5,
        delivery_zone: 'Whitefield',
        sla_deadline: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(), // 6 hours from now
        status: 'arrived',
        special_handling: { fragile: true, cod: false, signatureRequired: true }
      }
    ];

    for (const parcel of parcels) {
      const { error } = await supabase
        .from('parcels')
        .upsert(parcel);
      
      if (error && !error.message.includes('duplicate')) {
        console.error('Error creating parcel:', error.message);
      } else {
        console.log(`✅ Created parcel: ${parcel.tracking_number} (${parcel.size_category})`);
      }
    }

    console.log('\n🎉 Sample data creation completed!');
    console.log('\n📊 Created:');
    console.log(`   - ${dispatchers.length} dispatchers`);
    console.log(`   - ${drivers.length} drivers`);
    console.log(`   - ${locations.length} driver locations`);
    console.log(`   - ${parcels.length} parcels`);
    
    console.log('\n🔗 Next steps:');
    console.log('   1. Open http://localhost:3000/map to see the vehicle map');
    console.log('   2. Open http://localhost:3000/warehouse to manage parcels');
    console.log('   3. The system is ready for Google Maps integration');

  } catch (error) {
    console.error('❌ Sample data creation failed:', error.message);
    console.error('Full error:', error);
  }
}

createSampleData();