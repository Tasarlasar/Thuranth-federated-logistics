-- Thuranth Platform Database Schema
-- Migration 004: Create Triggers and Functions

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to create audit log entries
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    action_type VARCHAR(20);
    old_data JSONB;
    new_data JSONB;
    changes JSONB;
BEGIN
    -- Determine action type
    IF TG_OP = 'DELETE' THEN
        action_type = 'DELETE';
        old_data = to_jsonb(OLD);
        new_data = NULL;
        changes = old_data;
    ELSIF TG_OP = 'UPDATE' THEN
        action_type = 'UPDATE';
        old_data = to_jsonb(OLD);
        new_data = to_jsonb(NEW);
        -- Calculate changes
        changes = jsonb_build_object(
            'old', old_data,
            'new', new_data
        );
    ELSIF TG_OP = 'INSERT' THEN
        action_type = 'CREATE';
        old_data = NULL;
        new_data = to_jsonb(NEW);
        changes = new_data;
    END IF;

    -- Insert audit log
    INSERT INTO audit_logs (
        entity_type,
        entity_id,
        action,
        user_id,
        changes,
        metadata,
        timestamp
    ) VALUES (
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        action_type,
        COALESCE(NEW.updated_by, OLD.updated_by, current_setting('app.current_user_id', true)::UUID),
        changes,
        jsonb_build_object(
            'table', TG_TABLE_NAME,
            'operation', TG_OP,
            'timestamp', NOW()
        ),
        NOW()
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to validate vehicle capacity before assignment
CREATE OR REPLACE FUNCTION validate_vehicle_capacity()
RETURNS TRIGGER AS $$
DECLARE
    total_weight DECIMAL(8,2);
    total_volume DECIMAL(12,2);
    parcel_weight DECIMAL(8,2);
    parcel_volume DECIMAL(12,2);
    parcel_rec RECORD;
BEGIN
    -- Calculate current total from assigned parcels
    total_weight = 0;
    total_volume = 0;
    
    FOR parcel_rec IN 
        SELECT weight, dimensions 
        FROM parcels 
        WHERE id = ANY(NEW.assigned_parcels)
    LOOP
        total_weight = total_weight + parcel_rec.weight;
        total_volume = total_volume + (
            (parcel_rec.dimensions->>'length')::DECIMAL * 
            (parcel_rec.dimensions->>'width')::DECIMAL * 
            (parcel_rec.dimensions->>'height')::DECIMAL
        );
    END LOOP;
    
    -- Check capacity constraints
    IF total_weight > NEW.max_weight THEN
        RAISE EXCEPTION 'Total parcel weight (%) exceeds vehicle capacity (%)', 
            total_weight, NEW.max_weight;
    END IF;
    
    IF total_volume > NEW.max_volume THEN
        RAISE EXCEPTION 'Total parcel volume (%) exceeds vehicle capacity (%)', 
            total_volume, NEW.max_volume;
    END IF;
    
    -- Update current capacity
    NEW.current_weight = total_weight;
    NEW.current_volume = total_volume;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to validate trust score components
CREATE OR REPLACE FUNCTION validate_trust_score_components()
RETURNS TRIGGER AS $$
DECLARE
    delivery_perf DECIMAL(5,2);
    reliability DECIMAL(5,2);
    quality DECIMAL(5,2);
    responsiveness DECIMAL(5,2);
    calculated_score DECIMAL(5,2);
BEGIN
    -- Extract components
    delivery_perf = (NEW.components->>'deliveryPerformance')::DECIMAL;
    reliability = (NEW.components->>'reliability')::DECIMAL;
    quality = (NEW.components->>'quality')::DECIMAL;
    responsiveness = (NEW.components->>'responsiveness')::DECIMAL;
    
    -- Calculate weighted score
    calculated_score = (
        delivery_perf * 0.4 +
        reliability * 0.3 +
        quality * 0.2 +
        responsiveness * 0.1
    );
    
    -- Validate calculated score matches stored score
    IF ABS(calculated_score - NEW.score) > 0.01 THEN
        RAISE EXCEPTION 'Trust score (%) does not match calculated score (%) from components', 
            NEW.score, calculated_score;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update partner trust score
CREATE OR REPLACE FUNCTION update_partner_trust_score()
RETURNS TRIGGER AS $$
BEGIN
    -- Update partner trust score when new trust score record is created
    UPDATE partners 
    SET trust_score = NEW.score,
        updated_at = NOW()
    WHERE id = NEW.partner_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to validate SLA deadline
CREATE OR REPLACE FUNCTION validate_sla_deadline()
RETURNS TRIGGER AS $$
BEGIN
    -- Ensure SLA deadline is in the future
    IF NEW.sla_deadline <= NOW() THEN
        RAISE EXCEPTION 'SLA deadline must be in the future';
    END IF;
    
    -- Ensure SLA deadline is reasonable (not more than 30 days)
    IF NEW.sla_deadline > (NOW() + INTERVAL '30 days') THEN
        RAISE EXCEPTION 'SLA deadline cannot be more than 30 days in the future';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create updated_at triggers for all tables with updated_at column
CREATE TRIGGER trigger_partners_updated_at
    BEFORE UPDATE ON partners
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_vehicles_updated_at
    BEFORE UPDATE ON vehicles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_parcels_updated_at
    BEFORE UPDATE ON parcels
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_system_config_updated_at
    BEFORE UPDATE ON system_config
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create audit triggers for all main tables
CREATE TRIGGER trigger_partners_audit
    AFTER INSERT OR UPDATE OR DELETE ON partners
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_users_audit
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_drivers_audit
    AFTER INSERT OR UPDATE OR DELETE ON drivers
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_vehicles_audit
    AFTER INSERT OR UPDATE OR DELETE ON vehicles
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_parcels_audit
    AFTER INSERT OR UPDATE OR DELETE ON parcels
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_custody_records_audit
    AFTER INSERT OR UPDATE OR DELETE ON custody_records
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_consolidation_decisions_audit
    AFTER INSERT OR UPDATE OR DELETE ON consolidation_decisions
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_trust_score_records_audit
    AFTER INSERT OR UPDATE OR DELETE ON trust_score_records
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER trigger_system_config_audit
    AFTER INSERT OR UPDATE OR DELETE ON system_config
    FOR EACH ROW
    EXECUTE FUNCTION create_audit_log();

-- Create validation triggers
CREATE TRIGGER trigger_vehicles_validate_capacity
    BEFORE INSERT OR UPDATE ON vehicles
    FOR EACH ROW
    EXECUTE FUNCTION validate_vehicle_capacity();

CREATE TRIGGER trigger_trust_score_validate_components
    BEFORE INSERT OR UPDATE ON trust_score_records
    FOR EACH ROW
    EXECUTE FUNCTION validate_trust_score_components();

CREATE TRIGGER trigger_trust_score_update_partner
    AFTER INSERT ON trust_score_records
    FOR EACH ROW
    EXECUTE FUNCTION update_partner_trust_score();

CREATE TRIGGER trigger_parcels_validate_sla
    BEFORE INSERT OR UPDATE ON parcels
    FOR EACH ROW
    EXECUTE FUNCTION validate_sla_deadline();

-- Create function and trigger for automatic parcel status updates
CREATE OR REPLACE FUNCTION update_parcel_status_on_custody()
RETURNS TRIGGER AS $$
BEGIN
    -- Update parcel status based on custody transfer type
    CASE NEW.transfer_type
        WHEN 'PICKUP' THEN
            UPDATE parcels SET status = 'IN_TRANSIT' WHERE id = NEW.parcel_id;
        WHEN 'DELIVERY' THEN
            UPDATE parcels SET status = 'DELIVERED' WHERE id = NEW.parcel_id;
        WHEN 'CONSOLIDATION' THEN
            UPDATE parcels SET status = 'ASSIGNED' WHERE id = NEW.parcel_id;
        ELSE
            -- No status change for other transfer types
    END CASE;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_custody_update_parcel_status
    AFTER INSERT ON custody_records
    FOR EACH ROW
    EXECUTE FUNCTION update_parcel_status_on_custody();