import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import numberingService, { formatNumberWithPattern } from '@/services/numberingService';
// Define types locally for now to avoid import issues
type DocumentType = 'Quote' | 'Invoice';

interface NumberingSequence {
  id: string;
  businessId: string;
  sequenceType: 'QUOTE' | 'INVOICE';
  prefix: string;
  currentNumber: number;
  suffix: string;
  formatPattern: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

type CreateNumberingSequenceInput = Omit<NumberingSequence, 'id' | 'createdAt' | 'updatedAt'>;
type UpdateNumberingSequenceInput = Partial<Omit<NumberingSequence, 'id' | 'createdAt' | 'updatedAt'>>;

interface NumberingContextType {
  formats: NumberingSequence[];
  addFormat: (format: CreateNumberingSequenceInput) => Promise<void>;
  updateFormat: (id: string, format: UpdateNumberingSequenceInput) => Promise<void>;
  deleteFormat: (id: string) => Promise<void>;
  generateNumber: (docType: DocumentType) => Promise<string>;
  createDefaultFormats: (prefix: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  hasRequiredFormats: () => boolean;
  getFormatByType: (docType: DocumentType) => NumberingSequence | undefined;
}

const NumberingContext = createContext<NumberingContextType | undefined>(undefined);

const initialFormats: NumberingSequence[] = [
  {
    id: "1",
    businessId: "",
    sequenceType: "QUOTE",
    prefix: "DEVIS",
    currentNumber: 1,
    suffix: "",
    formatPattern: "{prefix}{number:05d}{suffix}",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "2",
    businessId: "",
    sequenceType: "INVOICE",
    prefix: "FACT",
    currentNumber: 1,
    suffix: "",
    formatPattern: "{prefix}{number:05d}{suffix}",
    createdAt: new Date(),
    updatedAt: new Date(),
  }
];

export const NumberingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [formats, setFormats] = useState<NumberingSequence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchFormats = async () => {
      console.log("NumberingContext: Fetching formats");
      setIsLoading(true);
      setError(null);
      
      try {
        const sequences = await numberingService.getAllSequences();
        console.log("NumberingContext: Fetched sequences:", sequences);
        
        if (sequences && Array.isArray(sequences) && sequences.length > 0) {
          setFormats(sequences);
        } else {
          console.log("NumberingContext: No sequences found, creating default sequences");
          await createDefaultFormats("DEFAULT");
        }
      } catch (error) {
        console.error("NumberingContext: Error fetching sequences:", error);
        console.log("NumberingContext: Setting default formats due to error");
        setFormats(initialFormats);
        
        try {
          await createDefaultFormats("DEFAULT");
        } catch (createError) {
          console.error("NumberingContext: Error creating default sequences:", createError);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchFormats();
  }, []);
  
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
        description: "Impossible de créer les formats de numérotation. Utilisation des formats par défaut."
      });
      
      setFormats(initialFormats);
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

  const generateNumber = async (docType: DocumentType): Promise<string> => {
    console.log(`NumberingContext: Generating number for document type: ${docType}`);
    setIsLoading(true);
    setError(null);
    
    try {
      if (formats.length === 0) {
        console.log("NumberingContext: No formats found, creating default formats before generating number");
        await createDefaultFormats("DEFAULT");
      }
      
      const sequenceExists = formats.find(f => f.sequenceType === docType.toUpperCase());
      if (!sequenceExists) {
        console.error(`NumberingContext: No sequence found for document type: ${docType} after attempting to create defaults`);
        
        const newSequence = {
          sequenceType: docType.toUpperCase(),
          prefix: docType === "Invoice" ? "FACT" : "DEVIS",
          currentNumber: 1,
          suffix: "",
          formatPattern: "{prefix}{number:05d}{suffix}"
        };
        
        try {
          const createdSequence = await numberingService.createSequence(newSequence);
          setFormats(prev => [...prev, createdSequence]);
          console.log(`NumberingContext: Created new sequence for ${docType}:`, createdSequence);
        } catch (error) {
          console.error(`NumberingContext: Failed to create sequence for ${docType}:`, error);
        }
      }
      
      try {
        console.log(`NumberingContext: Calling generateNumber API for docType: ${docType}`);
        const response = await numberingService.generateNumber(docType);
        console.log(`NumberingContext: Got response:`, response);
        
        if (response && typeof response === 'object' && 'nextNumber' in (response as any)) {
          const responseObj = response as any;
          setFormats(prev => 
            prev.map(item => 
              item.sequenceType === responseObj.sequenceType 
                ? { ...item, currentNumber: responseObj.nextNumber } 
                : item
            )
          );
        }
        
        return typeof response === 'string' ? response : (response && typeof response === 'object' && response !== null ? (response as any).generatedNumber : response) || response;
      } catch (error) {
        console.error(`NumberingContext: API call failed for generateNumber(${docType}):`, error);
        
        const timestamp = new Date().getTime().toString().slice(-5);
        const sequence = formats.find(f => f.sequenceType === docType.toUpperCase());
        const prefix = sequence?.prefix || (docType === "Invoice" ? "FACT" : "DEVIS");
        const year = new Date().getFullYear();
        
        const fallbackNumber = `${prefix}-${year}-${timestamp}`;
        console.log(`NumberingContext: Using fallback number: ${fallbackNumber}`);
        
        return fallbackNumber;
      }
    } catch (error) {
      console.error(`NumberingContext: Error in generateNumber for ${docType}:`, error);
      
      const timestamp = new Date().getTime();
      const fallbackNumber = `${docType}-${timestamp}`;
      return fallbackNumber;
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
