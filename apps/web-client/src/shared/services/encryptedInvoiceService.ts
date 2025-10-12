import invoiceService from './invoiceService';
import { 
  Invoice, 
  CreateInvoiceInput, 
  UpdateInvoiceInput, 
  InvoiceStats, 
  PaginatedResponse
} from '../types/invoice';

// Import service-specific types
import type { 
  InvoiceQueryParams,
  InvoiceItemInput,
  PaymentInput,
  BulkInvoiceOperation,
  InvoiceExportParams
} from './invoiceService';

/**
 * Encrypted Invoice Service
 * 
 * Wraps the base invoice service to provide automatic encryption/decryption
 * of sensitive invoice data for enhanced security.
 */
class EncryptedInvoiceService {
  private clientEncryptionService: any;

  constructor() {
    // Dynamically import encryption service to avoid circular dependencies
    this.initializeEncryptionService();
  }

  private async initializeEncryptionService() {
    try {
      const module = await import('./encryptionService');
      this.clientEncryptionService = module.default;
    } catch (error) {
      console.warn('Client encryption service not available:', error);
      this.clientEncryptionService = null;
    }
  }

  /**
   * Check if encryption is supported
   */
  private isEncryptionSupported(): boolean {
    return this.clientEncryptionService && 
           typeof (this.clientEncryptionService as any).isSupported === 'function' &&
           (this.clientEncryptionService as any).isSupported();
  }

  /**
   * Encrypt invoice data
   */
  private async encryptInvoiceData(invoice: CreateInvoiceInput | UpdateInvoiceInput): Promise<any> {
    if (!this.isEncryptionSupported()) {
      console.log('Encryption not supported, returning original data');
      return invoice;
    }

    try {
      // Encrypt sensitive fields
      const encryptedData = { ...invoice };
      
      if (encryptedData.notes) {
        encryptedData.notes = await this.clientEncryptionService.encrypt(encryptedData.notes);
      }
      
      if (encryptedData.terms) {
        encryptedData.terms = await this.clientEncryptionService.encrypt(encryptedData.terms);
      }

      console.log('Invoice data encrypted successfully');
      return encryptedData;
    } catch (error) {
      console.error('Error encrypting invoice data:', error);
      // Return original data if encryption fails
      return invoice;
    }
  }

  /**
   * Decrypt invoice data
   */
  private async decryptInvoiceData(invoice: Invoice): Promise<Invoice> {
    if (!this.isEncryptionSupported()) {
      return invoice;
    }

    try {
      const decryptedInvoice = { ...invoice };
      
      if (decryptedInvoice.notes) {
        decryptedInvoice.notes = await this.clientEncryptionService.decryptClientData(decryptedInvoice.notes);
      }
      
      if (decryptedInvoice.terms) {
        decryptedInvoice.terms = await this.clientEncryptionService.decryptClientData(decryptedInvoice.terms);
      }

      // Decrypt item descriptions if they exist
      if (decryptedInvoice.items) {
        decryptedInvoice.items = await Promise.all(
          decryptedInvoice.items.map(async (item: any) => {
            if (item.description) {
              item.description = await this.clientEncryptionService.decryptClientData(item.description);
            }
            return item;
          })
        );
      }

      console.log('Invoice data decrypted successfully');
      return decryptedInvoice;
    } catch (error) {
      console.error('Error decrypting invoice data:', error);
      // Return original data if decryption fails
      return invoice;
    }
  }

  /**
   * Decrypt paginated invoice list
   */
  private async decryptInvoiceList(response: PaginatedResponse<Invoice>): Promise<PaginatedResponse<Invoice>> {
    if (!this.isEncryptionSupported()) {
      return response;
    }

    try {
      const decryptedData = await Promise.all(
        response.data.map(invoice => this.decryptInvoiceData(invoice))
      );

      return {
        ...response,
        data: decryptedData
      };
    } catch (error) {
      console.error('Error decrypting invoice list:', error);
      return response;
    }
  }

  /**
   * Get invoices with pagination and filtering (encrypted)
   */
  async getInvoices(params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    try {
    const response = await invoiceService.getInvoices(params);
      return await this.decryptInvoiceList(response);
    } catch (error) {
      console.error('Error in encrypted getInvoices:', error);
      throw error;
    }
  }

