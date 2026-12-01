"use client";
"use no memo";
/**
 * @title Data Table
 * @description A fully-featured, generic data table built on TanStack Table v8. Supports server/client pagination, sorting, search, and visibility.
 * @categories react, component, table
 */
import {
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createColumnHelper as tanstackCreateColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  flexRender,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type {
  CellContext as TanStackCellContext,
  ColumnDef as TanStackColumnDef,
  ColumnFiltersState,
  ColumnVisibilityState,
  OnChangeFn,
  PaginationState,
  Row as TanStackRow,
  RowData,
  RowSelectionState,
  SortingState,
  Table as TanStackTable,
} from "@tanstack/react-table";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import * as React from "react";
import { z } from "zod";
import { ServerPagination } from "@/components/micto/server-pagination";
import { TableToolbar } from "@/components/micto/table-toolbar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table as ShadTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

function setRef<T>(
  ref: React.RefObject<T> | React.MutableRefObject<T> | null | undefined,
  value: T,
) {
  if (ref && "current" in ref) {
    (ref as React.MutableRefObject<T>).current = value;
  }
}

const DEFAULT_SORTING: SortingState = [];

function isSelectionEqual<T>(a: T[], b: T[]) {
  if (a.length !== b.length) {
    return false;
  }

  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }

  return true;
}

export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns,
  sortFns,
});

export type DataTableFeatures = typeof dataTableFeatures;
export type VisibilityState = ColumnVisibilityState;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ColumnDef<TData extends RowData, TValue = any> = TanStackColumnDef<
  DataTableFeatures,
  TData,
  TValue
>;
export type Row<TData extends RowData> = TanStackRow<DataTableFeatures, TData>;
export type Table<TData extends RowData> = TanStackTable<
  DataTableFeatures,
  TData
>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CellContext<TData extends RowData, TValue = any> =
  TanStackCellContext<DataTableFeatures, TData, TValue>;

export function createColumnHelper<TData extends RowData>() {
  return tanstackCreateColumnHelper<DataTableFeatures, TData>();
}

export type { ColumnVisibilityState, PaginationState, RowData, SortingState };

export interface RowAction<TData> {
  label: string;
  icon?: React.ElementType;
  variant?: "default" | "destructive";
  onClick: (row: TData) => void;
  hidden?: boolean;
  disabled?: boolean;
  separator?: boolean;
}

