import React, { useState } from 'react';
import { PlusCircle, Save, X, Edit, Trash, Loader2, AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useNumbering } from '@/context/NumberingContext';
import { toast } from "sonner";
import userDataService from '@/services/userDataService';

// Define types locally to avoid import issues
type DocumentType = 'Quote' | 'Invoice' | 'Credit Note';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslation } from '@/context/TranslationContext';

const SequentialNumbering = () => {
  const { formats, addFormat, updateFormat, deleteFormat, generateNumber, isLoading, error } = useNumbering();
  const { t } = useTranslation();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [formatToDelete, setFormatToDelete] = useState<string | null>(null);
  
  // Check if business context is valid
  const businessId = userDataService.getEnterpriseId();
  const userRole = userDataService.getUserRole();
  const hasValidBusinessContext = businessId && businessId !== 'default-enterprise';
  const isSuperadminWithoutBusiness = userRole === 'superadmin' && !hasValidBusinessContext;
  
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});
  
  // Load and initialize active formats when component mounts or formats change
  React.useEffect(() => {
    console.log('🔄 Initializing active formats...');
    console.log('📊 Formats count:', formats.length);
    console.log('🏢 Business ID:', businessId);
    
    if (formats.length === 0 || !businessId) {
      console.log('⏭️ Skipping initialization (no formats or business ID)');
      return;
    }
    
    // Initialize from backend data (source of truth)
    const newActiveFormats: Record<string, boolean> = {};
    
    formats.forEach(format => {
      // Use the backend's isActive field as source of truth
      newActiveFormats[format.id] = format.isActive === true;
      console.log(`  ${format.isActive ? '✅' : '⬜'} ${format.sequenceType}/${format.prefix}: ${format.isActive ? 'ACTIVE' : 'INACTIVE'}`);
    });
    
    // Group formats by type to verify constraint
    const formatsByType: Record<string, typeof formats> = {};
    formats.forEach(format => {
      if (!formatsByType[format.sequenceType]) {
        formatsByType[format.sequenceType] = [];
      }
      formatsByType[format.sequenceType].push(format);
    });
    
    console.log('📁 Formats grouped by type:', Object.keys(formatsByType));
    
    // Verify each document type has exactly one active format
    Object.entries(formatsByType).forEach(([type, typeFormats]) => {
      const activeFormats = typeFormats.filter(f => newActiveFormats[f.id] === true);
      
      console.log(`  📋 ${type}: ${typeFormats.length} format(s), ${activeFormats.length} active`);
      
      if (activeFormats.length > 1) {
        console.warn(`  ⚠️ WARNING: Multiple active formats for ${type}! This should not happen.`);
      } else if (activeFormats.length === 0 && typeFormats.length > 0) {
        console.warn(`  ⚠️ WARNING: No active format for ${type}!`);
      }
    });
    
    console.log('💾 Final activeFormats from backend:', newActiveFormats);
    setActiveFormats(newActiveFormats);
    
    // Also cache in localStorage for offline reference
    localStorage.setItem(`activeFormats_${businessId}`, JSON.stringify(newActiveFormats));
  }, [formats, businessId]);
  
  const [formData, setFormData] = useState({
    docType: 'Quote' as DocumentType,
    year: new Date().getFullYear(),
    prefix: '',
    startNumber: 1,
    format: '{year}-{prefix}-{number:00000}'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'year' || name === 'startNumber' ? Number(value) : value
    }));
  };

  const handleSelectChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      docType: value as DocumentType
    }));
  };

  /**
   * Handle adding a new numbering format/sequence.
   * 
   * This creates a new numbering sequence via the backend API.
   * The business ID is automatically retrieved from the current user's context.
   * 
   * BUSINESS RULE: New formats are created as inactive if there's already an active format
   * of the same type. This ensures only one format is active per document type.
   */
  const handleAddFormat = async () => {
    if (!formData.docType) {
      toast.error(t('common.error'), {
        description: t('numbering.documentTypeRequired')
      });
      return;
    }

    try {
      // Get the current user's business ID
      const businessId = userDataService.getEnterpriseId();
      if (!businessId) {
        toast.error(t('common.error'), {
          description: 'No business ID found. Please ensure you are logged in.'
        });
        return;
      }

      const sequenceType = formData.docType === 'Credit Note' 
        ? 'CREDIT_NOTE' 
        : formData.docType.toUpperCase();
      
      // Check if there's already an active format for this type
      const existingActiveFormat = formats.find(f => 
        f.sequenceType === sequenceType && activeFormats[f.id] === true
      );
      
      // New format should be inactive if there's already an active one
      const shouldBeActive = !existingActiveFormat;

      await addFormat({
        businessId: businessId,
        sequenceType: sequenceType as 'QUOTE' | 'INVOICE' | 'CREDIT_NOTE',
        prefix: formData.prefix,
        currentNumber: formData.startNumber,
        suffix: '',
        formatPattern: formData.format,
        year: formData.year,
        seqLength: 5,
        assignmentMode: 'ON_ISSUE' as const,
        annualReset: true,
        isActive: shouldBeActive,
        version: 0
      });
      
      // Reset form and close dialog
      setFormData({
        docType: 'Quote',
        year: new Date().getFullYear(),
        prefix: '',
        startNumber: 1,
        format: '{year}-{prefix}-{number:00000}'
      });
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Error adding format:', error);
      toast.error(t('common.error'), {
        description: error instanceof Error ? error.message : 'Failed to add numbering format'
      });
    }
  };

  /**
   * Handle edit button click - populate form with existing sequence data.
   */
  const handleEditClick = (id: string) => {
    const format = formats.find(f => f.id === id);
    if (format) {
      let docType: DocumentType = 'Quote';
      if (format.sequenceType === 'INVOICE') {
        docType = 'Invoice';
      } else if (format.sequenceType === 'CREDIT_NOTE') {
        docType = 'Credit Note';
      } else if (format.sequenceType === 'QUOTE') {
        docType = 'Quote';
      }

      setFormData({
        docType: docType,
        year: format.year || new Date().getFullYear(),
        prefix: format.prefix,
        startNumber: format.currentNumber,
        format: format.formatPattern
      });
      setSelectedFormat(id);
      setIsEditing(true);
      setIsDialogOpen(true);
    }
  };

  /**
   * Cancel editing and reset form to initial state.
   */
  const handleCancelEdit = () => {
    setFormData({
      docType: 'Quote',
      year: new Date().getFullYear(),
      prefix: '',
      startNumber: 1,
      format: '{year}-{prefix}-{number:00000}'
    });
    setSelectedFormat(null);
    setIsEditing(false);
    setIsDialogOpen(false);
  };

  /**
   * Handle updating an existing numbering format/sequence.
   * 
   * Note: The backend may not support all update operations.
   * Refer to the numbering service for supported operations.
   */
  const handleUpdate = async () => {
    if (selectedFormat && formData.docType) {
      try {
        const sequenceType = formData.docType === 'Credit Note' 
          ? 'CREDIT_NOTE' 
          : formData.docType.toUpperCase();

        await updateFormat(selectedFormat, {
          sequenceType: sequenceType as 'QUOTE' | 'INVOICE' | 'CREDIT_NOTE',
          prefix: formData.prefix,
          currentNumber: formData.startNumber,
          suffix: '',
          formatPattern: formData.format,
          year: formData.year
        });
        
        setFormData({
          docType: 'Quote',
          year: new Date().getFullYear(),
          prefix: '',
          startNumber: 1,
          format: '{year}-{prefix}-{number:00000}'
        });
        setSelectedFormat(null);
        setIsEditing(false);
        setIsDialogOpen(false);
      } catch (error) {
        console.error('Error updating format:', error);
        toast.error(t('common.error'), {
          description: error instanceof Error ? error.message : 'Failed to update numbering format'
        });
      }
    }
  };

  const handleDeleteClick = (id: string) => {
    const format = formats.find(f => f.id === id);
    if (!format) return;
    
    // VALIDATION: Prevent deleting the only active format for a document type
    const isActive = activeFormats[id] === true;
    if (isActive) {
      const sameTypeFormats = formats.filter(f => f.sequenceType === format.sequenceType);
      const activeFormatsOfSameType = sameTypeFormats.filter(f => activeFormats[f.id] === true);
      
      if (activeFormatsOfSameType.length <= 1) {
        toast.error('Impossible de supprimer', {
          description: `Ce format est le seul format actif pour les ${getDocTypeLabel(format.sequenceType).toLowerCase()}. Vous devez d'abord créer et activer un autre format avant de supprimer celui-ci.`,
          duration: 6000,
        });
        return;
      }
    }
    
    setFormatToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (formatToDelete) {
      await deleteFormat(formatToDelete);
      setIsDeleteDialogOpen(false);
      setFormatToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsDeleteDialogOpen(false);
    setFormatToDelete(null);
  };

  /**
   * Toggle a format's active status
   * When activating a format, all other formats of the same document type are deactivated
   * This now calls the backend API to persist the change
   * 
   * BUSINESS RULE: At least one format must remain active per document type
   */
  const handleToggleActive = async (formatId: string) => {
    console.log('🔄 Toggle clicked for format:', formatId);
    console.log('📊 Current activeFormats:', activeFormats);
    
    const selectedFormat = formats.find(f => f.id === formatId);
    if (!selectedFormat) {
      console.error('❌ Format not found:', formatId);
      return;
    }

    const currentStatus = activeFormats[formatId] === true;
    console.log('📍 Current status:', currentStatus ? 'ACTIVE' : 'INACTIVE');
    
    // VALIDATION: Prevent deactivating the last active format for a document type
    if (currentStatus) {
      // Count active formats of the same type
      const sameTypeFormats = formats.filter(f => f.sequenceType === selectedFormat.sequenceType);
      const activeFormatsOfSameType = sameTypeFormats.filter(f => activeFormats[f.id] === true);
      
      console.log(`📊 Active formats of type ${selectedFormat.sequenceType}:`, activeFormatsOfSameType.length);
      
      if (activeFormatsOfSameType.length <= 1) {
        toast.error('Impossible de désactiver', {
          description: `Au moins un format doit rester actif pour les ${getDocTypeLabel(selectedFormat.sequenceType).toLowerCase()}. Activez d'abord un autre format avant de désactiver celui-ci.`,
          duration: 5000,
        });
        return;
      }
    }
    
    try {
      // Import the numbering service dynamically to avoid circular dependencies
      const numberingService = (await import('@/services/numberingService')).default;
      
      if (!currentStatus) {
        // Activate this format (backend will deactivate others)
        console.log('➡️ Activating format via API:', formatId);
        await numberingService.activateSequence(businessId, formatId);
        
        // Update local state
        const newActiveFormats = { ...activeFormats };
        
        // Deactivate all formats of the same type locally
        formats.forEach(format => {
          if (format.sequenceType === selectedFormat.sequenceType && format.id !== formatId) {
            console.log('  ❌ Deactivating locally:', format.id, format.prefix);
            newActiveFormats[format.id] = false;
          }
        });
        
        // Activate the selected format locally
        newActiveFormats[formatId] = true;
        console.log('  ✅ Activated:', formatId, selectedFormat.prefix);
        
        setActiveFormats(newActiveFormats);
        localStorage.setItem(`activeFormats_${businessId}`, JSON.stringify(newActiveFormats));
        
        toast.success('Format activé', {
          description: 'Ce format est maintenant actif. Les autres formats du même type ont été désactivés.'
        });
      } else {
        // Deactivate this format (already validated above that it's not the last one)
        console.log('➡️ Deactivating format via API:', formatId);
        await numberingService.deactivateSequence(businessId, formatId);
        
        // Update local state
        const newActiveFormats = { ...activeFormats };
        newActiveFormats[formatId] = false;
        
        setActiveFormats(newActiveFormats);
        localStorage.setItem(`activeFormats_${businessId}`, JSON.stringify(newActiveFormats));
        
        toast.success('Format désactivé', {
          description: 'Ce format est maintenant inactif'
        });
      }
    } catch (error) {
      console.error('❌ Error toggling activation status:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible de modifier le statut du format'
      });
    }
  };

  /**
   * Check if a format is active
   */
  const isFormatActive = (formatId: string): boolean => {
    return activeFormats[formatId] === true;
  };

  const handleGenerateExample = async (format: any) => {
    try {
      // Preview the next number WITHOUT consuming it
      const numberingService = (await import('@/services/numberingService')).default;
      
      // Map sequenceType to API format
      let type: 'quote' | 'invoice' | 'credit_note';
      if (format.sequenceType === 'QUOTE') {
        type = 'quote';
      } else if (format.sequenceType === 'INVOICE') {
        type = 'invoice';
      } else {
        type = 'credit_note';
      }
      
      const previewNumber = await numberingService.previewNextNumber(type, businessId, format.prefix);
      
      toast(t('numbering.preview'), {
        description: `Prochain numéro: ${previewNumber}`
      });
    } catch (error) {
      console.error('Error previewing number:', error);
      toast(t('common.error'), {
        description: error instanceof Error ? error.message : t('numbering.previewError')
      });
    }
  };
  
  // Preview a number without incrementing the counter
  const previewFormattedNumber = (format: any): string => {
    let result = format.formatPattern;
    const year = new Date().getFullYear();
    
    // Replace year
    result = result.replace("{year}", year.toString());
    
    // Replace prefix
    result = result.replace("{prefix}", format.prefix);
    
    // Replace number with padding
    const numberMatch = result.match(/{number:(\d+)}/);
    if (numberMatch) {
      const padding = parseInt(numberMatch[1], 10);
      const numberStr = format.currentNumber.toString().padStart(padding, "0");
      result = result.replace(numberMatch[0], numberStr);
    } else {
      result = result.replace("{number}", format.currentNumber.toString());
    }
    
    return result;
  };

  // Get user-friendly document type label
  const getDocTypeLabel = (sequenceType: string): string => {
    switch (sequenceType) {
      case 'QUOTE':
        return t('common.quotes');
      case 'INVOICE':
        return t('common.invoices');
      case 'CREDIT_NOTE':
        return 'Notes de crédit';
      default:
        return sequenceType;
    }
  };

  // Group formats by document type
  const getFormatsByType = (type: string) => {
    return formats.filter(f => f.sequenceType === type);
  };

  // Get unique document types
  const getUniqueDocTypes = () => {
    const types = new Set(formats.map(f => f.sequenceType));
    return Array.from(types).sort();
  };

  return (
    <div className="container mx-auto py-6">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">{t('numbering.sequentialNumbering')}</h1>
            <p className="text-muted-foreground">
              {t('numbering.configureFormats')}
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                onClick={() => {
                  setIsEditing(false);
                  setSelectedFormat(null);
                  setFormData({
                    docType: 'Quote',
                    year: new Date().getFullYear(),
                    prefix: '',
                    startNumber: 1,
                    format: '{year}-{prefix}-{number:00000}'
                  });
                }}
                disabled={!hasValidBusinessContext}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                {t('numbering.addFormat')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {isEditing 
                    ? t('numbering.editFormat') 
                    : t('numbering.addFormat')}
                </DialogTitle>
                <DialogDescription>
                  {isEditing 
                    ? t('numbering.editFormatDescription') 
                    : t('numbering.addFormatDescription')}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="docType">{t('numbering.documentType')} *</Label>
                  <Select 
                    value={formData.docType} 
                    onValueChange={handleSelectChange}
                    disabled={isLoading || !hasValidBusinessContext}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('numbering.selectDocumentType')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Quote">{t('common.quotes')}</SelectItem>
                      <SelectItem value="Invoice">{t('common.invoices')}</SelectItem>
                      <SelectItem value="Credit Note">Notes de crédit</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('numbering.documentTypeDescription')}
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="year">{t('numbering.year')}</Label>
                  <Input
                    id="year"
                    name="year"
                    type="number"
                    value={formData.year}
                    onChange={handleInputChange}
                    disabled={isLoading || !hasValidBusinessContext}
                  />
                </div>
                
                <div>
                  <Label htmlFor="prefix">{t('numbering.prefix')}</Label>
                  <Input
                    id="prefix"
                    name="prefix"
                    placeholder="ex: DVS, FACT"
                    value={formData.prefix}
                    onChange={handleInputChange}
                    disabled={isLoading || !hasValidBusinessContext}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('numbering.prefixDescription')}
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="startNumber">{t('numbering.startNumber')}</Label>
                  <Input
                    id="startNumber"
                    name="startNumber"
                    type="number"
                    min="1"
                    value={formData.startNumber}
                    onChange={handleInputChange}
                    disabled={isLoading || !hasValidBusinessContext}
                  />
                </div>
                
                <div>
                  <Label htmlFor="format">{t('numbering.format')}</Label>
                  <Input
                    id="format"
                    name="format"
                    placeholder="ex: {year}-{prefix}-{number:00000}"
                    value={formData.format}
                    onChange={handleInputChange}
                    disabled={isLoading || !hasValidBusinessContext}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('numbering.formatHelp')}
                  </p>
                </div>
              </div>
              <DialogFooter>
                {isEditing ? (
                  <>
                    <Button variant="outline" onClick={handleCancelEdit} disabled={isLoading || !hasValidBusinessContext}>
                      {t('common.cancel')}
                    </Button>
                    <Button onClick={handleUpdate} disabled={isLoading || !hasValidBusinessContext}>
                      {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : null}
                      {t('common.save')}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isLoading}>
                      {t('common.cancel')}
                    </Button>
                    <Button onClick={handleAddFormat} disabled={isLoading || !hasValidBusinessContext}>
                      {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : null}
                      {t('numbering.addFormat')}
                    </Button>
                  </>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              {error}
              {isSuperadminWithoutBusiness && (
                <>
                  <br />
                  <strong className="mt-2 inline-block">
                    👉 Please select a business from the dropdown menu at the top right of the page.
                  </strong>
                </>
              )}
            </AlertDescription>
          </Alert>
        )}

        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {!isLoading && formats.length === 0 && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-muted-foreground">
                <p className="mb-2">{t('numbering.noFormats')}</p>
                <p className="text-sm">Cliquez sur le bouton "Ajouter un format" pour créer votre premier format de numérotation.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {!isLoading && formats.length > 0 && (
          <div className="space-y-6">
            {getUniqueDocTypes().map((docType) => {
              const typeFormats = getFormatsByType(docType);
              return (
                <Card key={docType}>
                  <CardHeader>
                    <CardTitle>{getDocTypeLabel(docType)}</CardTitle>
                    <CardDescription>
                      Formats de numérotation pour {getDocTypeLabel(docType).toLowerCase()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Préfixe</TableHead>
                            <TableHead>{t('numbering.format')}</TableHead>
                            <TableHead>{t('numbering.currentNumber')}</TableHead>
                            <TableHead>Statut</TableHead>
                            <TableHead className="text-right">{t('common.actions')}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {typeFormats.map((format) => (
                            <TableRow key={format.id}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono bg-muted px-2 py-1 rounded text-sm">
                                    {format.prefix || '-'}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <code className="text-xs">{format.formatPattern}</code>
                              </TableCell>
                              <TableCell>
                                {format.currentNumber > 0 
                                  ? previewFormattedNumber(format)
                                  : '-'
                                }
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant={isFormatActive(format.id) ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => handleToggleActive(format.id)}
                                  disabled={isLoading || !hasValidBusinessContext}
                                  className="h-7 px-3 text-xs"
                                >
                                  {isFormatActive(format.id) ? (
                                    <span className="font-medium">Actif</span>
                                  ) : (
                                    <span>Inactif</span>
                                  )}
                                </Button>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end space-x-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleGenerateExample(format)}
                                    disabled={isLoading || !hasValidBusinessContext}
                                    title={!hasValidBusinessContext ? 'Select a business first' : 'Generate example'}
                                  >
                                    <span className="sr-only">{t('numbering.preview')}</span>
                                    #
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditClick(format.id)}
                                    disabled={isLoading || !hasValidBusinessContext}
                                    title={!hasValidBusinessContext ? 'Select a business first' : 'Edit'}
                                  >
                                    <Edit className="h-4 w-4" />
                                    <span className="sr-only">{t('common.edit')}</span>
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteClick(format.id)}
                                    disabled={isLoading || !hasValidBusinessContext}
                                    title={!hasValidBusinessContext ? 'Select a business first' : 'Delete'}
                                  >
                                    <Trash className="h-4 w-4" />
                                    <span className="sr-only">{t('common.delete')}</span>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <DialogTitle className="text-lg">Confirmer la suppression</DialogTitle>
                  <DialogDescription className="text-sm mt-1">
                    Cette action est irréversible
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-muted-foreground">
                Êtes-vous sûr de vouloir supprimer ce format de numérotation ? 
                Cette action ne peut pas être annulée et toutes les données associées seront définitivement perdues.
              </p>
              {formatToDelete && formats.find(f => f.id === formatToDelete) && (
                <div className="mt-4 rounded-lg border bg-muted/50 p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Format à supprimer :</p>
                  <p className="text-sm font-mono">
                    {formats.find(f => f.id === formatToDelete)?.prefix} - {formats.find(f => f.id === formatToDelete)?.formatPattern}
                  </p>
                </div>
              )}
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={handleCancelDelete}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmDelete}
                disabled={isLoading}
                className="bg-red-600 hover:bg-red-700"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash className="mr-2 h-4 w-4" />
                    Supprimer définitivement
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
  );
};

export default SequentialNumbering;
