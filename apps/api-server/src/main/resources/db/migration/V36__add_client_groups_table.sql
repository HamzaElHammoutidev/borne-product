-- ============================================================================
-- Flyway Migration: Add Client Groups Table
-- Version: V2
-- Description: Creates client_groups table for organizing and segmenting clients
-- Author: BizSecure Engineering Team
-- Date: October 10, 2025
-- ============================================================================

-- Create client_groups table
CREATE TABLE IF NOT EXISTS client_groups (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Tenant context
    business_id UUID NOT NULL,
    
    -- Group information
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    group_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    
    -- UI metadata
    color VARCHAR(7),          -- Hex color code for display (e.g., #FF5733)
    icon VARCHAR(50),          -- Icon identifier (e.g., "users", "star", "building")
    sort_order INTEGER NOT NULL DEFAULT 0,
    
    -- Dynamic criteria for AUTO groups (future feature)
    criteria TEXT,             -- JSON-encoded filter criteria
    
    -- Statistics
    member_count INTEGER NOT NULL DEFAULT 0,
    
    -- Status
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Audit fields
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_by UUID,
    
    -- Constraints
    CONSTRAINT uq_group_name_per_business UNIQUE(business_id, name),
    CONSTRAINT chk_group_type CHECK (group_type IN ('MANUAL', 'AUTO', 'SYSTEM')),
    CONSTRAINT chk_member_count CHECK (member_count >= 0),
    CONSTRAINT fk_groups_business FOREIGN KEY (business_id) 
        REFERENCES businesses(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX idx_client_groups_business_id ON client_groups(business_id);
CREATE INDEX idx_client_groups_is_active ON client_groups(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_client_groups_group_type ON client_groups(group_type);
CREATE INDEX idx_client_groups_sort_order ON client_groups(sort_order);
CREATE INDEX idx_client_groups_name ON client_groups(name);

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_client_groups_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_client_groups_updated_at
    BEFORE UPDATE ON client_groups
    FOR EACH ROW
    EXECUTE FUNCTION update_client_groups_updated_at();

-- Add comments for documentation
COMMENT ON TABLE client_groups IS 'Client groups for organizing and segmenting clients. Supports manual and automatic grouping.';
COMMENT ON COLUMN client_groups.business_id IS 'Tenant ID - group belongs to this business';
COMMENT ON COLUMN client_groups.name IS 'Group name (unique within business)';
COMMENT ON COLUMN client_groups.group_type IS 'MANUAL: manually managed, AUTO: dynamic based on criteria, SYSTEM: platform-managed';
COMMENT ON COLUMN client_groups.color IS 'Hex color code for UI display (e.g., #FF5733)';
COMMENT ON COLUMN client_groups.icon IS 'Icon identifier for UI (e.g., users, star, building)';
COMMENT ON COLUMN client_groups.sort_order IS 'Display order in UI (ascending)';
COMMENT ON COLUMN client_groups.criteria IS 'JSON-encoded filter criteria for AUTO groups (future feature)';
COMMENT ON COLUMN client_groups.member_count IS 'Cached count of members (updated by triggers/service)';
COMMENT ON COLUMN client_groups.is_active IS 'Soft delete flag. FALSE means group is deleted.';

-- ============================================================================
-- End of migration
-- ============================================================================

