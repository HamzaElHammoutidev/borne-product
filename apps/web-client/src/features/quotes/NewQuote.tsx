import React from 'react';
import QuoteFormEnhanced from './QuoteFormEnhanced';

/**
 * NewQuote Page
 * Wrapper for the enhanced quote creation form
 * Note: DashboardLayout is provided by the route wrapper
 */
const NewQuote = () => {
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Nouveau devis</h1>
        <p className="text-muted-foreground">
          Créez un nouveau devis pour vos clients
        </p>
      </div>

      <QuoteFormEnhanced />
    </div>
  );
};

export default NewQuote;
