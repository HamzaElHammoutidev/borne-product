import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { ArrowLeft, FileDown, Edit, Pencil, Trash, CheckCircle, Printer } from 'lucide-react';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { Invoice, Client, Enterprise, InvoiceStatus } from '@bizsecure/shared';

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
import { useInvoice } from '@/context/InvoiceProvider';
import { useClients } from '@/context/ClientProvider';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import { toast } from 'sonner';
import { useEnterprise } from '@/context/EnterpriseContext';
import invoiceService from '@/services/invoiceService';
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

  if (isLoadingLocal || contextLoading) {
    return (
      <DashboardLayout>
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
      </DashboardLayout>
    );
  }

  if (!invoice) {
    return (
      <DashboardLayout>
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
            <h1 className="text-2xl font-bold">Facture non trouvée</h1>
          </div>
          
          <Card>
            <CardContent className="pt-6">
              <p>La facture que vous recherchez n'existe pas ou a été supprimée.</p>
              <Button 
                onClick={() => navigate('/invoices')} 
                className="mt-4"
              >
                Retour à la liste des factures
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (invoice && !Array.isArray(invoice.items)) {
    console.log("Invoice items is not an array, initializing to empty array:", invoice);
    invoice.items = [];
  }

  if (!client) {
    return (
      <DashboardLayout>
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
            <h1 className="text-2xl font-bold">Détails de la facture</h1>
          </div>
          
          <Card>
            <CardContent className="pt-6">
              <p>Client introuvable</p>
              <p className="text-sm text-muted-foreground">
                Le client associé à cette facture n'a pas pu être trouvé. Il est possible qu'il ait été supprimé.
              </p>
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
            <Button variant="outline" size="icon" onClick={() => navigate('/invoices')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-3xl font-bold">Facture {invoice.number}</h1>
          </div>
          <div className="flex gap-2">
            <PDFDownloadLink 
              document={<InvoicePDF invoice={invoice} client={client} enterprise={enterprise} />} 
              fileName={`Facture_${invoice.number}.pdf`}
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
            <Button variant="outline" onClick={handleEditInvoice}>
              <Pencil className="mr-2 h-4 w-4" />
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
                <div className="font-medium">{client?.name}</div>
                {client?.address && <div className="text-sm text-muted-foreground">{client.address}</div>}
                {client?.email && <div className="text-sm text-muted-foreground">{client.email}</div>}
                {client?.phone && <div className="text-sm text-muted-foreground">{client.phone}</div>}
                {client?.ice && <div className="text-sm text-muted-foreground">ICE: {client.ice}</div>}
                {client?.rc && <div className="text-sm text-muted-foreground">RC: {client.rc}</div>}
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
    </DashboardLayout>
  );
};

export default InvoiceDetails;
