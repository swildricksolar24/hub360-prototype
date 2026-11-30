import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, type BadgeColor } from '../../../../../components/Badge/Badge';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { PageTracker } from '../../../../../components/PageTracker/PageTracker';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { AppLink } from '../../../../components/AppLink';
import { ColumnFilter, filterOptions, matchesFilters, withFilter, type ColumnFilters } from '../ColumnFilter';
import { RowMenu } from '../record/RowMenu';
import { PAGE_SIZES } from '../record/tableKit';
import { available, type Item, type StockRow } from './itemData';
import { itemPath } from './itemStore';
import { nextSort, sortRows, useSelection } from './shared';
import warehouseStyles from '../warehouses.module.css';
import styles from './items.module.css';

/**
 * One row: an item's stock in one warehouse location, or (stock null) an item with no stock anywhere. A By Item line
 * (the Items list's Stock view) also has `parts`, the item's stock rows that `stock` adds up.
 */
export type StockLine = { item: Item; stock: StockRow | null; parts?: StockRow[] };

/** A stock line's row id: its stock record's (a By Item line's is "<item>-all"); an item with no stock gets its own. */
export const lineId = (l: StockLine) => l.stock?.id ?? `${l.item.id}-no-stock`;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/**
 * A whole item as one stock line, its amounts added up across its warehouses. The Items list's By Item table
 * (ByItemStockTable) draws its own rows now; this line still gives each item row its id and feeds Actions ▾. Warehouse
 * is the code when there's one ("N warehouses" otherwise), Location the same; an item with no stock keeps "—".
 */
export function rollUpStock(item: Item): StockLine {
  const parts = item.stock;
  if (!parts.length) return { item, stock: null, parts };
  const warehouses = [...new Set(parts.map(s => s.warehouse))];
  const locations = [...new Set(parts.map(s => `${s.warehouse} ${s.location}`))];
  const sum = (k: (typeof NUMBERS)[number]) => parts.reduce((t, s) => t + s[k], 0);
  return {
    item,
    parts,
    stock: {
      id: `${item.id}-all`,
      warehouse: warehouses.length === 1 ? warehouses[0] : count(warehouses.length, 'warehouse', 'warehouses'),
      location: locations.length === 1 ? parts[0].location : count(locations.length, 'location', 'locations'),
      onHand: sum('onHand'),
      allocated: sum('allocated'),
      committed: sum('committed'),
      frozen: sum('frozen'),
    },
  };
}

/** Columns whose values repeat across stock rows, so filtering by them makes sense (not the amounts). */
const STOCK_FILTER_KEYS = new Set(['item', 'category', 'warehouse', 'location', 'status']);
/**
 * Figma "→ Items" Stock (681:14475): Item (the number, with the name under it) · Category · Warehouse · On Hand ·
 * Allocated · Committed · Frozen · Available · Status, each with a sort (filters on Item, Category, Warehouse, Location and Status). Location is not in Figma; it's
 * offered under Columns.
 */
const ALL_COLUMNS: DataColumn[] = ([
  // Never narrower than the longest full item number on one line ("PA-0002-AJ89-98HB")
  { key: 'item', label: 'Item', width: 'fill', minWidth: 172 },
  { key: 'category', label: 'Category', width: 132, minWidth: 124 },
  { key: 'warehouse', label: 'Warehouse', width: 136, minWidth: 136 },
  { key: 'onHand', label: 'On Hand', width: 120, minWidth: 120 },
  { key: 'allocated', label: 'Allocated', width: 124, minWidth: 124, priority: 3 },
  { key: 'committed', label: 'Committed', width: 136, minWidth: 136, priority: 2 },
  { key: 'frozen', label: 'Frozen', width: 96, minWidth: 92, priority: 4 },
  { key: 'available', label: 'Available', width: 126, minWidth: 126 },
  { key: 'location', label: 'Location', width: 120, minWidth: 120, priority: 1 },
  { key: 'status', label: 'Status', width: 156, minWidth: 152 },
] satisfies DataColumn[]).map(c => ({ ...c, filterable: STOCK_FILTER_KEYS.has(c.key) }));
export const STOCK_COLUMN_OPTIONS = ALL_COLUMNS.map(c => ({ key: c.key, label: c.label, locked: c.key === 'item' || c.key === 'warehouse' }));
/** The Items list's Stock view starts with Figma's columns (Location can be added under Columns). */
export const DEFAULT_STOCK_COLUMNS = STOCK_COLUMN_OPTIONS.map(c => c.key).filter(k => k !== 'location');

