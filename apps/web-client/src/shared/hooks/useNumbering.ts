/**
 * @deprecated This file contains the React Query-based implementation of numbering hooks.
 * It has been superseded by the Context-based approach in @/context/NumberingContext.
 * 
 * Please use: import { useNumbering } from '@/context/NumberingContext';
 * 
 * This file is kept for reference only and should not be used in new code.
 * Type errors exist but are not critical since this is not actively used.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import numberingService from '@/services/numberingService';
import storage from '@/lib/storage';
import { useCallback } from 'react';
import userDataService from '@/services/userDataService';

// Keys for React Query cache
const QUERY_KEYS = {
  all: ['numbering'] as const,
  sequences: () => [...QUERY_KEYS.all, 'sequences'] as const,
  sequence: (enterpriseId: string) => [...QUERY_KEYS.sequences(), enterpriseId] as const,
  formats: () => [...QUERY_KEYS.all, 'formats'] as const,
  format: (enterpriseId: string) => [...QUERY_KEYS.formats(), enterpriseId] as const,
};

// Keys for persistent storage
const STORAGE_KEYS = {
  numberingSequences: 'numbering_sequences',
  numberingFormats: 'numbering_formats',
  lastGeneratedNumber: 'last_generated_number',
};

/**
 * Types for the numbering data
 */
interface NumberingSequence {
  id: string;
  enterpriseId: string;
  type: 'quote' | 'invoice';
  prefix: string;
  currentNumber: number;
  suffix: string;
  formatPattern: string;
  isEnabled: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  [key: string]: any;
}

interface NumberingFormat {
  id: string;
  docType: 'Quote' | 'Invoice';
  year: number;
  prefix: string;
  startNumber: number;
  currentNumber: number;
  format: string;
  enterpriseId: string;
  createdAt: string | Date;
  [key: string]: any;
}

interface CreateNumberingSequenceInput {
  enterpriseId: string;
  type: 'quote' | 'invoice';
  prefix: string;
  currentNumber?: number;
  suffix?: string;
  formatPattern?: string;
  isEnabled?: boolean;
  [key: string]: any;
}

interface UpdateNumberingSequenceInput {
  prefix?: string;
  currentNumber?: number;
  suffix?: string;
  formatPattern?: string;
  isEnabled?: boolean;
  [key: string]: any;
}

interface CreateNumberingFormatInput {
  docType: 'Quote' | 'Invoice';
  year: number;
  prefix: string;
  startNumber: number;
  format: string;
  enterpriseId: string;
  [key: string]: any;
}

interface UpdateNumberingFormatInput {
  docType?: 'Quote' | 'Invoice';
  year?: number;
  prefix?: string;
  startNumber?: number;
  format?: string;
  [key: string]: any;
}

/**
 * Options interface for useNumbering hook
 */
interface UseNumberingOptions {
  staleTime?: number;
  enterpriseId?: string;
}

/**
 * Custom hook for retrieving and managing numbering sequences and formats using React Query
 * NOTE: This is the React Query implementation. Use `useNumbering` from @/context/NumberingContext for the Context-based approach.
 */
