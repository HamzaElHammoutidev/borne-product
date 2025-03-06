import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { ArrowLeft, Download, Edit, FileText, Pencil, Trash, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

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
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import QuotePDF from '@/components/pdf/QuotePDF';
import { useQuote } from '@/context/QuoteContext';
import { useClient } from '@/context/ClientContext';
import { useInvoice } from '@/context/InvoiceContext';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { formatCurrency } from '@/lib/utils';

const QuoteDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuoteById, archiveQuote } = useQuote();
  const { createInvoiceFromQuote, addInvoice } = useInvoice();
  const { clients } = useClient();
  const [quote, setQuote] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');

  useEffect(() => {
    if (id) {
      const fetchedQuote = getQuoteById(id);
      if (fetchedQuote) {
        setQuote(fetchedQuote);
        const clientData = clients.find(c => c.id === fetchedQuote.clientId);
        if (clientData) {
          setClient(clientData);
        }
      } else {
        navigate('/quotes');
      }
    }
  }, [id, getQuoteById, clients, navigate]);

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const handleDownloadPdf = async () => {
    if (!quote || !client) return;

    setIsGeneratingPdf(true);
    try {
      const enterpriseData = {
        name: 'Votre Entreprise',
        address: 'Adresse de l\'entreprise',
        phone: 'Téléphone',
        email: 'Email',
        website: 'Site web',
        logo: '',
      };
      
      const quoteWithClient = {
        ...quote,
        client
      };
      
      const pdfBlob = await pdf(
        <QuotePDF
          quote={quoteWithClient}
          enterprise={enterpriseData}
        />
      ).toBlob();
      
      saveAs(pdfBlob, `Devis_${quote.number}.pdf`);
      
      toast("PDF généré", {
        description: "Le PDF du devis a été généré avec succès."
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de la génération du PDF."
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleCreateInvoice = () => {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    setInvoiceDueDate(thirtyDaysFromNow.toISOString().slice(0, 10));
    setShowCreateInvoiceDialog(true);
  };

  const confirmCreateInvoice = async () => {
    if (!quote || !invoiceDueDate) {
      toast("Erreur", {
        description: "Informations manquantes pour créer la facture."
      });
      return;
    }

    try {
      const invoiceData = await createInvoiceFromQuote(quote.id, invoiceDueDate);
      const invoiceId = await addInvoice(invoiceData);
      
      if (invoiceId) {
        toast("Facture créée", {
          description: "La facture a été créée avec succès."
        });
        setShowCreateInvoiceDialog(false);
        navigate(`/invoices/${invoiceId}`);
      }
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de créer la facture."
      });
    }
  };

  const handleEditQuote = () => {
    navigate(`/quotes/edit/${id}`);
  };

  const handleArchiveQuote = async () => {
    if (!quote) return;
    
    try {
      await archiveQuote(quote.id);
      toast("Devis archivé", {
        description: "Le devis a été archivé avec succès."
      });
      navigate('/quotes');
    } catch (error) {
      console.error("Error archiving quote:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de l'archivage du devis."
      });
    }
  };

  if (!quote || !client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button
              variant="outline"
              className="mr-2"
              onClick={() => navigate('/quotes')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <h1 className="text-3xl font-bold">Chargement du devis...</h1>
          </div>
        </div>
      </DashboardLayout>
    );
  }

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
            <Button variant="outline" onClick={handleDownloadPdf} disabled={isGeneratingPdf}>
              <FileDown className="mr-2 h-4 w-4" />
              {isGeneratingPdf ? 'Génération...' : 'Télécharger PDF'}
            </Button>
            <Button variant="outline" onClick={handleEditQuote}>
              <Pencil className="mr-2 h-4 w-4" />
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
                    <th className="text-right py-2 font-medium">TVA</th>
                    <th className="text-right py-2 font-medium">Total HT</th>
                    <th className="text-right py-2 font-medium">Total TTC</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item: any) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
                    return (
                      <tr key={item.id} className="border-b">
                        <td className="py-2">{item.description}</td>
                        <td className="text-right py-2">{item.quantity}</td>
                        <td className="text-right py-2">{formatCurrency(item.unitPrice)}</td>
                        <td className="text-right py-2">{item.taxRate}%</td>
                        <td className="text-right py-2">{formatCurrency(lineTotal)}</td>
                        <td className="text-right py-2">{formatCurrency(lineTotalTTC)}</td>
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
        
        <div className="flex justify-end space-x-4 mt-6">
          <Button variant="outline" onClick={handleCreateInvoice}>
            <FileText className="mr-2 h-4 w-4" />
            Créer une facture
          </Button>
          <Button variant="outline" onClick={handleArchiveQuote} className="text-destructive">
            <Trash className="mr-2 h-4 w-4" />
            Archiver
          </Button>
        </div>
      </div>

      <Dialog open={showCreateInvoiceDialog} onOpenChange={setShowCreateInvoiceDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une facture à partir du devis</DialogTitle>
            <DialogDescription>
              Choisissez la date d'échéance pour la nouvelle facture.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="grid w-full items-center gap-1.5">
                <Label htmlFor="invoiceDueDate">Date d'échéance</Label>
                <Input
                  id="invoiceDueDate"
                  type="date"
                  value={invoiceDueDate}
                  onChange={(e) => setInvoiceDueDate(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateInvoiceDialog(false)}>
              Annuler
            </Button>
            <Button onClick={confirmCreateInvoice}>
              Créer la facture
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default QuoteDetails;
