import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowLeft, Printer, FileText, Edit } from 'lucide-react';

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

import { useQuote } from '@/context/QuoteContext';
import { useClient } from '@/context/ClientContext';
import { useInvoice } from '@/context/InvoiceContext';

const QuoteStatusBadge = ({ status }: { status: string }) => {
  const getVariant = () => {
    switch (status) {
      case 'draft':
        return 'secondary';
      case 'sent':
        return 'default';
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
      case 'sent':
        return 'Envoyé';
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
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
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
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="icon"
              onClick={() => navigate('/quotes')}
              className="print:hidden"
            >
              <ArrowLeft size={18} />
            </Button>
            <h1 className="text-3xl font-bold">Devis {quote.number}</h1>
            <QuoteStatusBadge status={quote.status} />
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
              onClick={() => navigate(`/quotes/${quote.id}`)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            {quote.status === 'sent' || quote.status === 'accepted' ? (
              <Button 
                onClick={handleCreateInvoice}
              >
                <FileText className="mr-2 h-4 w-4" />
                Créer Facture
              </Button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Informations du devis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Numéro</p>
                <p>{quote.number}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date</p>
                <p>{formatDate(quote.date)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Date de validité</p>
                <p>{formatDate(quote.validUntil)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Statut</p>
                <QuoteStatusBadge status={quote.status} />
              </div>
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
                {quote.items.map((item: any) => {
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
                  <TableCell className="text-right">{formatCurrency(quote.totalHT)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={4} className="text-right font-medium">Total TTC</TableCell>
                  <TableCell className="text-right">{formatCurrency(quote.totalTTC)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>

        {quote.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">{quote.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ViewQuote; 