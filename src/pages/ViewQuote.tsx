import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowLeft, Printer, FileText, Edit, Download } from 'lucide-react';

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

import { useQuote } from '@/context/QuoteContext';
import { useClient } from '@/context/ClientContext';
import { useInvoice } from '@/context/InvoiceContext';

const QuoteStatusBadge = ({ status }: { status: string }) => {
  const getVariant = () => {
    switch (status) {
      case 'draft':
        return 'secondary';
      case 'accepted':
        return 'success';
      case 'rejected':
        return 'destructive';
      case 'expired':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'draft':
        return 'Brouillon';
      case 'accepted':
        return 'Accepté';
      case 'rejected':
        return 'Rejeté';
      case 'expired':
        return 'Expiré';
      default:
        return status;
    }
  };

  return (
    <Badge variant={getVariant() as any}>{getLabel()}</Badge>
  );
};

const ViewQuote = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuoteById } = useQuote();
  const { clients } = useClient();
  const { createInvoiceFromQuote } = useInvoice();
  const [quote, setQuote] = useState<any>(null);
  const [client, setClient] = useState<any>(null);

  useEffect(() => {
    if (id) {
      const quoteData = getQuoteById(id);
      if (quoteData) {
        setQuote(quoteData);
        const clientData = clients.find(c => c.id === quoteData.clientId);
        setClient(clientData);
      } else {
        navigate('/quotes');
      }
    }
  }, [id, getQuoteById, clients, navigate]);

  if (!quote || !client) {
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

  const handleCreateInvoice = async () => {
    try {
      // Set due date to 30 days from now
      const dueDate = format(
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 
        'yyyy-MM-dd'
      );
      
      const invoice = await createInvoiceFromQuote(quote.id, dueDate);
      navigate(`/invoices/${invoice.id}`);
    } catch (error) {
      console.error("Error creating invoice:", error);
    }
  };

  const handlePrint = () => {
    window.print();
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
              onClick={() => navigate('/quotes')}
            >
              <ArrowLeft size={18} />
            </Button>
            <h1 className="text-3xl font-bold">Devis {quote.number}</h1>
            <QuoteStatusBadge status={quote.status} />
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handlePrint}
            >
              <Printer className="mr-2 h-4 w-4" />
              Imprimer
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(`/quotes/${quote.id}`)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            {quote.status === 'accepted' ? (
              <Button 
                onClick={handleCreateInvoice}
              >
                <FileText className="mr-2 h-4 w-4" />
                Créer Facture
              </Button>
            ) : null}
          </div>
        </div>

        {/* Document */}
        <div className="bg-white rounded-lg shadow-soft p-8 mb-6">
          {/* Document Header */}
          <div className="flex justify-between pb-6 mb-8 border-b">
            <div>
              <h2 className="text-3xl font-bold mb-6 text-primary">Devis #{quote.number}</h2>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <p className="font-medium text-muted-foreground">Statut:</p>
                  <QuoteStatusBadge status={quote.status} />
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Date d'émission:</p>
                  <p>{formatDate(quote.date)}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Valide jusqu'au:</p>
                  <p>{formatDate(quote.validUntil)}</p>
                </div>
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
          {quote.description && (
            <div className="mb-8">
              <h3 className="font-semibold text-lg mb-3">Description</h3>
              <div className="bg-gray-50 p-4 rounded-md">
                <p className="whitespace-pre-line text-gray-700">{quote.description}</p>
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
                  {quote.items.map((item: any) => {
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
                    <TableCell className="text-right">{formatCurrency(quote.totalHT)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={3} className="text-right font-medium">TVA ({quote.vatRate || 0}%)</TableCell>
                    <TableCell className="text-right">{formatCurrency(quote.totalHT * (quote.vatRate || 0) / 100)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-primary/10">
                    <TableCell colSpan={3} className="text-right font-bold">Total TTC</TableCell>
                    <TableCell className="text-right font-bold text-lg">{formatCurrency(quote.totalTTC)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          </div>

          {/* Notes */}
          {quote.notes && (
            <div className="mb-4">
              <h3 className="font-semibold text-lg mb-3">Notes</h3>
              <div className="bg-gray-50 p-4 rounded-md">
                <p className="whitespace-pre-line text-gray-700">{quote.notes}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ViewQuote; 
