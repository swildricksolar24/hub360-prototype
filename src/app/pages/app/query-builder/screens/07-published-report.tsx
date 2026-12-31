/*
 * New Query's 07 and 08: the report the user published, live. Figma's Live Orders table (19:1681) and order drawer
 * (19:2410) are drawn for the sample Orders Report; from scratch the report is whatever the user built, so this page
 * shows it under the name they gave it (06) with the columns they ticked (05): the same page layout, search, sort and
 * paging, and a row's View opens it in the side panel.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { PageTracker } from '../../../../../components/PageTracker/PageTracker';
import { SearchBar } from '../../../../../components/SearchBar/SearchBar';
import { useHelperFlag } from '../../../../shell/helperFlags';
import { REPORTS_PATH } from '../flow';
import { NotYet } from '../frame/NotYet';
import { Page, PageHeader } from '../frame/Page';
import { QbFrame } from '../frame/QbFrame';
import { SidePanel } from '../frame/SidePanel';
import { fieldLabel, fieldType, runQuery, splitRef, type FieldRef, type Query } from '../query/engine';
import { useDeleteOwnReport } from '../prototype/reports';
import { PAGE_LOADING, useMarkDone, useRun, useSource } from '../prototype/run';
import { useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import type { PublishReportForm } from './06-publish-the-report';
import { statusBadge } from './05-build-the-query';
import { DeleteReportModal } from './DeleteReportModal';
import styles from './07-live-orders-table.module.css';
import drawer from './08-order-detail-drawer.module.css';

type Published = PublishReportForm & { at: string };
type ReportRow = Record<string, string | number | null> & { id: string };
type ReportView = { search: string; sort: DataSort | null; page: number; pageSize: number };

const DEFAULT_VIEW: ReportView = { search: '', sort: null, page: 1, pageSize: 25 };

const n = (v: number) => v.toLocaleString('en-US');

/** A cell: doc_status as the same Badges as 05's results, empty values as a dash */
function cell(ref: FieldRef, v: string | number | null | undefined): ReactNode {
  if (splitRef(ref).field === 'doc_status') return statusBadge(v ?? null);
  return v ?? '—';
}

/** The published report: its form (06), the query it was published from, every row it returns, and the table view. */
function useReport() {
  const [published] = useFlowState<Published | null>('06.published', null);
  const [query] = useFlowState<Query | null>('06.query', null);
  const [view, setView] = useFlowState<ReportView>('07.reportView', DEFAULT_VIEW);
  // Row ids are their place in the full report (1, 2, 3…), so a record's link stays the same whatever the view
  const rows = useMemo<ReportRow[]>(
    () => (query ? runQuery(query).rows.map((r, i) => ({ ...(r as Record<string, string | number | null>), id: String(i + 1) })) : []),
    [query],
  );
  const list = useMemo(() => {
    const q = view.search.trim().toLowerCase();
    const fields = query?.fields ?? [];
    const found = q
      ? rows.filter(r =>
          fields.some(f =>
            String(r[f] ?? '')
              .toLowerCase()
              .includes(q),
          ),
        )
      : rows;
    if (!view.sort) return found;
    const { key, direction } = view.sort;
    const sign = direction === 'ascending' ? 1 : -1;
    const numeric = fieldType(key) === 'int';
    return [...found].sort((a, b) => {
      const x = a[key];
      const y = b[key];
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      return sign * (numeric ? Number(x) - Number(y) : String(x).localeCompare(String(y)));
    });
  }, [rows, query, view.search, view.sort]);
  const update = (patch: Partial<ReportView>) => setView(v => ({ ...v, page: 1, ...patch }));
  return { published, query, rows, list, view, update };
}

