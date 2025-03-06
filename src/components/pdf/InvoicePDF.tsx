
import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// Register fonts
Font.register({
  family: 'Roboto',
  fonts: [
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf', fontWeight: 'normal' },
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf', fontWeight: 'bold' },
  ],
});

// Create styles
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 30,
    fontFamily: 'Roboto',
    fontSize: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  logo: {
    width: 100,
    height: 50,
    objectFit: 'contain',
  },
  companyInfo: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    maxWidth: '50%',
  },
  companyName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  companyDetail: {
    fontSize: 9,
    marginBottom: 2,
  },
  invoiceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    marginTop: 20,
  },
  invoiceInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  invoiceInfoLeft: {
    flexDirection: 'column',
    width: '50%',
  },
  invoiceInfoRight: {
    flexDirection: 'column',
    width: '50%',
    alignItems: 'flex-end',
  },
  clientInfo: {
    marginBottom: 4,
  },
  clientName: {
    fontWeight: 'bold',
    marginBottom: 2,
  },
  infoLabel: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  table: {
    flexDirection: 'column',
    marginTop: 20,
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    borderBottomStyle: 'solid',
    paddingBottom: 5,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    borderBottomStyle: 'solid',
    paddingTop: 8,
    paddingBottom: 8,
  },
  description: {
    width: '40%',
  },
  quantity: {
    width: '15%',
    textAlign: 'center',
  },
  unitPrice: {
    width: '20%',
    textAlign: 'right',
  },
  amount: {
    width: '25%',
    textAlign: 'right',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  summary: {
    width: '30%',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 5,
    paddingBottom: 5,
  },
  summaryBorder: {
    borderTopWidth: 1,
    borderTopColor: '#000',
    borderTopStyle: 'solid',
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    fontSize: 9,
    textAlign: 'center',
    color: '#555555',
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    borderTopStyle: 'solid',
    paddingTop: 10,
  },
  notes: {
    marginTop: 20,
    fontSize: 9,
    color: '#555555',
  },
  notesTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
});

interface InvoiceItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

interface Invoice {
  id?: string;
  invoiceNumber?: string;
  number?: string;
  date?: string;
  issueDate?: string;
  dueDate?: string;
  status?: string;
  items: InvoiceItem[];
  totalHT?: number;
  totalTTC?: number;
  notes?: string;
  client?: Client;
  enterprise?: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    ice?: string;
    rc?: string;
    logo?: string;
  };
  taxRate?: number;
}

interface Client {
  id?: string;
  name?: string;
  address?: string;
  email?: string;
  phone?: string;
  taxId?: string;
  ice?: string;
}

export interface InvoicePDFProps {
  invoice: Invoice;
  client?: Client;
}

const InvoicePDF: React.FC<InvoicePDFProps> = ({ invoice, client }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (date: string | Date) => {
    return format(new Date(date), 'dd MMMM yyyy', { locale: fr });
  };

  const calculateSubtotal = (items: InvoiceItem[]) => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  };

  const calculateTaxAmount = (items: InvoiceItem[]) => {
    const subtotal = calculateSubtotal(items);
    return subtotal * ((invoice.taxRate || 20) / 100);
  };

  const calculateTotal = (items: InvoiceItem[]) => {
    const subtotal = calculateSubtotal(items);
    const taxAmount = subtotal * ((invoice.taxRate || 20) / 100);
    return subtotal + taxAmount;
  };

  const clientData = client || invoice.client;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header with logo and company info */}
        <View style={styles.header}>
          {invoice.enterprise?.logo ? (
            <Image style={styles.logo} src={invoice.enterprise.logo} />
          ) : (
            <View style={styles.logo}></View>
          )}
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{invoice.enterprise?.name || 'Votre Entreprise'}</Text>
            {invoice.enterprise?.address && <Text style={styles.companyDetail}>{invoice.enterprise.address}</Text>}
            {invoice.enterprise?.phone && <Text style={styles.companyDetail}>Tél: {invoice.enterprise.phone}</Text>}
            {invoice.enterprise?.email && <Text style={styles.companyDetail}>Email: {invoice.enterprise.email}</Text>}
            {invoice.enterprise?.ice && <Text style={styles.companyDetail}>ICE: {invoice.enterprise.ice}</Text>}
            {invoice.enterprise?.rc && <Text style={styles.companyDetail}>RC: {invoice.enterprise.rc}</Text>}
          </View>
        </View>

        {/* Invoice title */}
        <Text style={styles.invoiceTitle}>FACTURE {invoice.invoiceNumber || invoice.number}</Text>

        {/* Invoice and client info */}
        <View style={styles.invoiceInfo}>
          <View style={styles.invoiceInfoLeft}>
            <View style={styles.clientInfo}>
              <Text style={styles.clientName}>{clientData?.name}</Text>
              {clientData?.address && <Text>{clientData.address}</Text>}
              {clientData?.email && <Text>Email: {clientData.email}</Text>}
              {clientData?.phone && <Text>Tél: {clientData.phone}</Text>}
              {clientData?.ice && <Text>ICE: {clientData.ice}</Text>}
            </View>
          </View>
          <View style={styles.invoiceInfoRight}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date:</Text>
              <Text>{formatDate(invoice.issueDate || invoice.date || new Date())}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Échéance:</Text>
              <Text>{invoice.dueDate ? formatDate(invoice.dueDate) : 'N/A'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Statut:</Text>
              <Text>{invoice.status === 'paid' ? 'Payée' : invoice.status === 'partial' ? 'Partiellement payée' : 'En attente'}</Text>
            </View>
          </View>
        </View>

        {/* Table of items */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.description}>Description</Text>
            <Text style={styles.quantity}>Quantité</Text>
            <Text style={styles.unitPrice}>Prix unitaire</Text>
            <Text style={styles.amount}>Montant</Text>
          </View>

          {invoice.items.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={styles.description}>{item.description}</Text>
              <Text style={styles.quantity}>{item.quantity}</Text>
              <Text style={styles.unitPrice}>{formatCurrency(item.unitPrice)}</Text>
              <Text style={styles.amount}>{formatCurrency(item.quantity * item.unitPrice)}</Text>
            </View>
          ))}
        </View>

        {/* Summary */}
        <View style={styles.summaryContainer}>
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text>Sous-total:</Text>
              <Text>{formatCurrency(calculateSubtotal(invoice.items))}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>TVA ({invoice.taxRate || 20}%):</Text>
              <Text>{formatCurrency(calculateTaxAmount(invoice.items))}</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryBorder]}>
              <Text>Total:</Text>
              <Text>{formatCurrency(calculateTotal(invoice.items))}</Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.notes}>
            <Text style={styles.notesTitle}>Notes:</Text>
            <Text>{invoice.notes}</Text>
          </View>
        )}

        {/* Payment instructions */}
        <View style={styles.notes}>
          <Text style={styles.notesTitle}>Instructions de paiement:</Text>
          <Text>Veuillez effectuer votre paiement sur le compte bancaire suivant:</Text>
          <Text>IBAN: FR76 1234 5678 9012 3456 7890 123</Text>
          <Text>BIC: ABCDEFGHIJK</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>
            {invoice.enterprise?.name || 'Votre Entreprise'} - {invoice.enterprise?.address || 'Adresse de l\'entreprise'}
          </Text>
          <Text>
            {invoice.enterprise?.phone ? `Tél: ${invoice.enterprise.phone} - ` : ''}
            {invoice.enterprise?.email ? `Email: ${invoice.enterprise.email}` : ''}
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
