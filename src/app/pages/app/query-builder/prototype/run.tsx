import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { DATA_SOURCES_PATH, flowPath, newQueryFlow, NEW_CONNECTION_PATH, NEW_QUERY_PATH, type GuideStepId } from '../flow';
import { connectionDetail, existingConnections } from '../data/connections';
import { reportSlug } from './reports';
import { useFlowState, useStore } from './store';

/*
 * Which run of the Query Builder a screen is in. The screens are shared:
 * - walkthrough: the Tier 2 pages Navigation … Orders, Figma's eight frames with their sample data (`qb-prototype`);
 * - new-query: Tier 2 "New Query", the same screens from an empty workspace, in build order (`qb-new-query`), with the
 *   floating Query Builder guide.
 * Each run sits under its own QueryBuilderLayout, so each has its own PrototypeProvider and data.
 */
export type RunKind = 'walkthrough' | 'new-query';

const RunCtx = createContext<RunKind>('walkthrough');

export function RunProvider({ run, children }: { run: RunKind; children: ReactNode }) {
  return <RunCtx.Provider value={run}>{children}</RunCtx.Provider>;
}

/** Each screen's code → its path in the New Query run (02, the new-connection form, is part of step 1) */
const pathByCode: Record<string, string> = { ...Object.fromEntries(newQueryFlow.map(s => [s.code, s.path])), '02': NEW_CONNECTION_PATH };

/**
 * The current run, and where its screens live: `to('03')` is the walkthrough's Pick a table or the New Query's
 * `/new/table`; `to('08', id)` opens a record (an order in the walkthrough, a report row in New Query).
 */
export function useRun() {
  const kind = useContext(RunCtx);
  const fresh = kind === 'new-query';
  const to = useCallback(
    (code: string, id?: string) => {
      if (code === '08') return fresh ? `${NEW_QUERY_PATH}/report/${id ?? '1'}` : `/app/query-builder/orders/${id ?? '2241'}`;
      if (fresh) return pathByCode[code];
      // The walkthrough has no "Choose a database": its Data Sources page lists the connections instead
      return code === '00' ? DATA_SOURCES_PATH : flowPath(code);
    },
    [fresh],
  );
  return { kind, fresh, to };
}

/** The New Query steps done so far (the guide's ticks). Empty in the walkthrough. */
export function useDoneSteps() {
  const [done] = useFlowState<GuideStepId[]>(DONE_KEY, []);
  return done;
}

const DONE_KEY = 'run.done';

/** Ticks a New Query step in the guide. Does nothing in the walkthrough. */
export function useMarkDone() {
  const { patch } = useStore();
  const { fresh } = useRun();
  return useCallback(
    (id: GuideStepId) => {
      if (!fresh) return;
      patch(DONE_KEY, current => {
        const list = Array.isArray(current) ? (current as GuideStepId[]) : [];
        return list.includes(id) ? list : [...list, id];
      });
    },
    [fresh, patch],
  );
}

/** Where a published New Query report opens from the app menu (01's Opens). */
export function reportPathFor(name: string) {
  return `/reports/${reportSlug(name)}`;
}

/** Helper switches (shell/helperFlags.ts) the Query Builder screens read, in both runs */
export const CONNECTION_FAILS = 'query-builder.connectionFails';
export const PAGE_LOADING = 'query-builder.loading';

/** Walkthrough: the connection Data Sources' Go to Data Models opened Pick a table for (data-sources/sources.ts) */
export const MODELING_KEY = 'ds.modeling';
type ModelingSource = { name: string; engine: string; schemas: string[] };

/** Walkthrough: the database the Order list model (04) was made from. It keeps it, whatever is opened on 03 afterwards. */
export type ModelSource = { name: string; engine: string; schemas: string[] | null };
export const MODEL_SOURCE_KEY = '04.source';

type SavedConnection = { name?: string; type?: string | null; schemas?: string[] };

/** New Query: the existing connection picked on "Choose a database" (its id), or null for the user's own from 02 */
const EXISTING_KEY = 'run.existing';
/** New Query: true once the user's own connection (02) has passed its test */
const OWN_KEY = 'run.ownConnected';

/**
 * Sets the database a New Query report reads from and ticks step 1: an existing connection's id, or null for the one
 * the user just connected on 02.
 */
export function useChooseSource() {
  const { patch } = useStore();
  const markDone = useMarkDone();
  return useCallback(
    (existingId: string | null) => {
      patch(EXISTING_KEY, () => existingId);
      if (existingId === null) patch(OWN_KEY, () => true);
      // Connecting on 02 replaces a connection picked on the Data Sources page
      patch(MODELING_KEY, () => null);
      markDone('connect');
    },
    [patch, markDone],
  );
}

/**
 * New Query: the user's own connection is being replaced by one that hasn't passed its test, so it no longer counts as
 * connected (step 1 is open again if the query was reading from it)
 */
export function useForgetOwnConnection() {
  const { values, patch } = useStore();
  const existing = values[EXISTING_KEY];
  return useCallback(() => {
    patch(OWN_KEY, () => false);
    if (!existing) patch(DONE_KEY, current => (Array.isArray(current) ? current.filter(id => id !== 'connect') : []));
  }, [existing, patch]);
}

/** The existing connection New Query reads from (its id), or null */
export function useExistingChoice() {
  const [existingId] = useFlowState<string | null>(EXISTING_KEY, null);
  return existingId;
}

/** The user's own connection from 02, once its test has passed and it hasn't been swapped for an existing one */
export function useOwnConnection() {
  const [conn] = useFlowState<SavedConnection>('02.connection', {});
  const [existing] = useFlowState<string | null>(EXISTING_KEY, null);
  const [connected] = useFlowState(OWN_KEY, false);
  if (!connected || !conn.name?.trim()) return null;
  const engine = conn.type === 'mysql' ? 'MySQL' : 'PostgreSQL';
  const schemas = conn.schemas ?? [];
  return {
    name: conn.name.trim(),
    detail: connectionDetail({ engine, schemas }),
    /** The connection the report reads from */
    inUse: !existing,
  };
}

/**
 * The database the screens read from: Figma's Solartopps (Test) in the walkthrough; in New Query, the existing
 * connection picked on "Choose a database", or the one the user set up on Connect a database (02) once its test has
 * passed.
 */
export function useSource() {
  const { fresh } = useRun();
  const [conn] = useFlowState<SavedConnection>('02.connection', {});
  const [existingId] = useFlowState<string | null>(EXISTING_KEY, null);
  const [modeling] = useFlowState<ModelingSource | null>(MODELING_KEY, null);
  const done = useDoneSteps();
  if (!fresh) {
    // The walkthrough reads Figma's Solartopps (Test), unless Data Sources' Go to Data Models picked another connection
    if (modeling) return { ...modeling, connected: true };
    return { name: 'Solartopps (Test)', engine: 'PostgreSQL', schemas: null, connected: true };
  }
  const existing = existingConnections.find(c => c.id === existingId);
  if (existing) return { name: existing.name, engine: existing.engine, schemas: existing.schemas, connected: done.includes('connect') };
  return {
    name: conn.name?.trim() || 'New connection',
    engine: conn.type === 'mysql' ? 'MySQL' : 'PostgreSQL',
    /** The schemas the user let Hub 360 see */
    schemas: conn.schemas ?? [],
    connected: done.includes('connect'),
  };
}
