/*
 * 03 · Pick a table to model (Figma 12:1043). A connected source's tables: switch schema, search, pick a row to see
 * its columns in the side panel, then start a model from it.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { Icon } from '../../../../../components/Icon/Icon';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { SearchInput } from '../../../../../components/SearchBar/SearchBar';
import { Tag } from '../../../../../components/Tag/Tag';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { MODEL_TABLE, schemasSeen, tablesIn, tableStatus, type SchemaName, type SourceTable } from '../data/sourceTables';
import { DATA_MODELS_PATH } from '../flow';
import { MODEL_SOURCE_KEY, PAGE_LOADING, type ModelSource, useMarkDone, useRun, useSource } from '../prototype/run';
import { NotYet } from '../frame/NotYet';
import { useHelperFlag } from '../../../../shell/helperFlags';
import { useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { useMediaQuery } from '../../../../shell/useMediaQuery';
import { SCHEMA_KEY } from '../data-sources/sources';
import { DataModelsFrame } from './DataModelsFrame';
import { SchemaSwitch } from './SchemaSwitch';
import styles from './03-pick-a-table.module.css';

/** Columns listed before "+ N more" (Figma shows 9) */
const VISIBLE_COLUMNS = 9;
const DETAIL_ID = 's03-detail';

const fmt = (n: number) => n.toLocaleString('en-US');

const columns: DataColumn[] = [
  /* minWidth holds the longest table name (financial_institution_master) on one line */
  { key: 'table', label: 'Table', width: 'fill', minWidth: 200 },
  { key: 'recordKey', label: 'Record key', width: 110, minWidth: 90, sortable: false, priority: 2 },
  { key: 'fields', label: 'Fields', width: 80, minWidth: 64, sortable: false, priority: 1 },
  { key: 'status', label: 'Status', width: 90, sortable: false },
  { key: 'action', label: 'Action', labelHidden: true, sortable: false, width: 170, flush: true, align: 'end' },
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
  // Below this the detail panel goes under the table (see the CSS), and the schemas are a dropdown
  const narrow = useMediaQuery('(max-width: 1279px)');
  // Just above it, the table gives up Fields (the detail panel has it) so the row's button fits beside the panel
  const tight = useMediaQuery('(max-width: 1365px)') && !narrow;
  const { fresh, to } = useRun();
  const markDone = useMarkDone();
  const source = useSource();
  const loading = useHelperFlag(PAGE_LOADING);
  const shownSchemas = schemasSeen(source.schemas);
  const [savedSchema, setSchema] = useFlowState<SchemaName>(SCHEMA_KEY, 'orders_mgmt');
  const schema = shownSchemas.includes(savedSchema) ? savedSchema : shownSchemas[0];
  const [selected, setSelected] = useFlowState<string>('03.selected', MODEL_TABLE);
  // The walkthrough opens as Figma draws it (order_list ticked); a new workspace has nothing ticked
  const [checked, setChecked] = useFlowState<string[]>('03.checked', fresh ? [] : [MODEL_TABLE]);
  const [synced, setSynced] = useFlowState<string>('03.synced', fresh ? 'just now' : '4 min ago');
  const [model, setModel] = useFlowState<ModelSource | null>(MODEL_SOURCE_KEY, null);
  const [, setPublished] = useFlowState<boolean>('04.published', false);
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
  // A schema opened from Data Sources, or another database, may not have the last table opened
  const table = inSchema.find(t => t.name === selected) ?? inSchema[0];

  const changeSchema = (s: SchemaName) => {
    setSchema(s);
    setSelected(tablesIn(s)[0].name);
  };

  /* Opens a table in the detail panel; in a narrow window the panel is under the list, so it scrolls into view */
  const open = (name: string) => {
    setSelected(name);
    if (narrow) requestAnimationFrame(() => document.getElementById(DETAIL_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const changeSort = (key: string) =>
    setSort(s => ({ key, direction: s?.key === key && s.direction === 'ascending' ? 'descending' : 'ascending' }));

  const act = (t: SourceTable) => {
    if (t.status === 'modeled') {
      showToast(`${t.name} is already modeled`, { type: 'info', body: 'Opening existing models isn’t part of this prototype.' });
    } else if (t.name === MODEL_TABLE) {
      markDone('table');
      if (!fresh) {
        setModel({ name: source.name, engine: source.engine, schemas: source.schemas });
        // The same table in another database is a new model
        if (model && model.name !== source.name) setPublished(false);
      }
      navigate(to('04'));
    } else {
      showToast('This prototype models order_list only', { type: 'info', body: 'Try “Create model” on order_list.' });
    }
  };

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      setSynced('just now');
      showToast('Schema refreshed', { body: `${tableCount} tables, no changes.` });
    }, 900);
  };

  return (
    <DataModelsFrame
      back={fresh ? undefined : { label: 'Back to data models', onClick: () => navigate(DATA_MODELS_PATH) }}
      title={source.connected ? source.name : 'Pick a table'}
      icon="data"
      breadcrumb={[
        { label: 'Query Builder' },
        fresh ? { label: 'Data Sources', to: to('00') } : { label: 'Data Models', to: DATA_MODELS_PATH },
        { label: source.connected ? source.name : 'Tables' },
      ]}
      tag={
        source.connected && (
          <Badge shape="pill" color="green">
            Healthy
          </Badge>
        )
      }
      labels={
        source.connected
          ? [
              { label: 'Type', value: source.engine },
              { label: 'Schemas', value: String(shownSchemas.length) },
              { label: 'Tables', value: String(tableCount) },
              { label: 'Synced', value: synced },
            ]
          : undefined
      }
      actions={
        source.connected && (
          <>
            <Button size="medium" variant="outline" onClick={refresh} disabled={refreshing}>
              {refreshing ? 'Refreshing…' : 'Refresh schema'}
            </Button>
            <Button size="medium" variant="text" onClick={() => navigate(to('00'))}>
              Connection settings
            </Button>
          </>
        )
      }
    >
      <Pipeline step={2} onStep={n => n === 1 && navigate(to('00'))} />

      {!source.connected ? (
        <NotYet title="No database chosen yet" action="Choose a database" onAction={() => navigate(to('00'))}>
          Connect a new database, or pick one that’s already connected, first. Its tables show up here, ready to model.
        </NotYet>
      ) : (
        <div className={styles.main}>
          <section className={styles.tables} aria-label="Tables">
            <div className={styles.toolbar} role="toolbar" aria-label="Tables">
              <SchemaSwitch
                schemas={shownSchemas}
                value={schema}
                onChange={changeSchema}
                narrow={narrow}
              />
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
              columns={tight ? columns.filter(c => c.key !== 'fields') : columns}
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
                  <Badge shape="pill" color={tableStatus[t.status].color}>
                    {tableStatus[t.status].label}
                  </Badge>
                ),
                action: (
                  <span onClick={e => e.stopPropagation()}>
                    <Button
                      size="medium"
                      variant="outline"
                      aria-label={t.status === 'modeled' ? `Open model of ${t.name}` : `Create model from ${t.name}`}
                      onClick={() => act(t)}
                    >
                      {t.status === 'modeled' ? 'Open model' : 'Create model'}
                    </Button>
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
      )}
    </DataModelsFrame>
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
