-- Enhanced schema for driver selection algorithm
-- Run this in your Supabase SQL Editor

-- Add zone familiarity tracking
CREATE TABLE IF NOT EXISTS driver_zone_familiarity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    zone_name TEXT NOT NULL,
    delivery_count INTEGER DEFAULT 0,
    success_rate DECIMAL(3,2) DEFAULT 0.00,
    average_delivery_time INTEGER DEFAULT 0, -- in minutes
    last_delivery TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(driver_id, zone_name)
);

-- Add delivery history for trust score calculation
CREATE TABLE IF NOT EXISTS delivery_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    parcel_id UUID,
    tracking_number TEXT,
    pickup_time TIMESTAMP WITH TIME ZONE,
    delivery_time TIMESTAMP WITH TIME ZONE,
    sla_deadline TIMESTAMP WITH TIME ZONE,
    was_on_time BOOLEAN DEFAULT FALSE,
    delivery_zone TEXT,
    customer_rating INTEGER CHECK (customer_rating >= 1 AND customer_rating <= 5),
    distance_km DECIMAL(8,2),
    delivery_duration_minutes INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add driver performance metrics
CREATE TABLE IF NOT EXISTS driver_performance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE UNIQUE,
    total_deliveries INTEGER DEFAULT 0,
    successful_deliveries INTEGER DEFAULT 0,
    on_time_deliveries INTEGER DEFAULT 0,
    average_rating DECIMAL(3,2) DEFAULT 0.00,
    trust_score DECIMAL(3,2) DEFAULT 0.75, -- Start with 75%
    last_calculated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add driver availability queue for round-robin
CREATE TABLE IF NOT EXISTS driver_assignment_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatcher_id UUID REFERENCES dispatchers(id) ON DELETE CASCADE,
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    queue_position INTEGER NOT NULL,
    last_assigned TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(dispatcher_id, driver_id),
    UNIQUE(dispatcher_id, queue_position)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_driver_zone_familiarity_driver_zone ON driver_zone_familiarity(driver_id, zone_name);
