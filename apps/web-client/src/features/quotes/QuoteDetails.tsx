import React, { useEffect, useState, useMemo } from 'react';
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
import { useQuotes as useQuotesHook } from '@/shared/hooks/useQuotes';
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
import EditQuoteDialog from '@/components/EditQuoteDialog';

const QuoteDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { useQuote, deleteQuote, isDeleting } = useQuotesHook();
  const { createInvoiceFromQuote, addInvoice } = useInvoice();
  const { clients } = useClients();
  const { enterprise } = useEnterprise();
  const { t } = useTranslation();
  
  // Use React Query to fetch quote - it will auto-update when invalidated!
  const quoteQuery = useQuote(id || '');
  const quote = quoteQuery.data;
  const isLoadingLocal = quoteQuery.isLoading;
  
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Ensure clients is always an array
  const clientsArray = Array.isArray(clients) ? clients : [];

  // Find the client for this quote
  const client = useMemo(() => {
    if (!quote?.clientId) return null;
    
    // Try to find client from clients array first
    let clientData = clientsArray.find(c => c.id === quote.clientId);
    
    // If not found in clients array, create a client object from the quote data
    if (!clientData && quote.clientName) {
      clientData = {
        id: quote.clientId,
        name: quote.clientName,
        email: quote.clientEmail,
        // These fields might not be available from the quote
        address: '',
        phone: '',
      };
    }
    
    return clientData;
  }, [quote, clientsArray]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    try {
      return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
    } catch (error) {
      console.error('Error formatting date:', dateString, error);
      return dateString;
    }
  };

  const handleDownloadPdf = async () => {
    if (!quote || !client) return;

    setIsGeneratingPdf(true);
    try {
      const pdfBlob = await pdf(
        <QuotePDF quote={quote} client={client} enterprise={enterprise} />
      ).toBlob();
      saveAs(pdfBlob, `Devis_${quote.quoteNumber || quote.number}.pdf`);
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
      const client = clientsArray.find(c => c.id === quote.clientId);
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

  const handleEditComplete = async () => {
    // Refetch the quote data using React Query
    await quoteQuery.refetch();
  };

  const handleArchiveQuote = () => {
    setShowArchiveDialog(true);
  };

  const confirmArchiveQuote = async () => {
    if (!quote || !quote.id) {
      console.error("Cannot archive quote: missing quote data");
      toast.error("Erreur: devis introuvable");
      return;
    }
    
    setIsLoading(true);
    
    try {
      console.log("Archiving quote:", quote.id);
      
      // Import quoteService to call archive endpoint
      const quoteService = (await import('@/services/quoteService')).default;
      
      // Call the archive endpoint
      await quoteService.archiveQuote(quote.id);
      
      toast.success('Devis archivé', {
        description: `Le devis #${quote.quoteNumber || quote.number} a été archivé avec succès.`
      });
      setShowArchiveDialog(false);
      navigate('/quotes');
    } catch (error) {
      console.error("Error archiving quote:", error);
      toast.error('Erreur lors de l\'archivage', {
        description: 'Impossible d\'archiver le devis.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingLocal) {
    return (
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
    );
  }

  if (!quote) {
    return (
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
    );
  }

  if (quote && !Array.isArray(quote.items)) {
    console.log("Quote items is not an array, initializing to empty array:", quote);
    quote.items = [];
  }

  if (!client) {
    return (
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
    );
  }

  return (
    <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/quotes')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-3xl font-bold">{t('quote.details')} #{quote.quoteNumber || quote.number}</h1>
          </div>
          <div className="flex gap-2">
            <PDFDownloadLink 
              document={<QuotePDF quote={quote} client={client} enterprise={enterprise} />} 
              fileName={`Devis_${quote.quoteNumber || quote.number}.pdf`}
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
              {t('common.edit')}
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
                  <span className="font-medium">{quote.quoteNumber || quote.number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.date')}:</span>
                  <span className="font-medium">{formatDate(quote.issueDate || quote.date)}</span>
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
              <CardTitle>{t('quote.client')}</CardTitle>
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
              <CardTitle>{t('quote.amounts')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.totalHT')}:</span>
                  <span className="font-medium">{formatCurrency(quote.subtotal || quote.totalHT || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('quote.taxRate')} (20%):</span>
                  <span className="font-medium">{formatCurrency(quote.totalVat || (quote.totalTTC - quote.totalHT) || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-semibold">{t('quote.totalTTC')}:</span>
                  <span className="font-bold">{formatCurrency(quote.totalAmount || quote.totalTTC || 0)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t('quote.items')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">{t('quotes.description')}</TableHead>
                  <TableHead>{t('quotes.quantity')}</TableHead>
                  <TableHead>{t('quotes.unitPrice')}</TableHead>
                  <TableHead>{t('quotes.taxRate')}</TableHead>
                  <TableHead className="text-right">{t('quotes.totalHT')}</TableHead>
                  <TableHead className="text-right">{t('quotes.totalTTC')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quote.items && Array.isArray(quote.items) ? (
                  quote.items.map((item, index) => {
                    const itemVatRate = item.vatRate || item.taxRate || 0;
                    const itemUnitPrice = item.unitPrice || 0;
                    const itemQuantity = item.quantity || 0;
                    const lineTotal = itemQuantity * itemUnitPrice;
                    const lineTotalTTC = lineTotal * (1 + itemVatRate / 100);
                    return (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.description}</TableCell>
                        <TableCell className="text-center">{itemQuantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(itemUnitPrice)}</TableCell>
                        <TableCell className="text-right">{itemVatRate}%</TableCell>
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {quote.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes internes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{quote.notes}</p>
              </CardContent>
            </Card>
          )}

          {quote.termsConditions && (
            <Card>
              <CardHeader>
                <CardTitle>Conditions générales</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{quote.termsConditions}</p>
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

        <Dialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Archiver le devis</DialogTitle>
              <DialogDescription>
                Êtes-vous sûr de vouloir archiver ce devis ?
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="text-amber-600 text-xl">⚠️</div>
                  <div>
                    <p className="text-sm text-amber-900 font-medium mb-2">
                      Devis: {quote?.quoteNumber || quote?.number}
                    </p>
                    <p className="text-sm text-amber-800">
                      L'archivage déplacera ce devis dans les archives. Il ne sera plus visible dans la liste principale, 
                      mais vous pourrez le consulter en affichant les devis archivés.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setShowArchiveDialog(false)}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmArchiveQuote}
                disabled={isLoading}
              >
                {isLoading ? 'Archivage...' : 'Archiver le devis'}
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
      </div>
  );
};

export default QuoteDetails;
