import { Invoice, InvoiceItem, CreateInvoiceInput, UpdateInvoiceInput, InvoiceStats, PaginatedResponse, PaymentMethod } from '../types/invoice';

export interface InvoiceQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
  clientId?: string;
  dateFrom?: string;
  dateTo?: string;
  amountMin?: number;
  amountMax?: number;
  globalSearch?: string;
  enterpriseId?: string;
}

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
  sortOrder?: number;
}

export interface PaymentInput {
  amount: number;
  paymentDate: string;
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'CREDIT_CARD' | 'CHECK' | 'OTHER';
  reference?: string;
  notes?: string;
}

export interface BulkInvoiceOperation {
  operation: 'mark-sent' | 'mark-paid' | 'mark_as_sent' | 'mark_as_paid' | 'archive' | 'delete' | 'send_reminders';
  invoiceIds: string[];
}

export interface InvoiceExportParams {
  format: 'excel' | 'pdf' | 'csv';
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  clientId?: string;
}

/**
 * Static Invoice Service - No API calls
 * 
 * This service provides static implementations of all invoice operations
 * without making any actual API calls.
 */
class InvoiceService {
  private readonly baseUrl = '/invoices';

  /**
   * Build query string from parameters
   */
  private buildQueryString(params: InvoiceQueryParams): string {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(v => searchParams.append(key, v.toString()));
        } else {
          searchParams.append(key, value.toString());
        }
      }
    });

    return searchParams.toString();
  }

  /**
   * Get invoices with pagination and filtering
   */
  async getInvoices(params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    // Static implementation - return empty data
    console.log('Static getInvoices called with params:', params);
    return {
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false
      }
    };
  }

  /**
   * Get invoices by enterprise (superadmin only)
   */
  async getInvoicesByEnterprise(
    enterpriseId: string, 
    params: InvoiceQueryParams = {}
  ): Promise<PaginatedResponse<Invoice>> {
    // Static implementation - return empty data
    console.log('Static getInvoicesByEnterprise called with enterpriseId:', enterpriseId, 'params:', params);
    return {
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false
      }
    };
  }

  /**
   * Get single invoice by ID
   */
  async getInvoice(id: string): Promise<Invoice> {
    // Static implementation - return mock data
    console.log('Static getInvoice called with id:', id);
    
    // Return a mock invoice for demonstration
    const mockInvoice: Invoice = {
      id: id,
      invoiceNumber: `2024-FACT-${id.padStart(5, '0')}`,
      clientId: 'client1',
      client: { id: 'client1', name: 'Client 1', email: 'client1@example.com' },
      issueDate: '2024-01-15',
      dueDate: '2024-02-15',
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z',
      status: 'draft',
      priority: 'medium',
      subtotal: 1500,
      totalVat: 300,
      totalAmount: 1800,
      paidAmount: 0,
      remainingAmount: 1800,
      currency: 'EUR',
      items: [{
        id: '1',
        description: 'Service de développement',
        quantity: 1,
        unitPrice: 1500,
        taxRate: 20,
        lineTotal: 1500,
        vatAmount: 300,
        sortOrder: 1,
        createdAt: '2024-01-15T10:00:00Z'
      }],
      itemCount: 1,
      paymentTerms: '30 days',
      paymentMethod: 'bank_transfer',
      payments: [],
      businessId: 'business1',
      enterpriseId: 'enterprise1',
      notes: 'Facture pour services de développement',
      createdBy: 'user1',
      version: 1
    };
    
    return mockInvoice;
  }

  /**
   * Create new invoice
   */
  async createInvoice(data: CreateInvoiceInput): Promise<Invoice> {
    // Static implementation - create and return new invoice
    console.log('Static createInvoice called with data:', data);
    
    const newId = Date.now().toString();
    const newInvoice: Invoice = {
      id: newId,
      invoiceNumber: `2024-FACT-${newId.slice(-5)}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      payments: [],
      itemCount: data.items?.length || 0,
      remainingAmount: data.totalAmount || 0,
      version: 1
    };
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200));
    
    return newInvoice;
  }

  /**
   * Update invoice
   */
  async updateInvoice(id: string, data: UpdateInvoiceInput): Promise<Invoice> {
    // Static implementation - update and return modified invoice
    console.log('Static updateInvoice called with id:', id, 'data:', data);
    
    // Get the existing invoice (mock)
    const existingInvoice = await this.getInvoice(id);
    
    // Create updated invoice
    const updatedInvoice: Invoice = {
      ...existingInvoice,
      ...data,
      updatedAt: new Date().toISOString(),
      version: existingInvoice.version + 1
    };
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200));
    
    return updatedInvoice;
  }

  /**
   * Delete invoice
   */
  async deleteInvoice(id: string): Promise<void> {
    // Static implementation - just log the operation
    console.log('Static deleteInvoice called with id:', id);
  }

  /**
   * Mark invoice as sent
   */
  async markAsSent(id: string): Promise<Invoice> {
    // Static implementation - update status and return invoice
    console.log('Static markAsSent called with id:', id);
    
    const updatedInvoice = await this.updateInvoice(id, { 
      status: 'sent',
      statusChangedAt: new Date().toISOString()
    });
    
    return updatedInvoice;
  }

  /**
   * Mark invoice as paid
   */
  async markAsPaid(id: string): Promise<Invoice> {
    // Static implementation - update status and return invoice
    console.log('Static markAsPaid called with id:', id);
    
    const existingInvoice = await this.getInvoice(id);
    const updatedInvoice = await this.updateInvoice(id, { 
      status: 'paid',
      paidAmount: existingInvoice.totalAmount,
      statusChangedAt: new Date().toISOString()
    });
    
    return updatedInvoice;
  }

  /**
   * Mark invoice as cancelled
   */
  async markAsCancelled(id: string): Promise<Invoice> {
    // Static implementation - update status and return invoice
    console.log('Static markAsCancelled called with id:', id);
    
    const updatedInvoice = await this.updateInvoice(id, { 
      status: 'cancelled',
      statusChangedAt: new Date().toISOString()
    });
    
    return updatedInvoice;
  }

  /**
   * Archive invoice
   */
  async archiveInvoice(id: string): Promise<Invoice> {
    // Static implementation - update status and return invoice
    console.log('Static archiveInvoice called with id:', id);
    
    const updatedInvoice = await this.updateInvoice(id, { 
      status: 'archived',
      statusChangedAt: new Date().toISOString()
    });
    
    return updatedInvoice;
  }

  /**
   * Add item to invoice
   */
  async addInvoiceItem(invoiceId: string, item: InvoiceItemInput): Promise<any> {
    // Static implementation - add item and return updated invoice
    console.log('Static addInvoiceItem called with invoiceId:', invoiceId, 'item:', item);
    
    const existingInvoice = await this.getInvoice(invoiceId);
    const newItem: InvoiceItem = {
      id: Date.now().toString(),
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      taxRate: item.taxRate || 0,
      lineTotal: item.quantity * item.unitPrice,
      vatAmount: (item.quantity * item.unitPrice) * (item.taxRate || 0) / 100,
      sortOrder: item.sortOrder || 1,
      createdAt: new Date().toISOString()
    };
    
    const updatedItems = [...existingInvoice.items, newItem];
    const updatedInvoice = await this.updateInvoice(invoiceId, {
      items: updatedItems
    });
    
    return updatedInvoice;
  }

  /**
   * Update invoice item
   */
  async updateInvoiceItem(invoiceId: string, itemId: string, item: InvoiceItemInput): Promise<any> {
    // Static implementation - update item and return updated invoice
    console.log('Static updateInvoiceItem called with invoiceId:', invoiceId, 'itemId:', itemId, 'item:', item);
    
    const existingInvoice = await this.getInvoice(invoiceId);
    const updatedItems = existingInvoice.items.map(existingItem => {
      if (existingItem.id === itemId) {
        return {
          ...existingItem,
          ...item,
          lineTotal: item.quantity * item.unitPrice,
          vatAmount: (item.quantity * item.unitPrice) * (item.taxRate || 0) / 100
        };
      }
      return existingItem;
    });
    
    const updatedInvoice = await this.updateInvoice(invoiceId, {
      items: updatedItems
    });
    
    return updatedInvoice;
  }

  /**
   * Delete invoice item
   */
  async deleteInvoiceItem(invoiceId: string, itemId: string): Promise<void> {
    // Static implementation - remove item and update invoice
    console.log('Static deleteInvoiceItem called with invoiceId:', invoiceId, 'itemId:', itemId);
    
    const existingInvoice = await this.getInvoice(invoiceId);
    const updatedItems = existingInvoice.items.filter(item => item.id !== itemId);
    
    await this.updateInvoice(invoiceId, {
      items: updatedItems
    });
  }

  /**
   * Add payment to invoice
   */
  async addPayment(invoiceId: string, payment: PaymentInput): Promise<any> {
    // Static implementation - add payment and return updated invoice
    console.log('Static addPayment called with invoiceId:', invoiceId, 'payment:', payment);
    
    const existingInvoice = await this.getInvoice(invoiceId);
    const newPayment = {
      id: Date.now().toString(),
      invoiceId: invoiceId,
      amount: payment.amount,
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod.toLowerCase() as PaymentMethod,
      reference: payment.reference,
      notes: payment.notes,
      createdAt: new Date().toISOString(),
      createdBy: 'user1'
    };
    
    const updatedPayments = [...existingInvoice.payments, newPayment];
    const totalPaidAmount = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
    
    // Create updated invoice with payments
    const updatedInvoice: Invoice = {
      ...existingInvoice,
      payments: updatedPayments,
      paidAmount: totalPaidAmount,
      remainingAmount: existingInvoice.totalAmount - totalPaidAmount,
      status: totalPaidAmount >= existingInvoice.totalAmount ? 'paid' : existingInvoice.status,
      updatedAt: new Date().toISOString(),
      version: existingInvoice.version + 1
    };
    
    return updatedInvoice;
  }

  /**
   * Update payment
   */
  async updatePayment(invoiceId: string, paymentId: string, payment: PaymentInput): Promise<any> {
    // Static implementation - update payment and return updated invoice
    console.log('Static updatePayment called with invoiceId:', invoiceId, 'paymentId:', paymentId, 'payment:', payment);
    
    const existingInvoice = await this.getInvoice(invoiceId);
    const updatedPayments = existingInvoice.payments.map(existingPayment => {
      if (existingPayment.id === paymentId) {
        return { 
          ...existingPayment, 
          amount: payment.amount,
          paymentDate: payment.paymentDate,
          paymentMethod: payment.paymentMethod.toLowerCase() as PaymentMethod,
          reference: payment.reference,
          notes: payment.notes
        };
      }
      return existingPayment;
    });
    
    const totalPaidAmount = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
    
    // Create updated invoice with payments
    const updatedInvoice: Invoice = {
      ...existingInvoice,
      payments: updatedPayments,
      paidAmount: totalPaidAmount,
      remainingAmount: existingInvoice.totalAmount - totalPaidAmount,
      status: totalPaidAmount >= existingInvoice.totalAmount ? 'paid' : existingInvoice.status,
      updatedAt: new Date().toISOString(),
      version: existingInvoice.version + 1
    };
    
    return updatedInvoice;
  }

  /**
   * Delete payment
   */
  async deletePayment(invoiceId: string, paymentId: string): Promise<void> {
    // Static implementation - remove payment and update invoice
    console.log('Static deletePayment called with invoiceId:', invoiceId, 'paymentId:', paymentId);
    
    const existingInvoice = await this.getInvoice(invoiceId);
    const updatedPayments = existingInvoice.payments.filter(payment => payment.id !== paymentId);
    const totalPaidAmount = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
    
    // Create updated invoice with payments
    const updatedInvoice: Invoice = {
      ...existingInvoice,
      payments: updatedPayments,
      paidAmount: totalPaidAmount,
      remainingAmount: existingInvoice.totalAmount - totalPaidAmount,
      status: totalPaidAmount >= existingInvoice.totalAmount ? 'paid' : existingInvoice.status,
      updatedAt: new Date().toISOString(),
      version: existingInvoice.version + 1
    };
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  /**
   * Get all payments for an invoice
   */
  async getPayments(invoiceId: string): Promise<any[]> {
    // Static implementation - return payments from invoice
    console.log('Static getPayments called with invoiceId:', invoiceId);
    
    const invoice = await this.getInvoice(invoiceId);
    return invoice.payments;
  }

  /**
   * Get invoice statistics
   */
  async getInvoiceStats(enterpriseId?: string): Promise<InvoiceStats> {
    // Static implementation - return mock stats
    console.log('Static getInvoiceStats called with enterpriseId:', enterpriseId);
    return {
      total: 0,
      totalAmount: 0,
      paidAmount: 0,
      outstandingAmount: 0,
      overdueAmount: 0,
      byStatus: {
        draft: 0,
        sent: 0,
        paid: 0,
        overdue: 0,
        archived: 0,
        cancelled: 0
      },
      byPriority: {
        low: 0,
        medium: 0,
        high: 0
      },
      byCurrency: {
        EUR: 0,
        USD: 0,
        GBP: 0,
        CAD: 0,
        AUD: 0,
        CHF: 0,
        JPY: 0
      },
      averagePaymentTime: 0,
      overdueCount: 0
    };
  }

  /**
   * Get overdue invoices
   */
  async getOverdueInvoices(params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    // Static implementation - return empty data
    console.log('Static getOverdueInvoices called with params:', params);
    return {
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false
      }
    };
  }

  /**
   * Get due soon invoices
   */
  async getDueSoonInvoices(params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    // Static implementation - return empty data
    console.log('Static getDueSoonInvoices called with params:', params);
    return {
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false
      }
    };
  }

  /**
   * Bulk operations
   */
  async bulkOperation(operation: BulkInvoiceOperation): Promise<any> {
    // Static implementation - just log the operation
    console.log('Static bulkOperation called with operation:', operation);
  }

  /**
   * Bulk create invoices
   */
  async bulkCreateInvoices(invoices: CreateInvoiceInput[]): Promise<any> {
    // Static implementation - return mock data
    console.log('Static bulkCreateInvoices called with invoices:', invoices);
    throw new Error('Failed to bulk create invoices');
  }

  /**
   * Export invoices
   */
  async exportInvoices(params: InvoiceExportParams): Promise<Blob> {
    // Static implementation - return empty blob
    console.log('Static exportInvoices called with params:', params);
    return new Blob([''], { type: 'application/octet-stream' });
  }

  /**
   * Search invoices
   */
  async searchInvoices(query: string, params: InvoiceQueryParams = {}): Promise<PaginatedResponse<Invoice>> {
    // Static implementation - return empty data
    console.log('Static searchInvoices called with query:', query, 'params:', params);
    return {
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false
      }
    };
  }

  /**
   * Convert quote to invoice
   * 
   * @param quoteId Quote ID to convert
   * @param options Conversion options (optional overrides)
   * @returns Created invoice
   */
  async convertFromQuote(
    quoteId: string, 
    options?: {
      dueDate?: string;
      paymentTerms?: string;
      paymentTermDays?: number;
      notes?: string;
      issueDate?: string;
    }
  ): Promise<Invoice> {
    // Static implementation - create invoice from quote
    console.log('Static convertFromQuote called with quoteId:', quoteId, 'options:', options);
    
    // Generate idempotency key
    const idempotencyKey = `quote-conversion-${quoteId}-${Date.now()}`;
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Create mock invoice from quote
    const newId = Date.now().toString();
    const issueDate = options?.issueDate || new Date().toISOString().split('T')[0];
    const paymentTermDays = options?.paymentTermDays || 60; // Morocco B2B standard
    const dueDate = options?.dueDate || this.calculateDueDate(issueDate, paymentTermDays);
    
    const convertedInvoice: Invoice = {
      id: newId,
      invoiceNumber: `2024-FACT-${newId.slice(-5)}`,
      quoteId: quoteId,
      clientId: 'client1',
      client: { id: 'client1', name: 'Client from Quote', email: 'client@example.com' },
      issueDate: issueDate,
      dueDate: dueDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'draft',
      priority: 'medium',
      subtotal: 2000,
      totalVat: 400,
      totalAmount: 2400,
      paidAmount: 0,
      remainingAmount: 2400,
      currency: 'MAD', // Morocco default currency
      items: [{
        id: '1',
        description: 'Service from quote',
        quantity: 1,
        unitPrice: 2000,
        taxRate: 20,
        lineTotal: 2000,
        vatAmount: 400,
        sortOrder: 1,
        createdAt: new Date().toISOString()
      }],
      itemCount: 1,
      paymentTerms: options?.paymentTerms || `NET${paymentTermDays}`,
      paymentMethod: 'bank_transfer',
      payments: [],
      businessId: 'business1',
      enterpriseId: 'enterprise1',
      notes: options?.notes || `Converted from Quote #${quoteId}`,
      createdBy: 'user1',
      version: 1
    };
    
    return convertedInvoice;
  }

  /**
   * Calculate due date from issue date and payment term days
   */
  private calculateDueDate(issueDate: string, paymentTermDays: number): string {
    const issue = new Date(issueDate);
    const due = new Date(issue);
    due.setDate(due.getDate() + paymentTermDays);
    return due.toISOString().split('T')[0];
  }
}

export default new InvoiceService();