export function PublishedReportScreen({ overlay }: { overlay?: ReactNode }) {
  const navigate = useNavigate();
  const { to } = useRun();
  const markDone = useMarkDone();
  const source = useSource();
  const loading = useHelperFlag(PAGE_LOADING);
  const { published, query, rows, list, view, update } = useReport();
  const deleteReport = useDeleteOwnReport();
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (published && query) markDone('report');
  }, [published, query, markDone]);

  if (!published || !query) {
    return (
      <QbFrame breadcrumb={['Workspace', 'Report']}>
        <Page>
          <PageHeader title="Live report" subtitle="A report shows here once it’s published." />
          <NotYet title="No report published yet" action="Publish the report" onAction={() => navigate(to('06'))}>
            Build a query and save it, then publish it as a report. It opens here, live, under the name you give it.
          </NotYet>
        </Page>
      </QbFrame>
    );
  }

  const pageCount = Math.max(1, Math.ceil(list.length / view.pageSize));
  const page = Math.min(view.page, pageCount);
  const shown = list.slice((page - 1) * view.pageSize, page * view.pageSize);
  const first = list.length ? (page - 1) * view.pageSize + 1 : 0;
  const last = Math.min(page * view.pageSize, list.length);
  const open = (id: string) => navigate(to('08', id));

  const columns: DataColumn[] = [
    ...query.fields.map((ref, i) => ({
      key: ref,
      label: fieldLabel(ref, query).toUpperCase(),
      width: 'fill' as const,
      minWidth: 96,
      // The first two columns always show; later ones hide from the right on a narrow card
      priority: i < 2 ? undefined : query.fields.length - i,
    })),
    ...(published.rowAction
      ? [{ key: 'view', label: 'Open', labelHidden: true, sortable: false, width: 80, align: 'end' as const, flush: true }]
      : []),
  ];

  const onSort = (key: string) => {
    const s = view.sort;
    const next: DataSort | null =
      s?.key !== key ? { key, direction: 'ascending' } : s.direction === 'ascending' ? { key, direction: 'descending' } : null;
    update({ sort: next });
  };

  return (
    <QbFrame breadcrumb={['Workspace', published.name]} overlay={overlay}>
      <Page>
        <PageHeader
          title={published.name}
          status={
            <Badge shape="pill" color="green">
              Live
            </Badge>
          }
          subtitle={`Published from the ${query.title} query · live from ${source.name} · ${n(rows.length)} rows`}
          actions={
            <>
              <Button
                variant="outline"
                size="medium"
                icon="export-download"
                onClick={() => showToast('Export started', { body: `${n(list.length)} rows will download as a CSV file.` })}
              >
                Export CSV
              </Button>
              <Button variant="brand" size="medium" onClick={() => navigate(to('05'))}>
                Edit query
              </Button>
              <Button variant="brand-red" size="medium" onClick={() => setDeleting(true)}>
                Delete
              </Button>
            </>
          }
        />

        <section className={styles.card} aria-label={published.name}>
          <div className={styles.filters}>
            <SearchBar
              className={styles.search}
              placeholder="Search this report…"
              value={view.search}
              onChange={search => update({ search })}
            />
            <p className={`text-small-regular ${styles.showing}`} aria-live="polite">
              {list.length ? `Showing ${n(first)}–${n(last)} of ${n(list.length)}` : 'No rows match'}
            </p>
          </div>

          <DataTable<ReportRow>
            aria-label={published.name}
            columns={columns}
            rows={shown}
            totalRows={rows.length}
            loading={loading}
            rowLabel={r => `row ${r.id}`}
            sort={view.sort ?? undefined}
            onSortChange={onSort}
            rowProps={r => (published.rowAction ? { className: styles.row, onClick: () => open(r.id) } : {})}
            empty="No rows match this search."
            cells={r => ({
              ...Object.fromEntries(query.fields.map(ref => [ref, cell(ref, r[ref])])),
              view: (
                <Button
                  variant="text"
                  size="small"
                  aria-label={`View row ${r.id}`}
                  onClick={e => {
                    e.stopPropagation();
                    open(r.id);
                  }}
                >
                  View →
                </Button>
              ),
            })}
          />

          <PageTracker
            className={styles.tracker}
            label={`${published.name} pages`}
            page={page}
            pageCount={pageCount}
            onPageChange={p => update({ page: p })}
            pageSize={view.pageSize}
            pageSizeOptions={[10, 25, 50]}
            onPageSizeChange={pageSize => update({ pageSize })}
          />
        </section>
      </Page>
      <DeleteReportModal
        report={deleting ? { ...published, query: query.title } : null}
        onClose={() => setDeleting(false)}
        onDelete={() => {
          deleteReport();
          navigate(REPORTS_PATH, { replace: true, state: { replaceTab: true } });
        }}
      />
    </QbFrame>
  );
}

export default function PublishedReport() {
  return <PublishedReportScreen />;
}

/** New Query's 08: the report with one row open in the side panel (the detail view picked on 06). */
export function PublishedRecord() {
  const { rowId } = useParams();
  const navigate = useNavigate();
  const { to } = useRun();
  const markDone = useMarkDone();
  const { published, query, rows, list, view, update } = useReport();
  const row = rows.find(r => r.id === rowId);
  // Stable across ↑ / ↓, so SidePanel doesn't move focus back to the panel
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const reportPath = to('07');
  const close = useCallback(() => navigateRef.current(reportPath), [reportPath]);

  useEffect(() => {
    if (row) markDone('record');
  }, [row, markDone]);

  if (!published || !query || !row) return <PublishedReportScreen />;

  // ↑ / ↓ step through the searched, sorted list, and its page follows so the row stays in view
  const index = list.findIndex(r => r.id === row.id);
  const go = (i: number) => {
    const next = list[i];
    if (!next) return;
    update({ page: Math.floor(i / view.pageSize) + 1 });
    navigate(to('08', next.id), { replace: true });
  };
  const keyRef = query.fields.find(f => splitRef(f).field === published.matchOn);
  const title = keyRef && row[keyRef] != null ? `${published.matchOn} ${row[keyRef]}` : `Row ${row.id}`;

  return (
    <PublishedReportScreen
      overlay={
        <SidePanel label={`${published.detailView}: ${title}`} onClose={close}>
          <div className={drawer.drawer}>
            <header className={drawer.header}>
              <div className={drawer.toolbar}>
                <p className={`text-small-regular ${drawer.crumb}`}>{`${published.name}  /  ${title}`}</p>
                <IconButton size="small" icon="arrow-up" label="Previous row" disabled={index <= 0} onClick={() => go(index - 1)} />
                <IconButton
                  size="small"
                  icon="arrow-down"
                  label="Next row"
                  disabled={index === -1 || index >= list.length - 1}
                  onClick={() => go(index + 1)}
                />
                <IconButton size="small" icon="close" label="Close" onClick={close} />
              </div>
              <div className={drawer.titleRow}>
                <h2 className={`text-heading-3-bold ${drawer.title}`}>{title}</h2>
              </div>
              <p className={`text-medium-regular ${drawer.subtitle}`}>{`${published.detailView} · row ${row.id} of ${n(rows.length)}`}</p>
            </header>
            <div className={drawer.body}>
              <dl className={drawer.facts}>
                {query.fields.map(ref => (
                  <div key={ref} className={drawer.fact}>
                    <dt className="text-small-regular">{fieldLabel(ref, query)}</dt>
                    <dd className="text-medium-semi-bold">{cell(ref, row[ref])}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <footer className={drawer.footer}>
              <span className={drawer.spacer} />
              <Button variant="outline" size="medium" onClick={close}>
                Close
              </Button>
            </footer>
          </div>
        </SidePanel>
      }
    />
  );
}