/** The status tag: an inactive item is "Inactive (catalog)"; otherwise its available stock against its reorder point. */
type StockStatus = 'Stocked' | 'Below reorder pt' | 'Inactive (catalog)';
const STATUS_COLOR: Record<StockStatus, BadgeColor> = { Stocked: 'green', 'Below reorder pt': 'amber', 'Inactive (catalog)': 'black' };
const below = (item: Item, stock: StockRow | null) => {
  const left = stock ? available(stock) : 0;
  return left === 0 || (item.reorderPoint != null && left < item.reorderPoint);
};
/** A By Item line takes the most urgent of its warehouse lines: "Below reorder pt" if any of them is. */
export function stockStatus({ item, stock, parts }: StockLine): StockStatus {
  if (!item.active) return 'Inactive (catalog)';
  const urgent = parts ? parts.length === 0 || parts.some(s => below(item, s)) : below(item, stock);
  return urgent ? 'Below reorder pt' : 'Stocked';
}

const NUMBERS = ['onHand', 'allocated', 'committed', 'frozen'] as const;
const value = (line: StockLine, key: string): string | number => {
  const { item, stock, parts } = line;
  if (key === 'item') return item.id;
  if (key === 'category') return item.category;
  if (key === 'warehouse') return stock?.warehouse ?? '';
  if (key === 'location') return stock?.location ?? '';
  if (key === 'status') return stockStatus(line);
  // By Item adds up each warehouse line's Available (each is never below 0)
  if (key === 'available') return parts ? parts.reduce((t, s) => t + available(s), 0) : stock ? available(stock) : 0;
  return stock ? stock[key as (typeof NUMBERS)[number]] : 0;
};
/** A cell's text for the column filters' value lists: the Item column lists item names. */
const filterText = (line: StockLine, key: string) => (key === 'item' ? line.item.name : String(value(line, key)));
const n = (v: number) => v.toLocaleString('en-US');

/**
 * The Stock table on the Volt Data Table, with column filters, a ••• per row and a pager. Used by the Items list's
 * Stock view (Figma 681:14475); `totals` adds a Totals row. (An item's own Stock tab is record/StockTab.tsx.)
 */
