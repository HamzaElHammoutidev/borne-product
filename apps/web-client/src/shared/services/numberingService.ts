import fetchApi from './api';
import userDataService from './userDataService';
import type {
  NumberingSequence,
  SequenceType,
  DocumentType,
} from '../../../../../packages/shared-types/shared/types/numbering';
import {
  documentTypeToSequenceType,
  formatSequenceTypeForApi,
} from '../../../../../packages/shared-types/shared/types/numbering';

/**
 * Numbering Service - API Integration
 * 
 * Enterprise-grade numbering service that integrates with the backend
 * NumberingController API for atomic sequential number generation.
 * 
 * Features:
 * - Atomic number generation with optimistic locking
 * - Year-based automatic reset
 * - Multi-tenant isolation
 * - Preview without consuming
 * - Automatic sequence initialization
 * 
 * @author BizSecure Engineering Team
 */

/**
 * Helper function to retrieve the current business/enterprise ID.
 * 
 * This function attempts to get the business ID from the user data service.
 * It's used throughout the numbering service to identify which business
 * the numbering sequences belong to.
 * 
 * **Special Handling for Superadmin**:
 * - Superadmin users don't have a default business ID
 * - They must explicitly pass a businessId parameter
 * - If no businessId is passed, an error is thrown
 * 
 * @returns {string} The current business/enterprise ID
 * @throws {Error} If no valid business ID is found or if it's "default-enterprise"
 * 
 * @example
 * const businessId = getBusinessIdOrThrow();
 * // Returns: "123e4567-e89b-12d3-a456-426614174000"
 */
const getBusinessIdOrThrow = (): string => {
  const businessId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  
  // Don't allow "default-enterprise" - it's a fallback that causes 500 errors
  if (businessId === 'default-enterprise') {
    if (userRole === 'superadmin') {
      throw new Error('Superadmin users must select a specific business to manage numbering sequences. Please select a business from the dropdown.');
    }
    throw new Error('Invalid business context. Please select a valid business.');
  }
  
  if (!businessId) {
    throw new Error('Business ID not found. Please ensure you are logged in and have a valid business context.');
  }
  
  return businessId;
};

/**
 * Helper function to generate appropriate HTTP headers for superadmin users.
 * 
 * When a superadmin needs to perform operations on behalf of a specific business,
 * this function adds the X-Business-Id header to specify which business
 * context to operate in.
 * 
 * @param {string} [businessId] - Optional business ID for superadmin context
 * @returns {Record<string, string>} Headers object with X-Business-Id if needed
 * 
 * @example
 * // For regular users
 * const headers = getSuperadminHeaders();
 * // Returns: {}
 * 
 * @example
 * // For superadmin with business context
 * const headers = getSuperadminHeaders('business-123');
 * // Returns: { 'X-Business-Id': 'business-123' }
 */
const getSuperadminHeaders = (businessId?: string): Record<string, string> => {
  const userRole = userDataService.getUserRole();
  const headers: Record<string, string> = {};
  
  if (userRole === 'superadmin' && businessId) {
    headers['X-Business-Id'] = businessId;
  }
  
  return headers;
};

/**
 * Generate next document number atomically.
 * 
 * This is the PRIMARY method for generating sequential document numbers in the system.
 * It calls the backend API which uses optimistic locking to ensure thread-safe number
 * generation even in concurrent environments.
 * 
 * **IMPORTANT**: Each call generates a NEW number (NOT idempotent). Do not retry manually
 * as conflicts are handled automatically by the backend with exponential backoff.
 * 
 * **Auto-initialization**: If no sequence exists for the given type/year, this method
 * will automatically call `ensureSequence` to create one, then retry the generation.
 * 
 * @param {('quote'|'invoice'|'credit_note')} type - Document type to generate number for
 * @param {string} [businessId] - Business ID (optional, uses current user's business if not provided)
 * @param {string} [prefix] - Optional prefix to specify which sequence to use
 * @returns {Promise<{number: string, nextNumber: number}>} Generated number and next number (for compatibility)
 * @throws {Error} If sequence creation fails or maximum retries exceeded
 * 
 * @example
 * // Generate invoice number for current user's business
 * const result = await generateNextNumber('invoice');
 * console.log(result.number); // "2025-INV-00042"
 * 
 * @example
 * // Generate quote number for specific business (superadmin)
 * const result = await generateNextNumber('quote', 'business-123');
 * console.log(result.number); // "2025-QT-00015"
 * 
 * @example
 * // Generate invoice with custom prefix
 * const result = await generateNextNumber('invoice', undefined, 'CUST');
 * console.log(result.number); // "2025-CUST-00001"
 * 
 * @see ensureSequence For sequence initialization
 * @see previewNextNumber To preview without consuming a number
 */
