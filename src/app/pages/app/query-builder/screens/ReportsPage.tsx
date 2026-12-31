import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { DataTable, type DataColumn } from '../../../../../components/DataTable/DataTable';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { RowMenu } from '../../inventory/record/RowMenu';
import { NotYet } from '../frame/NotYet';
import { Page, PageHeader } from '../frame/Page';
import { QbFrame } from '../frame/QbFrame';
import { audienceNames, deleteNewQueryReport, useListedReports, useReports, type ListedReport } from '../prototype/reports';
import { useRun } from '../prototype/run';
import { DeleteReportModal } from './DeleteReportModal';
import styles from './ReportsPage.module.css';

const COLUMNS: DataColumn[] = [
  { key: 'name', label: 'REPORT', sortable: false, width: 300, minWidth: 160 },
  { key: 'query', label: 'QUERY', sortable: false, width: 'fill', minWidth: 120, priority: 2 },
  { key: 'audience', label: 'WHO CAN SEE IT', sortable: false, width: 'fill', minWidth: 160 },
  { key: 'at', label: 'PUBLISHED', sortable: false, width: 160, minWidth: 100 },
  { key: 'status', label: 'STATUS', sortable: false, width: 100, priority: 3 },
];

function audience(r: ListedReport) {
  if (r.audience === 'admins') return 'Only admins';
  const names = audienceNames(r);
  if (!names.length) return 'No one yet';
  // The first two, then how many more
  return names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2}` : '');
}

const published = (at: string) =>
  new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Query Builder › Reports: every published report (not in Figma). A row opens the report, still under Reports; its ••• menu can delete it. */
export default function ReportsPage() {
  const navigate = useNavigate();
  const { to } = useRun();
  const reports = useListedReports();
  const { remove } = useReports();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ListedReport | null>(null);
  return (
    <QbFrame active="reports" breadcrumb={['Data & Analytics', 'Reports']}>
      <Page>
        <PageHeader title="Reports" subtitle="The reports you’ve published from your queries." />
        {reports.length === 0 ? (
          <NotYet title="No reports yet" action="Go to Query Builder" onAction={() => navigate(to('05'))}>
            Build a query, save it, then publish it as a report. It’s listed here once it’s live.
          </NotYet>
        ) : (
          <section className={styles.card} aria-label="Published reports">
            <DataTable
              aria-label="Published reports"
              columns={COLUMNS}
              rows={reports}
              rowLabel={r => r.name}
              rowProps={r => ({
                className: styles.row,
                // The ••• and its menu sit in the row, but don't open the report
                onClick: e => {
                  if (!(e.target as Element).closest('button, [role="menu"]')) navigate(r.path);
                },
              })}
              actionsVisible
              onMore={r => setMenuFor(id => (id === r.id ? null : r.id))}
              renderAfterRow={r =>
                menuFor === r.id && (
                  <RowMenu
                    label={r.name}
                    onClose={() => setMenuFor(null)}
                    items={[
                      { label: 'View', onSelect: () => navigate(r.path) },
                      { label: 'Delete', onSelect: () => setDeleting(r) },
                    ]}
                  />
                )
              }
              cells={r => ({
                name: (
                  <span className={styles.wrap}>
                    <Hyperlink
                      size="small"
                      href={import.meta.env.BASE_URL + r.path.replace(/^\//, '')}
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        navigate(r.path);
                      }}
                    >
                      {r.name}
                    </Hyperlink>
                  </span>
                ),
                query: <span className={styles.wrap}>{r.query}</span>,
                audience: <span className={styles.wrap}>{audience(r)}</span>,
                at: published(r.at),
                status: (
                  <Badge shape="pill" color="green">
                    Live
                  </Badge>
                ),
              })}
            />
          </section>
        )}
      </Page>
      <DeleteReportModal
        report={deleting}
        onClose={() => setDeleting(null)}
        onDelete={() => {
          if (deleting?.fromNewQuery) deleteNewQueryReport();
          else if (deleting) remove(deleting.id);
        }}
      />
    </QbFrame>
  );
}
