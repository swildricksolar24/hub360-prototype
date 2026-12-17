/*
 * 03 · Pick a table to model (Figma 12:1043). A connected source's tables: switch schema, search, pick a row to see
 * its columns in the side panel, then start a model from it.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, type BadgeColor } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { ButtonGroup, ButtonGroupItem } from '../../../../../components/ButtonGroup/ButtonGroup';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { Icon } from '../../../../../components/Icon/Icon';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { SearchInput } from '../../../../../components/SearchBar/SearchBar';
import { Tag } from '../../../../../components/Tag/Tag';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { findTable, schemas, sourceTables, tablesIn, type SchemaName, type SourceTable, type TableStatus } from '../data/sourceTables';
import { PAGE_LOADING, useMarkDone, useRun, useSource } from '../prototype/run';
import { NotYet } from '../frame/NotYet';
import { useHelperFlag } from '../../../../shell/helperFlags';
import { useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { QbFrame, PHONE_QUERY } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import { useMediaQuery } from '../../../../shell/useMediaQuery';
import styles from './03-pick-a-table.module.css';

/** Columns listed before "+ N more" (Figma shows 9) */
const VISIBLE_COLUMNS = 9;
/** The one table the prototype's modeling flow (screen 04) is built for */
const MODEL_TABLE = 'order_list';
const DETAIL_ID = 's03-detail';

const fmt = (n: number) => n.toLocaleString('en-US');

/** Figma's status pills (Ready green, Modeled teal, No key amber) as Volt Badge pills; Volt has no teal badge, so Modeled is blue */
const STATUS: Record<TableStatus, { color: BadgeColor; label: string }> = {
  ready: { color: 'green', label: 'Ready' },
  modeled: { color: 'blue', label: 'Modeled' },
  'no-key': { color: 'amber', label: 'No key' },
};

const columns: DataColumn[] = [
  /* minWidth holds the longest table name (financial_institution_master) on one line */
  { key: 'table', label: 'Table', width: 'fill', minWidth: 200 },
  { key: 'recordKey', label: 'Record key', width: 110, minWidth: 90, sortable: false, priority: 2 },
  { key: 'fields', label: 'Fields', width: 80, minWidth: 64, sortable: false, priority: 1 },
  { key: 'status', label: 'Status', width: 90, sortable: false },
  { key: 'action', label: 'Action', labelHidden: true, sortable: false, width: 120, flush: true, align: 'end' },
];

type Row = SourceTable & { id: string };

/** Only the Table column sorts; the others are short, repeating values */
function sortRows(rows: Row[], sort: DataSort | undefined) {
  if (!sort) return rows;
  const dir = sort.direction === 'ascending' ? 1 : -1;
  return [...rows].sort((a, b) => a.name.localeCompare(b.name) * dir);
}

