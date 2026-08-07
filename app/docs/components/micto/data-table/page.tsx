import { CodeBlock } from "@/components/code-block";
import { InstallCommandTabs } from "@/components/install-command-tabs";
import { Badge } from "@/components/ui/badge";
import { PropsTable } from "@/components/props-table";
import { ComponentPreview } from "@/components/component-preview";
import { getCode, highlightCode } from "@/lib/get-code";
import { DocsHeader } from "@/components/docs-header";
import { DocsSectionHeading } from "@/components/docs-section-heading";
import DataTableDemo from "@/registry/new-york/example/data-table-demo";
import { AlertTriangle } from "lucide-react";

const installCommands = [
  {
    label: "pnpm",
    value: "pnpm dlx shadcn@latest add https://micto-ui-kit.misangono.net/r/micto/data-table.json",
  },
  {
    label: "npm",
    value: "npx shadcn@latest add https://micto-ui-kit.misangono.net/r/micto/data-table.json",
  },
];

const basicUsageCode = `import {
  DataTable,
  createColumnHelper,
  selectionColumn,
  indexColumn,
  rowActionsColumn,
} from "@/components/micto/data-table"
import { ToolbarAction } from "@/components/micto/table-toolbar"
import { Button } from "@/components/ui/button"
import { Eye, Pencil, Trash2, Plus } from "lucide-react"

type Employee = { id: string; name: string; department: string }

const col = createColumnHelper<Employee>()

const columns = [
  selectionColumn<Employee>(),
  indexColumn<Employee>(),
  col.accessor("name", { header: "Name" }),
  col.accessor("department", { header: "Department" }),
  rowActionsColumn<Employee>({
    actions: (row) => [
      { label: "View", icon: Eye, onClick: (r) => console.log("View", r) },
      { label: "Edit", icon: Pencil, onClick: (r) => console.log("Edit", r) },
      { label: "Delete", icon: Trash2, variant: "destructive", onClick: (r) => console.log("Delete", r) },
    ],
  }),
]

const employees: Employee[] = [
  { id: "1", name: "Juan Dela Cruz", department: "ICT" },
  { id: "2", name: "Maria Clara", department: "HR" },
]

export default function EmployeesPage() {
  return (
    <DataTable
      data={employees}
      columns={columns}
      tableId="employees-list"
      enableRowSelection
      enableColumnVisibility
      pagination="client"
      pageSize={10}
      pageSizeOptions={[10, 25, 50]}
      toolbarProps={{
        actions: (
          <Button size="sm">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Employee
          </Button>
        ),
        bulkActions: (selectedRows) => (
          <ToolbarAction icon={Trash2} variant="destructive">
            Delete {selectedRows.length} Selected
          </ToolbarAction>
        ),
      }}
    />
  )
}`;

const flatUsageCode = `import { DataTable } from "@/components/micto/data-table"

type Deduction = { name: string; amount: number }

const deductions: Deduction[] = [
  { name: "SSS", amount: 500 },
  { name: "PhilHealth", amount: 250 },
]

const deductionColumns = [
  { accessorKey: "name", header: "Deduction Name" },
  { accessorKey: "amount", header: "Amount" },
]

export default function FlatTable() {
  return (
    <DataTable
      data={deductions}
      columns={deductionColumns}
      pagination={false}
      toolbar={false}
      density="compact"
    />
  )
}`;

const serverUsageCode = `import * as React from "react"
import { DataTable, ColumnDef, SortingState } from "@/components/micto/data-table"

type User = { id: string; name: string; email: string; role: string }

const columns: ColumnDef<User>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "email", header: "Email" },
  { accessorKey: "role", header: "Role" },
]

export default function ServerPaginatedTable() {
  const [data, setData] = React.useState<User[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [totalPages, setTotalPages] = React.useState(1)
  const [totalCount, setTotalCount] = React.useState(0)
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [search, setSearch] = React.useState("")

  // Fetch data whenever pagination, sorting, or search changes
  React.useEffect(() => {
    setIsLoading(true)
    fetchUsers({ page, pageSize, sorting, search })
      .then((res) => {
        setData(res.data)
        setTotalPages(res.totalPages)
        setTotalCount(res.totalCount)
      })
      .finally(() => setIsLoading(false))
  }, [page, pageSize, sorting, search])

  return (
    <DataTable
      data={data}
      columns={columns}
      tableId="users-server-table"
      isLoading={isLoading}
      getRowId={(row) => row.id} // Stable ID extractor for selection across server pages
      pagination="server"
      currentPage={page}
      totalPages={totalPages}
      totalCount={totalCount}
      onPageChange={setPage}
      pageSize={pageSize}
      pageSizeOptions={[10, 25, 50]}
      onPageSizeChange={setPageSize}
      manualSorting
      sorting={sorting}
      onSortingChange={setSorting}
      onSearchChange={setSearch} // Debounced automatically (default 300ms)
    />
  )
}`;