export interface DataTableToolbarProps<TData> {
  filters?: React.ReactNode;
  activeFiltersCount?: number;
  onResetFilters?: () => void;
  actions?: React.ReactNode;
  bulkActions?: React.ReactNode | ((selectedRows: TData[]) => React.ReactNode); // resolved before render
  toolbarVariant?: "inline" | "floating";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface DataTableProps<TData extends RowData, TValue = any> {
  // Core
  data: TData[];
  columns: ColumnDef<TData, TValue>[];

  // Identity (localStorage key for column visibility persistence)
  tableId?: string;

  // Loading & Empty
  isLoading?: boolean;
  loadingRowCount?: number;
  emptyState?: React.ReactNode;

  // Toolbar
  enableToolbar?: boolean;
  toolbar?: React.ReactNode | false;
  toolbarProps?: DataTableToolbarProps<TData>;

  // Search
  enableSearch?: boolean;
  searchPlaceholder?: string;
  initialSearch?: string;
  onSearchChange?: (value: string) => void;
  searchDebounceMs?: number;
  /** Reset to page 1 when the (client-side) filtered result set changes. Default true. */
  resetPageOnFilterChange?: boolean;

  // Pagination
  pagination?: false | "client" | "server";
  currentPage?: number;
  totalPages?: number;
  totalCount?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;

  // Sorting
  enableSorting?: boolean;
  manualSorting?: boolean;
  sorting?: SortingState;
  initialSorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState> | ((sorting: SortingState) => void);
  /** Allow shift-click to sort by multiple columns at once. Default false. */
  enableMultiSort?: boolean;
  /**
   * Maps a TanStack column id to the id used for matching against `sorting`
   * state (e.g. when the column id is camelCase but your API/manual sort
   * state uses snake_case). Defaults to identity — override only if your
   * ids genuinely diverge.
   */
  getSortId?: (columnId: string) => string;

  // Column Visibility
  enableColumnVisibility?: boolean;
  initialColumnVisibility?: VisibilityState;

  // Row Selection
  enableRowSelection?: boolean | ((row: Row<TData>) => boolean);
  onRowSelectionChange?: (rows: TData[]) => void;
  /**
   * Stable id extractor, e.g. `(row) => row.id`. Strongly recommended
   * whenever `enableRowSelection` + server pagination are used together —
   * without it, TanStack falls back to array-index-based ids, so row N on
   * page 2 shares an id with row N on page 1, and selection state can
   * silently apply to the wrong records when the page changes.
   */
  getRowId?: (row: TData, index: number) => string;

  // Trashed / Soft-Delete Filter
  enableTrashed?: boolean;
  trashed?: boolean;
  onTrashedChange?: (trashed: boolean) => void;
  trashedLabel?: string;
  trashedActiveLabel?: string;

  // Interactions
  onRowClick?: (
    row: TData,
    event: React.MouseEvent<HTMLTableRowElement>,
  ) => void;
  onCellClick?: (
    value: unknown,
    columnId: string,
    row: TData,
    event: React.MouseEvent<HTMLTableCellElement>,
  ) => void;

  // Presentation
  density?: "compact" | "default" | "comfortable";
  stickyHeader?: boolean;
  className?: string;
  tableClassName?: string;

  // Advanced
  tableRef?: React.RefObject<Table<TData> | null>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface UseDataTableOptions<TData extends RowData, TValue = any> {
  data: TData[];
  columns: ColumnDef<TData, TValue>[];
  tableId?: string;
  pageSize?: number;
  pageCount?: number;
  manualPagination?: boolean;
  manualSorting?: boolean;
  manualFiltering?: boolean;
  enableSorting?: boolean;
  enableMultiSort?: boolean;
  enableRowSelection?: boolean | ((row: Row<TData>) => boolean);
  getRowId?: (row: TData, index: number) => string;
  initialColumnVisibility?: VisibilityState;
  sorting?: SortingState;
  initialSorting?: SortingState;
  initialSearch?: string;
  onSortingChange?: OnChangeFn<SortingState> | ((sorting: SortingState) => void);
  resetPageOnFilterChange?: boolean;
}

const visibilitySchema = z.record(z.string(), z.boolean());
const EMPTY_VISIBILITY: ColumnVisibilityState = {};
const visibilitySubscribers = new Map<string, Set<() => void>>();
const visibilityCache = new Map<string, ColumnVisibilityState>();

function loadVisibility(tableId: string): ColumnVisibilityState {
  if (typeof window === "undefined") {
    return EMPTY_VISIBILITY;
  }

  const cached = visibilityCache.get(tableId);
  if (cached) {
    return cached;
  }

  try {
    const raw = window.localStorage.getItem(`micto-dt-visibility-${tableId}`);

    if (!raw) {
      visibilityCache.set(tableId, EMPTY_VISIBILITY);
      return EMPTY_VISIBILITY;
    }

    const parsed = JSON.parse(raw);
    const result = visibilitySchema.safeParse(parsed);
    const resolved = result.success ? result.data : EMPTY_VISIBILITY;
    visibilityCache.set(tableId, resolved);

    return resolved;
  } catch {
    return EMPTY_VISIBILITY;
  }
}

function saveVisibility(tableId: string, state: ColumnVisibilityState) {
  visibilityCache.set(tableId, state);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        `micto-dt-visibility-${tableId}`,
        JSON.stringify(state),
      );
    } catch {
      // Ignore storage errors (e.g. private browsing, quota exceeded)
    }
  }

  visibilitySubscribers.get(tableId)?.forEach((listener) => listener());
}

