import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Invoice, InvoiceItem, Payment } from '@/shared/types/invoice';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { 
  Calendar, 
  User, 
  DollarSign, 
  FileText, 
  CreditCard, 
  Download,
  Edit,
  Send,
  Archive,
  Trash2
} from 'lucide-react';

interface InvoiceDetailsPopupProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (invoice: Invoice) => void;
  onSend?: (invoice: Invoice) => void;
  onArchive?: (invoice: Invoice) => void;
  onDelete?: (invoice: Invoice) => void;
  onDownload?: (invoice: Invoice) => void;
}

export const InvoiceDetailsPopup: React.FC<InvoiceDetailsPopupProps> = ({
  invoice,
  isOpen,
  onClose,
  onEdit,
  onSend,
  onArchive,
  onDelete,
  onDownload
}) => {
  if (!invoice) return null;

  const formatCurrency = (amount: number, currency: string = 'EUR') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const isOverdue = invoice.status === 'overdue' || 
    (invoice.dueDate && new Date(invoice.dueDate) < new Date() && invoice.status !== 'paid');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold">
              Invoice {invoice.invoiceNumber}
            </DialogTitle>
            <div className="flex items-center gap-2">
              <InvoiceStatusBadge status={invoice.status} />
              <PriorityBadge priority={invoice.priority} />
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>Created {formatDate(invoice.createdAt)}</span>
              {invoice.updatedAt && (
                <>
                  <span>•</span>
                  <span>Updated {formatDate(invoice.updatedAt)}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              {onDownload && (
                <Button variant="outline" size="sm" onClick={() => onDownload(invoice)}>
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
              )}
              {onEdit && invoice.status === 'draft' && (
                <Button variant="outline" size="sm" onClick={() => onEdit(invoice)}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              )}
              {onSend && invoice.status === 'draft' && (
                <Button size="sm" onClick={() => onSend(invoice)}>
                  <Send className="w-4 h-4 mr-2" />
                  Send
                </Button>
              )}
              {onArchive && invoice.status === 'paid' && (
                <Button variant="outline" size="sm" onClick={() => onArchive(invoice)}>
                  <Archive className="w-4 h-4 mr-2" />
                  Archive
                </Button>
              )}
              {onDelete && invoice.status === 'draft' && (
                <Button variant="destructive" size="sm" onClick={() => onDelete(invoice)}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              )}
            </div>
          </div>

          {/* Client Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <User className="w-5 h-5" />
                Client Information
              </h3>
              <div className="space-y-2">
                <div>
                  <span className="text-sm font-medium text-gray-600">Name:</span>
                  <p className="text-sm">{invoice.client?.name || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-600">Email:</span>
                  <p className="text-sm">{invoice.client?.email || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-600">Phone:</span>
                  <p className="text-sm">{invoice.client?.phone || 'N/A'}</p>
                </div>
                {invoice.client?.address && (
                  <div>
                    <span className="text-sm font-medium text-gray-600">Address:</span>
                    <p className="text-sm">{invoice.client.address}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Invoice Details
              </h3>
              <div className="space-y-2">
                <div>
                  <span className="text-sm font-medium text-gray-600">Issue Date:</span>
                  <p className="text-sm">{formatDate(invoice.issueDate)}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-600">Due Date:</span>
                  <p className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
                    {invoice.dueDate ? formatDate(invoice.dueDate) : 'N/A'}
                    {isOverdue && ' (Overdue)'}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-600">Currency:</span>
                  <p className="text-sm">{invoice.currency}</p>
                </div>
                {invoice.quoteRef && (
                  <div>
                    <span className="text-sm font-medium text-gray-600">Quote Reference:</span>
                    <p className="text-sm">{invoice.quoteRef}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Financial Summary */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Financial Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Subtotal</p>
                <p className="text-lg font-semibold">{formatCurrency(invoice.subtotal, invoice.currency)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">VAT</p>
                <p className="text-lg font-semibold">{formatCurrency(invoice.totalVat, invoice.currency)}</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-600">Total Amount</p>
                <p className="text-lg font-semibold text-blue-700">{formatCurrency(invoice.totalAmount, invoice.currency)}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-600">Paid Amount</p>
                <p className="text-lg font-semibold text-green-700">{formatCurrency(invoice.paidAmount, invoice.currency)}</p>
              </div>
            </div>
            {invoice.remainingAmount > 0 && (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-yellow-600">Remaining Amount</p>
                <p className="text-lg font-semibold text-yellow-700">{formatCurrency(invoice.remainingAmount, invoice.currency)}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Invoice Items */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Invoice Items ({invoice.itemCount})
            </h3>
            <div className="space-y-2">
              {invoice.items.map((item, index) => (
                <div key={item.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{item.description}</p>
                    <p className="text-sm text-gray-600">
                      {item.quantity} × {formatCurrency(item.unitPrice, invoice.currency)} 
                      {item.taxRate > 0 && ` (${item.taxRate}% VAT)`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(item.lineTotal, invoice.currency)}</p>
                    {item.vatAmount > 0 && (
                      <p className="text-sm text-gray-600">+ {formatCurrency(item.vatAmount, invoice.currency)} VAT</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payments */}
          {invoice.payments && invoice.payments.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Payments ({invoice.payments.length})
                </h3>
                <div className="space-y-2">
                  {invoice.payments.map((payment, index) => (
                    <div key={payment.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{formatCurrency(payment.amount, invoice.currency)}</p>
                        <p className="text-sm text-gray-600">
                          {formatDate(payment.paymentDate)} • {payment.paymentMethod}
                          {payment.reference && ` • Ref: ${payment.reference}`}
                        </p>
                        {payment.notes && (
                          <p className="text-sm text-gray-500 mt-1">{payment.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Notes and Terms */}
          {(invoice.notes || invoice.terms || invoice.paymentTerms) && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Additional Information</h3>
                {invoice.notes && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Notes:</p>
                    <p className="text-sm bg-gray-50 p-3 rounded-lg">{invoice.notes}</p>
                  </div>
                )}
                {invoice.paymentTerms && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Payment Terms:</p>
                    <p className="text-sm bg-gray-50 p-3 rounded-lg">{invoice.paymentTerms}</p>
                  </div>
                )}
                {invoice.terms && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Terms & Conditions:</p>
                    <p className="text-sm bg-gray-50 p-3 rounded-lg">{invoice.terms}</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Tags */}
          {invoice.tags && invoice.tags.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {invoice.tags.map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceDetailsPopup;


