import { useMemo, useState } from "react"
import { Pencil, Trash2 } from "lucide-react"
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
  type Column,
  type ColumnFiltersState,
  type Header,
} from "@tanstack/react-table"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { BucketRecord } from "@/lib/api"

const helper = createColumnHelper<BucketRecord>()

function cellText(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

// Union of every field seen across records, "id" pinned first.
function fieldNames(records: BucketRecord[]): string[] {
  const keys = new Set<string>()
  for (const r of records) for (const k of Object.keys(r)) keys.add(k)
  keys.delete("id")
  return ["id", ...[...keys].sort()]
}

function CellValue({ value }: { value: string }) {
  if (value === "") return <span className="text-muted-foreground/50">—</span>
  return (
    <span title={value} className="block truncate">
      {value}
    </span>
  )
}

function ResizeHandle({ header }: { header: Header<BucketRecord, unknown> }) {
  return (
    <div
      onMouseDown={header.getResizeHandler()}
      onTouchStart={header.getResizeHandler()}
      className={`absolute right-0 top-0 h-full w-1.5 cursor-col-resize touch-none select-none transition-colors hover:bg-primary/40 ${
        header.column.getIsResizing() ? "bg-primary" : ""
      }`}
    />
  )
}

function ColumnFilter({ column }: { column: Column<BucketRecord, unknown> }) {
  const value = (column.getFilterValue() ?? "") as string
  return (
    <input
      value={value}
      onChange={(e) => column.setFilterValue(e.target.value)}
      placeholder="filtrar…"
      aria-label={`Filtrar coluna ${column.id}`}
      className="mb-1.5 mt-1 w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-xs font-normal outline-none transition-colors placeholder:text-muted-foreground/50 hover:border-input focus-visible:border-ring focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-ring/50"
    />
  )
}

function RowActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
      <button
        onClick={(e) => { e.stopPropagation(); onEdit() }}
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
        title="Editar"
      >
        <Pencil className="size-4" />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete() }}
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        title="Deletar"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  )
}

export function RecordsTable({
  records,
  onEdit,
  onDelete,
}: {
  records: BucketRecord[]
  onEdit: (rec: BucketRecord) => void
  onDelete: (rec: BucketRecord) => void
}) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const columns = useMemo(
    () => [
      ...fieldNames(records).map((field) =>
        helper.accessor((row) => cellText(row[field]), {
          id: field,
          header: field,
          cell: (info) => <CellValue value={info.getValue()} />,
        }),
      ),
      helper.display({
        id: "__actions",
        header: "",
        size: 80,
        enableResizing: false,
        cell: ({ row }) => (
          <RowActions onEdit={() => onEdit(row.original)} onDelete={() => onDelete(row.original)} />
        ),
      }),
    ],
    [records, onEdit, onDelete],
  )

  const table = useReactTable({
    data: records,
    columns,
    state: { columnFilters },
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    columnResizeMode: "onChange",
    enableColumnResizing: true,
    defaultColumn: { minSize: 80, size: 180 },
  })

  if (records.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 p-8 text-center">
        <p className="text-sm font-medium">Coleção vazia</p>
        <p className="text-sm text-muted-foreground">Crie o primeiro registro com o botão “Novo”.</p>
      </div>
    )
  }

  const rows = table.getRowModel().rows

  return (
    <table className="table-fixed font-mono text-xs" style={{ width: table.getTotalSize() }}>
      <TableHeader className="sticky top-0 z-10 bg-background">
        {table.getHeaderGroups().map((hg) => (
          <TableRow key={hg.id} className="hover:bg-transparent">
            {hg.headers.map((h) => (
              <TableHead key={h.id} style={{ width: h.getSize() }} className="relative h-auto pt-2 align-top">
                <div className="truncate pr-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </div>
                {h.column.getCanFilter() && <ColumnFilter column={h.column} />}
                {h.column.getCanResize() && <ResizeHandle header={h} />}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-20 text-center font-sans text-sm text-muted-foreground">
              Nenhum registro corresponde aos filtros.
            </TableCell>
          </TableRow>
        )}
        {rows.map((row) => (
          <TableRow
            key={row.id}
            onClick={() => onEdit(row.original)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onEdit(row.original)
            }}
            tabIndex={0}
            className="group cursor-pointer"
          >
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id} style={{ width: cell.column.getSize() }}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </table>
  )
}