export function StockTable({
  lines,
  columns,
  label,
  totals = false,
  view,
  selection,
}: {
  lines: StockLine[];
  columns?: string[];
  label: string;
  totals?: boolean;
  /** The Items list's By Warehouse | By Item tab: a change clears the checked rows and goes back to page 1. */
  view?: string;
  /** The checked rows, when the page needs them (the Items list's Actions ▾); otherwise the table keeps its own. */
  selection?: ReturnType<typeof useSelection>;
}) {
  const navigate = useNavigate();
  const [sort, setSort] = useState<DataSort | undefined>();
  const [filters, setFilters] = useState<ColumnFilters>({});
  const [filterOpen, setFilterOpen] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tableRef = useRef<HTMLDivElement>(null);
  const own = useSelection();
  const sel = selection ?? own;
  useEffect(() => setPage(1), [lines.length, filters, pageSize]);
  const firstView = useRef(view);
  useEffect(() => {
    if (view === firstView.current) return;
    firstView.current = view;
    sel.clear();
    setPage(1);
    setMenuFor(null);
    setFilterOpen(null);
    // Warehouse and Location read differently in the two views ("PHX-124" vs "3 warehouses"), so their filters go
    setFilters(f => withFilter(withFilter(f, 'warehouse', []), 'location', []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const shown = ALL_COLUMNS.filter(c => !columns || columns.includes(c.key));
  // Without the Item column (an item's own record), Location takes the spare width
  const cols = shown.some(c => c.width === 'fill') ? shown : shown.map(c => (c.key === 'location' ? { ...c, width: 'fill' as const, priority: undefined } : c));
  const matching = lines.filter(l => matchesFilters(l, filters, filterText));
  const rows = sortRows(matching, sort, value);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  // DataTable keys rows by id: a stock line's is its stock record's (an item with no stock gets its own)
  const pageRows = rows.slice((current - 1) * pageSize, current * pageSize).map(l => ({ ...l, id: lineId(l) }));

  // The Totals row (an item's Stock tab) sums every matching line, not only this page
  const sums: Record<string, string> = { warehouse: 'Totals' };
  for (const k of [...NUMBERS, 'available']) sums[k] = n(rows.reduce((t, l) => t + (value(l, k) as number), 0));

  return (
    <div className={styles.tableStack}>
      {/* The box around the table places a column's filter pop-over under its header cell */}
      <div className={warehouseStyles.tableBox} ref={tableRef}>
        <DataTable
          aria-label={label}
          columns={cols}
          rows={pageRows}
          totalRows={lines.length}
          rowLabel={l => (l.parts ? l.item.name : l.stock ? `${l.item.name} at ${l.stock.location}` : `${l.item.name} (no stock)`)}
          sort={sort}
          onSortChange={k => setSort(nextSort(k))}
          onFilter={key => setFilterOpen(open => (open === key ? null : key))}
          activeFilters={Object.keys(filters)}
          openFilter={filterOpen ?? undefined}
          selected={pageRows.map(l => l.id).filter(id => sel.selected.has(id))}
          onSelectedChange={ids => {
            sel.setMany(
              pageRows.map(l => l.id),
              false,
            );
            sel.setMany(ids, true);
          }}
          inactive={l => !l.item.active}
          empty={Object.keys(filters).length ? 'No stock matches these filters.' : 'No stock on hand in any warehouse.'}
          onMore={l => setMenuFor(m => (m === l.id ? null : l.id))}
          renderAfterRow={l =>
            menuFor === l.id && (
              <RowMenu
                label={l.stock && !l.parts ? `${l.item.name} at ${l.stock.warehouse}` : l.item.name}
                onClose={() => setMenuFor(null)}
                items={[
                  { label: 'View Item', onSelect: () => navigate(itemPath(l.item.id)) },
                  // By Item: the line is the whole item, so its menu only opens the item
                  ...(l.stock && !l.parts
                    ? [{ label: 'View Warehouse Stock', onSelect: () => navigate(`/app/inventory/warehouses/${encodeURIComponent(l.stock!.warehouse)}?tab=stock`) }]
                    : []),
                ]}
              />
            )
          }
          cells={l => {
            const status = stockStatus(l);
            return {
              // Volt TwoLineCell: the number (it opens the record) with the name under it
              item: (
                <TwoLineCell
                  title={
                    <AppLink to={itemPath(l.item.id)} size="small">
                      {l.item.id}
                    </AppLink>
                  }
                  description={l.item.name}
                />
              ),
              category: l.item.category || '—',
              // The warehouse opens its record (a rolled-up "N warehouses" line has no one warehouse to open)
              warehouse:
                l.stock && (!l.parts || new Set(l.parts.map(s => s.warehouse)).size === 1) ? (
                  <AppLink to={`/app/inventory/warehouses/${encodeURIComponent(l.parts?.[0]?.warehouse ?? l.stock.warehouse)}`} size="small">
                    {l.stock.warehouse}
                  </AppLink>
                ) : (
                  (l.stock?.warehouse ?? '—')
                ),
              onHand: n(value(l, 'onHand') as number),
              allocated: n(value(l, 'allocated') as number),
              committed: n(value(l, 'committed') as number),
              frozen: n(value(l, 'frozen') as number),
              available: n(value(l, 'available') as number),
              // A By Item line spread over several locations ("3 locations") has no one place to link to
              location: l.stock && (!l.parts || l.parts.length === 1) ? (
                <AppLink to={`/app/inventory/warehouses/${encodeURIComponent(l.stock.warehouse)}?tab=locations`} size="small">
                  {l.stock.location}
                </AppLink>
              ) : (
                (l.stock?.location ?? '—')
              ),
              status: (
                <Badge shape="pill" color={STATUS_COLOR[status]}>
                  {status}
                </Badge>
              ),
            };
          }}
          summary={totals && rows.length > 0 ? sums : undefined}
        />
        {filterOpen && (
          <ColumnFilter
            key={filterOpen}
            anchor={tableRef.current?.querySelector<HTMLElement>(`[role="columnheader"][data-column="${filterOpen}"]`)}
            label={cols.find(c => c.key === filterOpen)?.label ?? ''}
            options={filterOptions(lines, l => filterText(l, filterOpen))}
            value={filters[filterOpen] ?? []}
            onApply={values => {
              setFilters(f => withFilter(f, filterOpen, values));
              setFilterOpen(null);
            }}
            onClose={() => setFilterOpen(null)}
          />
        )}
      </div>
      <PageTracker
        page={current}
        pageCount={pageCount}
        onPageChange={setPage}
        pageSize={pageSize}
        pageSizeOptions={PAGE_SIZES}
        onPageSizeChange={setPageSize}
        maxPageButtons={5}
        label={`${label} pages`}
      />
    </div>
  );
}