const generateNextNumber = async (
  type: 'quote' | 'invoice' | 'credit_note',
  businessId?: string,
  prefix?: string
): Promise<{ number: string; nextNumber: number }> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  const params = new URLSearchParams({ type });
  if (prefix) params.append('prefix', prefix);
  
  try {
    const number = await fetchApi(
      `/v1/businesses/${effectiveBusinessId}/numbering/next?${params}`,
      {
        method: 'POST',
        headers: getSuperadminHeaders(businessId),
      }
    ) as string;
    
    // Backend returns just the string, we simulate nextNumber for compatibility
    return {
      number,
      nextNumber: 0, // Backend doesn't return this, kept for compatibility
    };
  } catch (error) {
    console.error('Error generating next number:', error);
    
    // Try to auto-initialize sequence if not found
    if (error instanceof Error && error.message.includes('not found')) {
      console.log('Sequence not found, attempting to initialize...');
      await ensureSequence(type, businessId, prefix);
      
      // Retry generation
      const number = await fetchApi(
        `/v1/businesses/${effectiveBusinessId}/numbering/next?${params}`,
        {
          method: 'POST',
          headers: getSuperadminHeaders(businessId),
        }
      ) as string;
      
      return {
        number,
        nextNumber: 0,
      };
    }
    
    throw error;
  }
};

/**
 * Preview next document number without consuming it.
 * 
 * This is a READ-ONLY operation that shows what the next number would be
 * WITHOUT actually incrementing the sequence counter. Perfect for UI previews,
 * form placeholders, or validation before committing to generate a number.
 * 
 * **Read-Only**: Safe to call multiple times - does not affect sequence state.
 * **No Locking**: Since it doesn't modify data, no optimistic locking conflicts possible.
 * 
 * @param {('quote'|'invoice'|'credit_note')} type - Document type to preview
 * @param {string} [businessId] - Business ID (optional, uses current user's business)
 * @param {string} [prefix] - Optional prefix override
 * @returns {Promise<string>} Next number that would be generated (not consumed)
 * @throws {Error} If sequence doesn't exist for the given type/year
 * 
 * @example
 * // Preview next invoice number for UI display
 * const preview = await previewNextNumber('invoice');
 * console.log(`Next invoice will be: ${preview}`); // "Next invoice will be: 2025-INV-00043"
 * 
 * @example
 * // Preview with custom prefix
 * const preview = await previewNextNumber('quote', undefined, 'QT');
 * console.log(preview); // "2025-QT-00016"
 * 
 * @see generateNextNumber To actually generate and consume a number
 */