const multiSortUsageCode = `import * as React from "react"
import { DataTable, createColumnHelper, SortingState } from "@/components/micto/data-table"

type Product = {
  id: string
  productName: string // CamelCase column ID in React
  categoryName: string
  priceAmount: number
}

const col = createColumnHelper<Product>()

const columns = [
  col.accessor("productName", { header: "Product Name" }),
  col.accessor("categoryName", { header: "Category" }),
  col.accessor("priceAmount", { header: "Price" }),
]

export default function MultiSortTable({ products }: { products: Product[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "category_name", desc: false },
    { id: "price_amount", desc: true },
  ])

  return (
    <DataTable
      data={products}
      columns={columns}
      enableSorting
      enableMultiSort // Shift + click column headers to multi-sort
      manualSorting
      sorting={sorting}
      onSortingChange={setSorting}
      // Maps client column IDs to database / API field names
      getSortId={(columnId) => {
        const map: Record<string, string> = {
          productName: "product_name",
          categoryName: "category_name",
          priceAmount: "price_amount",
        }
        return map[columnId] ?? columnId
      }}
    />
  )
}`;

const inertiaUsageCode = `import React from "react"
import { router } from "@inertiajs/react"
import {
  DataTable,
  createColumnHelper,
  indexColumn,
  rowActionsColumn,
} from "@/components/micto/data-table"
import { Button } from "@/components/ui/button"
import { Plus, Eye, Pencil, Trash2 } from "lucide-react"

type Employee = {
  id: string
  name: string
  department: string
  deleted_at: string | null
}

const col = createColumnHelper<Employee>()
const columns = [
  indexColumn<Employee>(),
  col.accessor("name", { header: "Name" }),
  col.accessor("department", { header: "Department" }),
  rowActionsColumn<Employee>({
    actions: (row) => [
      { label: "View Profile", icon: Eye, onClick: (r) => router.get(\`/employees/\${r.id}\`) },
      { label: "Edit", icon: Pencil, onClick: (r) => router.get(\`/employees/\${r.id}/edit\`) },
      { label: "Delete", icon: Trash2, variant: "destructive", onClick: (r) => router.delete(\`/employees/\${r.id}\`) },
    ],
  }),
]

export default function EmployeesIndex({
  records,
  filters,
}: {
  records: { data: Employee[]; current_page: number; last_page: number; total: number }
  filters: { search?: string; sorting?: unknown; trashed?: string; pageSize?: number }
}) {
  const updateQuery = (newParams: Record<string, unknown>) => {
    router.get(
      window.location.pathname,
      { ...filters, ...newParams },
      { preserveState: true, preserveScroll: true }
    )
  }

  return (
    <DataTable
      data={records.data}
      columns={columns}
      tableId="employees-inertia"
      getRowId={(row) => row.id}
      pagination="server"
      currentPage={records.current_page}
      totalPages={records.last_page}
      totalCount={records.total}
      pageSize={Number(filters.pageSize ?? 10)}
      pageSizeOptions={[10, 25, 50]}

      // Synchronize events with Inertia URL query string
      onPageChange={(page) => updateQuery({ page })}
      onPageSizeChange={(pageSize) => updateQuery({ pageSize, page: 1 })}
      onSearchChange={(search) => updateQuery({ search, page: 1 })}
      onSortingChange={(sorting) => updateQuery({ sorting, page: 1 })}

      // Soft delete toggle
      enableTrashed
      trashed={filters.trashed === "true"}
      onTrashedChange={(trashed) => updateQuery({ trashed, page: 1 })}

      toolbarProps={{
        actions: (
          <Button size="sm" className="h-8 text-xs" onClick={() => router.get("/employees/create")}>
            <Plus className="size-3.5 mr-1.5" /> Add Employee
          </Button>
        ),
      }}
    />
  )
}`;

