import { toast } from '@/hooks/use-toast';
import { 
  Invoice, 
  InvoiceSearchFilters, 
  PaginatedResponse, 
  CreateInvoiceInput, 
  UpdateInvoiceInput,
  BulkInvoiceOperation 
} from '@/shared/types/invoice';

// API endpoints
const API_BASE = '/invoices';

// Query keys
export const invoiceKeys = {
  all: ['invoices'] as const,
  lists: () => [...invoiceKeys.all, 'list'] as const,
  list: (filters: InvoiceSearchFilters) => [...invoiceKeys.lists(), filters] as const,
  details: () => [...invoiceKeys.all, 'detail'] as const,
  detail: (id: string) => [...invoiceKeys.details(), id] as const,
  stats: () => [...invoiceKeys.all, 'stats'] as const,
};

// Static data - no API calls
const staticInvoices: Invoice[] = [
  {
    id: '1',
    invoiceNumber: '2024-FACT-00001',
    issueDate: '2024-01-15',
    dueDate: '2024-02-15',
    clientId: 'client1',
    client: { id: 'client1', name: 'Client 1', email: 'client1@example.com' },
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
    status: 'draft',
    priority: 'medium',
    currency: 'MAD' as any,
    totalAmount: 1800,
    paidAmount: 0,
    itemCount: 1,
    subtotal: 1500,
    totalVat: 300,
    notes: 'Facture pour services de développement',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
    enterpriseId: 'enterprise1',
    paymentTerms: '30 days',
    paymentMethod: 'bank_transfer',
    remainingAmount: 1800,
    payments: [],
    businessId: 'business1',
    createdBy: 'user1',
    version: 1
  }
];

// Static API functions - no real API calls
const invoiceApi = {
  searchInvoices: async (filters: InvoiceSearchFilters): Promise<PaginatedResponse<Invoice>> => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      data: staticInvoices,
      pagination: {
        page: 1,
        limit: 20,
        total: staticInvoices.length,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false
      }
    };
  },

  getInvoice: async (id: string): Promise<Invoice> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    const invoice = staticInvoices.find(inv => inv.id === id);
    if (!invoice) throw new Error('Invoice not found');
    return invoice;
  },

  createInvoice: async (data: CreateInvoiceInput): Promise<Invoice> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const newInvoice: Invoice = {
      id: Date.now().toString(),
      invoiceNumber: `2024-FACT-${String(staticInvoices.length + 1).padStart(5, '0')}`,
      ...data as any,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    staticInvoices.push(newInvoice);
    return newInvoice;
  },

  updateInvoice: async ({ id, data }: { id: string; data: UpdateInvoiceInput }): Promise<Invoice> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const index = staticInvoices.findIndex(inv => inv.id === id);
    if (index === -1) throw new Error('Invoice not found');
    staticInvoices[index] = { ...staticInvoices[index], ...data, updatedAt: new Date().toISOString() };
    return staticInvoices[index];
  },

  deleteInvoice: async (id: string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const index = staticInvoices.findIndex(inv => inv.id === id);
    if (index === -1) throw new Error('Invoice not found');
    staticInvoices.splice(index, 1);
  },

  markAsSent: async (id: string): Promise<Invoice> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const index = staticInvoices.findIndex(inv => inv.id === id);
    if (index === -1) throw new Error('Invoice not found');
    staticInvoices[index] = { ...staticInvoices[index], status: 'sent', updatedAt: new Date().toISOString() };
    return staticInvoices[index];
  },

  markAsPaid: async (id: string): Promise<Invoice> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const index = staticInvoices.findIndex(inv => inv.id === id);
    if (index === -1) throw new Error('Invoice not found');
    staticInvoices[index] = { ...staticInvoices[index], status: 'paid', updatedAt: new Date().toISOString() };
    return staticInvoices[index];
  },

  archiveInvoice: async (id: string): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    const index = staticInvoices.findIndex(inv => inv.id === id);
    if (index === -1) throw new Error('Invoice not found');
    staticInvoices[index] = { ...staticInvoices[index], status: 'archived', updatedAt: new Date().toISOString() };
  },

  bulkOperation: async (operation: BulkInvoiceOperation): Promise<void> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    // Static bulk operation - just log the operation
    console.log('Bulk operation:', operation);
  },

  getStats: async (): Promise<any> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      total: staticInvoices.length,
      byStatus: {
        draft: staticInvoices.filter(inv => inv.status === 'draft').length,
        sent: staticInvoices.filter(inv => inv.status === 'sent').length,
        paid: staticInvoices.filter(inv => inv.status === 'paid').length,
        overdue: staticInvoices.filter(inv => inv.status === 'overdue').length,
        archived: staticInvoices.filter(inv => inv.status === 'archived').length,
      },
      recentInvoices: staticInvoices.length
    };
  },
};

