
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Save, Trash2, Edit, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DashboardLayout from "@/components/DashboardLayout";

// Define types for the numbering system
interface NumberingFormat {
  id: string;
  docType: string;
  year: number;
  prefix: string;
  startNumber: number;
  currentNumber: number;
  format: string;
}

// Initial example data
const initialFormats: NumberingFormat[] = [
  {
    id: "1",
    docType: "Quote",
    year: new Date().getFullYear(),
    prefix: "DVS",
    startNumber: 1,
    currentNumber: 1,
    format: "{year}-{prefix}-{number:00000}",
  },
  {
    id: "2",
    docType: "Invoice",
    year: new Date().getFullYear(),
    prefix: "FACT",
    startNumber: 1,
    currentNumber: 1,
    format: "{year}-{prefix}-{number:00000}",
  },
];

// Zod schema for form validation
const formatSchema = z.object({
  docType: z.string().min(1, "Le type de document est requis"),
  year: z.coerce.number().int().min(2000, "L'année doit être au moins 2000").max(2100, "L'année doit être au maximum 2100"),
  prefix: z.string().min(1, "Le préfixe est requis").max(10, "Le préfixe doit avoir au maximum 10 caractères"),
  startNumber: z.coerce.number().int().min(1, "Le numéro de départ doit être au moins 1"),
  format: z.string().min(1, "Le format est requis"),
});

type FormValues = z.infer<typeof formatSchema>;

