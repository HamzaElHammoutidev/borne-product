import React, { useState, useEffect } from 'react';
import { Plus, TrendingUp, TrendingDown, Package, Search, Filter } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Badge } from '@/shared/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import stockService, { StockMovement, MovementType } from '@/shared/services/stockService';
import { toast } from 'sonner';
import StockMovementDialog from './StockMovementDialog';
import StockAdjustmentDialog from './StockAdjustmentDialog';

const StockMovementList: React.FC = () => {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [filteredMovements, setFilteredMovements] = useState<StockMovement[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [isMovementDialogOpen, setIsMovementDialogOpen] = useState(false);
  const [isAdjustmentDialogOpen, setIsAdjustmentDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadMovements();
  }, [currentPage]);

  useEffect(() => {
    filterMovements();
  }, [searchQuery, typeFilter, movements]);

  const loadMovements = async () => {
    try {
      setLoading(true);
      const response = await stockService.getStockMovements({
        page: currentPage,
        size: 50,
        sortBy: 'movementDate',
        sortDirection: 'desc',
      });
      setMovements(response.movements);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to load stock movements:', error);
      toast.error('Failed to load stock movements');
    } finally {
      setLoading(false);
    }
  };

  const filterMovements = () => {
    let filtered = [...movements];

    // Filter by type
    if (typeFilter !== 'all') {
      filtered = filtered.filter(m => m.movementType === typeFilter);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(m =>
        m.productName?.toLowerCase().includes(query) ||
        m.productCode?.toLowerCase().includes(query) ||
        m.reference?.toLowerCase().includes(query) ||
        m.notes?.toLowerCase().includes(query)
      );
    }

    setFilteredMovements(filtered);
  };

  const getMovementTypeColor = (type: MovementType): string => {
    const incoming = stockService.isIncomingMovement(type);
    return incoming ? 'text-green-600' : 'text-red-600';
  };

  const getMovementTypeBadge = (type: MovementType, display: string) => {
    const incoming = stockService.isIncomingMovement(type);
    return (
      <Badge variant={incoming ? 'default' : 'destructive'} className="gap-1">
        {incoming ? (
          <TrendingUp className="w-3 h-3" />
        ) : (
          <TrendingDown className="w-3 h-3" />
        )}
        {display}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatQuantity = (quantity: number, type: MovementType) => {
    const incoming = stockService.isIncomingMovement(type);
    const sign = incoming ? '+' : '-';
    return `${sign}${Math.abs(quantity)}`;
  };

  if (loading && currentPage === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Stock Movements</h2>
          <p className="text-muted-foreground">
            Track all inventory changes and movements
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsAdjustmentDialogOpen(true)}>
            Adjust Stock
          </Button>
          <Button onClick={() => setIsMovementDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Movement
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search by product, reference, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[200px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="PURCHASE">Purchase</SelectItem>
                <SelectItem value="SALE">Sale</SelectItem>
                <SelectItem value="RETURN_CUSTOMER">Customer Return</SelectItem>
                <SelectItem value="RETURN_SUPPLIER">Supplier Return</SelectItem>
                <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
                <SelectItem value="ADJUSTMENT_IN">Adjustment In</SelectItem>
                <SelectItem value="ADJUSTMENT_OUT">Adjustment Out</SelectItem>
                <SelectItem value="LOSS">Loss/Damage</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Movements Table */}
      {filteredMovements.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No movements found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery || typeFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Record your first stock movement'}
            </p>
            {!searchQuery && typeFilter === 'all' && (
              <Button onClick={() => setIsMovementDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Movement
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Previous</TableHead>
                  <TableHead className="text-right">New</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>User</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMovements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell className="text-xs">
                      {formatDate(movement.movementDate)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{movement.productName}</div>
                        {movement.productCode && (
                          <div className="text-xs text-muted-foreground">
                            {movement.productCode}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getMovementTypeBadge(
                        movement.movementType,
                        movement.movementTypeDisplay
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={getMovementTypeColor(movement.movementType)}>
                        <strong>
                          {formatQuantity(movement.quantity, movement.movementType)}
                        </strong>
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {movement.previousQuantity}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {movement.newQuantity}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[200px]">
                        {movement.reference && (
                          <div className="text-sm truncate">{movement.reference}</div>
                        )}
                        {movement.notes && (
                          <div className="text-xs text-muted-foreground truncate">
                            {movement.notes}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {movement.userName || 'Unknown'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
            disabled={currentPage === 0}
          >
            Previous
          </Button>
          <span className="flex items-center px-4">
            Page {currentPage + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
          >
            Next
          </Button>
        </div>
      )}

      {/* Dialogs */}
      <StockMovementDialog
        open={isMovementDialogOpen}
        onClose={(shouldRefresh) => {
          setIsMovementDialogOpen(false);
          if (shouldRefresh) loadMovements();
        }}
      />

      <StockAdjustmentDialog
        open={isAdjustmentDialogOpen}
        onClose={(shouldRefresh) => {
          setIsAdjustmentDialogOpen(false);
          if (shouldRefresh) loadMovements();
        }}
      />
    </div>
  );
};

export default StockMovementList;