const previewNextNumber = async (
  type: 'quote' | 'invoice' | 'credit_note',
  businessId?: string,
  prefix?: string
): Promise<string> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  const params = new URLSearchParams({ type });
  if (prefix) params.append('prefix', prefix);
  
  return await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/preview?${params}`,
    {
      method: 'GET',
      headers: getSuperadminHeaders(businessId),
    }
  ) as string;
};

/**
 * Get default prefix for a sequence type.
 * Returns standard prefixes that match business creation defaults.
 * These are automatically created when a new business is registered.
 */
const getDefaultPrefix = (type: 'quote' | 'invoice' | 'credit_note'): string => {
  switch (type) {
    case 'quote':
      return 'QT';  // Quote
    case 'invoice':
      return 'INV'; // Invoice
    case 'credit_note':
      return 'CN';  // Credit Note
    default:
      return '';
  }
};

/**
 * Ensure numbering sequence exists (idempotent operation).
 * 
 * This method initializes a numbering sequence for the current fiscal year if one
 * doesn't already exist. It's SAFE to call multiple times - subsequent calls will
 * return the existing sequence without creating duplicates.
 * 
 * **Idempotent**: Calling this multiple times has the same effect as calling once.
 * **Auto-Reset**: Automatically creates new sequences for new fiscal years.
 * **Default Format**: Uses sensible defaults ({year}-{type}-{number:05d})
 * 
 * **Typical Usage**:
 * - During business/enterprise initialization
 * - At the start of each fiscal year  
 * - When activating a new document type
 * - As fallback when generateNextNumber finds no sequence
 * 
 * @param {('quote'|'invoice'|'credit_note')} type - Document type for the sequence
 * @param {string} [businessId] - Business ID (optional, uses current user's business)
 * @param {string} [prefix] - Optional custom prefix (defaults to type-based prefix)
 * @returns {Promise<NumberingSequence>} The sequence entity (existing or newly created)
 * @throws {Error} If business ID is invalid or database operation fails
 * 
 * @example
 * // Ensure invoice sequence exists before first invoice
 * const sequence = await ensureSequence('invoice');
 * console.log(sequence.currentNumber); // 1 (if newly created)
 * console.log(sequence.formatPattern); // "{year}-INV-{number:05d}"
 * 
 * @example
 * // Ensure sequence with custom prefix
 * const sequence = await ensureSequence('quote', undefined, 'CUSTOM');
 * console.log(sequence.prefix); // "CUSTOM"
 * 
 * @see generateNextNumber Which auto-calls this if needed
 */
const ensureSequence = async (
  type: 'quote' | 'invoice' | 'credit_note',
  businessId?: string,
  prefix?: string
): Promise<NumberingSequence> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  // Use default prefix if none provided (DVS for quotes, FCT for invoices)
  const effectivePrefix = prefix || getDefaultPrefix(type);
  
  const params = new URLSearchParams({ type });
  if (effectivePrefix) params.append('prefix', effectivePrefix);
  
  return await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/sequences:ensure?${params}`,
    {
      method: 'POST',
      headers: getSuperadminHeaders(businessId),
    }
  ) as NumberingSequence;
};

/**
 * Get all numbering sequences for a business.
 * 
 * Retrieves ALL numbering sequences for a business including:
 * - All document types (Invoice, Quote, Credit Note)
 * - All fiscal years (current and historical)
 * - Both active and inactive sequences
 * 
 * **Use Cases**:
 * - Admin dashboards and reporting
 * - Sequence management UI
 * - Historical number tracking
 * - Audit and compliance reports
 * 
 * **Performance Note**: For large datasets with many years, consider using
 * `getCurrentYearSequences()` instead for better performance.
 * 
 * @param {string} [businessId] - Business ID (optional, uses current user's business)
 * @returns {Promise<NumberingSequence[]>} Array of all sequences for the business
 * @throws {Error} If business ID is invalid or user lacks permissions
 * 
 * @example
 * // Get all sequences for current business
 * const sequences = await getAllSequences();
 * console.log(`Total sequences: ${sequences.length}`);
 * sequences.forEach(seq => {
 *   console.log(`${seq.year}-${seq.sequenceType}: #${seq.currentNumber}`);
 * });
 * 
 * @example
 * // Get sequences for specific business (superadmin)
 * const sequences = await getAllSequences('business-456');
 * const activeSequences = sequences.filter(s => s.isActive);
 * 
 * @see getCurrentYearSequences For current year only (better performance)
 * @see getSequencesByEnterprise Alias for this method
 */
