import { useMemo, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { PageTracker } from '../../../../../components/PageTracker/PageTracker';
import { SearchBar } from '../../../../../components/SearchBar/SearchBar';
import { Tabs } from '../../../../../components/Tabs/Tabs';
import { Tile } from '../../../../../components/Tile/Tile';
import {
  ageInDays,
  badgeColor,
  docStatusTone,
  formatKw,
  formatShortDate,
  orders,
  statusTone,
  type Order,
  type OrderStatus,
} from '../data/orders';
import { flowPath, REPORTS_PATH } from '../flow';
import { reportPath, useReports } from '../prototype/reports';
import { PAGE_LOADING } from '../prototype/run';
import { useFlowState } from '../prototype/store';
import { useHelperFlag } from '../../../../shell/helperFlags';
import { showToast } from '../prototype/toast';
import { QbFrame } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import { DeleteReportModal } from './DeleteReportModal';
import styles from './07-live-orders-table.module.css';

/* ---------- the list behind the table (shared with 08, which steps through it) ---------- */

export type OrdersTab = 'all' | 'pending' | 'approved' | 'rejected';
type ColumnKey = 'id' | 'customer' | 'city' | 'type' | 'status' | 'docStatus' | 'created' | 'systemKw';

export type OrdersView = {
  tab: OrdersTab;
  query: string;
  /** 'any' or an OrderStatus */
  status: string;
  /** 'any' | 'Residential' | 'Commercial' */
  type: string;
  /** Days back: '7' | '30' | '90' | 'all' */
  created: string;
  sort: DataSort | null;
  page: number;
  pageSize: number;
  /** Shown columns (ORDER # always shows) */
  columns: ColumnKey[];
};

const ALL_COLUMNS: ColumnKey[] = ['id', 'customer', 'city', 'type', 'status', 'docStatus', 'created', 'systemKw'];

const DEFAULT_VIEW: OrdersView = {
  tab: 'all',
  query: '',
  status: 'any',
  type: 'any',
  created: '90',
  sort: null,
  page: 1,
  pageSize: 8,
  columns: ALL_COLUMNS,
};

const TAB_STATUSES: Record<OrdersTab, OrderStatus[] | null> = {
  all: null,
  pending: ['Pending review'],
  approved: ['Approved'],
  rejected: ['Rejected', 'Canceled'],
};

function compare(a: Order, b: Order, key: string) {
  switch (key) {
    case 'id':
      return Number(a.id) - Number(b.id);
    case 'systemKw':
      return a.systemKw - b.systemKw;
    case 'created':
      return a.created.localeCompare(b.created) || Number(a.id) - Number(b.id);
    default:
      return String(a[key as keyof Order]).localeCompare(String(b[key as keyof Order]));
  }
}

/** The orders the tabs, search, filters and sort leave, in table order. */
export function filterOrders(view: OrdersView): Order[] {
  const q = view.query.trim().toLowerCase().replace(/^#/, '');
  const statuses = TAB_STATUSES[view.tab];
  const list = orders.filter(
    o =>
      (!statuses || statuses.includes(o.status)) &&
      (view.status === 'any' || o.status === view.status) &&
      (view.type === 'any' || o.type === view.type) &&
      (view.created === 'all' || ageInDays(o.created) < Number(view.created)) &&
      (!q || o.id.includes(q) || o.customer.toLowerCase().includes(q) || o.city.toLowerCase().includes(q)),
  );
  if (!view.sort) return list;
  const { key, direction } = view.sort;
  const sign = direction === 'ascending' ? 1 : -1;
  return [...list].sort((a, b) => sign * compare(a, b, key));
}

/** 07's view state (sessionStorage, so 08 and a reload keep it) and the list it gives. */
export function useOrdersView() {
  const [view, setView] = useFlowState<OrdersView>('07.view', DEFAULT_VIEW);
  const list = useMemo(() => filterOrders(view), [view]);
  const update = (patch: Partial<OrdersView>) => setView(v => ({ ...v, page: 1, ...patch }));
  return { view, list, update };
}

/**
 * Which report the table is: one published on 06, opened from Reports (/reports/:reportId), or Figma's sample Orders
 * (/orders, the Helper's 07 and 08). `base` is its path; a record opens under it. `missing`: the report was deleted, or its data reset.
 */
export function useOrdersReport() {
  const { reportId } = useParams();
  const { reports, remove } = useReports();
  const report = reports.find(r => r.id === reportId);
  return { report, remove, base: reportId ? reportPath(reportId) : flowPath('07'), missing: !!reportId && !report };
}

/* ---------- counts (Figma KPI tiles and tabs) ---------- */

const count = (statuses: OrderStatus[]) => orders.filter(o => statuses.includes(o.status)).length;
const TOTAL = orders.length;
const APPROVED = count(['Approved']);
const PENDING = count(['Pending review']);
const REJECTED = count(['Rejected', 'Canceled']);
const PENDING_OLD = orders.filter(o => o.status === 'Pending review' && (o.daysInReview ?? 0) > 7).length;
const n = (v: number) => v.toLocaleString('en-US');
const pct = (v: number) => `${Math.round((v / TOTAL) * 100)}%`;

const STATUS_OPTIONS = [
  { value: 'any', label: 'Any' },
  ...(['Pending review', 'Approved', 'Rejected', 'Canceled'] as const).map(s => ({ value: s, label: s })),
];
const TYPE_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'Residential', label: 'Residential' },
  { value: 'Commercial', label: 'Commercial' },
];
const CREATED_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

