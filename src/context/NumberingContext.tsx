
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from "sonner";

// Types
export type DocumentType = 'Quote' | 'Invoice' | 'Receipt';

export interface NumberingFormat {
  id: string;
  docType: DocumentType;
  year: number;
  prefix: string;
  currentNumber: number;
  format: string;
  createdAt: string;
}

interface NumberingContextType {
  formats: NumberingFormat[];
  isLoading: boolean;
  generateNumber: (docType: DocumentType) => Promise<string>;
  createFormat: (format: Omit<NumberingFormat, 'id' | 'createdAt'>) => Promise<void>;
  updateFormat: (id: string, format: Partial<NumberingFormat>) => Promise<void>;
  deleteFormat: (id: string) => Promise<void>;
}

const NumberingContext = createContext<NumberingContextType | undefined>(undefined);

export const NumberingProvider = ({ children }: { children: React.ReactNode }) => {
  const [formats, setFormats] = useState<NumberingFormat[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize with default formats
  useEffect(() => {
    const loadFormats = () => {
      const storedFormats = localStorage.getItem('numberingFormats');
      
      if (storedFormats) {
        try {
          setFormats(JSON.parse(storedFormats));
        } catch (error) {
          console.error('Error parsing formats from localStorage:', error);
          initializeDefaultFormats();
        }
      } else {
        initializeDefaultFormats();
      }
      
      setIsLoading(false);
    };

    const initializeDefaultFormats = () => {
      const currentYear = new Date().getFullYear();
      const defaultFormats: NumberingFormat[] = [
        {
          id: 'quote-format-1',
          docType: 'Quote',
          year: currentYear,
          prefix: 'QT',
          currentNumber: 1,
          format: '{prefix}-{year}-{number:4}',
          createdAt: new Date().toISOString()
        },
        {
          id: 'invoice-format-1',
          docType: 'Invoice',
          year: currentYear,
          prefix: 'FACT',
          currentNumber: 1,
          format: '{prefix}-{year}-{number:4}',
          createdAt: new Date().toISOString()
        }
      ];
      
      setFormats(defaultFormats);
      localStorage.setItem('numberingFormats', JSON.stringify(defaultFormats));
    };

    loadFormats();
  }, []);

  // Format a number according to the format string
  const formatNumber = (format: string, year: number, prefix: string, number: number): string => {
    let result = format;
    
    // Replace year
    result = result.replace(/{year}/g, year.toString());
    
    // Replace prefix
    result = result.replace(/{prefix}/g, prefix || '');
    
    // Replace number with padding
    const numberMatch = result.match(/{number:(\d+)}/);
    if (numberMatch) {
      const padding = parseInt(numberMatch[1], 10);
      const numberStr = number.toString().padStart(padding, "0");
      result = result.replace(numberMatch[0], numberStr);
    } else {
      result = result.replace(/{number}/g, number.toString());
    }
    
    return result;
  };

  const generateNumber = async (docType: DocumentType): Promise<string> => {
    try {
      // Find the format for this document type
      const format = formats.find(f => f.docType === docType);
      
      if (!format) {
        throw new Error(`No numbering format found for ${docType}`);
      }
      
      // Generate the formatted number
      const formattedNumber = formatNumber(
        format.format,
        format.year,
        format.prefix,
        format.currentNumber
      );
      
      // Increment the current number for next time
      const updatedFormat = {
        ...format,
        currentNumber: format.currentNumber + 1
      };
      
      // Update the formats in state and localStorage
      const updatedFormats = formats.map(f => 
        f.id === format.id ? updatedFormat : f
      );
      
      setFormats(updatedFormats);
      localStorage.setItem('numberingFormats', JSON.stringify(updatedFormats));
      
      return formattedNumber;
    } catch (error) {
      console.error("Error generating number:", error);
      toast.error("Erreur lors de la génération du numéro");
      
      // Fallback format
      const fallback = `${docType.substring(0, 2).toUpperCase()}-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
      return fallback;
    }
  };

  const createFormat = async (formatData: Omit<NumberingFormat, 'id' | 'createdAt'>) => {
    setIsLoading(true);
    
    try {
      const newFormat: NumberingFormat = {
        ...formatData,
        id: `format-${Date.now()}`,
        createdAt: new Date().toISOString()
      };
      
      const updatedFormats = [...formats, newFormat];
      setFormats(updatedFormats);
      localStorage.setItem('numberingFormats', JSON.stringify(updatedFormats));
      
      toast("Format ajouté", {
        description: "Le format de numérotation a été ajouté avec succès."
      });
    } catch (error) {
      console.error("Error creating format:", error);
      toast.error("Erreur lors de la création du format");
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormat = async (id: string, formatData: Partial<NumberingFormat>) => {
    setIsLoading(true);
    
    try {
      const format = formats.find(f => f.id === id);
      
      if (!format) {
        throw new Error("Format not found");
      }
      
      const updatedFormat = {
        ...format,
        ...formatData
      };
      
      const updatedFormats = formats.map(f => 
        f.id === id ? updatedFormat : f
      );
      
      setFormats(updatedFormats);
      localStorage.setItem('numberingFormats', JSON.stringify(updatedFormats));
      
      toast("Format mis à jour", {
        description: "Le format de numérotation a été mis à jour avec succès."
      });
    } catch (error) {
      console.error("Error updating format:", error);
      toast.error("Erreur lors de la mise à jour du format");
    } finally {
      setIsLoading(false);
    }
  };

  const deleteFormat = async (id: string) => {
    setIsLoading(true);
    
    try {
      const updatedFormats = formats.filter(f => f.id !== id);
      setFormats(updatedFormats);
      localStorage.setItem('numberingFormats', JSON.stringify(updatedFormats));
      
      toast("Format supprimé", {
        description: "Le format de numérotation a été supprimé avec succès."
      });
    } catch (error) {
      console.error("Error deleting format:", error);
      toast.error("Erreur lors de la suppression du format");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <NumberingContext.Provider
      value={{
        formats,
        isLoading,
        generateNumber,
        createFormat,
        updateFormat,
        deleteFormat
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