function subscribeVisibility(tableId: string | undefined, listener: () => void) {
  if (!tableId) {
    return () => {};
  }

  let listeners = visibilitySubscribers.get(tableId);
  if (!listeners) {
    listeners = new Set();
    visibilitySubscribers.set(tableId, listeners);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useDataTable<TData extends RowData>({
  data,
  columns,
  tableId,
  pageSize = 10,
  pageCount,
  manualPagination = false,
  manualSorting = false,
  manualFiltering = false,
  enableSorting = true,
  enableMultiSort = false,
  enableRowSelection = false,
  getRowId,
  initialColumnVisibility = {},
  sorting: controlledSorting,
  initialSorting = [],
  initialSearch = "",
  onSortingChange: controlledOnSortingChange,
  resetPageOnFilterChange = true,
}: UseDataTableOptions<TData>) {
  const isSortControlled = controlledSorting !== undefined;

  const [uncontrolledSorting, setUncontrolledSorting] =
    React.useState<SortingState>(initialSorting);

  // Single source of truth: controlled prop wins when present, otherwise
  // fall back to internal state. No effect needed to "sync" the two.
  const sortingState = isSortControlled ? controlledSorting! : uncontrolledSorting;

  // Kept in a ref (not a dep) purely so `handleSortingChange` below can
  // read the latest value without needing `sortingState` in its own
  // dependency array — otherwise the callback (and anything memoized off
  // it, like header click handlers) would get a new identity on every
  // single sort toggle.
  const sortingStateRef = React.useRef(sortingState);
  React.useEffect(() => {
    sortingStateRef.current = sortingState;
  }, [sortingState]);

  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [globalFilter, setGlobalFilter] = React.useState(initialSearch);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [paginationState, setPaginationState] = React.useState<{
    propPageSize: number;
    value: PaginationState;
  }>({
    propPageSize: pageSize,
    value: { pageIndex: 0, pageSize },
  });

  const pagination = React.useMemo(
    () =>
      paginationState.propPageSize === pageSize
        ? paginationState.value
        : { pageIndex: 0, pageSize },
    [paginationState, pageSize],
  );

  const setPagination: OnChangeFn<PaginationState> = React.useCallback(
    (updater) => {
      setPaginationState((prev) => {
        const current =
          prev.propPageSize === pageSize
            ? prev.value
            : { pageIndex: 0, pageSize };
        const next = typeof updater === "function" ? updater(current) : updater;
        return { propPageSize: pageSize, value: next };
      });
    },
    [pageSize],
  );

  const handleGlobalFilterChange = React.useCallback(
    (updater: string | ((prev: string) => string)) => {
      setGlobalFilter(updater);
      if (resetPageOnFilterChange && !manualFiltering) {
        setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));
      }
    },
    [manualFiltering, resetPageOnFilterChange, setPagination],
  );

  const persistedVisibility = React.useSyncExternalStore(
    React.useCallback(
      (listener) => subscribeVisibility(tableId, listener),
      [tableId],
    ),
    () => (tableId ? loadVisibility(tableId) : EMPTY_VISIBILITY),
    () => EMPTY_VISIBILITY,
  );

  const [unpersistedVisibility, setUnpersistedVisibility] =
    React.useState<ColumnVisibilityState>(() => ({
      ...initialColumnVisibility,
    }));

  const columnVisibility = React.useMemo(
    () =>
      tableId
        ? { ...initialColumnVisibility, ...persistedVisibility }
        : unpersistedVisibility,
    [initialColumnVisibility, persistedVisibility, tableId, unpersistedVisibility],
  );

  const columnVisibilityRef = React.useRef(columnVisibility);
  React.useEffect(() => {
    columnVisibilityRef.current = columnVisibility;
  }, [columnVisibility]);

  const handleColumnVisibilityChange: OnChangeFn<ColumnVisibilityState> =
    React.useCallback(
      (updater) => {
        const next =
          typeof updater === "function"
            ? updater(columnVisibilityRef.current)
            : updater;
        if (tableId) {
          saveVisibility(tableId, next);
        } else {
          setUnpersistedVisibility(next);
        }
      },
      [tableId],
    );

  const handleSortingChange: OnChangeFn<SortingState> = React.useCallback(
    (updater) => {
      const next =
        typeof updater === "function"
          ? updater(sortingStateRef.current)
          : updater;

      if (!isSortControlled) {
        setUncontrolledSorting(next);
      }

      controlledOnSortingChange?.(next);
    },
    [controlledOnSortingChange, isSortControlled],
  );

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: {
      sorting: sortingState,
      columnFilters,
      globalFilter,
      rowSelection,
      columnVisibility,
      pagination,
    },
    // Only pass pageCount in manual mode, in client mode TanStack calculates it from data
    ...(manualPagination ? { pageCount: pageCount ?? -1 } : {}),
    ...(getRowId ? { getRowId } : {}),
    manualPagination,
    manualSorting,
    manualFiltering,
    enableSorting,
    enableMultiSort,
    enableRowSelection,
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: handleGlobalFilterChange,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: handleColumnVisibilityChange,
    onPaginationChange: setPagination,
  });

  const selectedRowModel = table.getSelectedRowModel().rows;
  const selectedRows = React.useMemo(
    () => selectedRowModel.map((r) => r.original),
    [selectedRowModel],
  );

  return {
    table,
    sorting: sortingState,
    setSorting: handleSortingChange,
    globalFilter,
    setGlobalFilter: handleGlobalFilterChange,
    pagination,
    rowSelection,
    selectedRows,
    columnVisibility,
  };
}