/* ---------- table ---------- */

/** Figma column headers (19:1876), with the widths and the order they hide in on a narrow card. */
const COLUMNS: (DataColumn & { key: ColumnKey })[] = [
  { key: 'id', label: 'ORDER #', width: 96 },
  { key: 'customer', label: 'CUSTOMER', width: 'fill', minWidth: 140 },
  { key: 'city', label: 'CITY', width: 110, minWidth: 90, priority: 3 },
  { key: 'type', label: 'TYPE', width: 110, minWidth: 96, priority: 4 },
  { key: 'status', label: 'STATUS', width: 136 },
  { key: 'docStatus', label: 'DOC STATUS', width: 124, priority: 2 },
  { key: 'created', label: 'CREATED', width: 100, priority: 1 },
  { key: 'systemKw', label: 'SYSTEM KW', width: 108, priority: 5 },
];
const VIEW_COLUMN: DataColumn = { key: 'view', label: 'Open', labelHidden: true, sortable: false, width: 80, align: 'end', flush: true };

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge shape="pill" color={badgeColor[statusTone[status]]}>
      {status}
    </Badge>
  );
}

function TabLabel({ label, total }: { label: string; total: number }) {
  return (
    <span className={styles.tabLabel}>
      {label}
      <span className={`text-small-regular ${styles.tabCount}`}>{n(total)}</span>
    </span>
  );
}

export type LiveOrdersScreenProps = {
  /** 08's drawer, drawn over the page. */
  overlay?: ReactNode;
};