export const useNumberingQuery = (options: UseNumberingOptions = { staleTime: 1000 * 60 * 5 }) => {
  const queryClient = useQueryClient();
  
  // Get all numbering sequences - only loads when component using this query mounts
  const sequencesQuery = useQuery({
    queryKey: options.enterpriseId ? QUERY_KEYS.sequence(options.enterpriseId) : QUERY_KEYS.sequences(),
    queryFn: async () => {
      try {
        let sequences: NumberingSequence[];
        
        if (options.enterpriseId) {
          // For superadmin users with specific enterprise selection
          sequences = await numberingService.getSequencesByEnterprise(options.enterpriseId);
        } else {
          // Check if we have a valid enterpriseId before calling the service
          const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
          
          if (!hasValidEnterpriseId) {
            console.warn('No valid enterpriseId available, using empty sequences array');
            return [];
          }
          
          sequences = await numberingService.getAllSequences();
        }
        
        // Cache the result in localStorage for offline access
        const cacheKey = options.enterpriseId ? `cached_sequences_${options.enterpriseId}` : 'cached_sequences';
        storage.setItem(cacheKey, sequences, { 
          encrypt: true, 
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return sequences;
      } catch (error) {
        console.error('Error fetching numbering sequences:', error);
        
        // Try to get from cache in case of error
        const cacheKey = options.enterpriseId ? `cached_sequences_${options.enterpriseId}` : 'cached_sequences';
        const cachedSequences = storage.getItem<NumberingSequence[]>(cacheKey, { encrypt: true });
        if (cachedSequences) {
          console.log('Using cached sequences due to fetch error');
          return cachedSequences;
        }
        
        // Return empty array as fallback
        return [];
      }
    },
    staleTime: options.staleTime,
    // Enable query if we have enterpriseId (for superadmin) or valid enterpriseId (for regular users)
    enabled: options.enterpriseId ? true : userDataService.hasValidEnterpriseId()
  });

  // Get all numbering formats
  const formatsQuery = useQuery({
    queryKey: options.enterpriseId ? QUERY_KEYS.format(options.enterpriseId) : QUERY_KEYS.formats(),
    queryFn: async () => {
      try {
        let formats: NumberingFormat[];
        
        if (options.enterpriseId) {
          // For superadmin users with specific enterprise selection
          formats = await numberingService.getFormatsByEnterprise(options.enterpriseId);
        } else {
          // Check if we have a valid enterpriseId before calling the service
          const hasValidEnterpriseId = userDataService.hasValidEnterpriseId();
          
          if (!hasValidEnterpriseId) {
            console.warn('No valid enterpriseId available, using empty formats array');
            return [];
          }
          
          formats = await numberingService.getAllFormats();
        }
        
        // Cache the result in localStorage for offline access
        const cacheKey = options.enterpriseId ? `cached_formats_${options.enterpriseId}` : 'cached_formats';
        storage.setItem(cacheKey, formats, { 
          encrypt: true, 
          expiry: 1000 * 60 * 60 * 24 // 24 hours
        });
        
        return formats;
      } catch (error) {
        console.error('Error fetching numbering formats:', error);
        
        // Try to get from cache in case of error
        const cacheKey = options.enterpriseId ? `cached_formats_${options.enterpriseId}` : 'cached_formats';
        const cachedFormats = storage.getItem<NumberingFormat[]>(cacheKey, { encrypt: true });
        if (cachedFormats) {
          console.log('Using cached formats due to fetch error');
          return cachedFormats;
        }
        
        // Return empty array as fallback
        return [];
      }
    },
    staleTime: options.staleTime,
    // Enable query if we have enterpriseId (for superadmin) or valid enterpriseId (for regular users)
    enabled: options.enterpriseId ? true : userDataService.hasValidEnterpriseId()
  });

  // Create numbering sequence mutation
  const createSequenceMutation = useMutation({
    mutationFn: (sequence: CreateNumberingSequenceInput) => {
      return numberingService.createSequence(sequence);
    },
    onSuccess: (newSequence) => {
      // Update the sequences cache with the new sequence
      queryClient.setQueryData<NumberingSequence[]>(QUERY_KEYS.sequences(), (old = []) => {
        return [...old, newSequence];
      });
      
      toast.success('Séquence créée', {
        description: `La séquence ${newSequence.type} a été créée avec succès.`
      });
      
      // Invalidate the sequences query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sequences() });
    },
    onError: (error) => {
      console.error('Error creating numbering sequence:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de créer la séquence.'
      });
    }
  });

  // Update numbering sequence mutation
  const updateSequenceMutation = useMutation({
    mutationFn: ({ id, sequence }: { id: string; sequence: UpdateNumberingSequenceInput }) => {
      return numberingService.updateSequence(id, sequence);
    },
    onSuccess: (updatedSequence, { id }) => {
      // Update the sequence in the cache
      queryClient.setQueryData<NumberingSequence[]>(QUERY_KEYS.sequences(), (old = []) => {
        return old.map(item => item.id === id ? updatedSequence : item);
      });
      
      toast.success('Séquence mise à jour', {
        description: 'La séquence a été mise à jour avec succès.'
      });
      
      // Invalidate related queries to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sequences() });
    },
    onError: (error) => {
      console.error('Error updating numbering sequence:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour la séquence.'
      });
    }
  });

  // Delete numbering sequence mutation
  const deleteSequenceMutation = useMutation({
    mutationFn: (id: string) => {
      return numberingService.deleteSequence(id);
    },
    onSuccess: (_, id) => {
      // Remove the sequence from the cache
      queryClient.setQueryData<NumberingSequence[]>(QUERY_KEYS.sequences(), (old = []) => {
        return old.filter(item => item.id !== id);
      });
      
      toast.success('Séquence supprimée', {
        description: 'La séquence a été supprimée avec succès.'
      });
      
      // Invalidate the sequences query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sequences() });
    },
    onError: (error) => {
      console.error('Error deleting numbering sequence:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer la séquence.'
      });
    }
  });

  // Generate next number mutation
  const generateNumberMutation = useMutation({
    mutationFn: (type: 'quote' | 'invoice') => {
      return numberingService.generateNextNumber(type);
    },
    onSuccess: (result) => {
      // Cache the generated number
      storage.setItem(STORAGE_KEYS.lastGeneratedNumber, result, { 
        storageType: 'local',
        expiry: 1000 * 60 * 60 // 1 hour
      });
      
      // Invalidate sequences to refetch updated current numbers
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sequences() });
    },
    onError: (error) => {
      console.error('Error generating number:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de générer le numéro.'
      });
    }
  });

  // Create numbering format mutation
  const createFormatMutation = useMutation({
    mutationFn: (format: CreateNumberingFormatInput) => {
      return numberingService.createFormat(format);
    },
    onSuccess: (newFormat) => {
      // Update the formats cache with the new format
      queryClient.setQueryData<NumberingFormat[]>(QUERY_KEYS.formats(), (old = []) => {
        return [...old, newFormat];
      });
      
      toast.success('Format créé', {
        description: `Le format ${newFormat.docType} a été créé avec succès.`
      });
      
      // Invalidate the formats query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.formats() });
    },
    onError: (error) => {
      console.error('Error creating numbering format:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de créer le format.'
      });
    }
  });

  // Update numbering format mutation
  const updateFormatMutation = useMutation({
    mutationFn: ({ id, format }: { id: string; format: UpdateNumberingFormatInput }) => {
      return numberingService.updateFormat(id, format);
    },
    onSuccess: (updatedFormat, { id }) => {
      // Update the format in the cache
      queryClient.setQueryData<NumberingFormat[]>(QUERY_KEYS.formats(), (old = []) => {
        return old.map(item => item.id === id ? updatedFormat : item);
      });
      
      toast.success('Format mis à jour', {
        description: 'Le format a été mis à jour avec succès.'
      });
      
      // Invalidate related queries to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.formats() });
    },
    onError: (error) => {
      console.error('Error updating numbering format:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de mettre à jour le format.'
      });
    }
  });

  // Delete numbering format mutation
  const deleteFormatMutation = useMutation({
    mutationFn: (id: string) => {
      return numberingService.deleteFormat(id);
    },
    onSuccess: (_, id) => {
      // Remove the format from the cache
      queryClient.setQueryData<NumberingFormat[]>(QUERY_KEYS.formats(), (old = []) => {
        return old.filter(item => item.id !== id);
      });
      
      toast.success('Format supprimé', {
        description: 'Le format a été supprimé avec succès.'
      });
      
      // Invalidate the formats query to refetch in the background
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.formats() });
    },
    onError: (error) => {
      console.error('Error deleting numbering format:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de supprimer le format.'
      });
    }
  });

  // Helper function to get format by type
  const getFormatByType = useCallback((docType: 'Quote' | 'Invoice') => {
    const formats = formatsQuery.data || [];
    return formats.find(format => format.docType === docType);
  }, [formatsQuery.data]);

  // Helper function to get sequence by type
  const getSequenceByType = useCallback((type: 'quote' | 'invoice') => {
    const sequences = sequencesQuery.data || [];
    return sequences.find(sequence => sequence.type === type && sequence.isEnabled);
  }, [sequencesQuery.data]);

  return {
    // Queries
    sequencesQuery,
    formatsQuery,
    
    // Mutations
    createSequence: createSequenceMutation.mutate,
    updateSequence: updateSequenceMutation.mutate,
    deleteSequence: deleteSequenceMutation.mutate,
    generateNumber: generateNumberMutation.mutate,
    createFormat: createFormatMutation.mutate,
    updateFormat: updateFormatMutation.mutate,
    deleteFormat: deleteFormatMutation.mutate,
    
    // Additional mutation states for UI feedback
    isCreatingSequence: createSequenceMutation.isPending,
    isUpdatingSequence: updateSequenceMutation.isPending,
    isDeletingSequence: deleteSequenceMutation.isPending,
    isGeneratingNumber: generateNumberMutation.isPending,
    isCreatingFormat: createFormatMutation.isPending,
    isUpdatingFormat: updateFormatMutation.isPending,
    isDeletingFormat: deleteFormatMutation.isPending,
    
    // Helper functions
    getFormatByType,
    getSequenceByType,
  };
};
