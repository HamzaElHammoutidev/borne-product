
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
    
    // Create the PDF document using React.createElement instead of JSX
    // to avoid TypeScript issues with JSX in .ts files
    const Document = require('@react-pdf/renderer').Document;
    const pdfDocument = React.createElement(
      Document,
      {},
      React.createElement(QuotePDF, {
        quote: quoteWithClient,
        enterprise: enterprise
      })
    );
    
    const pdfBlob = await pdf(pdfDocument).toBlob();
    
    saveAs(pdfBlob, `Devis_${quote.number}.pdf`);
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};
