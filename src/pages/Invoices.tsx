import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download, Eye, Archive, CreditCard, Check } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from "@/components/ui/checkbox";
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useInvoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import { toast } from 'sonner';

const Invoices = () => {
  const navigate = useNavigate();
  const { invoices, archiveInvoice, updateInvoiceStatus } = useInvoice();
  const { clients } = useClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [isGeneratingPdfs, setIsGeneratingPdfs] = useState(false);

  const filteredInvoices = invoices.filter(invoice => {
    // Don't show archived invoices in the main list
    if (invoice.archived) return false;
    
    const client = clients.find(c => c.id === invoice.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const invoiceNumber = invoice.number.toLowerCase();
    const search = searchTerm.toLowerCase();
    
    return clientName.includes(search) || invoiceNumber.includes(search);
  });

  const handleViewInvoice = (id: string) => {
    navigate(`/invoices/${id}`);
  };

  const toggleInvoiceSelection = (id: string) => {
    setSelectedInvoices(prev => 
      prev.includes(id) 
        ? prev.filter(invoiceId => invoiceId !== id) 
        : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedInvoices.length === filteredInvoices.length) {
      // Deselect all if all are selected
      setSelectedInvoices([]);
    } else {
      // Select all
      setSelectedInvoices(filteredInvoices.map(invoice => invoice.id));
    }
  };

  const generateAndDownloadPdfs = async () => {
    if (selectedInvoices.length === 0) {
      toast("Erreur", {
        description: "Veuillez sélectionner au moins une facture.",
      });
      return;
    }

    setIsGeneratingPdfs(true);
    const zip = new JSZip();

    try {
      for (const invoiceId of selectedInvoices) {
        const invoice = invoices.find(i => i.id === invoiceId);
        if (!invoice) continue;
        
        const client = clients.find(c => c.id === invoice.clientId);
        if (!client) continue;
        
        // Generate PDF blob
        const pdfBlob = await pdf(
          <InvoicePDF invoice={invoice} client={client} />
        ).toBlob();
        
        // Add PDF to zip file
        zip.file(`Facture_${invoice.number}.pdf`, pdfBlob);
      }

      // Generate and download the zip file
      const zipContent = await zip.generateAsync({ type: 'blob' });
      saveAs(zipContent, `Factures_${new Date().toISOString().slice(0, 10)}.zip`);

      toast("Téléchargement réussi", {
        description: `${selectedInvoices.length} factures ont été téléchargées.`,
      });
      
      // Clear selection after successful download
      setSelectedInvoices([]);
    } catch (error) {
      console.error("Error generating PDFs:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de la génération des PDFs.",
      });
    } finally {
      setIsGeneratingPdfs(false);
    }
  };

  const togglePaidStatus = async (invoiceId: string) => {
    const invoice = invoices.find(i => i.id === invoiceId);
    if (!invoice) return;

    const newStatus = invoice.status === 'paid' ? 'sent' : 'paid';

    try {
      await updateInvoiceStatus(invoiceId, newStatus);
      toast("Statut mis à jour", {
        description: `La facture ${invoice.number} a été marquée comme ${newStatus === 'paid' ? 'payée' : 'non payée'}.`,
      });
    } catch (error) {
      console.error("Error updating invoice status:", error);
      toast("Erreur", {
        description: "Impossible de mettre à jour le statut de la facture.",
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Factures</h1>
            <p className="text-muted-foreground">Gérez vos factures</p>
          </div>
          <div className="flex gap-2">
            {selectedInvoices.length > 0 && (
              <Button 
                variant="outline" 
                onClick={generateAndDownloadPdfs}
                disabled={isGeneratingPdfs}
              >
                <Download className="mr-2 h-4 w-4" />
                {isGeneratingPdfs ? 'Génération...' : `Télécharger ${selectedInvoices.length} PDF(s)`}
              </Button>
            )}
            <Button onClick={() => navigate('/invoices/new')}>
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle facture
            </Button>
          </div>
        </div>
        
        <div className="flex items-center justify-between mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher par client ou numéro de facture..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center">
            <Checkbox 
              id="selectAll" 
              className="mr-2"
              checked={selectedInvoices.length > 0 && selectedInvoices.length === filteredInvoices.length}
              onCheckedChange={selectAll}
            />
            <label htmlFor="selectAll" className="text-sm cursor-pointer">
              {selectedInvoices.length > 0 
                ? `${selectedInvoices.length} sélectionné(s)` 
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
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="h-24 text-center border-b">
                      Aucune facture trouvée
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((invoice) => {
                    const client = clients.find(c => c.id === invoice.clientId);
                    const clientName = client ? client.name : 'Client inconnu';
                    const isPaid = invoice.status === 'paid';
                    const isOverdue = invoice.status === 'overdue';
                    
                    return (
                      <tr key={invoice.id} className="border-b hover:bg-muted/50">
                        <td className="p-4">
                          <Checkbox 
                            checked={selectedInvoices.includes(invoice.id)}
                            onCheckedChange={() => toggleInvoiceSelection(invoice.id)}
                          />
                        </td>
                        <td className="p-4 font-medium">{invoice.number}</td>
                        <td className="p-4">
                          {new Date(invoice.date).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="p-4">{clientName}</td>
                        <td className="p-4">
                          <DocumentStatusBadge type="invoice" status={invoice.status} />
                        </td>
                        <td className="p-4 text-right">
                          {new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(invoice.totalHT)}
                        </td>
                        <td className="p-4 text-right">
                          {new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(invoice.totalTTC)}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleViewInvoice(invoice.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon" 
                              onClick={() => togglePaidStatus(invoice.id)}
                              className={isPaid ? 'text-green-500' : ''}
                            >
                              {isPaid ? <Check className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => archiveInvoice(invoice.id)}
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
    </DashboardLayout>
  );
};

export default Invoices;
