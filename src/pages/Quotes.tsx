import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, FileText, MoreHorizontal, Trash2, Pencil, Copy, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { useQuote } from '@/context/QuoteContext';
import { useClient } from '@/context/ClientContext';
import { useAuth } from '@/context/AuthContext';
import { useNumbering } from '@/context/NumberingContext';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { formatCurrency } from '@/lib/utils';
import { generateQuotePDF } from '@/lib/pdfGenerator';

interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

interface Quote {
  id: string;
  number: string;
  clientId: string;
  date: string;
  validUntil: string;
  status: string;
  items: QuoteItem[];
  totalHT: number;
  totalTTC: number;
  notes?: string;
}

const Quotes = () => {
  const { quotes, isLoading, fetchQuotes, deleteQuote } = useQuote();
  const { clients, getClient } = useClient();
  const { user } = useAuth();
  const { generateNumber } = useNumbering();
  
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [quoteToDelete, setQuoteToDelete] = useState<Quote | null>(null);
  
  useEffect(() => {
    fetchQuotes();
    // Load clients if needed
    if (clients.length === 0) {
      // No need to fetchClients here as it's handled in the ClientContext
    }
  }, [fetchQuotes, clients.length]);
  
  const handleCreateQuote = async () => {
    try {
      // Get the next quote number
      const nextNumber = await generateNumber('Quote');
      navigate('/quotes/new', { state: { nextNumber } });
    } catch (error) {
      console.error('Error getting next quote number:', error);
      toast.error('Erreur lors de la création du devis');
      // Navigate anyway, the component will handle the numbering
      navigate('/quotes/new');
    }
  };
  
  const handleEditQuote = (id: string) => {
    navigate(`/quotes/edit/${id}`);
  };
  
  const handleViewQuote = (id: string) => {
    navigate(`/quotes/${id}`);
  };
  
  const handleDuplicateQuote = async (quote: Quote) => {
    try {
      // We don't have duplicateQuote in the context, so let's create a new quote based on the existing one
      const duplicatedQuote = {
        ...quote,
        status: 'draft',
        date: new Date().toISOString().split('T')[0]
      };
      
      // Remove the id as we want to create a new quote
      delete duplicatedQuote.id;
      
      // We can create a new quote using the existing quote data
      // But this is missing in the current implementation
      toast.success('Fonctionnalité de duplication à implémenter');
    } catch (error) {
      console.error('Error duplicating quote:', error);
      toast.error('Erreur lors de la duplication du devis');
    }
  };
  
  const confirmDeleteQuote = (quote: Quote) => {
    setQuoteToDelete(quote);
    setDeleteDialogOpen(true);
  };
  
  const handleDeleteQuote = async () => {
    if (!quoteToDelete) return;
    
    try {
      await deleteQuote(quoteToDelete.id);
      toast.success('Devis supprimé avec succès');
      setDeleteDialogOpen(false);
      setQuoteToDelete(null);
    } catch (error) {
      console.error('Error deleting quote:', error);
      toast.error('Erreur lors de la suppression du devis');
    }
  };
  
  const handleDownloadPDF = async (quote: Quote) => {
    try {
      // Find the client for this quote
      const client = clients.find(c => c.id === quote.clientId);
      
      if (!client || !user) {
        toast.error('Informations manquantes pour générer le PDF');
        return;
      }
      
      // Get user enterprise data - safe access with optional chaining
      const enterpriseData = {
        name: user.enterpriseData?.name || 'Votre Entreprise',
        address: user.enterpriseData?.address || 'Adresse de l\'entreprise',
        phone: user.enterpriseData?.phone || 'Téléphone',
        email: user.email || 'Email',
        website: user.enterpriseData?.website || 'Site web',
        logo: user.enterpriseData?.logo || '',
        ice: user.enterpriseData?.ice || '',
        rc: user.enterpriseData?.rc || '',
      };
      
      await generateQuotePDF({
        quote,
        client,
        enterprise: enterpriseData
      });
      
      toast.success('PDF généré avec succès');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Erreur lors de la génération du PDF');
    }
  };
  
  const filteredQuotes = quotes.filter(quote => {
    const client = clients.find(c => c.id === quote.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const quoteNumber = quote.number.toLowerCase();
    const search = searchTerm.toLowerCase();
    
    return clientName.includes(search) || quoteNumber.includes(search);
  });
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="outline">Brouillon</Badge>;
      case 'sent':
        return <Badge variant="secondary">Envoyé</Badge>;
      case 'accepted':
        return <Badge>Accepté</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Refusé</Badge>;
      case 'expired':
        return <Badge variant="outline" className="bg-amber-100 text-amber-800 hover:bg-amber-100">Expiré</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  if (quotes.length === 0 && isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Devis</h1>
          <Button onClick={handleCreateQuote}>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau devis
          </Button>
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Devis</h1>
        <Button onClick={handleCreateQuote}>
          <Plus className="mr-2 h-4 w-4" />
          Nouveau devis
        </Button>
      </div>
      
      <div className="mb-6">
        <Input
          placeholder="Rechercher par client ou numéro de devis..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />
      </div>
      
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
      ) : filteredQuotes.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">Aucun devis trouvé</h3>
              <p className="text-muted-foreground mt-2">
                {searchTerm ? "Aucun résultat pour cette recherche." : "Commencez par créer votre premier devis."}
              </p>
              {searchTerm && (
                <Button variant="outline" className="mt-4" onClick={() => setSearchTerm('')}>
                  Effacer la recherche
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="bg-white rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Numéro</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Montant</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredQuotes.map((quote) => {
                const client = clients.find(c => c.id === quote.clientId);
                return (
                  <TableRow key={quote.id} className="cursor-pointer hover:bg-muted/50" onClick={() => handleViewQuote(quote.id)}>
                    <TableCell className="font-medium">{quote.number}</TableCell>
                    <TableCell>{client?.name || 'Client inconnu'}</TableCell>
                    <TableCell>
                      {quote.date ? format(new Date(quote.date), 'dd MMMM yyyy', { locale: fr }) : 'Date inconnue'}
                    </TableCell>
                    <TableCell>{formatCurrency(quote.totalTTC)}</TableCell>
                    <TableCell>{getStatusBadge(quote.status)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Ouvrir le menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleViewQuote(quote.id); }}>
                            <FileText className="mr-2 h-4 w-4" />
                            Voir
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleEditQuote(quote.id); }}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Modifier
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDuplicateQuote(quote); }}>
                            <Copy className="mr-2 h-4 w-4" />
                            Dupliquer
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleDownloadPDF(quote); }}>
                            <FileDown className="mr-2 h-4 w-4" />
                            Télécharger PDF
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="text-destructive focus:text-destructive"
                            onClick={(e) => { e.stopPropagation(); confirmDeleteQuote(quote); }}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer ce devis ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={handleDeleteQuote}>
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Quotes;
