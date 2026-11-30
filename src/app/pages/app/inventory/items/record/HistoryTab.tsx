import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../../../components/Button/Button';
import { DataTable, type DataColumn, type DataSort } from '../../../../../../components/DataTable/DataTable';
import { PageTracker } from '../../../../../../components/PageTracker/PageTracker';
import { SearchInput } from '../../../../../../components/SearchBar/SearchBar';
import { Tag } from '../../../../../../components/Tag/Tag';
import { AppLink } from '../../../../../components/AppLink';
import { AppModal } from '../../../../../components/AppModal';
import { useHelperFlag } from '../../../../../shell/helperFlags';
import { HelperToggle, PrototypeHelper } from '../../../../../shell/PrototypeHelper';
import { PAGE_SIZES } from '../../record/tableKit';
import { hashOf, type HistoryEntry, type Item, type Order } from '../itemData';
import { useItems } from '../itemStore';
import { ColumnsModal, nextSort, sortRows } from '../shared';
import { useColumnFilters } from '../../ColumnFilter';
import record from '../../record.module.css';
import listStyles from '../../warehouses.module.css';
import styles from '../items.module.css';

// Warehouse, Action Type and Created By repeat, so they filter
const COLUMNS: DataColumn[] = [
  { key: 'warehouse', label: 'Warehouse', width: 120, filterable: true },
  { key: 'action', label: 'Action Type', width: 150, filterable: true },
  { key: 'performed', label: 'Action Performed', width: 'fill', sortable: false },
  { key: 'createdBy', label: 'Created By', width: 170, filterable: true },
  { key: 'date', label: 'Date Created', width: 140 },
];
const COLUMN_OPTIONS = COLUMNS.map(c => ({ key: c.key, label: c.label, locked: c.key === 'action' || c.key === 'performed' }));

// The item history's orders are sample data that the Orders list doesn't hold, so links open the list
const ORDERS_PATH = '/app/inventory/orders';
const warehousePath = (code: string, tab?: string) => `/app/inventory/warehouses/${encodeURIComponent(code)}${tab ? `?tab=${tab}` : ''}`;

/**
 * The time of day an entry was made (the sample data keeps only the date): the same on every load, between 7:00 AM and
 * 5:59:59 PM. Figma's Date Created shows it under the date, e.g. "12:37:45 PM".
 */
