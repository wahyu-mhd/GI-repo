'use client'

import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/feedback-state'
import { cn } from '@/lib/utils'

export type DataTableColumn<T> = {
  key: string
  header: string
  cell: (row: T) => React.ReactNode
  className?: string
}

export function SearchableDataTable<T>({
  rows,
  columns,
  getRowKey,
  searchPlaceholder = 'Search…',
  filter,
  emptyTitle = 'No records found',
  emptyDescription,
  className,
}: {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string
  searchPlaceholder?: string
  filter?: (row: T, query: string) => boolean
  emptyTitle?: string
  emptyDescription?: string
  className?: string
}) {
  const [query, setQuery] = useState('')
  const visibleRows = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return normalized && filter ? rows.filter(row => filter(row, normalized)) : rows
  }, [filter, query, rows])

  return (
    <div className={cn('space-y-4', className)}>
      <Input value={query} onChange={event => setQuery(event.target.value)} placeholder={searchPlaceholder} aria-label={searchPlaceholder} type="search" />
      {visibleRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>{columns.map(column => <th key={column.key} className={cn('px-4 py-3 font-semibold', column.className)}>{column.header}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibleRows.map(row => (
                <tr key={getRowKey(row)} className="transition-colors hover:bg-muted/40">
                  {columns.map(column => <td key={column.key} className={cn('px-4 py-3 align-middle', column.className)}>{column.cell(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
