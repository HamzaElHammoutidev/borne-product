
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PDFDownloadLink, PDFViewer } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { Printer, ArrowLeft, Download, FileEdit, Archive, Eye } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { useInvoices } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';

const InvoiceDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoice, archiveInvoice } = useInvoices();
  const { clients } = useClient();
  const [invoice, setInvoice] = useState(null);
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoice = async () => {
      if (id) {
        try {
          const data = await getInvoice(id);
          if (data) {
            setInvoice(data);
            const clientData = clients.find(c => c.id === data.clientId);
            if (clientData) {
              setClient(clientData);
            }
          }
        } catch (error) {
          console.error("Error fetching invoice:", error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchInvoice();
  }, [id, getInvoice, clients]);

  const handleArchive = async () => {
    if (id) {
      await archiveInvoice(id);
      navigate('/invoices');
    }
  };

  const handleEdit = () => {
    navigate(`/invoices/edit/${id}`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 flex justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!invoice || !client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold">Facture non trouvée</h1>
            <p className="text-muted-foreground">La facture que vous cherchez n'existe pas.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              className="mr-4"
              onClick={() => navigate('/invoices')}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Facture {invoice.number}</h1>
              <div className="flex items-center mt-1">
                <p className="text-muted-foreground mr-2">
                  Créée le {format(new Date(invoice.createdAt), 'dd/MM/yyyy')}
                </p>
                <DocumentStatusBadge status={invoice.status} />
              </div>
            </div>
          </div>
          <div className="flex space-x-2">
            <PDFDownloadLink 
              document={<InvoicePDF invoice={invoice} client={client} />} 
              fileName={`Facture-${invoice.number}.pdf`}
            >
              {({ loading }) => (
                <Button variant="outline" disabled={loading}>
                  <Download className="mr-2 h-4 w-4" />
                  Télécharger
                </Button>
              )}
            </PDFDownloadLink>
            <Button variant="outline" onClick={handleEdit}>
              <FileEdit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            <Button variant="outline" onClick={handleArchive}>
              <Archive className="mr-2 h-4 w-4" />
              Archiver
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-6">
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-medium text-sm text-muted-foreground mb-1">Client</h3>
              <p className="font-semibold mb-1">{client.name}</p>
              <p className="text-sm">{client.email}</p>
              <p className="text-sm">{client.phone}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-medium text-sm text-muted-foreground mb-1">Dates</h3>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Date d'émission:</span>
                <span className="font-semibold">{format(new Date(invoice.date), 'dd/MM/yyyy')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Date d'échéance:</span>
                <span className="font-semibold">{format(new Date(invoice.dueDate), 'dd/MM/yyyy')}</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-medium text-sm text-muted-foreground mb-1">Montants</h3>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Total HT:</span>
                <span className="font-semibold">{invoice.totalHT} €</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Total TTC:</span>
                <span className="font-semibold">{invoice.totalTTC} €</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="preview" className="w-full">
          <TabsList>
            <TabsTrigger value="preview">
              <Eye className="h-4 w-4 mr-2" />
              Aperçu
            </TabsTrigger>
            <TabsTrigger value="items">
              <Printer className="h-4 w-4 mr-2" />
              Éléments ({invoice.items.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="preview">
            <Card>
              <CardContent className="pt-6">
                <div className="bg-white rounded-md border h-[800px]">
                  <PDFViewer style={{ width: '100%', height: '100%' }}>
                    <InvoicePDF invoice={invoice} client={client} />
                  </PDFViewer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="items">
            <Card>
              <CardContent className="pt-6">
                <div className="rounded-md border overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-3">Description</th>
                        <th className="text-right p-3">Quantité</th>
                        <th className="text-right p-3">Prix unitaire</th>
                        <th className="text-right p-3">Taux de taxe</th>
                        <th className="text-right p-3">Total HT</th>
                        <th className="text-right p-3">Total TTC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.items.map((item, index) => (
                        <tr key={index} className="border-t">
                          <td className="p-3">{item.description}</td>
                          <td className="text-right p-3">{item.quantity}</td>
                          <td className="text-right p-3">{item.unitPrice} €</td>
                          <td className="text-right p-3">{item.taxRate}%</td>
                          <td className="text-right p-3">{(item.quantity * item.unitPrice).toFixed(2)} €</td>
                          <td className="text-right p-3">
                            {(item.quantity * item.unitPrice * (1 + item.taxRate / 100)).toFixed(2)} €
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t bg-muted">
                        <td colSpan={4} className="p-3 font-bold">Total</td>
                        <td className="text-right p-3 font-bold">{invoice.totalHT} €</td>
                        <td className="text-right p-3 font-bold">{invoice.totalTTC} €</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {invoice.notes && (
                  <div className="mt-6">
                    <h3 className="font-medium mb-2">Notes</h3>
                    <p className="text-sm p-3 bg-muted rounded-md">{invoice.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default InvoiceDetails;
