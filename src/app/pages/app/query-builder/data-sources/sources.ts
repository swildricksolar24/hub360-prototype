import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { existingConnections } from '../data/connections';
import { flowPath } from '../flow';
import { MODELING_KEY, useChooseSource, useRun } from '../prototype/run';
import { patchSavedFlow, useFlowState, useSavedFlow, useStore, WALKTHROUGH_STORAGE } from '../prototype/store';
import type { SchemaName } from '../data/sourceTables';
import type { BadgeColor } from '../../../../../components/Badge/Badge';
import { engineName, type Connection } from './connectionTest';

/*
 * The Data Sources page's connections (Figma "Volt redesign · Data Sources", 38:3456), kept in the run's prototype
 * data. The page starts with none, as Figma's story does; the Helper's fill-in adds the databases Hub 360 is already
 * connected to (data/connections.ts).
 */

/** Healthy: passed its last test. Failed: was active, but its last test failed. Draft: saved without passing one, so not active. */
export type SourceStatus = 'healthy' | 'failed' | 'draft';

export const statusBadge: Record<SourceStatus, { color: BadgeColor; label: string }> = {
  healthy: { color: 'green', label: 'Healthy' },
  failed: { color: 'red', label: 'Can’t connect' },
  draft: { color: 'black', label: 'Draft' },
};

export type DataSource = Connection & {
  id: string;
  status: SourceStatus;
  /** When it last passed a test ("just now", "2 h ago"); none for a draft */
  lastTested?: string;
  /** Why its last test failed; none once it passes */
  failure?: string;
};

/** Whether two connections have the same details (a name or the schemas don't change what a test finds) */
export const sameDetails = (a: Connection, b: Connection) =>
  (['type', 'host', 'port', 'database', 'encryption', 'username', 'password'] as const).every(k => a[k] === b[k]);

/** Made-up details for the existing connections (the prototype only knows their names, engines and schemas) */
const seedDetails: Record<string, Pick<Connection, 'host' | 'database' | 'username'> & { lastTested: string }> = {
  'solartopps-test': { host: '10.0.0.21', database: 'solartopps_test', username: 'reporting_user', lastTested: '2 h ago' },
  'solartopps-db': { host: '10.0.0.22', database: 'solartopps', username: 'reporting_user', lastTested: 'yesterday' },
  'hrms-test': { host: '10.0.0.31', database: 'hrms_test', username: 'hr_reader', lastTested: '3 days ago' },
};

/** The databases Hub 360 is already connected to, as Data Sources connections (the Helper's fill-in) */
export const connectedSources = (): DataSource[] =>
  existingConnections.map(c => {
    const d = seedDetails[c.id];
    const mysql = c.engine === 'MySQL';
    return {
      id: c.id,
      name: c.name,
      type: mysql ? 'mysql' : 'postgres',
      host: d.host,
      port: mysql ? '3306' : '5432',
      database: d.database,
      encryption: 'tls-required',
      username: d.username,
      // A made-up prototype value, so "Test again" passes
      password: 'proto-test-01',
      schemas: c.schemas,
      status: 'healthy',
      lastTested: d.lastTested,
    };
  });

export const SOURCES_KEY = 'ds.connections';
const SELECTED_KEY = 'ds.selected';

export function useDataSources() {
  const [sources, setSources] = useFlowState<DataSource[]>(SOURCES_KEY, []);
  const [selectedId, setSelectedId] = useFlowState<string | null>(SELECTED_KEY, null);

  /** Adds a connection, or replaces the one with its id; selects it */
  const save = useCallback(
    (source: DataSource) => {
      setSources(list => (list.some(s => s.id === source.id) ? list.map(s => (s.id === source.id ? source : s)) : [...list, source]));
      setSelectedId(source.id);
    },
    [setSources, setSelectedId],
  );

  /** Adds several at once (those already there are left alone) and selects the first */
  const saveAll = useCallback(
    (added: DataSource[]) => {
      setSources(list => [...list, ...added.filter(a => !list.some(s => s.id === a.id))]);
      if (added[0]) setSelectedId(added[0].id);
    },
    [setSources, setSelectedId],
  );

  const remove = useCallback(
    (id: string) => {
      setSources(list => list.filter(s => s.id !== id));
      setSelectedId(null);
    },
    [setSources, setSelectedId],
  );

  return { sources, selectedId, select: setSelectedId, save, saveAll, remove };
}

