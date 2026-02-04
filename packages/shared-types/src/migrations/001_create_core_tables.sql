-- Thuranth Platform Database Schema
-- Migration 001: Create Core Tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Partners table
CREATE TABLE partners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('LOGISTICS_PROVIDER', 'DELIVERY_PARTNER', 'WAREHOUSE_OPERATOR')),
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    trust_score DECIMAL(5,2) NOT NULL DEFAULT 50.00 CHECK (trust_score >= 0 AND trust_score <= 100),
    is_active BOOLEAN NOT NULL DEFAULT true,
    contract_details JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('DISPATCHER', 'DRIVER', 'ADMIN', 'PARTNER')),
    partner_id UUID REFERENCES partners(id),
    permissions JSONB NOT NULL DEFAULT '[]',
    is_active BOOLEAN NOT NULL DEFAULT true,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Drivers table (extends users)
CREATE TABLE drivers (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    phone_number VARCHAR(20) NOT NULL,
    vehicle_ids UUID[] NOT NULL DEFAULT '{}',
    current_vehicle_id UUID,
    trust_score DECIMAL(5,2) NOT NULL DEFAULT 50.00 CHECK (trust_score >= 0 AND trust_score <= 100),
    is_on_duty BOOLEAN NOT NULL DEFAULT false
);

-- Vehicles table
CREATE TABLE vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id UUID NOT NULL REFERENCES drivers(id),
    partner_id UUID NOT NULL REFERENCES partners(id),
    type VARCHAR(2) NOT NULL CHECK (type IN ('2W', '4W')),
    license_plate VARCHAR(20) NOT NULL UNIQUE,
    max_weight DECIMAL(8,2) NOT NULL CHECK (max_weight > 0),
    max_volume DECIMAL(12,2) NOT NULL CHECK (max_volume > 0),
    current_weight DECIMAL(8,2) NOT NULL DEFAULT 0 CHECK (current_weight >= 0),
    current_volume DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (current_volume >= 0),
    current_location JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'IDLE' CHECK (status IN ('IDLE', 'ACTIVE', 'MAINTENANCE', 'OFFLINE')),
    current_route JSONB,
    assigned_parcels UUID[] NOT NULL DEFAULT '{}',
    trust_score DECIMAL(5,2) NOT NULL DEFAULT 50.00 CHECK (trust_score >= 0 AND trust_score <= 100),
    last_location_update TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_current_weight CHECK (current_weight <= max_weight),
    CONSTRAINT chk_current_volume CHECK (current_volume <= max_volume)
);

-- Parcels table
CREATE TABLE parcels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tracking_number VARCHAR(50) NOT NULL UNIQUE,
    sender_id UUID NOT NULL,
    recipient_id UUID NOT NULL,
    pickup_location JSONB NOT NULL,
    delivery_location JSONB NOT NULL,
    dimensions JSONB NOT NULL,
    weight DECIMAL(8,2) NOT NULL CHECK (weight > 0 AND weight <= 1000),
    sla_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    priority VARCHAR(10) NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED')),
    special_instructions TEXT,
    value DECIMAL(12,2) CHECK (value > 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sla_future CHECK (sla_deadline > created_at)
);

-- Custody records table
CREATE TABLE custody_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id UUID NOT NULL REFERENCES parcels(id),
    from_entity VARCHAR(255) NOT NULL,
    to_entity VARCHAR(255) NOT NULL,
    transfer_type VARCHAR(20) NOT NULL CHECK (transfer_type IN ('PICKUP', 'DELIVERY', 'CONSOLIDATION', 'RETURN')),
    location JSONB NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    signature TEXT,
    photo TEXT,
    notes TEXT CHECK (LENGTH(notes) <= 1000),
    blockchain_tx_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Consolidation decisions table
CREATE TABLE consolidation_decisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL,
    parcel_id UUID NOT NULL REFERENCES parcels(id),
    vehicle_id UUID REFERENCES vehicles(id),
    requested_by UUID NOT NULL REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    decision VARCHAR(10) NOT NULL CHECK (decision IN ('APPROVE', 'REJECT', 'PENDING')),
    constraint_analysis JSONB NOT NULL,
    confidence_score DECIMAL(5,2) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
    estimated_savings JSONB,
    risk_assessment JSONB NOT NULL,
    override_reason TEXT CHECK (LENGTH(override_reason) <= 500),
    shadow_mode BOOLEAN NOT NULL DEFAULT false,
    executed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE
);

-- Trust score records table
CREATE TABLE trust_score_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_id UUID NOT NULL REFERENCES partners(id),
    score DECIMAL(5,2) NOT NULL CHECK (score >= 0 AND score <= 100),
    components JSONB NOT NULL,
    calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
    evidence JSONB NOT NULL DEFAULT '[]',
    CONSTRAINT chk_valid_until_future CHECK (valid_until > calculated_at)
);

-- Performance evidence table
CREATE TABLE performance_evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trust_score_record_id UUID NOT NULL REFERENCES trust_score_records(id),
    partner_id UUID NOT NULL REFERENCES partners(id),
    type VARCHAR(30) NOT NULL CHECK (type IN (
        'ON_TIME_DELIVERY', 'SLA_COMPLIANCE', 'ACCEPTANCE_RATE', 'COMPLETION_RATE',
        'CUSTOMER_FEEDBACK', 'DAMAGE_RATE', 'RESPONSE_TIME', 'COMMUNICATION_QUALITY'
    )),
    value DECIMAL(5,2) NOT NULL CHECK (value >= 0 AND value <= 100),
    weight DECIMAL(3,2) NOT NULL CHECK (weight >= 0 AND weight <= 1),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    description TEXT NOT NULL CHECK (LENGTH(description) <= 500),
    source VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- System configuration table
CREATE TABLE system_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(100) NOT NULL UNIQUE,
    value JSONB NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Audit log table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'READ')),
    user_id UUID REFERENCES users(id),
    changes JSONB,
    metadata JSONB,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);