const columnFactoriesCode = `import {
  selectionColumn,   // Checkbox column with select-all header
  indexColumn,       // Sequential row number (#) column
  rowActionsColumn,  // Contextual dropdown menu column (⋮)
  createColumnHelper,
} from "@/components/micto/data-table"
import { Eye, Pencil, UserX, Trash2 } from "lucide-react"

type Employee = {
  id: string
  name: string
  status: "active" | "inactive"
}

const col = createColumnHelper<Employee>()

const columns = [
  selectionColumn<Employee>(),
  indexColumn<Employee>({ header: "#" }),

  col.accessor("name", {
    header: "Full Name",
    cell: (info) => (
      <span className="font-medium">{info.row.original.name}</span>
    ),
  }),

  rowActionsColumn<Employee>({
    menuLabel: "Employee Actions",
    actions: (row) => [
      { label: "View", icon: Eye, onClick: (r) => console.log("View", r) },
      { label: "Edit", icon: Pencil, onClick: (r) => console.log("Edit", r) },
      { label: "Deactivate", icon: UserX, onClick: (r) => console.log("Deactivate", r), separator: true },
      {
        label: "Delete",
        icon: Trash2,
        variant: "destructive",
        disabled: row.status === "inactive", // Conditionally disable actions
        onClick: (r) => console.log("Delete", r),
      },
    ],
  }),
]`;

const trashedUsageCode = `import * as React from "react"
import { DataTable, ColumnDef } from "@/components/micto/data-table"

type Employee = { id: string; name: string }

const columns: ColumnDef<Employee>[] = [
  { accessorKey: "name", header: "Name" },
]

const activeEmployees: Employee[] = [{ id: "1", name: "Juan Dela Cruz" }]
const trashedEmployees: Employee[] = [{ id: "2", name: "Maria Clara (Archived)" }]

export default function TrashedExample() {
  const [isTrashed, setIsTrashed] = React.useState(false)

  const currentData = isTrashed ? trashedEmployees : activeEmployees

  return (
    <DataTable
      data={currentData}
      columns={columns}
      enableTrashed
      trashed={isTrashed}
      onTrashedChange={setIsTrashed}
      trashedLabel="Show Trashed"
      trashedActiveLabel="Viewing Trashed"
    />
  )
}`;

const headlessUsageCode = `import { useDataTable, selectionColumn, ColumnDef } from "@/components/micto/data-table"
import { flexRender } from "@tanstack/react-table"

type Item = { id: string; name: string; status: string }

export default function CustomTableLayout({ items }: { items: Item[] }) {
  const columns: ColumnDef<Item>[] = [
    selectionColumn<Item>(),
    { accessorKey: "name", header: "Name" },
    { accessorKey: "status", header: "Status" },
  ]

  const { table, selectedRows, globalFilter, setGlobalFilter } = useDataTable({
    data: items,
    columns,
    tableId: "custom-headless-table",
    pageSize: 5,
    enableRowSelection: true,
    getRowId: (row) => row.id,
  })

  return (
    <div className="space-y-4">
      <input
        type="text"
        value={globalFilter}
        onChange={(e) => setGlobalFilter(e.target.value)}
        placeholder="Filter items..."
        className="rounded border p-2 text-sm"
      />

      <table className="w-full border-collapse">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => (
                <th key={h.id} className="border-b p-2 text-left">
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="border-b p-2">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p className="text-xs text-muted-foreground">
        Selected: {selectedRows.length} item(s)
      </p>
    </div>
  )
}`;

// Props Reference Tables

const coreProps = [
  { name: "data", type: "TData[]", default: "-", description: "Array of row objects. Fully generic to support any data structure." },
  { name: "columns", type: "ColumnDef<TData, any>[]", default: "-", description: "TanStack Table column definitions. Use createColumnHelper or built-in column factories." },
  { name: "tableId", type: "string", default: "undefined", description: "Unique key for this table instance. Enables automatic localStorage column visibility persistence." },
  { name: "isLoading", type: "boolean", default: "false", description: "Renders skeleton rows matching the column structure during data fetching." },
  { name: "loadingRowCount", type: "number", default: "5", description: "Number of skeleton placeholder rows to render when isLoading is true." },
  { name: "emptyState", type: "ReactNode", default: "DefaultEmptyState", description: "Custom zero-state component rendered when data array is empty or search returns 0 rows." },
  { name: "tableRef", type: "React.RefObject<Table<TData> | null>", default: "undefined", description: "Ref forwarded to the underlying TanStack Table instance for advanced programmatic access." },
];

