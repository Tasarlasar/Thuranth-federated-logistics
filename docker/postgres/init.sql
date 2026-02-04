-- Initialize Thuranth database schema

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Create schemas for different domains
CREATE SCHEMA IF NOT EXISTS parcels;
CREATE SCHEMA IF NOT EXISTS vehicles;
CREATE SCHEMA IF NOT EXISTS decisions;
CREATE SCHEMA IF NOT EXISTS trust;
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS config;

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO thuranth_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA parcels TO thuranth_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA vehicles TO thuranth_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA decisions TO thuranth_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA trust TO thuranth_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA audit TO thuranth_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA config TO thuranth_user;

-- Create initial configuration data
INSERT INTO config.system_configuration (id, category, key, value, data_type, description, is_active, requires_approval, version, created_by, created_at, updated_at)
VALUES 
  (uuid_generate_v4(), 'DECISION_ENGINE', 'max_deviation_km_2w', '5', 'NUMBER', 'Maximum route deviation for 2-wheeler vehicles in km', true, true, 1, 'system', NOW(), NOW()),
  (uuid_generate_v4(), 'DECISION_ENGINE', 'max_deviation_km_4w', '10', 'NUMBER', 'Maximum route deviation for 4-wheeler vehicles in km', true, true, 1, 'system', NOW(), NOW()),
  (uuid_generate_v4(), 'DECISION_ENGINE', 'min_trust_score', '60', 'NUMBER', 'Minimum trust score required for consolidation', true, true, 1, 'system', NOW(), NOW()),
  (uuid_generate_v4(), 'SLA_MANAGEMENT', 'safety_buffer_minutes', '30', 'NUMBER', 'SLA safety buffer in minutes', true, true, 1, 'system', NOW(), NOW())
ON CONFLICT DO NOTHING;