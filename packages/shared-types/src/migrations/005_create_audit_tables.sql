-- Migration: Create audit logging tables
-- Description: Creates tables for comprehensive audit logging and compliance tracking

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN (
        'CREATE', 'READ', 'UPDATE', 'DELETE', 
        'APPROVE', 'REJECT', 'OVERRIDE', 
        'LOGIN', 'LOGOUT', 'CONFIGURATION_CHANGE'
    )),
    resource VARCHAR(255) NOT NULL,
    resource_id VARCHAR(255) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    ip_address INET NOT NULL,
    user_agent TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    session_id VARCHAR(255),
    correlation_id VARCHAR(255),
    request_id VARCHAR(255)
);

-- Create compliance_violations table
CREATE TABLE IF NOT EXISTS compliance_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'UNAUTHORIZED_ACCESS', 'DATA_MODIFICATION', 
        'SLA_VIOLATION', 'POLICY_BREACH', 'SECURITY_INCIDENT'
    )),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    description TEXT NOT NULL,
    audit_log_id UUID NOT NULL REFERENCES audit_logs(id) ON DELETE CASCADE,
    detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution TEXT,
    assigned_to VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for audit_logs table
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id_timestamp ON audit_logs(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_timestamp ON audit_logs(action, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_resource_id ON audit_logs(resource, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_session_id ON audit_logs(session_id) WHERE session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_correlation_id ON audit_logs(correlation_id) WHERE correlation_id IS NOT NULL;

-- Create indexes for compliance_violations table
CREATE INDEX IF NOT EXISTS idx_compliance_violations_type_severity ON compliance_violations(type, severity);
CREATE INDEX IF NOT EXISTS idx_compliance_violations_detected_at ON compliance_violations(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_compliance_violations_resolved_at ON compliance_violations(resolved_at) WHERE resolved_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_compliance_violations_audit_log_id ON compliance_violations(audit_log_id);

-- Create partial indexes for performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_unresolved_violations ON audit_logs(id) 
WHERE id IN (SELECT audit_log_id FROM compliance_violations WHERE resolved_at IS NULL);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for compliance_violations updated_at
CREATE TRIGGER update_compliance_violations_updated_at 
    BEFORE UPDATE ON compliance_violations 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create view for audit summary statistics
CREATE OR REPLACE VIEW audit_summary_stats AS
SELECT 
    DATE_TRUNC('day', timestamp) as date,
    COUNT(*) as total_logs,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT resource) as unique_resources,
    jsonb_object_agg(action, action_count) as action_breakdown
FROM (
    SELECT 
        timestamp,
        user_id,
        resource,
        action,
        COUNT(*) as action_count
    FROM audit_logs 
    GROUP BY DATE_TRUNC('day', timestamp), user_id, resource, action
) subquery
GROUP BY DATE_TRUNC('day', timestamp)
ORDER BY date DESC;

-- Create view for compliance violations summary
CREATE OR REPLACE VIEW compliance_violations_summary AS
SELECT 
    DATE_TRUNC('day', detected_at) as date,
    type,
    severity,
    COUNT(*) as violation_count,
    COUNT(CASE WHEN resolved_at IS NOT NULL THEN 1 END) as resolved_count,
    COUNT(CASE WHEN resolved_at IS NULL THEN 1 END) as unresolved_count,
    AVG(CASE 
        WHEN resolved_at IS NOT NULL 
        THEN EXTRACT(EPOCH FROM (resolved_at - detected_at)) / 3600 
    END) as avg_resolution_hours
FROM compliance_violations
GROUP BY DATE_TRUNC('day', detected_at), type, severity
ORDER BY date DESC, severity DESC;

-- Grant permissions (adjust as needed for your user roles)
-- GRANT SELECT, INSERT ON audit_logs TO audit_service_role;
-- GRANT SELECT, INSERT, UPDATE ON compliance_violations TO audit_service_role;
-- GRANT SELECT ON audit_summary_stats TO audit_service_role;
-- GRANT SELECT ON compliance_violations_summary TO audit_service_role;

-- Add comments for documentation
COMMENT ON TABLE audit_logs IS 'Comprehensive audit log for all system actions and decisions';
COMMENT ON TABLE compliance_violations IS 'Compliance violations detected from audit logs';
COMMENT ON COLUMN audit_logs.details IS 'JSON object containing before/after snapshots and metadata';
COMMENT ON COLUMN audit_logs.correlation_id IS 'ID to correlate related actions across services';
COMMENT ON COLUMN audit_logs.request_id IS 'Unique identifier for the originating request';
COMMENT ON VIEW audit_summary_stats IS 'Daily summary statistics for audit logs';
COMMENT ON VIEW compliance_violations_summary IS 'Daily summary statistics for compliance violations';