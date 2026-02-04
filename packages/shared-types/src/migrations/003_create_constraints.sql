-- Thuranth Platform Database Schema
-- Migration 003: Create Foreign Key Constraints and Additional Constraints

-- Add foreign key constraint for drivers.current_vehicle_id
ALTER TABLE drivers 
ADD CONSTRAINT fk_drivers_current_vehicle_id 
FOREIGN KEY (current_vehicle_id) REFERENCES vehicles(id);

-- Add constraint to ensure driver role consistency
ALTER TABLE drivers 
ADD CONSTRAINT chk_driver_role 
CHECK (
    EXISTS (
        SELECT 1 FROM users 
        WHERE users.id = drivers.id 
        AND users.role = 'DRIVER'
    )
);

-- Add constraint to ensure partner users have partner_id
ALTER TABLE users 
ADD CONSTRAINT chk_partner_user_partner_id 
CHECK (
    (role != 'PARTNER') OR 
    (role = 'PARTNER' AND partner_id IS NOT NULL)
);

-- Add constraint to ensure vehicle capacity consistency
ALTER TABLE vehicles 
ADD CONSTRAINT chk_vehicle_capacity_consistency 
CHECK (
    current_weight <= max_weight AND 
    current_volume <= max_volume
);

-- Add constraint for vehicle type-specific capacity limits
ALTER TABLE vehicles 
ADD CONSTRAINT chk_vehicle_type_capacity 
CHECK (
    (type = '2W' AND max_weight <= 200 AND max_volume <= 500000) OR
    (type = '4W' AND max_weight <= 2000 AND max_volume <= 10000000)
);

-- Add constraint to ensure SLA deadline is reasonable (not more than 30 days in future)
ALTER TABLE parcels 
ADD CONSTRAINT chk_parcel_sla_reasonable 
CHECK (
    sla_deadline <= (created_at + INTERVAL '30 days')
);

-- Add constraint to ensure parcel weight matches vehicle type capacity
-- This will be enforced at application level, but we add a reasonable upper limit
ALTER TABLE parcels 
ADD CONSTRAINT chk_parcel_weight_reasonable 
CHECK (weight <= 2000); -- Max weight any vehicle can handle

-- Add constraint for custody record timestamp consistency
ALTER TABLE custody_records 
ADD CONSTRAINT chk_custody_timestamp_reasonable 
CHECK (
    timestamp >= '2020-01-01'::timestamp AND 
    timestamp <= (NOW() + INTERVAL '1 hour')
);

-- Add constraint for consolidation decision consistency
ALTER TABLE consolidation_decisions 
ADD CONSTRAINT chk_decision_approval_consistency 
CHECK (
    (decision = 'APPROVE' AND approved_by IS NOT NULL) OR
    (decision = 'REJECT' AND approved_by IS NOT NULL) OR
    (decision = 'PENDING' AND approved_by IS NULL)
);

-- Add constraint for decision execution consistency
ALTER TABLE consolidation_decisions 
ADD CONSTRAINT chk_decision_execution_consistency 
CHECK (
    (executed_at IS NULL) OR 
    (executed_at IS NOT NULL AND decision = 'APPROVE' AND approved_by IS NOT NULL)
);

-- Add constraint for override reason requirement
ALTER TABLE consolidation_decisions 
ADD CONSTRAINT chk_override_reason_required 
CHECK (
    (override_reason IS NULL) OR 
    (override_reason IS NOT NULL AND LENGTH(TRIM(override_reason)) > 0)
);

-- Add constraint for trust score calculation consistency
ALTER TABLE trust_score_records 
ADD CONSTRAINT chk_trust_score_validity_period 
CHECK (
    valid_until > calculated_at AND 
    valid_until <= (calculated_at + INTERVAL '90 days')
);

-- Add constraint for performance evidence value range
ALTER TABLE performance_evidence 
ADD CONSTRAINT chk_evidence_value_range 
CHECK (
    value >= 0 AND value <= 100
);

-- Add constraint for performance evidence weight range
ALTER TABLE performance_evidence 
ADD CONSTRAINT chk_evidence_weight_range 
CHECK (
    weight >= 0 AND weight <= 1
);

-- Add constraint for evidence timestamp reasonableness
ALTER TABLE performance_evidence 
ADD CONSTRAINT chk_evidence_timestamp_reasonable 
CHECK (
    timestamp >= '2020-01-01'::timestamp AND 
    timestamp <= NOW()
);

-- Add constraint for system config key uniqueness and format
ALTER TABLE system_config 
ADD CONSTRAINT chk_config_key_format 
CHECK (
    key ~ '^[a-z][a-z0-9_]*[a-z0-9]$' AND 
    LENGTH(key) >= 3 AND 
    LENGTH(key) <= 100
);

-- Add constraint for audit log action validity
ALTER TABLE audit_logs 
ADD CONSTRAINT chk_audit_action_validity 
CHECK (
    action IN ('CREATE', 'UPDATE', 'DELETE', 'READ')
);

-- Add constraint for audit log timestamp reasonableness
ALTER TABLE audit_logs 
ADD CONSTRAINT chk_audit_timestamp_reasonable 
CHECK (
    timestamp >= '2020-01-01'::timestamp AND 
    timestamp <= (NOW() + INTERVAL '1 minute')
);

-- Create unique constraint for active trust scores per partner
CREATE UNIQUE INDEX idx_trust_score_records_partner_active 
ON trust_score_records(partner_id) 
WHERE valid_until > NOW();

-- Create unique constraint for current vehicle assignment per driver
CREATE UNIQUE INDEX idx_drivers_current_vehicle_unique 
ON drivers(current_vehicle_id) 
WHERE current_vehicle_id IS NOT NULL;

-- Create partial unique index for active system config keys
CREATE UNIQUE INDEX idx_system_config_active_key 
ON system_config(key) 
WHERE is_active = true;