CREATE INDEX IF NOT EXISTS idx_delivery_history_driver_id ON delivery_history(driver_id);
CREATE INDEX IF NOT EXISTS idx_delivery_history_delivery_time ON delivery_history(delivery_time);
CREATE INDEX IF NOT EXISTS idx_driver_performance_driver_id ON driver_performance(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignment_queue_dispatcher ON driver_assignment_queue(dispatcher_id, queue_position);

-- Insert sample performance data
INSERT INTO driver_performance (driver_id, total_deliveries, successful_deliveries, on_time_deliveries, average_rating, trust_score)
SELECT 
    id,
    FLOOR(RANDOM() * 100 + 50)::INTEGER as total_deliveries,
    FLOOR(RANDOM() * 90 + 45)::INTEGER as successful_deliveries,
    FLOOR(RANDOM() * 80 + 40)::INTEGER as on_time_deliveries,
    ROUND((RANDOM() * 2 + 3)::NUMERIC, 2) as average_rating,
    ROUND((RANDOM() * 0.3 + 0.7)::NUMERIC, 2) as trust_score
FROM drivers
ON CONFLICT (driver_id) DO NOTHING;

-- Insert sample zone familiarity data
INSERT INTO driver_zone_familiarity (driver_id, zone_name, delivery_count, success_rate, average_delivery_time)
SELECT 
    d.id,
    zone,
    FLOOR(RANDOM() * 50 + 10)::INTEGER,
    ROUND((RANDOM() * 0.3 + 0.7)::NUMERIC, 2),
    FLOOR(RANDOM() * 30 + 20)::INTEGER
FROM drivers d
CROSS JOIN (VALUES ('Koramangala'), ('Whitefield'), ('Indiranagar'), ('Electronic City'), ('HSR Layout')) AS zones(zone)
WHERE RANDOM() > 0.3; -- Not all drivers familiar with all zones

-- Initialize assignment queue
INSERT INTO driver_assignment_queue (dispatcher_id, driver_id, queue_position)
SELECT 
    '550e8400-e29b-41d4-a716-446655440000'::UUID,
    id,
    ROW_NUMBER() OVER (ORDER BY created_at)
FROM drivers
ON CONFLICT (dispatcher_id, driver_id) DO NOTHING;

-- Function to calculate distance between two points (Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance(
    lat1 DOUBLE PRECISION,
    lng1 DOUBLE PRECISION,
    lat2 DOUBLE PRECISION,
    lng2 DOUBLE PRECISION
) RETURNS DOUBLE PRECISION AS $$
DECLARE
    R CONSTANT DOUBLE PRECISION := 6371; -- Earth's radius in km
    dLat DOUBLE PRECISION;
    dLng DOUBLE PRECISION;
    a DOUBLE PRECISION;
    c DOUBLE PRECISION;
BEGIN
    dLat := RADIANS(lat2 - lat1);
    dLng := RADIANS(lng2 - lng1);
    
    a := SIN(dLat/2) * SIN(dLat/2) + 
         COS(RADIANS(lat1)) * COS(RADIANS(lat2)) * 
         SIN(dLng/2) * SIN(dLng/2);
    
    c := 2 * ATAN2(SQRT(a), SQRT(1-a));
    
    RETURN R * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get compatible drivers with scoring
CREATE OR REPLACE FUNCTION get_compatible_drivers_with_scores(
    parcel_size TEXT,
    parcel_weight DOUBLE PRECISION DEFAULT 0,
    delivery_zone TEXT DEFAULT '',
    warehouse_lat DOUBLE PRECISION DEFAULT 12.9716,
    warehouse_lng DOUBLE PRECISION DEFAULT 77.5946,
    sla_deadline TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '4 hours',
    max_distance_km DOUBLE PRECISION DEFAULT 15
) RETURNS TABLE (
    driver_id UUID,
    driver_name TEXT,
    vehicle_type TEXT,
    distance_km DOUBLE PRECISION,
    distance_score DOUBLE PRECISION,
    capacity_score DOUBLE PRECISION,
    trust_score DOUBLE PRECISION,
    zone_familiarity_score DOUBLE PRECISION,
    sla_feasibility_score DOUBLE PRECISION,
    total_score DOUBLE PRECISION,
    score_breakdown JSONB
) AS $$
BEGIN
    RETURN QUERY
    WITH driver_calculations AS (
        SELECT 
            d.id,
            d.name,
            d.vehicle_type,
            dl.lat,
            dl.lng,
            dp.trust_score as driver_trust_score,
            -- Calculate distance
            calculate_distance(dl.lat, dl.lng, warehouse_lat, warehouse_lng) as distance,
            -- Get zone familiarity
            COALESCE(dzf.success_rate * 100, 50) as zone_familiarity,
            -- Calculate capacity match
            CASE 
                WHEN parcel_size = 'SMALL' AND d.vehicle_type IN ('SMALL', 'MEDIUM', 'LARGE') THEN 100
                WHEN parcel_size = 'MEDIUM' AND d.vehicle_type IN ('MEDIUM', 'LARGE') THEN 100
                WHEN parcel_size = 'LARGE' AND d.vehicle_type = 'LARGE' THEN 100
                ELSE 0
            END as capacity_match,
            -- Calculate SLA feasibility (simplified)
            CASE 
                WHEN EXTRACT(EPOCH FROM (sla_deadline - NOW())) / 3600 > 2 THEN 100
                WHEN EXTRACT(EPOCH FROM (sla_deadline - NOW())) / 3600 > 1 THEN 70
                ELSE 30
            END as sla_feasibility
        FROM drivers d
        JOIN driver_locations dl ON d.id = dl.driver_id
        JOIN driver_performance dp ON d.id = dp.driver_id
        LEFT JOIN driver_zone_familiarity dzf ON d.id = dzf.driver_id AND dzf.zone_name = delivery_zone
        WHERE d.status = 'available'
    ),
    scored_drivers AS (
        SELECT 
            dc.*,
            -- Distance Score (0-100, higher is better)
            GREATEST(0, 100 - (dc.distance * 5)) as dist_score,
            -- Capacity Score (0-100)
            dc.capacity_match as cap_score,
            -- Trust Score (0-100)
            dc.driver_trust_score * 100 as trust_score_calc,
            -- Zone Familiarity Score (0-100)
            dc.zone_familiarity as zone_score,
            -- SLA Feasibility Score (0-100)
            dc.sla_feasibility as sla_score
        FROM driver_calculations dc
        WHERE dc.distance <= max_distance_km
          AND dc.capacity_match > 0
    )
    SELECT 
        sd.id,
        sd.name,
        sd.vehicle_type,
        ROUND(sd.distance::NUMERIC, 2)::DOUBLE PRECISION,
        ROUND(sd.dist_score::NUMERIC, 2)::DOUBLE PRECISION,
        ROUND(sd.cap_score::NUMERIC, 2)::DOUBLE PRECISION,
        ROUND(sd.trust_score_calc::NUMERIC, 2)::DOUBLE PRECISION,
        ROUND(sd.zone_score::NUMERIC, 2)::DOUBLE PRECISION,
        ROUND(sd.sla_score::NUMERIC, 2)::DOUBLE PRECISION,
        -- Total weighted score
        ROUND((
            sd.dist_score * 0.3 +
            sd.cap_score * 0.2 +
            sd.trust_score_calc * 0.2 +
            sd.zone_score * 0.15 +
            sd.sla_score * 0.15
        )::NUMERIC, 2)::DOUBLE PRECISION as total_score,
        jsonb_build_object(
            'distance_score', ROUND(sd.dist_score::NUMERIC, 2),
            'capacity_score', ROUND(sd.cap_score::NUMERIC, 2),
            'trust_score', ROUND(sd.trust_score_calc::NUMERIC, 2),
            'zone_familiarity_score', ROUND(sd.zone_score::NUMERIC, 2),
            'sla_feasibility_score', ROUND(sd.sla_score::NUMERIC, 2)
        ) as score_breakdown
    FROM scored_drivers sd
    ORDER BY total_score DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to update driver zone familiarity
CREATE OR REPLACE FUNCTION update_driver_zone_familiarity(
    p_driver_id UUID,
    p_zone_name TEXT,
    p_was_successful BOOLEAN,
    p_delivery_time INTEGER
) RETURNS VOID AS $$
BEGIN
    INSERT INTO driver_zone_familiarity (driver_id, zone_name, delivery_count, success_rate, average_delivery_time, last_delivery)
    VALUES (
        p_driver_id,
        p_zone_name,
        1,
        CASE WHEN p_was_successful THEN 1.0 ELSE 0.0 END,
        p_delivery_time,
        NOW()
    )
    ON CONFLICT (driver_id, zone_name)
    DO UPDATE SET
        delivery_count = driver_zone_familiarity.delivery_count + 1,
        success_rate = (
            (driver_zone_familiarity.success_rate * driver_zone_familiarity.delivery_count) + 
            CASE WHEN p_was_successful THEN 1.0 ELSE 0.0 END
        ) / (driver_zone_familiarity.delivery_count + 1),
        average_delivery_time = (
            (driver_zone_familiarity.average_delivery_time * driver_zone_familiarity.delivery_count) + 
            p_delivery_time
        ) / (driver_zone_familiarity.delivery_count + 1),
        last_delivery = NOW(),
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Function to get next driver in round-robin queue
CREATE OR REPLACE FUNCTION get_next_driver_in_queue(
    p_dispatcher_id UUID
) RETURNS UUID AS $$
DECLARE
    next_driver_id UUID;
    max_position INTEGER;
BEGIN
    -- Get the driver with the lowest queue position who hasn't been assigned recently
    SELECT driver_id INTO next_driver_id
    FROM driver_assignment_queue
    WHERE dispatcher_id = p_dispatcher_id
    ORDER BY 
        COALESCE(last_assigned, '1970-01-01'::timestamp) ASC,
        queue_position ASC
    LIMIT 1;
    
    -- Update the last_assigned timestamp
    UPDATE driver_assignment_queue
    SET last_assigned = NOW()
    WHERE dispatcher_id = p_dispatcher_id AND driver_id = next_driver_id;
    
    RETURN next_driver_id;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update driver performance when delivery history is inserted
CREATE OR REPLACE FUNCTION trigger_update_driver_performance()
RETURNS TRIGGER AS $$
BEGIN
    -- Update driver performance metrics
    WITH stats AS (
        SELECT 
            COUNT(*) as total_deliveries,
            COUNT(*) FILTER (WHERE was_on_time = true) as on_time_deliveries,
            AVG(customer_rating) FILTER (WHERE customer_rating IS NOT NULL) as avg_rating
        FROM delivery_history
        WHERE driver_id = NEW.driver_id
    )
    UPDATE driver_performance
    SET 
        total_deliveries = stats.total_deliveries,
        successful_deliveries = stats.on_time_deliveries,
        on_time_deliveries = stats.on_time_deliveries,
        average_rating = COALESCE(stats.avg_rating, 0),
        trust_score = LEAST(1.0, GREATEST(0.0, 
            (COALESCE(stats.on_time_deliveries::DECIMAL / NULLIF(stats.total_deliveries, 0), 0.75) * 0.7) +
            (COALESCE(stats.avg_rating / 5.0, 0.75) * 0.3)
        )),
        last_calculated = NOW(),
        updated_at = NOW()
    FROM stats
    WHERE driver_id = NEW.driver_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_delivery_history_update ON delivery_history;
CREATE TRIGGER trigger_delivery_history_update
    AFTER INSERT ON delivery_history
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_driver_performance();

-- Add some sample delivery history for testing
INSERT INTO delivery_history (driver_id, was_on_time, delivery_zone, customer_rating, distance_km, delivery_duration_minutes, delivery_time)
SELECT 
    d.id,
    RANDOM() > 0.2, -- 80% on-time rate
    (ARRAY['Koramangala', 'Whitefield', 'Indiranagar', 'Electronic City', 'HSR Layout'])[FLOOR(RANDOM() * 5 + 1)],
    FLOOR(RANDOM() * 2 + 4)::INTEGER, -- Rating between 4-5
    RANDOM() * 15 + 2, -- Distance 2-17 km
    FLOOR(RANDOM() * 60 + 20)::INTEGER, -- Duration 20-80 minutes
    NOW() - (RANDOM() * INTERVAL '30 days')
FROM drivers d
CROSS JOIN generate_series(1, 10) -- 10 deliveries per driver
ON CONFLICT DO NOTHING;