import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowLeft, Printer, Edit, FileText, CreditCard } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

import { useInvoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import { useQuote } from '@/context/QuoteContext';
import AdvancePaymentDialog from '@/components/invoice/AdvancePaymentDialog';

const InvoiceStatusBadge = ({ status }: { status: string }) => {
  const getVariant = () => {
    switch (status) {
      case 'draft':
        return 'secondary';
      case 'paid':
        return 'success';
      case 'overdue':
        return 'destructive';
      case 'cancelled':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'draft':
        return 'Brouillon';
      case 'paid':
        return 'Payée';
      case 'overdue':
        return 'En retard';
      case 'cancelled':
        return 'Annulée';
      default:
        return status;
    }
  };

  return (
    <Badge variant={getVariant() as any}>{getLabel()}</Badge>
  );
};

const ViewInvoice = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoiceById } = useInvoice();
  const { clients } = useClient();
  const { getQuoteById } = useQuote();
  const [invoice, setInvoice] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [quote, setQuote] = useState<any>(null);
  const [showAdvanceDialog, setShowAdvanceDialog] = useState(false);

  const loadInvoiceData = () => {
    if (id) {
      const invoiceData = getInvoiceById(id);
      if (invoiceData) {
        setInvoice(invoiceData);
        const clientData = clients.find(c => c.id === invoiceData.clientId);
        setClient(clientData);
        
        if (invoiceData.quoteId) {
          const quoteData = getQuoteById(invoiceData.quoteId);
          setQuote(quoteData);
        }
      } else {
        navigate('/invoices');
      }
    }
  };

  useEffect(() => {
    loadInvoiceData();
  }, [id, getInvoiceById, getQuoteById, clients, navigate]);

  if (!invoice || !client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <h1 className="text-2xl font-bold">Chargement...</h1>
        </div>
      </DashboardLayout>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      if (!dateString) return 'Date inconnue';
      
      const date = new Date(dateString);
      
      if (isNaN(date.getTime())) {
        return 'Date invalide';
      }
      
      return format(date, 'dd MMMM yyyy', { locale: fr });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Date invalide';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const canAddAdvance = invoice.status !== 'paid' && invoice.status !== 'cancelled';
  
  // Calculate the remaining amount to pay
  const getRemainingAmount = () => {
    if (!invoice.advanceAmount) return invoice.totalTTC;
    return invoice.totalTTC - invoice.advanceAmount;
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 animate-fade-in">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-soft p-4 mb-6 flex justify-between items-center print:hidden">
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              size="icon"
              onClick={() => navigate('/invoices')}
            >
              <ArrowLeft size={18} />
            </Button>
            <h1 className="text-3xl font-bold">Facture {invoice.number}</h1>
            <InvoiceStatusBadge status={invoice.status} />
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handlePrint}
            >
              <Printer className="mr-2 h-4 w-4" />
              Imprimer
            </Button>
            {canAddAdvance && (
              <Button
                variant="outline"
                onClick={() => setShowAdvanceDialog(true)}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Ajouter une avance
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => navigate(`/invoices/${invoice.id}`)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            {quote && (
              <Button
                variant="outline"
                onClick={() => navigate(`/view-quote/${quote.id}`)}
              >
                <FileText className="mr-2 h-4 w-4" />
                Voir le devis
              </Button>
            )}
          </div>
        </div>

        {/* Document */}
        <div className="bg-white rounded-lg shadow-soft p-8 mb-6">
          {/* Document Header */}
          <div className="flex justify-between pb-6 mb-8 border-b">
            <div>
              <h2 className="text-3xl font-bold mb-6 text-primary">Facture #{invoice.number}</h2>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <p className="font-medium text-muted-foreground">Statut:</p>
                  <InvoiceStatusBadge status={invoice.status} />
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Date d'émission:</p>
                  <p>{formatDate(invoice.date)}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Date d'échéance:</p>
                  <p>{formatDate(invoice.dueDate)}</p>
                </div>
                {invoice.paymentDate && (
                  <div>
                    <p className="font-medium text-muted-foreground">Date de paiement:</p>
                    <p>{formatDate(invoice.paymentDate)}</p>
                  </div>
                )}
                {invoice.paymentMethod && (
                  <div>
                    <p className="font-medium text-muted-foreground">Méthode de paiement:</p>
                    <p>{invoice.paymentMethod}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <h3 className="font-semibold text-lg mb-2">Client</h3>
              <p className="font-bold text-lg">{client.name}</p>
              {client.ice && <p className="text-muted-foreground">ICE: {client.ice}</p>}
              {client.address && <p className="text-muted-foreground">{client.address}</p>}
              {client.email && <p className="text-muted-foreground">{client.email}</p>}
            </div>
          </div>

          {/* Description */}
          {invoice.description && (
            <div className="mb-8">
              <h3 className="font-semibold text-lg mb-3">Description</h3>
              <div className="bg-gray-50 p-4 rounded-md">
                <p className="whitespace-pre-line text-gray-700">{invoice.description}</p>
              </div>
            </div>
          )}

          {/* Advance Payment Info (if exists) */}
          {(invoice.advanceAmount || invoice.advancePercent) && (
            <div className="mb-6 p-4 bg-primary/5 rounded-md border border-primary/20">
              <h3 className="font-semibold text-lg mb-2">Informations de paiement</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Avance reçue:</p>
                  <p className="font-medium">
                    {formatCurrency(invoice.advanceAmount || 0)}
                    {invoice.advancePercent && ` (${invoice.advancePercent}%)`}
                  </p>
                  {invoice.advanceDate && (
                    <>
                      <p className="text-sm text-muted-foreground mt-2">Date de l'avance:</p>
                      <p>{formatDate(invoice.advanceDate)}</p>
                    </>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reste à payer:</p>
                  <p className="font-medium">{formatCurrency(getRemainingAmount())}</p>
                </div>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="mb-8">
            <h3 className="font-semibold text-lg mb-3">Articles</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-secondary">
                  <TableRow>
                    <TableHead className="w-[60%]">Description</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead>Prix unitaire</TableHead>
                    <TableHead className="text-right">Total HT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items.map((item: any) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    return (
                      <TableRow key={item.id} className="hover:bg-secondary/30">
                        <TableCell>{item.description}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(lineTotal)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right font-medium">Total HT</TableCell>
                    <TableCell className="text-right">{formatCurrency(invoice.totalHT)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right font-medium">TVA ({invoice.vatRate || 0}%)</TableCell>
                    <TableCell className="text-right">{formatCurrency(invoice.totalHT * (invoice.vatRate || 0) / 100)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-primary/10">
                    <TableCell colSpan={3} className="text-right font-bold">Total TTC</TableCell>
                    <TableCell className="text-right font-bold text-lg">{formatCurrency(invoice.totalTTC)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="mb-4">
              <h3 className="font-semibold text-lg mb-3">Notes</h3>
              <div className="bg-gray-50 p-4 rounded-md">
                <p className="whitespace-pre-line text-gray-700">{invoice.notes}</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Advance Payment Dialog */}
        <AdvancePaymentDialog
          invoiceId={invoice.id}
          invoiceTotal={invoice.totalTTC}
          open={showAdvanceDialog}
          onOpenChange={setShowAdvanceDialog}
          onSuccess={loadInvoiceData}
        />
      </div>
    </DashboardLayout>
  );
};

export default ViewInvoice;