const toolbarProps = [
  { name: "enableToolbar", type: "boolean", default: "true", description: "Set to false to hide the top toolbar container entirely." },
  { name: "toolbar", type: "ReactNode | false", default: "undefined", description: "Full custom toolbar component override. Pass false to disable built-in TableToolbar." },
  { name: "toolbarProps.filters", type: "ReactNode", default: "undefined", description: "Custom filter inputs or select dropdowns rendered left of the search bar." },
  { name: "toolbarProps.activeFiltersCount", type: "number", default: "undefined", description: "Count of currently active custom filters used to display a reset indicator button." },
  { name: "toolbarProps.onResetFilters", type: "() => void", default: "undefined", description: "Callback fired when the active filter reset button is clicked." },
  { name: "toolbarProps.actions", type: "ReactNode", default: "undefined", description: "Right-aligned action buttons (e.g. Add, Export) displayed when no rows are selected." },
  { name: "toolbarProps.bulkActions", type: "ReactNode | ((selectedRows: TData[]) => ReactNode)", default: "undefined", description: "Action buttons displayed in the toolbar bulk tray when one or more rows are selected." },
  { name: "toolbarProps.toolbarVariant", type: "'inline' | 'floating'", default: "'inline'", description: "Controls whether bulk actions morph inline inside the toolbar or float at the bottom." },
];

const searchProps = [
  { name: "enableSearch", type: "boolean", default: "true", description: "Shows the built-in search input in the toolbar." },
  { name: "searchPlaceholder", type: "string", default: "'Search...'", description: "Placeholder text rendered in the global search input field." },
  { name: "initialSearch", type: "string", default: "''", description: "Initial value pre-filled into the search input." },
  { name: "onSearchChange", type: "(value: string) => void", default: "undefined", description: "Debounced callback for server-side search. When omitted, client-side global filtering runs automatically." },
  { name: "searchDebounceMs", type: "number", default: "300", description: "Debounce delay in milliseconds before onSearchChange is invoked." },
  { name: "resetPageOnFilterChange", type: "boolean", default: "true", description: "Automatically resets client page index to 0 when filtered result set changes to prevent blank page state." },
];

const paginationProps = [
  { name: "pagination", type: "false | 'client' | 'server'", default: "'client'", description: "Mode control: 'client' = in-memory pagination; 'server' = backend controlled; false = flat table." },
  { name: "currentPage", type: "number", default: "undefined", description: "Current active page index (1-based). Required when pagination='server'." },
  { name: "totalPages", type: "number", default: "undefined", description: "Total page count calculated by server. Required when pagination='server'." },
  { name: "totalCount", type: "number", default: "undefined", description: "Total row count displayed in the footer summary label." },
  { name: "onPageChange", type: "(page: number) => void", default: "undefined", description: "Callback triggered when the user navigates between pages." },
  { name: "pageSize", type: "number", default: "10", description: "Number of rows per page." },
  { name: "pageSizeOptions", type: "number[]", default: "undefined", description: "Renders a 'Rows per page' selector dropdown in the footer (e.g. [10, 25, 50])." },
  { name: "onPageSizeChange", type: "(size: number) => void", default: "undefined", description: "Callback triggered when the user changes the page size." },
];

const sortingProps = [
  { name: "enableSorting", type: "boolean", default: "true", description: "Enables click-to-sort behavior on sortable column headers." },
  { name: "manualSorting", type: "boolean", default: "false", description: "Set to true for server-side sorting (disables client-side sorting logic)." },
  { name: "sorting", type: "SortingState", default: "undefined", description: "Controlled sorting state array ([{ id, desc }]). Takes priority over internal state." },
  { name: "initialSorting", type: "SortingState", default: "[]", description: "Initial sorting configuration for uncontrolled mode." },
  { name: "onSortingChange", type: "(sorting: SortingState) => void", default: "undefined", description: "Callback fired when column sorting state changes." },
  { name: "enableMultiSort", type: "boolean", default: "false", description: "Allows multi-column sorting via Shift+Click header. Displays multi-sort rank badges (1, 2)." },
  { name: "getSortId", type: "(columnId: string) => string", default: "identity", description: "Maps React column ID to backend database field name for server sorting (e.g. camelCase -> snake_case)." },
];

