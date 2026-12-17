/*
 * 05 · Build the query (Figma DB 15:1361), on Volt. The visual query builder: pick models, join them on the canvas,
 * tick fields, set filters / sort / row limit, run a preview against the sample data, read the SQL.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { ButtonGroup, ButtonGroupItem } from '../../../../../components/ButtonGroup/ButtonGroup';
import { Card } from '../../../../../components/Card/Card';
import { Chip } from '../../../../../components/Chip/Chip';
import { ContextMenu } from '../../../../../components/ContextMenu/ContextMenu';
import { DataTable, type DataColumn } from '../../../../../components/DataTable/DataTable';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { FilterEditor } from '../../../../../components/FilterEditor/FilterEditor';
import { Icon } from '../../../../../components/Icon/Icon';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { ModelCard } from '../../../../../components/ModelCard/ModelCard';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { SearchBar } from '../../../../../components/SearchBar/SearchBar';
import { Tabs } from '../../../../../components/Tabs/Tabs';
import { Tag } from '../../../../../components/Tag/Tag';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { distinctValues, hasSampleData, models, sources, type FieldType } from '../data/queryModels';
import {
  MAX_MODELS,
  blankQuery,
  canJoin,
  canvasSlots,
  fieldLabel,
  figmaQuery,
  filterComplete,
  filterLabel,
  joinFor,
  joinKeyFields,
  joinLabels,
  joinOrder,
  opsFor,
  pendingApprovalsQuery,
  runQuery,
  sitesByCityQuery,
  sortOptions,
  splitRef,
  toSql,
  type FieldRef,
  type FilterOp,
  type Query,
  type RunResult,
} from '../query/engine';
import { PAGE_LOADING, useDoneSteps, useMarkDone, useRun, useSource } from '../prototype/run';
import { useFillIns, useFlowState, type FillIn } from '../prototype/store';
import { useHelperFlag } from '../../../../shell/helperFlags';
import { showToast } from '../prototype/toast';
import { QbFrame } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import styles from './05-build-the-query.module.css';

const PREVIEW_ROWS = 100;
const VISIBLE_CHIPS = 8;
/** The New Query run's one data source: the database the user connected */
const NEW_SOURCE = 'new-query-source';
const NO_FILL_INS: FillIn[] = [];

/** New Query's sample fill-in: built on order_list only, the one model a new workspace has */
const openOrdersQuery = (): Query => ({
  title: 'Open orders',
  saved: false,
  models: [{ key: 'order_list', x: slot(0).x, y: slot(0).y }],
  joins: {},
  fields: ['order_list.id', 'order_list.proposal_id', 'order_list.account_name', 'order_list.account_rep', 'order_list.doc_status'],
  filters: [{ id: 'f1', field: 'order_list.doc_status', op: 'is not', value: 'CANCELED' }],
  sort: { field: 'order_list.created_date', dir: 'desc' },
  limit: null,
});
/** ModelCard's width (ModelCard.module.css), for routing the join lines */
const CARD_WIDTH = 240;
/** Canvas slots from the engine (Figma positions), spread out for Volt's wider cards */
const slot = (i: number) => ({ x: canvasSlots[i].x === 32 ? 32 : canvasSlots[i].x + 40, y: canvasSlots[i].y + (i === 2 ? 60 : 0) });

type Run = { at: number; mode: 'Preview' | 'Background'; rows: number; ms: number };
type ResultRow = Record<string, string | number | null> & { id: string };

/** The parts of a query that change its results (not the title or card positions) */
const signature = (q: Query) => JSON.stringify({ m: q.models.map(m => m.key), j: q.joins, f: q.fields, fl: q.filters, s: q.sort, l: q.limit });

function ago(ms: number) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}

