import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import numberingService, { formatNumberWithPattern } from '@/services/numberingService';
import { DocumentType, NumberingFormat, CreateNumberingFormatInput, UpdateNumberingFormatInput } from '@bizsecure/shared';

interface NumberingContextType {
  formats: NumberingFormat[];
  addFormat: (format: CreateNumberingFormatInput) => Promise<void>;
  updateFormat: (id: string, format: UpdateNumberingFormatInput) => Promise<void>;
  deleteFormat: (id: string) => Promise<void>;
  generateNumber: (docType: DocumentType) => Promise<string>;
  createDefaultFormats: (prefix: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  hasRequiredFormats: () => boolean;
  getFormatByType: (docType: DocumentType) => NumberingFormat | undefined;
}

const NumberingContext = createContext<NumberingContextType | undefined>(undefined);

const initialFormats: NumberingFormat[] = [
  {
    id: "1",
    docType: "Quote",
    year: new Date().getFullYear(),
    prefix: "DEVIS",
    startNumber: 1,
    currentNumber: 1,
    format: "{year}-{prefix}-{number:00000}",
    enterpriseId: "",
    createdAt: new Date(),
  },
  {
    id: "2",
    docType: "Invoice",
    year: new Date().getFullYear(),
    prefix: "FACT",
    startNumber: 1,
    currentNumber: 1,
    format: "{year}-{prefix}-{number:00000}",
    enterpriseId: "",
    createdAt: new Date(),
  }
];

export const NumberingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [formats, setFormats] = useState<NumberingFormat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchFormats = async () => {
      console.log("NumberingContext: Fetching formats");
      setIsLoading(true);
      setError(null);
      
      try {
        const formats = await numberingService.getAllFormats();
        console.log("NumberingContext: Fetched formats:", formats);
        
        if (formats && Array.isArray(formats) && formats.length > 0) {
          setFormats(formats);
        } else {
          console.log("NumberingContext: No formats found, creating default formats");
          // No formats found, create default ones
          await createDefaultFormats("DEFAULT");
        }
      } catch (error) {
        console.error("NumberingContext: Error fetching formats:", error);
        // On error, set some default formats to allow the app to work
        console.log("NumberingContext: Setting default formats due to error");
        setFormats(initialFormats);
        
        // Try to create them on the server as well
        try {
          await createDefaultFormats("DEFAULT");
        } catch (createError) {
          console.error("NumberingContext: Error creating default formats:", createError);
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
    const invoiceFormat = formats.find(f => f.docType === "Invoice");
    const quoteFormat = formats.find(f => f.docType === "Quote");
    return !!invoiceFormat && !!quoteFormat;
  };

  const getFormatByType = (docType: DocumentType): NumberingFormat | undefined => {
    console.log(`Looking for format with docType: ${docType}`);
    console.log(`Available formats:`, formats.map(f => f.docType));
    return formats.find(f => f.docType === docType);
  };

  const createDefaultFormats = async (businessPrefix: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    const prefix = businessPrefix.toUpperCase().substring(0, 3);
    
    try {
      const defaultFormats = [];
      
      const quoteFormat = await numberingService.createFormat({
        docType: "Quote",
        year: new Date().getFullYear(),
        prefix: `${prefix}-DEVIS`,
        startNumber: 1,
        format: "{year}-{prefix}-{number:00000}"
      });
      defaultFormats.push(quoteFormat);
      
      const invoiceFormat = await numberingService.createFormat({
        docType: "Invoice",
        year: new Date().getFullYear(),
        prefix: `${prefix}-FACT`,
        startNumber: 1,
        format: "{year}-{prefix}-{number:00000}"
      });
      defaultFormats.push(invoiceFormat);
      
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

  const addFormat = async (format: CreateNumberingFormatInput) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const newFormat = await numberingService.createFormat({
        docType: format.docType,
        year: format.year,
        prefix: format.prefix,
        startNumber: format.startNumber,
        format: format.format
      });
      
      setFormats(prev => [...prev, newFormat]);
      
      toast("Format ajouté", {
        description: "Le nouveau format de numérotation a été ajouté avec succès.",
      });
    } catch (err) {
      console.error("Error adding format:", err);
      setError("Impossible d'ajouter le format de numérotation");
      
      toast("Erreur", {
        description: "Impossible d'ajouter le format de numérotation. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormat = async (id: string, format: UpdateNumberingFormatInput) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const updatedFormat = await numberingService.updateFormat(id, format);
      
      setFormats(prev => 
        prev.map(item => 
          item.id === id 
            ? { ...item, ...updatedFormat } 
            : item
        )
      );
      
      toast("Format mis à jour", {
        description: "Le format de numérotation a été mis à jour avec succès.",
      });
    } catch (err) {
      console.error("Error updating format:", err);
      setError("Impossible de mettre à jour le format de numérotation");
      
      toast("Erreur", {
        description: "Impossible de mettre à jour le format de numérotation. Veuillez réessayer.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const deleteFormat = async (id: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      await numberingService.deleteFormat(id);
      
      setFormats(prev => prev.filter(item => item.id !== id));
      
      toast("Format supprimé", {
        description: "Le format de numérotation a été supprimé avec succès.",
      });
    } catch (err) {
      console.error("Error deleting format:", err);
      setError("Impossible de supprimer le format de numérotation");
      
      toast("Erreur", {
        description: "Impossible de supprimer le format de numérotation. Veuillez réessayer.",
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
      // Check if we have formats loaded
      if (formats.length === 0) {
        console.log("NumberingContext: No formats found, creating default formats before generating number");
        await createDefaultFormats("DEFAULT");
      }
      
      // Check again after potentially creating default formats
      const formatExists = formats.find(f => f.docType === docType);
      if (!formatExists) {
        console.error(`NumberingContext: No format found for document type: ${docType} after attempting to create defaults`);
        
        // Create a format just for this document type as a last resort
        const newFormat: CreateNumberingFormatInput = {
          docType: docType,
          year: new Date().getFullYear(),
          prefix: docType === "Invoice" ? "FACT" : "DEVIS",
          startNumber: 1,
          format: "{year}-{prefix}-{number:00000}"
        };
        
        try {
          const createdFormat = await numberingService.createFormat(newFormat);
          setFormats(prev => [...prev, createdFormat]);
          console.log(`NumberingContext: Created new format for ${docType}:`, createdFormat);
        } catch (error) {
          console.error(`NumberingContext: Failed to create format for ${docType}:`, error);
          // Continue anyway, we'll use a fallback number
        }
      }
      
      // Try to get a number from the API
      try {
        console.log(`NumberingContext: Calling generateNumber API for docType: ${docType}`);
        const response = await numberingService.generateNumber(docType);
        console.log(`NumberingContext: Got response:`, response);
        
        // Update the format's current number in state
        if (response && response.format) {
          setFormats(prev => 
            prev.map(item => 
              item.id === response.format.id 
                ? { ...item, currentNumber: response.format.currentNumber } 
                : item
            )
          );
        }
        
        return response.number;
      } catch (error) {
        console.error(`NumberingContext: API call failed for generateNumber(${docType}):`, error);
        
        // Fallback: Generate a number locally
        const timestamp = new Date().getTime().toString().slice(-5);
        const format = formats.find(f => f.docType === docType);
        const prefix = format?.prefix || (docType === "Invoice" ? "FACT" : "DEVIS");
        const year = new Date().getFullYear();
        
        const fallbackNumber = `${prefix}-${year}-${timestamp}`;
        console.log(`NumberingContext: Using fallback number: ${fallbackNumber}`);
        
        return fallbackNumber;
      }
    } catch (error) {
      console.error(`NumberingContext: Error in generateNumber for ${docType}:`, error);
      
      // Ultimate fallback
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
