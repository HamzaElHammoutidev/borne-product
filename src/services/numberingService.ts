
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

// Numbering service functions
const numberingService = {
  // Get all numbering formats
  getAllFormats: async (): Promise<NumberingFormat[]> => {
    return fetchApi('/numbering');
  },

  // Get specific numbering format
  getFormat: async (id: string): Promise<NumberingFormat> => {
    return fetchApi(`/numbering/${id}`);
  },

  // Create numbering format
  createFormat: async (formatData: CreateNumberingFormatRequest): Promise<NumberingFormat> => {
    return fetchApi('/numbering', {
      method: 'POST',
      body: JSON.stringify(formatData)
    });
  },

  // Update numbering format
  updateFormat: async (id: string, formatData: UpdateNumberingFormatRequest): Promise<NumberingFormat> => {
    return fetchApi(`/numbering/${id}`, {
      method: 'PUT',
      body: JSON.stringify(formatData)
    });
  },

  // Delete numbering format
  deleteFormat: async (id: string): Promise<void> => {
    return fetchApi(`/numbering/${id}`, {
      method: 'DELETE'
    });
  },

  // Generate number for document
  generateNumber: async (docType: DocumentType): Promise<{ number: string, format: NumberingFormat }> => {
    return fetchApi('/numbering/generate', {
      method: 'POST',
      body: JSON.stringify({ docType })
    });
  },
};

export default numberingService;
