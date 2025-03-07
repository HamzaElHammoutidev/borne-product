import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Invoice } from '@/context/InvoiceContext';
import { Client } from '@/services/clientService';
import { Enterprise } from '@/services/enterpriseService';
import { RoleBasedAccess } from '@/components/RoleBasedAccess';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  logo: {
    maxWidth: 150,
    maxHeight: 80,
    marginBottom: 10,
  },
  companyInfo: {
    marginBottom: 30,
    width: '50%',
  },
  clientInfo: {
    marginBottom: 30,
    width: '50%',
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  infoColumn: {
    width: '50%',
  },
  invoiceInfo: {
    marginBottom: 20,
    padding: 10,
    backgroundColor: '#f6f6f6',
    borderRadius: 4,
  },
  invoiceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  invoiceNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  tableContainer: {
    display: 'flex',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#bfbfbf',
    marginBottom: 20,
    borderRadius: 4,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#bfbfbf',
    borderBottomStyle: 'solid',
    minHeight: 24,
    alignItems: 'center',
  },
  tableRowLast: {
    flexDirection: 'row',
    minHeight: 24,
    alignItems: 'center',
  },
  tableHeader: {
    backgroundColor: '#f6f6f6',
    fontWeight: 'bold',
    minHeight: 30,
  },
  tableCell: {
    padding: 8,
  },
  descriptionCell: { 
    width: '40%',
    borderRightWidth: 1,
    borderRightColor: '#bfbfbf',
    borderRightStyle: 'solid',
  },
  quantityCell: { 
    width: '10%', 
    textAlign: 'center',
    borderRightWidth: 1,
    borderRightColor: '#bfbfbf',
    borderRightStyle: 'solid',
  },
  priceCell: { 
    width: '15%', 
    textAlign: 'right',
    borderRightWidth: 1,
    borderRightColor: '#bfbfbf',
    borderRightStyle: 'solid',
  },
  taxCell: { 
    width: '15%', 
    textAlign: 'right',
    borderRightWidth: 1,
    borderRightColor: '#bfbfbf',
    borderRightStyle: 'solid',
  },
  amountCell: { 
    width: '20%', 
    textAlign: 'right' 
  },
  totals: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  totalLabel: {
    width: 120,
    textAlign: 'right',
    paddingRight: 10,
  },
  totalValue: {
    width: 120,
    textAlign: 'right',
    fontWeight: 'normal',
  },
  totalTTC: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  bold: {
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  notes: {
    marginTop: 30,
    fontSize: 9,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 4,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    fontSize: 8,
    color: 'gray',
    borderTopWidth: 1,
    borderTopColor: '#eaeaea',
    borderTopStyle: 'solid',
    paddingTop: 10,
  },
});

