import React, { useState } from 'react';
import { ConfirmationDialog } from '@/shared/components/ui/confirmation-dialog';
import { Invoice } from '@/shared/types/invoice';
import { toast } from 'sonner';

interface InvoiceDeleteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (invoice: Invoice) => Promise<void>;
  invoice: Invoice | null;
  isBulk?: boolean;
  selectedCount?: number;
}

/**
 * InvoiceDeleteModal - Confirmation dialog for invoice deletion
 * 
 * Features:
 * - Single invoice deletion with invoice details
 * - Bulk deletion with count
 * - Destructive styling for delete actions
 * - Loading states during deletion
 * - Proper error handling
 */
export const InvoiceDeleteModal: React.FC<InvoiceDeleteModalProps> = ({
  open,
  onOpenChange,
  onConfirm,
  invoice,
  isBulk = false,
  selectedCount = 0,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    if (!invoice && !isBulk) return;
    
    setIsDeleting(true);
    
    try {
      if (isBulk) {
        // For bulk delete, we don't need the specific invoice
        await onConfirm(null as any);
      } else if (invoice) {
        await onConfirm(invoice);
      }
      
      // Close modal on success
      onOpenChange(false);
    } catch (error) {
      console.error('Error deleting invoice(s):', error);
      toast.error('Erreur lors de la suppression', {
        description: 'Impossible de supprimer la facture. Veuillez réessayer.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const getTitle = () => {
    if (isBulk) {
      return `Supprimer ${selectedCount} facture${selectedCount > 1 ? 's' : ''}`;
    }
    return `Supprimer la facture ${invoice?.invoiceNumber || ''}`;
  };

  const getDescription = () => {
    if (isBulk) {
      return `Êtes-vous sûr de vouloir supprimer ${selectedCount} facture${selectedCount > 1 ? 's' : ''} ? Cette action est irréversible et supprimera définitivement ${selectedCount > 1 ? 'ces factures' : 'cette facture'} de votre système.`;
    }
    
    if (invoice) {
      return `Êtes-vous sûr de vouloir supprimer la facture "${invoice.invoiceNumber}" ? Cette action est irréversible et supprimera définitivement cette facture de votre système.`;
    }
    
    return 'Êtes-vous sûr de vouloir supprimer cette facture ?';
  };

  const getConfirmText = () => {
    if (isBulk) {
      return `Supprimer ${selectedCount} facture${selectedCount > 1 ? 's' : ''}`;
    }
    return 'Supprimer la facture';
  };

  return (
    <ConfirmationDialog
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={handleConfirm}
      title={getTitle()}
      description={getDescription()}
      confirmText={getConfirmText()}
      cancelText="Annuler"
      variant="destructive"
      isLoading={isDeleting}
    />
  );
};

export default InvoiceDeleteModal;
