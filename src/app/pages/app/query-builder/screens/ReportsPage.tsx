import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn } from '../../../../../components/DataTable/DataTable';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { NotYet } from '../frame/NotYet';
import { Page, PageHeader } from '../frame/Page';
import { QbFrame } from '../frame/QbFrame';
import { useListedReports, type ListedReport } from '../prototype/reports';
import { useRun } from '../prototype/run';
import styles from './ReportsPage.module.css';

const COLUMNS: DataColumn[] = [
  { key: 'name', label: 'REPORT', sortable: false, width: 300, minWidth: 160 },
  { key: 'query', label: 'QUERY', sortable: false, width: 'fill', minWidth: 120, priority: 2 },
  { key: 'audience', label: 'WHO CAN SEE IT', sortable: false, width: 'fill', minWidth: 130 },
  { key: 'at', label: 'PUBLISHED', sortable: false, width: 160, minWidth: 100 },
  { key: 'status', label: 'STATUS', sortable: false, width: 100, priority: 3 },
  { key: 'view', label: 'Open', labelHidden: true, sortable: false, width: 80, align: 'end', flush: true },
];

function audience(r: ListedReport) {
  if (r.audience === 'admins') return 'Only admins';
  const names = r.audience === 'roles' ? r.roles : r.people;
  if (!names.length) return 'No one yet';
  // The first two, then how many more
  return names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2}` : '');
}

const published = (at: string) =>
  new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Query Builder › Reports: every published report (not in Figma). A row opens the report, still under Reports. */
export default function ReportsPage() {
  const navigate = useNavigate();
  const { to } = useRun();
  const reports = useListedReports();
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
              rowProps={r => ({ className: styles.row, onClick: () => navigate(r.path) })}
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
                view: (
                  <Button
                    variant="text"
                    size="small"
                    aria-label={`View ${r.name}`}
                    onClick={e => {
                      e.stopPropagation();
                      navigate(r.path);
                    }}
                  >
                    View →
                  </Button>
                ),
              })}
            />
          </section>
        )}
      </Page>
    </QbFrame>
  );
}
