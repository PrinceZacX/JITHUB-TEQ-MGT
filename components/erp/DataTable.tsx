'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Search,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from './StateViews';

export interface DataColumn<T> {
  id: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  csvValue?: (row: T) => string | number;
  hideable?: boolean;
  defaultHidden?: boolean;
  cell: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableFilter {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  searchPredicate,
  filters,
  toolbarActions,
  bulkActions,
  loading = false,
  error,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no records matching your current filters.',
  emptyAction,
  exportFilename,
  defaultPageSize = 10,
  onRowClick,
}: {
  data: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPredicate?: (row: T, query: string) => boolean;
  filters?: DataTableFilter[];
  toolbarActions?: ReactNode;
  bulkActions?: (selectedRows: T[], clearSelection: () => void) => ReactNode;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  exportFilename?: string;
  defaultPageSize?: number;
  onRowClick?: (row: T) => void;
}) {
  const [internalQuery, setInternalQuery] = useState('');
  const query = searchValue !== undefined ? searchValue : internalQuery;
  const setQuery = onSearchChange ?? setInternalQuery;

  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(
    () => new Set(columns.filter((c) => c.defaultHidden).map((c) => c.id)),
  );

  const visibleColumns = useMemo(
    () => columns.filter((col) => !hiddenCols.has(col.id)),
    [columns, hiddenCols],
  );

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    if (searchPredicate) {
      return data.filter((row) => searchPredicate(row, q));
    }
    return data.filter((row) =>
      columns.some((col) => {
        if (!col.csvValue && !col.sortValue) return false;
        const val = String((col.csvValue ?? col.sortValue)?.(row) ?? '').toLowerCase();
        return val.includes(q);
      }),
    );
  }, [data, query, searchPredicate, columns]);

  const sortedData = useMemo(() => {
    if (!sortCol) return filteredData;
    const col = columns.find((c) => c.id === sortCol);
    if (!col?.sortValue) return filteredData;
    const getter = col.sortValue;
    return [...filteredData].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredData, sortCol, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize]);

  const toggleSort = (colId: string) => {
    if (sortCol === colId) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colId);
      setSortDir('asc');
    }
  };

  const toggleColumn = (colId: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(colId)) next.delete(colId);
      else if (visibleColumns.length > 1) next.add(colId);
      return next;
    });
  };

  const allPageKeys = pagedData.map(rowKey);
  const allSelectedOnPage =
    allPageKeys.length > 0 && allPageKeys.every((k) => selectedKeys.has(k));

  const toggleSelectAll = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allSelectedOnPage) {
        allPageKeys.forEach((k) => next.delete(k));
      } else {
        allPageKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  };

  const toggleRow = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectedRows = useMemo(
    () => sortedData.filter((r) => selectedKeys.has(rowKey(r))),
    [sortedData, selectedKeys, rowKey],
  );

  const exportCsv = () => {
    const exportCols = visibleColumns.filter((c) => c.csvValue || c.sortValue);
    if (exportCols.length === 0) return;
    const escape = (val: unknown) => {
      const s = String(val ?? '');
      return `"${s.replaceAll('"', '""')}"`;
    };
    const headerRow = exportCols.map((c) => escape(c.header)).join(',');
    const rows = sortedData.map((row) =>
      exportCols.map((c) => escape((c.csvValue ?? c.sortValue)!(row))).join(','),
    );
    const csv = [headerRow, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${exportFilename ?? 'export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[var(--jt-teal)] focus:outline-none"
            />
          </div>

          {filters?.map((f) => (
            <select
              key={f.id}
              aria-label={f.label}
              value={f.value}
              onChange={(e) => {
                f.onChange(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:border-[var(--jt-teal)] focus:outline-none"
            >
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {exportFilename && sortedData.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              Export CSV
            </button>
          )}

          {columns.some((c) => c.hideable !== false) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setColumnsOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                aria-expanded={columnsOpen}
              >
                <Columns3 className="h-3.5 w-3.5 text-muted-foreground" />
                Columns
              </button>
              {columnsOpen && (
                <div className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-border bg-popover p-2 shadow-[var(--jt-shadow-md)]">
                  <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Visible columns
                  </div>
                  {columns
                    .filter((c) => c.hideable !== false)
                    .map((col) => (
                      <label
                        key={col.id}
                        className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-foreground hover:bg-muted"
                      >
                        <input
                          type="checkbox"
                          checked={!hiddenCols.has(col.id)}
                          onChange={() => toggleColumn(col.id)}
                          className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                        />
                        <span className="truncate">{col.header}</span>
                      </label>
                    ))}
                </div>
              )}
            </div>
          )}

          {toolbarActions}
        </div>
      </div>

      {/* Bulk action bar */}
      {bulkActions && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--jt-info-border)] bg-[var(--jt-info-bg)] px-3.5 py-2 text-xs">
          <span className="font-medium text-foreground">
            {selectedRows.length} {selectedRows.length === 1 ? 'record' : 'records'} selected
          </span>
          <div className="flex items-center gap-2">
            {bulkActions(selectedRows, () => setSelectedKeys(new Set()))}
            <button
              type="button"
              onClick={() => setSelectedKeys(new Set())}
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table or Empty */}
      {sortedData.length === 0 ? (
        <EmptyState
          title={query ? 'No matching records' : emptyTitle}
          description={
            query
              ? `No entries match "${query}". Try clearing the search or adjusting filters.`
              : emptyDescription
          }
          action={
            query ? (
              <button
                type="button"
                className="button-secondary"
                onClick={() => setQuery('')}
              >
                Clear search
              </button>
            ) : (
              emptyAction
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-[var(--jt-radius)] border border-border bg-card shadow-[var(--jt-shadow)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {bulkActions && (
                    <th className="w-10 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={allSelectedOnPage}
                        onChange={toggleSelectAll}
                        aria-label="Select all rows on page"
                        className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                      />
                    </th>
                  )}
                  {visibleColumns.map((col) => {
                    const isSorted = sortCol === col.id;
                    return (
                      <th
                        key={col.id}
                        className={`px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        }`}
                      >
                        {col.sortable && col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.id)}
                            className={`inline-flex items-center gap-1 hover:text-foreground ${
                              col.align === 'right' ? 'flex-row-reverse' : ''
                            }`}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3 w-3 text-[var(--jt-teal)]" />
                              ) : (
                                <ArrowDown className="h-3 w-3 text-[var(--jt-teal)]" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {pagedData.map((row) => {
                  const k = rowKey(row);
                  const checked = selectedKeys.has(k);
                  return (
                    <tr
                      key={k}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`transition-colors hover:bg-muted/40 ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${checked ? 'bg-accent/40' : ''}`}
                    >
                      {bulkActions && (
                        <td
                          className="w-10 px-3 py-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRow(k)}
                            aria-label="Select row"
                            className="h-3.5 w-3.5 accent-[var(--jt-forest)]"
                          />
                        </td>
                      )}
                      {visibleColumns.map((col) => (
                        <td
                          key={col.id}
                          className={`px-3.5 py-2.5 text-[13px] text-foreground ${
                            col.align === 'right'
                              ? 'text-right tabular-nums'
                              : col.align === 'center'
                                ? 'text-center'
                                : 'text-left'
                          } ${col.className ?? ''}`}
                        >
                          {col.cell(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
            <div className="tabular-nums">
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, sortedData.length)} of {sortedData.length} records
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5">
                <span>Rows</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Rows per page"
                  className="h-7 rounded border border-border bg-card px-1.5 text-xs text-foreground"
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className="grid h-7 w-7 place-items-center rounded border border-border bg-card text-foreground disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums px-2 text-foreground">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  aria-label="Next page"
                  className="grid h-7 w-7 place-items-center rounded border border-border bg-card text-foreground disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
