'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, RefreshCw } from 'lucide-react';
import { getShellContext, listItems, listWarehouses } from '@/app/actions/finance';
import { PageHeader, type ErpShellContext } from '@/components/erp/ErpShell';
import { StandaloneShell } from '@/components/erp/StandaloneShell';
import { MetricCard } from '@/components/erp/MetricCard';
import { StatusBadge } from '@/components/erp/StatusBadge';
import { DataTable, type DataColumn } from '@/components/erp/DataTable';

type Movement = {
  id: string;
  itemId: string;
  warehouseId: string;
  movementType: string;
  quantity: number | string;
  unitCost?: number | string;
  referenceType?: string;
  referenceId?: string;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
};

type ItemOption = { id: string; sku: string; name: string };
type WarehouseOption = { id: string; name: string };

const REQUEST_TIMEOUT_MS = 15000;

export default function StockMovementsPage() {
  const [shell, setShell] = useState<ErpShellContext | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setLoading(true);
    setError(null);
    try {
      const [ctx, res, catItems, whs] = await Promise.all([
        getShellContext(),
        fetch('/api/stock-movements', {
          signal: controller.signal,
          credentials: 'same-origin',
        }),
        listItems().catch(() => []),
        listWarehouses().catch(() => []),
      ]);
      clearTimeout(timeoutId);
      setShell(ctx);
      setItems(catItems as ItemOption[]);
      setWarehouses(whs as WarehouseOption[]);

      if (!res.ok) {
        if (res.status === 401) throw new Error('Please sign in to continue.');
        if (res.status === 403) throw new Error('You do not have access to stock movements.');
        throw new Error(`Request failed (${res.status})`);
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Unexpected response from server.');
      }
      const data = await res.json();
      if (!mountedRef.current || controller.signal.aborted) return;
      setMovements(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!mountedRef.current || controller.signal.aborted) return;
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load stock movements.');
      }
      setMovements([]);
    } finally {
      clearTimeout(timeoutId);
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const warehouseMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);

  const filteredMovements = useMemo(() => {
    if (typeFilter === 'all') return movements;
    return movements.filter((m) => m.movementType === typeFilter);
  }, [movements, typeFilter]);

  const inboundCount = movements.filter((m) => m.movementType === 'in').length;
  const outboundCount = movements.filter((m) => m.movementType === 'out').length;

  const columns: DataColumn<Movement>[] = [
    {
      id: 'item',
      header: 'Item',
      sortable: true,
      sortValue: (m) => itemMap.get(m.itemId)?.name ?? m.itemId,
      csvValue: (m) => {
        const it = itemMap.get(m.itemId);
        return it ? `${it.sku} - ${it.name}` : m.itemId;
      },
      cell: (m) => {
        const it = itemMap.get(m.itemId);
        return it ? (
          <div>
            <div className="font-medium text-foreground">{it.name}</div>
            <div className="font-mono text-[11px] text-muted-foreground">{it.sku}</div>
          </div>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{m.itemId.slice(0, 8)}...</span>
        );
      },
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      sortable: true,
      sortValue: (m) => warehouseMap.get(m.warehouseId) ?? m.warehouseId,
      csvValue: (m) => warehouseMap.get(m.warehouseId) ?? m.warehouseId,
      cell: (m) => (
        <span className="text-xs text-foreground">
          {warehouseMap.get(m.warehouseId) ?? `${m.warehouseId.slice(0, 8)}...`}
        </span>
      ),
    },
    {
      id: 'type',
      header: 'Movement',
      sortable: true,
      sortValue: (m) => m.movementType,
      csvValue: (m) => m.movementType,
      cell: (m) => {
        const tone =
          m.movementType === 'in'
            ? 'success'
            : m.movementType === 'out'
              ? 'info'
              : 'warning';
        return <StatusBadge status={m.movementType} tone={tone} />;
      },
    },
    {
      id: 'quantity',
      header: 'Quantity',
      align: 'right',
      sortable: true,
      sortValue: (m) => Number(m.quantity),
      csvValue: (m) => Number(m.quantity),
      cell: (m) => (
        <span className="tabular-nums font-medium text-foreground">
          {Number(m.quantity).toLocaleString()}
        </span>
      ),
    },
    {
      id: 'reference',
      header: 'Reference',
      csvValue: (m) => m.referenceNumber || m.referenceType || '—',
      cell: (m) => (
        <span className="font-mono text-xs text-muted-foreground">
          {m.referenceNumber || m.referenceType || '—'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Recorded At',
      sortable: true,
      sortValue: (m) => m.createdAt,
      csvValue: (m) => m.createdAt,
      cell: (m) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {new Date(m.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <StandaloneShell
      context={shell}
      activeKey="stock-movements"
      breadcrumbs={[{ label: 'Inventory' }, { label: 'Stock Movements' }]}
      loading={loading}
      error={error}
      onRetry={loadData}
    >
      <PageHeader
        eyebrow="Inventory Ledger"
        title="Stock Movements"
        description="Immutable ledger of inbound receipts, dispatches, transfers, and manual stock adjustments."
        actions={
          <button
            type="button"
            className="button-secondary"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Ledger
          </button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Total Movements"
          value={movements.length}
          note="All warehouse ledger events"
          icon={<ArrowLeftRight className="h-4 w-4" />}
          tone="primary"
        />
        <MetricCard
          label="Inbound Receipts"
          value={inboundCount}
          note="Stock additions & returns"
          icon={<ArrowDownLeft className="h-4 w-4" />}
          tone="success"
        />
        <MetricCard
          label="Outbound Dispatches"
          value={outboundCount}
          note="Fulfillments & issues"
          icon={<ArrowUpRight className="h-4 w-4" />}
          tone="teal"
        />
      </div>

      <DataTable
        data={filteredMovements}
        columns={columns}
        rowKey={(m) => m.id}
        loading={loading}
        error={error}
        onRetry={loadData}
        searchPlaceholder="Search movements by item, SKU, warehouse, or reference..."
        searchPredicate={(m, q) => {
          const it = itemMap.get(m.itemId);
          return [
            it?.name,
            it?.sku,
            warehouseMap.get(m.warehouseId),
            m.movementType,
            m.referenceNumber,
            m.referenceType,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q);
        }}
        filters={[
          {
            id: 'movementType',
            label: 'Filter by movement type',
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              { label: 'All movement types', value: 'all' },
              { label: 'Inbound (in)', value: 'in' },
              { label: 'Outbound (out)', value: 'out' },
              { label: 'Adjustment', value: 'adjustment' },
            ],
          },
        ]}
        exportFilename="stock-movements"
        emptyTitle="No stock movements recorded"
        emptyDescription="Stock movements appear automatically as goods receipts are confirmed, orders are fulfilled, or stock adjustments are posted."
      />
    </StandaloneShell>
  );
}
