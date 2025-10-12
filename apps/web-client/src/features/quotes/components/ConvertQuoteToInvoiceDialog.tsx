import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, addDays } from 'date-fns';
import { FileText, ArrowRight, Calendar, DollarSign, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import invoiceService from '@/shared/services/invoiceService';

/**
 * Convert Quote to Invoice Dialog
 * 
 * Allows users to convert an accepted quote into an invoice with:
 * - Pre-filled data from quote
 * - Optional overrides (due date, payment terms)
 * - Field mapping preview
 * - Idempotent conversion
 * 
 * Morocco Features:
 * - Default payment terms: NET60 (B2B standard)
 * - MAD currency
 * - 20% VAT (standard rate)
 * 
 * @author BizSecure Engineering Team
 */

interface Quote {
  id: string;
  quoteNumber: string;
  clientId: string;
  clientName?: string;
  issueDate: string;
  validUntil?: string;
  subtotal: number;
  totalVat: number;
  totalAmount: number;
  currency?: string;
  items?: any[];
  notes?: string;
  convertedToInvoice?: boolean;
  invoiceId?: string;
}

interface ConvertQuoteToInvoiceDialogProps {
  quote: Quote | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (invoiceId: string) => void;
}

const paymentTermOptions = [
  { value: 0, label: 'Due on Receipt', days: 0 },
  { value: 7, label: 'NET 7 (7 days)', days: 7 },
  { value: 15, label: 'NET 15 (15 days)', days: 15 },
  { value: 30, label: 'NET 30 (30 days)', days: 30 },
  { value: 60, label: 'NET 60 (60 days - Morocco B2B Standard)', days: 60, isDefault: true },
  { value: 90, label: 'NET 90 (90 days - Government)', days: 90 },
];

export const ConvertQuoteToInvoiceDialog: React.FC<ConvertQuoteToInvoiceDialogProps> = ({
  quote,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const navigate = useNavigate();
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [issueDate, setIssueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [paymentTermDays, setPaymentTermDays] = useState(60); // Morocco B2B default
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  // Calculate due date when issue date or payment terms change
  useEffect(() => {
    if (issueDate) {
      const issue = new Date(issueDate);
      const due = addDays(issue, paymentTermDays);
      setDueDate(format(due, 'yyyy-MM-dd'));
    }
  }, [issueDate, paymentTermDays]);

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen && quote) {
      setIssueDate(format(new Date(), 'yyyy-MM-dd'));
      setPaymentTermDays(60);
      setNotes(`Converted from Quote #${quote.quoteNumber}`);
      setError(null);
    }
  }, [isOpen, quote]);

  const handleConvert = async () => {
    if (!quote) return;

    // Check if already converted
    if (quote.convertedToInvoice && quote.invoiceId) {
      toast.info('Quote already converted', {
        description: 'This quote has already been converted to an invoice.',
        action: {
          label: 'View Invoice',
          onClick: () => navigate(`/invoices/${quote.invoiceId}`),
        },
      });
      onClose();
      return;
    }

    setIsConverting(true);
    setError(null);

    try {
      const conversionOptions = {
        issueDate,
        dueDate,
        paymentTermDays,
        paymentTerms: `NET${paymentTermDays}`,
        notes,
      };

      // Convert quote to invoice
      const invoice = await invoiceService.convertFromQuote(quote.id, conversionOptions);

      toast.success('Quote converted successfully', {
        description: `Invoice #${invoice.invoiceNumber} has been created`,
      });

      // Call success callback
      if (onSuccess) {
        onSuccess(invoice.id);
      }

      // Navigate to invoice detail page
      navigate(`/invoices/${invoice.id}`);

      onClose();
    } catch (err: any) {
      console.error('Failed to convert quote to invoice:', err);
      setError(err.message || 'Failed to convert quote to invoice');
      toast.error('Conversion failed', {
        description: err.message || 'Failed to convert quote to invoice',
      });
    } finally {
      setIsConverting(false);
    }
  };

  if (!quote) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Convert Quote to Invoice
          </DialogTitle>
          <DialogDescription>
            Convert Quote #{quote.quoteNumber} into an invoice. You can customize the payment terms and due date.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-6">
          {/* Quote Summary */}
          <div className="rounded-lg border bg-gray-50 p-4">
            <h4 className="text-sm font-semibold mb-2">Quote Summary</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">Quote Number:</span>
                <span className="ml-2 font-medium">{quote.quoteNumber}</span>
              </div>
              <div>
                <span className="text-gray-500">Client:</span>
                <span className="ml-2 font-medium">{quote.clientName || 'N/A'}</span>
              </div>
              <div>
                <span className="text-gray-500">Issue Date:</span>
                <span className="ml-2">{format(new Date(quote.issueDate), 'dd MMM yyyy')}</span>
              </div>
              <div>
                <span className="text-gray-500">Total Amount:</span>
                <span className="ml-2 font-medium">
                  {new Intl.NumberFormat('fr-MA', {
                    style: 'currency',
                    currency: quote.currency || 'MAD',
                  }).format(quote.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Conversion Arrow */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-2 text-blue-600">
              <ArrowRight className="h-5 w-5" />
              <span className="text-sm font-medium">Converting to Invoice</span>
              <ArrowRight className="h-5 w-5" />
            </div>
          </div>

          {/* Invoice Configuration */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold">Invoice Configuration</h4>

            {/* Issue Date */}
            <div className="space-y-2">
              <Label htmlFor="issueDate" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Issue Date
              </Label>
              <Input
                id="issueDate"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                disabled={isConverting}
              />
            </div>

            {/* Payment Terms */}
            <div className="space-y-2">
              <Label htmlFor="paymentTerms" className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Payment Terms
              </Label>
              <Select
                value={paymentTermDays.toString()}
                onValueChange={(value) => setPaymentTermDays(parseInt(value))}
                disabled={isConverting}
              >
                <SelectTrigger id="paymentTerms">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentTermOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                      {option.isDefault && (
                        <span className="ml-2 text-xs text-blue-600">(Recommended)</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                Morocco B2B standard is 60 days. Government/NGO clients typically use 90 days.
              </p>
            </div>

            {/* Due Date (Calculated) */}
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date (Auto-calculated)</Label>
              <Input
                id="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={isConverting}
              />
              <p className="text-xs text-gray-500">
                Automatically calculated based on payment terms. You can override if needed.
              </p>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any additional notes for the invoice..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isConverting}
                rows={3}
              />
            </div>
          </div>

          {/* Field Mapping Preview */}
          <div className="rounded-lg border bg-blue-50 p-4">
            <h4 className="text-sm font-semibold mb-2 text-blue-900">What will be copied?</h4>
            <ul className="text-xs space-y-1 text-blue-800">
              <li>✓ Client information</li>
              <li>✓ All line items (products/services)</li>
              <li>✓ Subtotal, VAT, and total amounts</li>
              <li>✓ Currency ({quote.currency || 'MAD'})</li>
              <li>✓ Quote notes (appended to invoice notes)</li>
              <li>✓ Reference to original quote</li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isConverting}>
            Cancel
          </Button>
          <Button onClick={handleConvert} disabled={isConverting}>
            {isConverting ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Converting...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Create Invoice
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConvertQuoteToInvoiceDialog;

