import { v4 as uuidv4 } from 'uuid';
import { NumberingSequence, CreateNumberingSequenceInput, UpdateNumberingSequenceInput } from '../../types/shared';
import { mockNumberingSequences } from '../mockData/numberingSequences';
import userDataService from '../userDataService';

// Clone the numbering sequences array to avoid mutating the original
let numberingSequences = [...mockNumberingSequences];

// Get all numbering sequences for an enterprise
const getNumberingSequences = async (): Promise<NumberingSequence[]> => {
  const userRole = userDataService.getUserRole();
  const enterpriseId = userDataService.getEnterpriseId();
  
  console.log("Getting numbering sequences with mock data - Role:", userRole, "Enterprise:", enterpriseId);
  
  // Superadmin can see all sequences without filtering by enterprise
  if (userRole === 'superadmin') {
    return [...numberingSequences];
  }
  
  // Regular users and admins need an enterpriseId
  if (!enterpriseId) {
    console.error("No enterpriseId available when fetching numbering sequences!");
    return [];
  }
  
  // Filter sequences by enterprise ID
  return numberingSequences.filter(sequence => sequence.enterpriseId === enterpriseId);
};

// Get a numbering sequence by ID
const getNumberingSequence = async (id: string): Promise<NumberingSequence> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const sequence = numberingSequences.find(s => s.id === id);
  
  if (!sequence) {
    throw new Error(`Numbering sequence with ID ${id} not found`);
  }
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && sequence.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to access this numbering sequence');
  }
  
  return { ...sequence };
};

// Get a numbering sequence by type for the current enterprise
const getNumberingSequenceByType = async (type: string): Promise<NumberingSequence | null> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  const sequence = numberingSequences.find(s => s.enterpriseId === enterpriseId && s.type === type);
  
  if (!sequence) {
    return null;
  }
  
  return { ...sequence };
};

// Create a new numbering sequence
const createNumberingSequence = async (data: CreateNumberingSequenceInput): Promise<NumberingSequence> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId && !data.enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  const newSequence: NumberingSequence = {
    id: `seq-${uuidv4().substring(0, 8)}`,
    ...data,
    enterpriseId: data.enterpriseId || enterpriseId || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  numberingSequences.push(newSequence);
  return { ...newSequence };
};

// Update a numbering sequence
const updateNumberingSequence = async (id: string, data: UpdateNumberingSequenceInput): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const sequenceIndex = numberingSequences.findIndex(s => s.id === id);
  
  if (sequenceIndex === -1) {
    throw new Error(`Numbering sequence with ID ${id} not found`);
  }
  
  const sequence = numberingSequences[sequenceIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && sequence.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to update this numbering sequence');
  }
  
  numberingSequences[sequenceIndex] = {
    ...sequence,
    ...data,
    updatedAt: new Date().toISOString(),
  };
};

// Get next number in sequence and increment
const getNextNumber = async (type: string): Promise<{ number: string, prefix: string, nextNumber: number }> => {
  const enterpriseId = userDataService.getEnterpriseId();
  
  if (!enterpriseId) {
    throw new Error("No enterprise ID available for the current user");
  }
  
  const sequenceIndex = numberingSequences.findIndex(s => 
    s.enterpriseId === enterpriseId && 
    s.type === type &&
    s.isEnabled === true
  );
  
  if (sequenceIndex === -1) {
    throw new Error(`No active numbering sequence found for type ${type}`);
  }
  
  const sequence = numberingSequences[sequenceIndex];
  
  // Format the number with leading zeros based on digits configuration
  const formattedNumber = String(sequence.nextNumber).padStart(sequence.digits, '0');
  
  // Create the full number string (e.g., "INV-001")
  const numberString = `${sequence.prefix}${sequence.separator}${formattedNumber}`;
  
  // Increment the next number
  const updatedSequence = {
    ...sequence,
    nextNumber: sequence.nextNumber + 1,
    updatedAt: new Date().toISOString(),
  };
  
  numberingSequences[sequenceIndex] = updatedSequence;
  
  return { 
    number: numberString,
    prefix: sequence.prefix,
    nextNumber: sequence.nextNumber
  };
};

// Delete a numbering sequence
const deleteNumberingSequence = async (id: string): Promise<void> => {
  const enterpriseId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  const sequenceIndex = numberingSequences.findIndex(s => s.id === id);
  
  if (sequenceIndex === -1) {
    throw new Error(`Numbering sequence with ID ${id} not found`);
  }
  
  const sequence = numberingSequences[sequenceIndex];
  
  // Check enterprise ID for security if not superadmin
  if (userRole !== 'superadmin' && enterpriseId && sequence.enterpriseId !== enterpriseId) {
    throw new Error('You do not have permission to delete this numbering sequence');
  }
  
  numberingSequences.splice(sequenceIndex, 1);
};

export default {
  getNumberingSequences,
  getNumberingSequence,
  getNumberingSequenceByType,
  createNumberingSequence,
  updateNumberingSequence,
  getNextNumber,
  deleteNumberingSequence,
}; 