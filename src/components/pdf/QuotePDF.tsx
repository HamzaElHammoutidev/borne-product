
import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// Create styles
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
    fontFamily: 'Helvetica',
    color: '#333',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  logo: {
    width: 120,
    height: 50,
    objectFit: 'contain',
  },
  companyInfo: {
    textAlign: 'right',
    fontSize: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#2563eb',
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#2563eb',
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 8,
  },
  headerRow: {
    backgroundColor: '#f9fafb',
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  col: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    paddingHorizontal: 5,
  },
  colDescription: {
    flexGrow: 3,
    flexShrink: 1,
    flexBasis: 0,
  },
  colSmall: {
    flexGrow: 0.5,
    flexShrink: 1,
    flexBasis: 0,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 10,
    color: '#666',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
  },
  totalSection: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    paddingVertical: 3,
  },
  totalLabel: {
    width: 100,
    textAlign: 'right',
    paddingRight: 10,
  },
  totalValue: {
    width: 100,
    textAlign: 'right',
  },
  totalFinal: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#2563eb',
  },
  notes: {
    marginTop: 30,
    padding: 10,
    backgroundColor: '#f9fafb',
    borderRadius: 5,
    fontSize: 10,
  },
  notesTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  validitySection: {
    marginTop: 20,
    fontSize: 10,
    color: '#666',
  },
  pageNumber: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    fontSize: 10,
    color: '#666',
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
  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  // Get enterprise info from props or use defaults
  const enterpriseData = enterprise || {
    name: 'Votre Entreprise',
    address: 'Adresse de l\'entreprise',
    phone: 'N/A',
    email: 'N/A',
    ice: '',
    rc: '',
    logo: '',
  };

  // Calculate totals
  const subtotal = quote.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const taxAmount = subtotal * ((quote.taxRate || 20) / 100);
  const total = subtotal + taxAmount;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header with logo and company info */}
        <View style={styles.header}>
          <View>
            {enterpriseData?.logo && (
              <Image src={enterpriseData.logo} style={styles.logo} />
            )}
          </View>
          <View style={styles.companyInfo}>
            <Text>{enterpriseData?.name || 'Votre Entreprise'}</Text>
            <Text>{enterpriseData?.address || 'Adresse de l\'entreprise'}</Text>
            <Text>Tél: {enterpriseData?.phone || 'N/A'}</Text>
            <Text>Email: {enterpriseData?.email || 'N/A'}</Text>
            {enterpriseData?.ice && <Text>ICE: {enterpriseData.ice}</Text>}
            {enterpriseData?.rc && <Text>RC: {enterpriseData.rc}</Text>}
          </View>
        </View>

        {/* Quote title and number */}
        <View style={styles.title}>
          <Text>DEVIS #{quote.number}</Text>
        </View>

        {/* Quote info and client info */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informations du devis</Text>
            <Text>Date: {format(new Date(quote.date), 'dd MMMM yyyy', { locale: fr })}</Text>
            <Text>Validité: {quote.validUntil ? format(new Date(quote.validUntil), 'dd MMMM yyyy', { locale: fr }) : 'N/A'}</Text>
            <Text>Statut: {quote.status}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Client</Text>
            <Text>{quote.client?.name || 'N/A'}</Text>
            <Text>{quote.client?.address || 'N/A'}</Text>
            <Text>Tél: {quote.client?.phone || 'N/A'}</Text>
            <Text>Email: {quote.client?.email || 'N/A'}</Text>
            {quote.client?.ice && <Text>ICE: {quote.client.ice}</Text>}
          </View>
        </View>

        {/* Items table */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails des articles</Text>
          
          {/* Table header */}
          <View style={[styles.row, styles.headerRow]}>
            <Text style={styles.colSmall}>#</Text>
            <Text style={styles.colDescription}>Description</Text>
            <Text style={styles.col}>Quantité</Text>
            <Text style={styles.col}>Prix unitaire</Text>
            <Text style={styles.col}>Total</Text>
          </View>
          
          {/* Table rows */}
          {quote.items.map((item: QuoteItem, index: number) => (
            <View key={index} style={styles.row}>
              <Text style={styles.colSmall}>{index + 1}</Text>
              <Text style={styles.colDescription}>{item.description}</Text>
              <Text style={styles.col}>{item.quantity}</Text>
              <Text style={styles.col}>{formatCurrency(item.unitPrice)}</Text>
              <Text style={styles.col}>{formatCurrency(item.quantity * item.unitPrice)}</Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Sous-total:</Text>
            <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TVA ({quote.taxRate || 20}%):</Text>
            <Text style={styles.totalValue}>{formatCurrency(taxAmount)}</Text>
          </View>
          <View style={[styles.totalRow, styles.totalFinal]}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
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
        <View style={styles.validitySection}>
          <Text>Ce devis est valable jusqu'au {quote.validUntil ? format(new Date(quote.validUntil), 'dd MMMM yyyy', { locale: fr }) : 'N/A'}.</Text>
          <Text>Pour accepter ce devis, veuillez le signer et nous le retourner.</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>{enterpriseData?.name || 'Votre Entreprise'} - {enterpriseData?.address || 'Adresse'}</Text>
          <Text>Tél: {enterpriseData?.phone || 'N/A'} - Email: {enterpriseData?.email || 'N/A'}</Text>
          {enterpriseData?.ice && <Text>ICE: {enterpriseData.ice}</Text>}
        </View>

        {/* Page number */}
        <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => (
          `${pageNumber} / ${totalPages}`
        )} fixed />
      </Page>
    </Document>
  );
};

export default QuotePDF;