// Static hooks - no React Query
export const useInvoices = (filters: InvoiceSearchFilters) => {
  return {
    data: {
      data: staticInvoices,
      pagination: {
        page: 1,
        limit: 20,
        total: staticInvoices.length,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false
      }
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: () => Promise.resolve()
  };
};

export const useInvoice = (id: string) => {
  const invoice = staticInvoices.find(inv => inv.id === id);
  return {
    data: invoice,
    isLoading: false,
    isError: !invoice,
    error: !invoice ? new Error('Invoice not found') : null,
    refetch: () => Promise.resolve()
  };
};

export const useInvoiceStats = () => {
  return {
    data: {
      total: staticInvoices.length,
      byStatus: {
        draft: staticInvoices.filter(inv => inv.status === 'draft').length,
        sent: staticInvoices.filter(inv => inv.status === 'sent').length,
        paid: staticInvoices.filter(inv => inv.status === 'paid').length,
        overdue: staticInvoices.filter(inv => inv.status === 'overdue').length,
        archived: staticInvoices.filter(inv => inv.status === 'archived').length,
      },
      recentInvoices: staticInvoices.length
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: () => Promise.resolve()
  };
};

export const useCreateInvoice = () => {
  return {
    mutate: async (data: CreateInvoiceInput) => {
      try {
        const newInvoice = await invoiceApi.createInvoice(data);
        toast({
          title: 'Success',
          description: `Invoice ${newInvoice.invoiceNumber} created successfully`,
        });
        return newInvoice;
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

export const useUpdateInvoice = () => {
  return {
    mutate: async ({ id, data }: { id: string; data: UpdateInvoiceInput }) => {
      try {
        const updatedInvoice = await invoiceApi.updateInvoice({ id, data });
        toast({
          title: 'Success',
          description: `Invoice ${updatedInvoice.invoiceNumber} updated successfully`,
        });
        return updatedInvoice;
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

export const useDeleteInvoice = () => {
  return {
    mutate: async (id: string) => {
      try {
        await invoiceApi.deleteInvoice(id);
        toast({
          title: 'Success',
          description: 'Invoice deleted successfully',
        });
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

export const useMarkAsSent = () => {
  return {
    mutate: async (id: string) => {
      try {
        const updatedInvoice = await invoiceApi.markAsSent(id);
        toast({
          title: 'Success',
          description: `Invoice ${updatedInvoice.invoiceNumber} marked as sent`,
        });
        return updatedInvoice;
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

export const useMarkAsPaid = () => {
  return {
    mutate: async (id: string) => {
      try {
        const updatedInvoice = await invoiceApi.markAsPaid(id);
        toast({
          title: 'Success',
          description: `Invoice ${updatedInvoice.invoiceNumber} marked as paid`,
        });
        return updatedInvoice;
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

export const useArchiveInvoice = () => {
  return {
    mutate: async (id: string) => {
      try {
        await invoiceApi.archiveInvoice(id);
        toast({
          title: 'Success',
          description: 'Invoice archived successfully',
        });
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

export const useBulkOperation = () => {
  return {
    mutate: async (operation: BulkInvoiceOperation) => {
      try {
        await invoiceApi.bulkOperation(operation);
        toast({
          title: 'Success',
          description: `Bulk ${operation.operation} completed successfully`,
        });
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        throw error;
      }
    },
    isPending: false,
    isError: false,
    error: null
  };
};

// Bulk operation hooks
export const useBulkInvoiceOperations = () => {
  const bulkDelete = async (invoiceIds: string[]) => {
    try {
      const operation: BulkInvoiceOperation = {
        operation: 'delete',
        invoiceIds,
      };
      await invoiceApi.bulkOperation(operation);
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoices deleted successfully`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  const bulkMarkAsPaid = async (invoiceIds: string[]) => {
    try {
      const operation: BulkInvoiceOperation = {
        operation: 'mark_as_paid',
        invoiceIds,
      };
      await invoiceApi.bulkOperation(operation);
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoices marked as paid`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  const bulkArchive = async (invoiceIds: string[]) => {
    try {
      const operation: BulkInvoiceOperation = {
        operation: 'archive',
        invoiceIds,
      };
      await invoiceApi.bulkOperation(operation);
      toast({
        title: 'Success',
        description: `${invoiceIds.length} invoices archived successfully`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  return {
    bulkDelete,
    bulkMarkAsPaid,
    bulkArchive,
    isBulkDeleting: false,
    isBulkMarkingAsPaid: false,
    isBulkArchiving: false,
  };
};

export const useInvoiceExport = () => {
  const exportInvoices = async (options: any) => {
    try {
      // Static export - just show success message
      console.log('Export invoices with options:', options);
      toast({
        title: 'Success',
        description: 'Invoices exported successfully',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  return {
    exportInvoices,
    isExporting: false,
    exportError: null,
  };
};

// Utility hook for optimistic updates
export const useOptimisticInvoiceUpdate = () => {
  const updateInvoiceOptimistically = (invoiceId: string, updates: Partial<Invoice>) => {
    // Static optimistic update - just log the operation
    console.log('Optimistic update for invoice:', invoiceId, updates);
  };

  return { updateInvoiceOptimistically };
};