// Column Factories

export function selectionColumn<TData extends RowData>(): ColumnDef<
  TData,
  unknown
> {
  return {
    id: "__select__",
    size: 40,
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected()
            ? true
            : table.getIsSomePageRowsSelected()
              ? "indeterminate"
              : false
        }
        onCheckedChange={(v: boolean | "indeterminate") =>
          table.toggleAllPageRowsSelected(!!v)
        }
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(v: boolean | "indeterminate") =>
          row.toggleSelected(!!v)
        }
        onClick={(e: React.MouseEvent<HTMLButtonElement>) =>
          e.stopPropagation()
        }
        aria-label="Select row"
      />
    ),
  };
}

export function indexColumn<TData extends RowData>(options?: {
  header?: string;
}): ColumnDef<TData, unknown> {
  return {
    id: "__index__",
    size: 50,
    enableSorting: false,
    enableHiding: false,
    header: () => (
      <span className="text-muted-foreground">{options?.header ?? "#"}</span>
    ),
    cell: ({ row }) => (
      <span className="text-muted-foreground tabular-nums">
        {row.index + 1}
      </span>
    ),
  };
}

export function rowActionsColumn<TData extends RowData>(options: {
  header?: string;
  menuLabel?: string;
  actions: (row: TData) => RowAction<TData>[];
}): ColumnDef<TData, unknown> {
  return {
    id: "__actions__",
    size: 50,
    enableSorting: false,
    enableHiding: false,
    header: () => options?.header,
    cell: ({ row }) => {
      const acts = options.actions(row.original).filter((a) => !a.hidden);

      if (!acts.length) {
        return null;
      }

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={options?.menuLabel ?? "Open row actions menu"}
              className="size-7 data-[state=open]:bg-muted"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-46">
            <DropdownMenuLabel className="text-sm">
              {options?.menuLabel ?? "Actions"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {acts.map((action, i) => (
              <React.Fragment key={i}>
                {action.separator && i > 0 && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  disabled={action.disabled}
                  onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                    e.stopPropagation();
                    action.onClick(row.original);
                  }}
                  className={cn(
                    "gap-2",
                    action.variant === "destructive" &&
                    "text-destructive focus:bg-destructive/10 focus:text-destructive",
                  )}
                >
                  {action.icon && <action.icon className="h-3.5 w-3.5" />}
                  {action.label}
                </DropdownMenuItem>
              </React.Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  };
}

// Internal Sub-components

const DENSITY_CELL: Record<string, string> = {
  compact: "py-1.5 px-3 text-xs",
  default: "py-2.5 px-4 text-sm",
  comfortable: "py-4 px-4 text-sm",
};

const DENSITY_HEAD: Record<string, string> = {
  compact: "py-2 px-3 text-xs",
  default: "py-3 px-4 text-xs",
  comfortable: "py-3.5 px-4 text-xs",
};

function identitySortId(columnId: string) {
  return columnId;
}

/**
 * Resolves a header's sort direction + its position in a multi-sort chain.
 * Fast path: `column.getIsSorted()` is an O(1) memoized lookup TanStack
 * already computes from the same `sorting` array — used whenever ids match
 * (the vast majority of cases, including plain client-side sorting). The
 * manual array walk only runs when a `getSortId` mapping is supplied and
 * the fast path comes up empty, e.g. server-side sorting where the API
 * field name differs from the column id.
 */
function getColumnSortInfo(
  header: { column: { id: string; getIsSorted(): false | "asc" | "desc" } },
  sorting: SortingState,
  getSortId: (columnId: string) => string,
): { direction: false | "asc" | "desc"; index: number } {
  const direct = header.column.getIsSorted();

  if (direct) {
    const index = sorting.findIndex((s) => s.id === header.column.id);
    return { direction: direct, index };
  }

  if (getSortId === identitySortId || !sorting.length) {
    return { direction: false, index: -1 };
  }

  const mappedId = getSortId(header.column.id);
  const index = sorting.findIndex((s) => s.id === mappedId);
  if (index === -1) return { direction: false, index: -1 };
  return { direction: sorting[index]?.desc ? "desc" : "asc", index };
}

function SortIcon({
  sorted,
  sortIndex,
  showMultiSortIndex,
}: {
  sorted: false | "asc" | "desc";
  sortIndex?: number;
  showMultiSortIndex?: boolean;
}) {
  const icon =
    sorted === "asc" ? (
      <ArrowUp className="size-3.5 text-foreground" aria-hidden="true" />
    ) : sorted === "desc" ? (
      <ArrowDown className="size-3.5 text-foreground" aria-hidden="true" />
    ) : (
      <ArrowUpDown
        className="size-3.5 text-muted-foreground/50"
        aria-hidden="true"
      />
    );

  if (showMultiSortIndex && sorted && sortIndex != null && sortIndex >= 0) {
    return (
      <span className="inline-flex items-center gap-0.5">
        {icon}
        <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
          {sortIndex + 1}
        </span>
      </span>
    );
  }

  return icon;
}

function DefaultEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Search className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-foreground">No results found</p>
      <p className="text-xs text-muted-foreground">
        Try adjusting your search or filters.
      </p>
    </div>
  );
}

// DataTable Component

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function DataTable<TData extends RowData, TValue = any>({
  data,
  columns,
  tableId,
  isLoading = false,
  loadingRowCount = 5,
  emptyState,
  enableToolbar = true,
  toolbar,
  toolbarProps,
  enableSearch = true,
  searchPlaceholder = "Search...",
  initialSearch = "",
  onSearchChange,
  searchDebounceMs = 300,
  resetPageOnFilterChange = true,
  pagination: paginationMode = "client",
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  pageSize: initialPageSize = 10,
  pageSizeOptions,
  onPageSizeChange,
  enableSorting = true,
  manualSorting = false,
  sorting: controlledSorting,
  initialSorting = DEFAULT_SORTING,
  onSortingChange,
  enableMultiSort = false,
  getSortId = identitySortId,
  enableColumnVisibility = false,
  initialColumnVisibility,
  enableRowSelection = false,
  onRowSelectionChange,
  getRowId,
  enableTrashed = false,
  trashed: controlledTrashed,
  onTrashedChange,
  trashedLabel = "Show Trashed",
  trashedActiveLabel = "Viewing Trashed",
  onRowClick,
  onCellClick,
  density = "default",
  stickyHeader = false,
  className,
  tableClassName,
  tableRef,
}: DataTableProps<TData, TValue>) {
  const isServerPagination = paginationMode === "server";

  // Trashed toggle state (uncontrolled fallback if no controlled prop)
  const [internalTrashed, setInternalTrashed] = React.useState(false);
  const isTrashed = controlledTrashed ?? internalTrashed;

  const serverPageCount =
    isServerPagination && totalPages ? totalPages : undefined;

  const {
    table,
    sorting: activeSortingState,
    globalFilter,
    setGlobalFilter,
    selectedRows,
    pagination,
  } = useDataTable<TData>({
    data,
    columns,
    tableId,
    pageSize: initialPageSize,
    pageCount: serverPageCount,
    manualPagination: isServerPagination,
    manualSorting,
    manualFiltering: !!onSearchChange,
    enableSorting,
    enableMultiSort,
    enableRowSelection,
    getRowId,
    initialColumnVisibility,
    sorting: controlledSorting,
    initialSorting,
    initialSearch,
    onSortingChange,
    resetPageOnFilterChange,
  });

  // Switching between active/trashed views is effectively a new dataset —
  // selections made in one view almost never carry meaning in the other,
  // and whatever page you were on may no longer exist. Reset both.
  const handleTrashedToggle = () => {
    const next = !isTrashed;
    setInternalTrashed(next);
    onTrashedChange?.(next);
    table.resetRowSelection();
    if (isServerPagination) {
      onPageChange?.(1);
    } else {
      table.setPageIndex(0);
    }
  };

  // Forward table ref
  React.useEffect(() => {
    setRef(tableRef, table);
  }, [table, tableRef]);

  // Notify parent of selection changes
  const onRowSelectionChangeRef = React.useRef(onRowSelectionChange);
  React.useEffect(() => {
    onRowSelectionChangeRef.current = onRowSelectionChange;
  });

  const prevSelectedRef = React.useRef<TData[]>([]);
  React.useEffect(() => {
    if (
      onRowSelectionChangeRef.current &&
      !isSelectionEqual(prevSelectedRef.current, selectedRows)
    ) {
      onRowSelectionChangeRef.current(selectedRows);
      prevSelectedRef.current = selectedRows;
    }
  }, [selectedRows]);

  // Debounced search — timer is cleared on change and on unmount so a
  // stale callback never fires (and never setStates) after the table
  // is gone.
  const searchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  React.useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const handleSearch = (value: string) => {
    setGlobalFilter(value);

    if (onSearchChange) {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }

      searchTimerRef.current = setTimeout(() => {
        onSearchChange(value);
        // A new search implies "start from page 1" — keep currentPage in
        // sync so the parent doesn't request an out-of-range page.
        if (isServerPagination && (currentPage ?? 1) !== 1) {
          onPageChange?.(1);
        }
      }, searchDebounceMs);
    }
  };

  // Server page change
  const handleServerPageChange = (page: number) => {
    onPageChange?.(page);
  };

  // Computed values
  const activePage = isServerPagination
    ? (currentPage ?? 1)
    : pagination.pageIndex + 1;
  const activeTotalPages = isServerPagination
    ? Math.max(1, totalPages ?? 1)
    : Math.max(1, table.getPageCount());
  const showPagination = paginationMode !== false;
  const showToolbar = enableToolbar && toolbar !== false;

  const resolvedBulkActions: React.ReactNode =
    toolbarProps?.bulkActions && typeof toolbarProps.bulkActions === "function"
      ? selectedRows.length > 0
        ? toolbarProps.bulkActions(selectedRows)
        : null
      : (toolbarProps?.bulkActions as React.ReactNode);

  // Search input node (shared between toolbar and standalone)
  const searchNode = enableSearch ? (
    <div className="relative flex w-full shrink-0 items-center sm:w-auto">
      <Search
        className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        value={globalFilter}
        onChange={(e) => handleSearch(e.target.value)}
        className="h-8 w-full pl-8 text-xs focus-visible:ring-1 sm:w-64"
      />
      {globalFilter && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => handleSearch("")}
          className="absolute right-2 rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </div>
  ) : null;

  // Column visibility toggle node
  const columnToggleNode = enableColumnVisibility ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5">
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          <span className="hidden text-xs sm:inline">Columns</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {table
          .getAllColumns()
          .filter((col) => col.getCanHide())
          .map((col) => (
            <DropdownMenuCheckboxItem
              key={col.id}
              className="text-xs capitalize"
              checked={col.getIsVisible()}
              onCheckedChange={(v: boolean | "indeterminate") =>
                table.setColumnVisibility((old) => ({
                  ...old,
                  [col.id]: !!v,
                }))
              }
            >
              {typeof col.columnDef.header === "string"
                ? col.columnDef.header
                : col.id.replace(/_/g, " ")}
            </DropdownMenuCheckboxItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  // Trashed toggle node
  const trashedToggleNode = enableTrashed ? (
    <Button
      type="button"
      variant={isTrashed ? "default" : "outline"}
      size="sm"
      className={cn(
        "h-8 gap-1.5 text-xs transition-colors",
        isTrashed &&
          "border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive",
      )}
      onClick={handleTrashedToggle}
    >
      {isTrashed ? (
        <>
          <ArchiveRestore className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{trashedActiveLabel}</span>
          <X className="ml-0.5 size-3 opacity-60" aria-hidden="true" />
        </>
      ) : (
        <>
          <Archive className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{trashedLabel}</span>
        </>
      )}
    </Button>
  ) : null;

  // Build toolbar
  const toolbarNode = showToolbar
    ? (toolbar ?? (
      <TableToolbar
        selectedCount={selectedRows.length}
        onClearSelection={() => table.resetRowSelection()}
        variant={toolbarProps?.toolbarVariant ?? "inline"}
        search={searchNode}
        filters={toolbarProps?.filters}
        activeFiltersCount={toolbarProps?.activeFiltersCount}
        onResetFilters={toolbarProps?.onResetFilters}
        actions={
          <>
            {trashedToggleNode}
            {columnToggleNode}
            {toolbarProps?.actions}
          </>
        }
        bulkActions={resolvedBulkActions}
      />
    ))
    : null;

  // Rows to render
  const visibleRows = table.getRowModel().rows;
  const visibleCols = table.getVisibleLeafColumns();

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Toolbar */}
      {toolbarNode}

      {/* Trashed indicator banner */}
      {enableTrashed && isTrashed && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs">
          <Archive className="h-3.5 w-3.5 shrink-0 text-destructive" />
          <span className="font-medium text-destructive">
            Showing trashed records
          </span>
          <button
            type="button"
            onClick={handleTrashedToggle}
            className="font-medium text-primary hover:underline"
          >
            Show Active Records
          </button>
        </div>
      )}

      {/* Table */}
      <div
        className={cn(
          "overflow-hidden rounded-md border bg-background",
          tableClassName,
        )}
      >
        <div className={cn(stickyHeader && "max-h-150 overflow-auto")}>
          <ShadTable>
            <TableHeader
              className={cn(stickyHeader && "sticky top-0 z-10 bg-background")}
            >
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id} className="border-b hover:bg-transparent">
                  {hg.headers.map((header) => {
                    const canSort = enableSorting && header.column.getCanSort();
                    const { direction: sorted, index: sortIndex } =
                      getColumnSortInfo(header, activeSortingState, getSortId);

                    return (
                      <TableHead
                        key={header.id}
                        className={cn(
                          DENSITY_HEAD[density],
                          "font-semibold text-muted-foreground",
                        )}
                        style={{
                          width: header.column.columnDef.size,
                        }}
                        aria-sort={
                          sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : canSort
                                ? "none"
                                : undefined
                        }
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            title={
                              enableMultiSort
                                ? "Click to sort, shift+click to sort by multiple columns"
                                : undefined
                            }
                            className="flex items-center gap-1.5 transition-colors hover:text-foreground cursor-pointer select-none"
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            <SortIcon
                              sorted={sorted}
                              sortIndex={sortIndex}
                              showMultiSortIndex={
                                enableMultiSort && activeSortingState.length > 1
                              }
                            />
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {/* Loading Skeletons */}
              {isLoading ? (
                Array.from({ length: loadingRowCount }).map((_, i) => (
                  <TableRow key={`skel-${i}`}>
                    {visibleCols.map((col) => (
                      <TableCell key={col.id} className={DENSITY_CELL[density]}>
                        {col.id === "__select__" ? (
                          <Skeleton className="h-4 w-4 rounded" />
                        ) : col.id === "__actions__" ? (
                          <Skeleton className="h-7 w-7 rounded" />
                        ) : (
                          <Skeleton className="h-4 w-3/4" />
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : visibleRows.length > 0 ? (
                visibleRows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    onClick={
                      onRowClick
                        ? (e) => onRowClick(row.original, e)
                        : undefined
                    }
                    className={cn(
                      "transition-colors",
                      onRowClick && "cursor-pointer hover:bg-muted/40",
                      row.getIsSelected() && "bg-primary/3",
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={DENSITY_CELL[density]}
                        onClick={
                          onCellClick
                            ? (e) => {
                              if (
                                cell.column.id !== "__select__" &&
                                cell.column.id !== "__actions__"
                              ) {
                                onCellClick(
                                  cell.getValue(),
                                  cell.column.id,
                                  row.original,
                                  e,
                                );
                              }
                            }
                            : undefined
                        }
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={visibleCols.length} className="p-0">
                    {emptyState ?? <DefaultEmptyState />}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </ShadTable>
        </div>
      </div>

      {/* Footer: Pagination + Page Size */}
      {showPagination && (
        <div className="flex flex-col items-center justify-between gap-3 px-1 sm:flex-row">
          {/* Count label */}
          <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {totalCount != null
              ? `Showing ${visibleRows.length} of ${totalCount} result${totalCount !== 1 ? "s" : ""}`
              : !isServerPagination
                ? `Page ${activePage} of ${activeTotalPages}`
                : null}
          </p>

          {/* ServerPagination from the kit */}
          <ServerPagination
            currentPage={activePage}
            totalPages={activeTotalPages}
            size="icon"
            position="center"
            onPageChange={(page: number) => {
              if (isServerPagination) {
                handleServerPageChange(page);
              } else {
                table.setPageIndex(page - 1);
              }
            }}
          />

          {/* Page size selector */}
          {pageSizeOptions && (
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Rows per page
              </span>
              <Select
                value={String(pagination.pageSize)}
                onValueChange={(v: string) => {
                  const size = Number(v);
                  table.setPageSize(size);
                  onPageSizeChange?.(size);
                }}
              >
                <SelectTrigger className="h-8 w-20 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" side="top">
                  {pageSizeOptions.map((s) => (
                    <SelectItem key={s} value={String(s)} className="text-xs">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
