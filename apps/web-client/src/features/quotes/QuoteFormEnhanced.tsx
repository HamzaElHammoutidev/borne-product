import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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

import { useClients } from '@/context/ClientProvider';
import { useQuotes } from '@/context/QuoteProvider';
import { useNumbering } from '@/context/NumberingContext';
import { useProducts } from '@/shared/hooks/useProducts';
import userDataService from '@/shared/services/userDataService';

/**
 * QuoteFormEnhanced - Progressive disclosure form matching inventory pattern
 * 
 * Structure:
 * 1. Client selection (always shown)
 * 2. Client info box (blue, read-only, shown when client selected)
 * 3. Article entry mode selection (shown when client selected)
 * 4. Quote details section (shown when client selected)
 * 5. Line items section (shown when client selected)
 * 6. Pricing summary sidebar (sticky, always visible)
 */
// LocalStorage key for remembering user's article entry preference
const ARTICLE_ENTRY_MODE_KEY = 'quote_article_entry_mode';

export default function QuoteFormEnhanced() {
  const navigate = useNavigate();
  const { clients } = useClients();
  const { createQuote } = useQuotes();
  const { generateNumber } = useNumbering();
  
  // Fetch products for selection
  const { productsQuery } = useProducts({ size: 1000 }, { staleTime: 1000 * 60 * 5 });
  const productsLoading = productsQuery.isLoading;
  
  // Deduplicate products by ID (backend may return duplicates)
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
  
  // Ensure clients is always an array
  // ClientProvider returns {data: Client[], pagination: {...}} format
  const clientsArray = useMemo(() => {
    if (Array.isArray(clients)) {
      return clients;
    }
    if (clients && typeof clients === 'object' && 'data' in clients && Array.isArray(clients.data)) {
      return clients.data;
    }
    return [];
  }, [clients]);
  
  // Form state
  const [formData, setFormData] = useState({
    clientId: '',
    issueDate: new Date().toISOString().split('T')[0],
    validUntil: '',
    notes: '',
    termsConditions: '',
  });
  
  const [lineItems, setLineItems] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Article entry mode: 'manual' or 'product'
  // Load from localStorage or default to 'product'
  const [articleEntryMode, setArticleEntryMode] = useState<'manual' | 'product'>(() => {
    const saved = localStorage.getItem(ARTICLE_ENTRY_MODE_KEY);
    return (saved === 'manual' || saved === 'product') ? saved : 'product';
  });
  
  // Save entry mode to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(ARTICLE_ENTRY_MODE_KEY, articleEntryMode);
  }, [articleEntryMode]);
  
  // Get selected client info
  const selectedClient = useMemo(() => {
    if (!formData.clientId) return null;
    return clientsArray.find((c: any) => c.id === formData.clientId);
  }, [formData.clientId, clientsArray]);
  
  // Auto-calculate validity date (30 days from issue)
  useEffect(() => {
    if (formData.issueDate && !formData.validUntil) {
      const issue = new Date(formData.issueDate);
      const validity = new Date(issue);
      validity.setDate(validity.getDate() + 30);
      setFormData(prev => ({
        ...prev,
        validUntil: validity.toISOString().split('T')[0]
      }));
    }
  }, [formData.issueDate, formData.validUntil]);

  // Handle sticky summary visibility on scroll
  useEffect(() => {
    const handleScroll = () => {
      const topSummary = document.getElementById('top-summary');
      const stickySummary = document.getElementById('sticky-summary');
      
      if (topSummary && stickySummary) {
        const topSummaryRect = topSummary.getBoundingClientRect();
        const isTopSummaryVisible = topSummaryRect.bottom > 0;
        
        if (isTopSummaryVisible) {
          // Hide sticky summary when top summary is visible
          stickySummary.style.transform = 'translateY(100%)';
        } else {
          // Show sticky summary when top summary is out of view
          stickySummary.style.transform = 'translateY(0)';
        }
      }
    };

    // Add scroll listener
    window.addEventListener('scroll', handleScroll);
    
    // Initial check
    handleScroll();
    
    // Cleanup
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  
  // Line item operations
  const handleAddItem = () => {
    setLineItems([
      ...lineItems,
      {
        id: `temp-${Date.now()}`,
        productId: '', // For product selection mode
        description: '',
        quantity: 1,
        unitPrice: 0,
        vatRate: 20,
        unit: 'unité',
        mode: articleEntryMode, // Remember which mode this item was created with
      },
    ]);
  };
  
  // Handle product selection for an item
  const handleProductSelect = (index: number, productId: string) => {
    if (!productId || productId === 'none') {
      // Clear product selection
      updateItemField(index, 'productId', '');
      updateItemField(index, 'description', '');
      updateItemField(index, 'unitPrice', 0);
      updateItemField(index, 'vatRate', 20);
      return;
    }
    
    const product = products.find(p => p.id === productId);
    if (product) {
      // Auto-fill fields from product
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
  
  const handleRemoveItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };
  
  const updateItemField = (index: number, field: string, value: any) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    setLineItems(updated);
  };
  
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
  
  // Validation
  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.clientId) {
      newErrors.clientId = 'Veuillez sélectionner un client';
    }
    
    if (!formData.issueDate) {
      newErrors.issueDate = 'La date d\'émission est requise';
    }
    
    if (lineItems.length === 0) {
      newErrors.items = 'Au moins un article est requis';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) {
      toast.error('Veuillez corriger les erreurs');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Generate quote number
      const generatedNumber = await generateNumber('Quote');
      
      // Get businessId from userDataService
      const businessId = userDataService.getEnterpriseId();
      
      if (!businessId) {
        throw new Error('Business ID not found. Please ensure you are logged in.');
      }
      
      // Map frontend fields to backend DTO structure
      const quoteData = {
        quoteNumber: generatedNumber,           // Backend expects "quoteNumber"
        clientId: formData.clientId,
        issueDate: formData.issueDate,         // Backend expects "issueDate"
        validUntil: formData.validUntil || null,
        status: 'DRAFT',                       // Backend expects uppercase enum
        notes: formData.notes || null,
        termsConditions: formData.termsConditions || null, // Backend expects "termsConditions"
        currency: 'MAD',                       // Required by backend
        businessId: businessId,                 // Required by backend
        items: lineItems.map((item, idx) => ({
          productId: item.productId || null,
          description: item.description,
          quantity: parseFloat(item.quantity) || 1,
          unitPrice: parseFloat(item.unitPrice) || 0,
          vatRate: parseInt(item.vatRate) || 20,
          unit: item.unit || 'unité',
          sortOrder: idx,
          // Let backend calculate these
          // Backend PricingService will handle:
          // - lineTotal
          // - discountAmount (if applicable)
        })),
      };
      
      console.log('Sending quote data:', quoteData);
      
      // Cast to any to bypass type checking for backend DTO mismatch
      await createQuote(quoteData as any);
      
      toast.success('Devis créé avec succès', {
        description: `Devis ${generatedNumber} créé`,
      });
      
      // Reset form
      setFormData({
        clientId: '',
        issueDate: new Date().toISOString().split('T')[0],
        validUntil: '',
        notes: '',
        termsConditions: '',
      });
      setLineItems([]);
      
      navigate('/quotes');
    } catch (error: any) {
      console.error('Error creating quote:', error);
      toast.error('Erreur lors de la création du devis', {
        description: error.message || 'Une erreur est survenue',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="max-w-7xl mx-auto pb-32">
      {/* Récapitulatif Section - Sticky at bottom when scrolling */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg z-50 transition-transform duration-300 ease-in-out translate-y-full" id="sticky-summary">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-xs text-gray-600 mb-1">Sous-total HT</div>
              <div className="text-sm font-semibold text-gray-900">{calculations.subtotal.toFixed(2)} MAD</div>
            </div>
            <div>
              <div className="text-xs text-gray-600 mb-1">TVA</div>
              <div className="text-sm font-semibold text-gray-900">{calculations.totalVat.toFixed(2)} MAD</div>
            </div>
            <div>
              <div className="text-xs text-gray-600 mb-1">Total TTC</div>
              <div className="text-lg font-bold text-blue-600">{calculations.total.toFixed(2)} MAD</div>
            </div>
            <div>
              <div className="text-xs text-gray-600 mb-1">Articles</div>
              <div className="text-sm font-semibold text-gray-900">{lineItems.length}</div>
              {lineItems.length > 0 && (
                <div className="text-xs text-gray-500">
                  Qté: {lineItems.reduce((sum, item) => sum + (item.quantity || 0), 0).toFixed(2)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Top Récapitulatif Section - Regular position */}
      <div className="bg-white border rounded-lg shadow-sm mb-6" id="top-summary">
        <div className="p-4 border-b">
          <h3 className="font-semibold text-gray-900">Récapitulatif</h3>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-sm text-gray-600 mb-1">Sous-total HT</div>
              <div className="text-lg font-semibold text-gray-900">{calculations.subtotal.toFixed(2)} MAD</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-600 mb-1">TVA</div>
              <div className="text-lg font-semibold text-gray-900">{calculations.totalVat.toFixed(2)} MAD</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-600 mb-1">Total TTC</div>
              <div className="text-xl font-bold text-blue-600">{calculations.total.toFixed(2)} MAD</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-600 mb-1">Articles</div>
              <div className="text-lg font-semibold text-gray-900">{lineItems.length}</div>
              {lineItems.length > 0 && (
                <div className="text-xs text-gray-500 mt-1">
                  Qté: {lineItems.reduce((sum, item) => sum + (item.quantity || 0), 0).toFixed(2)}
                </div>
              )}
            </div>
          </div>
          
          {lineItems.length === 0 && (
            <div className="text-center py-4 text-gray-500 text-sm border-t mt-4">
              Ajoutez des articles pour voir le récapitulatif détaillé
            </div>
          )}
        </div>
      </div>

      {/* Main form - Single column */}
      <div className="bg-white rounded-lg shadow border p-6 space-y-6">
          
          {/* Step 1: Client Selection */}
          <div>
            <Label htmlFor="clientId">Client *</Label>
            <div className="flex gap-2">
              <div className="flex-1">
                <Select
                  value={formData.clientId || 'none'}
                  onValueChange={(value) => setFormData({ ...formData, clientId: value === 'none' ? '' : value })}
                >
                  <SelectTrigger className={errors.clientId ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Sélectionnez un client *" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">-- Sélectionnez un client --</SelectItem>
                    {clientsArray.map((client: any) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name} {client.email ? `(${client.email})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={() => {
                  window.open('/clients', '_blank');
                }}
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" />
                Nouveau client
              </Button>
            </div>
            {errors.clientId && <p className="text-sm text-red-500 mt-1">{errors.clientId}</p>}
            <p className="text-xs text-gray-500 mt-1">
              Sélectionnez un client existant ou créez-en un nouveau.
            </p>
          </div>
          
          {/* Client Information - Blue box (shown when client selected) */}
          {formData.clientId && selectedClient && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                <h3 className="text-sm font-semibold text-blue-900">Informations client</h3>
                <span className="text-xs text-blue-600">(Lecture seule)</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-blue-700">Nom</Label>
                  <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                    {selectedClient.name || '-'}
                  </div>
                </div>
                
                <div>
                  <Label className="text-xs text-blue-700">Email</Label>
                  <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                    {selectedClient.email || '-'}
                  </div>
                </div>
                
                <div>
                  <Label className="text-xs text-blue-700">ICE</Label>
                  <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                    {selectedClient.ice || '-'}
                  </div>
                </div>
                
                <div>
                  <Label className="text-xs text-blue-700">Téléphone</Label>
                  <div className="text-sm font-medium text-gray-900 mt-1 p-2 bg-white rounded border border-blue-100">
                    {selectedClient.phone || '-'}
                  </div>
                </div>
                
                {selectedClient.address && (
                  <div className="col-span-2">
                    <Label className="text-xs text-blue-700">Adresse</Label>
                    <div className="text-sm text-gray-700 mt-1 p-2 bg-white rounded border border-blue-100">
                      {selectedClient.address}
                    </div>
                  </div>
                )}
              </div>
              
              <p className="text-xs text-blue-600 italic">
                Pour modifier les informations client, accédez au module Clients.
              </p>
            </div>
          )}
          
          {/* Warning when no client selected */}
          {!formData.clientId && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="h-5 w-5 text-amber-600 mt-0.5">⚠️</div>
                <div>
                  <h3 className="text-sm font-semibold text-amber-900 mb-1">Aucun client sélectionné</h3>
                  <p className="text-xs text-amber-700">
                    Veuillez sélectionner un client dans la liste ci-dessus pour continuer. 
                    Si le client n'existe pas, utilisez le bouton "Nouveau client" pour en créer un.
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {/* Step 2: Article Entry Mode Selection - Only show when client is selected */}
          {formData.clientId && (
            <>
              <div className="border-t pt-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Mode de saisie des articles</h3>
              </div>
              
              <div>
                <Label htmlFor="articleMode">Comment souhaitez-vous ajouter les articles ?</Label>
                <Select
                  value={articleEntryMode}
                  onValueChange={(value: 'manual' | 'product') => setArticleEntryMode(value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="product">📦 Depuis produits & services</SelectItem>
                    <SelectItem value="manual">✏️ Saisie manuelle</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500 mt-1">
                  {articleEntryMode === 'product' 
                    ? "Sélectionnez des produits/services existants avec prix pré-remplis"
                    : "Saisissez manuellement les détails de chaque article"}
                </p>
              </div>
              
              {/* Info box based on selected mode */}
              {articleEntryMode === 'product' ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-5 w-5 text-blue-600 mt-0.5">ℹ️</div>
                    <div>
                      <h3 className="text-sm font-semibold text-blue-900 mb-1">Mode produits & services</h3>
                      <p className="text-xs text-blue-700">
                        Vous pourrez sélectionner des produits ou services de votre catalogue. 
                        Les prix, TVA et descriptions seront automatiquement remplis.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-5 w-5 text-green-600 mt-0.5">✓</div>
                    <div>
                      <h3 className="text-sm font-semibold text-green-900 mb-1">Mode saisie manuelle</h3>
                      <p className="text-xs text-green-700">
                        Vous pourrez saisir librement la description, le prix et la TVA de chaque article.
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Line Items Section - Show first, before quote details */}
              <div className="border-t pt-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      Articles ({lineItems.length})
                    </h3>
                    <p className="text-sm text-gray-600">
                      Ajoutez les produits ou services à inclure dans ce devis
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={handleAddItem}
                    className="flex items-center gap-2"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Ajouter un article
                  </Button>
                </div>
                
                {errors.items && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                    <p className="text-sm text-red-700">{errors.items}</p>
                  </div>
                )}
                
                {lineItems.length > 0 ? (
                  <div className="space-y-6">
                    {/* Improved table layout with better spacing */}
                    <div className="border rounded-lg overflow-hidden bg-white">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50/80">
                            {articleEntryMode === 'product' && (
                              <TableHead className="font-semibold text-gray-700 py-4 px-4 min-w-[240px]">
                                Produit/Service
                              </TableHead>
                            )}
                            <TableHead className="font-semibold text-gray-700 py-4 px-4 min-w-[280px]">
                              Description *
                            </TableHead>
                            <TableHead className="font-semibold text-gray-700 py-4 px-4 w-[120px] text-center">
                              Quantité
                            </TableHead>
                            <TableHead className="font-semibold text-gray-700 py-4 px-4 w-[140px] text-right">
                              Prix Unit. (MAD)
                            </TableHead>
                            <TableHead className="font-semibold text-gray-700 py-4 px-4 w-[100px] text-center">
                              TVA %
                            </TableHead>
                            <TableHead className="font-semibold text-gray-700 py-4 px-4 w-[140px] text-right">
                              Total HT
                            </TableHead>
                            <TableHead className="w-[60px] py-4 px-4"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lineItems.map((item, index) => {
                            const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
                            const selectedProduct = item.productId ? products.find(p => p.id === item.productId) : null;
                            
                            return (
                              <TableRow key={item.id} className="hover:bg-gray-50/50 transition-colors">
                                {/* Product Selection Column (only for 'product' mode items) */}
                                {articleEntryMode === 'product' && (
                                  <TableCell className="align-top py-4 px-4">
                                    <div className="space-y-2">
                                      <Select
                                        value={item.productId || 'none'}
                                        onValueChange={(value) => handleProductSelect(index, value)}
                                        disabled={productsLoading}
                                      >
                                        <SelectTrigger className="w-full">
                                          <SelectValue placeholder={productsLoading ? "Chargement..." : "Sélectionner..."} />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="none">-- Sélectionner --</SelectItem>
                                          {products.map((product) => (
                                            <SelectItem key={product.id} value={product.id}>
                                              {product.name}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      {selectedProduct && (
                                        <div className="text-xs text-blue-600 font-medium bg-blue-50 rounded px-2 py-1">
                                          {(selectedProduct.unitPrice || selectedProduct.priceHT || 0).toFixed(2)} MAD
                                          <span className="text-gray-500 ml-1 block">
                                            ({selectedProduct.type === 'product' ? 'Produit' : 'Service'})
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </TableCell>
                                )}
                                
                                {/* Description */}
                                <TableCell className="align-top py-4 px-4">
                                  <div className="space-y-2">
                                    <Input
                                      value={item.description}
                                      onChange={(e) => updateItemField(index, 'description', e.target.value)}
                                      placeholder={articleEntryMode === 'product' && !item.productId ? "Sélectionnez d'abord un produit..." : "Description de l'article..."}
                                      className="w-full"
                                      disabled={articleEntryMode === 'product' && !!item.productId}
                                    />
                                    {articleEntryMode === 'product' && selectedProduct?.code && (
                                      <div className="text-xs text-gray-500 bg-gray-50 rounded px-2 py-1">
                                        Code: {selectedProduct.code}
                                      </div>
                                    )}
                                  </div>
                                </TableCell>
                                
                                {/* Quantity */}
                                <TableCell className="align-top py-4 px-4 text-center">
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={item.quantity}
                                    onChange={(e) => updateItemField(index, 'quantity', parseFloat(e.target.value) || 0)}
                                    className="w-full text-center"
                                  />
                                </TableCell>
                                
                                {/* Unit Price */}
                                <TableCell className="align-top py-4 px-4">
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={item.unitPrice}
                                    onChange={(e) => updateItemField(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                                    className="w-full text-right"
                                    disabled={articleEntryMode === 'product' && !!item.productId}
                                  />
                                </TableCell>
                                
                                {/* VAT Rate */}
                                <TableCell className="align-top py-4 px-4 text-center">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={item.vatRate}
                                    onChange={(e) => updateItemField(index, 'vatRate', parseInt(e.target.value) || 20)}
                                    className="w-full text-center"
                                    disabled={articleEntryMode === 'product' && !!item.productId}
                                  />
                                </TableCell>
                                
                                {/* Line Total */}
                                <TableCell className="text-right font-medium align-top py-4 px-4">
                                  <div className="text-lg font-semibold text-gray-900">
                                    {lineTotal.toFixed(2)}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    MAD HT
                                  </div>
                                </TableCell>
                                
                                {/* Delete Button */}
                                <TableCell className="align-top py-4 px-4">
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
                  </div>
                ) : (
                  <div className="border-2 border-dashed rounded-lg p-8 text-center">
                    <p className="text-gray-500 mb-4">Aucun article ajouté</p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddItem}
                    >
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Ajouter le premier article
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Quote Details Section - Only show when articles are added */}
              {lineItems.length > 0 && (
                <div className="border-t pt-8 mt-8">
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">Détails du devis</h3>
                    <p className="text-sm text-gray-600">
                      Configurez les dates et conditions de votre devis
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="issueDate">Date d'émission *</Label>
                      <Input
                        id="issueDate"
                        type="date"
                        value={formData.issueDate}
                        onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                        className={errors.issueDate ? 'border-red-500' : ''}
                      />
                      {errors.issueDate && <p className="text-sm text-red-500 mt-1">{errors.issueDate}</p>}
                    </div>
                    
                    <div>
                      <Label htmlFor="validUntil">Valide jusqu'au</Label>
                      <Input
                        id="validUntil"
                        type="date"
                        value={formData.validUntil}
                        onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Par défaut: +30 jours à partir de la date d'émission
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-6 mt-6">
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
                </div>
              )}
            </>
          )}
          
          {/* Form Actions */}
          {formData.clientId && (
            <div className="flex justify-end gap-2 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/quotes')}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !formData.clientId || lineItems.length === 0}
              >
                {isSubmitting ? 'Création en cours...' : 'Créer le devis'}
              </Button>
            </div>
          )}
        </div>
    </form>
  );
}
