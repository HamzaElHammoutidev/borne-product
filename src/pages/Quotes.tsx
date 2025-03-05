
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, FileText, Download, Check } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { PDFDownloadLink, BlobProvider } from '@react-pdf/renderer';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import DocumentTable from '@/components/DocumentTable';
import { useQuote } from '@/context/QuoteContext';
import type { Quote } from '@/services/quoteService';
import { useClient } from '@/context/ClientContext';
import { useInvoice } from '@/context/InvoiceContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import QuoteForm from '@/components/QuoteForm';
import QuotePDF from '@/components/pdf/QuotePDF';

const Quotes = () => {
  const navigate = useNavigate();
  const { quotes, archiveQuote, createQuote } = useQuote();
  const { clients } = useClient();
  const { createInvoiceFromQuote, createInvoice } = useInvoice();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isNewQuoteDialogOpen, setIsNewQuoteDialogOpen] = useState(false);
  const [dueDate, setDueDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([]);
  const [selectMode, setSelectMode] = useState(false);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);

  const filteredQuotes = quotes.filter(quote => {
    const client = clients.find(c => c.id === quote.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const quoteNumber = quote.number.toLowerCase();
    const search = searchTerm.toLowerCase();
    
    return clientName.includes(search) || quoteNumber.includes(search);
  });

  const handleCreateInvoice = async (quoteId: string) => {
    const quote = quotes.find(q => q.id === quoteId);
    if (quote) {
      setSelectedQuote(quote);
      setIsDialogOpen(true);
    }
  };

  const handleConfirmCreateInvoice = async () => {
    if (!selectedQuote) return;
    
    try {
      // Get invoice data from quote
      const invoiceData = await createInvoiceFromQuote(selectedQuote.id, dueDate);
      // Create the invoice
      const invoiceId = await createInvoice(invoiceData);
      
      setIsDialogOpen(false);
      toast("Facture créée", {
        description: `Facture créée avec succès à partir du devis ${selectedQuote.number}.`
      });
      navigate(`/invoices`);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast("Erreur", {
        description: "Impossible de créer la facture à partir du devis."
      });
    }
  };

  const handleViewQuote = (id: string) => {
    navigate(`/quotes/${id}`);
  };

  const handleAdditionalAction = (id: string) => {
    if (selectMode) {
      handleToggleSelect(id);
    } else {
      handleCreateInvoice(id);
    }
  };

  const handleSaveQuote = (quoteData: any) => {
    // Ensure date is always present with current date if not provided
    if (!quoteData.date) {
      quoteData.date = format(new Date(), 'yyyy-MM-dd');
    }
    
    createQuote(quoteData)
      .then(() => {
        setIsNewQuoteDialogOpen(false);
      })
      .catch(error => console.error("Error creating quote:", error));
  };

  const handleToggleSelect = (id: string) => {
    setSelectedQuotes(prev => {
      if (prev.includes(id)) {
        return prev.filter(quoteId => quoteId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedQuotes.length === filteredQuotes.length) {
      setSelectedQuotes([]);
    } else {
      setSelectedQuotes(filteredQuotes.map(quote => quote.id));
    }
  };

  const toggleSelectMode = () => {
    setSelectMode(!selectMode);
    if (selectMode) {
      setSelectedQuotes([]);
    }
  };

  const generatePdfsAndZip = async () => {
    if (selectedQuotes.length === 0) {
      toast("Aucun devis sélectionné", {
        description: "Veuillez sélectionner au moins un devis pour générer les PDFs."
      });
      return;
    }

    setIsGeneratingPdfs(true);
    
    try {
      const zip = new JSZip();
      const selectedQuotesData = filteredQuotes.filter(quote => selectedQuotes.includes(quote.id));
      
      // Create PDFs for each selected quote
      for (const quote of selectedQuotesData) {
        const client = clients.find(c => c.id === quote.clientId);
        if (!client) {
          console.error(`Client not found for quote ${quote.id}`);
          continue;
        }
        
        // Generate PDF blob
        const pdfBlob = await new Promise<Blob>((resolve) => {
          const QuotePDFDocument = <QuotePDF quote={quote} client={client} />;
          const renderer = BlobProvider.render(QuotePDFDocument);
          renderer.then((result: { blob: Blob }) => resolve(result.blob));
        });
        
        // Add to zip
        zip.file(`devis_${quote.number}.pdf`, pdfBlob);
      }
      
      // Generate and download the zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, `devis_selection_${format(new Date(), 'yyyyMMdd')}.zip`);
      
      toast("Téléchargement terminé", {
        description: `${selectedQuotes.length} devis ont été téléchargés avec succès.`
      });
      
      // Reset selection after download
      setSelectMode(false);
      setSelectedQuotes([]);
    } catch (error) {
      console.error('Error generating PDFs:', error);
      toast("Erreur", {
        description: "Impossible de générer les PDFs. Veuillez réessayer."
      });
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Devis</h1>
            <p className="text-muted-foreground">Gérez vos devis</p>
          </div>
          <div className="flex space-x-2">
            {selectMode ? (
              <>
                <Button
                  variant="outline"
                  onClick={toggleSelectMode}
                  className="mr-2"
                >
                  Annuler
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleSelectAll}
                  className="mr-2"
                >
                  {selectedQuotes.length === filteredQuotes.length ? "Désélectionner tout" : "Sélectionner tout"}
                </Button>
                <Button
                  onClick={generatePdfsAndZip}
                  disabled={selectedQuotes.length === 0 || isGeneratingPdfs}
                >
                  <Download className="mr-2 h-4 w-4" />
                  {isGeneratingPdfs ? "Génération..." : `Télécharger (${selectedQuotes.length})`}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={toggleSelectMode}>
                  <Check className="mr-2 h-4 w-4" />
                  Sélectionner
                </Button>
                <Button onClick={() => setIsNewQuoteDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouveau devis
                </Button>
              </>
            )}
          </div>
        </div>
        
        <div className="relative mb-6">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher par client ou numéro de devis..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="bg-white rounded-md border shadow-sm">
          <DocumentTable
            type="quote"
            documents={filteredQuotes}
            onView={handleViewQuote}
            onArchive={archiveQuote}
            onAdditionalAction={handleAdditionalAction}
            additionalActionIcon={selectMode ? 
              <Checkbox 
                checked={selectedQuotes.some(id => filteredQuotes.some(quote => quote.id === id))}
                onCheckedChange={() => {}}
              /> : 
              <FileText className="h-4 w-4" />
            }
            additionalActionTooltip={selectMode ? "Sélectionner" : "Créer une facture"}
            selectedItems={selectedQuotes}
            selectMode={selectMode}
          />
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Créer une facture à partir du devis</DialogTitle>
              <DialogDescription>
                Vous êtes sur le point de créer une facture à partir du devis {selectedQuote?.number}.
                Veuillez spécifier la date d'échéance de la facture.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="dueDate" className="text-right">
                  Date d'échéance
                </label>
                <Input
                  id="dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="col-span-3"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
              <Button onClick={handleConfirmCreateInvoice}>
                Créer la facture
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isNewQuoteDialogOpen} onOpenChange={setIsNewQuoteDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nouveau Devis</DialogTitle>
              <DialogDescription>
                Créez un nouveau devis en remplissant le formulaire ci-dessous.
              </DialogDescription>
            </DialogHeader>
            <QuoteForm onSave={handleSaveQuote} isDialogMode={true} />
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Quotes;
