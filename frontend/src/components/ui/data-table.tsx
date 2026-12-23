"use client"

import * as React from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon, ArrowUpIcon, ArrowDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export interface Column<T> {
  id: string
  header: string | React.ReactNode
  accessorKey?: keyof T
  cell?: (row: T) => React.ReactNode
  sortable?: boolean
  className?: string
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage?: boolean
  hasPreviousPage?: boolean
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  loading?: boolean
  pagination?: PaginationMeta
  onPageChange?: (page: number) => void
  onSort?: (columnId: string, direction: "asc" | "desc") => void
  sortBy?: string
  sortOrder?: "asc" | "desc"
  emptyMessage?: string
  className?: string
  rowClassName?: string | ((row: T) => string)
  onRowClick?: (row: T) => void
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- row values are rendered as-is
export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  pagination,
  onPageChange,
  onSort,
  sortBy,
  sortOrder = "asc",
  emptyMessage = "No data available",
  className,
  rowClassName,
  onRowClick,
}: DataTableProps<T>) {
  const [internalSortBy, setInternalSortBy] = React.useState<string | undefined>(sortBy)
  const [internalSortOrder, setInternalSortOrder] = React.useState<"asc" | "desc">(sortOrder)

  const handleSort = (columnId: string) => {
    const column = columns.find((c) => c.id === columnId)
    if (!column?.sortable) return

    let newDirection: "asc" | "desc" = "asc"
    if (internalSortBy === columnId && internalSortOrder === "asc") {
      newDirection = "desc"
    }

    setInternalSortBy(columnId)
    setInternalSortOrder(newDirection)

    if (onSort) {
      onSort(columnId, newDirection)
    }
  }

  const getCellValue = (row: T, column: Column<T>) => {
    if (column.cell) {
      return column.cell(row)
    }
    if (column.accessorKey) {
      return row[column.accessorKey]
    }
    return null
  }

  const getRowClassName = (row: T) => {
    if (typeof rowClassName === "function") {
      return rowClassName(row)
    }
    return rowClassName
  }

  return (
    <div className="space-y-4">
      <div className={cn("rounded-md border", className)}>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={column.id}
                  className={cn(
                    column.className,
                    column.sortable && "cursor-pointer select-none hover:bg-muted/50"
                  )}
                  onClick={() => column.sortable && handleSort(column.id)}
                >
                  <div className="flex items-center gap-2">
                    {column.header}
                    {column.sortable && (
                      <span className="text-muted-foreground">
                        {internalSortBy === column.id ? (
                          internalSortOrder === "asc" ? (
                            <ArrowUpIcon className="h-4 w-4" />
                          ) : (
                            <ArrowDownIcon className="h-4 w-4" />
                          )
                        ) : (
                          <ArrowUpIcon className="h-4 w-4 opacity-0 group-hover:opacity-50" />
                        )}
                      </span>
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              // Loading skeleton rows
              Array.from({ length: pagination?.limit || 5 }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  {columns.map((column) => (
                    <TableCell key={column.id}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : data.length === 0 ? (
              // Empty state
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              // Data rows
              data.map((row, index) => (
                <TableRow
                  key={index}
                  className={cn(
                    onRowClick && "cursor-pointer",
                    getRowClassName(row)
                  )}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((column) => (
                    <TableCell key={column.id} className={column.className}>
                      {getCellValue(row, column)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {pagination && !loading && (
        <DataTablePagination
          pagination={pagination}
          onPageChange={onPageChange}
        />
      )}
    </div>
  )
}

interface DataTablePaginationProps {
  pagination: PaginationMeta
  onPageChange?: (page: number) => void
}

function DataTablePagination({
  pagination,
  onPageChange,
}: DataTablePaginationProps) {
  const { page, totalPages, total, limit } = pagination

  const startItem = (page - 1) * limit + 1
  const endItem = Math.min(page * limit, total)

  const canGoPrevious = page > 1
  const canGoNext = page < totalPages

  return (
    <div className="flex items-center justify-between px-2">
      <div className="text-sm text-muted-foreground">
        Showing <span className="font-medium">{startItem}</span> to{" "}
        <span className="font-medium">{endItem}</span> of{" "}
        <span className="font-medium">{total}</span> results
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange?.(1)}
          disabled={!canGoPrevious}
        >
          <ChevronsLeftIcon className="h-4 w-4" />
          <span className="sr-only">First page</span>
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange?.(page - 1)}
          disabled={!canGoPrevious}
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span className="sr-only">Previous page</span>
        </Button>
        <div className="flex items-center gap-1 text-sm">
          <span className="font-medium">{page}</span>
          <span className="text-muted-foreground">of</span>
          <span className="font-medium">{totalPages}</span>
        </div>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange?.(page + 1)}
          disabled={!canGoNext}
        >
          <ChevronRightIcon className="h-4 w-4" />
          <span className="sr-only">Next page</span>
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange?.(totalPages)}
          disabled={!canGoNext}
        >
          <ChevronsRightIcon className="h-4 w-4" />
          <span className="sr-only">Last page</span>
        </Button>
      </div>
    </div>
  )
}

export { DataTablePagination }
