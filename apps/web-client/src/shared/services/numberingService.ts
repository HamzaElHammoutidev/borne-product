import fetchApi from './api';
import userDataService from './userDataService';

// Define types locally for now to avoid import issues
type DocumentType = 'Quote' | 'Invoice';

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
const getAllFormats = async (): Promise<any[]> => {
  // Get the user role and enterprise ID
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting numbering formats - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Superadmin can see all formats without filtering by enterprise
  if (userRole === 'superadmin') {
    console.log("Superadmin fetching all numbering formats");
    return fetchApi('/numbering/formats');
  }
  
  // Make sure regular users and admins have an enterpriseId
  if (!enterpriseId) {
    console.error("CRITICAL: No enterpriseId available when fetching numbering formats!");
    userDataService.reloadFromStorage();
    const reloadedEnterpriseId = userDataService.getEnterpriseId();
    
    if (reloadedEnterpriseId) {
      console.log("Successfully recovered enterpriseId:", reloadedEnterpriseId);
      return fetchApi(`/numbering/formats?enterpriseId=${reloadedEnterpriseId}`);
    } else {
      console.error("Failed to recover enterpriseId, returning empty formats array");
      return []; // Return empty array instead of all formats for security
    }
  }
  
  // If we have an enterprise ID, filter formats by it
  return fetchApi(`/numbering/formats?enterpriseId=${enterpriseId}`);
};

const getFormatsByEnterprise = async (enterpriseId: string): Promise<any[]> => {
  console.log("Getting numbering formats for enterprise:", enterpriseId);
  return fetchApi(`/numbering/formats?enterpriseId=${enterpriseId}`);
};

// Get a specific numbering format
const getFormat = async (id: string): Promise<any> => {
  return fetchApi(`/numbering/${id}`);
};

// Create a new numbering format
const createFormat = async (format: any): Promise<any> => {
  return fetchApi('/numbering', {
    method: 'POST',
    body: JSON.stringify(format),
  });
};

// Update a numbering format
const updateFormat = async (id: string, format: any): Promise<any> => {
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

// Get all numbering sequences
const getAllSequences = async (): Promise<any[]> => {
  // Get the user role and enterprise ID
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting numbering sequences - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Superadmin can see all sequences without filtering by enterprise
  if (userRole === 'superadmin') {
    console.log("Superadmin fetching all numbering sequences");
    return fetchApi('/numbering');
  }
  
  // Make sure regular users and admins have an enterpriseId
  if (!enterpriseId) {
    console.error("CRITICAL: No enterpriseId available when fetching numbering sequences!");
    userDataService.reloadFromStorage();
    const reloadedEnterpriseId = userDataService.getEnterpriseId();
    
    if (reloadedEnterpriseId) {
      console.log("Successfully recovered enterpriseId:", reloadedEnterpriseId);
      return fetchApi(`/numbering?enterpriseId=${reloadedEnterpriseId}`);
    } else {
      console.error("Failed to recover enterpriseId, returning empty sequences array");
      return []; // Return empty array instead of all sequences for security
    }
  }
  
  // If we have an enterprise ID, filter sequences by it
  return fetchApi(`/numbering?enterpriseId=${enterpriseId}`);
};

const getSequencesByEnterprise = async (enterpriseId: string): Promise<any[]> => {
  console.log("Getting numbering sequences for enterprise:", enterpriseId);
  return fetchApi(`/numbering?enterpriseId=${enterpriseId}`);
};

// Create a new numbering sequence
const createSequence = async (sequence: any): Promise<any> => {
  return fetchApi('/numbering', {
    method: 'POST',
    body: JSON.stringify(sequence),
  });
};

// Update a numbering sequence
const updateSequence = async (id: string, sequence: any): Promise<any> => {
  return fetchApi(`/numbering/${id}`, {
    method: 'PUT',
    body: JSON.stringify(sequence),
  });
};

// Delete a numbering sequence
const deleteSequence = async (id: string): Promise<void> => {
  return fetchApi(`/numbering/${id}`, {
    method: 'DELETE',
  });
};

// Generate a new document number
const generateNumber = async (docType: DocumentType): Promise<string> => {
  const response = await fetchApi(`/numbering/generate`, {
    method: 'POST',
    body: JSON.stringify({ sequenceType: docType.toUpperCase() }),
  });
  return response.generatedNumber || response;
};

// Generate next number for a specific type
const generateNextNumber = async (type: 'quote' | 'invoice'): Promise<{ number: string; nextNumber: number }> => {
  const response = await fetchApi(`/numbering/generate`, {
    method: 'POST',
    body: JSON.stringify({ sequenceType: type.toUpperCase() }),
  });
  return {
    number: response.generatedNumber,
    nextNumber: response.nextNumber
  };
};

export default {
  getAllFormats,
  getFormatsByEnterprise,
  getFormat,
  createFormat,
  updateFormat,
  deleteFormat,
  getAllSequences,
  getSequencesByEnterprise,
  createSequence,
  updateSequence,
  deleteSequence,
  generateNumber,
  generateNextNumber,
  formatNumberWithPattern,
};
