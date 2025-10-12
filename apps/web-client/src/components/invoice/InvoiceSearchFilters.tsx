import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { InvoiceSearchFilters as SearchFilters, InvoiceStatus, InvoicePriority, Currency } from '@/shared/types/invoice';
import { 
  Search, 
  Filter, 
  X, 
  Calendar as CalendarIcon,
  DollarSign,
  User,
  FileText,
  ChevronDown
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface InvoiceSearchFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onSearch: () => void;
  onClear: () => void;
  loading?: boolean;
}

const statusOptions: { value: InvoiceStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'archived', label: 'Archived' },
];

const priorityOptions: { value: InvoicePriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const currencyOptions: { value: Currency; label: string }[] = [
  { value: 'EUR', label: 'EUR' },
  { value: 'USD', label: 'USD' },
  { value: 'GBP', label: 'GBP' },
  { value: 'CAD', label: 'CAD' },
  { value: 'AUD', label: 'AUD' },
  { value: 'CHF', label: 'CHF' },
  { value: 'JPY', label: 'JPY' },
];

export const InvoiceSearchFilters: React.FC<InvoiceSearchFiltersProps> = ({
  filters,
  onFiltersChange,
  onSearch,
  onClear,
  loading = false
}) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const updateFilter = (key: keyof SearchFilters, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const removeFilter = (key: keyof SearchFilters) => {
    const newFilters = { ...filters };
    delete newFilters[key];
    onFiltersChange(newFilters);
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.globalSearch) count++;
    if (filters.invoiceNumber) count++;
    if (filters.clientName) count++;
    if (filters.clientEmail) count++;
    if (filters.status && filters.status.length > 0) count++;
    if (filters.priority && filters.priority.length > 0) count++;
    if (filters.currency && filters.currency.length > 0) count++;
    if (filters.issueDateFrom || filters.issueDateTo) count++;
    if (filters.dueDateFrom || filters.dueDateTo) count++;
    if (filters.amountFrom || filters.amountTo) count++;
    if (filters.hasPayments !== undefined) count++;
    if (filters.isOverdue !== undefined) count++;
    if (filters.hasNotes !== undefined) count++;
    if (filters.hasQuote !== undefined) count++;
    return count;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <div className="space-y-4">
      {/* Main Search Bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search invoices by number, client name, or notes..."
            value={filters.globalSearch || ''}
            onChange={(e) => updateFilter('globalSearch', e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={onSearch} disabled={loading}>
          <Search className="w-4 h-4 mr-2" />
          Search
        </Button>
        <Popover open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount}
                </Badge>
              )}
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96" align="start">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Advanced Filters</h4>
                {activeFiltersCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={onClear}>
                    <X className="w-4 h-4 mr-1" />
                    Clear All
                  </Button>
                )}
              </div>
              
              <Separator />
              
              {/* Specific Field Filters */}
              <div className="space-y-3">
                <div>
                  <Label htmlFor="invoiceNumber">Invoice Number</Label>
                  <Input
                    id="invoiceNumber"
                    placeholder="e.g., INV-2024-001"
                    value={filters.invoiceNumber || ''}
                    onChange={(e) => updateFilter('invoiceNumber', e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="clientName">Client Name</Label>
                  <Input
                    id="clientName"
                    placeholder="Client name"
                    value={filters.clientName || ''}
                    onChange={(e) => updateFilter('clientName', e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="clientEmail">Client Email</Label>
                  <Input
                    id="clientEmail"
                    placeholder="client@example.com"
                    value={filters.clientEmail || ''}
                    onChange={(e) => updateFilter('clientEmail', e.target.value)}
                  />
                </div>
              </div>
              
              <Separator />
              
              {/* Status and Priority Filters */}
              <div className="space-y-3">
                <div>
                  <Label>Status</Label>
                  <Select
                    value={filters.status?.[0] || ''}
                    onValueChange={(value) => updateFilter('status', value ? [value as InvoiceStatus] : [])}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Statuses</SelectItem>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Priority</Label>
                  <Select
                    value={filters.priority?.[0] || ''}
                    onValueChange={(value) => updateFilter('priority', value ? [value as InvoicePriority] : [])}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Priorities</SelectItem>
                      {priorityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Currency</Label>
                  <Select
                    value={filters.currency?.[0] || ''}
                    onValueChange={(value) => updateFilter('currency', value ? [value as Currency] : [])}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Currencies</SelectItem>
                      {currencyOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <Separator />
              
              {/* Date Range Filters */}
              <div className="space-y-3">
                <div>
                  <Label>Issue Date Range</Label>
                  <div className="flex items-center gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="flex-1 justify-start">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.issueDateFrom ? format(new Date(filters.issueDateFrom), 'MMM dd') : 'From'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={filters.issueDateFrom ? new Date(filters.issueDateFrom) : undefined}
                          onSelect={(date) => updateFilter('issueDateFrom', date ? date.toISOString().split('T')[0] : undefined)}
                        />
                      </PopoverContent>
                    </Popover>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="flex-1 justify-start">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.issueDateTo ? format(new Date(filters.issueDateTo), 'MMM dd') : 'To'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={filters.issueDateTo ? new Date(filters.issueDateTo) : undefined}
                          onSelect={(date) => updateFilter('issueDateTo', date ? date.toISOString().split('T')[0] : undefined)}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                
                <div>
                  <Label>Due Date Range</Label>
                  <div className="flex items-center gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="flex-1 justify-start">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dueDateFrom ? format(new Date(filters.dueDateFrom), 'MMM dd') : 'From'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={filters.dueDateFrom ? new Date(filters.dueDateFrom) : undefined}
                          onSelect={(date) => updateFilter('dueDateFrom', date ? date.toISOString().split('T')[0] : undefined)}
                        />
                      </PopoverContent>
                    </Popover>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="flex-1 justify-start">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dueDateTo ? format(new Date(filters.dueDateTo), 'MMM dd') : 'To'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={filters.dueDateTo ? new Date(filters.dueDateTo) : undefined}
                          onSelect={(date) => updateFilter('dueDateTo', date ? date.toISOString().split('T')[0] : undefined)}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              {/* Amount Range Filters */}
              <div className="space-y-3">
                <div>
                  <Label>Amount Range</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={filters.amountFrom || ''}
                      onChange={(e) => updateFilter('amountFrom', e.target.value ? parseFloat(e.target.value) : undefined)}
                    />
                    <span className="text-gray-500">to</span>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={filters.amountTo || ''}
                      onChange={(e) => updateFilter('amountTo', e.target.value ? parseFloat(e.target.value) : undefined)}
                    />
                  </div>
                </div>
              </div>
              
              <Separator />
              
              {/* Boolean Filters */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="hasPayments"
                    checked={filters.hasPayments || false}
                    onChange={(e) => updateFilter('hasPayments', e.target.checked ? true : undefined)}
                    className="rounded"
                  />
                  <Label htmlFor="hasPayments">Has Payments</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isOverdue"
                    checked={filters.isOverdue || false}
                    onChange={(e) => updateFilter('isOverdue', e.target.checked ? true : undefined)}
                    className="rounded"
                  />
                  <Label htmlFor="isOverdue">Overdue</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="hasNotes"
                    checked={filters.hasNotes || false}
                    onChange={(e) => updateFilter('hasNotes', e.target.checked ? true : undefined)}
                    className="rounded"
                  />
                  <Label htmlFor="hasNotes">Has Notes</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="hasQuote"
                    checked={filters.hasQuote || false}
                    onChange={(e) => updateFilter('hasQuote', e.target.checked ? true : undefined)}
                    className="rounded"
                  />
                  <Label htmlFor="hasQuote">Has Quote</Label>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      
      {/* Active Filters Display */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.globalSearch && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Search: {filters.globalSearch}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => removeFilter('globalSearch')}
              />
            </Badge>
          )}
          {filters.invoiceNumber && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Invoice: {filters.invoiceNumber}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => removeFilter('invoiceNumber')}
              />
            </Badge>
          )}
          {filters.clientName && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Client: {filters.clientName}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => removeFilter('clientName')}
              />
            </Badge>
          )}
          {filters.status && filters.status.length > 0 && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Status: {filters.status.join(', ')}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => removeFilter('status')}
              />
            </Badge>
          )}
          {filters.priority && filters.priority.length > 0 && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Priority: {filters.priority.join(', ')}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => removeFilter('priority')}
              />
            </Badge>
          )}
          {filters.issueDateFrom && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Issue Date: {format(new Date(filters.issueDateFrom), 'MMM dd')}
              {filters.issueDateTo && ` - ${format(new Date(filters.issueDateTo), 'MMM dd')}`}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => {
                  removeFilter('issueDateFrom');
                  removeFilter('issueDateTo');
                }}
              />
            </Badge>
          )}
          {filters.amountFrom && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Amount: {filters.amountFrom}
              {filters.amountTo && ` - ${filters.amountTo}`}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => {
                  removeFilter('amountFrom');
                  removeFilter('amountTo');
                }}
              />
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};

export default InvoiceSearchFilters;


