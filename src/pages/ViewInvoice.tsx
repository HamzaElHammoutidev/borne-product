import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowLeft, Printer, Edit, FileText } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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

const InvoiceStatusBadge = ({ status }: { status: string }) => {
  const getVariant = () => {
    switch (status) {
      case 'draft':
        return 'secondary';
      case 'sent':
        return 'default';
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
      case 'sent':
        return 'Envoyée';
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

  useEffect(() => {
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
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="icon"
              onClick={() => navigate('/invoices')}
              className="print:hidden"
            >
              <ArrowLeft size={18} />
            </Button>
            <h1 className="text-3xl font-bold">Facture {invoice.number}</h1>
            <InvoiceStatusBadge status={invoice.status} />
          </div>
          <div className="flex gap-2 print:hidden">
            <Button 
              variant="outline" 
              onClick={handlePrint}
            >
              <Printer className="mr-2 h-4 w-4" />
              Imprimer
            </Button>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Informations de la facture</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Numéro</p>
                <p>{invoice.number}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date d'émission</p>
                <p>{formatDate(invoice.date)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date d'échéance</p>
                <p>{formatDate(invoice.dueDate)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Statut</p>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              {invoice.paymentDate && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Date de paiement</p>
                  <p>{formatDate(invoice.paymentDate)}</p>
                </div>
              )}
              {invoice.paymentMethod && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Méthode de paiement</p>
                  <p>{invoice.paymentMethod}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Nom</p>
                <p>{client.name}</p>
              </div>
              {client.ice && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">ICE</p>
                  <p>{client.ice}</p>
                </div>
              )}
              {client.address && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Adresse</p>
                  <p>{client.address}</p>
                </div>
              )}
              {client.email && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Email</p>
                  <p>{client.email}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Articles</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[400px]">Description</TableHead>
                  <TableHead>Quantité</TableHead>
                  <TableHead>Prix unitaire</TableHead>
                  <TableHead>TVA</TableHead>
                  <TableHead className="text-right">Total HT</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items.map((item: any) => {
                  const lineTotal = item.quantity * item.unitPrice;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell>{item.taxRate}%</TableCell>
                      <TableCell className="text-right">{formatCurrency(lineTotal)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={4} className="text-right font-medium">Total HT</TableCell>
                  <TableCell className="text-right">{formatCurrency(invoice.totalHT)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={4} className="text-right font-medium">Total TTC</TableCell>
                  <TableCell className="text-right">{formatCurrency(invoice.totalTTC)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        {invoice.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">{invoice.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ViewInvoice; 