import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { ArrowLeft, Download, Edit, FileText, Pencil, Trash } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PDFDownloadLink } from '@react-pdf/renderer';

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
import { useEnterprise } from '@/context/EnterpriseContext';
import { useTranslation } from '@/context/TranslationContext';

const QuoteDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getQuoteById, archiveQuote } = useQuote();
  const { createInvoiceFromQuote, addInvoice } = useInvoice();
  const { clients } = useClient();
  const { enterprise } = useEnterprise();
  const { t } = useTranslation();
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
      const invoiceData = await createInvoiceFromQuote(quote.id, invoiceDueDate);
      const invoiceId = await addInvoice(invoiceData);
      
      if (invoiceId) {
        toast(t("invoice.created"), {
          description: t("invoice.createdSuccess")
        });
        setShowCreateInvoiceDialog(false);
        navigate(`/invoices/${invoiceId}`);
      }
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast(t("error"), {
        description: error instanceof Error ? error.message : t("invoice.creationError")
      });
    }
  };

  const handleEditQuote = () => {
    navigate(`/quotes/${id}/edit`);
  };

  const handleArchiveQuote = async () => {
    if (!quote) return;
    
    try {
      await archiveQuote(quote.id);
      toast(t("quote.archived"), {
        description: t("quote.archivedSuccess")
      });
      navigate('/quotes');
    } catch (error) {
      console.error("Error archiving quote:", error);
      toast(t("error"), {
        description: t("quote.archivingError")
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
              {t('back')}
            </Button>
            <h1 className="text-3xl font-bold">{t('loading.quote')}</h1>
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
            <h1 className="text-3xl font-bold">{t('quote.details', { number: quote.number })}</h1>
          </div>
          <div className="flex gap-2">
            <PDFDownloadLink 
              document={<QuotePDF quote={quote} client={client} enterprise={enterprise} />} 
              fileName={`Devis_${quote.number}.pdf`}
              className="inline-flex"
            >
              {isGeneratingPdf ? t('pdf.generating') : t('pdf.download')}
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
              {t('quote.archive')}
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
                <div className="font-medium">{client.name}</div>
                <div className="text-sm text-muted-foreground">{client.address}</div>
                <div className="text-sm text-muted-foreground">{client.email}</div>
                <div className="text-sm text-muted-foreground">{client.phone}</div>
                {client.taxId && <div className="text-sm text-muted-foreground">{t('client.taxId')}: {client.taxId}</div>}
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
    </DashboardLayout>
  );
};

export default QuoteDetails;
