
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import QuotePDF from '@/components/pdf/QuotePDF';
import React from 'react';

export const generateQuotePDF = async ({
  quote,
  client,
  enterprise
}) => {
  try {
    const pdfBlob = await pdf(
      React.createElement(QuotePDF, {
        quote: {
          ...quote,
          client
        },
        enterprise
      })
    ).toBlob();
    
    saveAs(pdfBlob, `Devis_${quote.number}.pdf`);
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};
