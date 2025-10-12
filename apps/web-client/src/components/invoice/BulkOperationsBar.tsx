import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { 
  MoreHorizontal, 
  Send, 
  CheckCircle, 
  Archive, 
  Trash2,
  Download,
  Bell,
  Tag,
  X
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface BulkOperationsBarProps {
  selectedCount: number;
  selectedInvoices: string[];
  onBulkAction: (action: string, invoiceIds: string[]) => void;
  onClearSelection: () => void;
  loading?: boolean;
}

export const BulkOperationsBar: React.FC<BulkOperationsBarProps> = ({
  selectedCount,
  selectedInvoices,
  onBulkAction,
  onClearSelection,
  loading = false
}) => {
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  if (selectedCount === 0) {
    return null;
  }

  const handleBulkAction = async (action: string) => {
    setActionLoading(action);
    try {
      await onBulkAction(action, selectedInvoices);
      toast({
        title: 'Success',
        description: `Bulk ${action.replace('_', ' ')} completed successfully`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to perform bulk ${action.replace('_', ' ')}`,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'mark_as_sent': return Send;
      case 'mark_as_paid': return CheckCircle;
      case 'archive': return Archive;
      case 'delete': return Trash2;
      case 'export': return Download;
      case 'send_reminders': return Bell;
      case 'add_tags': return Tag;
      default: return MoreHorizontal;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'mark_as_sent': return 'Mark as Sent';
      case 'mark_as_paid': return 'Mark as Paid';
      case 'archive': return 'Archive';
      case 'delete': return 'Delete';
      case 'export': return 'Export Selected';
      case 'send_reminders': return 'Send Reminders';
      case 'add_tags': return 'Add Tags';
      default: return action.replace('_', ' ');
    }
  };

  const getActionVariant = (action: string): "default" | "destructive" | "outline" | "secondary" | "ghost" | "link" => {
    switch (action) {
      case 'delete': return 'destructive';
      case 'archive': return 'outline';
      default: return 'default';
    }
  };

  const bulkActions = [
    { action: 'mark_as_sent', label: 'Mark as Sent', icon: Send },
    { action: 'mark_as_paid', label: 'Mark as Paid', icon: CheckCircle },
    { action: 'archive', label: 'Archive', icon: Archive },
    { action: 'export', label: 'Export Selected', icon: Download },
    { action: 'send_reminders', label: 'Send Reminders', icon: Bell },
    { action: 'add_tags', label: 'Add Tags', icon: Tag },
    { action: 'delete', label: 'Delete', icon: Trash2, destructive: true },
  ];

  return (
    <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-3">
        <Badge variant="secondary" className="text-sm">
          {selectedCount} selected
        </Badge>
        <span className="text-sm text-gray-600">
          {selectedCount === 1 ? 'invoice' : 'invoices'} selected
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Quick Actions */}
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkAction('mark_as_sent')}
            disabled={loading || actionLoading === 'mark_as_sent'}
          >
            {actionLoading === 'mark_as_sent' ? (
              <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="ml-1">Send</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkAction('mark_as_paid')}
            disabled={loading || actionLoading === 'mark_as_paid'}
          >
            {actionLoading === 'mark_as_paid' ? (
              <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            <span className="ml-1">Paid</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBulkAction('archive')}
            disabled={loading || actionLoading === 'archive'}
          >
            {actionLoading === 'archive' ? (
              <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Archive className="w-4 h-4" />
            )}
            <span className="ml-1">Archive</span>
          </Button>
        </div>

        {/* More Actions Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" disabled={loading}>
              <MoreHorizontal className="w-4 h-4" />
              <span className="ml-1">More</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => handleBulkAction('export')}
              disabled={loading || actionLoading === 'export'}
            >
              <Download className="mr-2 h-4 w-4" />
              Export Selected
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => handleBulkAction('send_reminders')}
              disabled={loading || actionLoading === 'send_reminders'}
            >
              <Bell className="mr-2 h-4 w-4" />
              Send Reminders
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => handleBulkAction('add_tags')}
              disabled={loading || actionLoading === 'add_tags'}
            >
              <Tag className="mr-2 h-4 w-4" />
              Add Tags
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => handleBulkAction('delete')}
              disabled={loading || actionLoading === 'delete'}
              className="text-red-600 focus:text-red-600"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Clear Selection */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearSelection}
          disabled={loading}
        >
          <X className="w-4 h-4" />
          <span className="ml-1">Clear</span>
        </Button>
      </div>
    </div>
  );
};

export default BulkOperationsBar;


