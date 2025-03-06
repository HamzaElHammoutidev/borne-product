
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import QuotePDF from '@/components/pdf/QuotePDF';
import React from 'react';

interface GenerateQuotePDFProps {
  quote: any;
  client: any;
  enterprise: any;
}

export const generateQuotePDF = async ({ quote, client, enterprise }: GenerateQuotePDFProps) => {
  try {
    // Prepare quote data with client included
    const quoteWithClient = {
      ...quote,
      client
    };
    
    // Create the PDF document
    const pdfBlob = await pdf(
      <QuotePDF 
        quote={quoteWithClient}
        enterprise={enterprise}
      />
    ).toBlob();
    
    saveAs(pdfBlob, `Devis_${quote.number}.pdf`);
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};