function secondsOf(h: HistoryEntry) {
  const n = hashOf(h.id);
  return (7 + (n % 11)) * 3600 + ((n >> 4) % 60) * 60 + ((n >> 10) % 60);
}
function timeOf(h: HistoryEntry) {
  const t = secondsOf(h);
  const hours = Math.floor(t / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${hours % 12 || 12}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)} ${hours < 12 ? 'AM' : 'PM'}`;
}

const cellValue = (h: HistoryEntry, key: string): string | number =>
  key === 'date' ? (Date.parse(h.date) || 0) + secondsOf(h) * 1000 : key === 'warehouse' ? h.warehouse : key === 'createdBy' ? h.createdBy : h.action;

/**
 * Item record › History (ITEMS.md §7; Figma 283:76194): what happened to the item in each warehouse, newest first.
 * The Action Type chip opens the Stock, Pick or Build order; the sentence links its location and order.
 */
export function HistoryTab({ item }: { item: Item }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<DataSort | undefined>({ key: 'date', direction: 'descending' });
  const [columns, setColumns] = useState(COLUMNS.map(c => c.key));
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [opened, setOpened] = useState<HistoryEntry | null>(null);

  // Helper switch: "No history" lists none (the store keeps it)
  const noHistory = useHelperFlag('itemHistory.empty');
  const history: HistoryEntry[] = noHistory ? [] : item.history;
  const colFilters = useColumnFilters(history, (h, key) => String(cellValue(h, key)));
  const q = query.trim().toLowerCase();
  const found = history.filter(
    h => (!q || `${h.warehouse} ${h.action} ${h.performed} ${h.order?.number ?? ''} ${h.createdBy} ${h.date}`.toLowerCase().includes(q)) && colFilters.matches(h),
  );
  const rows = sortRows(found, sort, cellValue);
  useEffect(() => setPage(1), [query, pageSize, colFilters.filters]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  const pageRows = rows.slice((current - 1) * pageSize, current * pageSize);
  const tableColumns = COLUMNS.filter(c => columns.includes(c.key));

  /** The sentence, with the stock location and the order as links. */
  function sentence(h: HistoryEntry): ReactNode {
    const location = item.stock.find(s => s.warehouse === h.warehouse && h.performed.includes(s.location))?.location;
    const [before, after] = location ? h.performed.split(location) : [h.performed, ''];
    return (
      <span className={styles.sentence}>
        {before}
        {location && (
          <AppLink to={warehousePath(h.warehouse, 'locations')} size="small">
            {location}
          </AppLink>
        )}
        {after}
        {h.order ? (
          <>
            {' '}
            {/* The order number and the period stay on one line */}
            <span className={styles.sentenceEnd}>
              <AppLink to={ORDERS_PATH} size="small">
                {h.order.number}
              </AppLink>
              .
            </span>
          </>
        ) : (
          '.'
        )}
      </span>
    );
  }

  return (
    <div className={record.tab}>
      <PrototypeHelper title="History">
        <HelperToggle flag="itemHistory.empty" label="No history" />
      </PrototypeHelper>

      <section className={record.card} aria-label="History">
        <div className={styles.toolbar} data-inset role="toolbar" aria-label="History">
          <Button size="medium" variant="primary" icon="view-column" onClick={() => setColumnsOpen(true)}>
            Columns
          </Button>
          <SearchInput className={styles.search} aria-label="Search history" placeholder="Search" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className={styles.tableStack}>
          {/* Volt Data Table (Figma "Data Table" page), as on the warehouse's tabs; Warehouse, Action Type and Created
              By filter (a checkbox list of their values) */}
          <div ref={colFilters.boxRef} className={listStyles.tableBox}>
            <DataTable
              aria-label={`History of ${item.name}`}
              columns={tableColumns}
              rows={pageRows}
              rowLabel={h => `${h.action} ${h.date}`}
              sort={sort}
              onSortChange={k => setSort(nextSort(k))}
              {...colFilters.tableProps}
              totalRows={history.length}
              empty={history.length === 0 ? 'Nothing has happened to this item yet.' : 'No history matches your search or filters.'}
              cells={h => ({
                warehouse: (
                  <AppLink to={warehousePath(h.warehouse)} size="small">
                    {h.warehouse}
                  </AppLink>
                ),
                // Figma: a teal button that opens the order. An adjustment has no order to open, so it's a plain tag
                action: h.order ? (
                  <Button size="medium" variant="brand" onClick={() => setOpened(h)} aria-label={`Open ${h.action} ${h.order.number}`}>
                    {h.action}
                  </Button>
                ) : (
                  <Tag size="medium">{h.action}</Tag>
                ),
                performed: sentence(h),
                createdBy: h.createdBy,
                // The date with the time under it
                date: (
                  <span className={styles.dateTime}>
                    {h.date}
                    <span>{timeOf(h)}</span>
                  </span>
                ),
              })}
            />
            {colFilters.popover(tableColumns)}
          </div>
          {rows.length > 0 && (
            <PageTracker
              page={current}
              pageCount={pageCount}
              onPageChange={setPage}
              pageSize={pageSize}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={setPageSize}
              maxPageButtons={5}
              label="History pages"
            />
          )}
        </div>
      </section>

      <OrderModal entry={opened} onClose={() => setOpened(null)} />

      <ColumnsModal
        open={columnsOpen}
        columns={COLUMN_OPTIONS}
        visible={columns}
        onClose={() => setColumnsOpen(false)}
        onApply={keys => {
          setColumns(keys);
          setColumnsOpen(false);
        }}
      />
    </div>
  );
}

/* ---------- Stock Order / Pick Order / Build Order ---------- */

// Figma 283:76609 / 283:76769 / 283:76940: the order's row, with the columns sharing the width equally
const ORDER_COLUMNS: DataColumn[] = [
  { key: 'number', label: 'Order Number', width: 'fill', sortable: false },
  { key: 'createdBy', label: 'Created By', width: 'fill', sortable: false },
  { key: 'createdOn', label: 'Created On', width: 'fill', sortable: false },
  { key: 'dueOn', label: 'Due On', width: 'fill', sortable: false },
  { key: 'warehouse', label: 'Warehouse', width: 'fill', sortable: false },
  { key: 'status', label: 'Status', width: 'fill', sortable: false },
];
// Build Order: the assembly or kit being built
const BUILD_COLUMNS: DataColumn[] = [
  { key: 'system', label: 'System Assembly #', width: 200, sortable: false },
  { key: 'number', label: 'Assembly #', width: 200, sortable: false },
  { key: 'name', label: 'Assembly Name', width: 'fill', sortable: false },
];
const lineColumns = (build: boolean): DataColumn[] => [
  { key: 'type', label: 'Item Type', width: 112, sortable: false },
  { key: 'number', label: 'Item Number', width: 180, sortable: false },
  { key: 'name', label: 'Item Name', width: 'fill', sortable: false },
  { key: 'requested', label: build ? 'Qty Required' : 'Requested Quantity', width: build ? 152 : 172, sortable: false },
  { key: 'picked', label: build ? 'Qty Picked' : 'Pick Quantity', width: build ? 120 : 132, sortable: false },
  { key: 'difference', label: 'Difference', width: 112, sortable: false },
];

/** A small read-only table inside the order modal (Volt Data Table, no sort or filters). */
function StaticTable({ label, columns, rows }: { label: string; columns: DataColumn[]; rows: { id: string; cells: Record<string, ReactNode> }[] }) {
  return <DataTable aria-label={label} columns={columns} rows={rows} cells={r => r.cells} />;
}

/**
 * Stock Order / Pick Order / Build Order (ITEMS.md §7; Figma 283:76609, 283:76769, 283:76940): the order's row, a
 * build order's assembly, then its items with what was requested and picked, each table under a line. The footer has
 * "Last Modified" with Cancel and Go To Order (Orders).
 */
function OrderModal({ entry, onClose }: { entry: HistoryEntry | null; onClose: () => void }) {
  const all = useItems();
  const navigate = useNavigate();
  const order: Order | undefined = entry?.order;
  const find = (id: string) => all.find(i => i.id === id);
  const built = order?.build ? find(order.build.itemId) : undefined;
  const count = (n: number) => n.toLocaleString('en-US');
  return (
    <AppModal
      open={!!order}
      onClose={onClose}
      // Figma's order modals are 1360px; a narrower window shrinks it to fit
      width={1360}
      title={entry?.action ?? ''}
      footerNote={
        order && (
          <span className="text-medium-regular">
            Last Modified: <strong className="text-medium-bold">{order.modified}</strong>
          </span>
        )
      }
      primaryAction={{
        label: 'Go To Order',
        onClick: () => {
          onClose();
          navigate(ORDERS_PATH);
        },
      }}
    >
      {entry && order && (
        <div className={styles.orderModalBody}>
          <StaticTable
            label="Order"
            columns={ORDER_COLUMNS}
            rows={[
              {
                id: order.number,
                cells: {
                  number: order.number,
                  createdBy: order.createdBy,
                  createdOn: order.createdOn,
                  dueOn: order.dueOn,
                  warehouse: order.warehouse,
                  status: <Tag size="medium">{order.status}</Tag>,
                },
              },
            ]}
          />
          {order.build && (
            <>
              <hr className={styles.orderModalLine} />
              <StaticTable
                label={`${built?.type ?? 'Assembly'} built`}
                columns={BUILD_COLUMNS}
                rows={[
                  {
                    id: order.build.itemId,
                    cells: {
                      system: order.build.itemId,
                      number: built?.customNumber || '—',
                      name: built?.name ?? 'A deleted item',
                    },
                  },
                ]}
              />
            </>
          )}
          <hr className={styles.orderModalLine} />
          <StaticTable
            label="Order items"
            columns={lineColumns(!!order.build)}
            rows={order.lines.map(l => {
              const it = find(l.itemId);
              const diff = l.picked - l.requested;
              return {
                id: l.itemId,
                cells: {
                  type: it?.type ?? '—',
                  number: l.itemId,
                  name: it?.name ?? 'A deleted item',
                  requested: count(l.requested),
                  picked: count(l.picked),
                  difference: <span className={diff < 0 ? styles.negative : undefined}>{diff > 0 ? `+${count(diff)}` : count(diff)}</span>,
                },
              };
            })}
          />
        </div>
      )}
    </AppModal>
  );
}
