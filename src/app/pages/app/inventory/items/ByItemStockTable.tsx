import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { Icon } from '../../../../../components/Icon/Icon';
import { PageTracker } from '../../../../../components/PageTracker/PageTracker';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { AppLink } from '../../../../components/AppLink';
import { RowMenu } from '../record/RowMenu';
import { PAGE_SIZES } from '../record/tableKit';
import { useWarehouses } from '../warehouseStore';
import { available, type Item } from './itemData';
import { itemPath } from './itemStore';
import { nextSort, sortRows, useSelection } from './shared';
import { inTransit, levelsIn, openPoQty, warehousesOf } from './stockPlanning';
import { lineId, rollUpStock } from './StockTable';
import warehouseStyles from '../warehouses.module.css';
import styles from './items.module.css';

const AMOUNTS = ['onHand', 'allocated', 'frozen', 'available', 'openPos', 'inTransit'] as const;
type Amounts = Record<(typeof AMOUNTS)[number], number>;

/** A warehouse row: one of the item's warehouses, its locations added up. */
type WarehouseRow = Amounts & { id: string; code: string; name: string; reorderPoint: number | null };
/** An item row: the item's warehouses added up, opening to them. */
type ItemRow = Amounts & { id: string; item: Item; warehouses: WarehouseRow[]; reorderPoint: number | null };
type Row = ItemRow | WarehouseRow;
const isItem = (r: Row): r is ItemRow => 'item' in r;

/**
 * Figma "Inventory / Items / Stock" By Item (1192:31502): Item / Warehouse · On Hand · Allocated · Frozen · Available ·
 * Open POs · In Transit · Reorder Pt. On a narrow card Open POs, In Transit, Allocated and Frozen hide in that order.
 */
const BY_ITEM_COLUMNS: DataColumn[] = [
  { key: 'item', label: 'Item / Warehouse', width: 'fill', minWidth: 220 },
  { key: 'onHand', label: 'On Hand', width: 120, minWidth: 116 },
  { key: 'allocated', label: 'Allocated', width: 124, minWidth: 120, priority: 3 },
  { key: 'frozen', label: 'Frozen', width: 100, minWidth: 96, priority: 4 },
  { key: 'available', label: 'Available', width: 126, minWidth: 122 },
  { key: 'openPos', label: 'Open POs', width: 124, minWidth: 120, priority: 1 },
  { key: 'inTransit', label: 'In Transit', width: 124, minWidth: 120, priority: 2 },
  { key: 'reorderPoint', label: 'Reorder Pt', width: 148, minWidth: 136 },
];
export const BY_ITEM_COLUMN_OPTIONS = BY_ITEM_COLUMNS.map(c => ({ key: c.key, label: c.label, locked: c.key === 'item' }));
export const DEFAULT_BY_ITEM_COLUMNS = BY_ITEM_COLUMNS.map(c => c.key);

const n = (v: number) => v.toLocaleString('en-US');
/** The item row's id is the By Item stock line's, so the page's Actions ▾ reads the checked items the same way. */
const itemRowId = (item: Item) => lineId(rollUpStock(item));

/**
 * The Items list's Stock › By Item table (ITEMS.md §6): each item a bold row (its number and name, its warehouses added
 * up) that opens to one plain row per warehouse. Only item rows have checkboxes; the pager pages by item. The first item
 * starts open and the rest closed; a search opens them all.
 */
