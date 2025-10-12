import React, { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { FileText, MapPin, Hash, Folder, CheckCircle2, User, Calendar } from 'lucide-react';

import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

import { useClients } from '@/context/ClientProvider';

/**
 * InvoiceReviewStep - Step 5 (Final) of Invoice Creation Wizard
 * 
 * Features:
 * - Optional metadata fields (reference, project, address)
 * - Complete invoice summary preview
 * - Client and date confirmation
 * - Item count and total display
 * - Ready-to-submit indicator
 * 
 * UX: Matches quote creation with same review layout and green success colors
 */
export default function InvoiceReviewStep({ invoiceData }: { invoiceData: any }) {
  const { control, watch } = useFormContext();
  const { clients } = useClients();
  
  const clientId = watch('clientId');
  const issueDate = watch('issueDate');
  const dueDate = watch('dueDate');
  const items = watch('items') || [];
  
  // Find selected client
  const selectedClient = useMemo(() => {
    if (!clientId || !clients) return null;
    const clientsArray = Array.isArray(clients) ? clients : [];
    return clientsArray.find((c: any) => c.id === clientId);
  }, [clientId, clients]);
  
  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = items.reduce((sum: number, item: any) => {
      return sum + ((item.quantity || 0) * (item.unitPrice || 0));
    }, 0);
    
    const tax = items.reduce((sum: number, item: any) => {
      const itemTotal = (item.quantity || 0) * (item.unitPrice || 0);
      return sum + (itemTotal * (item.taxRate || 20) / 100);
    }, 0);
    
    return {
      subtotal,
      tax,
      total: subtotal + tax,
      itemCount: items.length,
    };
  }, [items]);
  
  // Format date for display
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Révision et finalisation</h2>
        <p className="text-sm text-muted-foreground">
          Vérifiez les informations et ajoutez des métadonnées optionnelles
        </p>
      </div>
      
      {/* Summary Card - Green success theme */}
      <Card className="border-green-200 bg-green-50/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Récapitulatif de la facture
            </CardTitle>
            <Badge variant="outline" className="bg-green-100 text-green-700 border-green-300">
              Prête à créer
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Client info */}
          {selectedClient && (
            <div className="flex items-start gap-3">
              <User className="h-5 w-5 mt-0.5 text-green-600" />
              <div>
                <div className="text-sm text-muted-foreground">Client</div>
                <div className="font-semibold">{selectedClient.name}</div>
                {selectedClient.email && (
                  <div className="text-sm text-muted-foreground">{selectedClient.email}</div>
                )}
              </div>
            </div>
          )}
          
          <Separator />
          
          {/* Date info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 mt-0.5 text-green-600" />
              <div>
                <div className="text-muted-foreground">Date d'émission</div>
                <div className="font-medium">{formatDate(issueDate)}</div>
              </div>
            </div>
            
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 mt-0.5 text-green-600" />
              <div>
                <div className="text-muted-foreground">Date d'échéance</div>
                <div className="font-medium">{formatDate(dueDate)}</div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          {/* Amounts */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Articles</span>
              <span className="font-medium">{totals.itemCount} article{totals.itemCount > 1 ? 's' : ''}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Sous-total HT</span>
              <span className="font-medium">{totals.subtotal.toFixed(2)} MAD</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">TVA</span>
              <span className="font-medium">{totals.tax.toFixed(2)} MAD</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-base">
              <span>Total TTC</span>
              <span className="text-green-600">{totals.total.toFixed(2)} MAD</span>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Optional metadata fields */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase">
          Informations optionnelles
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={control}
            name="customerReference"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2">
                  <Hash className="h-4 w-4" />
                  Référence client
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ex: BC-2024-001"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Numéro de bon de commande ou référence
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={control}
            name="projectName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2">
                  <Folder className="h-4 w-4" />
                  Nom du projet
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ex: Site web entreprise"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Projet ou dossier associé
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={control}
          name="deliveryAddress"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Adresse de livraison
              </FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Adresse de livraison si différente de l'adresse du client..."
                  className="min-h-[80px] resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Laissez vide pour utiliser l'adresse du client par défaut
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name="internalNotes"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Notes internes supplémentaires
              </FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Notes pour usage interne uniquement (non visibles sur la facture)..."
                  className="min-h-[80px] resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Ces notes restent privées et ne seront pas imprimées
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      
      {/* Final helper text */}
      <div className="text-sm text-muted-foreground bg-green-50 border border-green-200 p-4 rounded-lg">
        <div className="flex items-start gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
          <div>
            <strong className="text-green-700">Prêt à créer la facture !</strong>
            <p className="mt-1">
              Cliquez sur "Créer la facture" pour enregistrer cette facture. 
              Un numéro unique sera automatiquement généré.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

