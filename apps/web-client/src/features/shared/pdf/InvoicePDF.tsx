import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import { Invoice, InvoiceItem, Client, Enterprise } from '@/shared/types/shared';
import { renderSafeText, SafeText } from './utils/textUtils';

// Register font
Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/helvetica/v23/tvq6Rp-rAOoK-Obwan19DQ.ttf' },
    { src: 'https://fonts.gstatic.com/s/helvetica/v23/tvq6Rp-rAOoK-Obwan19DQ.ttf', fontWeight: 'bold' }
  ]
});

// Create styles
const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 12,
    paddingTop: 35,
    paddingBottom: 65,
    paddingHorizontal: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  companyInfo: {
    textAlign: 'left',
  },
  clientInfo: {
    textAlign: 'right',
  },
  title: {
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 30,
  },
  table: {
    display: 'table',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  tableRow: {
    margin: 'auto',
    flexDirection: 'row',
  },
  tableColHeader: {
    width: '20%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  tableCol: {
    width: '20%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  tableCellHeader: {
    margin: 4,
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'left'
  },
  tableCell: {
    margin: 4,
    fontSize: 10,
    textAlign: 'left'
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 10,
  },
  totalAmount: {
    fontSize: 14,
  },
  notesContainer: {
    marginTop: 20,
  },
  notesTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  notesText: {
    fontSize: 12,
  },
  footer: {
    position: 'absolute',
    fontSize: 12,
    bottom: 30,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: 'grey',
  },
});

interface InvoicePDFProps {
  invoice: Invoice;
  client?: Client | null;
  enterprise?: Enterprise | null;
}

const InvoicePDF: React.FC<InvoicePDFProps> = ({ invoice, client, enterprise }) => {
  // Ensure invoice items is an array
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  
  // Create safe objects with fallbacks
  const safeClient = client || {
    name: 'Client Inconnu',
    address: 'Adresse non disponible',
    city: 'N/A',
    postalCode: 'N/A',
    email: 'N/A',
    phone: 'N/A'
  };
  
  const safeEnterprise = enterprise || {
    name: 'Entreprise',
    address: 'Adresse non disponible',
    city: 'N/A',
    postalCode: 'N/A',
    email: 'N/A',
    phone: 'N/A'
  };
  
  return (
    <Document>
      <Page style={styles.page}>
        <View style={styles.header}>
          <View style={styles.companyInfo}>
            <SafeText>{safeEnterprise.name}</SafeText>
            <SafeText>{safeEnterprise.address}</SafeText>
            <SafeText>{safeEnterprise.city}, {safeEnterprise.postalCode}</SafeText>
            <SafeText>Email: {safeEnterprise.email}</SafeText>
            <SafeText>Phone: {safeEnterprise.phone}</SafeText>
          </View>
          <View style={styles.clientInfo}>
            <SafeText>Client: {safeClient.name}</SafeText>
            <SafeText>{safeClient.address}</SafeText>
            <SafeText>{safeClient.city}, {safeClient.postalCode}</SafeText>
            <SafeText>Email: {safeClient.email}</SafeText>
            <SafeText>Phone: {safeClient.phone}</SafeText>
          </View>
        </View>

        <Text style={styles.title}>Invoice #{invoice.number || 'N/A'}</Text>

        <View style={styles.table}>
          <View style={styles.tableRow}>
            <View style={styles.tableColHeader}>
              <Text style={styles.tableCellHeader}>Description</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.tableCellHeader}>Quantity</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.tableCellHeader}>Unit Price</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.tableCellHeader}>Tax Rate</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.tableCellHeader}>Total</Text>
            </View>
          </View>
          {items.map((item: InvoiceItem) => (
            <View style={styles.tableRow} key={item.id || Math.random().toString()}>
              <View style={styles.tableCol}>
                <Text style={styles.tableCell}>{item.description}</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableCell}>{item.quantity}</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableCell}>{item.unitPrice}</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableCell}>{item.taxRate}%</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={styles.tableCell}>{(item.quantity * item.unitPrice * (1 + item.taxRate / 100)).toFixed(2)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.totalContainer}>
          <Text style={styles.totalLabel}>Total:</Text>
          <Text style={styles.totalAmount}>{invoice.totalTTC?.toFixed(2)}</Text>
        </View>

        {invoice.notes && (
          <View style={styles.notesContainer}>
            <Text style={styles.notesTitle}>Notes:</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        <Text style={styles.footer}>
          {safeEnterprise.name} - Invoice {invoice.number}
        </Text>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
