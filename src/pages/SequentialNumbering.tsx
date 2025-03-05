
import React, { useState } from 'react';
import { PlusCircle, Save, X, Edit, Trash, Loader2 } from 'lucide-react';

import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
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

const SequentialNumbering = () => {
  const { formats, generateNumber, isLoading, error } = useNumbering();
  
  // Helper function to preview a formatted number without incrementing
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
    </DashboardLayout>
  );
};

export default SequentialNumbering;
