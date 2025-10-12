import React, { useState } from 'react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Invoice, InvoiceSearchFilters } from '@/shared/types/invoice';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { InvoiceDetailsPopup } from './InvoiceDetailsPopup';
import { 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Copy, 
  Send, 
  CheckCircle, 
  Archive, 
  Trash2,
  Download,
  Calendar,
  User,
  DollarSign,
  Package,
  AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';

interface EnhancedInvoiceTableProps {
  invoices: Invoice[];
  loading?: boolean;
  onEdit?: (invoice: Invoice) => void;
  onDuplicate?: (invoice: Invoice) => void;
  onSend?: (invoice: Invoice) => void;
  onMarkAsPaid?: (invoice: Invoice) => void;
  onArchive?: (invoice: Invoice) => void;
  onDelete?: (invoice: Invoice) => void;
  onDownload?: (invoice: Invoice) => void;
  onBulkAction?: (action: string, invoiceIds: string[]) => void;
  selectedInvoices?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
}

export const EnhancedInvoiceTable: React.FC<EnhancedInvoiceTableProps> = ({
  invoices,
  loading = false,
  onEdit,
  onDuplicate,
  onSend,
  onMarkAsPaid,
  onArchive,
  onDelete,
  onDownload,
  onBulkAction,
  selectedInvoices = [],
  onSelectionChange
}) => {
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const formatCurrency = (amount: number, currency: string = 'EUR') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (date: string | Date) => {
    return format(new Date(date), 'MMM dd, yyyy');
  };

  const isOverdue = (invoice: Invoice) => {
    return invoice.status === 'overdue' || 
      (invoice.dueDate && new Date(invoice.dueDate) < new Date() && invoice.status !== 'paid');
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectionChange?.(invoices.map(invoice => invoice.id));
    } else {
      onSelectionChange?.([]);
    }
  };

  const handleSelectInvoice = (invoiceId: string, checked: boolean) => {
    if (checked) {
      onSelectionChange?.([...selectedInvoices, invoiceId]);
    } else {
      onSelectionChange?.(selectedInvoices.filter(id => id !== invoiceId));
    }
  };

  const handleViewDetails = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsDetailsOpen(true);
  };

  const columns = [
    {
      id: 'select',
      header: ({ table }: any) => (
        <Checkbox
          checked={selectedInvoices.length === invoices.length && invoices.length > 0}
          onCheckedChange={handleSelectAll}
          aria-label="Select all invoices"
        />
      ),
      cell: ({ row }: any) => (
        <Checkbox
          checked={selectedInvoices.includes(row.original.id)}
          onCheckedChange={(checked) => handleSelectInvoice(row.original.id, checked as boolean)}
          aria-label={`Select invoice ${row.original.invoiceNumber}`}
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'invoiceNumber',
      header: 'Invoice #',
      cell: ({ row }: any) => (
        <div className="font-medium">
          {row.getValue('invoiceNumber')}
        </div>
      ),
    },
    {
      accessorKey: 'client',
      header: 'Client',
      cell: ({ row }: any) => {
        const invoice = row.original as Invoice;
        return (
          <div className="space-y-1">
            <div className="font-medium">{invoice.client?.name || 'N/A'}</div>
            {invoice.client?.email && (
              <div className="text-sm text-gray-500">{invoice.client.email}</div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'issueDate',
      header: 'Issue Date',
      cell: ({ row }: any) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          {formatDate(row.getValue('issueDate'))}
        </div>
      ),
    },
    {
      accessorKey: 'dueDate',
      header: 'Due Date',
      cell: ({ row }: any) => {
        const invoice = row.original as Invoice;
        const overdue = isOverdue(invoice);
        return (
          <div className={`flex items-center gap-2 ${overdue ? 'text-red-600' : ''}`}>
            <Calendar className="w-4 h-4 text-gray-400" />
            {invoice.dueDate ? formatDate(invoice.dueDate) : 'N/A'}
            {overdue && <AlertTriangle className="w-4 h-4 text-red-500" />}
          </div>
        );
      },
    },
    {
      accessorKey: 'totalAmount',
      header: 'Amount',
      cell: ({ row }: any) => {
        const invoice = row.original as Invoice;
        return (
          <div className="space-y-1">
            <div className="font-semibold">
              {formatCurrency(invoice.totalAmount, invoice.currency)}
            </div>
            {invoice.paidAmount > 0 && (
              <div className="text-sm text-green-600">
                Paid: {formatCurrency(invoice.paidAmount, invoice.currency)}
              </div>
            )}
            {invoice.remainingAmount > 0 && (
              <div className="text-sm text-orange-600">
                Due: {formatCurrency(invoice.remainingAmount, invoice.currency)}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: any) => (
        <InvoiceStatusBadge status={row.getValue('status')} />
      ),
    },
    {
      accessorKey: 'priority',
      header: 'Priority',
      cell: ({ row }: any) => (
        <PriorityBadge priority={row.getValue('priority')} />
      ),
    },
    {
      accessorKey: 'itemCount',
      header: 'Items',
      cell: ({ row }: any) => (
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-gray-400" />
          <Badge variant="outline" className="text-xs">
            {row.getValue('itemCount')}
          </Badge>
        </div>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ row }: any) => (
        <div className="text-sm text-gray-500">
          {formatDate(row.getValue('createdAt'))}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const invoice = row.original as Invoice;
        
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleViewDetails(invoice)}>
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </DropdownMenuItem>
              
              {onDownload && (
                <DropdownMenuItem onClick={() => onDownload(invoice)}>
                  <Download className="mr-2 h-4 w-4" />
                  Download PDF
                </DropdownMenuItem>
              )}
              
              <DropdownMenuSeparator />
              
              {onEdit && invoice.status === 'draft' && (
                <DropdownMenuItem onClick={() => onEdit(invoice)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
              )}
              
              {onDuplicate && (
                <DropdownMenuItem onClick={() => onDuplicate(invoice)}>
                  <Copy className="mr-2 h-4 w-4" />
                  Duplicate
                </DropdownMenuItem>
              )}
              
              {onSend && invoice.status === 'draft' && (
                <DropdownMenuItem onClick={() => onSend(invoice)}>
                  <Send className="mr-2 h-4 w-4" />
                  Send
                </DropdownMenuItem>
              )}
              
              {onMarkAsPaid && (invoice.status === 'sent' || invoice.status === 'overdue') && (
                <DropdownMenuItem onClick={() => onMarkAsPaid(invoice)}>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark as Paid
                </DropdownMenuItem>
              )}
              
              <DropdownMenuSeparator />
              
              {onArchive && invoice.status === 'paid' && (
                <DropdownMenuItem onClick={() => onArchive(invoice)}>
                  <Archive className="mr-2 h-4 w-4" />
                  Archive
                </DropdownMenuItem>
              )}
              
              {onDelete && invoice.status === 'draft' && (
                <DropdownMenuItem 
                  onClick={() => onDelete(invoice)}
                  className="text-red-600"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={invoices}
        loading={loading}
        searchKey="invoiceNumber"
        searchPlaceholder="Search invoices..."
      />
      
      <InvoiceDetailsPopup
        invoice={selectedInvoice}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onEdit={onEdit}
        onSend={onSend}
        onArchive={onArchive}
        onDelete={onDelete}
        onDownload={onDownload}
      />
    </>
  );
};

export default EnhancedInvoiceTable;


