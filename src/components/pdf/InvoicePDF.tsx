import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image, Font } from '@react-pdf/renderer';
import type { Invoice } from '@/services/invoiceService';

// Register fonts (optional)
// Font.register({
//   family: 'Roboto',
//   fonts: [
//     { src: 'path-to-regular-font.ttf', fontWeight: 'normal' },
//     { src: 'path-to-bold-font.ttf', fontWeight: 'bold' },
//   ],
// });

// Define styles
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  headerLeft: {
    width: '60%',
  },
  headerRight: {
    width: '40%',
    alignItems: 'flex-end',
  },
  logo: {
    width: 100,
    height: 50,
    marginBottom: 10,
  },
  companyName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  companyDetails: {
    fontSize: 10,
    color: '#666',
  },
  invoiceTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  invoiceDetails: {
    marginTop: 5,
    fontSize: 11,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    paddingBottom: 5,
    borderBottom: '1px solid #ddd',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  col: {
    marginBottom: 5,
  },
  label: {
    fontSize: 10,
    color: '#666',
  },
  value: {
    fontSize: 11,
  },
  table: {
    display: 'flex',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    minHeight: 24,
    alignItems: 'center',
  },
  tableHeader: {
    backgroundColor: '#f8f9fa',
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    minHeight: 30,
    fontWeight: 'bold',
    alignItems: 'center',
  },
  tableCol: {
    width: '18%',
    borderRightWidth: 1,
    borderRightColor: '#ddd',
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  tableColDescription: {
    width: '28%',
    borderRightWidth: 1,
    borderRightColor: '#ddd',
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    fontWeight: 'bold',
    fontSize: 10,
  },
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
    textAlign: 'right',
    paddingRight: 10,
  },
  totalValue: {
    width: 100,
    textAlign: 'right',
  },
  grandTotal: {
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 5,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: '#000',
  },
  notes: {
    marginTop: 30,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    fontSize: 10,
    color: '#666',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    fontSize: 9,
    color: '#666',
    textAlign: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
});

// Create a component that renders an invoice PDF
interface InvoicePDFProps {
  invoice: Invoice;
  client: any;
}

const InvoicePDF: React.FC<InvoicePDFProps> = ({ invoice, client }) => {
  // Helper function to format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Helper function to format dates
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {/* Company info would go here */}
            <Text style={styles.companyName}>Business Manager</Text>
            <Text style={styles.companyDetails}>123 Rue Commerce</Text>
            <Text style={styles.companyDetails}>Casablanca, Maroc</Text>
            <Text style={styles.companyDetails}>contact@businessmanager.ma</Text>
            <Text style={styles.companyDetails}>Tel: +212 522 123456</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.invoiceTitle}>Facture</Text>
            <Text style={styles.invoiceDetails}>N° {invoice.number}</Text>
            <Text style={styles.invoiceDetails}>Date: {formatDate(invoice.date)}</Text>
            <Text style={styles.invoiceDetails}>Échéance: {formatDate(invoice.dueDate)}</Text>
            <Text style={[styles.invoiceDetails, { marginTop: 10 }]}>
              Statut: {
                invoice.status === 'draft' ? 'Brouillon' :
                invoice.status === 'sent' ? 'Envoyée' :
                invoice.status === 'paid' ? 'Payée' :
                invoice.status === 'overdue' ? 'En retard' : 'Annulée'
              }
            </Text>
          </View>
        </View>

        {/* Client Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Client</Text>
          <Text style={styles.value}>{client?.name || 'Client non spécifié'}</Text>
          {client?.address && <Text style={styles.value}>{client.address}</Text>}
          {client?.email && <Text style={styles.value}>{client.email}</Text>}
          {client?.phone && <Text style={styles.value}>{client.phone}</Text>}
        </View>

        {/* Items Table */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Articles</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <View style={styles.tableColDescription}>
                <Text style={styles.tableHeaderCell}>Description</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableHeaderCell}>Quantité</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableHeaderCell}>Prix unitaire</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableHeaderCell}>TVA (%)</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableHeaderCell}>Total</Text>
              </View>
            </View>

            {invoice.items.map((item) => {
              const lineTotal = item.quantity * item.unitPrice;
              const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
              
              return (
                <View style={styles.tableRow} key={item.id}>
                  <View style={styles.tableColDescription}>
                    <Text>{item.description}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text>{item.quantity}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text>{formatCurrency(item.unitPrice)}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text>{item.taxRate}%</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text>{formatCurrency(lineTotalTTC)}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Totals Section */}
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total HT:</Text>
              <Text style={styles.totalValue}>{formatCurrency(invoice.totalHT)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TVA:</Text>
              <Text style={styles.totalValue}>{formatCurrency(invoice.totalTTC - invoice.totalHT)}</Text>
            </View>
            <View style={[styles.totalRow, styles.grandTotal]}>
              <Text style={styles.totalLabel}>Total TTC:</Text>
              <Text style={styles.totalValue}>{formatCurrency(invoice.totalTTC)}</Text>
            </View>
          </View>
        </View>

        {/* Notes Section */}
        {invoice.notes && (
          <View style={styles.notes}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text>{invoice.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Business Manager - SARL au capital de 100 000 MAD - RC: 123456 - IF: 12345678 - ICE: 001234567890123</Text>
          <Text>Cette facture est générée automatiquement et valide sans signature.</Text>
        </View>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
