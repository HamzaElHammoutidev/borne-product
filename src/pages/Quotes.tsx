
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download, Eye, Archive, FileText } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from "@/components/ui/checkbox";
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useQuote } from '@/context/QuoteContext';
import { useInvoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import QuotePDF from '@/components/pdf/QuotePDF';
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

const Quotes = () => {
  const navigate = useNavigate();
  const { quotes, archiveQuote } = useQuote();
  const { createInvoiceFromQuote, addInvoice } = useInvoice();
  const { clients } = useClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuotes, setSelectedQuotes] = useState<string[]>([]);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);
  const [showCreateInvoiceDialog, setShowCreateInvoiceDialog] = useState(false);
  const [selectedQuoteForInvoice, setSelectedQuoteForInvoice] = useState<string | null>(null);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');

  const filteredQuotes = quotes.filter(quote => {
    // Don't show archived quotes in the main list
    if (quote.archived) return false;
    
    const client = clients.find(c => c.id === quote.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const quoteNumber = quote.number.toLowerCase();
    const search = searchTerm.toLowerCase();
    
    return clientName.includes(search) || quoteNumber.includes(search);
  });

  const handleViewQuote = (id: string) => {
    navigate(`/quotes/${id}`);
  };

  const toggleQuoteSelection = (id: string) => {
    setSelectedQuotes(prev => 
      prev.includes(id) 
        ? prev.filter(quoteId => quoteId !== id) 
        : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedQuotes.length === filteredQuotes.length) {
      // Deselect all if all are selected
      setSelectedQuotes([]);
    } else {
      // Select all
      setSelectedQuotes(filteredQuotes.map(quote => quote.id));
    }
  };

  const generateAndDownloadPdfs = async () => {
    if (selectedQuotes.length === 0) {
      toast("Erreur", {
        description: "Veuillez sélectionner au moins un devis.",
      });
      return;
    }

    setIsGeneratingPdfs(true);
    const zip = new JSZip();

    try {
      for (const quoteId of selectedQuotes) {
        const quote = quotes.find(q => q.id === quoteId);
        if (!quote) continue;
        
        const client = clients.find(c => c.id === quote.clientId);
        if (!client) continue;
        
        // Generate PDF blob
        const pdfBlob = await pdf(
          <QuotePDF quote={quote} client={client} />
        ).toBlob();
        
        // Add PDF to zip file
        zip.file(`Devis_${quote.number}.pdf`, pdfBlob);
      }

      // Generate and download the zip file
      const zipContent = await zip.generateAsync({ type: 'blob' });
      saveAs(zipContent, `Devis_${new Date().toISOString().slice(0, 10)}.zip`);

      toast("Téléchargement réussi", {
        description: `${selectedQuotes.length} devis ont été téléchargés.`,
      });
      
      // Clear selection after successful download
      setSelectedQuotes([]);
    } catch (error) {
      console.error("Error generating PDFs:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de la génération des PDFs.",
      });
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  const handleCreateInvoice = (quoteId: string) => {
    setSelectedQuoteForInvoice(quoteId);
    
    // Set default due date to 30 days from now
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    setInvoiceDueDate(thirtyDaysFromNow.toISOString().slice(0, 10));
    
    setShowCreateInvoiceDialog(true);
  };

  const confirmCreateInvoice = async () => {
    if (!selectedQuoteForInvoice || !invoiceDueDate) {
      toast("Erreur", {
        description: "Informations manquantes pour créer la facture.",
      });
      return;
    }

    try {
      const invoiceData = await createInvoiceFromQuote(selectedQuoteForInvoice, invoiceDueDate);
      const invoiceId = await addInvoice(invoiceData);
      
      if (invoiceId) {
        toast("Facture créée", {
          description: "La facture a été créée avec succès.",
        });
        setShowCreateInvoiceDialog(false);
        setSelectedQuoteForInvoice(null);
        navigate(`/invoices/${invoiceId}`);
      }
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast("Erreur", {
        description: error instanceof Error ? error.message : "Impossible de créer la facture.",
      });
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
          <div className="flex gap-2">
            {selectedQuotes.length > 0 && (
              <Button 
                variant="outline" 
                onClick={generateAndDownloadPdfs}
                disabled={isGeneratingPdfs}
              >
                <Download className="mr-2 h-4 w-4" />
                {isGeneratingPdfs ? 'Génération...' : `Télécharger ${selectedQuotes.length} PDF(s)`}
              </Button>
            )}
            <Button onClick={() => navigate('/quotes/new')}>
              <Plus className="mr-2 h-4 w-4" />
              Nouveau devis
            </Button>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher par client ou numéro de devis..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center">
            <Checkbox 
              id="selectAll" 
              className="mr-2"
              checked={selectedQuotes.length > 0 && selectedQuotes.length === filteredQuotes.length}
              onCheckedChange={selectAll}
            />
            <label htmlFor="selectAll" className="text-sm cursor-pointer">
              {selectedQuotes.length > 0 
                ? `${selectedQuotes.length} sélectionné(s)` 
                : "Sélectionner tout"}
            </label>
          </div>
        </div>
        
        <div className="bg-white rounded-md border shadow-sm">
          <div className="overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="h-12 px-4 text-left w-10">
                    <span className="sr-only">Sélection</span>
                  </th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">N°</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Date</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Client</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Statut</th>
                  <th className="h-12 px-4 text-right font-medium text-muted-foreground">Montant HT</th>
                  <th className="h-12 px-4 text-right font-medium text-muted-foreground">Montant TTC</th>
                  <th className="h-12 px-4 text-right font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="h-24 text-center border-b">
                      Aucun devis trouvé
                    </td>
                  </tr>
                ) : (
                  filteredQuotes.map((quote) => {
                    const client = clients.find(c => c.id === quote.clientId);
                    const clientName = client ? client.name : 'Client inconnu';
                    
                    return (
                      <tr key={quote.id} className="border-b hover:bg-muted/50">
                        <td className="p-4">
                          <Checkbox 
                            checked={selectedQuotes.includes(quote.id)}
                            onCheckedChange={() => toggleQuoteSelection(quote.id)}
                          />
                        </td>
                        <td className="p-4 font-medium">{quote.number}</td>
                        <td className="p-4">
                          {new Date(quote.date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="p-4">{clientName}</td>
                        <td className="p-4">
                          <DocumentStatusBadge type="quote" status={quote.status} />
                        </td>
                        <td className="p-4 text-right">
                          {new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(quote.totalHT)}
                        </td>
                        <td className="p-4 text-right">
                          {new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(quote.totalTTC)}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleViewQuote(quote.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleCreateInvoice(quote.id)}
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => archiveQuote(quote.id)}
                            >
                              <Archive className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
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

export default Quotes;