const getAllSequences = async (businessId?: string): Promise<NumberingSequence[]> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  return await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/sequences`,
    {
      method: 'GET',
      headers: getSuperadminHeaders(businessId),
    }
  ) as NumberingSequence[];
};

/**
 * Get sequences by enterprise (alias for getAllSequences for compatibility)
 */
const getSequencesByEnterprise = async (enterpriseId: string): Promise<NumberingSequence[]> => {
  return await getAllSequences(enterpriseId);
};

/**
 * Get active sequences for current year
 * 
 * Returns only active sequences for the current fiscal year.
 * Most commonly used for UI dropdowns and current operations.
 * 
 * @param businessId - The business ID (optional)
 * @returns List of active sequences for current year
 */
const getCurrentYearSequences = async (businessId?: string): Promise<NumberingSequence[]> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  return await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/sequences/current`,
    {
      method: 'GET',
      headers: getSuperadminHeaders(businessId),
    }
  ) as NumberingSequence[];
};

/**
 * Reset a numbering sequence (⚠️ DANGEROUS OPERATION).
 * 
 * **WARNING**: This operation resets a sequence's counter to a new starting number,
 * which can lead to duplicate document numbers if not used carefully!
 * 
 * **Authorization**: Requires OWNER role or SUPERADMIN. Regular admins cannot reset sequences.
 * **Audit Trail**: All resets are fully logged in the numbering_audit table.
 * **Irreversible**: Cannot undo a reset - previous number history is lost.
 * 
 * **Safe Use Cases**:
 * - Fresh start after migration to new system
 * - Correcting a critical numbering error
 * - Testing/development environments
 * - New fiscal year with manual reset needed
 * 
 * **Dangerous Use Cases** (avoid):
 * - Resetting to a lower number (creates duplicates!)
 * - Production systems without business approval
 * - Without documenting the reset reason
 * 
 * @param {string} sequenceId - UUID of the sequence to reset
 * @param {number} [startNumber=1] - New starting number (must be >= 1)
 * @returns {Promise<void>} Resolves when reset is complete
 * @throws {Error} If unauthorized, sequence not found, or invalid startNumber
 * 
 * @example
 * // Reset invoice sequence to start at 1 (new fiscal year)
 * await resetSequence('seq-uuid-123', 1);
 * console.log('Sequence reset to 1');
 * 
 * @example
 * // Resume from specific number after migration
 * await resetSequence('seq-uuid-456', 1000);
 * console.log('Sequence will continue from 1000');
 * 
 * @see ensureSequence To create new sequences instead of resetting
 */
const resetSequence = async (sequenceId: string, startNumber: number = 1): Promise<void> => {
  const params = new URLSearchParams({ startNumber: startNumber.toString() });
  
  await fetchApi(
    `/numbering/sequences/${sequenceId}/reset?${params}`,
    {
      method: 'POST',
    }
  );
};

/**
 * Activate a numbering sequence.
 * 
 * Activates the specified sequence and automatically deactivates all other 
 * sequences of the same document type for the same business.
 * This enforces the business rule: only ONE format per document type can be active.
 * 
 * **Authorization**: Requires OWNER, ADMIN role, or SUPERADMIN.
 * **Backend Enforcement**: The backend ensures only one format per type is active.
 * **Audit Trail**: All activations are logged with user information.
 * 
 * @param {string} businessId - Business ID that owns the sequence
 * @param {string} sequenceId - UUID of the sequence to activate
 * @returns {Promise<NumberingSequence>} The activated sequence with updated state
 * @throws {Error} If unauthorized, sequence not found, or business mismatch
 * 
 * @example
 * // Activate a specific invoice format
 * const activated = await activateSequence('business-123', 'seq-456');
 * console.log(activated.isActive); // true
 */
