import { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ArrowUpDown, ArrowUp, ArrowDown, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Column<T> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  className?: string;
  width?: string;
  sortable?: boolean;
  sortKey?: keyof T;
  searchable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}

type SortDirection = 'asc' | 'desc' | null;

export function DataTable<T extends { id: string }>({
  columns,
  data,
  onRowClick,
  emptyMessage = 'Tidak ada data',
  searchable = true,
  searchPlaceholder = 'Cari data...',
}: DataTableProps<T>) {
  const [sortColumn, setSortColumn] = useState<keyof T | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSort = (column: Column<T>) => {
    const key = column.sortKey || (typeof column.accessor === 'string' ? column.accessor : null);
    if (!key || column.sortable === false) return;

    if (sortColumn === key) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortColumn(null);
        setSortDirection(null);
      } else {
        setSortDirection('asc');
      }
    } else {
      setSortColumn(key);
      setSortDirection('asc');
    }
  };

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;

    const query = searchQuery.toLowerCase().trim();
    
    return data.filter((row) => {
      return columns.some((column) => {
        if (column.searchable === false) return false;
        
        let value: unknown;
        if (typeof column.accessor === 'function') {
          value = column.accessor(row);
        } else {
          value = row[column.accessor];
        }
        
        if (value === null || value === undefined) return false;
        
        return String(value).toLowerCase().includes(query);
      });
    });
  }, [data, searchQuery, columns]);

  const sortedData = useMemo(() => {
    if (!sortColumn || !sortDirection) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue, 'id');
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      } else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime();
      } else {
        comparison = String(aValue).localeCompare(String(bValue), 'id');
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [filteredData, sortColumn, sortDirection]);

  const getSortIcon = (column: Column<T>) => {
    const key = column.sortKey || (typeof column.accessor === 'string' ? column.accessor : null);
    if (!key || column.sortable === false) return null;

    if (sortColumn !== key) {
      return <ArrowUpDown className="ml-1 h-3 w-3 opacity-50" />;
    }
    if (sortDirection === 'asc') {
      return <ArrowUp className="ml-1 h-3 w-3 text-primary" />;
    }
    return <ArrowDown className="ml-1 h-3 w-3 text-primary" />;
  };

  const isSortable = (column: Column<T>) => {
    if (column.sortable === false) return false;
    return column.sortKey || typeof column.accessor === 'string';
  };

  return (
    <div className="space-y-3">
      {searchable && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
              onClick={() => setSearchQuery('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
      
      <div className="rounded-md border border-border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="w-full">
            <TableHeader>
              <TableRow className="bg-muted/80 hover:bg-muted/80 border-b border-border">
                {columns.map((column, index) => (
                  <TableHead
                    key={index}
                    className={cn(
                      'font-semibold text-foreground text-xs uppercase tracking-wide py-2.5 px-3 border-r border-border/40 last:border-r-0 whitespace-nowrap bg-muted/80',
                      isSortable(column) && 'cursor-pointer hover:bg-muted select-none',
                      column.className
                    )}
                    style={{ width: column.width }}
                    onClick={() => isSortable(column) && handleSort(column)}
                  >
                    <div className="flex items-center">
                      {column.header}
                      {getSortIcon(column)}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-20 text-center text-muted-foreground bg-muted/20"
                  >
                    {searchQuery ? 'Tidak ada data yang cocok' : emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                sortedData.map((row, rowIndex) => (
                  <TableRow
                    key={row.id}
                    onClick={() => onRowClick?.(row)}
                    className={cn(
                      'transition-colors border-b border-border/60',
                      rowIndex % 2 === 0 ? 'bg-background' : 'bg-muted/20',
                      onRowClick && 'cursor-pointer hover:bg-accent/40'
                    )}
                  >
                    {columns.map((column, colIndex) => (
                      <TableCell 
                        key={colIndex} 
                        className={cn(
                          'py-2 px-3 text-sm border-r border-border/30 last:border-r-0',
                          column.className
                        )}
                      >
                        {typeof column.accessor === 'function'
                          ? column.accessor(row)
                          : (row[column.accessor] as React.ReactNode)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {sortedData.length > 0 && (
          <div className="bg-muted/40 border-t border-border px-3 py-1.5 text-xs text-muted-foreground">
            {searchQuery ? `Ditemukan: ${sortedData.length} dari ${data.length} data` : `Total: ${sortedData.length} data`}
          </div>
        )}
      </div>
    </div>
  );
}
