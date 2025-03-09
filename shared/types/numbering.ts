/**
 * Numbering system type definitions shared between frontend and backend
 */

/**
 * Document types supported by the numbering system
 */
export type DocumentType = 'Quote' | 'Invoice';

/**
 * Unified numbering format structure
 * This combines elements from both systems observed in the codebase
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