export default function PickATable() {
  const navigate = useNavigate();
  const phone = useMediaQuery(PHONE_QUERY);
  const { fresh, to } = useRun();
  const markDone = useMarkDone();
  const source = useSource();
  const loading = useHelperFlag(PAGE_LOADING);
  // New Query lists only the schemas the user let Hub 360 see on Connect a database (all three if none of them match)
  const picked = schemas.filter(s => !source.schemas || source.schemas.includes(s));
  const shownSchemas = picked.length ? picked : schemas;
  const [savedSchema, setSchema] = useFlowState<SchemaName>('03.schema', 'orders_mgmt');
  const schema = shownSchemas.includes(savedSchema) ? savedSchema : shownSchemas[0];
  const [selected, setSelected] = useFlowState<string>('03.selected', MODEL_TABLE);
  // The walkthrough opens as Figma draws it (order_list ticked); a new workspace has nothing ticked
  const [checked, setChecked] = useFlowState<string[]>('03.checked', fresh ? [] : [MODEL_TABLE]);
  const [synced, setSynced] = useFlowState<string>('03.synced', fresh ? 'just now' : '4 min ago');
  const [sort, setSort] = useState<DataSort | undefined>();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const q = query.trim().toLowerCase();
  const inSchema = tablesIn(schema);
  const tableCount = shownSchemas.reduce((n, s) => n + tablesIn(s).length, 0);
  const visible = sortRows(
    inSchema.filter(t => !q || t.name.includes(q) || t.description.toLowerCase().includes(q)).map(t => ({ ...t, id: t.name })),
    sort,
  );
  const table = findTable(selected) ?? sourceTables[0];

  const changeSchema = (s: SchemaName) => {
    setSchema(s);
    setSelected(tablesIn(s)[0].name);
  };

  /* Opens a table in the detail panel; on a phone the panel is under the list, so it scrolls into view */
  const open = (name: string) => {
    setSelected(name);
    if (phone) requestAnimationFrame(() => document.getElementById(DETAIL_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const changeSort = (key: string) =>
    setSort(s => ({ key, direction: s?.key === key && s.direction === 'ascending' ? 'descending' : 'ascending' }));

  const act = (t: SourceTable) => {
    if (t.status === 'modeled') {
      showToast(`${t.name} is already modeled`, { type: 'info', body: 'Opening existing models isn’t part of this prototype.' });
    } else if (t.name === MODEL_TABLE) {
      markDone('table');
      navigate(to('04'));
    } else {
      showToast('This prototype models order_list only', { type: 'info', body: 'Try “Create model →” on order_list.' });
    }
  };

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setSynced('just now');
      showToast('Schema refreshed', { body: `${sourceTables.length} tables, no changes.` });
    }, 900);
  };

  return (
    <QbFrame
      active="data-sources"
      breadcrumb={['Data & Analytics', 'Data Sources', source.connected ? source.name : 'Tables']}
      crumbPaths={[undefined, to('02'), undefined]}
    >
      <Page>
        <Pipeline step={2} onStep={n => n === 1 && navigate(to('02'))} />

        {!source.connected ? (
          <>
            <PageHeader title="Pick a table" subtitle="Tables come from a connected database." />
            <NotYet title="No database connected yet" action="Connect a database" onAction={() => navigate(to('02'))}>
              Connect a database and pass its connection test first. Its tables show up here, ready to model.
            </NotYet>
          </>
        ) : (
          <>
            <PageHeader
              title={source.name}
              status={
                <Badge shape="pill" color="green">
                  Healthy
                </Badge>
              }
              subtitle={`${source.engine} · ${shownSchemas.length} schemas · ${tableCount} tables · synced ${synced}`}
              actions={
                <>
                  <Button size="medium" variant="outline" onClick={refresh} disabled={refreshing}>
                    {refreshing ? 'Refreshing…' : 'Refresh schema'}
                  </Button>
                  <Button size="medium" variant="text" onClick={() => navigate(to('02'))}>
                    Connection settings
                  </Button>
                </>
              }
            />

            <div className={styles.main}>
              <section className={styles.tables} aria-label="Tables">
                <div className={styles.toolbar} role="toolbar" aria-label="Tables">
                  <ButtonGroup size={phone ? 'small' : 'medium'} aria-label="Schema" className={styles.schemas}>
                    {shownSchemas.map(s => (
                      <ButtonGroupItem key={s} aria-pressed={s === schema} onClick={() => changeSchema(s)}>
                        {s}&nbsp;&nbsp;{tablesIn(s).length}
                      </ButtonGroupItem>
                    ))}
                  </ButtonGroup>
                  <SearchInput
                    className={styles.search}
                    aria-label="Search tables"
                    placeholder="Search tables"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>

                <DataTable<Row>
                  aria-label={`Tables in ${schema}`}
                  columns={columns}
                  rows={visible}
                  totalRows={inSchema.length}
                  loading={loading}
                  rowLabel={t => t.name}
                  selected={checked.filter(n => visible.some(t => t.id === n))}
                  onSelectedChange={ids => {
                    // Keeps the ticks on rows hidden by the search or in another schema
                    const shown = visible.map(t => t.id);
                    setChecked(c => [...c.filter(n => !shown.includes(n)), ...ids]);
                  }}
                  sort={sort}
                  onSortChange={changeSort}
                  rowProps={t => ({
                    className: styles.row,
                    'aria-current': t.name === table.name || undefined,
                    'data-current': t.name === table.name || undefined,
                    // A click anywhere on the row opens it, except on its checkbox (ticking only selects)
                    onClick: e => {
                      if (!(e.target as HTMLElement).closest('input, label')) open(t.name);
                    },
                  })}
                  cells={t => ({
                    table: (
                      <TwoLineCell
                        title={
                          // The keyboard way to open a row; the click bubbles to the row's own handler
                          <Hyperlink size="small" href="#" onClick={e => e.preventDefault()}>
                            {t.name}
                          </Hyperlink>
                        }
                        description={t.description}
                      />
                    ),
                    recordKey: t.recordKey,
                    fields: t.columns.length,
                    status: (
                      <Badge shape="pill" color={STATUS[t.status].color}>
                        {STATUS[t.status].label}
                      </Badge>
                    ),
                    action: (
                      <span onClick={e => e.stopPropagation()}>
                        {t.status === 'modeled' ? (
                          <Button size="small" variant="text" onClick={() => act(t)}>
                            Open model
                          </Button>
                        ) : (
                          <Button size="small" variant="text" icon="arrow-right" iconPosition="right" onClick={() => act(t)}>
                            Create model
                          </Button>
                        )}
                      </span>
                    ),
                  })}
                  empty={
                    <span>
                      No tables in {schema} match “{query.trim()}”.
                    </span>
                  }
                />
              </section>

              <TableDetail key={table.name} table={table} onCreate={() => act(table)} />
            </div>
          </>
        )}
      </Page>
    </QbFrame>
  );
}

