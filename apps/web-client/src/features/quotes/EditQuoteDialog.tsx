import React, { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Quote, QuoteItem, QuoteStatus, UpdateQuoteInput } from '@bizsecure/shared';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Trash2, Package, FileText, Send, CheckCircle } from 'lucide-react';
import { useQuotes } from '@/context/QuoteProvider';
import { useClients } from '@/context/ClientProvider';
import { useProducts } from '@/shared/hooks/useProducts';
import { useTranslation } from '@/context/TranslationContext';

interface EditQuoteDialogProps {
  quote: Quote | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const EditQuoteDialog: React.FC<EditQuoteDialogProps> = ({
  quote,
  isOpen,
  onClose,
  onSave
}) => {
  const { updateQuote, isUpdating: isLoading } = useQuotes();
  const { clients: rawClients } = useClients();
  const { productsQuery } = useProducts({ size: 1000 }, { staleTime: 1000 * 60 * 5 });
  const { t } = useTranslation();
  
  // Ensure clients is always an array
  const clients = Array.isArray(rawClients) ? rawClients : 
                  (rawClients && typeof rawClients === 'object' && 'data' in rawClients && Array.isArray(rawClients.data)) ? rawClients.data : 
                  [];
  
  // Deduplicate products
  const products = useMemo(() => {
    const rawProducts = productsQuery.data?.items || [];
    const uniqueMap = new Map();
    rawProducts.forEach(prod => {
      if (!uniqueMap.has(prod.id)) {
        uniqueMap.set(prod.id, prod);
      }
    });
    return Array.from(uniqueMap.values());
  }, [productsQuery.data?.items]);
  
  const [formData, setFormData] = useState({
    clientId: quote?.clientId || '',
    issueDate: quote?.date || quote?.issueDate || new Date().toISOString().split('T')[0],
    validUntil: quote?.validUntil || '',
    status: (quote?.status?.toUpperCase() || 'DRAFT') as string,
    notes: quote?.notes || '',
    termsConditions: quote?.termsConditions || '',
  });
  
  const [lineItems, setLineItems] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize form when quote changes
  useEffect(() => {
    if (quote && isOpen) {
      setFormData({
        clientId: quote.clientId,
        issueDate: quote.date || quote.issueDate || new Date().toISOString().split('T')[0],
        validUntil: quote.validUntil || '',
        status: (quote.status?.toUpperCase() || 'DRAFT'),
        notes: quote.notes || '',
        termsConditions: quote.termsConditions || '',
      });
      
      setLineItems((quote.items || []).map(item => ({
        id: item.id || `temp-${Date.now()}-${Math.random()}`,
        productId: item.productId || '',
        description: item.description || '',
        quantity: item.quantity || 1,
        unitPrice: item.unitPrice || 0,
        vatRate: item.vatRate || item.taxRate || 20,
        unit: item.unit || 'unité',
      })));
    }
  }, [quote, isOpen]);

  // Get selected client
  const selectedClient = useMemo(() => {
    if (!formData.clientId) return null;
    return clients.find((c: any) => c.id === formData.clientId);
  }, [formData.clientId, clients]);

  // Calculate totals
  const calculations = useMemo(() => {
    const subtotal = lineItems.reduce((sum, item) => {
      return sum + (item.quantity * item.unitPrice);
    }, 0);
    
    const totalVat = lineItems.reduce((sum, item) => {
      const lineTotal = item.quantity * item.unitPrice;
      return sum + (lineTotal * (item.vatRate / 100));
    }, 0);
    
    const total = subtotal + totalVat;
    
    return { subtotal, totalVat, total };
  }, [lineItems]);

  const handleAddItem = () => {
    setLineItems([
      ...lineItems,
      {
        id: `temp-${Date.now()}`,
        productId: '',
        description: '',
        quantity: 1,
        unitPrice: 0,
        vatRate: 20,
        unit: 'unité',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateItemField = (index: number, field: string, value: any) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    setLineItems(updated);
  };

  const handleProductSelect = (index: number, productId: string) => {
    if (!productId || productId === 'none') {
      updateItemField(index, 'productId', '');
      updateItemField(index, 'description', '');
      updateItemField(index, 'unitPrice', 0);
      updateItemField(index, 'vatRate', 20);
      return;
    }
    
    const product = products.find(p => p.id === productId);
    if (product) {
      const updated = [...lineItems];
      updated[index] = {
        ...updated[index],
        productId: product.id,
        description: product.name || '',
        unitPrice: product.unitPrice || product.priceHT || 0,
        vatRate: product.vatRate !== undefined ? product.vatRate : (product.tvaRate || 20),
        unit: product.unit || 'unité',
      };
      setLineItems(updated);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      DRAFT: { color: 'bg-gray-100 text-gray-800', icon: FileText, text: 'Brouillon' },
      SENT: { color: 'bg-blue-100 text-blue-800', icon: Send, text: 'Envoyé' },
      ACCEPTED: { color: 'bg-green-100 text-green-800', icon: CheckCircle, text: 'Accepté' },
      REJECTED: { color: 'bg-red-100 text-red-800', icon: Trash2, text: 'Refusé' },
      EXPIRED: { color: 'bg-orange-100 text-orange-800', icon: Package, text: 'Expiré' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!quote || !quote.id) {
      toast.error('Erreur: Devis introuvable');
      return;
    }

    if (lineItems.length === 0) {
      toast.error('Veuillez ajouter au moins un article');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const updateData: any = {
        clientId: formData.clientId,
        issueDate: formData.issueDate,
        validUntil: formData.validUntil,
        status: formData.status,
        notes: formData.notes,
        termsConditions: formData.termsConditions,
        items: lineItems.map((item, idx) => ({
          id: item.id,
          productId: item.productId || null,
          description: item.description,
          quantity: parseFloat(item.quantity) || 1,
          unitPrice: parseFloat(item.unitPrice) || 0,
          vatRate: parseInt(item.vatRate) || 20,
          unit: item.unit || 'unité',
          sortOrder: idx,
        })),
        totalHT: calculations.subtotal,
        totalTTC: calculations.total,
      };
      
      await updateQuote(quote.id, updateData);
      
      // Show success message
      toast.success('Devis mis à jour', {
        description: `Le devis ${quote.number || quote.quoteNumber} a été modifié avec succès.`
      });
      
      // Call onSave to trigger parent component refetch and await it
      await Promise.resolve(onSave());
      
      // Close the modal
      onClose();
    } catch (error: any) {
      console.error('Error updating quote:', error);
      toast.error('Erreur lors de la mise à jour', {
        description: error.message || 'Une erreur est survenue'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader className="pb-4 border-b">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">Modifier le devis #{quote?.number || quote?.quoteNumber}</DialogTitle>
              <DialogDescription className="mt-1">
                Mettez à jour les informations du devis
              </DialogDescription>
            </div>
            {getStatusBadge(formData.status)}
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-6 py-4">
          {/* Summary Card */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-xs text-gray-600 mb-1">Sous-total HT</div>
                <div className="text-lg font-semibold text-gray-900">{calculations.subtotal.toFixed(2)} MAD</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">TVA</div>
                <div className="text-lg font-semibold text-gray-900">{calculations.totalVat.toFixed(2)} MAD</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Total TTC</div>
                <div className="text-xl font-bold text-blue-600">{calculations.total.toFixed(2)} MAD</div>
              </div>
              <div>
                <div className="text-xs text-gray-600 mb-1">Articles</div>
                <div className="text-lg font-semibold text-gray-900">{lineItems.length}</div>
              </div>
            </div>
          </div>

          {/* Client & Status Section */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <Label htmlFor="clientId">Client *</Label>
              <Select
                value={formData.clientId || 'none'}
                onValueChange={(value) => setFormData({ ...formData, clientId: value === 'none' ? '' : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un client" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- Sélectionner --</SelectItem>
                  {clients.map((client: any) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name} {client.email ? `(${client.email})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status">Statut *</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Brouillon</SelectItem>
                  <SelectItem value="SENT">Envoyé</SelectItem>
                  <SelectItem value="ACCEPTED">Accepté</SelectItem>
                  <SelectItem value="REJECTED">Refusé</SelectItem>
                  <SelectItem value="EXPIRED">Expiré</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Client Info Display */}
          {selectedClient && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Package className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-blue-900">Informations client</h3>
              </div>
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-blue-700 font-medium">ICE:</span>
                  <span className="ml-2 text-gray-900">{selectedClient.ice || '-'}</span>
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Téléphone:</span>
                  <span className="ml-2 text-gray-900">{selectedClient.phone || '-'}</span>
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Email:</span>
                  <span className="ml-2 text-gray-900">{selectedClient.email || '-'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Dates Section */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <Label htmlFor="issueDate">Date d'émission *</Label>
              <Input
                id="issueDate"
                type="date"
                value={formData.issueDate}
                onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="validUntil">Valide jusqu'au *</Label>
              <Input
                id="validUntil"
                type="date"
                value={formData.validUntil}
                onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
              />
            </div>
          </div>

          {/* Items Section */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Articles ({lineItems.length})</h3>
                <p className="text-sm text-gray-600">Gérez les articles de ce devis</p>
              </div>
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={handleAddItem}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Ajouter un article
              </Button>
            </div>

            {lineItems.length === 0 ? (
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <p className="text-gray-500 mb-4">Aucun article</p>
                <Button type="button" variant="outline" onClick={handleAddItem}>
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Ajouter le premier article
                </Button>
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/80">
                      <TableHead className="w-[200px]">Produit</TableHead>
                      <TableHead className="min-w-[250px]">Description *</TableHead>
                      <TableHead className="w-[100px] text-center">Qté</TableHead>
                      <TableHead className="w-[130px] text-right">Prix Unit.</TableHead>
                      <TableHead className="w-[90px] text-center">TVA %</TableHead>
                      <TableHead className="w-[130px] text-right">Total HT</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineItems.map((item, index) => {
                      const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
                      const selectedProduct = item.productId ? products.find(p => p.id === item.productId) : null;
                      
                      return (
                        <TableRow key={item.id} className="hover:bg-gray-50/50">
                          <TableCell className="py-3">
                            <Select
                              value={item.productId || 'none'}
                              onValueChange={(value) => handleProductSelect(index, value)}
                            >
                              <SelectTrigger className="w-full text-xs">
                                <SelectValue placeholder="Optionnel" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">-- Aucun --</SelectItem>
                                {products.map((product) => (
                                  <SelectItem key={product.id} value={product.id}>
                                    {product.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {selectedProduct && (
                              <div className="text-xs text-blue-600 mt-1">
                                {(selectedProduct.unitPrice || selectedProduct.priceHT || 0).toFixed(2)} MAD
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="py-3">
                            <Input
                              value={item.description}
                              onChange={(e) => updateItemField(index, 'description', e.target.value)}
                              placeholder="Description..."
                              className="w-full"
                            />
                          </TableCell>
                          <TableCell className="py-3">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.quantity}
                              onChange={(e) => updateItemField(index, 'quantity', parseFloat(e.target.value) || 0)}
                              className="w-full text-center"
                            />
                          </TableCell>
                          <TableCell className="py-3">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) => updateItemField(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                              className="w-full text-right"
                            />
                          </TableCell>
                          <TableCell className="py-3">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              value={item.vatRate}
                              onChange={(e) => updateItemField(index, 'vatRate', parseInt(e.target.value) || 20)}
                              className="w-full text-center"
                            />
                          </TableCell>
                          <TableCell className="text-right font-semibold py-3">
                            <div className="text-sm">{lineTotal.toFixed(2)}</div>
                            <div className="text-xs text-gray-500">MAD</div>
                          </TableCell>
                          <TableCell className="py-3">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveItem(index)}
                              className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>

          {/* Notes Section */}
          <div className="grid grid-cols-1 gap-6">
            <div>
              <Label htmlFor="notes">Notes internes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Notes visibles uniquement en interne..."
                rows={3}
                className="resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                Ces notes ne seront pas visibles sur le devis client
              </p>
            </div>
            
            <div>
              <Label htmlFor="termsConditions">Conditions générales</Label>
              <Textarea
                id="termsConditions"
                value={formData.termsConditions}
                onChange={(e) => setFormData({ ...formData, termsConditions: e.target.value })}
                placeholder="Conditions visibles sur le devis..."
                rows={3}
                className="resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                Ces conditions seront affichées sur le devis envoyé au client
              </p>
            </div>
          </div>
        </form>

        <DialogFooter className="pt-4 border-t mt-4">
          <Button variant="outline" type="button" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={isSubmitting || lineItems.length === 0}>
            {isSubmitting ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditQuoteDialog; 