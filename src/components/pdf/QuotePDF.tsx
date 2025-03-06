import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Quote } from '@/context/QuoteContext';
import { Client } from '@/services/clientService';

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  companyInfo: {
    marginBottom: 20,
  },
  clientInfo: {
    marginBottom: 20,
  },
  invoiceInfo: {
    marginBottom: 20,
    padding: 10,
    backgroundColor: '#f6f6f6',
  },
  tableContainer: {
    display: 'flex',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#bfbfbf',
    marginBottom: 20,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableHeader: {
    backgroundColor: '#f6f6f6',
    fontWeight: 'bold',
  },
  tableCell: {
    padding: 5,
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#bfbfbf',
  },
  descriptionCell: { width: '50%' },
  quantityCell: { width: '10%', textAlign: 'center' },
  priceCell: { width: '20%', textAlign: 'right' },
  amountCell: { width: '20%', textAlign: 'right' },
  totals: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  totalLabel: {
    width: 100,
  },
  totalValue: {
    width: 100,
    textAlign: 'right',
  },
  bold: {
    fontWeight: 'bold',
  },
  notes: {
    marginTop: 30,
    fontSize: 10,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 10,
    color: 'gray',
  },
});

interface QuotePDFProps {
  quote: Quote;
  client: Client;
  businessInfo?: {
    name: string;
    logo?: string;
    address?: string;
    email?: string;
    phone?: string;
    taxId?: string;
  };
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
  }).format(amount);
};

const formatDate = (dateString: string) => {
  return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
};

const QuotePDF: React.FC<QuotePDFProps> = ({ quote, client, businessInfo }) => {
  // Default business info if not provided
  const business = businessInfo || {
    name: 'Votre Entreprise',
    address: 'Adresse de votre entreprise',
    email: 'contact@votreentreprise.com',
    phone: '+212 x xx xx xx xx',
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.bold}>{business.name}</Text>
            {business.logo && <Image src={business.logo} />}
          </View>
          <View>
            <Text style={styles.bold}>DEVIS</Text>
            <Text>N° {quote.number}</Text>
            <Text>Date: {formatDate(quote.date)}</Text>
            <Text>Valide jusqu'au: {formatDate(quote.validUntil)}</Text>
          </View>
        </View>

        <View style={styles.companyInfo}>
          <Text>De:</Text>
          <Text style={styles.bold}>{business.name}</Text>
          {business.address && <Text>{business.address}</Text>}
          {business.email && <Text>{business.email}</Text>}
          {business.phone && <Text>{business.phone}</Text>}
          {business.taxId && <Text>N° Fiscal: {business.taxId}</Text>}
        </View>

        <View style={styles.clientInfo}>
          <Text>À:</Text>
          <Text style={styles.bold}>{client.name}</Text>
          <Text>{client.address}</Text>
          <Text>{client.email}</Text>
          <Text>{client.phone}</Text>
          {/* Check if taxId exists on client, but don't require it */}
          {'taxId' in client && client.taxId && <Text>N° Fiscal: {client.taxId}</Text>}
        </View>

        <View style={styles.tableContainer}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <View style={[styles.tableCell, styles.descriptionCell]}>
              <Text>Description</Text>
            </View>
            <View style={[styles.tableCell, styles.quantityCell]}>
              <Text>Qté</Text>
            </View>
            <View style={[styles.tableCell, styles.priceCell]}>
              <Text>Prix unitaire</Text>
            </View>
            <View style={[styles.tableCell, styles.amountCell]}>
              <Text>Montant</Text>
            </View>
          </View>

          {quote.items.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <View style={[styles.tableCell, styles.descriptionCell]}>
                <Text>{item.description}</Text>
              </View>
              <View style={[styles.tableCell, styles.quantityCell]}>
                <Text>{item.quantity.toString()}</Text>
              </View>
              <View style={[styles.tableCell, styles.priceCell]}>
                <Text>{formatCurrency(item.unitPrice)}</Text>
              </View>
              <View style={[styles.tableCell, styles.amountCell]}>
                <Text>{formatCurrency(item.quantity * item.unitPrice)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total HT:</Text>
            <Text style={styles.totalValue}>{formatCurrency(quote.totalHT)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TVA (20%):</Text>
            <Text style={styles.totalValue}>{formatCurrency(quote.totalTTC - quote.totalHT)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, styles.bold]}>Total TTC:</Text>
            <Text style={[styles.totalValue, styles.bold]}>{formatCurrency(quote.totalTTC)}</Text>
          </View>
        </View>

        {quote.notes && (
          <View style={styles.notes}>
            <Text style={styles.bold}>Notes:</Text>
            <Text>{quote.notes}</Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text>{`Devis généré le ${format(new Date(), 'dd/MM/yyyy')}`}</Text>
        </View>
      </Page>
    </Document>
  );
};

export default QuotePDF;
