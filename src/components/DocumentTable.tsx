import React from 'react';
import { Edit, Eye, Archive, MoreHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Quote, Invoice } from '@bizsecure/shared';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import DocumentStatusBadge from './DocumentStatusBadge';
import { useClients } from '@/context/ClientProvider';

// Use a type that combines properties needed for both Quote and Invoice
export type Document = Pick<Quote | Invoice, 'id' | 'number' | 'date' | 'clientId' | 'status' | 'archived'> & {
  totalHT: number;
  totalTTC: number;
};

export interface DocumentTableProps {
  type: 'quote' | 'invoice';
  documents: Document[];
  onView: (id: string) => void;
  onDelete?: (id: string) => Promise<void>;
  onArchive?: (id: string) => Promise<void>;
  onAdditionalAction?: (id: string) => void;
  additionalActionIcon?: React.ReactNode;
  additionalActionTooltip?: string;
  selectedItems?: string[];
  selectMode?: boolean;
}

const DocumentTable: React.FC<DocumentTableProps> = ({
  type,
  documents,
  onView,
  onDelete,
  onArchive,
  onAdditionalAction,
  additionalActionIcon,
  additionalActionTooltip,
  selectedItems = [],
  selectMode = false,
}) => {
  const { clients } = useClients();

  // Filter out archived documents
  const activeDocuments = documents.filter(doc => !doc.archived && doc.status !== 'archived');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd MMMM yyyy', { locale: fr });
  };

  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.name : 'Client inconnu';
  };

  const isSelected = (id: string) => {
    return selectedItems.includes(id);
  };

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            {selectMode && (
              <TableHead className="w-12">
                <span className="sr-only">Sélection</span>
              </TableHead>
            )}
            <TableHead>N°</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Montant HT</TableHead>
            <TableHead className="text-right">Montant TTC</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {activeDocuments.length === 0 ? (
            <TableRow>
              <TableCell colSpan={selectMode ? 8 : 7} className="h-24 text-center">
                Aucun {type === 'quote' ? 'devis' : 'facture'} trouvé
              </TableCell>
            </TableRow>
          ) : (
            activeDocuments.map((doc) => (
              <TableRow 
                key={doc.id} 
                className={selectMode && isSelected(doc.id) ? "bg-muted" : ""}
              >
                {selectMode && (
                  <TableCell>
                    <Checkbox 
                      checked={isSelected(doc.id)}
                      onCheckedChange={() => onAdditionalAction && onAdditionalAction(doc.id)}
                    />
                  </TableCell>
                )}
                <TableCell className="font-medium">{doc.number}</TableCell>
                <TableCell>{formatDate(doc.date)}</TableCell>
                <TableCell>{getClientName(doc.clientId)}</TableCell>
                <TableCell>
                  <DocumentStatusBadge type={type} status={doc.status} />
                </TableCell>
                <TableCell className="text-right">{formatCurrency(doc.totalHT)}</TableCell>
                <TableCell className="text-right">{formatCurrency(doc.totalTTC)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end space-x-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onView(doc.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Voir</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    {onAdditionalAction && additionalActionIcon && !selectMode && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onAdditionalAction(doc.id)}
                            >
                              {additionalActionIcon}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{additionalActionTooltip || 'Action'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}

                    {onArchive && !selectMode && (
                      <AlertDialog>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Archiver</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmation d'archivage</AlertDialogTitle>
                            <AlertDialogDescription>
                              Êtes-vous sûr de vouloir archiver {type === 'quote' ? 'ce devis' : 'cette facture'} ? Vous pourrez le retrouver dans les archives ultérieurement.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => onArchive(doc.id)}
                            >
                              Archiver
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default DocumentTable;
