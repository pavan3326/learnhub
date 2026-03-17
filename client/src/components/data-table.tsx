import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  X,
  SlidersHorizontal,
  Download,
  RefreshCw,
} from "lucide-react";
import { useState, useMemo, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  filterOptions?: { label: string; value: string }[];
  className?: string;
  width?: string;
  align?: "left" | "center" | "right";
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
  emptyDescription?: string;
  testIdPrefix?: string;
  maxHeight?: string;
  stickyHeader?: boolean;
  showColumnFilters?: boolean;
  onRefresh?: () => void;
  onExport?: () => void;
  title?: string;
  description?: string;
  toolbar?: React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  isLoading = false,
  searchable = true,
  searchPlaceholder = "Search across all columns...",
  pageSizeOptions = [10, 25, 50, 100],
  defaultPageSize = 10,
  onRowClick,
  emptyMessage = "No results found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  testIdPrefix = "table",
  maxHeight = "600px",
  stickyHeader = true,
  showColumnFilters = true,
  onRefresh,
  onExport,
  title,
  description,
  toolbar,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  const [columnSearches, setColumnSearches] = useState<Record<string, string>>({});

  const activeFilterCount = useMemo(() => {
    return Object.values(columnFilters).filter(Boolean).length +
      Object.values(columnSearches).filter(Boolean).length;
  }, [columnFilters, columnSearches]);

  const filteredData = useMemo(() => {
    let result = data;

    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter((item) =>
        Object.values(item).some((value) =>
          String(value).toLowerCase().includes(searchLower)
        )
      );
    }

    Object.entries(columnFilters).forEach(([key, value]) => {
      if (value) {
        result = result.filter((item) => {
          const itemValue = (item as Record<string, unknown>)[key];
          return String(itemValue) === value;
        });
      }
    });

    Object.entries(columnSearches).forEach(([key, searchValue]) => {
      if (searchValue) {
        const searchLower = searchValue.toLowerCase();
        result = result.filter((item) => {
          const itemValue = (item as Record<string, unknown>)[key];
          return String(itemValue).toLowerCase().includes(searchLower);
        });
      }
    });

    return result;
  }, [data, search, columnFilters, columnSearches]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[sortKey];
      const bVal = (b as Record<string, unknown>)[sortKey];
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      const comparison = aVal < bVal ? -1 : 1;
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filteredData, sortKey, sortDirection]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const totalPages = Math.ceil(sortedData.length / pageSize);
  const startItem = sortedData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(currentPage * pageSize, sortedData.length);

  const handleSort = useCallback((key: string) => {
    if (sortKey === key) {
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else {
        setSortKey(null);
        setSortDirection("asc");
      }
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  }, [sortKey, sortDirection]);

  const handleColumnFilter = useCallback((key: string, value: string) => {
    setColumnFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, []);

  const handleColumnSearch = useCallback((key: string, value: string) => {
    setColumnSearches((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearch("");
    setColumnFilters({});
    setColumnSearches({});
    setSortKey(null);
    setSortDirection("asc");
    setCurrentPage(1);
  }, []);

  const getValue = (item: T, key: keyof T | string): unknown => {
    if (typeof key === "string" && key.includes(".")) {
      return key.split(".").reduce<unknown>((obj, k) => (obj as Record<string, unknown>)?.[k], item as unknown);
    }
    return (item as Record<string, unknown>)[key as string];
  };

  const getSortIcon = (key: string) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />;
    return sortDirection === "asc" 
      ? <ArrowUp className="h-3.5 w-3.5 text-primary" />
      : <ArrowDown className="h-3.5 w-3.5 text-primary" />;
  };

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid={`${testIdPrefix}-loading`}>
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {columns.map((col) => (
                  <TableHead key={String(col.key)}>
                    <Skeleton className="h-4 w-24" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((col) => (
                    <TableCell key={String(col.key)}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid={testIdPrefix}>
      {(title || description) && (
        <div className="mb-2">
          {title && <h3 className="text-lg font-semibold">{title}</h3>}
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {searchable && (
            <div className="relative flex-1 sm:flex-none sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9 pr-8"
                data-testid={`${testIdPrefix}-search`}
              />
              {search && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  data-testid={`${testIdPrefix}-clear-search`}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          )}

          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="gap-1 text-muted-foreground hover:text-foreground"
              data-testid={`${testIdPrefix}-clear-filters`}
            >
              <X className="h-3.5 w-3.5" />
              Clear {activeFilterCount} filter{activeFilterCount > 1 ? "s" : ""}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {toolbar}

          {onRefresh && (
            <Button
              variant="outline"
              size="icon"
              onClick={onRefresh}
              data-testid={`${testIdPrefix}-refresh`}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}

          {onExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={onExport}
              className="gap-2"
              data-testid={`${testIdPrefix}-export`}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          )}

          <div className="flex items-center gap-2 border-l pl-2 ml-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Rows:</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => {
                setPageSize(Number(val));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[70px] h-9" data-testid={`${testIdPrefix}-page-size`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div 
        className={cn(
          "border rounded-lg overflow-hidden bg-card",
          stickyHeader && "relative"
        )}
      >
        <div 
          className={cn(
            "overflow-x-auto overflow-y-auto",
            stickyHeader && `max-h-[${maxHeight}]`
          )}
          style={stickyHeader ? { maxHeight } : undefined}
        >
          <Table className="min-w-[800px]">
            <TableHeader className={cn(stickyHeader && "sticky top-0 z-10 bg-card")}>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                {columns.map((col) => {
                  const colKey = String(col.key);
                  const isSorted = sortKey === colKey;
                  const hasFilter = columnFilters[colKey] || columnSearches[colKey];

                  return (
                    <TableHead
                      key={colKey}
                      className={cn(
                        "font-semibold text-foreground whitespace-nowrap",
                        col.className,
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right"
                      )}
                      style={col.width ? { width: col.width } : undefined}
                    >
                      <div className="flex items-center gap-1">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={cn(
                                "-ml-3 h-8 gap-1 font-semibold",
                                (isSorted || hasFilter) && "text-primary"
                              )}
                              data-testid={`${testIdPrefix}-col-${colKey}`}
                            >
                              {col.header}
                              {col.sortable !== false && getSortIcon(colKey)}
                              {hasFilter && (
                                <Badge variant="secondary" className="h-4 w-4 p-0 text-[10px] flex items-center justify-center">
                                  <Filter className="h-2.5 w-2.5" />
                                </Badge>
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-56">
                            {col.sortable !== false && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSortKey(colKey);
                                    setSortDirection("asc");
                                  }}
                                  className={cn(
                                    sortKey === colKey && sortDirection === "asc" && "bg-accent"
                                  )}
                                >
                                  <ArrowUp className="h-4 w-4 mr-2" />
                                  Sort Ascending
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSortKey(colKey);
                                    setSortDirection("desc");
                                  }}
                                  className={cn(
                                    sortKey === colKey && sortDirection === "desc" && "bg-accent"
                                  )}
                                >
                                  <ArrowDown className="h-4 w-4 mr-2" />
                                  Sort Descending
                                </DropdownMenuItem>
                                {isSorted && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSortKey(null);
                                      setSortDirection("asc");
                                    }}
                                  >
                                    <X className="h-4 w-4 mr-2" />
                                    Clear Sort
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                              </>
                            )}

                            {showColumnFilters && col.filterable !== false && (
                              <>
                                {col.filterOptions ? (
                                  <>
                                    <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                                      Filter by value
                                    </div>
                                    {col.filterOptions.map((opt) => (
                                      <DropdownMenuItem
                                        key={opt.value}
                                        onClick={() => handleColumnFilter(colKey, opt.value)}
                                        className={cn(
                                          columnFilters[colKey] === opt.value && "bg-accent"
                                        )}
                                      >
                                        {opt.label}
                                      </DropdownMenuItem>
                                    ))}
                                    {columnFilters[colKey] && (
                                      <DropdownMenuItem
                                        onClick={() => handleColumnFilter(colKey, "")}
                                      >
                                        <X className="h-4 w-4 mr-2" />
                                        Clear Filter
                                      </DropdownMenuItem>
                                    )}
                                  </>
                                ) : (
                                  <div className="p-2">
                                    <div className="text-xs font-medium text-muted-foreground mb-2">
                                      Search in column
                                    </div>
                                    <div className="flex gap-1">
                                      <Input
                                        placeholder={`Filter ${col.header}...`}
                                        value={columnSearches[colKey] || ""}
                                        onChange={(e) => handleColumnSearch(colKey, e.target.value)}
                                        className="h-8 text-sm"
                                        data-testid={`${testIdPrefix}-filter-${colKey}`}
                                      />
                                      {columnSearches[colKey] && (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() => handleColumnSearch(colKey, "")}
                                        >
                                          <X className="h-3 w-3" />
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-48 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 py-8">
                      <SlidersHorizontal className="h-10 w-10 text-muted-foreground/50" />
                      <p className="text-lg font-medium text-muted-foreground">{emptyMessage}</p>
                      <p className="text-sm text-muted-foreground/70">{emptyDescription}</p>
                      {(search || activeFilterCount > 0) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={clearAllFilters}
                          className="mt-2"
                          data-testid={`${testIdPrefix}-empty-clear-filters`}
                        >
                          Clear all filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((item) => (
                  <TableRow
                    key={item.id}
                    className={cn(
                      "transition-colors",
                      onRowClick && "cursor-pointer hover:bg-muted/50"
                    )}
                    onClick={() => onRowClick?.(item)}
                    data-testid={`${testIdPrefix}-row-${item.id}`}
                  >
                    {columns.map((col) => (
                      <TableCell
                        key={String(col.key)}
                        className={cn(
                          col.className,
                          col.align === "center" && "text-center",
                          col.align === "right" && "text-right"
                        )}
                      >
                        {col.render
                          ? col.render(item)
                          : String(getValue(item, col.key) ?? "")}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-1">
        <p className="text-sm text-muted-foreground">
          {sortedData.length > 0 ? (
            <>
              Showing <span className="font-medium text-foreground">{startItem}</span> to{" "}
              <span className="font-medium text-foreground">{endItem}</span> of{" "}
              <span className="font-medium text-foreground">{sortedData.length}</span> results
              {data.length !== sortedData.length && (
                <span className="ml-1">(filtered from {data.length} total)</span>
              )}
            </>
          ) : (
            "No results"
          )}
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={currentPage === 1}
              onClick={() => goToPage(1)}
              data-testid={`${testIdPrefix}-first-page`}
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
              data-testid={`${testIdPrefix}-prev-page`}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-1 px-2">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "ghost"}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => goToPage(pageNum)}
                    data-testid={`${testIdPrefix}-page-${pageNum}`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={currentPage === totalPages}
              onClick={() => goToPage(currentPage + 1)}
              data-testid={`${testIdPrefix}-next-page`}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={currentPage === totalPages}
              onClick={() => goToPage(totalPages)}
              data-testid={`${testIdPrefix}-last-page`}
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