  /**
   * Get invoices by enterprise (encrypted)
   */
  async getInvoicesByEnterprise(
    enterpriseId: string, 
    params: InvoiceQueryParams = {}
  ): Promise<PaginatedResponse<Invoice>> {
    try {
    const response = await invoiceService.getInvoicesByEnterprise(enterpriseId, params);
      return await this.decryptInvoiceList(response);
    } catch (error) {
      console.error('Error in encrypted getInvoicesByEnterprise:', error);
      throw error;
    }
  }

  /**
   * Get single invoice by ID (encrypted)
   */
  async getInvoice(id: string): Promise<Invoice> {
    try {
    const invoice = await invoiceService.getInvoice(id);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted getInvoice:', error);
      throw error;
    }
  }

  /**
   * Create new invoice (with encryption)
   */
  async createInvoice(data: CreateInvoiceInput): Promise<Invoice> {
    try {
      const encryptedData = await this.encryptInvoiceData(data);
      const invoice = await invoiceService.createInvoice(encryptedData);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted createInvoice:', error);
      throw error;
    }
  }

  /**
   * Update invoice (with encryption)
   */
  async updateInvoice(id: string, data: UpdateInvoiceInput): Promise<Invoice> {
    try {
      const encryptedData = await this.encryptInvoiceData(data);
      const invoice = await invoiceService.updateInvoice(id, encryptedData);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted updateInvoice:', error);
      throw error;
    }
  }

  /**
   * Delete invoice
   */
  async deleteInvoice(id: string): Promise<void> {
    try {
      await invoiceService.deleteInvoice(id);
    } catch (error) {
      console.error('Error in encrypted deleteInvoice:', error);
      throw error;
    }
  }

  /**
   * Mark invoice as sent
   */
  async markAsSent(id: string): Promise<Invoice> {
    try {
      const invoice = await invoiceService.markAsSent(id);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted markAsSent:', error);
      throw error;
    }
  }

  /**
   * Mark invoice as paid
   */
  async markAsPaid(id: string): Promise<Invoice> {
    try {
      const invoice = await invoiceService.markAsPaid(id);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted markAsPaid:', error);
      throw error;
    }
  }

  /**
   * Mark invoice as cancelled
   */
  async markAsCancelled(id: string): Promise<Invoice> {
    try {
      const invoice = await invoiceService.markAsCancelled(id);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted markAsCancelled:', error);
      throw error;
    }
  }

  /**
   * Archive invoice
   */
  async archiveInvoice(id: string): Promise<Invoice> {
    try {
      const invoice = await invoiceService.archiveInvoice(id);
      return await this.decryptInvoiceData(invoice);
    } catch (error) {
      console.error('Error in encrypted archiveInvoice:', error);
      throw error;
    }
  }

  /**
   * Add item to invoice (with encryption)
   */
  async addInvoiceItem(invoiceId: string, item: InvoiceItemInput): Promise<any> {
    try {
      // Encrypt item description if needed
      if (this.isEncryptionSupported() && item.description) {
        item.description = await this.clientEncryptionService.encryptClientData(item.description);
      }
      
      return await invoiceService.addInvoiceItem(invoiceId, item);
    } catch (error) {
      console.error('Error in encrypted addInvoiceItem:', error);
      throw error;
    }
  }

  /**
   * Update invoice item (with encryption)
   */
  async updateInvoiceItem(invoiceId: string, itemId: string, item: InvoiceItemInput): Promise<any> {
    try {
      // Encrypt item description if needed
      if (this.isEncryptionSupported() && item.description) {
        item.description = await this.clientEncryptionService.encryptClientData(item.description);
      }
      
      return await invoiceService.updateInvoiceItem(invoiceId, itemId, item);
    } catch (error) {
      console.error('Error in encrypted updateInvoiceItem:', error);
      throw error;
    }
  }

  /**
   * Delete invoice item
   */
  async deleteInvoiceItem(invoiceId: string, itemId: string): Promise<void> {
    try {
      await invoiceService.deleteInvoiceItem(invoiceId, itemId);
    } catch (error) {
      console.error('Error in encrypted deleteInvoiceItem:', error);
      throw error;
    }
  }