interface InvoicePDFProps {
  invoice: Invoice;
  client: Client;
  enterprise: Enterprise | null;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    minimumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (dateString: string) => {
  return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
};

const getStatusInFrench = (status: string): string => {
  switch(status) {
    case 'draft': return 'Brouillon';
    case 'sent': return 'Envoyée';
    case 'paid': return 'Payée';
    case 'overdue': return 'En retard';
    case 'cancelled': return 'Annulée';
    case 'archived': return 'Archivée';
    default: return status;
  }
};

const InvoicePDF: React.FC<InvoicePDFProps> = ({ invoice, client, enterprise }) => {
  // Use enterprise data if available, otherwise use fallback values
  const business = {
    name: enterprise?.name || 'Business Manager',
    address: enterprise?.address || '123 Rue Commerce, Casablanca, Maroc',
    email: enterprise?.email || 'contact@businessmanager.ma',
    phone: enterprise?.phone || '+212 522 123456',
    taxId: enterprise?.taxId || '',
    ice: enterprise?.ice || '',
    rc: enterprise?.rc || '',
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header with logo and invoice title */}
        <View style={styles.header}>
          <View>
            <Text style={styles.bold}>{business.name}</Text>
            {enterprise?.logo && <Image src={enterprise.logo} style={styles.logo} />}
          </View>
          <View style={styles.invoiceInfo}>
            <Text style={styles.invoiceTitle}>FACTURE</Text>
            <Text style={styles.invoiceNumber}>N° {invoice.number}</Text>
            <Text>Date: {formatDate(invoice.date)}</Text>
            <Text>Échéance: {formatDate(invoice.dueDate)}</Text>
            <Text>Statut: {getStatusInFrench(invoice.status)}</Text>
          </View>
        </View>

        {/* Company and client information */}
        <View style={styles.infoRow}>
          <View style={styles.infoColumn}>
            <Text style={styles.sectionTitle}>Émetteur</Text>
            <Text style={styles.bold}>{business.name}</Text>
            {business.address && <Text>{business.address}</Text>}
            {business.email && <Text>{business.email}</Text>}
            {business.phone && <Text>{business.phone}</Text>}
            {business.taxId && <Text>N° Fiscal: {business.taxId}</Text>}
            {business.ice && <Text>ICE: {business.ice}</Text>}
            {business.rc && <Text>RC: {business.rc}</Text>}
          </View>

          <View style={styles.infoColumn}>
            <Text style={styles.sectionTitle}>Client</Text>
            <Text style={styles.bold}>{client?.name || 'Client non spécifié'}</Text>
            {client?.address && <Text>{client.address}</Text>}
            {client?.email && <Text>{client.email}</Text>}
            {client?.phone && <Text>{client.phone}</Text>}
            {client?.ice && <Text>ICE: {client.ice}</Text>}
            {client?.rc && <Text>RC: {client.rc}</Text>}
          </View>
        </View>

        {/* Items table */}
        <Text style={styles.sectionTitle}>Détails des prestations</Text>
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
            <View style={[styles.tableCell, styles.taxCell]}>
              <Text>TVA (%)</Text>
            </View>
            <View style={[styles.tableCell, styles.amountCell]}>
              <Text>Montant TTC</Text>
            </View>
          </View>

          {invoice.items.map((item, index) => {
            const lineTotal = item.quantity * item.unitPrice;
            const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
            const isLastRow = index === invoice.items.length - 1;
            
            return (
              <View key={index} style={isLastRow ? styles.tableRowLast : styles.tableRow}>
                <View style={[styles.tableCell, styles.descriptionCell]}>
                  <Text>{item.description}</Text>
                </View>
                <View style={[styles.tableCell, styles.quantityCell]}>
                  <Text>{item.quantity}</Text>
                </View>
                <View style={[styles.tableCell, styles.priceCell]}>
                  <Text>{formatCurrency(item.unitPrice)}</Text>
                </View>
                <View style={[styles.tableCell, styles.taxCell]}>
                  <Text>{item.taxRate}%</Text>
                </View>
                <View style={[styles.tableCell, styles.amountCell]}>
                  <Text>{formatCurrency(lineTotalTTC)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Totals */}
        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total HT:</Text>
            <Text style={styles.totalValue}>{formatCurrency(invoice.totalHT)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TVA:</Text>
            <Text style={styles.totalValue}>{formatCurrency(invoice.totalTTC - invoice.totalHT)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, styles.totalTTC]}>Total TTC:</Text>
            <Text style={[styles.totalValue, styles.totalTTC]}>{formatCurrency(invoice.totalTTC)}</Text>
          </View>
        </View>

        {/* Payment information if paid */}
        {invoice.status === 'paid' && (
          <View style={styles.invoiceInfo}>
            <Text style={styles.sectionTitle}>Informations de paiement</Text>
            {invoice.paymentDate && (
              <Text>Date de paiement: {formatDate(invoice.paymentDate)}</Text>
            )}
            {invoice.paymentMethod && (
              <Text>Méthode de paiement: {invoice.paymentMethod}</Text>
            )}
          </View>
        )}

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.notes}>
            <Text style={styles.bold}>Notes:</Text>
            <Text>{invoice.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>{business.name} - {business.address}</Text>
          {business.ice && <Text>ICE: {business.ice} {business.rc ? `- RC: ${business.rc}` : ''}</Text>}
          <Text>{`Facture générée le ${format(new Date(), 'dd/MM/yyyy')}`}</Text>
        </View>
      </Page>
    </Document>
  );
};

export default InvoicePDF;

