import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { ArrowLeft, FileDown, Edit, Pencil, Trash } from 'lucide-react';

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
import { useInvoice } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import { toast } from 'sonner';
import { useEnterprise } from '@/context/EnterpriseContext';

const InvoiceDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoiceById, archiveInvoice } = useInvoice();
  const { clients } = useClient();
  const { enterprise } = useEnterprise();
  const [invoice, setInvoice] = useState<any>(null);
  const [client, setClient] = useState<any>(null);

  useEffect(() => {
    if (id) {
      const invoiceData = getInvoiceById(id);
      if (invoiceData) {
        setInvoice(invoiceData);
        const clientData = clients.find(c => c.id === invoiceData.clientId);
        setClient(clientData);
      } else {
        toast("Erreur", {
          description: "Facture non trouvée",
        });
        navigate('/invoices');
      }
    }
  }, [id, getInvoiceById, clients, navigate]);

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
    console.log(`/invoices/${id}/edit`);

    navigate(`/invoices/${id}/edit`);
  };

  const handleArchiveInvoice = async () => {
    if (!id) return;
    
    try {
      await archiveInvoice(id);
      toast("Facture archivée", {
        description: "La facture a été archivée avec succès."
      });
      navigate('/invoices');
    } catch (error) {
      console.error("Error archiving invoice:", error);
      toast("Erreur", {
        description: "Une erreur est survenue lors de l'archivage de la facture."
      });
    }
  };

  if (!invoice || !client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center mb-6">
            <Button
              variant="outline"
              className="mr-2"
              onClick={() => navigate('/invoices')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <h1 className="text-3xl font-bold">Chargement de la facture...</h1>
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
                <div className="font-medium">{client.name}</div>
                {client.address && <div className="text-sm text-muted-foreground">{client.address}</div>}
                {client.email && <div className="text-sm text-muted-foreground">{client.email}</div>}
                {client.phone && <div className="text-sm text-muted-foreground">{client.phone}</div>}
                {client.ice && <div className="text-sm text-muted-foreground">ICE: {client.ice}</div>}
                {client.rc && <div className="text-sm text-muted-foreground">RC: {client.rc}</div>}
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
                  <span className="font-medium">{formatCurrency(invoice.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TVA (20%):</span>
                  <span className="font-medium">{formatCurrency(invoice.totalTTC - invoice.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-semibold">Total TTC:</span>
                  <span className="font-bold">{formatCurrency(invoice.totalTTC)}</span>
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
                {invoice.items.map((item: any, index: number) => {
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
    </DashboardLayout>
  );
};

export default InvoiceDetails;
