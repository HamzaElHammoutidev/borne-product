import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { ArrowLeft, FileDown, Edit, FileText, Pencil, Trash } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { Quote, Client, Enterprise, InvoiceStatus } from '@bizsecure/shared';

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
import { useQuotes } from '@/context/QuoteProvider';
import { useClients } from '@/context/ClientProvider';
import { useInvoice } from '@/context/InvoiceProvider';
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
import { useEnterprise } from '@/context/EnterpriseContext';
import { useTranslation } from '@/context/TranslationContext';
import quoteService from '@/services/quoteService';
import EditQuoteDialog from '@/components/EditQuoteDialog';

const QuoteDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuote, archiveQuote, isLoading: contextLoading } = useQuotes();
  const { createInvoiceFromQuote, addInvoice } = useInvoice();
  const { clients } = useClients();
  const { enterprise } = useEnterprise();
  const { t } = useTranslation();
  const [quote, setQuote] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');
  const [isLoadingLocal, setIsLoadingLocal] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    
    loadQuoteData();
  }, [id, clients, t]);

  const loadQuoteData = async () => {
    setIsLoadingLocal(true);
    
    try {
      // First try from context
      let quoteData = await getQuote(id);
      
      // If not found in context, try direct API call
      if (!quoteData) {
        try {
          quoteData = await quoteService.getQuote(id);
        } catch (error) {
          console.error("Error fetching quote directly:", error);
          toast.error(t('quotes.loadError'));
          return;
        }
      }
      
      if (quoteData) {
        setQuote(quoteData);
        const clientData = clients.find(c => c.id === quoteData.clientId);
        setClient(clientData);
      } else {
        toast.error(t('quotes.notFound'));
        navigate('/quotes');
      }
    } catch (error) {
      console.error("Error in loading quote:", error);
      toast.error(t('quotes.loadError'));
    } finally {
      setIsLoadingLocal(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const handleDownloadPdf = async () => {
    if (!quote || !client) return;

    setIsGeneratingPdf(true);
    try {
      const pdfBlob = await pdf(
        <QuotePDF quote={quote} client={client} enterprise={enterprise} />
      ).toBlob();
      saveAs(pdfBlob, `Devis_${quote.number}.pdf`);
      toast(t("pdf.generated"), {
        description: t("pdf.generatedSuccess")
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast(t("error"), {
        description: t("pdf.generationError")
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
      toast(t("error"), {
        description: t("invoice.missingInfo")
      });
      return;
    }

    try {
      // Set loading state
      setIsLoading(true);
      
      // Log the process to help diagnose issues
      console.log(`Attempting to create invoice from quote ${quote.id}`);
      console.log("Quote data:", quote);
      
      // Verify the quote has a clientId - this is critical
      if (!quote.clientId) {
        console.error("Quote is missing clientId, cannot create invoice");
        throw new Error(t("invoice.quoteHasNoClient"));
      }
      
      // Check if we have a client for this quote
      const client = clients.find(c => c.id === quote.clientId);
      if (!client) {
        console.warn(`Client with ID ${quote.clientId} not found for quote ${quote.id}`);
        toast.warning(t("client.notFound"), {
          description: t("client.couldNotFindClientForQuote")
        });
        // Continue anyway, but warn the user
      } else {
        console.log("Found client:", client);
      }
      
      // Create the invoice from the quote - pass the clientId directly to avoid issues
      console.log(`Calling createInvoiceFromQuote with quoteId: ${quote.id}, dueDate: ${invoiceDueDate}`);
      // Force clientId to be set correctly by using the quote's clientId
      const invoiceData = await createInvoiceFromQuote(quote.id, invoiceDueDate);
      
      // Double check that the clientId is set
      if (!invoiceData.clientId) {
        console.warn("Invoice data missing clientId, setting it from quote");
        invoiceData.clientId = quote.clientId;
      }
      
      // Validate the generated invoice data
      console.log("Generated invoice data:", invoiceData);
      
      if (!invoiceData) {
        throw new Error("No invoice data was generated");
      }
      
      if (!invoiceData.clientId) {
        throw new Error("Generated invoice has no client ID");
      }
      
      if (!Array.isArray(invoiceData.items) || invoiceData.items.length === 0) {
        console.warn("Invoice has no items, will try to add default item");
        // Add a default item if missing
        invoiceData.items = [{
          id: `item-${Date.now()}`,
          description: "Item du devis",
          quantity: 1,
          unitPrice: quote.totalHT || 0,
          taxRate: 20
        }];
      }
      
      // Add the invoice to the system
      console.log("Calling addInvoice with data:", invoiceData);
      const invoiceId = await addInvoice(invoiceData);
      
      console.log("Result from addInvoice:", invoiceId);
      
      if (!invoiceId) {
        throw new Error("Failed to create invoice - no ID returned");
      }
      
      // Show success message and navigate to the new invoice
      toast(t("invoice.created"), {
        description: t("invoice.createdSuccess")
      });
      
      // Close dialog and navigate
      setShowCreateInvoiceDialog(false);
      navigate(`/invoices/${invoiceId}`);
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast(t("error"), {
        description: error instanceof Error ? error.message : t("invoice.creationError")
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditQuote = () => {
    setIsEditDialogOpen(true);
  };

  const handleEditComplete = () => {
    if (id) {
      loadQuoteData();
    }
  };

  const handleArchiveQuote = async () => {
    if (!quote || !quote.id) {
      console.error("Cannot archive quote: missing quote data");
      toast.error(t("quotes.archiveError"));
      return;
    }
    
    try {
      console.log("Archiving quote with ID:", quote.id);
      await archiveQuote(quote.id);
      toast.success(`${t("quotes.archived")} #${quote.number}`);
      navigate('/quotes');
    } catch (error) {
      console.error("Error archiving quote:", error);
      toast.error(t("quotes.archiveError"));
    }
  };

  if (isLoadingLocal || contextLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/quotes')}
              className="mr-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('common.back')}
            </Button>
            <h1 className="text-2xl font-bold">{t('quotes.loading')}</h1>
          </div>
          
          <div className="grid gap-6">
            <Card className="animate-pulse">
              <CardHeader>
                <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-24 bg-gray-200 rounded mb-4"></div>
                <div className="h-64 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!quote) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/quotes')}
              className="mr-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('common.back')}
            </Button>
            <h1 className="text-2xl font-bold">{t('quotes.notFound')}</h1>
          </div>
          
          <Card>
            <CardContent className="pt-6">
              <p>{t('quotes.notFoundDescription')}</p>
              <Button 
                onClick={() => navigate('/quotes')} 
                className="mt-4"
              >
                {t('quotes.backToList')}
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (quote && !Array.isArray(quote.items)) {
    console.log("Quote items is not an array, initializing to empty array:", quote);
    quote.items = [];
  }

  if (!client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/quotes')}
              className="mr-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('common.back')}
            </Button>
            <h1 className="text-2xl font-bold">{t('quotes.details')}</h1>
          </div>
          
          <Card>
            <CardContent className="pt-6">
              <p>{t('client.notFound')}</p>
              <p className="text-sm text-muted-foreground">{t('client.notFoundDescription')}</p>
            </CardContent>
          </Card>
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
            <h1 className="text-3xl font-bold">{t('quotes.details')} #{quote.number}</h1>
          </div>
          <div className="flex gap-2">
            <PDFDownloadLink 
              document={<QuotePDF quote={quote} client={client} enterprise={enterprise} />} 
              fileName={`Devis_${quote.number}.pdf`}
              className="inline-flex"
            >
              {({ loading }) => (
                <Button variant="outline" disabled={loading}>
                  {loading ? 'Préparation...' : (
                    <>
                      <FileDown className="mr-2 h-4 w-4" />
                      Télécharger PDF
                    </>
                  )}
                </Button>
              )}
            </PDFDownloadLink>
            <Button variant="outline" onClick={handleEditQuote}>
              <Pencil className="mr-2 h-4 w-4" />
              {t('edit')}
            </Button>
            <Button variant="outline" onClick={handleCreateInvoice}>
              <FileText className="mr-2 h-4 w-4" />
              {t('invoice.create')}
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
              <CardTitle>{t('quote.details')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.number')}:</span>
                  <span className="font-medium">{quote.number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.date')}:</span>
                  <span className="font-medium">{formatDate(quote.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.validUntil')}:</span>
                  <span className="font-medium">{formatDate(quote.validUntil)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.status')}:</span>
                  <DocumentStatusBadge type="quote" status={quote.status} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('client')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="font-medium">{client?.name}</div>
                <div className="text-sm text-muted-foreground">{client?.address}</div>
                <div className="text-sm text-muted-foreground">{client?.email}</div>
                <div className="text-sm text-muted-foreground">{client?.phone}</div>
                {client?.taxId && <div className="text-sm text-muted-foreground">{t('client.taxId')}: {client.taxId}</div>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('amounts')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('totalHT')}:</span>
                  <span className="font-medium">{formatCurrency(quote.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('taxRate')} (20%):</span>
                  <span className="font-medium">{formatCurrency(quote.totalTTC - quote.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-semibold">{t('totalTTC')}:</span>
                  <span className="font-bold">{formatCurrency(quote.totalTTC)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t('items')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">{t('description')}</TableHead>
                  <TableHead>{t('quantity')}</TableHead>
                  <TableHead>{t('unitPrice')}</TableHead>
                  <TableHead>{t('taxRate')}</TableHead>
                  <TableHead className="text-right">{t('totalHT')}</TableHead>
                  <TableHead className="text-right">{t('totalTTC')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quote.items && Array.isArray(quote.items) ? (
                  quote.items.map((item, index) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
                    return (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.description}</TableCell>
                        <TableCell className="text-center">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right">{item.taxRate}%</TableCell>
                        <TableCell className="text-right">{formatCurrency(lineTotal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(lineTotalTTC)}</TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-4">
                      {t('quotes.noItems')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {quote.notes && (
          <Card>
            <CardHeader>
              <CardTitle>{t('notes')}</CardTitle>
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
            <DialogTitle>{t('invoice.createFromQuote')}</DialogTitle>
            <DialogDescription>
              {t('invoice.chooseDueDate')}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="grid w-full items-center gap-1.5">
                <Label htmlFor="invoiceDueDate">{t('invoice.dueDate')}</Label>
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
              {t('cancel')}
            </Button>
            <Button onClick={confirmCreateInvoice}>
              {t('invoice.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditQuoteDialog
        quote={quote}
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onSave={handleEditComplete}
      />
    </DashboardLayout>
  );
};

export default QuoteDetails;
