
import React from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Eye, FileText, MoreHorizontal, Trash } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import DocumentStatusBadge from './DocumentStatusBadge';
import { useClient } from '@/context/ClientContext';

interface Document {
  id: string;
  number: string;
  date: string;
  clientId: string;
  status: string;
  totalTTC: number;
}

interface DocumentTableProps {
  documents: Document[];
  type: 'quote' | 'invoice';
  onDelete: (id: string) => void;
  onView: (id: string) => void;
  emptyMessage: string;
}

const DocumentTable: React.FC<DocumentTableProps> = ({
  documents,
  type,
  onDelete,
  onView,
  emptyMessage,
}) => {
  const { clients } = useClient();
  const navigate = useNavigate();

  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.name : 'Client inconnu';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      // Make sure we have a valid date string
      if (!dateString) return 'Date inconnue';
      
      // Parse the date safely
      const date = new Date(dateString);
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'Date invalide';
      }
      
      return format(date, 'dd MMM yyyy', { locale: fr });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Date invalide';
    }
  };

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Numéro</TableHead>
            <TableHead>Date de création</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Montant</TableHead>
            <TableHead className="w-[80px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            documents.map((doc) => (
              <TableRow key={doc.id} className="cursor-pointer hover:bg-muted/50" onClick={() => onView(doc.id)}>
                <TableCell className="font-medium">{doc.number}</TableCell>
                <TableCell>
                  {formatDate(doc.date)}
                </TableCell>
                <TableCell>{getClientName(doc.clientId)}</TableCell>
                <TableCell>
                  <DocumentStatusBadge
                    status={doc.status as any}
                    type={type}
                  />
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(doc.totalTTC)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Menu</span>
                        <MoreHorizontal className="" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        onView(doc.id);
                      }}>
                        <Eye className="mr-2 h-4 w-4" />
                        <span>Voir</span>
                      </DropdownMenuItem>
                      {type === 'quote' && (
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/invoices/new?quoteId=${doc.id}`);
                        }}>
                          <FileText className="mr-2 h-4 w-4" />
                          <span>Créer Facture</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(doc.id);
                        }}
                      >
                        <Trash className="mr-2 h-4 w-4" />
                        <span>Supprimer</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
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