  /**
   * Add payment to invoice (with encryption)
   */
  async addPayment(invoiceId: string, payment: PaymentInput): Promise<any> {
    try {
      // Encrypt payment notes if needed
      if (this.isEncryptionSupported() && payment.notes) {
        payment.notes = await this.clientEncryptionService.encryptClientData(payment.notes);
      }
      
      return await invoiceService.addPayment(invoiceId, payment);
    } catch (error) {
      console.error('Error in encrypted addPayment:', error);
      throw error;
    }
  }

  /**
   * Update payment (with encryption)
   */
  async updatePayment(invoiceId: string, paymentId: string, payment: PaymentInput): Promise<any> {
    try {
      // Encrypt payment notes if needed
      if (this.isEncryptionSupported() && payment.notes) {
        payment.notes = await this.clientEncryptionService.encryptClientData(payment.notes);
      }
      
      return await invoiceService.updatePayment(invoiceId, paymentId, payment);
    } catch (error) {
      console.error('Error in encrypted updatePayment:', error);
      throw error;
    }
  }

  /**
   * Delete payment
   */
  async deletePayment(invoiceId: string, paymentId: string): Promise<void> {
    try {
      await invoiceService.deletePayment(invoiceId, paymentId);
    } catch (error) {
      console.error('Error in encrypted deletePayment:', error);
      throw error;
    }
  }

  /**
   * Get all payments for an invoice
   */
  async getPayments(invoiceId: string): Promise<any[]> {
    try {
      return await invoiceService.getPayments(invoiceId);
    } catch (error) {
      console.error('Error in encrypted getPayments:', error);
      throw error;
    }
  }

  /**
   * Get invoice statistics
   */
  async getInvoiceStats(enterpriseId?: string): Promise<InvoiceStats> {
    try {
      return await invoiceService.getInvoiceStats(enterpriseId);
    } catch (error) {
      console.error('Error in encrypted getInvoiceStats:', error);
      throw error;
    }
  }

  /**
   * Get overdue invoices (encrypted)
   */
  async getOverdueInvoices(params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    try {
      const response = await invoiceService.getOverdueInvoices(params);
      return await this.decryptInvoiceList(response);
    } catch (error) {
      console.error('Error in encrypted getOverdueInvoices:', error);
      throw error;
    }
  }

  /**
   * Get due soon invoices (encrypted)
   */
  async getDueSoonInvoices(params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    try {
      const response = await invoiceService.getDueSoonInvoices(params);
      return await this.decryptInvoiceList(response);
    } catch (error) {
      console.error('Error in encrypted getDueSoonInvoices:', error);
      throw error;
    }
  }

  /**
   * Bulk operations
   */
  async bulkOperation(operation: BulkInvoiceOperation): Promise<any> {
    try {
      return await invoiceService.bulkOperation(operation);
    } catch (error) {
      console.error('Error in encrypted bulkOperation:', error);
      throw error;
    }
  }

  /**
   * Bulk create invoices (with encryption)
   */
  async bulkCreateInvoices(invoices: CreateInvoiceInput[]): Promise<any> {
    try {
      const encryptedInvoices = await Promise.all(
        invoices.map(invoice => this.encryptInvoiceData(invoice))
      );
      
      return await invoiceService.bulkCreateInvoices(encryptedInvoices);
    } catch (error) {
      console.error('Error in encrypted bulkCreateInvoices:', error);
      throw error;
    }
  }

  /**
   * Export invoices
   */
  async exportInvoices(params: InvoiceExportParams): Promise<Blob> {
    try {
      return await invoiceService.exportInvoices(params);
    } catch (error) {
      console.error('Error in encrypted exportInvoices:', error);
      throw error;
    }
  }

  /**
   * Search invoices (encrypted)
   */
  async searchInvoices(query: string, params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    try {
      const response = await invoiceService.searchInvoices(query, params);
      return await this.decryptInvoiceList(response);
    } catch (error) {
      console.error('Error in encrypted searchInvoices:', error);
      throw error;
    }
  }
}

export default new EncryptedInvoiceService();