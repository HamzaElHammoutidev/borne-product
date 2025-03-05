
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, FileText } from 'lucide-react';
import { format, addDays } from 'date-fns';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import DocumentTable from '@/components/DocumentTable';
import { useQuote } from '@/context/QuoteContext';
import type { Quote } from '@/services/quoteService';
import { useClient } from '@/context/ClientContext';
import { useInvoices } from '@/context/InvoiceContext';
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

const Quotes = () => {
  const navigate = useNavigate();
  const { quotes, archiveQuote, updateQuote, createQuote } = useQuote();
  const { clients } = useClient();
  const { createInvoice } = useInvoices();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isNewQuoteDialogOpen, setIsNewQuoteDialogOpen] = useState(false);
  const [dueDate, setDueDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));

  const filteredQuotes = quotes.filter(quote => {
    // Don't show archived quotes in the main list
    if (quote.archived) return false;
    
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
      // Create the invoice with data from the quote
      const invoiceData = {
        clientId: selectedQuote.clientId,
        date: format(new Date(), 'yyyy-MM-dd'),
        dueDate: dueDate,
        items: selectedQuote.items,
        totalHT: selectedQuote.totalHT,
        totalTTC: selectedQuote.totalTTC,
        notes: selectedQuote.notes,
        quoteId: selectedQuote.id,
        quoteRef: selectedQuote.number,
        status: 'draft' as 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'archived',
      };
      
      await createInvoice(invoiceData);
      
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
    handleCreateInvoice(id);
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

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Devis</h1>
            <p className="text-muted-foreground">Gérez vos devis</p>
          </div>
          <Button onClick={() => setIsNewQuoteDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau devis
          </Button>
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
            additionalActionIcon={<FileText className="h-4 w-4" />}
            additionalActionTooltip="Créer une facture"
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
