import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import contactService, { 
  Contact, 
  CreateContactRequest, 
  UpdateContactRequest 
} from '../services/contactService';
import { CACHE_TIMES, RETRY_CONFIG } from '../config/cacheConfig';

/**
 * Query key factory for contacts
 */
const contactKeys = {
  all: ['contacts'] as const,
  lists: () => [...contactKeys.all, 'list'] as const,
  list: (clientId: string) => [...contactKeys.lists(), clientId] as const,
  details: () => [...contactKeys.all, 'detail'] as const,
  detail: (clientId: string, contactId: string) => [...contactKeys.details(), clientId, contactId] as const,
  primary: (clientId: string) => [...contactKeys.all, 'primary', clientId] as const,
};

/**
 * Hook for managing contacts for a specific client
 */
export const useContacts = (clientId: string, options: { enabled?: boolean } = {}) => {
  const queryClient = useQueryClient();

  // Query for fetching contacts list
  const contactsQuery = useQuery({
    queryKey: contactKeys.list(clientId),
    queryFn: () => contactService.getContacts(clientId),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_DETAIL,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false && !!clientId,
    refetchOnWindowFocus: true,
  });

  // Mutation for creating a contact
  const createContactMutation = useMutation({
    mutationFn: (contactData: CreateContactRequest) => 
      contactService.createContact(clientId, contactData),
    onSuccess: (newContact) => {
      // Invalidate and refetch contacts list
      queryClient.invalidateQueries({ queryKey: contactKeys.list(clientId) });
      
      // If this is a primary contact, invalidate primary query
      if (newContact.isPrimary) {
        queryClient.invalidateQueries({ queryKey: contactKeys.primary(clientId) });
      }
      
      toast.success('Contact created successfully');
    },
    onError: (error) => {
      console.error('Error creating contact:', error);
      toast.error('Failed to create contact', {
        description: error instanceof Error ? error.message : 'An error occurred'
      });
    },
  });

  // Mutation for updating a contact
  const updateContactMutation = useMutation({
    mutationFn: ({ contactId, data }: { contactId: string; data: UpdateContactRequest }) =>
      contactService.updateContact(clientId, contactId, data),
    onSuccess: (updatedContact, { contactId }) => {
      // Update the contact in the list
      queryClient.setQueryData<Contact[]>(
        contactKeys.list(clientId),
        (old) => old?.map(c => c.id === contactId ? updatedContact : c)
      );
      
      // Update detail cache
      queryClient.setQueryData(
        contactKeys.detail(clientId, contactId),
        updatedContact
      );
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: contactKeys.list(clientId) });
      
      toast.success('Contact updated successfully');
    },
    onError: (error) => {
      console.error('Error updating contact:', error);
      toast.error('Failed to update contact');
    },
  });

  // Mutation for deleting a contact
  const deleteContactMutation = useMutation({
    mutationFn: (contactId: string) => 
      contactService.deleteContact(clientId, contactId),
    onMutate: async (contactId) => {
      // Optimistically remove from cache
      await queryClient.cancelQueries({ queryKey: contactKeys.list(clientId) });
      
      const previousContacts = queryClient.getQueryData<Contact[]>(contactKeys.list(clientId));
      
      queryClient.setQueryData<Contact[]>(
        contactKeys.list(clientId),
        (old) => old?.filter(c => c.id !== contactId)
      );
      
      return { previousContacts };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contactKeys.list(clientId) });
      queryClient.invalidateQueries({ queryKey: contactKeys.primary(clientId) });
      toast.success('Contact deleted successfully');
    },
    onError: (error, contactId, context) => {
      // Rollback on error
      if (context?.previousContacts) {
        queryClient.setQueryData(contactKeys.list(clientId), context.previousContacts);
      }
      console.error('Error deleting contact:', error);
      toast.error('Failed to delete contact');
    },
  });

  // Mutation for setting primary contact
  const setPrimaryContactMutation = useMutation({
    mutationFn: (contactId: string) => 
      contactService.setPrimaryContact(clientId, contactId),
    onSuccess: (updatedContact, contactId) => {
      // Update all contacts - unset previous primary, set new primary
      queryClient.setQueryData<Contact[]>(
        contactKeys.list(clientId),
        (old) => old?.map(c => ({
          ...c,
          isPrimary: c.id === contactId
        }))
      );
      
      // Update primary cache
      queryClient.setQueryData(contactKeys.primary(clientId), updatedContact);
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: contactKeys.list(clientId) });
      queryClient.invalidateQueries({ queryKey: contactKeys.primary(clientId) });
      
      toast.success('Primary contact updated');
    },
    onError: (error) => {
      console.error('Error setting primary contact:', error);
      toast.error('Failed to set primary contact');
    },
  });

  return {
    // Query data
    contacts: contactsQuery.data || [],
    isLoading: contactsQuery.isLoading,
    isError: contactsQuery.isError,
    error: contactsQuery.error,
    
    // Mutations
    createContact: createContactMutation.mutate,
    updateContact: updateContactMutation.mutate,
    deleteContact: deleteContactMutation.mutate,
    setPrimaryContact: setPrimaryContactMutation.mutate,
    
    // Mutation states
    isCreating: createContactMutation.isPending,
    isUpdating: updateContactMutation.isPending,
    isDeleting: deleteContactMutation.isPending,
    isSettingPrimary: setPrimaryContactMutation.isPending,
    
    // Refetch
    refetch: contactsQuery.refetch,
  };
};

/**
 * Hook for fetching a single contact
 */
export const useContact = (clientId: string, contactId: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: contactKeys.detail(clientId, contactId),
    queryFn: () => contactService.getContact(clientId, contactId),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_DETAIL,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false && !!clientId && !!contactId,
    refetchOnWindowFocus: true,
  });
};

/**
 * Hook for fetching the primary contact for a client
 */
export const usePrimaryContact = (clientId: string, options: { enabled?: boolean } = {}) => {
  return useQuery({
    queryKey: contactKeys.primary(clientId),
    queryFn: () => contactService.getPrimaryContact(clientId),
    staleTime: CACHE_TIMES.STALE_TIMES.CLIENT_DETAIL,
    gcTime: CACHE_TIMES.GC_TIMES.CLIENT_DETAIL,
    ...RETRY_CONFIG,
    enabled: options.enabled !== false && !!clientId,
    refetchOnWindowFocus: true,
  });
};

