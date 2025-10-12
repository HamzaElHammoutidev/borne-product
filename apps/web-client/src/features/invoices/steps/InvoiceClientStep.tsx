import React, { useState, useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Search, User, Building, Mail, MapPin, Check } from 'lucide-react';

import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { useClients } from '@/context/ClientProvider';

/**
 * InvoiceClientStep - Step 1 of Invoice Creation Wizard
 * 
 * Features:
 * - Searchable client dropdown with autocomplete
 * - Real-time client info display on selection
 * - Validation before allowing "Next"
 * - Empty state handling with CTA to create client
 * 
 * UX: Matches quote creation design with same colors and patterns
 */
export default function InvoiceClientStep({ invoiceData }: { invoiceData: any }) {
  const { control, watch } = useFormContext();
  const { clients } = useClients();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const selectedClientId = watch('clientId');
  
  // Find selected client for display
  const selectedClient = useMemo(() => {
    if (!selectedClientId) return null;
    return clients?.find((c: any) => c.id === selectedClientId);
  }, [selectedClientId, clients]);
  
  // Filter clients based on search
  const filteredClients = useMemo(() => {
    if (!clients) return [];
    
    const clientsArray = Array.isArray(clients) ? clients : [];
    
    if (!searchTerm) return clientsArray;
    
    const lowerSearch = searchTerm.toLowerCase();
    return clientsArray.filter((client: any) => 
      client.name?.toLowerCase().includes(lowerSearch) ||
      client.email?.toLowerCase().includes(lowerSearch) ||
      client.ice?.toLowerCase().includes(lowerSearch)
    );
  }, [clients, searchTerm]);
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Sélection du client</h2>
        <p className="text-sm text-muted-foreground">
          Choisissez le client qui recevra cette facture. Vous pouvez rechercher par nom, email ou ICE.
        </p>
      </div>
      
      <FormField
        control={control}
        name="clientId"
        render={({ field }) => (
          <FormItem className="flex flex-col">
            <FormLabel className="text-base">Client *</FormLabel>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                      'w-full justify-between',
                      !field.value && 'text-muted-foreground'
                    )}
                  >
                    {field.value && selectedClient ? (
                      <span className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {selectedClient.name}
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Search className="h-4 w-4" />
                        Rechercher un client...
                      </span>
                    )}
                    <Check
                      className={cn(
                        'ml-2 h-4 w-4',
                        field.value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="w-[500px] p-0" align="start">
                <Command>
                  <CommandInput
                    placeholder="Rechercher par nom, email ou ICE..."
                    value={searchTerm}
                    onValueChange={setSearchTerm}
                  />
                  <CommandList>
                    <CommandEmpty>
                      <div className="text-center py-6">
                        <p className="text-sm text-muted-foreground mb-2">
                          Aucun client trouvé
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setOpen(false);
                            window.open('/clients/new', '_blank');
                          }}
                        >
                          Créer un nouveau client
                        </Button>
                      </div>
                    </CommandEmpty>
                    <CommandGroup>
                      {filteredClients.map((client: any) => (
                        <CommandItem
                          key={client.id}
                          value={client.id}
                          onSelect={() => {
                            field.onChange(client.id);
                            setOpen(false);
                          }}
                          className="cursor-pointer"
                        >
                          <div className="flex items-start gap-3 w-full">
                            <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{client.name}</span>
                                {client.id === field.value && (
                                  <Check className="h-4 w-4 text-primary" />
                                )}
                              </div>
                              {client.email && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Mail className="h-3 w-3" />
                                  {client.email}
                                </div>
                              )}
                              {client.ice && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Building className="h-3 w-3" />
                                  ICE: {client.ice}
                                </div>
                              )}
                            </div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <FormDescription>
              La facture sera adressée à ce client
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Selected client info card with same colors as quote */}
      {selectedClient && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <User className="h-4 w-4" />
                Informations du client
              </h3>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-muted-foreground">Nom</div>
                  <div className="font-medium">{selectedClient.name}</div>
                </div>
                
                {selectedClient.email && (
                  <div>
                    <div className="text-muted-foreground">Email</div>
                    <div className="font-medium">{selectedClient.email}</div>
                  </div>
                )}
                
                {selectedClient.phone && (
                  <div>
                    <div className="text-muted-foreground">Téléphone</div>
                    <div className="font-medium">{selectedClient.phone}</div>
                  </div>
                )}
                
                {selectedClient.ice && (
                  <div>
                    <div className="text-muted-foreground">ICE</div>
                    <div className="font-medium">{selectedClient.ice}</div>
                  </div>
                )}
                
                {selectedClient.address && (
                  <div className="col-span-2">
                    <div className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Adresse
                    </div>
                    <div className="font-medium">{selectedClient.address}</div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Helper text with emoji like quote creation */}
      <div className="text-sm text-muted-foreground bg-muted/50 p-4 rounded-lg">
        💡 <strong>Astuce:</strong> Assurez-vous que les informations du client sont à jour avant de créer la facture.
      </div>
    </div>
  );
}

