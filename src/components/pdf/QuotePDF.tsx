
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
  quoteTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    marginTop: 20,
  },
  quoteInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quoteInfoLeft: {
    flexDirection: 'column',
    width: '50%',
  },
  quoteInfoRight: {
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

interface QuoteItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

interface Client {
  id?: string;
  name?: string;
  address?: string;
  email?: string;
  phone?: string;
  ice?: string;
}

interface Enterprise {
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logo?: string;
  ice?: string;
  rc?: string;
}

interface Quote {
  id?: string;
  number: string;
  clientId?: string;
  date: string;
  validUntil?: string;
  status?: string;
  items: QuoteItem[];
  totalHT?: number;
  totalTTC?: number;
  notes?: string;
  client?: Client;
  taxRate?: number;
}

export interface QuotePDFProps {
  quote: Quote;
  enterprise?: Enterprise;
}

const QuotePDF: React.FC<QuotePDFProps> = ({ quote, enterprise }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (date: string | Date) => {
    return format(new Date(date), 'dd MMMM yyyy', { locale: fr });
  };

  const calculateSubtotal = (items: QuoteItem[]) => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  };

  const calculateTaxAmount = (items: QuoteItem[]) => {
    const subtotal = calculateSubtotal(items);
    return subtotal * ((quote.taxRate || 20) / 100);
  };

  const calculateTotal = (items: QuoteItem[]) => {
    const subtotal = calculateSubtotal(items);
    const taxAmount = subtotal * ((quote.taxRate || 20) / 100);
    return subtotal + taxAmount;
  };

  const clientData = quote.client;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header with logo and company info */}
        <View style={styles.header}>
          {enterprise?.logo ? (
            <Image style={styles.logo} src={enterprise.logo} />
          ) : (
            <View style={styles.logo}></View>
          )}
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{enterprise?.name || 'Votre Entreprise'}</Text>
            {enterprise?.address && <Text style={styles.companyDetail}>{enterprise.address}</Text>}
            {enterprise?.phone && <Text style={styles.companyDetail}>Tél: {enterprise.phone}</Text>}
            {enterprise?.email && <Text style={styles.companyDetail}>Email: {enterprise.email}</Text>}
            {enterprise?.ice && <Text style={styles.companyDetail}>ICE: {enterprise.ice}</Text>}
            {enterprise?.rc && <Text style={styles.companyDetail}>RC: {enterprise.rc}</Text>}
          </View>
        </View>

        {/* Quote title */}
        <Text style={styles.quoteTitle}>DEVIS {quote.number}</Text>

        {/* Quote and client info */}
        <View style={styles.quoteInfo}>
          <View style={styles.quoteInfoLeft}>
            <View style={styles.clientInfo}>
              <Text style={styles.clientName}>{clientData?.name}</Text>
              {clientData?.address && <Text>{clientData.address}</Text>}
              {clientData?.email && <Text>Email: {clientData.email}</Text>}
              {clientData?.phone && <Text>Tél: {clientData.phone}</Text>}
              {clientData?.ice && <Text>ICE: {clientData.ice}</Text>}
            </View>
          </View>
          <View style={styles.quoteInfoRight}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Date:</Text>
              <Text>{formatDate(quote.date)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Validité:</Text>
              <Text>{quote.validUntil ? formatDate(quote.validUntil) : 'N/A'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Statut:</Text>
              <Text>{quote.status === 'accepted' ? 'Accepté' : quote.status === 'rejected' ? 'Refusé' : quote.status === 'sent' ? 'Envoyé' : 'Brouillon'}</Text>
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

          {quote.items.map((item, index) => (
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
              <Text>{formatCurrency(calculateSubtotal(quote.items))}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>TVA ({quote.taxRate || 20}%):</Text>
              <Text>{formatCurrency(calculateTaxAmount(quote.items))}</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryBorder]}>
              <Text>Total:</Text>
              <Text>{formatCurrency(calculateTotal(quote.items))}</Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {quote.notes && (
          <View style={styles.notes}>
            <Text style={styles.notesTitle}>Notes:</Text>
            <Text>{quote.notes}</Text>
          </View>
        )}

        {/* Validity statement */}
        <View style={styles.notes}>
          <Text style={styles.notesTitle}>Validité:</Text>
          <Text>Ce devis est valable jusqu'au {quote.validUntil ? formatDate(quote.validUntil) : 'N/A'}.</Text>
          <Text>Pour accepter ce devis, veuillez le signer et nous le retourner.</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>
            {enterprise?.name || 'Votre Entreprise'} - {enterprise?.address || 'Adresse de l\'entreprise'}
          </Text>
          <Text>
            {enterprise?.phone ? `Tél: ${enterprise.phone} - ` : ''}
            {enterprise?.email ? `Email: ${enterprise.email}` : ''}
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default QuotePDF;
