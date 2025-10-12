import { useMemo } from 'react';

/**
 * Invoice State Machine Hook
 * 
 * Manages invoice status transitions and available actions based on current state.
 * Implements business rules for invoice lifecycle:
 * 
 * DRAFT → SENT → PAID/OVERDUE → ARCHIVED
 *         ↓       ↓
 *     CANCELLED CANCELLED
 * 
 * @author BizSecure Engineering Team
 */

export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'ARCHIVED' | 'PARTIALLY_PAID';

export interface InvoiceAction {
  id: string;
  label: string;
  description: string;
  icon?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost';
  confirmRequired?: boolean;
  confirmMessage?: string;
}

export interface InvoiceStateInfo {
  status: InvoiceStatus;
  displayName: string;
  description: string;
  color: string;
  bgColor: string;
  textColor: string;
  icon: string;
  isEditable: boolean;
  isDeletable: boolean;
  isFinal: boolean;
  availableActions: InvoiceAction[];
  allowedTransitions: InvoiceStatus[];
}

/**
 * Hook for invoice state management
 */
export const useInvoiceStateMachine = (currentStatus: InvoiceStatus) => {
  
  /**
   * Get status display information
   */
  const getStatusInfo = useMemo((): InvoiceStateInfo => {
    const baseActions: Record<InvoiceStatus, InvoiceAction[]> = {
      DRAFT: [
        {
          id: 'edit',
          label: 'Edit',
          description: 'Edit invoice details',
          icon: 'Edit',
          variant: 'default',
        },
        {
          id: 'send',
          label: 'Send',
          description: 'Mark as sent to client',
          icon: 'Send',
          variant: 'default',
        },
        {
          id: 'delete',
          label: 'Delete',
          description: 'Delete this draft',
          icon: 'Trash2',
          variant: 'destructive',
          confirmRequired: true,
          confirmMessage: 'Are you sure you want to delete this draft invoice?',
        },
      ],
      SENT: [
        {
          id: 'view',
          label: 'View',
          description: 'View invoice details',
          icon: 'Eye',
          variant: 'outline',
        },
        {
          id: 'markPaid',
          label: 'Mark as Paid',
          description: 'Mark invoice as fully paid',
          icon: 'CheckCircle',
          variant: 'default',
        },
        {
          id: 'addPayment',
          label: 'Record Payment',
          description: 'Add a payment record',
          icon: 'DollarSign',
          variant: 'default',
        },
        {
          id: 'download',
          label: 'Download PDF',
          description: 'Download invoice as PDF',
          icon: 'Download',
          variant: 'outline',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          description: 'Cancel this invoice',
          icon: 'XCircle',
          variant: 'destructive',
          confirmRequired: true,
          confirmMessage: 'Are you sure you want to cancel this invoice?',
        },
      ],
      PARTIALLY_PAID: [
        {
          id: 'view',
          label: 'View',
          description: 'View invoice details',
          icon: 'Eye',
          variant: 'outline',
        },
        {
          id: 'markPaid',
          label: 'Mark as Paid',
          description: 'Mark invoice as fully paid',
          icon: 'CheckCircle',
          variant: 'default',
        },
        {
          id: 'addPayment',
          label: 'Record Payment',
          description: 'Add another payment',
          icon: 'DollarSign',
          variant: 'default',
        },
        {
          id: 'sendReminder',
          label: 'Send Reminder',
          description: 'Send payment reminder',
          icon: 'Bell',
          variant: 'outline',
        },
        {
          id: 'download',
          label: 'Download PDF',
          description: 'Download invoice as PDF',
          icon: 'Download',
          variant: 'outline',
        },
      ],
      OVERDUE: [
        {
          id: 'view',
          label: 'View',
          description: 'View invoice details',
          icon: 'Eye',
          variant: 'outline',
        },
        {
          id: 'markPaid',
          label: 'Mark as Paid',
          description: 'Mark invoice as paid',
          icon: 'CheckCircle',
          variant: 'default',
        },
        {
          id: 'addPayment',
          label: 'Record Payment',
          description: 'Add a payment record',
          icon: 'DollarSign',
          variant: 'default',
        },
        {
          id: 'sendReminder',
          label: 'Send Reminder',
          description: 'Send overdue notice',
          icon: 'AlertTriangle',
          variant: 'destructive',
        },
        {
          id: 'download',
          label: 'Download PDF',
          description: 'Download invoice as PDF',
          icon: 'Download',
          variant: 'outline',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          description: 'Cancel this invoice',
          icon: 'XCircle',
          variant: 'destructive',
          confirmRequired: true,
          confirmMessage: 'Are you sure you want to cancel this overdue invoice?',
        },
      ],
      PAID: [
        {
          id: 'view',
          label: 'View',
          description: 'View invoice details',
          icon: 'Eye',
          variant: 'outline',
        },
        {
          id: 'download',
          label: 'Download PDF',
          description: 'Download invoice as PDF',
          icon: 'Download',
          variant: 'default',
        },
        {
          id: 'archive',
          label: 'Archive',
          description: 'Archive this invoice',
          icon: 'Archive',
          variant: 'outline',
        },
      ],
      CANCELLED: [
        {
          id: 'view',
          label: 'View',
          description: 'View invoice details',
          icon: 'Eye',
          variant: 'outline',
        },
        {
          id: 'download',
          label: 'Download PDF',
          description: 'Download invoice as PDF',
          icon: 'Download',
          variant: 'outline',
        },
      ],
      ARCHIVED: [
        {
          id: 'view',
          label: 'View',
          description: 'View invoice details',
          icon: 'Eye',
          variant: 'outline',
        },
        {
          id: 'download',
          label: 'Download PDF',
          description: 'Download invoice as PDF',
          icon: 'Download',
          variant: 'outline',
        },
      ],
    };
    
    const statusConfig: Record<InvoiceStatus, Omit<InvoiceStateInfo, 'status' | 'availableActions'>> = {
      DRAFT: {
        displayName: 'Draft',
        description: 'Invoice is being prepared',
        color: 'gray',
        bgColor: 'bg-gray-100',
        textColor: 'text-gray-800',
        icon: 'FileText',
        isEditable: true,
        isDeletable: true,
        isFinal: false,
        allowedTransitions: ['SENT', 'CANCELLED'],
      },
      SENT: {
        displayName: 'Sent',
        description: 'Invoice has been sent to client',
        color: 'blue',
        bgColor: 'bg-blue-100',
        textColor: 'text-blue-800',
        icon: 'Send',
        isEditable: false,
        isDeletable: false,
        isFinal: false,
        allowedTransitions: ['PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED'],
      },
      PARTIALLY_PAID: {
        displayName: 'Partially Paid',
        description: 'Invoice has been partially paid',
        color: 'yellow',
        bgColor: 'bg-yellow-100',
        textColor: 'text-yellow-800',
        icon: 'DollarSign',
        isEditable: false,
        isDeletable: false,
        isFinal: false,
        allowedTransitions: ['PAID', 'OVERDUE'],
      },
      OVERDUE: {
        displayName: 'Overdue',
        description: 'Payment is overdue',
        color: 'red',
        bgColor: 'bg-red-100',
        textColor: 'text-red-800',
        icon: 'AlertTriangle',
        isEditable: false,
        isDeletable: false,
        isFinal: false,
        allowedTransitions: ['PAID', 'PARTIALLY_PAID', 'CANCELLED'],
      },
      PAID: {
        displayName: 'Paid',
        description: 'Invoice has been fully paid',
        color: 'green',
        bgColor: 'bg-green-100',
        textColor: 'text-green-800',
        icon: 'CheckCircle',
        isEditable: false,
        isDeletable: false,
        isFinal: true,
        allowedTransitions: ['ARCHIVED'],
      },
      CANCELLED: {
        displayName: 'Cancelled',
        description: 'Invoice has been cancelled',
        color: 'red',
        bgColor: 'bg-red-100',
        textColor: 'text-red-800',
        icon: 'XCircle',
        isEditable: false,
        isDeletable: false,
        isFinal: true,
        allowedTransitions: [],
      },
      ARCHIVED: {
        displayName: 'Archived',
        description: 'Invoice has been archived',
        color: 'gray',
        bgColor: 'bg-gray-100',
        textColor: 'text-gray-600',
        icon: 'Archive',
        isEditable: false,
        isDeletable: false,
        isFinal: true,
        allowedTransitions: [],
      },
    };
    
    const config = statusConfig[currentStatus];
    const actions = baseActions[currentStatus] || [];
    
    return {
      status: currentStatus,
      ...config,
      availableActions: actions,
    };
  }, [currentStatus]);
  
  /**
   * Check if transition is allowed
   */
  const canTransitionTo = useMemo(() => {
    return (targetStatus: InvoiceStatus): boolean => {
      return getStatusInfo.allowedTransitions.includes(targetStatus);
    };
  }, [getStatusInfo]);
  
  /**
   * Get action by ID
   */
  const getAction = useMemo(() => {
    return (actionId: string): InvoiceAction | undefined => {
      return getStatusInfo.availableActions.find(action => action.id === actionId);
    };
  }, [getStatusInfo]);
  
  /**
   * Check if action is available
   */
  const hasAction = useMemo(() => {
    return (actionId: string): boolean => {
      return getStatusInfo.availableActions.some(action => action.id === actionId);
    };
  }, [getStatusInfo]);
  
  return {
    statusInfo: getStatusInfo,
    canTransitionTo,
    getAction,
    hasAction,
    isEditable: getStatusInfo.isEditable,
    isDeletable: getStatusInfo.isDeletable,
    isFinal: getStatusInfo.isFinal,
    availableActions: getStatusInfo.availableActions,
  };
};

export default useInvoiceStateMachine;