const selectionProps = [
  { name: "enableRowSelection", type: "boolean | ((row: Row<TData>) => boolean)", default: "false", description: "Enables checkbox column. Pass a function for conditional per-row selection logic." },
  { name: "onRowSelectionChange", type: "(rows: TData[]) => void", default: "undefined", description: "Callback fired whenever selection state changes. Receives full TData row objects." },
  { name: "getRowId", type: "(row: TData, index: number) => string", default: "undefined", description: "Stable unique ID extractor (e.g. row => row.id). Strongly recommended for server pagination with selection." },
];

const visibilityProps = [
  { name: "enableColumnVisibility", type: "boolean", default: "false", description: "Renders a 'Columns' toggle dropdown in the toolbar." },
  { name: "initialColumnVisibility", type: "VisibilityState", default: "{}", description: "Initial visible/hidden state configuration for columns." },
];

const trashedProps = [
  { name: "enableTrashed", type: "boolean", default: "false", description: "Renders a soft-delete / archived records toggle button in the toolbar." },
  { name: "trashed", type: "boolean", default: "undefined", description: "Controlled state for viewing archived/trashed items." },
  { name: "onTrashedChange", type: "(trashed: boolean) => void", default: "undefined", description: "Callback fired when the user toggles active vs trashed views." },
  { name: "trashedLabel", type: "string", default: "'Show Trashed'", description: "Label for the inactive trashed toggle button." },
  { name: "trashedActiveLabel", type: "string", default: "'Viewing Trashed'", description: "Label for the active trashed toggle button." },
];

const interactionProps = [
  { name: "onRowClick", type: "(row: TData, event) => void", default: "undefined", description: "Callback fired when clicking a table row. Adds hover highlighting and pointer cursor." },
  { name: "onCellClick", type: "(value, columnId, row, event) => void", default: "undefined", description: "Callback fired when clicking a specific cell (ignored on selection & actions cells)." },
];

const presentationProps = [
  { name: "density", type: "'compact' | 'default' | 'comfortable'", default: "'default'", description: "Controls vertical padding and font size ('compact' = xs padding, 'comfortable' = relaxed)." },
  { name: "stickyHeader", type: "boolean", default: "false", description: "Fixes table header to the top during vertical scrolling in scrollable containers." },
  { name: "className", type: "string", default: "undefined", description: "Custom CSS classes for the top-level outer wrapper container." },
  { name: "tableClassName", type: "string", default: "undefined", description: "Custom CSS classes for the inner table container border/card." },
];

