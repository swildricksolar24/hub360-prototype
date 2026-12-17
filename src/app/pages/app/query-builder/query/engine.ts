/*
 * Query model and a tiny in-memory engine for screen 05: joins the models on the canvas, applies filters, sort
 * and row limit to the sample rows, and writes the matching SQL.
 */
import { models, relationships, type FieldType, type Row } from '../data/queryModels';

/** "model.field" */
export type FieldRef = string;
export type JoinType = 'inner' | 'left' | 'right' | 'full';
export type FilterOp = 'is' | 'is not' | 'contains' | 'is empty' | 'is not empty' | '>' | '<' | '≥' | '≤';
export type Filter = { id: string; field: FieldRef; op: FilterOp; value: string };
export type CanvasModel = { key: string; x: number; y: number };
export type Sort = { field: FieldRef; dir: 'asc' | 'desc' };

export type Query = {
  title: string;
  saved: boolean;
  /** First model is the base table; each later one joins to an earlier one */
  models: CanvasModel[];
  /** Join type per joined model key */
  joins: Record<string, JoinType>;
  /** Selected fields, in chip / column order */
  fields: FieldRef[];
  filters: Filter[];
  sort: Sort | null;
  /** null = None (full report) */
  limit: number | null;
};

export const joinLabels: Record<JoinType, string> = {
  inner: 'Inner join',
  left: 'Left join',
  right: 'Right join',
  full: 'Full join',
};
export const joinOrder: JoinType[] = ['inner', 'left', 'right', 'full'];

/** Canvas slots for the 1st, 2nd and 3rd model (Figma: order_list at 32,24; site_master at 400,40; drop zone at 400,240) */
export const canvasSlots = [
  { x: 32, y: 24 },
  { x: 400, y: 40 },
  { x: 400, y: 240 },
];
export const MAX_MODELS = 3;

/** The Figma state: order_list ⋈ site_master, 10 fields, doc_status is not CANCELED, newest first */
export function figmaQuery(): Query {
  return {
    title: 'Orders Report',
    saved: false,
    models: [
      { key: 'order_list', ...canvasSlots[0] },
      { key: 'site_master', ...canvasSlots[1] },
    ],
    joins: { site_master: 'inner' },
    fields: [
      'order_list.id',
      'order_list.proposal_id',
      'order_list.site_id',
      'order_list.account_rep',
      'order_list.account_name',
      'site_master.city',
      'order_list.doc_status',
      'site_master.address',
      'order_list.salescustomer_id',
      'site_master.id',
    ],
    filters: [{ id: 'f1', field: 'order_list.doc_status', op: 'is not', value: 'CANCELED' }],
    sort: { field: 'order_list.created_date', dir: 'desc' },
    limit: null,
  };
}

/** "+ New query" */
export function blankQuery(): Query {
  return { title: 'Untitled query', saved: false, models: [], joins: {}, fields: [], filters: [], sort: null, limit: null };
}

/** Preset opened from "Open…" */
export function pendingApprovalsQuery(): Query {
  return {
    title: 'Pending approvals',
    saved: true,
    models: [{ key: 'order_list', ...canvasSlots[0] }],
    joins: {},
    fields: ['order_list.id', 'order_list.proposal_id', 'order_list.account_rep', 'order_list.account_name', 'order_list.doc_status'],
    filters: [{ id: 'f1', field: 'order_list.doc_status', op: 'is', value: 'PENDING_REVIEW' }],
    sort: { field: 'order_list.created_date', dir: 'asc' },
    limit: null,
  };
}

export function sitesByCityQuery(): Query {
  return {
    title: 'Sites by city',
    saved: true,
    models: [{ key: 'site_master', ...canvasSlots[0] }],
    joins: {},
    fields: ['site_master.id', 'site_master.site_company_name', 'site_master.address', 'site_master.city', 'site_master.state'],
    filters: [],
    sort: { field: 'site_master.city', dir: 'asc' },
    limit: null,
  };
}

export const splitRef = (ref: FieldRef) => {
  const i = ref.indexOf('.');
  return { model: ref.slice(0, i), field: ref.slice(i + 1) };
};

export function fieldType(ref: FieldRef): FieldType {
  const { model, field } = splitRef(ref);
  return models[model]?.fields.find((f) => f.name === field)?.type ?? 'text';
}

/** Column label: the field name, qualified when two models on the canvas share it */
export function fieldLabel(ref: FieldRef, query: Pick<Query, 'models'>) {
  const { model, field } = splitRef(ref);
  const clash = query.models.some((m) => m.key !== model && models[m.key]?.fields.some((f) => f.name === field));
  const firstOwner = query.models.find((m) => models[m.key]?.fields.some((f) => f.name === field))?.key;
  return clash && firstOwner !== model ? `${model}.${field}` : field;
}

