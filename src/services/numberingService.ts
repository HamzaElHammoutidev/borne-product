import fetchApi from './api';
import { NumberingFormat, DocumentType } from '@/context/NumberingContext';

// Types for numbering requests/responses
export interface CreateNumberingFormatRequest {
  docType: DocumentType;
  year: number;
  prefix?: string;
  startNumber: number;
  format: string;
}

export interface UpdateNumberingFormatRequest {
  docType?: DocumentType;
  year?: number;
  prefix?: string;
  startNumber?: number;
  format?: string;
}

// Helper function to format a number according to a pattern
export const formatNumberWithPattern = (
  format: string,
  year: number,
  prefix: string,
  number: number
): string => {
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

// Numbering service functions
const numberingService = {
  // Get all numbering formats
  getAllFormats: async (): Promise<NumberingFormat[]> => {
    try {
      return await fetchApi('/numbering');
    } catch (error) {
      console.error("Error getting formats:", error);
      throw error;
    }
  },

  // Get specific numbering format
  getFormat: async (id: string): Promise<NumberingFormat> => {
    try {
      return await fetchApi(`/numbering/${id}`);
    } catch (error) {
      console.error("Error getting format:", error);
      throw error;
    }
  },

  // Create numbering format
  createFormat: async (formatData: CreateNumberingFormatRequest): Promise<NumberingFormat> => {
    try {
      return await fetchApi('/numbering', {
        method: 'POST',
        body: JSON.stringify(formatData)
      });
    } catch (error) {
      console.error("Error creating format:", error);
      throw error;
    }
  },

  // Update numbering format
  updateFormat: async (id: string, formatData: UpdateNumberingFormatRequest): Promise<NumberingFormat> => {
    try {
      return await fetchApi(`/numbering/${id}`, {
        method: 'PUT',
        body: JSON.stringify(formatData)
      });
    } catch (error) {
      console.error("Error updating format:", error);
      throw error;
    }
  },

  // Delete numbering format
  deleteFormat: async (id: string): Promise<void> => {
    try {
      return await fetchApi(`/numbering/${id}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.error("Error deleting format:", error);
      throw error;
    }
  },

  // Generate number for document
  generateNumber: async (docType: DocumentType): Promise<{ number: string, format: NumberingFormat }> => {
    try {
      console.log(`Generating number for document type: ${docType}`);
      const response = await fetchApi('/numbering/generate', {
        method: 'POST',
        body: JSON.stringify({ docType })
      });
      
      console.log("Received response from server:", response);
      
      // Ensure the formatted number follows the pattern
      if (response && response.format) {
        // Double-check that the number is correctly formatted
        const correctlyFormattedNumber = formatNumberWithPattern(
          response.format.format,
          response.format.year,
          response.format.prefix,
          response.format.currentNumber
        );
        
        // If server returned a different format, override it
        if (response.number !== correctlyFormattedNumber) {
          console.log(`Server returned ${response.number}, correcting to ${correctlyFormattedNumber}`);
          response.number = correctlyFormattedNumber;
        }
      }
      
      return response;
    } catch (error) {
      console.error("Error in generateNumber:", error);
      throw error;
    }
  },
};

export default numberingService;
