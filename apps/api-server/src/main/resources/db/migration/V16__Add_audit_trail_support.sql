-- Add audit trail support for tracking changes
-- This migration adds audit trail functionality to track data changes

-- Create audit_logs table for tracking all data changes
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name VARCHAR(100) NOT NULL,
    record_id UUID NOT NULL,
    operation_type VARCHAR(20) NOT NULL CHECK (operation_type IN ('INSERT', 'UPDATE', 'DELETE')),
    old_values JSONB,
    new_values JSONB,
    changed_by UUID,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    business_id UUID,
    ip_address INET,
    user_agent TEXT
);

-- Create indexes for audit_logs table
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_operation_type ON audit_logs(operation_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_changed_by ON audit_logs(changed_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_changed_at ON audit_logs(changed_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_business_id ON audit_logs(business_id);

-- Create composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_business_changed_at ON audit_logs(business_id, changed_at);

-- Add foreign key constraints
ALTER TABLE audit_logs 
    ADD CONSTRAINT fk_audit_logs_changed_by 
    FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE audit_logs 
    ADD CONSTRAINT fk_audit_logs_business_id 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

-- Create system_settings table for application configuration
CREATE TABLE IF NOT EXISTS system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT,
    setting_type VARCHAR(20) DEFAULT 'string' CHECK (setting_type IN ('string', 'number', 'boolean', 'json')),
    description TEXT,
    is_encrypted BOOLEAN DEFAULT false,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create trigger to update updated_at timestamp for system_settings
CREATE TRIGGER update_system_settings_updated_at 
    BEFORE UPDATE ON system_settings 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default system settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, description, is_encrypted) VALUES
('app.version', '1.0.0', 'string', 'Application version', false),
('app.name', 'BizSecure Portal', 'string', 'Application name', false),
('app.environment', 'development', 'string', 'Application environment', false),
('security.password.min_length', '8', 'number', 'Minimum password length', false),
('security.password.require_special_chars', 'true', 'boolean', 'Require special characters in passwords', false),
('business.max_users', '10', 'number', 'Maximum users per business for free plan', false),
('business.max_clients', '100', 'number', 'Maximum clients per business for free plan', false),
('notification.email.enabled', 'true', 'boolean', 'Enable email notifications', false),
('notification.sms.enabled', 'false', 'boolean', 'Enable SMS notifications', false),
('backup.enabled', 'true', 'boolean', 'Enable automatic backups', false),
('backup.retention_days', '30', 'number', 'Backup retention period in days', false)
ON CONFLICT (setting_key) DO NOTHING;

-- Create indexes for system_settings
CREATE INDEX IF NOT EXISTS idx_system_settings_setting_key ON system_settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_system_settings_setting_type ON system_settings(setting_type);

-- Add comments to document the tables
COMMENT ON TABLE audit_logs IS 'Audit trail for tracking all data changes in the system';
COMMENT ON TABLE system_settings IS 'System-wide configuration settings';

COMMENT ON COLUMN audit_logs.table_name IS 'Name of the table that was modified';
COMMENT ON COLUMN audit_logs.record_id IS 'ID of the record that was modified';
COMMENT ON COLUMN audit_logs.operation_type IS 'Type of operation performed';
COMMENT ON COLUMN audit_logs.old_values IS 'Previous values (for UPDATE/DELETE operations)';
COMMENT ON COLUMN audit_logs.new_values IS 'New values (for INSERT/UPDATE operations)';
COMMENT ON COLUMN audit_logs.changed_by IS 'User who performed the change';
COMMENT ON COLUMN audit_logs.business_id IS 'Business context of the change';

COMMENT ON COLUMN system_settings.setting_key IS 'Unique key for the setting';
COMMENT ON COLUMN system_settings.setting_value IS 'Value of the setting';
COMMENT ON COLUMN system_settings.setting_type IS 'Data type of the setting value';
COMMENT ON COLUMN system_settings.is_encrypted IS 'Whether the setting value is encrypted';