export default async function DataTablePage() {
  const previewRawCode = getCode("registry/new-york/example/data-table-demo.tsx");
  const previewHtml = await highlightCode(previewRawCode);
  const basicUsageHtml = await highlightCode(basicUsageCode, "tsx");
  const flatUsageHtml = await highlightCode(flatUsageCode, "tsx");
  const serverUsageHtml = await highlightCode(serverUsageCode, "tsx");
  const multiSortUsageHtml = await highlightCode(multiSortUsageCode, "tsx");
  const inertiaUsageHtml = await highlightCode(inertiaUsageCode, "tsx");
  const trashedUsageHtml = await highlightCode(trashedUsageCode, "tsx");
  const columnFactoriesHtml = await highlightCode(columnFactoriesCode, "tsx");
  const headlessUsageHtml = await highlightCode(headlessUsageCode, "tsx");

  const headerBadges = (
    <>
      <Badge variant="secondary" className="rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wider">
        React
      </Badge>
      <Badge variant="outline" className="rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wider border-primary/20 bg-primary/5 text-primary font-medium">
        TanStack Table v8
      </Badge>
      <Badge variant="outline" className="rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wider border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
        Generic TData
      </Badge>
      <Badge variant="outline" className="rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wider border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium">
        Server & Client
      </Badge>
    </>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-12 pb-20 mt-8">
      <DocsHeader
        title="Data Table"
        description="A comprehensive, type-safe data table built on TanStack Table v8. Built for enterprise applications with client/server pagination, multi-sort, global search, column visibility persistence, row selection, bulk action bars, soft-delete record toggles, and customizable density."
        badges={headerBadges}
      />
      <div className="space-y-16">

        {/* Interactive Demo */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Interactive Demo"
            description="Explore the interactive variants: full-featured with row selection & bulk actions, flat without pagination, and simple filtered list."
          />
          <ComponentPreview code={previewRawCode} html={previewHtml}>
            <DataTableDemo />
          </ComponentPreview>
        </section>

        {/* Capabilities & Features Overview */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Features Matrix"
            description="High-level summary of DataTable capabilities and their corresponding configuration properties."
          />
          <div className="rounded-xl border overflow-hidden shadow-sm bg-background">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-xs font-bold text-foreground/80 lowercase tracking-tight">Feature</th>
                  <th className="px-4 py-3 text-xs font-bold text-foreground/80 lowercase tracking-tight">Enabling Props / Helpers</th>
                  <th className="px-4 py-3 text-xs font-bold text-foreground/80 lowercase tracking-tight">Default Mode</th>
                  <th className="px-4 py-3 text-xs font-bold text-foreground/80 lowercase tracking-tight">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs">
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Client Pagination</td>
                  <td className="px-4 py-3 font-mono text-primary/80">{"pagination=\"client\""}</td>
                  <td className="px-4 py-3 text-muted-foreground/70">Default</td>
                  <td className="px-4 py-3 text-muted-foreground">In-memory automatic paging handled by TanStack Table engine.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Server Pagination</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"pagination=\"server\""}<br />
                    {"currentPage, totalPages, totalCount"}<br />
                    {"getRowId"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Opt-in</td>
                  <td className="px-4 py-3 text-muted-foreground">Backend driven paging with stable row identity preservation.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Multi-Column Sorting</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"enableSorting={true}"}<br />
                    {"enableMultiSort={true}"}<br />
                    {"getSortId"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Single sort</td>
                  <td className="px-4 py-3 text-muted-foreground">Shift+Click header multi-sorting with visual rank indicators (1, 2) and API field mapping.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Global Search</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"enableSearch={true}"}<br />
                    {"onSearchChange, searchDebounceMs"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Enabled (300ms)</td>
                  <td className="px-4 py-3 text-muted-foreground">Automatic client filtering or debounced backend search with automatic Page 1 reset.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Row Selection & Bulk Bar</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"enableRowSelection={true}"}<br />
                    {"selectionColumn<T>()"}<br />
                    {"toolbarProps.bulkActions"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Disabled</td>
                  <td className="px-4 py-3 text-muted-foreground">Selectable rows with header select-all and inline or floating bulk action tray.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Visibility Persistence</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"enableColumnVisibility={true}"}<br />
                    {"tableId=\"unique-key\""}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Disabled</td>
                  <td className="px-4 py-3 text-muted-foreground">Column show/hide menu with automatic localStorage persistence per table key.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Soft-Delete (Trashed) Mode</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"enableTrashed={true}"}<br />
                    {"trashed, onTrashedChange"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Disabled</td>
                  <td className="px-4 py-3 text-muted-foreground">Toolbar toggle badge for viewing archived/deleted items with safety warning banner.</td>
                </tr>
                <tr className="hover:bg-muted/5">
                  <td className="px-4 py-3 font-semibold text-foreground">Skeleton Loading</td>
                  <td className="px-4 py-3 font-mono text-primary/80">
                    {"isLoading={true}"}<br />
                    {"loadingRowCount={5}"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground/70">Disabled</td>
                  <td className="px-4 py-3 text-muted-foreground">Animated skeleton placeholder rows structured to match exact column count.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Installation & React Compiler Notice */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Installation"
            description="Add the Data Table component and its dependencies to your project."
          />
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/40 p-1">
              <InstallCommandTabs commands={installCommands} defaultValue="pnpm" />
            </div>

            {/* React Compiler Directive Alert */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>React Compiler Warning & Directives (<code className="font-mono text-xs text-amber-600 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">&quot;use no memo&quot;</code>)</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Do NOT remove the <code className="font-mono text-amber-600 dark:text-amber-300 font-semibold bg-amber-500/10 px-1 rounded text-[11px]">&quot;use no memo&quot;;</code> directive</strong> at line 2 of <code className="font-mono text-xs bg-muted px-1 rounded text-foreground font-semibold">data-table.tsx</code>.
                When using React 19 or the React Compiler (Forget compiler), automatic memoization of internal hooks can prevent TanStack Table&apos;s reactive state (sorting, search filters, pagination, and selection) from re-rendering the component.
                The directive explicitly instructs React Compiler to skip memoizing this table component so all state changes immediately update the DOM.
              </p>
            </div>
          </div>
        </section>

        {/* Built-in Column Factories */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Built-in Column Factories"
            description="Pre-built helper functions eliminate boilerplate for checkboxes, row numbers, and dropdown action menus."
          />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border p-5 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary font-medium">
                  Selection Column
                </Badge>
                <code className="text-[10px] text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded">__select__</code>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Helper: <code className="text-primary font-mono font-semibold">selectionColumn&lt;T&gt;()</code>
              </p>
              <ul className="text-xs space-y-2 text-muted-foreground list-disc pl-4">
                <li>Fixed size width of <strong className="text-foreground">40px</strong></li>
                <li>Header checkbox with page select-all and indeterminate state</li>
                <li>Row checkbox with event propagation stop to avoid triggering row clicks</li>
                <li>Excluded from column sorting and hiding toggle menus</li>
              </ul>
            </div>

            <div className="rounded-xl border p-5 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary font-medium">
                  Index Column
                </Badge>
                <code className="text-[10px] text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded">__index__</code>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Helper: <code className="text-primary font-mono font-semibold">indexColumn&lt;T&gt;()</code>
              </p>
              <ul className="text-xs space-y-2 text-muted-foreground list-disc pl-4">
                <li>Fixed size width of <strong className="text-foreground">50px</strong></li>
                <li>Sequential row counter (<strong className="text-foreground">#</strong>) relative to current page display</li>
                <li>Styled with <code className="font-mono text-[10px] bg-muted px-1 rounded text-foreground font-semibold">tabular-nums</code> for numeric vertical alignment</li>
                <li>Excluded from column sorting and hiding toggle menus</li>
              </ul>
            </div>

            <div className="rounded-xl border p-5 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary font-medium">
                  Row Actions Column
                </Badge>
                <code className="text-[10px] text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded">__actions__</code>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Helper: <code className="text-primary font-mono font-semibold">rowActionsColumn&lt;T&gt;()</code>
              </p>
              <ul className="text-xs space-y-2 text-muted-foreground list-disc pl-4">
                <li>Fixed size width of <strong className="text-foreground">50px</strong></li>
                <li>Renders a dropdown menu (⋮) populated via callback receiving full row object</li>
                <li>Supports icons, destructive styling, separators, disabled state, and item filtering</li>
                <li>Excluded from column sorting and hiding toggle menus</li>
              </ul>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={columnFactoriesCode} html={columnFactoriesHtml} language="tsx" />
          </div>
        </section>

        {/* Basic Usage */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Basic Usage (Client-Side)"
            description="Client-side pagination, sorting, search, column visibility persistence, and bulk selection."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={basicUsageCode} html={basicUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Server-Side Mode */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Server-Side Mode"
            description="Delegate pagination, search debouncing, and sorting to your backend database or API. Use getRowId for stable row selection across pages."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={serverUsageCode} html={serverUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Multi-Column Sorting & Field Mapping */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Multi-Column Sorting & Accessor Key Rules"
            description="Enable enableMultiSort for Shift+Click multi-column sorting. Learn why accessor keys are required for client vs server sorting."
          />
          
          {/* Accessor Key & Sorting Rules Breakdown */}
          <div className="rounded-xl border p-5 space-y-4 bg-muted/20">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold text-xs">
                Important Concept
              </Badge>
              <h4 className="text-xs font-bold text-foreground">Sorting Accessor & ID Requirements</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 rounded-lg border bg-background p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Client-Side Sorting</span>
                  <Badge variant="secondary" className="text-[10px]">Requires Accessor</Badge>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  TanStack Table sorts rows in memory by comparing extracted row values. Therefore, a column <strong className="text-foreground">must have an accessor</strong> (<code className="font-mono text-[11px] text-primary">accessorKey</code> or <code className="font-mono text-[11px] text-primary">col.accessor()</code>).
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Columns without accessors (e.g. custom display columns or <code className="font-mono text-[11px] text-primary">col.display()</code>) cannot extract values, so <code className="font-mono text-[11px] text-foreground font-semibold">header.column.getCanSort()</code> evaluates to <code className="font-mono text-[11px] text-destructive">false</code>.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border bg-background p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Server-Side Sorting (<code className="font-mono text-[11px] text-primary">manualSorting</code>)</span>
                  <Badge variant="secondary" className="text-[10px]">Requires Column ID</Badge>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  In server mode, your backend sorts data. TanStack Table only needs a column <code className="font-mono text-[11px] text-primary">id</code> to match entries in the <code className="font-mono text-[10px] bg-muted px-1 rounded text-foreground">sorting</code> array (e.g. <code className="font-mono text-[10px] bg-muted px-1 rounded text-foreground">[{`{ id: "dept", desc: true }`}]</code>).
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  If a column doesn&apos;t use an <code className="font-mono text-[11px] text-primary">accessorKey</code>, you can still make it sortable by assigning an explicit <code className="font-mono text-[11px] text-primary">id</code> and setting <code className="font-mono text-[11px] text-primary">enableSorting: true</code>.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={multiSortUsageCode} html={multiSortUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Laravel Inertia.js Mode */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Laravel Inertia.js Integration"
            description="Bind Laravel paginators directly to DataTable. Page changes, search, sorting, and soft-delete filters update the URL with state preservation."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={inertiaUsageCode} html={inertiaUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Flat Table */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Flat Table (No Pagination or Toolbar)"
            description="Compact, minimal display for small datasets like deduction summaries or daily log lists."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={flatUsageCode} html={flatUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Soft Delete / Trashed Usage */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Soft-Delete / Trashed Records Toggle"
            description="Seamlessly view archived or soft-deleted records. Displays an active indicator badge in the toolbar and a protective banner above the table."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={trashedUsageCode} html={trashedUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Headless Hook Usage */}
        <section className="space-y-6">
          <DocsSectionHeading
            title="Headless Hook (useDataTable)"
            description="When building custom layouts, use the exported useDataTable React hook directly to get state management for sorting, filtering, selection, and visibility."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={headlessUsageCode} html={headlessUsageHtml} language="tsx" />
          </div>
        </section>

        {/* Props Reference: Core */}
        <section className="space-y-6">
          <DocsSectionHeading title="Core Props" description="Essential setup, generic data binding, and skeleton loading." />
          <PropsTable data={coreProps} />
        </section>

        {/* Props Reference: Toolbar */}
        <section className="space-y-6">
          <DocsSectionHeading title="Toolbar & Bulk Actions Props" description="Configure filters, custom actions, and bulk selection trays." />
          <PropsTable data={toolbarProps} />
        </section>

        {/* Props Reference: Search */}
        <section className="space-y-6">
          <DocsSectionHeading title="Search & Filter Props" description="Global filter configuration, search debouncing, and filter reset behavior." />
          <PropsTable data={searchProps} />
        </section>

        {/* Props Reference: Pagination */}
        <section className="space-y-6">
          <DocsSectionHeading title="Pagination Props" description="Client and server pagination configuration." />
          <PropsTable data={paginationProps} />
        </section>

        {/* Props Reference: Sorting */}
        <section className="space-y-6">
          <DocsSectionHeading title="Sorting Props" description="Single & multi-column sorting, manual backend sorting, and column ID field mappers." />
          <PropsTable data={sortingProps} />
        </section>

        {/* Props Reference: Selection & Identity */}
        <section className="space-y-6">
          <DocsSectionHeading title="Row Selection & Identity Props" description="Row selection behavior and stable getRowId extractor." />
          <PropsTable data={selectionProps} />
        </section>

        {/* Props Reference: Column Visibility */}
        <section className="space-y-6">
          <DocsSectionHeading title="Column Visibility Props" description="Toggle menu and persistent localStorage key." />
          <PropsTable data={visibilityProps} />
        </section>

        {/* Props Reference: Trashed Filter */}
        <section className="space-y-6">
          <DocsSectionHeading title="Soft-Delete / Trashed Filter Props" description="Archived records toggle button and status banner." />
          <PropsTable data={trashedProps} />
        </section>

        {/* Props Reference: Interactions */}
        <section className="space-y-6">
          <DocsSectionHeading title="Interaction Props" description="Row and cell click handlers." />
          <PropsTable data={interactionProps} />
        </section>

        {/* Props Reference: Presentation */}
        <section className="space-y-6">
          <DocsSectionHeading title="Presentation Props" description="Density modes, sticky headers, and styling overrides." />
          <PropsTable data={presentationProps} />
        </section>

      </div>
    </div>
  );
}
