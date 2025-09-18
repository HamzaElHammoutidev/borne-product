/**
 * Enhanced Client Service with automatic encryption/decryption
 * Wraps the existing ClientService to handle encrypted data transparently
 */

import clientService from './clientService';
import clientEncryptionService from './encryptionService';
import { Client, CreateClientInput, UpdateClientInput } from '../types/client.d';
import { ClientQueryParams, PaginatedResponse } from './clientService';

class EncryptedClientService {
  private readonly baseService = clientService;
  private readonly encryptionEnabled = import.meta.env.VITE_ENABLE_CLIENT_ENCRYPTION !== 'false' && 
                                      localStorage.getItem('disable_encryption') !== 'true';

  /**
   * Get clients with automatic decryption
   */
  async getClients(params: ClientQueryParams = {}): Promise<PaginatedResponse<Client>> {
    try {
      const response = await this.baseService.getClients(params);
      
      if (!this.encryptionEnabled) {
        console.log('Client encryption disabled, returning raw data');
        return response;
      }
      
      // Decrypt the client data
      const decryptedData = await clientEncryptionService.decryptClientList(response.data);
      
      return {
        ...response,
        data: decryptedData,
      };
    } catch (error) {
      console.error('Error in encrypted getClients:', error);
      throw error;
    }
  }

  /**
   * Get clients by enterprise with automatic decryption
   */
  async getClientsByEnterprise(
    enterpriseId: string, 
    params: ClientQueryParams = {}
  ): Promise<PaginatedResponse<Client>> {
    try {
      const response = await this.baseService.getClientsByEnterprise(enterpriseId, params);
      
      if (!this.encryptionEnabled) {
        console.log('Client encryption disabled, returning raw data');
        return response;
      }
      
      // Decrypt the client data
      const decryptedData = await clientEncryptionService.decryptClientList(response.data);
      
      return {
        ...response,
        data: decryptedData,
      };
    } catch (error) {
      console.error('Error in encrypted getClientsByEnterprise:', error);
      throw error;
    }
  }

  /**
   * Get single client with automatic decryption
   */
  async getClient(id: string): Promise<Client> {
    try {
      const client = await this.baseService.getClient(id);
      
      // Decrypt the client data
      return await clientEncryptionService.decryptClient(client);
    } catch (error) {
      console.error('Error in encrypted getClient:', error);
      throw error;
    }
  }

  /**
   * Create client with automatic encryption of input data
   */
  async createClient(clientData: CreateClientInput): Promise<Client> {
    try {
      // Encrypt the input data before sending to server
      const encryptedData = await clientEncryptionService.encryptClient(clientData);
      
      // Send encrypted data to server
      const createdClient = await this.baseService.createClient(encryptedData);
      
      // Decrypt the response data
      return await clientEncryptionService.decryptClient(createdClient);
    } catch (error) {
      console.error('Error in encrypted createClient:', error);
      throw error;
    }
  }

  /**
   * Update client with automatic encryption of input data
   */
  async updateClient(id: string, clientData: UpdateClientInput): Promise<Client> {
    try {
      if (!this.encryptionEnabled) {
        console.log('🔓 Client encryption disabled, sending plain data');
        return await this.baseService.updateClient(id, clientData);
      }
      
      // Encrypt the input data before sending to server
      const encryptedData = await clientEncryptionService.encryptClient(clientData);
      
      // Send encrypted data to server
      const updatedClient = await this.baseService.updateClient(id, encryptedData);
      
      // Decrypt the response data
      return await clientEncryptionService.decryptClient(updatedClient);
    } catch (error) {
      console.error('Error in encrypted updateClient:', error);
      throw error;
    }
  }

  /**
   * Delete client (no encryption needed for delete operations)
   */
  async deleteClient(id: string): Promise<void> {
    try {
      await this.baseService.deleteClient(id);
    } catch (error) {
      console.error('Error in encrypted deleteClient:', error);
      throw error;
    }
  }

  /**
   * Search clients with automatic encryption of search query and decryption of results
   */
  async searchClients(query: string, params: ClientQueryParams = {}): Promise<PaginatedResponse<Client>> {
    try {
      // Encrypt the search query
      const encryptedQuery = await clientEncryptionService.encryptClientData(query);
      
      // Search with encrypted query
      const response = await this.baseService.searchClients(encryptedQuery, params);
      
      // Decrypt the results
      const decryptedData = await clientEncryptionService.decryptClientList(response.data);
      
      return {
        ...response,
        data: decryptedData,
      };
    } catch (error) {
      console.error('Error in encrypted searchClients:', error);
      throw error;
    }
  }

  /**
   * Get client statistics (no encryption needed for stats)
   */
  async getClientStats(): Promise<any> {
    try {
      return await this.baseService.getClientStats();
    } catch (error) {
      console.error('Error in encrypted getClientStats:', error);
      throw error;
    }
  }

  /**
   * Export clients with automatic decryption
   */
  async exportClients(params: ClientQueryParams = {}): Promise<Blob> {
    try {
      // Get decrypted clients first
      const response = await this.getClients(params);
      
      // Create CSV with decrypted data
      return this.createClientCSV(response.data);
    } catch (error) {
      console.error('Error in encrypted exportClients:', error);
      throw error;
    }
  }

  /**
   * Bulk create clients with automatic encryption
   */
  async bulkCreateClients(clients: CreateClientInput[]): Promise<Client[]> {
    try {
      // Encrypt all client data
      const encryptedClients = await clientEncryptionService.encryptClientList(clients);
      
      // Send to server
      const createdClients = await this.baseService.bulkCreateClients(encryptedClients);
      
      // Decrypt the response
      return await clientEncryptionService.decryptClientList(createdClients);
    } catch (error) {
      console.error('Error in encrypted bulkCreateClients:', error);
      throw error;
    }
  }

  /**
   * Bulk update clients with automatic encryption
   */
  async bulkUpdateClients(updates: Array<{ id: string; data: UpdateClientInput }>): Promise<Client[]> {
    try {
      // Encrypt all update data
      const encryptedUpdates = await Promise.all(
        updates.map(async (update) => ({
          id: update.id,
          data: await clientEncryptionService.encryptClient(update.data),
        }))
      );
      
      // Send to server
      const updatedClients = await this.baseService.bulkUpdateClients(encryptedUpdates);
      
      // Decrypt the response
      return await clientEncryptionService.decryptClientList(updatedClients);
    } catch (error) {
      console.error('Error in encrypted bulkUpdateClients:', error);
      throw error;
    }
  }

  /**
   * Create CSV from client data
   */
  private createClientCSV(clients: Client[]): Blob {
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Address', 'ICE', 'RC', 'Created At'];
    const csvContent = [
      headers.join(','),
      ...clients.map(client => [
        client.id,
        `"${client.name || ''}"`,
        `"${client.email || ''}"`,
        `"${client.phone || ''}"`,
        `"${client.address || ''}"`,
        `"${client.ice || ''}"`,
        `"${client.rc || ''}"`,
        client.createdAt ? new Date(client.createdAt).toISOString() : '',
      ].join(','))
    ].join('\n');

    return new Blob([csvContent], { type: 'text/csv' });
  }

  /**
   * Check if encryption is supported
   */
  static isEncryptionSupported(): boolean {
    return clientEncryptionService.constructor.isSupported();
  }
}

// Create and export singleton instance
const encryptedClientService = new EncryptedClientService();

export default encryptedClientService;
export { EncryptedClientService };
