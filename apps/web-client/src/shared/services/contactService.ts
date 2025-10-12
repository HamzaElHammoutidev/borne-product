import fetchApi from './api';
import { toast } from 'sonner';

/**
 * Contact type (matching backend ContactResponse)
 */
export interface Contact {
  id: string;
  clientId: string;
  businessId: string;
  fullName: string;
  email?: string;
  phone?: string;
  position?: string;
  isPrimary: boolean;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

/**
 * Create contact request
 */
export interface CreateContactRequest {
  fullName: string;
  email?: string;
  phone?: string;
  position?: string;
  isPrimary?: boolean;
  notes?: string;
}

/**
 * Update contact request
 */
export interface UpdateContactRequest {
  fullName?: string;
  email?: string;
  phone?: string;
  position?: string;
  notes?: string;
}

/**
 * Contact Service for managing client contacts
 * 
 * Features:
 * - CRUD operations for contacts
 * - Primary contact management
 * - Multi-tenancy support
 * - Idempotency support
 * - Error handling
 */
class ContactService {
  private readonly baseUrl = '/v1/clients';

  /**
   * Get all contacts for a client
   */
  async getContacts(clientId: string): Promise<Contact[]> {
    try {
      if (!clientId) {
        throw new Error('Client ID is required');
      }
      
      const response = await fetchApi(`${this.baseUrl}/${clientId}/contacts`);
      return response;
    } catch (error) {
      this.handleError(error, `Failed to fetch contacts for client ${clientId}`);
      throw error;
    }
  }

  /**
   * Get a single contact by ID
   */
  async getContact(clientId: string, contactId: string): Promise<Contact> {
    try {
      if (!clientId || !contactId) {
        throw new Error('Client ID and Contact ID are required');
      }
      
      const contact = await fetchApi(`${this.baseUrl}/${clientId}/contacts/${contactId}`);
      return contact;
    } catch (error) {
      this.handleError(error, `Failed to fetch contact ${contactId}`);
      throw error;
    }
  }

  /**
   * Get the primary contact for a client
   */
  async getPrimaryContact(clientId: string): Promise<Contact | null> {
    try {
      if (!clientId) {
        throw new Error('Client ID is required');
      }
      
      const contact = await fetchApi(`${this.baseUrl}/${clientId}/contacts/primary`);
      return contact;
    } catch (error) {
      if ((error as any)?.response?.status === 404) {
        return null; // No primary contact set
      }
      this.handleError(error, `Failed to fetch primary contact for client ${clientId}`);
      throw error;
    }
  }

  /**
   * Create a new contact (with idempotency support)
   */
  async createContact(clientId: string, contactData: CreateContactRequest): Promise<Contact> {
    try {
      if (!clientId) {
        throw new Error('Client ID is required');
      }
      
      this.validateContactData(contactData);
      
      // Generate idempotency key for safe retries
      const idempotencyKey = this.generateIdempotencyKey();
      
      const contact = await fetchApi(`${this.baseUrl}/${clientId}/contacts`, {
        method: 'POST',
        body: JSON.stringify(contactData),
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
      });
      
      toast.success('Contact created successfully', {
        description: `Contact "${contact.fullName}" has been created.`,
      });
      
      return contact;
    } catch (error) {
      this.handleError(error, 'Failed to create contact');
      throw error;
    }
  }

  /**
   * Update an existing contact (with idempotency support)
   */
  async updateContact(
    clientId: string, 
    contactId: string, 
    contactData: UpdateContactRequest
  ): Promise<Contact> {
    try {
      if (!clientId || !contactId) {
        throw new Error('Client ID and Contact ID are required');
      }
      
      const idempotencyKey = this.generateIdempotencyKey();
      
      const contact = await fetchApi(`${this.baseUrl}/${clientId}/contacts/${contactId}`, {
        method: 'PUT',
        body: JSON.stringify(contactData),
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
      });
      
      toast.success('Contact updated successfully', {
        description: `Contact "${contact.fullName}" has been updated.`,
      });
      
      return contact;
    } catch (error) {
      this.handleError(error, `Failed to update contact ${contactId}`);
      throw error;
    }
  }

  /**
   * Delete a contact (soft delete)
   */
  async deleteContact(clientId: string, contactId: string): Promise<void> {
    try {
      if (!clientId || !contactId) {
        throw new Error('Client ID and Contact ID are required');
      }
      
      await fetchApi(`${this.baseUrl}/${clientId}/contacts/${contactId}`, {
        method: 'DELETE',
      });
      
      toast.success('Contact deleted successfully');
    } catch (error) {
      this.handleError(error, `Failed to delete contact ${contactId}`);
      throw error;
    }
  }

  /**
   * Set a contact as primary
   */
  async setPrimaryContact(clientId: string, contactId: string): Promise<Contact> {
    try {
      if (!clientId || !contactId) {
        throw new Error('Client ID and Contact ID are required');
      }
      
      const contact = await fetchApi(
        `${this.baseUrl}/${clientId}/contacts/${contactId}/primary`,
        {
          method: 'PUT',
        }
      );
      
      toast.success('Primary contact updated', {
        description: `${contact.fullName} is now the primary contact.`,
      });
      
      return contact;
    } catch (error) {
      this.handleError(error, 'Failed to set primary contact');
      throw error;
    }
  }

  /**
   * Validate contact data
   */
  private validateContactData(data: CreateContactRequest | UpdateContactRequest): void {
    if ('fullName' in data && !data.fullName) {
      throw new Error('Full name is required');
    }
    
    if (data.email && !this.isValidEmail(data.email)) {
      throw new Error('Invalid email format');
    }
    
    if (data.phone && !this.isValidPhone(data.phone)) {
      throw new Error('Invalid phone format');
    }
  }

  /**
   * Generate idempotency key (UUID v4)
   */
  private generateIdempotencyKey(): string {
    return crypto.randomUUID();
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone format
   */
  private isValidPhone(phone: string): boolean {
    const phoneRegex = /^[+]?[\d\s\-\(\)]{7,20}$/;
    return phoneRegex.test(phone);
  }

  /**
   * Handle service errors
   */
  private handleError(error: any, context: string): void {
    console.error(`ContactService Error [${context}]:`, error);
    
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
const contactService = new ContactService();
export default contactService;

// Export types
export type { Contact, CreateContactRequest, UpdateContactRequest };

