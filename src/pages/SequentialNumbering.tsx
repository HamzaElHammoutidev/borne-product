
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
import { useNumbering, DocumentType } from '@/context/NumberingContext';
import { toast } from "sonner";
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const SequentialNumbering = () => {
  const { formats, addFormat, updateFormat, deleteFormat, generateNumber, isLoading, error } = useNumbering();
  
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
      toast("Erreur", {
        description: "Le type de document est requis."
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
    if (confirm("Êtes-vous sûr de vouloir supprimer ce format de numérotation ?")) {
      await deleteFormat(id);
    }
  };

  const handleGenerateExample = async (format: any) => {
    try {
      // Generate a real number
      const generatedNumber = await generateNumber(format.docType);
      
      toast("Exemple de numérotation", {
        description: `${generatedNumber}`
      });
    } catch (error) {
      console.error('Error generating number:', error);
      toast("Erreur", {
        description: "Impossible de générer un exemple"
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
        return 'Devis';
      case 'Invoice':
        return 'Facture';
      default:
        return docType;
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Gestion de la Numérotation</h1>
          <p className="text-muted-foreground">
            Configurez les formats de numérotation pour vos documents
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
                    ? "Modifier le Format de Numérotation" 
                    : "Nouveau Format de Numérotation"}
                </CardTitle>
                <CardDescription>
                  {isEditing 
                    ? "Modifiez les détails du format sélectionné" 
                    : "Définissez un nouveau format de numérotation pour vos documents"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="docType">Type de Document *</Label>
                  <Select 
                    value={formData.docType} 
                    onValueChange={handleSelectChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez un type de document" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Quote">Devis</SelectItem>
                      <SelectItem value="Invoice">Facture</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    Type de document pour cette séquence de numérotation
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="year">Année</Label>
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
                  <Label htmlFor="prefix">Préfixe</Label>
                  <Input
                    id="prefix"
                    name="prefix"
                    placeholder="ex: DEVIS, FACT"
                    value={formData.prefix}
                    onChange={handleInputChange}
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Sera inclus dans le numéro unique (optionnel)
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="startNumber">Numéro de Départ</Label>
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
                  <Label htmlFor="format">Format</Label>
                  <Input
                    id="format"
                    name="format"
                    placeholder="ex: {year}-{prefix}-{number:00000}"
                    value={formData.format}
                    onChange={handleInputChange}
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Variables: {"{year}"}, {"{prefix}"}, {"{number:00000}"}
                  </p>
                </div>
                
                <div className="flex pt-4 space-x-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" onClick={handleCancelEdit} disabled={isLoading}>
                        <X className="mr-2 h-4 w-4" />
                        Annuler
                      </Button>
                      <Button onClick={handleUpdate} disabled={isLoading}>
                        {isLoading ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="mr-2 h-4 w-4" />
                        )}
                        Mettre à jour
                      </Button>
                    </>
                  ) : (
                    <Button onClick={handleAddFormat} disabled={isLoading}>
                      {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <PlusCircle className="mr-2 h-4 w-4" />
                      )}
                      Ajouter
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>Formats de Numérotation</CardTitle>
                <CardDescription>
                  Tous vos formats de numérotation configurés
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
                          <TableHead>Type de Document</TableHead>
                          <TableHead>Format</TableHead>
                          <TableHead>Dernier Numéro</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {formats.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-6">
                              Aucun format de numérotation configuré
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
                                    <span className="sr-only">Exemple</span>
                                    #
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditClick(format.id)}
                                    disabled={isLoading}
                                  >
                                    <Edit className="h-4 w-4" />
                                    <span className="sr-only">Modifier</span>
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDelete(format.id)}
                                    disabled={isLoading}
                                  >
                                    <Trash className="h-4 w-4 text-red-500" />
                                    <span className="sr-only">Supprimer</span>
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
