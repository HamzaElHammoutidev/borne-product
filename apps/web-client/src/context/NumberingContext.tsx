import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import numberingService, { formatNumberWithPattern } from '@/services/numberingService';
import type { NumberingSequence, DocumentType } from '../../../../packages/shared-types/shared/types/numbering';
import userDataService from '@/services/userDataService';

type CreateNumberingSequenceInput = Omit<NumberingSequence, 'id' | 'createdAt' | 'updatedAt'>;
type UpdateNumberingSequenceInput = Partial<Omit<NumberingSequence, 'id' | 'createdAt' | 'updatedAt'>>;

interface NumberingContextType {
  formats: NumberingSequence[];
  addFormat: (format: CreateNumberingSequenceInput) => Promise<void>;
  updateFormat: (id: string, format: UpdateNumberingSequenceInput) => Promise<void>;
  deleteFormat: (id: string) => Promise<void>;
  generateNumber: (docType: DocumentType, prefix?: string) => Promise<string>;
  createDefaultFormats: (prefix: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  hasRequiredFormats: () => boolean;
  getFormatByType: (docType: DocumentType) => NumberingSequence | undefined;
}

const NumberingContext = createContext<NumberingContextType | undefined>(undefined);

export const NumberingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [formats, setFormats] = useState<NumberingSequence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentBusinessId, setCurrentBusinessId] = useState<string | null>(null);
  
  const fetchFormats = React.useCallback(async () => {
    console.log("NumberingContext: Fetching sequences from API");
    setIsLoading(true);
    setError(null);
    
    // Check if user has a valid business ID
    const businessId = userDataService.getEnterpriseId();
    const userRole = userDataService.getUserRole();
    
    // Update current business ID
    setCurrentBusinessId(businessId || null);
    
    // Skip for invalid or default business IDs
    if (!businessId || businessId === 'default-enterprise') {
      console.warn("NumberingContext: Invalid or missing business ID, skipping sequence fetch");
      
      if (userRole === 'superadmin') {
        setError('Please select a specific business to manage numbering sequences.');
      } else {
        setError('No valid business context found. Please contact support.');
      }
      
      setFormats([]); // Clear formats when no valid business
      setIsLoading(false);
      return;
    }
    
    try {
      const sequences = await numberingService.getAllSequences(businessId);
      console.log("NumberingContext: Fetched sequences from backend:", sequences);
      
      if (sequences && Array.isArray(sequences) && sequences.length > 0) {
        setFormats(sequences);
        setError(null); // Clear any previous errors
      } else {
        console.log("NumberingContext: No sequences found in backend");
        setFormats([]); // Clear formats if no sequences
      }
    } catch (error) {
      console.error("NumberingContext: Error fetching sequences from backend:", error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch numbering sequences';
      setError(errorMessage);
      
      // Only show toast for unexpected errors, not for missing business context
      if (!errorMessage.includes('select a specific business')) {
        toast.error("Unable to load numbering sequences", {
          description: "Sequences will be created automatically when needed."
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // Initial fetch on mount
  useEffect(() => {
    fetchFormats();
  }, [fetchFormats]);
  
  // Listen for enterprise changes (from SuperAdminContext)
  useEffect(() => {
    const handleEnterpriseChange = (event: CustomEvent) => {
      const newEnterpriseId = event.detail?.enterpriseId;
      console.log('NumberingContext: Enterprise changed event received:', newEnterpriseId);
      
      // Only refetch if the business ID actually changed
      if (newEnterpriseId && newEnterpriseId !== currentBusinessId) {
        console.log('NumberingContext: Business ID changed, refetching sequences...');
        fetchFormats();
      }
    };
    
    window.addEventListener('enterpriseChanged', handleEnterpriseChange as EventListener);
    
    return () => {
      window.removeEventListener('enterpriseChanged', handleEnterpriseChange as EventListener);
    };
  }, [currentBusinessId, fetchFormats]);
  
  useEffect(() => {
    localStorage.setItem('numberingFormats', JSON.stringify(formats));
  }, [formats]);

  const hasRequiredFormats = () => {
    const invoiceSequence = formats.find(f => f.sequenceType === "INVOICE");
    const quoteSequence = formats.find(f => f.sequenceType === "QUOTE");
    return !!invoiceSequence && !!quoteSequence;
  };

  const getFormatByType = (docType: DocumentType): NumberingSequence | undefined => {
    console.log(`Looking for sequence with docType: ${docType}`);
    console.log(`Available sequences:`, formats.map(f => f.sequenceType));
    return formats.find(f => f.sequenceType === docType.toUpperCase());
  };

  const createDefaultFormats = async (businessPrefix: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    const prefix = businessPrefix.toUpperCase().substring(0, 3);
    
    try {
      const defaultFormats = [];
      
      const quoteSequence = await numberingService.createSequence({
        sequenceType: "QUOTE",
        prefix: `${prefix}-DEVIS`,
        currentNumber: 1,
        suffix: "",
        formatPattern: "{prefix}{number:05d}{suffix}"
      });
      defaultFormats.push(quoteSequence);
      
      const invoiceSequence = await numberingService.createSequence({
        sequenceType: "INVOICE",
        prefix: `${prefix}-FACT`,
        currentNumber: 1,
        suffix: "",
        formatPattern: "{prefix}{number:05d}{suffix}"
      });
      defaultFormats.push(invoiceSequence);
      
      setFormats(defaultFormats);
      
      toast("Formats de numérotation créés", {
        description: "Les formats de numérotation par défaut ont été créés."
      });
    } catch (err) {
      console.error("Error creating default formats:", err);
      setError("Impossible de créer les formats de numérotation par défaut");
      
      toast("Erreur", {
        description: "Impossible de créer les formats de numérotation."
      });
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const addFormat = async (format: CreateNumberingSequenceInput) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const newSequence = await numberingService.createSequence({
        sequenceType: format.sequenceType,
        prefix: format.prefix,
        currentNumber: format.currentNumber,
        suffix: format.suffix,
        formatPattern: format.formatPattern
      });
      
      setFormats(prev => [...prev, newSequence]);
      
      toast("Séquence ajoutée", {
        description: "La nouvelle séquence de numérotation a été ajoutée avec succès.",
      });
    } catch (err) {
      console.error("Error adding sequence:", err);
      setError("Impossible d'ajouter la séquence de numérotation");
      
      toast("Erreur", {
        description: "Impossible d'ajouter la séquence de numérotation. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormat = async (id: string, format: UpdateNumberingSequenceInput) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const updatedSequence = await numberingService.updateSequence(id, format);
      
      setFormats(prev => 
        prev.map(item => 
          item.id === id 
            ? { ...item, ...updatedSequence } 
            : item
        )
      );
      
      toast("Séquence mise à jour", {
        description: "La séquence de numérotation a été mise à jour avec succès.",
      });
    } catch (err) {
      console.error("Error updating sequence:", err);
      setError("Impossible de mettre à jour la séquence de numérotation");
      
      toast("Erreur", {
        description: "Impossible de mettre à jour la séquence de numérotation. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteFormat = async (id: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      await numberingService.deleteSequence(id);
      
      setFormats(prev => prev.filter(item => item.id !== id));
      
      toast("Séquence supprimée", {
        description: "La séquence de numérotation a été supprimée avec succès.",
      });
    } catch (err) {
      console.error("Error deleting sequence:", err);
      setError("Impossible de supprimer la séquence de numérotation");
      
      toast("Erreur", {
        description: "Impossible de supprimer la séquence de numérotation. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateNumber = async (docType: DocumentType, prefix?: string): Promise<string> => {
    console.log(`NumberingContext: Generating number for document type: ${docType}, prefix: ${prefix || 'default'}`);
    setIsLoading(true);
    setError(null);
    
    try {
      // Get the business ID for the API call
      const businessId = userDataService.getEnterpriseId();
      
      // Call the API to generate the number
      // The service will automatically handle sequence initialization if needed
      console.log(`NumberingContext: Calling backend API to generate number for ${docType} with prefix: ${prefix || 'default'}`);
      const generatedNumber = await numberingService.generateNumber(docType, prefix);
      console.log(`NumberingContext: Generated number from backend:`, generatedNumber);
      
      // Refresh sequences to get updated current number
      try {
        const updatedSequences = await numberingService.getAllSequences(businessId || undefined);
        setFormats(updatedSequences);
      } catch (refreshError) {
        console.warn('Failed to refresh sequences after generation:', refreshError);
        // Non-fatal, continue with the generated number
      }
      
      toast.success("Number generated", {
        description: `Document number: ${generatedNumber}`
      });
      
      return generatedNumber;
    } catch (error) {
      console.error(`NumberingContext: Error generating number for ${docType}:`, error);
      setError(error instanceof Error ? error.message : 'Failed to generate number');
      
      toast.error("Failed to generate number", {
        description: error instanceof Error ? error.message : 'Please try again or contact support.'
      });
      
      // Re-throw the error so the caller can handle it
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <NumberingContext.Provider 
      value={{ 
        formats, 
        addFormat, 
        updateFormat, 
        deleteFormat, 
        generateNumber,
        createDefaultFormats,
        isLoading,
        error,
        hasRequiredFormats,
        getFormatByType
      }}
    >
      {children}
    </NumberingContext.Provider>
  );
};

export const useNumbering = () => {
  const context = useContext(NumberingContext);
  
  if (context === undefined) {
    throw new Error('useNumbering must be used within a NumberingProvider');
  }
  
  return context;
};