const activateSequence = async (businessId: string, sequenceId: string): Promise<NumberingSequence> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  return await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/sequences/${sequenceId}/activate`,
    {
      method: 'POST',
      headers: getSuperadminHeaders(businessId),
    }
  ) as NumberingSequence;
};

/**
 * Deactivate a numbering sequence.
 * 
 * Deactivates the specified sequence. Note: This doesn't enforce that at least
 * one sequence remains active. Consider activating another sequence to maintain
 * operational continuity.
 * 
 * **Authorization**: Requires OWNER, ADMIN role, or SUPERADMIN.
 * **Warning**: Deactivating the only active sequence for a type may cause issues.
 * **Audit Trail**: All deactivations are logged with user information.
 * 
 * @param {string} businessId - Business ID that owns the sequence
 * @param {string} sequenceId - UUID of the sequence to deactivate
 * @returns {Promise<NumberingSequence>} The deactivated sequence with updated state
 * @throws {Error} If unauthorized, sequence not found, or business mismatch
 * 
 * @example
 * // Deactivate an old invoice format
 * const deactivated = await deactivateSequence('business-123', 'seq-789');
 * console.log(deactivated.isActive); // false
 */
const deactivateSequence = async (businessId: string, sequenceId: string): Promise<NumberingSequence> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  return await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/sequences/${sequenceId}/deactivate`,
    {
      method: 'POST',
      headers: getSuperadminHeaders(businessId),
    }
  ) as NumberingSequence;
};

/**
 * Create a new sequence (wraps ensureSequence)
 */
const createSequence = async (sequence: Partial<NumberingSequence>): Promise<NumberingSequence> => {
  if (!sequence.sequenceType) {
    throw new Error('Sequence type is required');
  }
  
  const type = formatSequenceTypeForApi(sequence.sequenceType);
  const businessId = sequence.businessId || getBusinessIdOrThrow();
  return await ensureSequence(type as any, businessId, sequence.prefix);
};

/**
 * Update a numbering sequence
 * 
 * Updates the prefix and/or format pattern of an existing sequence.
 * Cannot change the sequence type, year, or current number.
 * 
 * @param {string} id - Sequence ID to update
 * @param {Partial<NumberingSequence>} sequence - Fields to update (prefix, formatPattern)
 * @returns {Promise<NumberingSequence>} The updated sequence
 */
const updateSequence = async (id: string, sequence: Partial<NumberingSequence>): Promise<NumberingSequence> => {
  const businessId = sequence.businessId || getBusinessIdOrThrow();
  
  const params = new URLSearchParams();
  if (sequence.prefix) params.append('prefix', sequence.prefix);
  if (sequence.formatPattern) params.append('formatPattern', sequence.formatPattern);
  
  return await fetchApi(
    `/v1/businesses/${businessId}/numbering/sequences/${id}?${params}`,
    {
      method: 'PUT',
      headers: getSuperadminHeaders(businessId),
    }
  ) as NumberingSequence;
};

/**
 * Delete a numbering sequence
 * 
 * Permanently deletes a sequence. This operation cannot be undone.
 * Only allowed for sequences that haven't generated numbers yet (currentNumber = 1).
 * For sequences with history, consider deactivating instead.
 * 
 * @param {string} id - Sequence ID to delete
 * @param {string} [businessId] - Business ID (optional)
 * @returns {Promise<void>} Resolves when deletion is complete
 * @throws {Error} If sequence has history or doesn't exist
 */
const deleteSequence = async (id: string, businessId?: string): Promise<void> => {
  const effectiveBusinessId = businessId || getBusinessIdOrThrow();
  
  await fetchApi(
    `/v1/businesses/${effectiveBusinessId}/numbering/sequences/${id}`,
    {
      method: 'DELETE',
      headers: getSuperadminHeaders(effectiveBusinessId),
    }
  );
};

/**
 * Generate a document number (legacy method for backward compatibility).
 * 
 * **DEPRECATED**: This method exists for backward compatibility with older code.
 * New code should use `generateNextNumber()` directly.
 * 
 * This method provides a simpler interface by accepting the legacy DocumentType
 * ('Quote' | 'Invoice') and internally mapping it to the backend format.
 * 
 * @param {DocumentType} docType - Legacy document type ('Quote' or 'Invoice')
 * @param {string} [prefix] - Optional prefix to specify which sequence to use
 * @returns {Promise<string>} Generated document number
 * @throws {Error} If sequence creation fails or business ID is missing
 * 
 * @example
 * // Legacy usage (still supported)
 * const number = await generateNumber('Invoice');
 * console.log(number); // "2025-INV-00042"
 * 
 * @example
 * // With custom prefix
 * const number = await generateNumber('Invoice', 'CUST');
 * console.log(number); // "2025-CUST-00001"
 * 
 * @deprecated Use generateNextNumber('invoice') instead
 * @see generateNextNumber For the modern API
 */