function TableDetail({ table, onCreate }: { table: SourceTable; onCreate: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? table.columns : table.columns.slice(0, VISIBLE_COLUMNS);
  const hidden = table.columns.length - VISIBLE_COLUMNS;
  const stats: [string, string][] = [
    [String(table.columns.length), 'fields'],
    [fmt(table.rows), 'rows'],
    [table.recordKey, 'key'],
  ];
  return (
    <aside id={DETAIL_ID} className={styles.detail} aria-label={`${table.name} details`}>
      <div className={styles.detailHead}>
        <h2 className={`text-heading-4-bold ${styles.detailName}`}>
          <Icon name="table" size={20} color="var(--color-brand-teal-text-strong)" />
          {table.name}
        </h2>
        <p className={`text-small-regular ${styles.weak}`}>{table.summary}</p>
      </div>

      <dl className={styles.stats}>
        {stats.map(([value, label]) => (
          <div key={label} className={styles.stat}>
            <dt className={`text-tiny-regular ${styles.weak}`}>{label}</dt>
            <dd className={`text-large-bold ${styles.statValue}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.columnsBlock}>
        <h3 className={`text-medium-bold ${styles.strong}`}>Columns</h3>
        <ul className={styles.columns}>
          {shown.map(c => (
            <li key={c.name} className={styles.column}>
              <span className={`text-medium-regular ${styles.strong} ${styles.columnName}`}>{c.name}</span>
              {c.name === table.recordKey && <Tag size="small">Record key</Tag>}
              <span className={`text-tiny-regular ${styles.weak} ${styles.columnType}`}>{c.type}</span>
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <div>
            <Button size="small" variant="text" onClick={() => setExpanded(e => !e)} aria-expanded={expanded}>
              {expanded ? 'Show fewer' : `+ ${hidden} more`}
            </Button>
          </div>
        )}
      </div>

      <Button size="medium" variant="brand" block className={styles.create} onClick={onCreate}>
        {table.status === 'modeled' ? 'Open model' : 'Create model from this table'}
      </Button>
    </aside>
  );
}
