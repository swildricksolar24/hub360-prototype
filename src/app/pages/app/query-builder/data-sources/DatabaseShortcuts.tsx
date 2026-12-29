import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../../components/Button/Button';
import { PrototypeHelper } from '../../../../shell/PrototypeHelper';
import { existingConnections } from '../data/connections';
import { DATA_SOURCES_PATH, NEW_CONNECTION_PATH } from '../flow';
import { useChooseSource, useDoneSteps, useExistingChoice, useOwnConnection, useRun } from '../prototype/run';
import { useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { blankConnection, reportingWarehouse, sampleConnection, type Connection } from './connectionTest';
import { connectedSources, useDataSources, type DataSource } from './sources';

/*
 * The Helper's "Add a database" shortcuts, first in the panel on every Query Builder page: one press adds a sample
 * database, already tested, so nothing has to be typed. The last one opens the empty form.
 */

/** Router state for the Data Sources page: open its empty Add database connection dialog, or show the one just added */
export type DataSourcesState = { addDatabase?: 'form' | 'added' } | null;

/** Sample databases that aren't already connected to Hub 360, so they go in as new connections */
const newDatabases: Connection[] = [reportingWarehouse, sampleConnection];

const samples = (): DataSource[] => [
  ...connectedSources(),
  ...newDatabases.map(c => ({
    ...c,
    id: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
    status: 'healthy' as const,
    lastTested: 'just now',
  })),
];

/** Walkthrough: adds the database to Data Sources and opens that page with it selected */
export function DataSourceShortcuts() {
  const navigate = useNavigate();
  const { sources, select, saveAll } = useDataSources();
  const open = (addDatabase: 'form' | 'added') => navigate(DATA_SOURCES_PATH, { state: { addDatabase } satisfies DataSourcesState });

  return (
    <PrototypeHelper title="Add a database">
      {samples().map(sample => {
        // By name, so one typed into the form counts too
        const added = sources.find(s => s.name === sample.name);
        return (
          <Button
            key={sample.id}
            size="medium"
            variant="outline"
            icon={added ? 'check' : 'plus'}
            onClick={() => {
              if (added) select(added.id);
              else saveAll([sample]);
              showToast(added ? `${sample.name} is already added` : `Added ${sample.name}`, {
                type: added ? 'info' : 'success',
                body: 'Go to Data Models to pick a table.',
              });
              open('added');
            }}
          >
            {sample.name}
          </Button>
        );
      })}
      <Button size="medium" variant="text" icon="edit" onClick={() => open('form')}>
        Enter My Own Details
      </Button>
    </PrototypeHelper>
  );
}

/** New Query: uses the database for this query (step 1 done) and goes on to Pick a table */
export function NewQueryDatabaseShortcuts() {
  const navigate = useNavigate();
  const { to } = useRun();
  const choose = useChooseSource();
  const done = useDoneSteps().includes('connect');
  const existingId = useExistingChoice();
  const own = useOwnConnection();
  const [, setConn] = useFlowState<Connection>('02.connection', blankConnection);

  const use = (name: string, pick: () => void) => {
    pick();
    showToast(`Using ${name}`, { body: 'Pick a table to model next.' });
    navigate(to('03'));
  };

  const options = [
    // Only those with sample tables: New Query can't go on without one
    ...existingConnections
      .filter(c => c.sample)
      .map(c => ({ name: c.name, inUse: done && existingId === c.id, pick: () => choose(c.id) })),
    ...newDatabases.map(c => ({
      name: c.name,
      inUse: done && !!own?.inUse && own.name === c.name,
      pick: () => {
        setConn(c);
        choose(null);
      },
    })),
  ];

  return (
    <PrototypeHelper title="Add a database">
      {options.map(o => (
        <Button key={o.name} size="medium" variant="outline" icon={o.inUse ? 'check' : 'plus'} onClick={() => use(o.name, o.pick)}>
          {o.name}
        </Button>
      ))}
      <Button size="medium" variant="text" icon="edit" onClick={() => navigate(NEW_CONNECTION_PATH)}>
        Enter My Own Details
      </Button>
    </PrototypeHelper>
  );
}
