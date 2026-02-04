-- Thuranth Platform Database Schema
-- Migration 002: Create Performance Indexes

-- Partners indexes
CREATE INDEX idx_partners_type ON partners(type);
CREATE INDEX idx_partners_trust_score ON partners(trust_score);
CREATE INDEX idx_partners_is_active ON partners(is_active);
CREATE INDEX idx_partners_created_at ON partners(created_at);

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_partner_id ON users(partner_id);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Drivers indexes
CREATE INDEX idx_drivers_license_number ON drivers(license_number);
CREATE INDEX idx_drivers_phone_number ON drivers(phone_number);
CREATE INDEX idx_drivers_current_vehicle_id ON drivers(current_vehicle_id);
CREATE INDEX idx_drivers_trust_score ON drivers(trust_score);
CREATE INDEX idx_drivers_is_on_duty ON drivers(is_on_duty);

-- Vehicles indexes
CREATE INDEX idx_vehicles_driver_id ON vehicles(driver_id);
CREATE INDEX idx_vehicles_partner_id ON vehicles(partner_id);
CREATE INDEX idx_vehicles_type ON vehicles(type);
CREATE INDEX idx_vehicles_license_plate ON vehicles(license_plate);
CREATE INDEX idx_vehicles_status ON vehicles(status);
CREATE INDEX idx_vehicles_trust_score ON vehicles(trust_score);
CREATE INDEX idx_vehicles_last_location_update ON vehicles(last_location_update);
CREATE INDEX idx_vehicles_created_at ON vehicles(created_at);

-- GIN index for current_location JSONB queries
CREATE INDEX idx_vehicles_current_location_gin ON vehicles USING GIN (current_location);

-- Composite index for active vehicles with capacity
CREATE INDEX idx_vehicles_active_capacity ON vehicles(status, current_weight, current_volume) 
WHERE status = 'ACTIVE';

-- Parcels indexes
CREATE INDEX idx_parcels_tracking_number ON parcels(tracking_number);
CREATE INDEX idx_parcels_sender_id ON parcels(sender_id);
CREATE INDEX idx_parcels_recipient_id ON parcels(recipient_id);
CREATE INDEX idx_parcels_status ON parcels(status);
CREATE INDEX idx_parcels_priority ON parcels(priority);
CREATE INDEX idx_parcels_sla_deadline ON parcels(sla_deadline);
CREATE INDEX idx_parcels_created_at ON parcels(created_at);
CREATE INDEX idx_parcels_weight ON parcels(weight);

-- GIN indexes for JSONB location queries
CREATE INDEX idx_parcels_pickup_location_gin ON parcels USING GIN (pickup_location);
CREATE INDEX idx_parcels_delivery_location_gin ON parcels USING GIN (delivery_location);

-- Composite index for pending parcels by priority and SLA
CREATE INDEX idx_parcels_pending_priority_sla ON parcels(status, priority, sla_deadline) 
WHERE status = 'PENDING';

-- Custody records indexes
CREATE INDEX idx_custody_records_parcel_id ON custody_records(parcel_id);
CREATE INDEX idx_custody_records_transfer_type ON custody_records(transfer_type);
CREATE INDEX idx_custody_records_timestamp ON custody_records(timestamp);
CREATE INDEX idx_custody_records_blockchain_tx_id ON custody_records(blockchain_tx_id);

-- GIN index for location JSONB queries
CREATE INDEX idx_custody_records_location_gin ON custody_records USING GIN (location);

-- Consolidation decisions indexes
CREATE INDEX idx_consolidation_decisions_request_id ON consolidation_decisions(request_id);
CREATE INDEX idx_consolidation_decisions_parcel_id ON consolidation_decisions(parcel_id);
CREATE INDEX idx_consolidation_decisions_vehicle_id ON consolidation_decisions(vehicle_id);
CREATE INDEX idx_consolidation_decisions_requested_by ON consolidation_decisions(requested_by);
CREATE INDEX idx_consolidation_decisions_approved_by ON consolidation_decisions(approved_by);
CREATE INDEX idx_consolidation_decisions_decision ON consolidation_decisions(decision);
CREATE INDEX idx_consolidation_decisions_confidence_score ON consolidation_decisions(confidence_score);
CREATE INDEX idx_consolidation_decisions_shadow_mode ON consolidation_decisions(shadow_mode);
CREATE INDEX idx_consolidation_decisions_created_at ON consolidation_decisions(created_at);
CREATE INDEX idx_consolidation_decisions_executed_at ON consolidation_decisions(executed_at);

-- GIN indexes for JSONB analysis queries
CREATE INDEX idx_consolidation_decisions_constraint_analysis_gin ON consolidation_decisions USING GIN (constraint_analysis);
CREATE INDEX idx_consolidation_decisions_risk_assessment_gin ON consolidation_decisions USING GIN (risk_assessment);

-- Composite index for pending decisions
CREATE INDEX idx_consolidation_decisions_pending ON consolidation_decisions(decision, created_at) 
WHERE decision = 'PENDING';

-- Trust score records indexes
CREATE INDEX idx_trust_score_records_partner_id ON trust_score_records(partner_id);
CREATE INDEX idx_trust_score_records_score ON trust_score_records(score);
CREATE INDEX idx_trust_score_records_calculated_at ON trust_score_records(calculated_at);
CREATE INDEX idx_trust_score_records_valid_until ON trust_score_records(valid_until);

-- GIN index for components JSONB queries
CREATE INDEX idx_trust_score_records_components_gin ON trust_score_records USING GIN (components);

-- Composite index for current valid scores
CREATE INDEX idx_trust_score_records_current ON trust_score_records(partner_id, valid_until, calculated_at) 
WHERE valid_until > NOW();

-- Performance evidence indexes
CREATE INDEX idx_performance_evidence_trust_score_record_id ON performance_evidence(trust_score_record_id);
CREATE INDEX idx_performance_evidence_partner_id ON performance_evidence(partner_id);
CREATE INDEX idx_performance_evidence_type ON performance_evidence(type);
CREATE INDEX idx_performance_evidence_timestamp ON performance_evidence(timestamp);
CREATE INDEX idx_performance_evidence_value ON performance_evidence(value);
CREATE INDEX idx_performance_evidence_source ON performance_evidence(source);

-- Composite index for recent evidence by partner and type
CREATE INDEX idx_performance_evidence_partner_type_timestamp ON performance_evidence(partner_id, type, timestamp DESC);

-- System configuration indexes
CREATE INDEX idx_system_config_key ON system_config(key);
CREATE INDEX idx_system_config_category ON system_config(category);
CREATE INDEX idx_system_config_is_active ON system_config(is_active);
CREATE INDEX idx_system_config_created_by ON system_config(created_by);

-- Audit logs indexes
CREATE INDEX idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Composite index for entity audit trail
CREATE INDEX idx_audit_logs_entity_trail ON audit_logs(entity_type, entity_id, timestamp DESC);

-- GIN indexes for JSONB queries
CREATE INDEX idx_audit_logs_changes_gin ON audit_logs USING GIN (changes);
CREATE INDEX idx_audit_logs_metadata_gin ON audit_logs USING GIN (metadata);