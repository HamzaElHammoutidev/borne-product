/**
 * WebSocket hook for real-time invoice updates
 */

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { webSocketService } from '@/shared/services/websocketService';
import userDataService from '@/services/userDataService';

/**
 * Real-time WebSocket connection for invoice updates
 */
export const useInvoiceWebSocket = (enterpriseId?: string) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Only connect if we have a valid enterprise context and WebSocket is enabled
    console.log('Invoice WebSocket connection attempt:', { 
      enterpriseId, 
      websocketEnabled: import.meta.env.VITE_ENABLE_WEBSOCKET 
    });
    
    if (!enterpriseId || import.meta.env.VITE_ENABLE_WEBSOCKET === 'false') {
      console.log('Invoice WebSocket disabled or no enterprise context');
      return;
    }

    const handleWebSocketMessage = (data: any) => {
      switch (data.type) {
        case 'INVOICE_CREATED':
          // Invalidate and refetch invoice lists
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Nouvelle facture créée', {
            description: `La facture ${data.invoiceNumber} a été créée.`,
          });
          break;

        case 'INVOICE_UPDATED':
          // Update specific invoice in cache
          queryClient.setQueryData(['invoices', 'detail', data.id], data);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Facture mise à jour', {
            description: `La facture ${data.invoiceNumber} a été mise à jour.`,
          });
          break;

        case 'INVOICE_DELETED':
          // Remove invoice from cache
          queryClient.removeQueries({ queryKey: ['invoices', 'detail', data] });
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Facture supprimée', {
            description: 'Une facture a été supprimée.',
          });
          break;

        case 'INVOICE_STATUS_CHANGED':
          // Update invoice status in cache
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Statut de facture modifié', {
            description: `La facture ${data.invoice.invoiceNumber} est maintenant ${data.newStatus.toLowerCase()}.`,
          });
          break;

        case 'INVOICE_ITEM_ADDED':
          // Update invoice with new item
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Article ajouté', {
            description: `Un article a été ajouté à la facture ${data.invoice.invoiceNumber}.`,
          });
          break;

        case 'INVOICE_ITEM_UPDATED':
          // Update invoice with modified item
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Article mis à jour', {
            description: `Un article de la facture ${data.invoice.invoiceNumber} a été modifié.`,
          });
          break;

        case 'INVOICE_ITEM_REMOVED':
          // Update invoice with removed item
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Article supprimé', {
            description: `Un article a été supprimé de la facture ${data.invoice.invoiceNumber}.`,
          });
          break;

        case 'INVOICE_PAYMENT_ADDED':
          // Update invoice with new payment
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Paiement ajouté', {
            description: `Un paiement a été ajouté à la facture ${data.invoice.invoiceNumber}.`,
          });
          break;

        case 'INVOICE_PAYMENT_UPDATED':
          // Update invoice with modified payment
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Paiement mis à jour', {
            description: `Un paiement de la facture ${data.invoice.invoiceNumber} a été modifié.`,
          });
          break;

        case 'INVOICE_PAYMENT_REMOVED':
          // Update invoice with removed payment
          queryClient.setQueryData(['invoices', 'detail', data.invoice.id], data.invoice);
          queryClient.invalidateQueries({ queryKey: ['invoices', 'list'] });
          toast.success('Paiement supprimé', {
            description: `Un paiement a été supprimé de la facture ${data.invoice.invoiceNumber}.`,
          });
          break;

        default:
          console.log('Unknown invoice WebSocket message type:', data.type);
      }
    };

    // Connect to WebSocket with invoice callbacks
    webSocketService.connect(enterpriseId, {
      onInvoiceCreated: handleWebSocketMessage,
      onInvoiceUpdated: handleWebSocketMessage,
      onInvoiceDeleted: handleWebSocketMessage,
      onInvoiceStatusChanged: handleWebSocketMessage,
      onInvoiceItemAdded: handleWebSocketMessage,
      onInvoiceItemUpdated: handleWebSocketMessage,
      onInvoiceItemRemoved: handleWebSocketMessage,
      onPaymentAdded: handleWebSocketMessage,
      onPaymentUpdated: handleWebSocketMessage,
      onPaymentRemoved: handleWebSocketMessage,
    });

    // Cleanup on unmount
    return () => {
      webSocketService.disconnect();
    };
  }, [enterpriseId, queryClient]);
};