/** 07 · Live Orders table (Figma 19:1681). 08 renders it with the order drawer as `overlay`. */
export function LiveOrdersScreen({ overlay }: LiveOrdersScreenProps) {
  const navigate = useNavigate();
  const loading = useHelperFlag(PAGE_LOADING);
  const { view, list, update } = useOrdersView();
  const { report, remove, base, missing } = useOrdersReport();
  const [deleting, setDeleting] = useState(false);
  const title = report?.name ?? 'Orders';
  const pageCount = Math.max(1, Math.ceil(list.length / view.pageSize));
  const page = Math.min(view.page, pageCount);
  const rows = list.slice((page - 1) * view.pageSize, page * view.pageSize);
  const first = list.length ? (page - 1) * view.pageSize + 1 : 0;
  const last = Math.min(page * view.pageSize, list.length);
  const open = (id: string) => navigate(`${base}/${id}`);

  // Deleted: back to Reports, in this tab (or the tab Reports is already open in)
  if (missing) return <Navigate to={REPORTS_PATH} replace state={{ replaceTab: true }} />;

  const columns = [...COLUMNS.filter(c => c.key === 'id' || view.columns.includes(c.key)), VIEW_COLUMN];

  const onSort = (key: string) => {
    const s = view.sort;
    // ascending → descending → back to the default order (newest first)
    const next: DataSort | null =
      s?.key !== key ? { key, direction: 'ascending' } : s.direction === 'ascending' ? { key, direction: 'descending' } : null;
    update({ sort: next });
  };

  const exportCsv = () =>
    showToast('Export started', { body: `${n(list.length)} orders will download as orders.csv.` });

  return (
    <QbFrame
      active={report ? 'reports' : 'orders'}
      breadcrumb={report ? ['Data & Analytics', 'Reports', title] : ['Workspace', title]}
      crumbPaths={report ? [undefined, REPORTS_PATH] : undefined}
      overlay={overlay}
    >
      <Page>
        <PageHeader
          title={title}
          status={<Badge shape="pill" color="green">Live</Badge>}
          subtitle={`Published from the ${report?.query ?? 'Orders'} query · synced from Solarsoft 2 min ago`}
          actions={
            <>
              <Dropdown
                variant="button"
                size="medium"
                icon="view-column"
                aria-label="Columns"
                multiple
                options={COLUMNS.filter(c => c.key !== 'id').map(c => ({ value: c.key, label: c.label }))}
                value={view.columns.filter(c => c !== 'id')}
                renderValue={() => 'Columns'}
                onChange={v => setColumns(v as ColumnKey[])}
              />
              <Button variant="outline" size="medium" icon="export-download" onClick={exportCsv}>
                Export CSV
              </Button>
              <Button variant="brand" size="medium" onClick={() => navigate('/app/query-builder/query')}>
                Edit query
              </Button>
              {/* Not on Figma's sample Orders, which isn't in Reports. Solid red: the red outline is too faint on the page in dark mode */}
              {report && (
                <Button variant="brand-red" size="medium" onClick={() => setDeleting(true)}>
                  Delete
                </Button>
              )}
            </>
          }
        />

        <div className={styles.kpis}>
          <Tile icon="orders" label="Total orders" value={n(TOTAL)} note="All statuses" onClick={() => update({ tab: 'all' })} />
          <Tile icon="success" label="Approved" value={n(APPROVED)} note={`${pct(APPROVED)} of total`} onClick={() => update({ tab: 'approved' })} />
          <Tile
            icon="schedule"
            label="Pending review"
            value={n(PENDING)}
            note={`${pct(PENDING)} · ${PENDING_OLD} older than 7 days`}
            onClick={() => update({ tab: 'pending' })}
          />
          <Tile icon="error" label="Rejected / canceled" value={n(REJECTED)} note={`${pct(REJECTED)} of total`} onClick={() => update({ tab: 'rejected' })} />
        </div>

        <section className={styles.card} aria-label="Orders">
          <div className={styles.tabsRow}>
            <Tabs
              aria-label="Order status"
              className={styles.tabs}
              value={view.tab}
              onChange={tab => update({ tab: tab as OrdersTab })}
              items={[
                { id: 'all', label: <TabLabel label="All" total={TOTAL} /> },
                { id: 'pending', label: <TabLabel label="Pending review" total={PENDING} /> },
                { id: 'approved', label: <TabLabel label="Approved" total={APPROVED} /> },
                { id: 'rejected', label: <TabLabel label="Rejected" total={REJECTED} /> },
              ]}
            />
            <Button
              variant="text"
              size="small"
              onClick={() => showToast('View saved', { body: 'This tab, its filters and sort are saved as a view for you.' })}
            >
              + Save view
            </Button>
          </div>

          <div className={styles.filters}>
            <SearchBar
              className={styles.search}
              placeholder="Search order #, customer, city…"
              value={view.query}
              onChange={query => update({ query })}
            />
            <Dropdown
              variant="button"
              size="small"
              aria-label="Status"
              options={STATUS_OPTIONS}
              value={view.status}
              renderValue={s => `Status: ${s[0]?.label ?? 'Any'}`}
              onChange={status => update({ status: status as string })}
            />
            <Dropdown
              variant="button"
              size="small"
              aria-label="Order type"
              options={TYPE_OPTIONS}
              value={view.type}
              renderValue={s => `Order type: ${s[0]?.label ?? 'Any'}`}
              onChange={type => update({ type: type as string })}
            />
            <Dropdown
              variant="button"
              size="small"
              aria-label="Created"
              options={CREATED_OPTIONS}
              value={view.created}
              renderValue={s => `Created: ${s[0]?.label ?? 'Last 90 days'}`}
              onChange={created => update({ created: created as string })}
            />
            <p className={`text-small-regular ${styles.showing}`} aria-live="polite">
              {list.length ? `Showing ${n(first)}–${n(last)} of ${n(list.length)}` : 'No orders match'}
            </p>
          </div>

          <DataTable
            aria-label="Orders"
            columns={columns}
            rows={rows}
            totalRows={orders.length}
            loading={loading}
            rowLabel={o => `order ${o.id}`}
            sort={view.sort ?? undefined}
            onSortChange={onSort}
            rowProps={o => ({ className: styles.row, onClick: () => open(o.id) })}
            empty="No orders match these filters. Try another tab, or clear the search."
            cells={o => ({
              id: (
                <Hyperlink
                  size="small"
                  href={`${import.meta.env.BASE_URL}${base.slice(1)}/${o.id}`}
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    open(o.id);
                  }}
                >
                  {o.id}
                </Hyperlink>
              ),
              customer: o.customer,
              city: o.city,
              type: o.type,
              status: <StatusBadge status={o.status} />,
              docStatus: (
                <Badge shape="pill" color={badgeColor[docStatusTone[o.docStatus]]}>
                  {o.docStatus}
                </Badge>
              ),
              created: formatShortDate(o.created),
              systemKw: formatKw(o.systemKw),
              view: (
                <Button
                  variant="text"
                  size="small"
                  aria-label={`View order ${o.id}`}
                  onClick={e => {
                    e.stopPropagation();
                    open(o.id);
                  }}
                >
                  View →
                </Button>
              ),
            })}
          />

          <PageTracker
            className={styles.tracker}
            label="Orders pages"
            page={page}
            pageCount={pageCount}
            onPageChange={p => update({ page: p })}
            pageSize={view.pageSize}
            pageSizeOptions={[8, 25, 50]}
            onPageSizeChange={pageSize => update({ pageSize })}
          />
        </section>
      </Page>
      <DeleteReportModal
        report={deleting && report ? report : null}
        onClose={() => setDeleting(false)}
        onDelete={() => report && remove(report.id)}
      />
    </QbFrame>
  );

  function setColumns(keys: ColumnKey[]) {
    update({ columns: ['id', ...ALL_COLUMNS.filter(k => k !== 'id' && keys.includes(k))], page: view.page });
  }
}

export default function LiveOrdersTable() {
  return <LiveOrdersScreen />;
}
