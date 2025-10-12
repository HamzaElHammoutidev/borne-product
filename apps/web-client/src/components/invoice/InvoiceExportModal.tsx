import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { InvoiceExportOptions } from '@/shared/types/invoice';
import { Download, FileText, FileSpreadsheet, File } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface InvoiceExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (options: InvoiceExportOptions) => void;
  loading?: boolean;
}

const formatOptions = [
  { value: 'csv', label: 'CSV', icon: FileText, description: 'Comma-separated values' },
  { value: 'excel', label: 'Excel', icon: FileSpreadsheet, description: 'Microsoft Excel format' },
  { value: 'pdf', label: 'PDF', icon: File, description: 'Portable Document Format' },
];

export const InvoiceExportModal: React.FC<InvoiceExportModalProps> = ({
  isOpen,
  onClose,
  onExport,
  loading = false
}) => {
  const [options, setOptions] = useState<InvoiceExportOptions>({
    format: 'csv',
    includeItems: false,
    includePayments: false,
    includeClientDetails: false,
    filename: ''
  });

  const [dateRange, setDateRange] = useState({
    from: '',
    to: ''
  });

  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [clientFilter, setClientFilter] = useState<string[]>([]);
  const [currency, setCurrency] = useState('');

  const updateOption = (key: keyof InvoiceExportOptions, value: any) => {
    setOptions(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleExport = () => {
    // Build export options
    const exportOptions: InvoiceExportOptions = {
      ...options,
      filename: options.filename || `invoices_${new Date().toISOString().split('T')[0]}.${options.format}`
    };

    // Add date range if specified
    if (dateRange.from || dateRange.to) {
      exportOptions.dateRange = {
        from: dateRange.from,
        to: dateRange.to
      };
    }

    // Add filters if specified
    if (statusFilter.length > 0) {
      exportOptions.statusFilter = statusFilter;
    }

    if (clientFilter.length > 0) {
      exportOptions.clientFilter = clientFilter;
    }

    if (currency) {
      exportOptions.currency = currency;
    }

    onExport(exportOptions);
  };

  const handleClose = () => {
    // Reset form
    setOptions({
      format: 'csv',
      includeItems: false,
      includePayments: false,
      includeClientDetails: false,
      filename: ''
    });
    setDateRange({ from: '', to: '' });
    setStatusFilter([]);
    setClientFilter([]);
    setCurrency('');
    onClose();
  };

  const selectedFormat = formatOptions.find(f => f.value === options.format);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Invoices
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Format Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Export Format</Label>
            <div className="grid grid-cols-1 gap-3">
              {formatOptions.map((format) => {
                const IconComponent = format.icon;
                return (
                  <div
                    key={format.value}
                    className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                      options.format === format.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => updateOption('format', format.value)}
                  >
                    <IconComponent className="w-5 h-5 mr-3 text-gray-600" />
                    <div className="flex-1">
                      <div className="font-medium">{format.label}</div>
                      <div className="text-sm text-gray-500">{format.description}</div>
                    </div>
                    <input
                      type="radio"
                      checked={options.format === format.value}
                      onChange={() => updateOption('format', format.value)}
                      className="ml-2"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Filename */}
          <div className="space-y-2">
            <Label htmlFor="filename">Filename</Label>
            <Input
              id="filename"
              placeholder={`invoices_${new Date().toISOString().split('T')[0]}.${options.format}`}
              value={options.filename}
              onChange={(e) => updateOption('filename', e.target.value)}
            />
          </div>

          <Separator />

          {/* Date Range Filter */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Date Range (Optional)</Label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="dateFrom">From Date</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="dateTo">To Date</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Additional Data Options */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Include Additional Data</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeItems"
                  checked={options.includeItems}
                  onCheckedChange={(checked) => updateOption('includeItems', checked)}
                />
                <Label htmlFor="includeItems">Include Invoice Items</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includePayments"
                  checked={options.includePayments}
                  onCheckedChange={(checked) => updateOption('includePayments', checked)}
                />
                <Label htmlFor="includePayments">Include Payment History</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeClientDetails"
                  checked={options.includeClientDetails}
                  onCheckedChange={(checked) => updateOption('includeClientDetails', checked)}
                />
                <Label htmlFor="includeClientDetails">Include Client Details</Label>
              </div>
            </div>
          </div>

          <Separator />

          {/* Filters */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Filters (Optional)</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="statusFilter">Status Filter</Label>
                <Select
                  value={statusFilter[0] || ''}
                  onValueChange={(value) => setStatusFilter(value ? [value] : [])}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={currency}
                  onValueChange={setCurrency}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All currencies" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All currencies</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                    <SelectItem value="CAD">CAD</SelectItem>
                    <SelectItem value="AUD">AUD</SelectItem>
                    <SelectItem value="CHF">CHF</SelectItem>
                    <SelectItem value="JPY">JPY</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={loading}>
            {loading ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Export {selectedFormat?.label}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceExportModal;


