import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { ArrowLeft, FileDown, Edit, Pencil, Trash, CheckCircle, Printer, Shield, FileCheck, ExternalLink } from 'lucide-react';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { Invoice, Client, Enterprise, InvoiceStatus } from '@/shared/types/shared';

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
import { useInvoice } from '@/context/InvoiceProvider';
import { useClients } from '@/context/ClientProvider';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import { toast } from 'sonner';
import { useEnterprise } from '@/context/EnterpriseContext';
import invoiceService from '@/shared/services/invoiceService';
import EditInvoiceDialog from '@/components/EditInvoiceDialog';

const InvoiceDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoiceById, archiveInvoice, isLoading: contextLoading } = useInvoice();
  const { clients } = useClients();
  const { enterprise } = useEnterprise();
  const [invoice, setInvoice] = useState<any>(null);
  const [client, setClient] = useState<any>(null);
  const [isLoadingLocal, setIsLoadingLocal] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  
  const loadInvoiceData = async () => {
    setIsLoadingLocal(true);
    
    try {
      // First try from context
      let invoiceData = getInvoiceById(id);
      
      // If not found in context, try direct API call
      if (!invoiceData) {
        try {
          invoiceData = await invoiceService.getInvoice(id);
        } catch (error) {
          console.error("Error fetching invoice directly:", error);
          toast.error("Impossible de charger les détails de la facture.");
          return;
        }
      }
      
      if (invoiceData) {
        setInvoice(invoiceData);
        const clientData = clients.find(c => c.id === invoiceData.clientId);
        setClient(clientData);
      } else {
        toast.error("Facture non trouvée.");
        navigate('/invoices');
      }
    } catch (error) {
      console.error("Error in loading invoice:", error);
      toast.error("Une erreur est survenue lors du chargement de la facture.");
    } finally {
      setIsLoadingLocal(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    loadInvoiceData();
  }, [id, clients]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const handleEditInvoice = () => {
    setIsEditDialogOpen(true);
  };

  const handleEditComplete = () => {
    if (id) {
      loadInvoiceData();
    }
  };

  const handleArchiveInvoice = async () => {
    if (!invoice || !invoice.id) {
      console.error("Cannot archive invoice: missing invoice data");
      toast.error("Erreur lors de l'archivage de la facture");
      return;
    }
    
    try {
      console.log("Archiving invoice with ID:", invoice.id);
      await archiveInvoice(invoice.id);
      toast.success(`Facture #${invoice.number} archivée avec succès`);
      navigate('/invoices');
    } catch (error) {
      console.error("Error archiving invoice:", error);
      toast.error("Erreur lors de l'archivage de la facture");
    }
  };

  // Function to safely render the PDF document
  const pdfDocument = useMemo(() => {
    if (!invoice) return null;
    
    // Create a safe client object even if client is null
    const safeClient = client || {
      name: 'Client Inconnu',
      address: 'Adresse non disponible',
      city: 'N/A',
      postalCode: 'N/A',
      email: 'N/A',
      phone: 'N/A'
    };
    
    // Create a safe enterprise object
    const safeEnterprise = enterprise || {
      name: 'Entreprise',
      address: 'Adresse non disponible',
      city: 'N/A',
      postalCode: 'N/A',
      email: 'N/A',
      phone: 'N/A'
    };
    
    return <InvoicePDF 
      invoice={invoice} 
      client={safeClient} 
      enterprise={safeEnterprise} 
    />;
  }, [invoice, client, enterprise]);

  // Handle manual PDF download
  const handleDownloadPdf = async () => {
    if (!invoice) return;
    
    try {
      // Create a safe client object even if client is null
      const safeClient = client || {
        name: 'Client Inconnu',
        address: 'Adresse non disponible',
        city: 'N/A',
        postalCode: 'N/A',
        email: 'N/A',
        phone: 'N/A'
      };
      
      // Create a safe enterprise object
      const safeEnterprise = enterprise || {
        name: 'Entreprise',
        address: 'Adresse non disponible',
        city: 'N/A',
        postalCode: 'N/A',
        email: 'N/A',
        phone: 'N/A'
      };
      
      const blob = await pdf(
        <InvoicePDF 
          invoice={invoice} 
          client={safeClient} 
          enterprise={safeEnterprise} 
        />
      ).toBlob();
      
      saveAs(blob, `Facture_${invoice.number}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Erreur lors de la génération du PDF');
    }
  };

  if (isLoadingLocal || contextLoading) {
    return (
      <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/invoices')}
              className="mr-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <h1 className="text-2xl font-bold">Chargement de la facture...</h1>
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

  if (invoice && !Array.isArray(invoice.items)) {
    console.log("Invoice items is not an array, initializing to empty array:", invoice);
    invoice.items = [];
  }

  if (!invoice) {
    return (
      <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/invoices')}
              className="mr-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <h1 className="text-2xl font-bold">Facture introuvable</h1>
          </div>
          
          <Card>
            <CardContent className="pt-6">
              <p>Cette facture n'existe pas ou a été supprimée.</p>
              <Button 
                onClick={() => navigate('/invoices')}
                className="mt-4"
              >
                Retour à la liste des factures
              </Button>
            </CardContent>
          </Card>
        </div>
    );
  }

  return (
    <>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate('/invoices')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-3xl font-bold">Facture {invoice.number}</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleDownloadPdf}>
              Télécharger PDF
              <FileDown className="ml-2 h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={handleEditInvoice}>
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            <Button variant="outline" onClick={handleArchiveInvoice}>
              <Trash className="mr-2 h-4 w-4" />
              Archiver
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Détails de la facture</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Numéro:</span>
                  <span className="font-medium">{invoice.number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="font-medium">{formatDate(invoice.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date d'échéance:</span>
                  <span className="font-medium">{formatDate(invoice.dueDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Statut:</span>
                  <DocumentStatusBadge type="invoice" status={invoice.status} />
                </div>
                {invoice.quoteId && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Devis lié:</span>
                    <Button 
                      variant="link" 
                      className="p-0 h-auto font-medium"
                      onClick={() => navigate(`/quotes/${invoice.quoteId}`)}
                    >
                      {invoice.quoteRef || 'Voir le devis'}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Client</h3>
                {client ? (
                  <>
                    <p className="font-medium">{client.name}</p>
                    <p>{client.address}</p>
                    <p>{client.city}, {client.postalCode}</p>
                    <p>Email: {client.email}</p>
                    <p>Téléphone: {client.phone}</p>
                  </>
                ) : (
                  <div className="text-muted-foreground">
                    <p>Client introuvable</p>
                    <p className="text-sm">
                      Le client associé à cette facture n'a pas pu être trouvé. Il est possible qu'il ait été supprimé.
                    </p>
                  </div>
                )}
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
                  <span className="font-medium">{formatCurrency(invoice.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TVA (20%):</span>
                  <span className="font-medium">{formatCurrency(invoice.total - invoice.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-semibold">Total TTC:</span>
                  <span className="font-bold">{formatCurrency(invoice.total)}</span>
                </div>
                {invoice.status === 'paid' && invoice.paymentDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date de paiement:</span>
                    <span className="font-medium">{formatDate(invoice.paymentDate)}</span>
                  </div>
                )}
                {invoice.status === 'paid' && invoice.paymentMethod && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Méthode de paiement:</span>
                    <span className="font-medium">{invoice.paymentMethod}</span>
                  </div>
                )}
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
                {invoice.items && Array.isArray(invoice.items) ? (
                  invoice.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{item.description}</TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{item.taxRate}%</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.quantity * item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.quantity * item.unitPrice * (1 + item.taxRate / 100))}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-4">
                      Aucun élément trouvé
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Morocco Compliance Section */}
        {(invoice.ice || invoice.ifNumber || invoice.rc || invoice.vatBreakdown) && (
          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                Conformité Morocco / Morocco Compliance
              </CardTitle>
              <CardDescription>
                Informations réglementaires pour la conformité fiscale marocaine
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Business Identifiers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {invoice.ice && (
                  <div className="bg-white p-3 rounded-lg border">
                    <span className="text-xs text-muted-foreground block mb-1">
                      ICE (Identifiant Commun de l'Entreprise)
                    </span>
                    <span className="font-mono font-semibold text-sm">{invoice.ice}</span>
                  </div>
                )}
                {invoice.ifNumber && (
                  <div className="bg-white p-3 rounded-lg border">
                    <span className="text-xs text-muted-foreground block mb-1">
                      IF (Identifiant Fiscal)
                    </span>
                    <span className="font-mono font-semibold text-sm">{invoice.ifNumber}</span>
                  </div>
                )}
                {invoice.rc && (
                  <div className="bg-white p-3 rounded-lg border">
                    <span className="text-xs text-muted-foreground block mb-1">
                      RC (Registre de Commerce)
                    </span>
                    <span className="font-mono font-semibold text-sm">{invoice.rc}</span>
                  </div>
                )}
              </div>

              {/* VAT Breakdown */}
              {invoice.vatBreakdown && Object.keys(invoice.vatBreakdown).length > 0 && (
                <div className="bg-white p-4 rounded-lg border">
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <FileCheck className="h-4 w-4" />
                    Détail TVA par taux / VAT Breakdown by Rate
                  </h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Taux / Rate</TableHead>
                        <TableHead className="text-right">Base HT / Base Amount</TableHead>
                        <TableHead className="text-right">Montant TVA / VAT Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(invoice.vatBreakdown).map(([rate, data]: [string, any]) => {
                        const ratePercent = rate.replace('rate_', '');
                        const vatAmount = typeof data === 'number' ? data : data?.amount || 0;
                        const baseAmount = typeof data === 'number' 
                          ? vatAmount / (parseFloat(ratePercent) / 100)
                          : data?.base || 0;
                        
                        return (
                          <TableRow key={rate}>
                            <TableCell className="font-medium">{ratePercent}%</TableCell>
                            <TableCell className="text-right">{formatCurrency(baseAmount)}</TableCell>
                            <TableCell className="text-right font-medium">{formatCurrency(vatAmount)}</TableCell>
                          </TableRow>
                        );
                      })}
                      <TableRow className="font-bold border-t-2">
                        <TableCell>Total TVA</TableCell>
                        <TableCell className="text-right">{formatCurrency(invoice.subtotal || 0)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(invoice.totalVat || 0)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                  <p className="text-xs text-muted-foreground mt-2">
                    Taux TVA applicables au Maroc: 20% (standard), 14%, 10%, 7% (réduits), 0% (exonéré)
                  </p>
                </div>
              )}

              {/* E-Invoice Status */}
              {invoice.einvoiceStatus && (
                <div className="bg-white p-3 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">
                        Statut E-Facturation / E-Invoice Status
                      </span>
                      <div className="flex items-center gap-2">
                        {invoice.einvoiceStatus === 'VALIDATED' && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                        <span className="font-semibold text-sm">
                          {invoice.einvoiceStatus === 'PENDING' && 'En attente'}
                          {invoice.einvoiceStatus === 'SUBMITTED' && 'Soumis à la DGI'}
                          {invoice.einvoiceStatus === 'VALIDATED' && 'Validé par la DGI'}
                          {invoice.einvoiceStatus === 'REJECTED' && 'Rejeté par la DGI'}
                        </span>
                      </div>
                    </div>
                    {invoice.einvoiceSubmittedAt && (
                      <span className="text-xs text-muted-foreground">
                        {formatDate(invoice.einvoiceSubmittedAt)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Quote Reference Card */}
        {invoice.quoteId && (
          <Card className="border-green-200 bg-green-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-800">
                <ExternalLink className="h-5 w-5" />
                Convertie depuis un devis
              </CardTitle>
              <CardDescription>
                Cette facture a été générée automatiquement à partir d'un devis accepté
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Devis d'origine</p>
                  <p className="font-medium">{invoice.quoteRef || 'Devis accepté'}</p>
                </div>
                <Button 
                  variant="outline"
                  onClick={() => navigate(`/quotes/${invoice.quoteId}`)}
                >
                  Voir le devis
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {invoice.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{invoice.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
      <EditInvoiceDialog
        invoice={invoice}
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        onSave={handleEditComplete}
      />
    </>
  );
};

export default InvoiceDetails;