/**
 * Whether Data Sources has no database to work with yet, only drafts at most: the side menu's Data Models, Query Builder,
 * Reports and Query History are disabled until then. One that has stopped connecting still counts, since there may be
 * models and queries built on it.
 */
export const useNoDatabaseYet = () =>
  useSavedFlow(WALKTHROUGH_STORAGE, values => !((values[SOURCES_KEY] as DataSource[] | undefined) ?? []).some(s => s.status !== 'draft'));

/** A new connection's id, from its name ("Sales DB" → "sales-db-…") */
export const newSourceId = (name: string) =>
  `${
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'connection'
  }-${Date.now().toString(36)}`;

/** "PostgreSQL · 10.0.0.21" (a draft shows what it has so far) */
export const sourceLine = (s: Pick<DataSource, 'type' | 'host'>) =>
  s.type || s.host ? [s.type ? engineName(s.type) : null, s.host || null].filter(Boolean).join(' · ') : 'Details not filled in yet';

/**
 * Connects the database a report reads from (run.tsx useChooseSource): an existing one by its id, or the user's own, just
 * tested. In New Query it's also added to Data Sources, whose list is the walkthrough's data, so the side menu's other
 * pages turn on. Only then: one removed from Data Sources afterwards stays removed, and Start over leaves it there.
 */
export function useConnectDatabase() {
  const choose = useChooseSource();
  const { fresh } = useRun();
  return useCallback(
    (database: string | Connection) => {
      const existingId = typeof database === 'string' ? database : null;
      choose(existingId);
      if (!fresh) return;
      patchSavedFlow(WALKTHROUGH_STORAGE, values => {
        const list = (values[SOURCES_KEY] as DataSource[] | undefined) ?? [];
        if (typeof database === 'string') {
          const added = connectedSources().find(s => s.id === database);
          if (!added) return values;
          return { ...values, [SOURCES_KEY]: list.some(s => s.id === database) ? list : [...list, added], [SELECTED_KEY]: database };
        }
        // Saved again, or already there under this name or with these details: brought up to date rather than added twice
        const name = database.name.trim();
        const same = list.find(s => s.name === name) ?? list.find(s => sameDetails(s, database));
        const source: DataSource = { ...database, name, id: same?.id ?? newSourceId(name), status: 'healthy', lastTested: 'just now' };
        return { ...values, [SOURCES_KEY]: same ? list.map(s => (s === same ? source : s)) : [...list, source], [SELECTED_KEY]: source.id };
      });
    },
    [choose, fresh],
  );
}

/** 03's open schema */
export const SCHEMA_KEY = '03.schema';

/**
 * Opens a connection's tables in Data Models (03), on one schema if given. 03 onward then read that connection; Figma's
 * Solartopps (Test) keeps its sample data (null), unless its schemas have been changed.
 */
export function useOpenTables() {
  const navigate = useNavigate();
  const { patch } = useStore();
  return (source: DataSource, schema?: string) => {
    const figma = connectedSources().find(s => s.id === 'solartopps-test')!;
    const asFigma = source.id === figma.id && [...source.schemas].sort().join() === [...figma.schemas].sort().join();
    patch(MODELING_KEY, () => (asFigma ? null : { name: source.name, engine: engineName(source.type), schemas: source.schemas }));
    if (schema) patch(SCHEMA_KEY, () => schema as SchemaName);
    navigate(flowPath('03'));
  };
}