const SequentialNumbering: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [formats, setFormats] = useState<NumberingFormat[]>(initialFormats);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formatSchema),
    defaultValues: {
      docType: "",
      year: new Date().getFullYear(),
      prefix: "",
      startNumber: 1,
      format: "{year}-{prefix}-{number:00000}",
    },
  });

  // Function to preview the format with the given values
  const previewFormat = (format: string, values: Partial<FormValues>): string => {
    try {
      let result = format;
      
      // Replace year
      result = result.replace("{year}", values.year?.toString() || new Date().getFullYear().toString());
      
      // Replace prefix
      result = result.replace("{prefix}", values.prefix || "");
      
      // Replace number with padding
      const numberMatch = result.match(/{number:(\d+)}/);
      if (numberMatch) {
        const padding = parseInt(numberMatch[1], 10);
        const numberStr = (values.startNumber || 1).toString().padStart(padding, "0");
        result = result.replace(numberMatch[0], numberStr);
      } else {
        result = result.replace("{number}", (values.startNumber || 1).toString());
      }
      
      return result;
    } catch (error) {
      console.error("Error previewing format:", error);
      return "Format error";
    }
  };

  const handleEditFormat = (format: NumberingFormat) => {
    form.reset({
      docType: format.docType,
      year: format.year,
      prefix: format.prefix,
      startNumber: format.startNumber,
      format: format.format,
    });
    setEditingId(format.id);
    setIsAddDialogOpen(true);
  };

  const handleDeleteFormat = (id: string) => {
    setFormats(formats.filter(format => format.id !== id));
    toast({
      title: "Format supprimé",
      description: "Le format de numérotation a été supprimé avec succès.",
    });
  };

  const onSubmit = (data: FormValues) => {
    if (editingId) {
      // Update existing format
      setFormats(
        formats.map(format => 
          format.id === editingId 
            ? { 
                ...format, 
                ...data, 
                currentNumber: data.startNumber 
              } 
            : format
        )
      );
      toast({
        title: "Format mis à jour",
        description: "Le format de numérotation a été mis à jour avec succès.",
      });
    } else {
      // Add new format
      const newFormat: NumberingFormat = {
        id: Date.now().toString(),
        ...data,
        currentNumber: data.startNumber,
      };
      setFormats([...formats, newFormat]);
      toast({
        title: "Format ajouté",
        description: "Le nouveau format de numérotation a été ajouté avec succès.",
      });
    }
    
    // Reset form and close dialog
    form.reset();
    setEditingId(null);
    setIsAddDialogOpen(false);
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/dashboard')}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold">Système de Numérotation Séquentielle</h1>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                form.reset({
                  docType: "",
                  year: new Date().getFullYear(),
                  prefix: "",
                  startNumber: 1,
                  format: "{year}-{prefix}-{number:00000}",
                });
                setEditingId(null);
              }}>
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un Format
              </Button>
            </DialogTrigger>
            
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingId ? "Modifier le Format" : "Nouveau Format de Numérotation"}
                </DialogTitle>
                <DialogDescription>
                  Définissez comment les numéros de documents seront générés.
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="docType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type de Document</FormLabel>
                        <FormControl>
                          <Select 
                            onValueChange={field.onChange} 
                            defaultValue={field.value}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Sélectionner un type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Quote">Devis</SelectItem>
                              <SelectItem value="Invoice">Facture</SelectItem>
                              <SelectItem value="Order">Commande</SelectItem>
                              <SelectItem value="Receipt">Reçu</SelectItem>
                              <SelectItem value="Credit">Avoir</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="year"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Année</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="prefix"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Préfixe</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="startNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Numéro de départ</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="format"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Format</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <p className="text-sm text-muted-foreground mt-1">
                          Utilisez {"{year}"}, {"{prefix}"}, {"{number:00000}"} comme variables
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="bg-muted p-2 rounded-md">
                    <p className="text-sm font-medium">Aperçu:</p>
                    <p className="font-mono text-sm">
                      {previewFormat(
                        form.watch("format") || "{year}-{prefix}-{number:00000}", 
                        form.watch()
                      )}
                    </p>
                  </div>
                  
                  <DialogFooter>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        form.reset();
                        setEditingId(null);
                        setIsAddDialogOpen(false);
                      }}
                    >
                      Annuler
                    </Button>
                    <Button type="submit">
                      <Save className="mr-2 h-4 w-4" />
                      {editingId ? "Mettre à jour" : "Enregistrer"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-card rounded-lg border p-6">
          <h2 className="text-lg font-semibold mb-4">Formats de Numérotation Configurés</h2>
          
          {formats.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Aucun format de numérotation n'a été configuré.</p>
              <p className="text-muted-foreground text-sm mt-2">Ajoutez-en un en cliquant sur le bouton ci-dessus.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type de Document</TableHead>
                  <TableHead>Année</TableHead>
                  <TableHead>Préfixe</TableHead>
                  <TableHead>Numéro de départ</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Exemple</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formats.map((format) => (
                  <TableRow key={format.id}>
                    <TableCell>
                      {format.docType === "Quote" 
                        ? "Devis" 
                        : format.docType === "Invoice" 
                          ? "Facture" 
                          : format.docType === "Order"
                            ? "Commande"
                            : format.docType === "Receipt"
                              ? "Reçu"
                              : format.docType === "Credit"
                                ? "Avoir"
                                : format.docType}
                    </TableCell>
                    <TableCell>{format.year}</TableCell>
                    <TableCell>{format.prefix}</TableCell>
                    <TableCell>{format.startNumber}</TableCell>
                    <TableCell>
                      <code className="bg-muted rounded px-1 py-0.5 text-xs">
                        {format.format}
                      </code>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">
                        {previewFormat(format.format, format)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={() => handleEditFormat(format)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={() => handleDeleteFormat(format.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          
          <div className="mt-6 bg-muted/50 rounded-md p-4">
            <h3 className="font-medium mb-2">Comment configurer les formats</h3>
            <p className="text-sm text-muted-foreground mb-2">
              Utilisez les variables suivantes dans le champ format :
            </p>
            <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
              <li><code>{"{year}"}</code> - Sera remplacé par l'année configurée</li>
              <li><code>{"{prefix}"}</code> - Sera remplacé par le préfixe configuré</li>
              <li><code>{"{number}"}</code> - Sera remplacé par le numéro séquentiel</li>
              <li><code>{"{number:00000}"}</code> - Numéro séquentiel avec padding (ex: 00001)</li>
            </ul>
            <p className="text-sm text-muted-foreground mt-2">
              Exemple: <code>{"{year}-{prefix}-{number:00000}"}</code> donnera 2024-DVS-00001
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SequentialNumbering;
