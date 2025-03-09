import React, { useState } from 'react';
import { PlusCircle, Save, X, Edit, Trash, Loader2 } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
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
import { useNumbering } from '@/context/NumberingContext';
import { DocumentType, NumberingFormat } from '@bizsecure/shared';
import { toast } from "sonner";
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
  
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null);
  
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

  const handleAddFormat = async () => {
    if (!formData.docType) {
      toast(t('common.error'), {
        description: t('numbering.documentTypeRequired')
      });
      return;
    }

    await addFormat({
      docType: formData.docType,
      year: formData.year,
      prefix: formData.prefix,
      startNumber: formData.startNumber,
      format: formData.format
    });
    
    // Reset form
    setFormData({
      docType: 'Quote',
      year: new Date().getFullYear(),
      prefix: '',
      startNumber: 1,
      format: '{year}-{prefix}-{number:00000}'
    });
  };

  const handleEditClick = (id: string) => {
    const format = formats.find(f => f.id === id);
    if (format) {
      setFormData({
        docType: format.docType,
        year: format.year,
        prefix: format.prefix,
        startNumber: format.startNumber,
        format: format.format
      });
      setSelectedFormat(id);
      setIsEditing(true);
    }
  };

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
  };

  const handleUpdate = async () => {
    if (selectedFormat && formData.docType) {
      await updateFormat(selectedFormat, {
        docType: formData.docType,
        year: formData.year,
        prefix: formData.prefix,
        startNumber: formData.startNumber,
        format: formData.format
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
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(t('numbering.confirmDelete'))) {
      await deleteFormat(id);
    }
  };

  const handleGenerateExample = async (format: any) => {
    try {
      // Generate a real number
      const generatedNumber = await generateNumber(format.docType);
      
      toast(t('numbering.preview'), {
        description: `${generatedNumber}`
      });
    } catch (error) {
      console.error('Error generating number:', error);
      toast(t('common.error'), {
        description: t('numbering.previewError')
      });
    }
  };
  
  // Preview a number without incrementing the counter
  const previewFormattedNumber = (format: any): string => {
    let result = format.format;
    
    // Replace year
    result = result.replace("{year}", format.year.toString());
    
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
  const getDocTypeLabel = (docType: DocumentType): string => {
    switch (docType) {
      case 'Quote':
        return t('common.quotes');
      case 'Invoice':
        return t('common.invoices');
      default:
        return docType;
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">{t('numbering.sequentialNumbering')}</h1>
          <p className="text-muted-foreground">
            {t('numbering.configureFormats')}
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>
                  {isEditing 
                    ? t('numbering.editFormat') 
                    : t('numbering.addFormat')}
                </CardTitle>
                <CardDescription>
                  {isEditing 
                    ? t('numbering.editFormatDescription') 
                    : t('numbering.addFormatDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="docType">{t('numbering.documentType')} *</Label>
                  <Select 
                    value={formData.docType} 
                    onValueChange={handleSelectChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('numbering.selectDocumentType')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Quote">{t('common.quotes')}</SelectItem>
                      <SelectItem value="Invoice">{t('common.invoices')}</SelectItem>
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
                    disabled={isLoading}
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
                    disabled={isLoading}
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
                    disabled={isLoading}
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
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('numbering.formatHelp')}
                  </p>
                </div>
                
                <div className="flex pt-4 space-x-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" onClick={handleCancelEdit} disabled={isLoading}>
                        <X className="mr-2 h-4 w-4" />
                        {t('common.cancel')}
                      </Button>
                      <Button onClick={handleUpdate} disabled={isLoading}>
                        {isLoading ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="mr-2 h-4 w-4" />
                        )}
                        {t('common.save')}
                      </Button>
                    </>
                  ) : (
                    <Button onClick={handleAddFormat} disabled={isLoading}>
                      {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <PlusCircle className="mr-2 h-4 w-4" />
                      )}
                      {t('numbering.addFormat')}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>{t('numbering.formats')}</CardTitle>
                <CardDescription>
                  {t('numbering.formatsDescription')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
                
                {!isLoading && (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('numbering.documentType')}</TableHead>
                          <TableHead>{t('numbering.format')}</TableHead>
                          <TableHead>{t('numbering.currentNumber')}</TableHead>
                          <TableHead className="text-right">{t('common.actions')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {formats.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-6">
                              {t('numbering.noFormats')}
                            </TableCell>
                          </TableRow>
                        ) : (
                          formats.map((format) => (
                            <TableRow key={format.id}>
                              <TableCell className="font-medium">
                                {getDocTypeLabel(format.docType)}
                              </TableCell>
                              <TableCell>
                                {format.format}
                              </TableCell>
                              <TableCell>
                                {format.currentNumber - 1 > 0 
                                  ? previewFormattedNumber(format)
                                  : '-'
                                }
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end space-x-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleGenerateExample(format)}
                                    disabled={isLoading}
                                  >
                                    <span className="sr-only">{t('numbering.preview')}</span>
                                    #
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditClick(format.id)}
                                    disabled={isLoading}
                                  >
                                    <Edit className="h-4 w-4" />
                                    <span className="sr-only">{t('common.edit')}</span>
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDelete(format.id)}
                                    disabled={isLoading}
                                  >
                                    <Trash className="h-4 w-4" />
                                    <span className="sr-only">{t('common.delete')}</span>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SequentialNumbering;