/** The relationship that joins `modelKey` to a model earlier on the canvas */
export function joinFor(modelKey: string, earlier: string[]) {
  for (const r of relationships) {
    if (r.from.model === modelKey && earlier.includes(r.to.model)) return { self: r.from.field, other: r.to };
    if (r.to.model === modelKey && earlier.includes(r.from.model)) return { self: r.to.field, other: r.from };
  }
  return null;
}

export function canJoin(modelKey: string, onCanvas: string[]) {
  return onCanvas.length === 0 || joinFor(modelKey, onCanvas) !== null;
}

/** Fields used as join keys (highlighted with the link icon on the canvas) */
export function joinKeyFields(query: Pick<Query, 'models'>): Set<FieldRef> {
  const keys = new Set<FieldRef>();
  query.models.forEach((m, i) => {
    if (i === 0) return;
    const j = joinFor(
      m.key,
      query.models.slice(0, i).map((x) => x.key),
    );
    if (j) {
      keys.add(`${m.key}.${j.self}`);
      keys.add(`${j.other.model}.${j.other.field}`);
    }
  });
  return keys;
}

export function filterLabel(f: Filter, query: Pick<Query, 'models'>) {
  const name = fieldLabel(f.field, query);
  return f.op === 'is empty' || f.op === 'is not empty' ? `${name} ${f.op}` : `${name} ${f.op} ${f.value}`;
}

export function filterComplete(f: Filter) {
  return Boolean(f.field && f.op && (f.op === 'is empty' || f.op === 'is not empty' || f.value.trim() !== ''));
}

export function opsFor(type: FieldType): FilterOp[] {
  return type === 'text' ? ['is', 'is not', 'contains', 'is empty', 'is not empty'] : ['is', 'is not', '>', '<', '≥', '≤', 'is empty', 'is not empty'];
}

/* ---------- execution ---------- */
type JoinedRow = Record<FieldRef, string | number | null>;

function prefixed(modelKey: string, row: Row | null): JoinedRow {
  const out: JoinedRow = {};
  for (const f of models[modelKey].fields) out[`${modelKey}.${f.name}`] = row ? (row[f.name] ?? null) : null;
  return out;
}

function joinRows(query: Query): JoinedRow[] {
  if (query.models.length === 0) return [];
  const base = query.models[0].key;
  let rows: JoinedRow[] = models[base].rows.map((r) => prefixed(base, r));
  query.models.slice(1).forEach((m, idx) => {
    const earlier = query.models.slice(0, idx + 1).map((x) => x.key);
    const j = joinFor(m.key, earlier);
    if (!j) return;
    const type = query.joins[m.key] ?? 'inner';
    const index = new Map<string, Row[]>();
    for (const r of models[m.key].rows) {
      const k = String(r[j.self]);
      index.set(k, [...(index.get(k) ?? []), r]);
    }
    const matchedRight = new Set<Row>();
    const next: JoinedRow[] = [];
    for (const left of rows) {
      const matches = index.get(String(left[`${j.other.model}.${j.other.field}`])) ?? [];
      if (matches.length === 0) {
        if (type === 'left' || type === 'full') next.push({ ...left, ...prefixed(m.key, null) });
        continue;
      }
      for (const right of matches) {
        matchedRight.add(right);
        next.push({ ...left, ...prefixed(m.key, right) });
      }
    }
    if (type === 'right' || type === 'full') {
      const emptyLeft: JoinedRow = {};
      for (const k of Object.keys(rows[0] ?? {})) emptyLeft[k] = null;
      for (const right of models[m.key].rows) if (!matchedRight.has(right)) next.push({ ...emptyLeft, ...prefixed(m.key, right) });
    }
    rows = next;
  });
  return rows;
}

function matches(row: JoinedRow, f: Filter) {
  if (!filterComplete(f)) return true;
  const v = row[f.field];
  const s = v === null || v === undefined ? '' : String(v);
  const numeric = fieldType(f.field) === 'int';
  const a = numeric ? Number(v) : s.toLowerCase();
  const b = numeric ? Number(f.value) : f.value.toLowerCase();
  switch (f.op) {
    case 'is':
      return a === b;
    case 'is not':
      return a !== b;
    case 'contains':
      return s.toLowerCase().includes(f.value.toLowerCase());
    case 'is empty':
      return s === '';
    case 'is not empty':
      return s !== '';
    case '>':
      return v !== null && a > b;
    case '<':
      return v !== null && a < b;
    case '≥':
      return v !== null && a >= b;
    case '≤':
      return v !== null && a <= b;
  }
}

