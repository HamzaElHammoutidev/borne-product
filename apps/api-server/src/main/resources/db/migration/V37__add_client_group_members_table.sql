-- ============================================================================
-- Flyway Migration: Add Client Group Members Junction Table
-- Version: V3
-- Description: Creates client_group_members table for many-to-many relationship
--              between clients and groups
-- Author: BizSecure Engineering Team
-- Date: October 10, 2025
-- ============================================================================

-- Create client_group_members junction table
CREATE TABLE IF NOT EXISTS client_group_members (
    -- Primary key
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Many-to-many relationship
    group_id UUID NOT NULL,
    client_id UUID NOT NULL,
    
    -- Membership metadata
    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    added_by UUID,
    
    -- Constraints
    CONSTRAINT uq_client_group_membership UNIQUE(group_id, client_id),
    CONSTRAINT fk_group_members_group FOREIGN KEY (group_id) 
        REFERENCES client_groups(id) ON DELETE CASCADE,
    CONSTRAINT fk_group_members_client FOREIGN KEY (client_id) 
        REFERENCES clients(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX idx_group_members_group_id ON client_group_members(group_id);
CREATE INDEX idx_group_members_client_id ON client_group_members(client_id);
CREATE INDEX idx_group_members_added_at ON client_group_members(added_at DESC);

-- Create trigger to update group member_count when members are added/removed
CREATE OR REPLACE FUNCTION update_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Increment member count
        UPDATE client_groups 
        SET member_count = member_count + 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.group_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Decrement member count
        UPDATE client_groups 
        SET member_count = GREATEST(member_count - 1, 0),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = OLD.group_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_group_member_count_on_insert
    AFTER INSERT ON client_group_members
    FOR EACH ROW
    EXECUTE FUNCTION update_group_member_count();

CREATE TRIGGER trigger_update_group_member_count_on_delete
    AFTER DELETE ON client_group_members
    FOR EACH ROW
    EXECUTE FUNCTION update_group_member_count();

-- Add comments for documentation
COMMENT ON TABLE client_group_members IS 'Junction table for many-to-many relationship between clients and groups';
COMMENT ON COLUMN client_group_members.group_id IS 'Foreign key to client_groups table';
COMMENT ON COLUMN client_group_members.client_id IS 'Foreign key to clients table';
COMMENT ON COLUMN client_group_members.added_at IS 'Timestamp when client was added to group';
COMMENT ON COLUMN client_group_members.added_by IS 'User who added the client to the group';

-- ============================================================================
-- End of migration
-- ============================================================================

