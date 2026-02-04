-- Thuranth Platform Database Schema
-- Run this in Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Dispatchers table
CREATE TABLE IF NOT EXISTS dispatchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL,
    coverage_zones JSONB DEFAULT '[]',
    api_key TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Drivers table
CREATE TABLE IF NOT EXISTS drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatcher_id UUID REFERENCES dispatchers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('SMALL', 'MEDIUM', 'LARGE')),
    vehicle_license_plate TEXT,
    capacity_weight INTEGER, -- in kg
    capacity_volume INTEGER, -- in liters
    status TEXT DEFAULT 'offline' CHECK (status IN ('available', 'busy', 'offline')),
    current_zone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time driver locations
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

-- Enhanced parcels table for warehouse integration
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

-- Active routes for real-time tracking
CREATE TABLE IF NOT EXISTS active_routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    parcel_id UUID REFERENCES parcels(id) ON DELETE CASCADE,
    pickup_location JSONB, -- {lat, lng, address}
    delivery_location JSONB, -- {lat, lng, address}
    waypoints JSONB DEFAULT '[]',
    estimated_distance DOUBLE PRECISION,
    estimated_duration INTEGER, -- in minutes
    status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'en_route_pickup', 'picked_up', 'en_route_delivery', 'delivered')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Geofencing zones
CREATE TABLE IF NOT EXISTS delivery_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatcher_id UUID REFERENCES dispatchers(id) ON DELETE CASCADE,
    zone_name TEXT NOT NULL,
    boundary JSONB NOT NULL, -- GeoJSON polygon
    center_lat DOUBLE PRECISION,
    center_lng DOUBLE PRECISION,
    radius_km DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_drivers_dispatcher_id ON drivers(dispatcher_id);
