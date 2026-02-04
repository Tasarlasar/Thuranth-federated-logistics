# 🗄️ Supabase Database Setup Instructions

## Step 1: Create Tables in Supabase

**Go to your Supabase project**: https://supabase.com/dashboard/project/rrhyprstuvudbwwxzfxx

**Navigate to**: SQL Editor → New Query

**Copy and paste this SQL** (this will create all necessary tables):

```sql
-- Create dispatchers table
CREATE TABLE IF NOT EXISTS dispatchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL,
    coverage_zones JSONB DEFAULT '[]',
    api_key TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create drivers table
CREATE TABLE IF NOT EXISTS drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatcher_id UUID REFERENCES dispatchers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('SMALL', 'MEDIUM', 'LARGE')),
    vehicle_license_plate TEXT,
    capacity_weight INTEGER,
    capacity_volume INTEGER,
    status TEXT DEFAULT 'offline' CHECK (status IN ('available', 'busy', 'offline')),
    current_zone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create driver_locations table
CREATE TABLE IF NOT EXISTS driver_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    speed DOUBLE PRECISION DEFAULT 0,
    heading DOUBLE PRECISION DEFAULT 0,
    accuracy DOUBLE PRECISION,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create parcels table
CREATE TABLE IF NOT EXISTS parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID,
    tracking_number TEXT UNIQUE NOT NULL,
    size_category TEXT NOT NULL CHECK (size_category IN ('SMALL', 'MEDIUM', 'LARGE')),
    weight DOUBLE PRECISION,
    volume DOUBLE PRECISION,
    delivery_zone TEXT NOT NULL,
    delivery_address TEXT,
    delivery_lat DOUBLE PRECISION,
    delivery_lng DOUBLE PRECISION,
    sla_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'arrived' CHECK (status IN ('arrived', 'available', 'assigned', 'picked_up', 'delivered')),
    special_handling JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_drivers_dispatcher_id ON drivers(dispatcher_id);
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);
CREATE INDEX IF NOT EXISTS idx_driver_locations_driver_id ON driver_locations(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_locations_updated_at ON driver_locations(updated_at);
CREATE INDEX IF NOT EXISTS idx_parcels_status ON parcels(status);

-- Insert sample data
INSERT INTO dispatchers (id, company_name, coverage_zones) VALUES 
    ('550e8400-e29b-41d4-a716-446655440000', 'FastTrack Logistics', '["Koramangala", "Whitefield", "Indiranagar"]')
ON CONFLICT (id) DO NOTHING;

INSERT INTO drivers (id, dispatcher_id, name, phone, vehicle_type, vehicle_license_plate, capacity_weight, capacity_volume, status, current_zone) VALUES 
    ('660e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440000', 'Rajesh Kumar', '+91-9876543210', 'MEDIUM', 'KA-01-AB-1234', 50, 100, 'available', 'Koramangala'),
    ('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'Suresh Reddy', '+91-9876543211', 'LARGE', 'KA-01-CD-5678', 100, 200, 'busy', 'Whitefield'),
    ('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440000', 'Amit Singh', '+91-9876543212', 'SMALL', 'KA-02-EF-9012', 25, 50, 'available', 'Indiranagar')
ON CONFLICT (id) DO NOTHING;

INSERT INTO driver_locations (driver_id, lat, lng, speed, heading, accuracy) VALUES 
    ('660e8400-e29b-41d4-a716-446655440000', 12.9352, 77.6245, 0, 0, 10),
    ('660e8400-e29b-41d4-a716-446655440001', 12.9698, 77.7500, 25, 90, 8),
    ('660e8400-e29b-41d4-a716-446655440002', 12.9279, 77.6271, 0, 0, 12)
ON CONFLICT DO NOTHING;
```

**Click "RUN"** to execute the SQL.

## Step 2: Test the Integration

After running the SQL:

1. **Restart your React dev server** (if running):
   ```bash
   # Stop the current server (Ctrl+C)
   # Then restart:
   cd apps/dispatcher-web && npm run dev
   ```

2. **Open the Vehicle Map**: http://localhost:3000/map

3. **You should see**:
   - ✅ Google Map displaying Bangalore area
   - ✅ 3 driver markers with different colors (Available=Green, Busy=Yellow)
   - ✅ Warehouse marker (Blue)
   - ✅ Interactive driver info windows
   - ✅ Fleet statistics showing 3 drivers

## 🚨 Credit Usage Monitoring

**Current API Usage**: 
- **Map Load**: ~1 credit per page visit
- **No Continuous Calls**: Zero ongoing usage
- **Total Expected**: <5 credits for testing

**To Monitor Your Usage**:
1. Go to: https://console.cloud.google.com/apis/dashboard
2. Select your project
3. Check "Maps JavaScript API" usage

## ⚠️ Important Notes

- **Maps only load when you visit /map page**
- **No auto-refresh** - maps stay static until manual refresh
- **Minimal API calls** - using mathematical calculations instead of API calls
- **One-time setup** - no ongoing credit consumption

Let me know once you've run the SQL and I'll help you test the integration! 🗺️