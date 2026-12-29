import { useCallback } from 'react';
import { existingConnections } from '../data/connections';
import { MODELING_KEY } from '../prototype/run';
import { useFlowState, useStore } from '../prototype/store';
import { engineName, type Connection } from './connectionTest';

/*
 * The Data Sources page's connections (Figma "Volt redesign · Data Sources", 38:3456), kept in the run's prototype
 * data. The page starts with none, as Figma's story does; the Helper's fill-in adds the databases Hub 360 is already
 * connected to (data/connections.ts).
 */

/** Healthy: passed its last test. Draft: saved without a test, so not active. */
export type SourceStatus = 'healthy' | 'draft';

export type DataSource = Connection & {
  id: string;
  status: SourceStatus;
  /** When it last passed a test ("just now", "2 h ago"); none for a draft */
  lastTested?: string;
};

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

/** Sets the source the walkthrough's Pick a table (03) onward reads: null keeps Figma's Solartopps (Test) */
export function useSetModelingSource() {
  const { patch } = useStore();
  return useCallback(
    (source: DataSource | null) =>
      patch(MODELING_KEY, () => (source ? { name: source.name, engine: engineName(source.type), schemas: source.schemas } : null)),
    [patch],
  );
}