/** doc_status values as Volt Badges (Figma: Approved green, Pending amber) */
export const statusBadge = (v: string | number | null): ReactNode => {
  const badge = (color: 'green' | 'amber' | 'red' | 'black', label: string) => (
    <Badge shape="pill" color={color}>
      {label}
    </Badge>
  );
  switch (v) {
    case 'APPROVED':
      return badge('green', 'Approved');
    case 'PENDING_REVIEW':
      return badge('amber', 'Pending');
    case 'CANCELED':
      return badge('red', 'Canceled');
    case 'REJECTED':
      return badge('red', 'Rejected');
    case 'DRAFT':
      return badge('black', 'Draft');
    default:
      return v ?? '—';
  }
};

export function BuildTheQueryScreen({ overlay }: { overlay?: ReactNode }) {
  const navigate = useNavigate();
  const { fresh, to } = useRun();
  const markDone = useMarkDone();
  const source = useSource();
  const done = useDoneSteps();
  const loading = useHelperFlag(PAGE_LOADING);
  // The walkthrough opens on Figma's Orders Report; a new workspace starts with an empty query and no runs
  const [query, setQueryState] = useFlowState<Query>('05.query', fresh ? blankQuery : figmaQuery);
  const [runs, setRuns] = useFlowState<Run[]>('05.runs', () =>
    fresh ? [] : [{ at: Date.now() - 12_000, mode: 'Preview', rows: PREVIEW_ROWS, ms: 184 }],
  );
  const [result, setResult] = useState<RunResult>(() =>
    runs.length ? { ...runQuery(query, PREVIEW_ROWS), ms: runs[0].ms } : { rows: [], total: 0, ms: 0 },
  );
  const [ranSignature, setRanSignature] = useState(() => signature(query));
  const [ranSql, setRanSql] = useState(() => toSql(query, PREVIEW_ROWS));
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<'visual' | 'sql'>('visual');
  const [tab, setTab] = useState('results');
  const [search, setSearch] = useState('');
  const [openSources, setOpenSources] = useState<Record<string, boolean>>({ 'solartopps-test': true, [NEW_SOURCE]: true });
  const [chipsExpanded, setChipsExpanded] = useState(false);
  const [editing, setEditing] = useState<string | null>(null); // filter id or 'new'
  const [renaming, setRenaming] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => tick(n => n + 1), 5000);
    return () => window.clearInterval(t);
  }, []);

  /** Every edit makes the report unsaved */
  const setQuery = (update: (q: Query) => Query) => setQueryState(q => ({ ...update(q), saved: false }));

  const onCanvas = query.models.map(m => m.key);
  const keyFields = useMemo(() => joinKeyFields(query), [query]);
  const stale = signature(query) !== ranSignature;
  const valid = query.models.length > 0 && query.fields.length > 0 && query.filters.every(filterComplete);
  const lastRun = runs[0];
  /* New Query lists only the models the user has published (Set data rules), under their own connection */
  const shownSources = fresh
    ? [{ key: NEW_SOURCE, label: source.name, models: done.includes('model') ? [{ key: 'order_list', label: 'Order list' }] : [] }]
    : sources;

  /* ---------- run ---------- */
  const run = (q: Query = query) => {
    if (!(q.models.length > 0 && q.fields.length > 0)) {
      showToast('Tick at least one field to run the query', { type: 'caution' });
      return;
    }
    setRunning(true);
    window.setTimeout(() => {
      const r = runQuery(q, PREVIEW_ROWS);
      setResult(r);
      setRanSignature(signature(q));
      setRanSql(toSql(q, PREVIEW_ROWS));
      setRuns(rs => [{ at: Date.now(), mode: 'Preview' as const, rows: r.rows.length, ms: r.ms }, ...rs].slice(0, 20));
      setRunning(false);
      setTab('results');
    }, 450);
  };

  const runInBackground = () => {
    if (!valid) {
      showToast('Tick at least one field to run the query', { type: 'caution' });
      return;
    }
    const q = query;
    showToast('Running in background', { type: 'info', body: 'Keep working, we’ll tell you when it’s done.' });
    window.setTimeout(() => {
      const r = runQuery(q);
      setRuns(rs => [{ at: Date.now(), mode: 'Background' as const, rows: r.total, ms: r.ms * 6 }, ...rs].slice(0, 20));
      showToast(`Background run finished · ${r.total.toLocaleString()} rows`);
    }, 1800);
  };

  const loadQuery = (q: Query, runIt = true) => {
    setQueryState(q);
    setEditing(null);
    setChipsExpanded(false);
    if (runIt) run(q);
  };

  /* ---------- models ---------- */
  const addModel = (key: string, at?: { x: number; y: number }) => {
    const label = sources.flatMap(s => s.models).find(m => m.key === key)?.label ?? key;
    if (onCanvas.includes(key)) return;
    if (!hasSampleData(key)) {
      showToast(`${label} has no sample data in this prototype`, { type: 'info', body: 'Use a Solartopps (Test) model.' });
      return;
    }
    if (query.models.length >= MAX_MODELS) {
      showToast(`A query can join up to ${MAX_MODELS} models here`, { type: 'caution', body: 'Remove one first.' });
      return;
    }
    if (!canJoin(key, onCanvas)) {
      showToast(`${label} has no key in common with the models on the canvas`, { type: 'caution' });
      return;
    }
    const p = at ?? slot(query.models.length);
    setQuery(q => ({
      ...q,
      models: [...q.models, { key, x: Math.max(8, p.x), y: Math.max(8, p.y) }],
      joins: q.models.length ? { ...q.joins, [key]: 'inner' } : q.joins,
      fields: [...q.fields, ...models[key].fields.filter(f => !f.system).map(f => `${key}.${f.name}`)],
    }));
  };

  const removeModel = (key: string) => {
    setQuery(q => {
      // Drop the model, then any later model that no longer joins to what's left
      const kept: typeof q.models = [];
      for (const m of q.models) {
        if (m.key === key) continue;
        if (kept.length === 0 || canJoin(m.key, kept.map(k => k.key))) kept.push(m);
      }
      const keys = kept.map(m => m.key);
      const inQuery = (ref: FieldRef) => keys.includes(splitRef(ref).model);
      const joins = Object.fromEntries(Object.entries(q.joins).filter(([k]) => keys.slice(1).includes(k)));
      return {
        ...q,
        models: kept,
        joins,
        fields: q.fields.filter(inQuery),
        filters: q.filters.filter(f => inQuery(f.field)),
        sort: q.sort && inQuery(q.sort.field) ? q.sort : null,
      };
    });
  };

  const toggleModel = (key: string) => (onCanvas.includes(key) ? removeModel(key) : addModel(key));

  const toggleField = (ref: FieldRef) =>
    setQuery(q => ({ ...q, fields: q.fields.includes(ref) ? q.fields.filter(f => f !== ref) : [...q.fields, ref] }));

  const cycleJoin = (key: string) =>
    setQuery(q => {
      const current = q.joins[key] ?? 'inner';
      return { ...q, joins: { ...q.joins, [key]: joinOrder[(joinOrder.indexOf(current) + 1) % joinOrder.length] } };
    });

  /* ---------- canvas drag & drop ---------- */
  const canvasRef = useRef<HTMLDivElement>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ key: string; x: number; y: number } | null>(null);
  const [dropActive, setDropActive] = useState(false);

  const startCardDrag = (key: string, e: ReactPointerEvent<HTMLDivElement>) => {
    const m = query.models.find(x => x.key === key);
    if (!m) return;
    e.preventDefault();
    const start = { px: e.clientX, py: e.clientY, x: m.x, y: m.y };
    let last = { key, x: m.x, y: m.y };
    setDrag(last);
    const move = (ev: PointerEvent) => {
      last = { key, x: Math.max(0, start.x + ev.clientX - start.px), y: Math.max(0, start.y + ev.clientY - start.py) };
      setDrag(last);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setDrag(null);
      // Moving a card doesn't change the results, so it doesn't make the report unsaved
      setQueryState(q => ({ ...q, models: q.models.map(x => (x.key === key ? { ...x, x: last.x, y: last.y } : x)) }));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const pos = (key: string) => {
    if (drag?.key === key) return { x: drag.x, y: drag.y };
    const m = query.models.find(x => x.key === key)!;
    return { x: m.x, y: m.y };
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDropActive(false);
    const key = e.dataTransfer.getData('text/qb-model');
    if (!key) return;
    const canvas = canvasRef.current!;
    const box = canvas.getBoundingClientRect();
    // Dropped on the dashed target: use its slot; anywhere else: where it was dropped
    const onTarget = dropzoneRef.current?.contains(e.target as Node);
    const at = onTarget ? undefined : { x: e.clientX - box.left + canvas.scrollLeft - 40, y: e.clientY - box.top + canvas.scrollTop - 16 };
    addModel(key, at);
  };

  /* Join lines: measured from the rendered key rows, so they follow the cards */
  const [lines, setLines] = useState<{ key: string; d: string; cx: number; cy: number }[]>([]);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mode !== 'visual') return;
    const cbox = canvas.getBoundingClientRect();
    const rowY = (model: string, field: string) => {
      const el = canvas.querySelector(`[data-model="${model}"] [data-field="${field}"]`);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return b.top - cbox.top + canvas.scrollTop + b.height / 2;
    };
    const next: typeof lines = [];
    query.models.forEach((m, i) => {
      if (i === 0) return;
      const j = joinFor(m.key, query.models.slice(0, i).map(x => x.key));
      if (!j) return;
      const a = pos(j.other.model);
      const b = pos(m.key);
      const y1 = rowY(j.other.model, j.other.field);
      const y2 = rowY(m.key, j.self);
      if (y1 === null || y2 === null) return;
      if (Math.abs(b.x - a.x) < CARD_WIDTH + 40) {
        // Cards stacked: bracket round their left edges
        const side = Math.max(4, Math.min(a.x, b.x) - 24);
        next.push({ key: m.key, d: `M${a.x} ${y1}H${side}V${y2}H${b.x}`, cx: side, cy: (y1 + y2) / 2 });
        return;
      }
      const leftToRight = b.x >= a.x;
      const x1 = leftToRight ? a.x + CARD_WIDTH : a.x;
      const x2 = leftToRight ? b.x : b.x + CARD_WIDTH;
      const mid = (x1 + x2) / 2;
      next.push({ key: m.key, d: `M${x1} ${y1}H${mid}V${y2}H${x2}`, cx: mid, cy: (y1 + y2) / 2 });
    });
    setLines(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  });

  /* ---------- filters ---------- */
  const filterFields = query.models.flatMap(m =>
    models[m.key].fields.map(f => ({ value: `${m.key}.${f.name}`, label: fieldLabel(`${m.key}.${f.name}`, query), type: f.type })),
  );

  const applyFilter = (draft: { field: string; op: string; value: string }) => {
    setQuery(q => {
      const f = { id: editing === 'new' || !editing ? `f${Date.now()}` : editing, field: draft.field, op: draft.op as FilterOp, value: draft.value };
      return { ...q, filters: editing === 'new' ? [...q.filters, f] : q.filters.map(x => (x.id === editing ? f : x)) };
    });
    setEditing(null);
  };

  const filterEditor = (initial?: { field: string; op: string; value: string }, key?: string) => (
    <FilterEditor
      key={key}
      fields={filterFields}
      opsFor={t => opsFor(t as FieldType)}
      valuesFor={ref => distinctValues(splitRef(ref).model, splitRef(ref).field)}
      initial={initial}
      onApply={applyFilter}
      onCancel={() => setEditing(null)}
    />
  );

  /* ---------- fill-ins ---------- */
  const fillIns = useMemo<FillIn[]>(
    () =>
      fresh
        ? [{ label: 'Sample query (Open orders)', apply: () => loadQuery(openOrdersQuery()) }]
        : [
            { label: 'Sample query (Orders Report)', apply: () => loadQuery(figmaQuery()) },
            { label: 'Sample query (Pending approvals)', apply: () => loadQuery(pendingApprovalsQuery()) },
          ],
    [fresh],
  );
  // Under 06's panel the panel's own fill-ins are the ones to use
  useFillIns('05', overlay ? NO_FILL_INS : fillIns);

  /* ---------- results ---------- */
  const resultFields: FieldRef[] = stale ? JSON.parse(ranSignature).f : query.fields;
  const resultColumns: DataColumn[] = resultFields.map(ref => ({ key: ref, label: fieldLabel(ref, query), width: 'fill', minWidth: 96 }));
  const resultRows: ResultRow[] = result.rows.map((r, i) => ({ ...r, id: String(i) }));
  const historyRows = runs.map((r, i) => ({ id: String(i), ...r }));

  const modelCount = query.models.length;
  const meta = `${modelCount} model${modelCount === 1 ? '' : 's'} · ${lastRun ? `last run ${ago(lastRun.at)}` : 'not run yet'}`;
  const chips = chipsExpanded ? query.fields : query.fields.slice(0, VISIBLE_CHIPS);
  const hiddenChips = query.fields.length - VISIBLE_CHIPS;
  const searchTerm = search.trim().toLowerCase();
  const matches = (m: { label: string; key: string }) => !searchTerm || m.label.toLowerCase().includes(searchTerm) || m.key.includes(searchTerm);
  const validity = valid ? 'Valid query' : modelCount === 0 ? 'Empty query' : query.fields.length === 0 ? 'No fields selected' : 'Incomplete filter';

  const newQuery = () => {
    const blank = blankQuery();
    loadQuery(blank, false);
    setResult({ rows: [], total: 0, ms: 0 });
    setRanSignature(signature(blank));
    setRanSql(toSql(blank));
  };

  return (
    <QbFrame active="query-builder" breadcrumb={['Data & Analytics', 'Query Builder', query.title]} crumbPaths={[undefined, to('05')]} overlay={overlay}>
      <Page>
        <Pipeline step={3} onStep={n => navigate(n === 1 ? to('00') : to('04'))} />

        <PageHeader
          title={
            renaming ? (
              <TextInput
                label="Report name"
                autoFocus
                defaultValue={query.title}
                className={styles.rename}
                onBlur={e => {
                  const v = e.target.value.trim();
                  if (v && v !== query.title) setQuery(q => ({ ...q, title: v }));
                  setRenaming(false);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  if (e.key === 'Escape') setRenaming(false);
                }}
              />
            ) : (
              <button type="button" className={styles.titleButton} onClick={() => setRenaming(true)} title="Rename">
                {query.title}
              </button>
            )
          }
          status={
            <Badge shape="pill" color={query.saved ? 'green' : 'amber'}>
              {query.saved ? 'Saved' : 'Unsaved'}
            </Badge>
          }
          subtitle={meta}
          actions={
            <>
              {/* Saved queries: a new workspace has none yet */}
              {!fresh && (
                <div className={styles.menuAnchor}>
                  <Button size="medium" variant="text" aria-expanded={openMenu} onClick={() => setOpenMenu(o => !o)}>
                    Open…
                  </Button>
                  {openMenu && (
                    <ContextMenu
                      className={styles.menu}
                      aria-label="Saved queries"
                      autoFocus
                      onClose={() => setOpenMenu(false)}
                      items={[
                        { label: 'Orders Report', make: figmaQuery },
                        { label: 'Pending approvals', make: pendingApprovalsQuery },
                        { label: 'Sites by city', make: sitesByCityQuery },
                      ].map(o => ({
                        label: o.label,
                        icon: 'reports',
                        onSelect: () => {
                          setOpenMenu(false);
                          loadQuery(o.make());
                        },
                      }))}
                    />
                  )}
                </div>
              )}
              <Button size="medium" variant="outline" onClick={newQuery}>
                + New query
              </Button>
              <Button
                size="medium"
                variant="brand"
                onClick={() => {
                  if (!valid) {
                    showToast('Add a model and tick at least one field before saving', { type: 'caution' });
                    return;
                  }
                  setQueryState(q => ({ ...q, saved: true }));
                  markDone('query');
                  navigate(to('06'));
                }}
              >
                Save report
              </Button>
            </>
          }
        />

        <div className={styles.workspace}>
          {/* ---------- Data models ---------- */}
          <Card mode="title" title="Data models" headingLevel={2} className={styles.models}>
            <SearchBar placeholder="Search models" value={search} onChange={setSearch} />
            <div className={styles.sources}>
              {fresh && shownSources[0].models.length === 0 && (
                <div className={styles.noModels}>
                  <p className={`text-small-regular ${styles.empty}`}>
                    No published models yet. Publish one on Set data rules and it shows up here.
                  </p>
                  <Button size="small" variant="text" icon="arrow-left" onClick={() => navigate(to('04'))}>
                    Set data rules
                  </Button>
                </div>
              )}
              {shownSources.map(source => {
                const list = source.models.filter(matches);
                if (searchTerm && list.length === 0) return null;
                const open = searchTerm ? true : Boolean(openSources[source.key]);
                return (
                  <div key={source.key} className={styles.source}>
                    <Button
                      size="small"
                      variant="text"
                      block
                      icon={open ? 'chevron-down' : 'chevron-right'}
                      aria-expanded={open}
                      className={styles.sourceButton}
                      onClick={() => setOpenSources(s => ({ ...s, [source.key]: !open }))}
                    >
                      <span className={styles.sourceLabel}>
                        {source.label}
                        <Badge shape="pill" color="black">
                          {source.models.length}
                        </Badge>
                      </span>
                    </Button>
                    {open &&
                      list.map(m => {
                        const inQuery = onCanvas.includes(m.key);
                        return (
                          <Button
                            key={m.key}
                            size="small"
                            variant="text"
                            block
                            icon={inQuery ? 'check' : 'plus'}
                            iconPosition="right"
                            selected={inQuery}
                            title={inQuery ? `Remove ${m.label} from the query` : `Add ${m.label} to the query`}
                            className={styles.model}
                            draggable
                            onDragStart={e => {
                              e.dataTransfer.setData('text/qb-model', m.key);
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => toggleModel(m.key)}
                          >
                            {m.label}
                          </Button>
                        );
                      })}
                  </div>
                );
              })}
              {searchTerm && shownSources.every(s => !s.models.some(matches)) && <p className={`text-small-regular ${styles.empty}`}>No models match “{search}”</p>}
            </div>
          </Card>

          {/* ---------- Canvas + results ---------- */}
          <div className={styles.center}>
            <section className={styles.panel} aria-label="Query canvas">
              <div className={styles.toolbar}>
                <ButtonGroup size="small" aria-label="Editor">
                  <ButtonGroupItem aria-pressed={mode === 'visual'} onClick={() => setMode('visual')}>
                    Visual
                  </ButtonGroupItem>
                  <ButtonGroupItem aria-pressed={mode === 'sql'} onClick={() => setMode('sql')}>
                    SQL
                  </ButtonGroupItem>
                </ButtonGroup>
                <Badge shape="pill" color={valid ? 'green' : modelCount ? 'red' : 'black'}>
                  {validity}
                </Badge>
                <span className={styles.spacer} />
                <Button size="small" variant="text" onClick={runInBackground}>
                  Run in background
                </Button>
                <Button size="small" variant="brand" onClick={() => run()} disabled={running}>
                  {running ? 'Running…' : '▶  Run preview'}
                </Button>
              </div>

              {mode === 'visual' ? (
                <div
                  ref={canvasRef}
                  className={styles.canvas}
                  data-drop={dropActive || undefined}
                  onDragOver={e => {
                    if (e.dataTransfer.types.includes('text/qb-model')) {
                      e.preventDefault();
                      setDropActive(true);
                    }
                  }}
                  onDragLeave={e => {
                    if (e.currentTarget === e.target) setDropActive(false);
                  }}
                  onDrop={onDrop}
                >
                  <svg className={styles.lines} aria-hidden>
                    {lines.map(l => (
                      <path key={l.key} d={l.d} />
                    ))}
                  </svg>
                  {query.models.map(m => {
                    const p = pos(m.key);
                    return (
                      <div key={m.key} data-model={m.key} className={styles.cardSlot} style={{ left: p.x, top: p.y }}>
                        <ModelCard
                          name={m.key}
                          dragging={drag?.key === m.key}
                          onDragStart={e => startCardDrag(m.key, e)}
                          onRemove={() => removeModel(m.key)}
                          onToggleField={name => toggleField(`${m.key}.${name}`)}
                          fields={models[m.key].fields
                            .filter(f => !f.system)
                            .map(f => ({
                              name: f.name,
                              type: f.type,
                              selected: query.fields.includes(`${m.key}.${f.name}`),
                              isKey: keyFields.has(`${m.key}.${f.name}`),
                            }))}
                        />
                      </div>
                    );
                  })}
                  {lines.map(l => (
                    <div key={l.key} className={styles.join} style={{ left: l.cx, top: l.cy }}>
                      <Chip size="small" icon="link-add" iconPosition="left" title="Change join type" onClick={() => cycleJoin(l.key)}>
                        {joinLabels[query.joins[l.key] ?? 'inner']}
                      </Chip>
                    </div>
                  ))}
                  {modelCount < MAX_MODELS && (
                    <div ref={dropzoneRef} className={styles.dropzone} style={{ left: slot(modelCount).x, top: slot(modelCount).y }}>
                      <Icon name="plus" size={20} color="currentColor" />
                      <span className="text-small-semi-bold">{modelCount === 0 ? 'Drag a model here to start the query' : 'Drag a model here to join it'}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className={styles.sql}>
                  <pre className={`text-small-regular ${styles.code}`}>{toSql(query)}</pre>
                  <Button
                    size="small"
                    variant="text"
                    icon="document"
                    onClick={() => {
                      void navigator.clipboard?.writeText(toSql(query));
                      showToast('SQL copied');
                    }}
                  >
                    Copy SQL
                  </Button>
                </div>
              )}
            </section>

            <section className={styles.panel} aria-label="Results">
              <div className={styles.resultsHead}>
                <Tabs
                  size="tiny"
                  aria-label="Results"
                  value={tab}
                  onChange={setTab}
                  className={styles.tabs}
                  items={[
                    {
                      id: 'results',
                      label: (
                        <span className={styles.tabLabel}>
                          Results
                          <Badge shape="pill" color="black">
                            {result.rows.length}
                          </Badge>
                        </span>
                      ),
                    },
                    { id: 'sql', label: 'SQL' },
                    { id: 'history', label: 'Run history' },
                  ]}
                />
                <span className={`text-small-regular ${styles.runMeta}`} data-stale={(stale && lastRun) || undefined}>
                  {stale && lastRun ? 'Query changed · run preview to refresh' : lastRun ? `Preview · ${result.rows.length} rows · ${result.ms} ms` : 'Not run yet'}
                </span>
              </div>
              <div className={styles.results} data-stale={stale || undefined}>
                {tab === 'results' && (
                  <DataTable<ResultRow>
                    aria-label="Query results"
                    loading={loading}
                    columns={resultColumns}
                    rows={resultRows}
                    cells={r =>
                      Object.fromEntries(
                        resultFields.map(ref => [ref, splitRef(ref).field === 'doc_status' ? statusBadge(r[ref] ?? null) : (r[ref] ?? '—')]),
                      )
                    }
                    empty={lastRun ? 'No rows match this query' : 'Run a preview to see rows'}
                  />
                )}
                {tab === 'sql' && <pre className={`text-small-regular ${styles.code}`}>{ranSql}</pre>}
                {tab === 'history' && (
                  <DataTable
                    aria-label="Run history"
                    columns={[
                      { key: 'when', label: 'Ran', width: 'fill' },
                      { key: 'mode', label: 'Type', width: 'fill' },
                      { key: 'rows', label: 'Rows', width: 'fill', align: 'end' },
                      { key: 'ms', label: 'Duration', width: 'fill', align: 'end' },
                    ]}
                    rows={historyRows}
                    cells={r => ({ when: ago(r.at), mode: r.mode, rows: r.rows.toLocaleString(), ms: `${r.ms} ms` })}
                    empty="No runs yet"
                  />
                )}
              </div>
            </section>
          </div>

          {/* ---------- Query settings ---------- */}
          <Card mode="title" title="Query settings" headingLevel={2} className={styles.settings}>
            <section className={styles.section}>
              <p className={styles.sectionHead}>
                <span className="text-medium-bold">Fields</span>
                <span className={`text-small-regular ${styles.sectionMeta}`}>{query.fields.length} selected</span>
              </p>
              {query.fields.length === 0 ? (
                <p className={`text-small-regular ${styles.empty}`}>Tick fields on the canvas to add them</p>
              ) : (
                <div className={styles.chips}>
                  {chips.map(ref => (
                    <Tag key={ref} size="small" tabIndex={-1} className={styles.fieldTag}>
                      {fieldLabel(ref, query)}
                    </Tag>
                  ))}
                  {hiddenChips > 0 && (
                    <Tag size="small" selected onClick={() => setChipsExpanded(x => !x)}>
                      {chipsExpanded ? 'Show less' : `+${hiddenChips}`}
                    </Tag>
                  )}
                </div>
              )}
            </section>

            <section className={styles.section}>
              <p className={styles.sectionHead}>
                <Icon name="filter" size={20} color="currentColor" />
                <span className="text-medium-bold">Filters</span>
              </p>
              {query.filters.map(f =>
                editing === f.id ? (
                  filterEditor({ field: f.field, op: f.op, value: f.value }, f.id)
                ) : (
                  <div key={f.id} className={styles.filter}>
                    <Chip size="medium" title="Edit filter" className={styles.filterChip} onClick={() => setEditing(f.id)}>
                      {filterLabel(f, query)}
                    </Chip>
                    <IconButton
                      size="small"
                      icon="close-small"
                      label={`Remove filter ${filterLabel(f, query)}`}
                      onClick={() => setQuery(q => ({ ...q, filters: q.filters.filter(x => x.id !== f.id) }))}
                    />
                  </div>
                ),
              )}
              {editing === 'new' ? (
                filterEditor()
              ) : (
                <Button size="small" variant="text" className={styles.addFilter} disabled={modelCount === 0} onClick={() => setEditing('new')}>
                  + Add filter
                </Button>
              )}
            </section>

            <section className={styles.section}>
              <Dropdown
                size="small"
                label="Sort"
                icon="sort"
                value={query.sort ? `${query.sort.field}|${query.sort.dir}` : 'none'}
                options={[{ value: 'none', label: 'No sort' }, ...sortOptions(query)]}
                onChange={v =>
                  setQuery(q => {
                    if (v === 'none') return { ...q, sort: null };
                    const [field, dir] = (v as string).split('|');
                    return { ...q, sort: { field, dir: dir as 'asc' | 'desc' } };
                  })
                }
              />
            </section>

            <section className={styles.section}>
              <Dropdown
                size="small"
                label="Row limit"
                value={query.limit ? String(query.limit) : 'none'}
                options={[
                  { value: 'none', label: 'None (full report)' },
                  { value: '100', label: '100 rows' },
                  { value: '500', label: '500 rows' },
                  { value: '1000', label: '1,000 rows' },
                ]}
                onChange={v => setQuery(q => ({ ...q, limit: v === 'none' ? null : Number(v) }))}
              />
            </section>
          </Card>
        </div>
      </Page>
    </QbFrame>
  );
}

export default function BuildTheQuery() {
  return <BuildTheQueryScreen />;
}
