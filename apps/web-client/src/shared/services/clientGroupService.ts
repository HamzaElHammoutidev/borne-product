import fetchApi from './api';
import { toast } from 'sonner';

/**
 * Client Group type (matching backend ClientGroupResponse)
 */
export interface ClientGroup {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  groupType: string;
  color?: string;
  icon?: string;
  tags?: string[];
  memberCount: number;
  sortOrder?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

/**
 * Client Group Member
 */
export interface GroupMember {
  id: string;
  groupId: string;
  clientId: string;
  clientName: string;
  addedAt: string;
  addedBy?: string;
}

/**
 * Create client group request
 */
export interface CreateGroupRequest {
  name: string;
  description?: string;
  groupType?: string;
  color?: string;
  icon?: string;
  tags?: string[];
  sortOrder?: number;
}

/**
 * Update client group request
 */
export interface UpdateGroupRequest {
  name?: string;
  description?: string;
  groupType?: string;
  color?: string;
  icon?: string;
  tags?: string[];
  sortOrder?: number;
}

/**
 * Add clients to group request
 */
export interface AddClientsToGroupRequest {
  clientIds: string[];
}

/**
 * Remove clients from group request
 */
export interface RemoveClientsFromGroupRequest {
  clientIds: string[];
}

/**
 * Client Group Service for managing client segmentation
 * 
 * Features:
 * - CRUD operations for groups
 * - Member management (add/remove clients)
 * - Multi-tenancy support
 * - Idempotency support
 * - Error handling
 */
class ClientGroupService {
  private readonly baseUrl = '/v1/clients/groups';

  /**
   * Get all client groups
   */
  async getGroups(): Promise<ClientGroup[]> {
    try {
      const response = await fetchApi(this.baseUrl);
      return response;
    } catch (error) {
      this.handleError(error, 'Failed to fetch client groups');
      throw error;
    }
  }

  /**
   * Get a single group by ID
   */
  async getGroup(groupId: string): Promise<ClientGroup> {
    try {
      if (!groupId) {
        throw new Error('Group ID is required');
      }
      
      const group = await fetchApi(`${this.baseUrl}/${groupId}`);
      return group;
    } catch (error) {
      this.handleError(error, `Failed to fetch group ${groupId}`);
      throw error;
    }
  }

  /**
   * Create a new client group (with idempotency)
   */
  async createGroup(groupData: CreateGroupRequest): Promise<ClientGroup> {
    try {
      this.validateGroupData(groupData);
      
      const idempotencyKey = this.generateIdempotencyKey();
      
      const group = await fetchApi(this.baseUrl, {
        method: 'POST',
        body: JSON.stringify(groupData),
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
      });
      
      toast.success('Group created successfully', {
        description: `Group "${group.name}" has been created.`,
      });
      
      return group;
    } catch (error) {
      this.handleError(error, 'Failed to create group');
      throw error;
    }
  }

  /**
   * Update an existing group (with idempotency)
   */
  async updateGroup(groupId: string, groupData: UpdateGroupRequest): Promise<ClientGroup> {
    try {
      if (!groupId) {
        throw new Error('Group ID is required');
      }
      
      const idempotencyKey = this.generateIdempotencyKey();
      
      const group = await fetchApi(`${this.baseUrl}/${groupId}`, {
        method: 'PUT',
        body: JSON.stringify(groupData),
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
      });
      
      toast.success('Group updated successfully', {
        description: `Group "${group.name}" has been updated.`,
      });
      
      return group;
    } catch (error) {
      this.handleError(error, `Failed to update group ${groupId}`);
      throw error;
    }
  }

  /**
   * Delete a group
   */
  async deleteGroup(groupId: string): Promise<void> {
    try {
      if (!groupId) {
        throw new Error('Group ID is required');
      }
      
      await fetchApi(`${this.baseUrl}/${groupId}`, {
        method: 'DELETE',
      });
      
      toast.success('Group deleted successfully');
    } catch (error) {
      this.handleError(error, `Failed to delete group ${groupId}`);
      throw error;
    }
  }

  /**
   * Get members of a group
   */
  async getGroupMembers(groupId: string): Promise<GroupMember[]> {
    try {
      if (!groupId) {
        throw new Error('Group ID is required');
      }
      
      const members = await fetchApi(`${this.baseUrl}/${groupId}/members`);
      return members;
    } catch (error) {
      this.handleError(error, `Failed to fetch members for group ${groupId}`);
      throw error;
    }
  }

  /**
   * Add clients to a group (with idempotency)
   */
  async addClientsToGroup(groupId: string, clientIds: string[]): Promise<void> {
    try {
      if (!groupId) {
        throw new Error('Group ID is required');
      }
      
      if (!clientIds || clientIds.length === 0) {
        throw new Error('At least one client ID is required');
      }
      
      const idempotencyKey = this.generateIdempotencyKey();
      
      await fetchApi(`${this.baseUrl}/${groupId}/members`, {
        method: 'POST',
        body: JSON.stringify({ clientIds }),
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
      });
      
      toast.success('Clients added to group', {
        description: `${clientIds.length} client(s) added successfully.`,
      });
    } catch (error) {
      this.handleError(error, 'Failed to add clients to group');
      throw error;
    }
  }

  /**
   * Remove clients from a group
   */
  async removeClientsFromGroup(groupId: string, clientIds: string[]): Promise<void> {
    try {
      if (!groupId) {
        throw new Error('Group ID is required');
      }
      
      if (!clientIds || clientIds.length === 0) {
        throw new Error('At least one client ID is required');
      }
      
      await fetchApi(`${this.baseUrl}/${groupId}/members`, {
        method: 'DELETE',
        body: JSON.stringify({ clientIds }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      toast.success('Clients removed from group', {
        description: `${clientIds.length} client(s) removed successfully.`,
      });
    } catch (error) {
      this.handleError(error, 'Failed to remove clients from group');
      throw error;
    }
  }

  /**
   * Validate group data
   */
  private validateGroupData(data: CreateGroupRequest | UpdateGroupRequest): void {
    if ('name' in data && !data.name) {
      throw new Error('Group name is required');
    }
    
    if (data.name && data.name.length > 100) {
      throw new Error('Group name must not exceed 100 characters');
    }
  }

  /**
   * Generate idempotency key (UUID v4)
   */
  private generateIdempotencyKey(): string {
    return crypto.randomUUID();
  }

  /**
   * Handle service errors
   */
  private handleError(error: any, context: string): void {
    console.error(`ClientGroupService Error [${context}]:`, error);
    
    let message = 'An unexpected error occurred';
    
    if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.message) {
      message = error.message;
    }
    
    toast.error('Operation Failed', {
      description: message,
    });
  }
}

// Export singleton instance
const clientGroupService = new ClientGroupService();
export default clientGroupService;

// Export types
export type {
  ClientGroup,
  GroupMember,
  CreateGroupRequest,
  UpdateGroupRequest,
  AddClientsToGroupRequest,
  RemoveClientsFromGroupRequest,
};

