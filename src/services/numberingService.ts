import fetchApi from './api';
import { NumberingFormat, DocumentType, CreateNumberingFormatInput, UpdateNumberingFormatInput } from '@bizsecure/shared';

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
    // Default format with no padding specification
    result = result.replace(/{number}/g, number.toString());
  }
  
  return result;
};

// Get all numbering formats
const getAllFormats = async (): Promise<NumberingFormat[]> => {
  return fetchApi('/numbering');
};

// Get a specific numbering format
const getFormat = async (id: string): Promise<NumberingFormat> => {
  return fetchApi(`/numbering/${id}`);
};

// Create a new numbering format
const createFormat = async (format: CreateNumberingFormatInput): Promise<NumberingFormat> => {
  return fetchApi('/numbering', {
    method: 'POST',
    body: JSON.stringify(format),
  });
};

// Update a numbering format
const updateFormat = async (id: string, format: UpdateNumberingFormatInput): Promise<NumberingFormat> => {
  return fetchApi(`/numbering/${id}`, {
    method: 'PUT',
    body: JSON.stringify(format),
  });
};

// Delete a numbering format
const deleteFormat = async (id: string): Promise<void> => {
  return fetchApi(`/numbering/${id}`, {
    method: 'DELETE',
  });
};

// Generate a new document number
const generateNumber = async (docType: DocumentType): Promise<string> => {
  return fetchApi(`/numbering/generate/${docType}`, {
    method: 'POST',
  });
};

export default {
  getAllFormats,
  getFormat,
  createFormat,
  updateFormat,
  deleteFormat,
  generateNumber,
  formatNumberWithPattern,
};
