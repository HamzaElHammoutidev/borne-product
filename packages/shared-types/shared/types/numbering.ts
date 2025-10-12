/**
 * Numbering system type definitions matching backend NumberingController API
 */

/**
 * Document types supported by the numbering system
 * Matches backend SequenceType enum
 */
export type SequenceType = 'QUOTE' | 'INVOICE' | 'CREDIT_NOTE';

/**
 * Legacy document type for backward compatibility
 */
export type DocumentType = 'Quote' | 'Invoice';

/**
 * Assignment mode for numbering
 */
export type AssignmentMode = 'ON_ISSUE' | 'ON_RESERVE';

/**
 * Numbering sequence entity matching backend structure
 */
export interface NumberingSequence {
  id: string;
  businessId: string;
  sequenceType: SequenceType;
  prefix: string;
  currentNumber: number;
  suffix: string;
  formatPattern: string;
  year: number;
  seqLength: number;
  assignmentMode: AssignmentMode;
  annualReset: boolean;
  updatedBy?: string;
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Request to generate next number
 */
export interface GenerateNumberRequest {
  businessId: string;
  type: string; // 'invoice', 'quote', 'credit_note'
  prefix?: string;
}

/**
 * Response from generate number API
 */
export interface GenerateNumberResponse {
  number: string;
}

/**
 * Request to preview next number
 */
export interface PreviewNumberRequest {
  businessId: string;
  type: string;
  prefix?: string;
}

/**
 * Request to ensure sequence exists
 */
export interface EnsureSequenceRequest {
  businessId: string;
  type: string;
  prefix?: string;
}

/**
 * Request to reset sequence
 */
export interface ResetSequenceRequest {
  sequenceId: string;
  startNumber?: number;
}

/**
 * Legacy numbering format structure for backward compatibility
 */
export interface NumberingFormat {
  id: string;
  docType: DocumentType;
  year: number;
  prefix: string;
  separator?: string;
  startNumber: number;
  currentNumber: number;
  format: string;
  paddingZeros?: number;
  resetYearly?: boolean;
  enterpriseId: string;
  createdAt: string | Date;
}

/**
 * Used for creating new numbering formats
 */
export type CreateNumberingFormatInput = Omit<NumberingFormat, 'id' | 'currentNumber' | 'createdAt'>;

/**
 * Used for updating existing numbering formats
 */
export type UpdateNumberingFormatInput = Partial<Omit<NumberingFormat, 'id' | 'createdAt'>>;

/**
 * Helper to convert legacy DocumentType to SequenceType
 */
export function documentTypeToSequenceType(docType: DocumentType): SequenceType {
  return docType === 'Invoice' ? 'INVOICE' : 'QUOTE';
}

/**
 * Helper to convert SequenceType to legacy DocumentType
 */
export function sequenceTypeToDocumentType(sequenceType: SequenceType): DocumentType {
  return sequenceType === 'INVOICE' ? 'Invoice' : 'Quote';
}

/**
 * Helper to format SequenceType for API (lowercase)
 */
export const formatSequenceTypeForApi = (sequenceType: SequenceType): string => {
  return sequenceType.toLowerCase();
};
