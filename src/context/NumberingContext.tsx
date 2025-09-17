
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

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
  addFormat: (format: Omit<NumberingFormat, 'id' | 'currentNumber'>) => void;
  updateFormat: (id: string, format: Partial<Omit<NumberingFormat, 'id'>>) => void;
  deleteFormat: (id: string) => void;
  generateNumber: (docType: string) => string;
}

const NumberingContext = createContext<NumberingContextType | undefined>(undefined);

// Initial example data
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
  const { toast } = useToast();
  const [formats, setFormats] = useState<NumberingFormat[]>([]);
  
  // Load formats from localStorage on initial render
  useEffect(() => {
    const storedFormats = localStorage.getItem('numberingFormats');
    if (storedFormats) {
      setFormats(JSON.parse(storedFormats));
    } else {
      setFormats(initialFormats);
    }
  }, []);
  
  // Save formats to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('numberingFormats', JSON.stringify(formats));
  }, [formats]);

  const addFormat = (format: Omit<NumberingFormat, 'id' | 'currentNumber'>) => {
    const newFormat: NumberingFormat = {
      id: Date.now().toString(),
      ...format,
      currentNumber: format.startNumber,
    };
    
    setFormats(prev => [...prev, newFormat]);
    toast({
      title: "Format ajouté",
      description: "Le nouveau format de numérotation a été ajouté avec succès.",
    });
  };

  const updateFormat = (id: string, format: Partial<Omit<NumberingFormat, 'id'>>) => {
    setFormats(prev => 
      prev.map(item => 
        item.id === id 
          ? { ...item, ...format } 
          : item
      )
    );
    
    toast({
      title: "Format mis à jour",
      description: "Le format de numérotation a été mis à jour avec succès.",
    });
  };

  const deleteFormat = (id: string) => {
    setFormats(prev => prev.filter(item => item.id !== id));
    
    toast({
      title: "Format supprimé",
      description: "Le format de numérotation a été supprimé avec succès.",
    });
  };

  // Function to generate a number based on document type
  const generateNumber = (docType: string): string => {
    // Find the format for the given document type
    const format = formats.find(f => f.docType === docType);
    
    if (!format) {
      toast({
        variant: "destructive",
        title: "Erreur de numérotation",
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
  };

  return (
    <NumberingContext.Provider 
      value={{ 
        formats, 
        addFormat, 
        updateFormat, 
        deleteFormat, 
        generateNumber 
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
