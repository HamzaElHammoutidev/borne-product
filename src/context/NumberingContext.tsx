
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import numberingService, { formatNumberWithPattern } from '@/services/numberingService';

export type DocumentType = "Quote" | "Invoice";

export interface NumberingFormat {
  id: string;
  docType: DocumentType;
  year: number;
  prefix: string;
  startNumber: number;
  currentNumber: number;
  format: string;
}

interface NumberingContextType {
  formats: NumberingFormat[];
  addFormat: (format: Omit<NumberingFormat, 'id' | 'currentNumber'>) => Promise<void>;
  updateFormat: (id: string, format: Partial<Omit<NumberingFormat, 'id'>>) => Promise<void>;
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
  },
  {
    id: "2",
    docType: "Invoice",
    year: new Date().getFullYear(),
    prefix: "FACT",
    startNumber: 1,
    currentNumber: 1,
    format: "{year}-{prefix}-{number:00000}",
  },
];

export const NumberingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [formats, setFormats] = useState<NumberingFormat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchFormats = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const apiFormats = await numberingService.getAllFormats();
        if (apiFormats && apiFormats.length > 0) {
          setFormats(apiFormats);
        } else {
          console.log("No numbering formats found, creating defaults");
          
          const quotePrefix = "DEVIS";
          const invoicePrefix = "FACT";
          
          const defaultFormats = [];
          
          try {
            const quoteFormat = await numberingService.createFormat({
              docType: "Quote",
              year: new Date().getFullYear(),
              prefix: quotePrefix,
              startNumber: 1,
              format: "{year}-{prefix}-{number:00000}"
            });
            defaultFormats.push(quoteFormat);
            
            const invoiceFormat = await numberingService.createFormat({
              docType: "Invoice",
              year: new Date().getFullYear(),
              prefix: invoicePrefix,
              startNumber: 1,
              format: "{year}-{prefix}-{number:00000}"
            });
            defaultFormats.push(invoiceFormat);
            
            setFormats(defaultFormats);
          } catch (err) {
            console.error("Error creating default formats:", err);
            const storedFormats = localStorage.getItem('numberingFormats');
            if (storedFormats) {
              setFormats(JSON.parse(storedFormats));
            } else {
              setFormats(initialFormats);
            }
          }
        }
      } catch (err) {
        console.error("Error fetching numbering formats:", err);
        setError("Impossible de charger les formats de numérotation depuis le serveur");
        
        const storedFormats = localStorage.getItem('numberingFormats');
        if (storedFormats) {
          setFormats(JSON.parse(storedFormats));
        } else {
          setFormats(initialFormats);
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

  const addFormat = async (format: Omit<NumberingFormat, 'id' | 'currentNumber'>) => {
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

  const updateFormat = async (id: string, format: Partial<Omit<NumberingFormat, 'id'>>) => {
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
    console.log(`Generating number for document type: ${docType}`);
    setIsLoading(true);
    setError(null);
    
    try {
      if (formats.length === 0) {
        console.log("No formats found, creating default formats");
        await createDefaultFormats("DEFAULT");
      }
      
      const formatExists = formats.find(f => f.docType === docType);
      if (!formatExists) {
        console.error(`No format found for document type: ${docType}`);
        throw new Error(`No format found for document type: ${docType}`);
      }
      
      console.log(`Calling generateNumber API for docType: ${docType}`);
      const response = await numberingService.generateNumber(docType);
      console.log(`Got response:`, response);
      
      // Update the format's current number in state
      setFormats(prev => 
        prev.map(item => 
          item.id === response.format.id 
            ? { ...item, currentNumber: response.format.currentNumber } 
            : item
        )
      );
      
      console.log(`Returning formatted number: ${response.number}`);
      return response.number;
    } catch (err) {
      console.error("Error generating number:", err);
      setError("Impossible de générer un numéro");
      
      toast("Erreur", {
        description: "Impossible de générer un numéro. Utilisation du système local de secours.",
      });
      
      const format = formats.find(f => f.docType === docType);
      
      if (!format) {
        toast("Erreur de numérotation", {
          description: `Aucun format trouvé pour le type de document ${docType}`,
        });
        return "ERROR-NO-FORMAT";
      }
      
      // Using the local formatNumberWithPattern to ensure consistency
      const formattedNumber = formatNumberWithPattern(
        format.format,
        format.year,
        format.prefix,
        format.currentNumber
      );
      
      console.log(`Generated local fallback number: ${formattedNumber}`);
      
      // Increment the counter locally for the next use
      setFormats(prev => 
        prev.map(item => 
          item.id === format.id 
            ? { ...item, currentNumber: item.currentNumber + 1 } 
            : item
        )
      );
      
      return formattedNumber;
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
