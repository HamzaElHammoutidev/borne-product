import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";
import numberingService from '@/services/numberingService';

// Define the numbering format type
export interface NumberingFormat {
  id: string;
  docType: string;
  year: number;
  prefix: string;
  startNumber: number;
  currentNumber: number;
  format: string;
}

// Define the context type
interface NumberingContextType {
  formats: NumberingFormat[];
  addFormat: (format: Omit<NumberingFormat, 'id' | 'currentNumber'>) => Promise<void>;
  updateFormat: (id: string, format: Partial<Omit<NumberingFormat, 'id'>>) => Promise<void>;
  deleteFormat: (id: string) => Promise<void>;
  generateNumber: (docType: string) => Promise<string>;
  createDefaultFormats: (prefix: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  hasRequiredFormats: () => boolean;
  getFormatByType: (docType: string) => NumberingFormat | undefined;
}

const NumberingContext = createContext<NumberingContextType | undefined>(undefined);

// Initial example data (used as fallback if API fails)
const initialFormats: NumberingFormat[] = [
  {
    id: "1",
    docType: "Quote",
    year: new Date().getFullYear(),
    prefix: "DVS",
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
  
  // Load formats from API on initial render
  useEffect(() => {
    const fetchFormats = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const apiFormats = await numberingService.getAllFormats();
        if (apiFormats && apiFormats.length > 0) {
          setFormats(apiFormats);
        } else {
          // If no formats exist in API, create default formats
          console.log("No numbering formats found, creating defaults");
          
          // Using company abbreviation or generic
          const quotePrefix = "DVS";
          const invoicePrefix = "FACT";
          
          const defaultFormats = [];
          
          try {
            // Create default quote format
            const quoteFormat = await numberingService.createFormat({
              docType: "Quote",
              year: new Date().getFullYear(),
              prefix: quotePrefix,
              startNumber: 1,
              format: "{year}-{prefix}-{number:00000}"
            });
            defaultFormats.push(quoteFormat);
            
            // Create default invoice format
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
            // Fallback to initial formats or localStorage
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
        
        // Fallback to localStorage if API fails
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
  
  // Save formats to localStorage whenever they change (as a backup)
  useEffect(() => {
    localStorage.setItem('numberingFormats', JSON.stringify(formats));
  }, [formats]);

  // Function to check if we have the required formats
  const hasRequiredFormats = () => {
    const invoiceFormat = formats.find(f => f.docType === "Invoice");
    const quoteFormat = formats.find(f => f.docType === "Quote");
    return !!invoiceFormat && !!quoteFormat;
  };

  // Function to get a format by document type
  const getFormatByType = (docType: string): NumberingFormat | undefined => {
    return formats.find(f => f.docType === docType);
  };

  // Function to create default formats based on business name
  const createDefaultFormats = async (businessPrefix: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    
    // Generate prefixes based on business name (use first 3-4 chars)
    const prefix = businessPrefix.toUpperCase().substring(0, 3);
    
    try {
      const defaultFormats = [];
      
      // Create default quote format
      const quoteFormat = await numberingService.createFormat({
        docType: "Quote",
        year: new Date().getFullYear(),
        prefix: `${prefix}-Q`,
        startNumber: 1,
        format: "{year}-{prefix}-{number:00000}"
      });
      defaultFormats.push(quoteFormat);
      
      // Create default invoice format
      const invoiceFormat = await numberingService.createFormat({
        docType: "Invoice",
        year: new Date().getFullYear(),
        prefix: `${prefix}-I`,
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
      
      // Use fallback formats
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

  // Function to generate a number based on document type
  const generateNumber = async (docType: string): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Check if we have any formats first
      if (formats.length === 0) {
        // Create default formats if none exist
        await createDefaultFormats("DEFAULT");
      }
      
      // Try to get number from API
      const response = await numberingService.generateNumber(docType);
      
      // Update local state to match server
      setFormats(prev => 
        prev.map(item => 
          item.id === response.format.id 
            ? { ...item, currentNumber: response.format.currentNumber } 
            : item
        )
      );
      
      return response.number;
    } catch (err) {
      console.error("Error generating number:", err);
      setError("Impossible de générer un numéro");
      
      toast("Erreur", {
        description: "Impossible de générer un numéro. Utilisation du système local de secours.",
      });
      
      // Fallback to local generation if API fails
      const format = formats.find(f => f.docType === docType);
      
      if (!format) {
        toast("Erreur de numérotation", {
          description: `Aucun format trouvé pour le type de document ${docType}`,
        });
        return "ERROR-NO-FORMAT";
      }
      
      // Generate the number using the format
      let result = format.format;
      
      // Replace year
      result = result.replace("{year}", format.year.toString());
      
      // Replace prefix
      result = result.replace("{prefix}", format.prefix);
      
      // Replace number with padding
      const numberMatch = result.match(/{number:(\d+)}/);
      if (numberMatch) {
        const padding = parseInt(numberMatch[1], 10);
        const numberStr = format.currentNumber.toString().padStart(padding, "0");
        result = result.replace(numberMatch[0], numberStr);
      } else {
        result = result.replace("{number}", format.currentNumber.toString());
      }
      
      // Increment the current number for next time
      setFormats(prev => 
        prev.map(item => 
          item.id === format.id 
            ? { ...item, currentNumber: item.currentNumber + 1 } 
            : item
        )
      );
      
      return result;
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
