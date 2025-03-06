import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Invoice } from '@/context/InvoiceContext';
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
  descriptionCell: { width: '40%' },
  quantityCell: { width: '10%', textAlign: 'center' },
  priceCell: { width: '15%', textAlign: 'right' },
  taxCell: { width: '15%', textAlign: 'right' },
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

interface InvoicePDFProps {
  invoice: Invoice;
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

const InvoicePDF: React.FC<InvoicePDFProps> = ({ invoice, client, businessInfo }) => {
  // Default business info if not provided
  const business = businessInfo || {
    name: 'Business Manager',
    address: '123 Rue Commerce, Casablanca, Maroc',
    email: 'contact@businessmanager.ma',
    phone: '+212 522 123456',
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
            <Text style={styles.bold}>FACTURE</Text>
            <Text>N° {invoice.number}</Text>
            <Text>Date: {formatDate(invoice.date)}</Text>
            <Text>Échéance: {formatDate(invoice.dueDate)}</Text>
            <Text>Statut: {getStatusInFrench(invoice.status)}</Text>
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
          <Text style={styles.bold}>{client?.name || 'Client non spécifié'}</Text>
          {client?.address && <Text>{client.address}</Text>}
          {client?.email && <Text>{client.email}</Text>}
          {client?.phone && <Text>{client.phone}</Text>}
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
            <View style={[styles.tableCell, styles.taxCell]}>
              <Text>TVA (%)</Text>
            </View>
            <View style={[styles.tableCell, styles.amountCell]}>
              <Text>Montant</Text>
            </View>
          </View>

          {invoice.items.map((item, index) => {
            const lineTotal = item.quantity * item.unitPrice;
            const lineTotalTTC = lineTotal * (1 + item.taxRate / 100);
            
            return (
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
                <View style={[styles.tableCell, styles.taxCell]}>
                  <Text>{item.taxRate.toString()}%</Text>
                </View>
                <View style={[styles.tableCell, styles.amountCell]}>
                  <Text>{formatCurrency(lineTotalTTC)}</Text>
                </View>
              </View>
            );
          })}
        </View>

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
            <Text style={[styles.totalLabel, styles.bold]}>Total TTC:</Text>
            <Text style={[styles.totalValue, styles.bold]}>{formatCurrency(invoice.totalTTC)}</Text>
          </View>
        </View>

        {invoice.notes && (
          <View style={styles.notes}>
            <Text style={styles.bold}>Notes:</Text>
            <Text>{invoice.notes}</Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text>{`Facture générée le ${format(new Date(), 'dd/MM/yyyy')}`}</Text>
        </View>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
