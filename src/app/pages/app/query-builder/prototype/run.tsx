import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { flowPath, newQueryFlow, NEW_QUERY_PATH, type GuideStepId } from '../flow';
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

/** Each screen's code → its step in the New Query run */
const stepByCode = Object.fromEntries(newQueryFlow.map(s => [s.code, s]));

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
      return fresh ? stepByCode[code].path : flowPath(code);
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
  return `/reports/${
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'report'
  }`;
}

/** Helper switches (shell/helperFlags.ts) the Query Builder screens read, in both runs */
export const CONNECTION_FAILS = 'query-builder.connectionFails';
export const PAGE_LOADING = 'query-builder.loading';

type SavedConnection = { name?: string; type?: string | null; schemas?: string[] };

/**
 * The database the screens read from: Figma's Solartopps (Test) in the walkthrough; in New Query, the connection the
 * user set up on Connect a database (02), once its test has passed.
 */
export function useSource() {
  const { fresh } = useRun();
  const [conn] = useFlowState<SavedConnection>('02.connection', {});
  const done = useDoneSteps();
  if (!fresh) return { name: 'Solartopps (Test)', engine: 'PostgreSQL', schemas: null, connected: true };
  return {
    name: conn.name?.trim() || 'New connection',
    engine: conn.type === 'mysql' ? 'MySQL' : 'PostgreSQL',
    /** The schemas the user let Hub 360 see */
    schemas: conn.schemas ?? [],
    connected: done.includes('connect'),
  };
}