CREATE INDEX IF NOT EXISTS idx_drivers_status ON drivers(status);
CREATE INDEX IF NOT EXISTS idx_driver_locations_driver_id ON driver_locations(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_locations_updated_at ON driver_locations(updated_at);
CREATE INDEX IF NOT EXISTS idx_parcels_status ON parcels(status);
CREATE INDEX IF NOT EXISTS idx_parcels_delivery_zone ON parcels(delivery_zone);
CREATE INDEX IF NOT EXISTS idx_active_routes_driver_id ON active_routes(driver_id);
CREATE INDEX IF NOT EXISTS idx_active_routes_status ON active_routes(status);
CREATE INDEX IF NOT EXISTS idx_delivery_zones_dispatcher_id ON delivery_zones(dispatcher_id);

-- Enable Row Level Security (RLS)
ALTER TABLE dispatchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;

-- RLS Policies for dispatcher isolation
-- Note: These policies assume auth.uid() represents the dispatcher_id
-- You may need to adjust based on your authentication setup

-- Dispatchers can only see their own data
CREATE POLICY "Dispatchers can only see their own data" ON dispatchers
    FOR ALL USING (id = auth.uid()::uuid);

-- Drivers: dispatchers can only see their own drivers
CREATE POLICY "Dispatchers can only see their own drivers" ON drivers
    FOR ALL USING (dispatcher_id = auth.uid()::uuid);

-- Driver locations: dispatchers can only see their own drivers' locations
CREATE POLICY "Dispatchers can only see their own drivers' locations" ON driver_locations
    FOR ALL USING (driver_id IN (SELECT id FROM drivers WHERE dispatcher_id = auth.uid()::uuid));

-- Parcels: for now, allow all dispatchers to see parcels (warehouse shared resource)
-- This can be restricted later based on business rules
CREATE POLICY "Allow all dispatchers to see parcels" ON parcels
    FOR ALL USING (true);

-- Active routes: dispatchers can only see routes for their drivers
CREATE POLICY "Dispatchers can only see their own drivers' routes" ON active_routes
    FOR ALL USING (driver_id IN (SELECT id FROM drivers WHERE dispatcher_id = auth.uid()::uuid));

-- Delivery zones: dispatchers can only see their own zones
CREATE POLICY "Dispatchers can only see their own delivery zones" ON delivery_zones
    FOR ALL USING (dispatcher_id = auth.uid()::uuid);

-- Function to clean up old location data (privacy compliance)
CREATE OR REPLACE FUNCTION cleanup_old_locations()
RETURNS void AS $$
BEGIN
    DELETE FROM driver_locations 
    WHERE updated_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at on active_routes
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_active_routes_updated_at 
    BEFORE UPDATE ON active_routes 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing
INSERT INTO dispatchers (id, company_name, coverage_zones) VALUES 
    ('550e8400-e29b-41d4-a716-446655440000', 'FastTrack Logistics', '["Koramangala", "Whitefield", "Indiranagar"]'),
    ('550e8400-e29b-41d4-a716-446655440001', 'QuickDelivery Services', '["Jayanagar", "BTM Layout", "HSR Layout"]')
ON CONFLICT (id) DO NOTHING;

INSERT INTO drivers (id, dispatcher_id, name, phone, vehicle_type, vehicle_license_plate, capacity_weight, capacity_volume, status, current_zone) VALUES 
    ('660e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440000', 'Rajesh Kumar', '+91-9876543210', 'MEDIUM', 'KA-01-AB-1234', 50, 100, 'available', 'Koramangala'),
    ('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'Suresh Reddy', '+91-9876543211', 'LARGE', 'KA-01-CD-5678', 100, 200, 'busy', 'Whitefield'),
    ('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'Amit Singh', '+91-9876543212', 'SMALL', 'KA-02-EF-9012', 25, 50, 'available', 'Jayanagar')
ON CONFLICT (id) DO NOTHING;

INSERT INTO driver_locations (driver_id, lat, lng, speed, heading, accuracy) VALUES 
    ('660e8400-e29b-41d4-a716-446655440000', 12.9352, 77.6245, 0, 0, 10),
    ('660e8400-e29b-41d4-a716-446655440001', 12.9698, 77.7500, 25, 90, 8),
    ('660e8400-e29b-41d4-a716-446655440002', 12.9279, 77.6271, 0, 0, 12)
ON CONFLICT DO NOTHING;

-- Create a function to get compatible drivers for a parcel
CREATE OR REPLACE FUNCTION get_compatible_drivers(
    parcel_size TEXT,
    parcel_weight DOUBLE PRECISION,
    warehouse_lat DOUBLE PRECISION,
    warehouse_lng DOUBLE PRECISION,
    max_distance_km DOUBLE PRECISION DEFAULT 15
)
RETURNS TABLE (
    driver_id UUID,
    driver_name TEXT,
    vehicle_type TEXT,
    distance_km DOUBLE PRECISION,
    eta_minutes INTEGER,
    compatibility_score DOUBLE PRECISION
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        d.id as driver_id,
        d.name as driver_name,
        d.vehicle_type,
        -- Calculate distance using Haversine formula (approximate)
        (6371 * acos(
            cos(radians(warehouse_lat)) * 
            cos(radians(dl.lat)) * 
            cos(radians(dl.lng) - radians(warehouse_lng)) + 
            sin(radians(warehouse_lat)) * 
            sin(radians(dl.lat))
        )) as distance_km,
        -- Estimate ETA (3 minutes per km in city traffic)
        CAST((6371 * acos(
            cos(radians(warehouse_lat)) * 
            cos(radians(dl.lat)) * 
            cos(radians(dl.lng) - radians(warehouse_lng)) + 
            sin(radians(warehouse_lat)) * 
            sin(radians(dl.lat))
        )) * 3 AS INTEGER) as eta_minutes,
        -- Simple compatibility score (can be enhanced)
        CASE 
            WHEN d.status = 'available' THEN 1.0
            WHEN d.status = 'busy' THEN 0.5
            ELSE 0.0
        END as compatibility_score
    FROM drivers d
    JOIN driver_locations dl ON d.id = dl.driver_id
    WHERE 
        d.status IN ('available', 'busy')
        AND d.capacity_weight >= COALESCE(parcel_weight, 0)
        AND (
            (parcel_size = 'SMALL' AND d.vehicle_type IN ('SMALL', 'MEDIUM', 'LARGE'))
            OR (parcel_size = 'MEDIUM' AND d.vehicle_type IN ('MEDIUM', 'LARGE'))
            OR (parcel_size = 'LARGE' AND d.vehicle_type = 'LARGE')
        )
        AND (6371 * acos(
            cos(radians(warehouse_lat)) * 
            cos(radians(dl.lat)) * 
            cos(radians(dl.lng) - radians(warehouse_lng)) + 
            sin(radians(warehouse_lat)) * 
            sin(radians(dl.lat))
        )) <= max_distance_km
    ORDER BY compatibility_score DESC, distance_km ASC;
END;
$$ LANGUAGE plpgsql;