export type RunResult = { rows: JoinedRow[]; total: number; ms: number };

/** Run the query. `previewLimit` caps the rows returned (Run preview shows 100). */
export function runQuery(query: Query, previewLimit?: number): RunResult {
  const start = performance.now();
  let rows = joinRows(query).filter((r) => query.filters.every((f) => matches(r, f)));
  if (query.sort) {
    const { field, dir } = query.sort;
    const numeric = fieldType(field) === 'int';
    const sign = dir === 'asc' ? 1 : -1;
    rows = [...rows].sort((x, y) => {
      const a = x[field];
      const b = y[field];
      if (a === null || a === undefined) return 1;
      if (b === null || b === undefined) return -1;
      return (numeric ? Number(a) - Number(b) : String(a).localeCompare(String(b))) * sign;
    });
  }
  if (query.limit) rows = rows.slice(0, query.limit);
  const total = rows.length;
  if (previewLimit) rows = rows.slice(0, previewLimit);
  // A believable server time: the real in-memory time plus a base latency
  const ms = Math.round(120 + (performance.now() - start) * 4 + Math.random() * 90);
  return { rows, total, ms };
}

/* ---------- SQL ---------- */
function aliases(query: Query) {
  const used = new Set<string>();
  const out: Record<string, string> = {};
  for (const m of query.models) {
    let a = m.key[0];
    let n = 2;
    while (used.has(a)) a = `${m.key[0]}${n++}`;
    used.add(a);
    out[m.key] = a;
  }
  return out;
}

const sqlOp: Record<FilterOp, string> = {
  is: '=',
  'is not': '<>',
  contains: 'ILIKE',
  'is empty': 'IS NULL',
  'is not empty': 'IS NOT NULL',
  '>': '>',
  '<': '<',
  '≥': '>=',
  '≤': '<=',
};

export function toSql(query: Query, previewLimit?: number) {
  if (query.models.length === 0) return '-- Add a model to start the query';
  const al = aliases(query);
  const col = (ref: FieldRef) => {
    const { model, field } = splitRef(ref);
    return `${al[model]}.${field}`;
  };
  const lines: string[] = [];
  const select = query.fields.length ? query.fields.map(col) : ['*'];
  lines.push(`SELECT ${select.join(',\n       ')}`);
  lines.push(`FROM ${query.models[0].key} AS ${al[query.models[0].key]}`);
  query.models.slice(1).forEach((m, idx) => {
    const j = joinFor(
      m.key,
      query.models.slice(0, idx + 1).map((x) => x.key),
    );
    if (!j) return;
    const kw = { inner: 'INNER JOIN', left: 'LEFT JOIN', right: 'RIGHT JOIN', full: 'FULL OUTER JOIN' }[query.joins[m.key] ?? 'inner'];
    lines.push(`${kw} ${m.key} AS ${al[m.key]} ON ${al[m.key]}.${j.self} = ${al[j.other.model]}.${j.other.field}`);
  });
  const where = query.filters.filter(filterComplete).map((f) => {
    const c = col(f.field);
    if (f.op === 'is empty' || f.op === 'is not empty') return `${c} ${sqlOp[f.op]}`;
    const numeric = fieldType(f.field) === 'int';
    const v = f.op === 'contains' ? `'%${f.value}%'` : numeric ? f.value : `'${f.value.replace(/'/g, "''")}'`;
    return `${c} ${sqlOp[f.op]} ${v}`;
  });
  if (where.length) lines.push(`WHERE ${where.join('\n  AND ')}`);
  if (query.sort) lines.push(`ORDER BY ${col(query.sort.field)} ${query.sort.dir.toUpperCase()}`);
  const limit = previewLimit && (!query.limit || query.limit > previewLimit) ? previewLimit : query.limit;
  if (limit) lines.push(`LIMIT ${limit}`);
  return `${lines.join('\n')};`;
}

/** Sort options for the Sort select: every field of the canvas models, both directions */
export function sortOptions(query: Pick<Query, 'models'>) {
  const out: { value: string; label: string }[] = [];
  for (const m of query.models) {
    for (const f of models[m.key]?.fields ?? []) {
      const ref = `${m.key}.${f.name}`;
      const name = fieldLabel(ref, query);
      const [desc, asc] = f.type === 'date' ? ['newest', 'oldest'] : f.type === 'int' ? ['high–low', 'low–high'] : ['Z–A', 'A–Z'];
      out.push({ value: `${ref}|desc`, label: `${name} · ${desc}` });
      out.push({ value: `${ref}|asc`, label: `${name} · ${asc}` });
    }
  }
  return out;
}
