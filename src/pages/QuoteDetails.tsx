
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { ArrowLeft, Download, Edit, FileText, Pencil, Trash } from 'lucide-react';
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
      // Create enterprise data for the PDF
      const enterpriseData = {
        name: 'Votre Entreprise',
        address: 'Adresse de l\'entreprise',
        phone: 'Téléphone',
        email: 'Email',
        website: 'Site web',
        logo: '',
      };
      
      // Create the quote with client data included
      const quoteWithClient = {
        ...quote,
        client
      };
      
      // Generate the PDF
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
    // Set default due date to 30 days from now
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
        <div className="flex items-center mb-6">
          <Button
            variant="outline"
            className="mr-2"
            onClick={() => navigate('/quotes')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour
          </Button>
          <h1 className="text-3xl font-bold">Devis {quote.number}</h1>
          <div className="ml-auto flex space-x-2">
            <Button variant="outline" onClick={handleEditQuote}>
              <Pencil className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            <Button variant="outline" onClick={handleCreateInvoice}>
              <FileText className="mr-2 h-4 w-4" />
              Créer une facture
            </Button>
            <Button variant="outline" onClick={handleDownloadPdf} disabled={isGeneratingPdf}>
              <Download className="mr-2 h-4 w-4" />
              {isGeneratingPdf ? 'Génération...' : 'Télécharger PDF'}
            </Button>
            <Button variant="outline" onClick={handleArchiveQuote}>
              <Trash className="mr-2 h-4 w-4" />
              Archiver
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Détails du devis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Numéro:</span>
                  <span className="font-medium">{quote.number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="font-medium">{formatDate(quote.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valide jusqu'au:</span>
                  <span className="font-medium">{formatDate(quote.validUntil)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Statut:</span>
                  <DocumentStatusBadge type="quote" status={quote.status} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="font-medium">{client.name}</div>
                <div className="text-sm text-muted-foreground">{client.address}</div>
                <div className="text-sm text-muted-foreground">{client.email}</div>
                <div className="text-sm text-muted-foreground">{client.phone}</div>
                {client.taxId && <div className="text-sm text-muted-foreground">N° Fiscal: {client.taxId}</div>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Montants</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total HT:</span>
                  <span className="font-medium">{formatCurrency(quote.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TVA (20%):</span>
                  <span className="font-medium">{formatCurrency(quote.totalTTC - quote.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-semibold">Total TTC:</span>
                  <span className="font-bold">{formatCurrency(quote.totalTTC)}</span>
                </div>
              </div>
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
                  <TableHead className="w-[40%]">Description</TableHead>
                  <TableHead>Quantité</TableHead>
                  <TableHead>Prix unitaire</TableHead>
                  <TableHead>TVA</TableHead>
                  <TableHead className="text-right">Total HT</TableHead>
                  <TableHead className="text-right">Total TTC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quote.items.map((item: any, index: number) => {
                  const lineTotal = item.quantity * item.unitPrice;
                  const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
                  return (
                    <TableRow key={index}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell>{item.taxRate}%</TableCell>
                      <TableCell className="text-right">{formatCurrency(lineTotal)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(lineTotalTTC)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {quote.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{quote.notes}</p>
            </CardContent>
          </Card>
        )}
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
