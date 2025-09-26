-- Add notification system for real-time alerts and communications
-- This migration adds notification functionality for the application

-- Create notification_templates table for email/SMS templates
CREATE TABLE IF NOT EXISTS notification_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_key VARCHAR(100) NOT NULL,
    template_type VARCHAR(20) NOT NULL CHECK (template_type IN ('email', 'sms', 'push', 'webhook')),
    subject VARCHAR(255),
    body TEXT NOT NULL,
    variables JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create notifications table for tracking sent notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    user_id UUID,
    notification_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'read')),
    delivery_method VARCHAR(20) NOT NULL CHECK (delivery_method IN ('email', 'sms', 'push', 'in_app', 'webhook')),
    recipient_email VARCHAR(255),
    recipient_phone VARCHAR(20),
    sent_at TIMESTAMP,
    delivered_at TIMESTAMP,
    read_at TIMESTAMP,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create user_notification_preferences table for user notification settings
CREATE TABLE IF NOT EXISTS user_notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    notification_type VARCHAR(50) NOT NULL,
    email_enabled BOOLEAN DEFAULT true,
    sms_enabled BOOLEAN DEFAULT false,
    push_enabled BOOLEAN DEFAULT true,
    in_app_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for notification_templates
CREATE INDEX IF NOT EXISTS idx_notification_templates_template_key ON notification_templates(template_key);
CREATE INDEX IF NOT EXISTS idx_notification_templates_template_type ON notification_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_notification_templates_is_active ON notification_templates(is_active);

-- Create indexes for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_business_id ON notifications(business_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_notification_type ON notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_delivery_method ON notifications(delivery_method);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_email ON notifications(recipient_email);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

-- Create composite indexes for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_business_status ON notifications(business_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_status ON notifications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_type_status ON notifications(notification_type, status);

-- Create indexes for user_notification_preferences
CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_user_id ON user_notification_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notification_preferences_notification_type ON user_notification_preferences(notification_type);

-- Create triggers to update updated_at timestamps
CREATE TRIGGER update_notification_templates_updated_at 
    BEFORE UPDATE ON notification_templates 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notifications_updated_at 
    BEFORE UPDATE ON notifications 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_notification_preferences_updated_at 
    BEFORE UPDATE ON user_notification_preferences 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints
ALTER TABLE notifications 
    ADD CONSTRAINT fk_notifications_business_id 
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE;

ALTER TABLE notifications 
    ADD CONSTRAINT fk_notifications_user_id 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE user_notification_preferences 
    ADD CONSTRAINT fk_user_notification_preferences_user_id 
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Add unique constraints
ALTER TABLE notification_templates 
    ADD CONSTRAINT uk_notification_templates_key_type 
    UNIQUE (template_key, template_type);

ALTER TABLE user_notification_preferences 
    ADD CONSTRAINT uk_user_notification_preferences_user_type 
    UNIQUE (user_id, notification_type);

-- Insert default notification templates
INSERT INTO notification_templates (template_key, template_type, subject, body, variables, is_active) VALUES
('welcome_email', 'email', 'Welcome to BizSecure Portal', 'Welcome {{user_name}}! Your account has been created successfully. You can now access the BizSecure Portal.', '{"user_name": "string"}', true),
('password_reset', 'email', 'Password Reset Request', 'Hello {{user_name}}, you requested a password reset. Click the link to reset your password: {{reset_link}}', '{"user_name": "string", "reset_link": "string"}', true),
('invoice_created', 'email', 'New Invoice Created - {{invoice_number}}', 'A new invoice {{invoice_number}} has been created for {{client_name}} with a total amount of {{total_amount}}.', '{"invoice_number": "string", "client_name": "string", "total_amount": "string"}', true),
('quote_created', 'email', 'New Quote Created - {{quote_number}}', 'A new quote {{quote_number}} has been created for {{client_name}} with a total amount of {{total_amount}}.', '{"quote_number": "string", "client_name": "string", "total_amount": "string"}', true),
('payment_received', 'email', 'Payment Received - {{invoice_number}}', 'Payment of {{payment_amount}} has been received for invoice {{invoice_number}}.', '{"invoice_number": "string", "payment_amount": "string"}', true),
('low_stock_alert', 'email', 'Low Stock Alert - {{product_name}}', 'Product {{product_name}} is running low on stock. Current quantity: {{current_quantity}}, Alert threshold: {{alert_threshold}}.', '{"product_name": "string", "current_quantity": "number", "alert_threshold": "number"}', true),
('system_maintenance', 'email', 'Scheduled System Maintenance', 'The system will be under maintenance on {{maintenance_date}} from {{start_time}} to {{end_time}}. Please plan accordingly.', '{"maintenance_date": "string", "start_time": "string", "end_time": "string"}', true)
ON CONFLICT (template_key, template_type) DO NOTHING;

-- Add comments to document the tables
COMMENT ON TABLE notification_templates IS 'Templates for various notification types';
COMMENT ON TABLE notifications IS 'Log of all notifications sent to users';
COMMENT ON TABLE user_notification_preferences IS 'User preferences for notification delivery methods';

COMMENT ON COLUMN notification_templates.template_key IS 'Unique identifier for the template';
COMMENT ON COLUMN notification_templates.template_type IS 'Type of notification (email, sms, etc.)';
COMMENT ON COLUMN notification_templates.variables IS 'JSON object defining template variables';

COMMENT ON COLUMN notifications.notification_type IS 'Type of notification being sent';
COMMENT ON COLUMN notifications.data IS 'Additional data for the notification';
COMMENT ON COLUMN notifications.recipient_email IS 'Email address of the recipient';
COMMENT ON COLUMN notifications.recipient_phone IS 'Phone number of the recipient';
COMMENT ON COLUMN notifications.error_message IS 'Error message if notification failed';

COMMENT ON COLUMN user_notification_preferences.notification_type IS 'Type of notification preference';
COMMENT ON COLUMN user_notification_preferences.email_enabled IS 'Whether email notifications are enabled';
COMMENT ON COLUMN user_notification_preferences.sms_enabled IS 'Whether SMS notifications are enabled';
COMMENT ON COLUMN user_notification_preferences.push_enabled IS 'Whether push notifications are enabled';
COMMENT ON COLUMN user_notification_preferences.in_app_enabled IS 'Whether in-app notifications are enabled';
