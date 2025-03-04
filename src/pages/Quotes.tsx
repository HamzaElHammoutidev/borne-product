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
import { useInvoice } from '@/context/InvoiceContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from '@/hooks/use-toast';

const Quotes = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { quotes, deleteQuote, updateQuote } = useQuote();
  const { clients } = useClient();
  const { createInvoiceFromQuote } = useInvoice();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dueDate, setDueDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));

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
      const invoice = await createInvoiceFromQuote(selectedQuote.id, dueDate);
      setIsDialogOpen(false);
      toast({
        title: "Facture créée",
        description: `Facture ${invoice.number} créée avec succès à partir du devis ${selectedQuote.number}.`,
      });
      navigate(`/invoices/${invoice.id}`);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de créer la facture à partir du devis.",
      });
    }
  };

  const handleViewQuote = (id: string) => {
    navigate(`/quotes/${id}`);
  };

  const handleAdditionalAction = (id: string) => {
    handleCreateInvoice(id);
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Devis</h1>
            <p className="text-muted-foreground">Gérez vos devis</p>
          </div>
          <Button onClick={() => navigate('/quotes/new')}>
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
        
        <DocumentTable
          type="quote"
          documents={filteredQuotes}
          onView={handleViewQuote}
          onDelete={deleteQuote}
          onAdditionalAction={handleAdditionalAction}
          additionalActionIcon={<FileText className="h-4 w-4" />}
          additionalActionTooltip="Créer une facture"
        />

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
      </div>
    </DashboardLayout>
  );
};

export default Quotes;
