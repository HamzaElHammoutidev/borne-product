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
    fontSize: 8,
    bottom: 30,
    left: 35,
    right: 35,
    textAlign: 'center',
    color: 'grey',
  },
  moroccoCompliance: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#f0f9ff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderStyle: 'solid',
  },
  complianceTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#1e40af',
  },
  complianceRow: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  complianceLabel: {
    fontSize: 9,
    width: '30%',
    color: '#64748b',
  },
  complianceValue: {
    fontSize: 9,
    fontFamily: 'Courier',
    fontWeight: 'bold',
  },
  vatBreakdownTable: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'solid',
  },
  vatBreakdownHeader: {
    backgroundColor: '#f8fafc',
    flexDirection: 'row',
    padding: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
  },
  vatBreakdownRow: {
    flexDirection: 'row',
    padding: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e2e8f0',
  },
  vatBreakdownCell: {
    fontSize: 8,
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
            {(invoice as any).ice && <SafeText>ICE: {(invoice as any).ice}</SafeText>}
            {(invoice as any).ifNumber && <SafeText>IF: {(invoice as any).ifNumber}</SafeText>}
            {(invoice as any).rc && <SafeText>RC: {(invoice as any).rc}</SafeText>}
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

        {/* VAT Breakdown (Morocco Compliance) */}
        {(invoice as any).vatBreakdown && Object.keys((invoice as any).vatBreakdown).length > 0 && (
          <View style={styles.moroccoCompliance}>
            <Text style={styles.complianceTitle}>Détail TVA / VAT Breakdown (Morocco)</Text>
            <View style={styles.vatBreakdownTable}>
              <View style={[styles.vatBreakdownHeader, styles.vatBreakdownRow]}>
                <Text style={[styles.vatBreakdownCell, { width: '40%' }]}>Taux / Rate</Text>
                <Text style={[styles.vatBreakdownCell, { width: '30%', textAlign: 'right' }]}>Base HT</Text>
                <Text style={[styles.vatBreakdownCell, { width: '30%', textAlign: 'right' }]}>TVA</Text>
              </View>
              {Object.entries((invoice as any).vatBreakdown).map(([rate, data]: [string, any]) => {
                const ratePercent = rate.replace('rate_', '');
                const vatAmount = typeof data === 'number' ? data : data?.amount || 0;
                const baseAmount = typeof data === 'number' 
                  ? vatAmount / (parseFloat(ratePercent) / 100)
                  : data?.base || 0;
                
                return (
                  <View style={styles.vatBreakdownRow} key={rate}>
                    <Text style={[styles.vatBreakdownCell, { width: '40%' }]}>{ratePercent}%</Text>
                    <Text style={[styles.vatBreakdownCell, { width: '30%', textAlign: 'right' }]}>
                      {baseAmount.toFixed(2)} MAD
                    </Text>
                    <Text style={[styles.vatBreakdownCell, { width: '30%', textAlign: 'right' }]}>
                      {vatAmount.toFixed(2)} MAD
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={{ fontSize: 7, marginTop: 5, color: '#64748b' }}>
              Taux TVA Maroc: 20% (standard), 14%, 10%, 7% (réduits), 0% (exonéré)
            </Text>
          </View>
        )}

        {/* Morocco Business Identifiers */}
        {((invoice as any).ice || (invoice as any).ifNumber || (invoice as any).rc) && (
          <View style={styles.moroccoCompliance}>
            <Text style={styles.complianceTitle}>Conformité Morocco / Morocco Compliance</Text>
            {(invoice as any).ice && (
              <View style={styles.complianceRow}>
                <Text style={styles.complianceLabel}>ICE (15 chiffres):</Text>
                <Text style={styles.complianceValue}>{(invoice as any).ice}</Text>
              </View>
            )}
            {(invoice as any).ifNumber && (
              <View style={styles.complianceRow}>
                <Text style={styles.complianceLabel}>IF (8 chiffres):</Text>
                <Text style={styles.complianceValue}>{(invoice as any).ifNumber}</Text>
              </View>
            )}
            {(invoice as any).rc && (
              <View style={styles.complianceRow}>
                <Text style={styles.complianceLabel}>RC:</Text>
                <Text style={styles.complianceValue}>{(invoice as any).rc}</Text>
              </View>
            )}
          </View>
        )}

        {invoice.notes && (
          <View style={styles.notesContainer}>
            <Text style={styles.notesTitle}>Notes:</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        <Text style={styles.footer}>
          {safeEnterprise.name} - Facture {invoice.number} - Conforme aux normes fiscales marocaines{'\n'}
          TVA applicable selon la législation en vigueur au Maroc (Loi 30-85 relative à la TVA){'\n'}
          Cette facture est valable sans signature conformément à la réglementation marocaine
        </Text>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
