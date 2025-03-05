
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { useInvoices } from '@/context/InvoiceContext';
import { useClient } from '@/context/ClientContext';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, FileText } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import InvoicePDF from '@/components/pdf/InvoicePDF';
import DocumentStatusBadge from '@/components/DocumentStatusBadge';
import { formatCurrency } from '@/lib/utils';
import { format } from 'date-fns';

const InvoiceDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getInvoice } = useInvoices();
  const { getClient } = useClient();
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
            
            // Find client
            const clientData = await getClient(data.clientId);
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
  }, [id, getInvoice, getClient]);

  const handleEdit = () => {
    navigate(`/invoices/edit/${id}`);
  };

  const handleBack = () => {
    navigate('/invoices');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6 flex justify-center items-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!invoice || !client) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <Button variant="ghost" onClick={handleBack} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour aux factures
          </Button>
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
        <div className="flex justify-between items-center mb-6">
          <div>
            <Button variant="ghost" onClick={handleBack} className="mb-2">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour aux factures
            </Button>
            <h1 className="text-3xl font-bold">Facture {invoice.number}</h1>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-muted-foreground">
                {format(new Date(invoice.date), 'dd/MM/yyyy')}
              </p>
              <DocumentStatusBadge status={invoice.status} type="invoice" />
            </div>
          </div>
          <div className="flex gap-2">
            <PDFDownloadLink
              document={<InvoicePDF invoice={invoice} client={client} />}
              fileName={`Facture_${invoice.number}.pdf`}
            >
              {({ loading }) => (
                <Button variant="outline" disabled={loading}>
                  <FileText className="mr-2 h-4 w-4" />
                  {loading ? "Préparation..." : "Télécharger en PDF"}
                </Button>
              )}
            </PDFDownloadLink>
            <Button onClick={handleEdit}>
              Modifier
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border shadow-sm">
            <h2 className="font-medium text-gray-500 mb-2">Client</h2>
            <p className="font-semibold text-lg">{client.name}</p>
            <p>{client.email}</p>
            <p className="whitespace-pre-line mt-2">{client.address}</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg border shadow-sm">
            <h2 className="font-medium text-gray-500 mb-2">Détails de facturation</h2>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-gray-500">Numéro de facture</p>
                <p className="font-medium">{invoice.number}</p>
              </div>
              <div>
                <p className="text-gray-500">Date de facture</p>
                <p className="font-medium">{format(new Date(invoice.date), 'dd/MM/yyyy')}</p>
              </div>
              <div>
                <p className="text-gray-500">Date d'échéance</p>
                <p className="font-medium">{format(new Date(invoice.dueDate), 'dd/MM/yyyy')}</p>
              </div>
              {invoice.quoteRef && (
                <div>
                  <p className="text-gray-500">Devis source</p>
                  <p className="font-medium">{invoice.quoteRef}</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg border shadow-sm">
            <h2 className="font-medium text-gray-500 mb-2">Montants</h2>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-500">Total HT</span>
              <span className="font-medium">{formatCurrency(invoice.totalHT)}</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-500">TVA (20%)</span>
              <span className="font-medium">{formatCurrency(invoice.totalTTC - invoice.totalHT)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t">
              <span className="font-semibold">Total TTC</span>
              <span className="font-bold text-lg">{formatCurrency(invoice.totalTTC)}</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden mb-8">
          <div className="p-4 border-b bg-gray-50">
            <h2 className="font-semibold">Détails des prestations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 text-sm">Description</th>
                  <th className="text-right px-4 py-3 text-sm">Quantité</th>
                  <th className="text-right px-4 py-3 text-sm">Prix unitaire</th>
                  <th className="text-right px-4 py-3 text-sm">Total HT</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {invoice.items.map((item, index) => (
                  <tr key={index}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{item.description}</div>
                      {item.details && <div className="text-sm text-gray-500">{item.details}</div>}
                    </td>
                    <td className="text-right px-4 py-3">{item.quantity}</td>
                    <td className="text-right px-4 py-3">{formatCurrency(item.unitPrice)}</td>
                    <td className="text-right px-4 py-3 font-medium">{formatCurrency(item.quantity * item.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-right font-semibold">Total HT</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatCurrency(invoice.totalHT)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        
        {invoice.notes && (
          <div className="bg-white p-6 rounded-lg border shadow-sm mb-8">
            <h2 className="font-semibold mb-2">Notes</h2>
            <p className="whitespace-pre-line text-gray-700">{invoice.notes}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default InvoiceDetails;
