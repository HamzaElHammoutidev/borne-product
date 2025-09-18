import React, { useState, useEffect, useRef } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { MoreHorizontal, Search, ChevronLeft, ChevronRight } from 'lucide-react';

export interface Column<T> {
  header: string;
  accessorKey: keyof T | ((row: T) => React.ReactNode);
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
}

export interface Action<T> {
  label: string;
  onClick: (row: T) => void;
  icon?: React.ReactNode;
  isVisible?: (row: T) => boolean;
}

export interface BulkAction<T> {
  label: string;
  onClick: (selectedRows: T[]) => void;
  icon?: React.ReactNode;
  isVisible?: (selectedRows: T[]) => boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  actions?: Action<T>[];
  bulkActions?: BulkAction<T>[];
  isLoading?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  pagination?: boolean;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  keyExtractor: (row: T) => string | number;
  selectable?: boolean;
  onSelectionChange?: (selectedRows: T[]) => void;
}

export function DataTable<T>({
  data,
  columns,
  actions,
  bulkActions,
  isLoading = false,
  searchable = false,
  searchPlaceholder = 'Search...',
  pagination = false,
  pageSize = 10,
  onRowClick,
  keyExtractor,
  selectable = false,
  onSelectionChange,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: keyof T | null; direction: 'asc' | 'desc' | null }>({
    key: null,
    direction: null,
  });
  const [selectedRowIds, setSelectedRowIds] = useState<Record<string | number, boolean>>({});
  
  // Use a ref to track if this is the initial render
  const isInitialRender = useRef(true);

  // Filter data based on search term
  const filteredData = searchable && searchTerm
    ? data.filter((row) => {
        return Object.values(row).some((value) => {
          if (value === null || value === undefined) return false;
          return String(value).toLowerCase().includes(searchTerm.toLowerCase());
        });
      })
    : data;

  // Sort data if sort config is set
  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortConfig.key || !sortConfig.direction) return 0;
    
    const aValue = a[sortConfig.key];
    const bValue = b[sortConfig.key];
    
    if (aValue === bValue) return 0;
    
    const comparison = aValue < bValue ? -1 : 1;
    return sortConfig.direction === 'asc' ? comparison : -comparison;
  });

  // Paginate data
  const totalPages = pagination ? Math.ceil(sortedData.length / pageSize) : 1;
  const paginatedData = pagination
    ? sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : sortedData;

  // Reset pagination when data or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [data, searchTerm]);

  // Reset selection when data changes completely (not on initial render)
  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }
    
    // Only reset selection if the data IDs have changed significantly
    const currentIds = new Set(data.map(item => keyExtractorRef.current(item)));
    const selectedIds = Object.keys(selectedRowIds).filter(id => selectedRowIds[id]);
    
    // If none of the selected IDs exist in the new data, reset selection
    const anySelectedStillExists = selectedIds.some(id => currentIds.has(id));
    
    if (!anySelectedStillExists && selectedIds.length > 0) {
      setSelectedRowIds({});
    }
  }, [data]); // Only depend on data

  // Use refs to store the latest callbacks to avoid dependency issues
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;
  
  const keyExtractorRef = useRef(keyExtractor);
  keyExtractorRef.current = keyExtractor;

  // Notify parent component of selection changes
  useEffect(() => {
    if (onSelectionChangeRef.current) {
      const selectedRows = data.filter(row => {
        const id = keyExtractorRef.current(row);
        return selectedRowIds[id] === true;
      });
      onSelectionChangeRef.current(selectedRows);
    }
  }, [selectedRowIds]); // Only depend on selectedRowIds to avoid infinite loops

  // Handle sort
  const handleSort = (key: keyof T) => {
    let direction: 'asc' | 'desc' | null = 'asc';
    
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'asc') {
        direction = 'desc';
      } else if (sortConfig.direction === 'desc') {
        direction = null;
      }
    }
    
    setSortConfig({ key: direction ? key : null, direction });
  };

  // Handle pagination
  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  // Handle row selection
  const handleSelectRow = (id: string | number, checked: boolean) => {
    setSelectedRowIds(prev => {
      const newState = { ...prev };
      newState[id] = checked;
      return newState;
    });
  };

  // Handle select all rows on current page
  const handleSelectAll = (checked: boolean) => {
    setSelectedRowIds(prev => {
      const newState = { ...prev };
      
      paginatedData.forEach(row => {
        const id = keyExtractor(row);
        newState[id] = checked;
      });
      
      return newState;
    });
  };

  // Check if all rows on current page are selected
  const areAllSelected = paginatedData.length > 0 && 
    paginatedData.every(row => selectedRowIds[keyExtractor(row)] === true);

  // Get selected rows count
  const selectedCount = Object.values(selectedRowIds).filter(Boolean).length;

  // Get selected rows for bulk actions
  const getSelectedRows = () => {
    return data.filter(row => selectedRowIds[keyExtractor(row)] === true);
  };


  // Render loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        {searchable && (
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder={searchPlaceholder}
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        )}
        
        {selectable && bulkActions && bulkActions.length > 0 && selectedCount > 0 && (
          <div className="flex items-center space-x-2 ml-auto">
            <span className="text-sm text-muted-foreground">
              {selectedCount} selected
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {bulkActions
                  .filter(action => !action.isVisible || action.isVisible(getSelectedRows()))
                  .map((action, actionIndex) => (
                    <DropdownMenuItem
                      key={actionIndex}
                      onClick={() => {
                        action.onClick(getSelectedRows());
                      }}
                    >
                      {action.icon && <span className="mr-2">{action.icon}</span>}
                      {action.label}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className="w-[40px]">
                  <Checkbox 
                    checked={areAllSelected && paginatedData.length > 0}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all"
                  />
                </TableHead>
              )}
              {columns.map((column, index) => (
                <TableHead 
                  key={index}
                  className={column.sortable ? 'cursor-pointer select-none' : ''}
                  onClick={() => {
                    if (column.sortable && typeof column.accessorKey === 'string') {
                      handleSort(column.accessorKey as keyof T);
                    }
                  }}
                >
                  <div className="flex items-center space-x-1">
                    <span>{column.header}</span>
                    {column.sortable && typeof column.accessorKey === 'string' && sortConfig.key === column.accessorKey && (
                      <span className="ml-1">
                        {sortConfig.direction === 'asc' ? '↑' : sortConfig.direction === 'desc' ? '↓' : ''}
                      </span>
                    )}
                  </div>
                </TableHead>
              ))}
              {actions && actions.length > 0 && <TableHead className="w-[80px]">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell 
                  colSpan={
                    columns.length + 
                    (actions && actions.length > 0 ? 1 : 0) + 
                    (selectable ? 1 : 0)
                  } 
                  className="h-24 text-center"
                >
                  No results found.
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((row) => {
                const rowId = keyExtractor(row);
                const isSelected = !!selectedRowIds[rowId];
                
                return (
                  <TableRow 
                    key={rowId} 
                    className={`${onRowClick ? 'cursor-pointer hover:bg-muted/50' : ''} ${isSelected ? 'bg-muted/30' : ''}`}
                    onClick={onRowClick && !selectable ? () => onRowClick(row) : undefined}
                  >
                    {selectable && (
                      <TableCell className="w-[40px]" onClick={(e) => e.stopPropagation()}>
                        <Checkbox 
                          checked={isSelected}
                          onCheckedChange={(checked) => {
                            handleSelectRow(rowId, !!checked);
                          }}
                          aria-label={`Select row ${rowId}`}
                        />
                      </TableCell>
                    )}
                    {columns.map((column, cellIndex) => (
                      <TableCell 
                        key={cellIndex}
                        onClick={onRowClick && selectable ? () => onRowClick(row) : undefined}
                      >
                        {column.cell 
                          ? column.cell(row)
                          : typeof column.accessorKey === 'function'
                            ? column.accessorKey(row)
                            : String(row[column.accessorKey] || '')}
                      </TableCell>
                    ))}
                    {actions && actions.length > 0 && (
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {actions
                              .filter(action => !action.isVisible || action.isVisible(row))
                              .map((action, actionIndex) => (
                                <DropdownMenuItem
                                  key={actionIndex}
                                  onClick={() => action.onClick(row)}
                                >
                                  {action.icon && <span className="mr-2">{action.icon}</span>}
                                  {action.label}
                                </DropdownMenuItem>
                              ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filteredData.length)} of {filteredData.length} entries
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviousPage}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous page</span>
            </Button>
            <div className="text-sm font-medium">
              Page {currentPage} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next page</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
} 