
import React, { useState } from 'react';
import { PlusCircle, Save, X, Edit, Trash } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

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
import { useToast } from '@/hooks/use-toast';

const SequentialNumbering = () => {
  const { formats, addFormat, updateFormat, generateNumber } = useNumbering();
  const { toast } = useToast();
  
  const [isEditing, setIsEditing] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    docType: '',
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

  const handleAddFormat = () => {
    if (!formData.docType) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Le type de document est requis."
      });
      return;
    }

    addFormat({
      docType: formData.docType,
      year: formData.year,
      prefix: formData.prefix,
      startNumber: formData.startNumber,
      format: formData.format
    });
    
    // Reset form
    setFormData({
      docType: '',
      year: new Date().getFullYear(),
      prefix: '',
      startNumber: 1,
      format: '{year}-{prefix}-{number:00000}'
    });
    
    toast({
      title: "Format ajouté",
      description: "Le format de numérotation a été ajouté avec succès."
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
      docType: '',
      year: new Date().getFullYear(),
      prefix: '',
      startNumber: 1,
      format: '{year}-{prefix}-{number:00000}'
    });
    setSelectedFormat(null);
    setIsEditing(false);
  };

  const handleUpdate = () => {
    if (selectedFormat && formData.docType) {
      updateFormat(selectedFormat, {
        docType: formData.docType,
        year: formData.year,
        prefix: formData.prefix,
        startNumber: formData.startNumber,
        format: formData.format
      });
      
      setFormData({
        docType: '',
        year: new Date().getFullYear(),
        prefix: '',
        startNumber: 1,
        format: '{year}-{prefix}-{number:00000}'
      });
      setSelectedFormat(null);
      setIsEditing(false);
      
      toast({
        title: "Format mis à jour",
        description: "Le format de numérotation a été mis à jour avec succès."
      });
    }
  };

  const handleGenerateExample = (format: any) => {
    // Don't call generateNumber here as it modifies state which causes re-renders
    // Instead, preview what the number would look like without incrementing
    const previewNumber = previewFormattedNumber(format);
    
    toast({
      title: "Exemple de numérotation",
      description: `${previewNumber}`
    });
  };
  
  // New function to preview a number without incrementing the counter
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

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Gestion de la Numérotation</h1>
          <p className="text-muted-foreground">
            Configurez les formats de numérotation pour vos documents
          </p>
        </div>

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
                  <Input
                    id="docType"
                    name="docType"
                    placeholder="ex: Devis, Facture"
                    value={formData.docType}
                    onChange={handleInputChange}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Identifiant unique pour ce type de document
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
                  />
                </div>
                
                <div>
                  <Label htmlFor="prefix">Préfixe</Label>
                  <Input
                    id="prefix"
                    name="prefix"
                    placeholder="ex: DVS, FACT"
                    value={formData.prefix}
                    onChange={handleInputChange}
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
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Variables: {"{year}"}, {"{prefix}"}, {"{number:00000}"}
                  </p>
                </div>
                
                <div className="flex pt-4 space-x-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" onClick={handleCancelEdit}>
                        <X className="mr-2 h-4 w-4" />
                        Annuler
                      </Button>
                      <Button onClick={handleUpdate}>
                        <Save className="mr-2 h-4 w-4" />
                        Mettre à jour
                      </Button>
                    </>
                  ) : (
                    <Button onClick={handleAddFormat}>
                      <PlusCircle className="mr-2 h-4 w-4" />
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
                              {format.docType}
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
                                >
                                  <span className="sr-only">Exemple</span>
                                  #
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditClick(format.id)}
                                >
                                  <Edit className="h-4 w-4" />
                                  <span className="sr-only">Modifier</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SequentialNumbering;