export function ByItemStockTable({
  items,
  columns,
  selection,
  expandAll,
}: {
  items: Item[];
  columns: string[];
  /** The page's checked stock lines (by item row id), read by Actions ▾. */
  selection: ReturnType<typeof useSelection>;
  /** Opens every item (a search is on). */
  expandAll: boolean;
}) {
  const navigate = useNavigate();
  const warehouses = useWarehouses();
  const [sort, setSort] = useState<DataSort | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  // Figma opens the first item and closes the rest
  const [opened, setOpened] = useState<Set<string>>(() => new Set(items.slice(0, 1).map(itemRowId)));
  useEffect(() => setPage(1), [items.length, pageSize]);

  const nameOf = (code: string) => warehouses.find(w => w.code === code)?.name ?? code;
  const value = (r: Row, key: string): string | number =>
    key === 'item' ? (isItem(r) ? r.item.id : r.name) : key === 'reorderPoint' ? (r.reorderPoint ?? -1) : r[key as keyof Amounts];

  const itemRows = sortRows(
    items.map((item): ItemRow => {
      const id = itemRowId(item);
      const rows = warehousesOf(item).map(({ code, rows: stock }): WarehouseRow => ({
        id: `${id}:wh:${code}`,
        code,
        name: nameOf(code),
        onHand: stock.reduce((t, s) => t + s.onHand, 0),
        allocated: stock.reduce((t, s) => t + s.allocated, 0),
        frozen: stock.reduce((t, s) => t + s.frozen, 0),
        available: stock.reduce((t, s) => t + available(s), 0),
        openPos: openPoQty(item, code),
        inTransit: inTransit(item, code),
        reorderPoint: levelsIn(item, code).reorderPoint,
      }));
      const sum = (k: (typeof AMOUNTS)[number]) => rows.reduce((t, w) => t + w[k], 0);
      return {
        id,
        item,
        warehouses: sortRows(rows, sort, value),
        onHand: sum('onHand'),
        allocated: sum('allocated'),
        frozen: sum('frozen'),
        available: sum('available'),
        openPos: sum('openPos'),
        inTransit: sum('inTransit'),
        // The item's own (global) reorder point, not its warehouses' added up
        reorderPoint: item.reorderPoint,
      };
    }),
    sort,
    value,
  );
  const pageCount = Math.max(1, Math.ceil(itemRows.length / pageSize));
  const current = Math.min(page, pageCount);
  const pageItems = itemRows.slice((current - 1) * pageSize, current * pageSize);
  const isOpen = (r: ItemRow) => r.warehouses.length > 0 && (expandAll || opened.has(r.id));
  const rows: Row[] = pageItems.flatMap(r => [r, ...(isOpen(r) ? r.warehouses : [])]);
  // Figma: an item's warehouse rows alternate Surfaces/Sunken (1st, 3rd…) and Surfaces/Overlay
  const sunken = new Set(pageItems.flatMap(r => r.warehouses.filter((_, i) => i % 2 === 0).map(w => w.id)));

  // Warehouse rows have no checkbox: they show as checked with their item, so the header's select-all reads right
  const itemIds = new Set(pageItems.map(r => r.id));
  const checked = rows.filter(r => selection.selected.has(isItem(r) ? r.id : r.id.split(':wh:')[0])).map(r => r.id);
  const toggle = (id: string) =>
    setOpened(o => {
      const next = new Set(o);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className={styles.tableStack}>
      <div className={warehouseStyles.tableBox}>
        <DataTable
          aria-label="Item stock by item"
          columns={BY_ITEM_COLUMNS.filter(c => columns.includes(c.key))}
          rows={rows}
          totalRows={items.length}
          rowLabel={r => (isItem(r) ? r.item.name : `${r.name}`)}
          sort={sort}
          onSortChange={k => setSort(nextSort(k))}
          selected={checked}
          onSelectedChange={ids => {
            selection.setMany([...itemIds], false);
            selection.setMany(
              ids.filter(id => itemIds.has(id)),
              true,
            );
          }}
          striped={false}
          rowProps={r => ({
            className: isItem(r) ? styles.byItemRow : `${styles.byItemWarehouseRow} ${sunken.has(r.id) ? styles.byItemSunken : ''}`,
          })}
          inactive={r => isItem(r) && !r.item.active}
          empty="No items match your search or filters."
          onMore={r => setMenuFor(m => (m === r.id ? null : r.id))}
          renderAfterRow={r =>
            menuFor === r.id && (
              <RowMenu
                label={isItem(r) ? r.item.name : r.name}
                onClose={() => setMenuFor(null)}
                items={
                  isItem(r)
                    ? [{ label: 'View Item', onSelect: () => navigate(itemPath(r.item.id)) }]
                    : [{ label: 'View Warehouse Stock', onSelect: () => navigate(`/app/inventory/warehouses/${encodeURIComponent(r.code)}?tab=stock`) }]
                }
              />
            )
          }
          cells={r => {
            if (!isItem(r))
              return {
                // The warehouse name opens its record
                item: (
                  <span className={styles.byItemWarehouse}>
                    <AppLink to={`/app/inventory/warehouses/${encodeURIComponent(r.code)}`} size="small">
                      {r.name}
                    </AppLink>
                  </span>
                ),
                onHand: n(r.onHand),
                allocated: n(r.allocated),
                frozen: n(r.frozen),
                available: n(r.available),
                openPos: n(r.openPos),
                inTransit: n(r.inTransit),
                reorderPoint: r.reorderPoint == null ? '—' : n(r.reorderPoint),
              };
            const open = isOpen(r);
            return {
              item: (
                <span className={styles.byItemName}>
                  {r.warehouses.length > 0 ? (
                    <button
                      type="button"
                      className={styles.createToggle}
                      aria-expanded={open}
                      aria-label={`${open ? 'Hide' : 'Show'} the warehouses for ${r.item.name}`}
                      onClick={() => toggle(r.id)}
                    >
                      <Icon name={open ? 'chevron-down' : 'chevron-right'} size={16} color="currentColor" />
                    </button>
                  ) : (
                    // No stock anywhere: nothing to open, but the name lines up with the others
                    <span className={styles.byItemNoToggle} aria-hidden />
                  )}
                  <TwoLineCell
                    title={
                      <AppLink to={itemPath(r.item.id)} size="small">
                        {r.item.id}
                      </AppLink>
                    }
                    description={r.item.name}
                  />
                </span>
              ),
              onHand: <strong>{n(r.onHand)}</strong>,
              allocated: <strong>{n(r.allocated)}</strong>,
              frozen: <strong>{n(r.frozen)}</strong>,
              available: <strong>{n(r.available)}</strong>,
              openPos: <strong>{n(r.openPos)}</strong>,
              inTransit: <strong>{n(r.inTransit)}</strong>,
              reorderPoint: <strong>{r.item.reorderPoint == null ? '—' : `${n(r.item.reorderPoint)} (global)`}</strong>,
            };
          }}
        />
      </div>
      <PageTracker
        page={current}
        pageCount={pageCount}
        onPageChange={setPage}
        pageSize={pageSize}
        pageSizeOptions={PAGE_SIZES}
        onPageSizeChange={setPageSize}
        maxPageButtons={5}
        label="Item stock by item pages"
      />
    </div>
  );
}