const generateNumber = async (docType: DocumentType, prefix?: string): Promise<string> => {
  const type = docType === 'Invoice' ? 'invoice' : 'quote';
  const businessId = getBusinessIdOrThrow();
  const result = await generateNextNumber(type, businessId, prefix);
  return result.number;
};

// Legacy format methods (mapped to sequence methods for compatibility)

const getAllFormats = async (): Promise<NumberingSequence[]> => {
  const businessId = getBusinessIdOrThrow();
  return await getAllSequences(businessId);
};

const getFormatsByEnterprise = async (enterpriseId: string): Promise<NumberingSequence[]> => {
  return await getAllSequences(enterpriseId);
};

const getFormat = async (id: string): Promise<NumberingSequence | undefined> => {
  const businessId = getBusinessIdOrThrow();
  const sequences = await getAllSequences(businessId);
  return sequences.find(seq => seq.id === id);
};

const createFormat = async (format: any): Promise<NumberingSequence> => {
  return await createSequence(format);
};

const updateFormat = async (id: string, format: any): Promise<NumberingSequence> => {
  return await updateSequence(id, format);
};

const deleteFormat = async (id: string): Promise<void> => {
  const businessId = getBusinessIdOrThrow();
  return await deleteSequence(id, businessId);
};

/**
 * Helper function to format a number according to a pattern (client-side formatting).
 * 
 * This utility function formats a document number on the client side based on a
 * format pattern string. Useful for previews, displays, and testing without calling the API.
 * 
 * **Format Placeholders**:
 * - `{year}` - Replaced with the year (e.g., 2025)
 * - `{prefix}` - Replaced with the prefix string
 * - `{number:NNd}` - Replaced with zero-padded number (NN = padding length)
 * - `{number}` - Replaced with unpadded number
 * 
 * **Note**: The backend uses the same format pattern logic, so this function
 * helps preview what the backend will generate.
 * 
 * @param {string} format - Format pattern string with placeholders
 * @param {number} year - Year to insert into the pattern
 * @param {string} prefix - Prefix string to insert
 * @param {number} number - Number to format and insert
 * @returns {string} Formatted document number string
 * 
 * @example
 * // Standard year-prefix-number format
 * const formatted = formatNumberWithPattern(
 *   '{year}-{prefix}-{number:05d}',
 *   2025,
 *   'INV',
 *   42
 * );
 * console.log(formatted); // "2025-INV-00042"
 * 
 * @example
 * // Custom format without year
 * const formatted = formatNumberWithPattern(
 *   '{prefix}{number:04d}',
 *   2025,
 *   'QT',
 *   7
 * );
 * console.log(formatted); // "QT0007"
 * 
 * @example
 * // Unpadded number
 * const formatted = formatNumberWithPattern(
 *   '{year}-{prefix}-{number}',
 *   2025,
 *   'CN',
 *   5
 * );
 * console.log(formatted); // "2025-CN-5"
 */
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
  const numberMatch = result.match(/{number:(\d+)d?}/);
  if (numberMatch) {
    const padding = parseInt(numberMatch[1], 10);
    const numberStr = number.toString().padStart(padding, '0');
    result = result.replace(numberMatch[0], numberStr);
  } else {
    // Default format with no padding specification
    result = result.replace(/{number}/g, number.toString());
  }
  
  return result;
};

export default {
  // Core generation methods
  generateNextNumber,
  previewNextNumber,
  generateNumber, // Legacy
  
  // Sequence management
  getAllSequences,
  getSequencesByEnterprise,
  getCurrentYearSequences,
  ensureSequence,
  createSequence,
  updateSequence,
  deleteSequence,
  resetSequence,
  activateSequence,
  deactivateSequence,
  
  // Legacy format methods (for backward compatibility)
  getAllFormats,
  getFormatsByEnterprise,
  getFormat,
  createFormat,
  updateFormat,
  deleteFormat,
  
  // Utility
  formatNumberWithPattern,
};
