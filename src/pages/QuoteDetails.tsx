
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { ArrowLeft, FileDown } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useQuote } from '@/context/QuoteContext';
import { useClient } from '@/context/ClientContext';
import QuotePDF from '@/components/pdf/QuotePDF';
import { toast } from 'sonner';

const QuoteDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuoteById } = useQuote();
  const { clients } = useClient();
  const [quote, setQuote] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      const quoteData = getQuoteById(id);
      if (quoteData) {
        setQuote(quoteData);
        const clientData = clients.find(c => c.id === quoteData.clientId);
        setClient(clientData);
      } else {
        toast("Erreur", {
          description: "Devis non trouvé",
        });
        navigate('/quotes');
      }
    }
    setIsLoading(false);
  }, [id, getQuoteById, clients, navigate]);

  if (isLoading || !quote) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex justify-center items-center h-64">
            <p>Chargement...</p>
          </div>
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
    return format(new Date(dateString), 'dd/MM/yyyy');
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/quotes')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-3xl font-bold">Devis {quote.number}</h1>
          </div>
          <div className="flex gap-2">
            <PDFDownloadLink 
              document={<QuotePDF quote={quote} client={client} />} 
              fileName={`Devis_${quote.number}.pdf`}
              className="inline-flex"
            >
              {({ loading }) => (
                <Button disabled={loading}>
                  {loading ? 'Préparation...' : (
                    <>
                      <FileDown className="mr-2 h-4 w-4" />
                      Télécharger PDF
                    </>
                  )}
                </Button>
              )}
            </PDFDownloadLink>
            <Button variant="outline" onClick={() => navigate(`/quotes/${id}/edit`)}>
              Modifier
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-2">Statut</h3>
              <DocumentStatusBadge type="quote" status={quote.status} />
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-2">Client</h3>
              <p>{client?.name}</p>
              {client?.email && <p className="text-sm text-muted-foreground">{client.email}</p>}
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-2">Dates</h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm text-muted-foreground">Date d'émission</p>
                  <p>{formatDate(quote.date)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Valide jusqu'au</p>
                  <p>{formatDate(quote.validUntil)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <h3 className="font-semibold mb-4">Articles</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium">Description</th>
                    <th className="text-right py-2 font-medium">Quantité</th>
                    <th className="text-right py-2 font-medium">Prix unitaire</th>
                    <th className="text-right py-2 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item: any) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    return (
                      <tr key={item.id} className="border-b">
                        <td className="py-2">{item.description}</td>
                        <td className="text-right py-2">{item.quantity}</td>
                        <td className="text-right py-2">{formatCurrency(item.unitPrice)}</td>
                        <td className="text-right py-2">{formatCurrency(lineTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            <div className="flex justify-end mt-4">
              <div className="w-1/3">
                <div className="flex justify-between py-2">
                  <span className="font-medium">Total HT:</span>
                  <span>{formatCurrency(quote.totalHT)}</span>
                </div>
                <Separator />
                <div className="flex justify-between py-2">
                  <span className="font-medium">TVA:</span>
                  <span>{formatCurrency(quote.totalTTC - quote.totalHT)}</span>
                </div>
                <Separator />
                <div className="flex justify-between py-2 font-bold">
                  <span>Total TTC:</span>
                  <span>{formatCurrency(quote.totalTTC)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {quote.notes && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-2">Notes</h3>
              <p className="whitespace-pre-line">{quote.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default QuoteDetails;
