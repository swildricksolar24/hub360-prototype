import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../../components/Button/Button';
import { PrototypeHelper } from '../../../../shell/PrototypeHelper';
import { existingConnections } from '../data/connections';
import { DATA_SOURCES_PATH, NEW_CONNECTION_PATH } from '../flow';
import { useDoneSteps, useExistingChoice, useForgetOwnConnection, useOwnConnection, useRun } from '../prototype/run';
import { useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { blankConnection, legacyConnection, reportingWarehouse, runCheck, sampleConnection, type Connection } from './connectionTest';
import { connectedSources, useConnectDatabase, useDataSources, type DataSource } from './sources';

/*
 * The Helper's "Add a database" shortcuts, first in the panel on every Query Builder page: one press adds a sample
 * database, already tested, so nothing has to be typed. Legacy ERP is a bad one, to show a connection that fails (and
 * can be fixed: TLS mode → preferred). The last one opens the empty form.
 */

/** Router state for the Data Sources page: open its empty Add database connection dialog, or show the one just added */
export type DataSourcesState = { addDatabase?: 'form' | 'added' } | null;

/** Router state for New Query's form (02): test the connection it has straight away */
export type ConnectFormState = { runTest?: boolean } | null;

const BAD_LABEL = 'Bad Connection';

/** Sample databases that aren't already connected to Hub 360, so they go in as new connections */
const newDatabases: Connection[] = [reportingWarehouse, sampleConnection];

/** Legacy ERP as Data Sources shows it once it has stopped connecting */
const badSource: DataSource = {
  ...legacyConnection,
  id: 'legacy-erp',
  status: 'failed',
  failure: runCheck('signin', legacyConnection, false).failure?.message,
};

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
  const badAdded = sources.find(s => s.name === badSource.name);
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
      <Button
        size="medium"
        variant="outline"
        icon={badAdded ? 'check' : 'caution'}
        onClick={() => {
          if (badAdded) select(badAdded.id);
          else saveAll([badSource]);
          showToast(badAdded ? `${badSource.name} is already added` : `Added ${badSource.name}, a bad connection`, {
            type: 'info',
            body: badAdded ? undefined : 'It worked once and has stopped connecting. Edit it to fix it.',
          });
          open('added');
        }}
      >
        {BAD_LABEL}
      </Button>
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
  const connect = useConnectDatabase();
  const done = useDoneSteps().includes('connect');
  const existingId = useExistingChoice();
  const own = useOwnConnection();
  const [, setConn] = useFlowState<Connection>('02.connection', blankConnection);
  const forgetOwn = useForgetOwnConnection();

  const use = (name: string, pick: () => void) => {
    pick();
    showToast(`Using ${name}`, { body: 'Pick a table to model next.' });
    navigate(to('03'));
  };

  const options = [
    // Only those with sample tables: New Query can't go on without one
    ...existingConnections
      .filter(c => c.sample)
      .map(c => ({ name: c.name, inUse: done && existingId === c.id, pick: () => connect(c.id) })),
    ...newDatabases.map(c => ({
      name: c.name,
      inUse: done && !!own?.inUse && own.name === c.name,
      pick: () => {
        setConn(c);
        connect(c);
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
      {/* Opens the form with it filled in and tests it, so the failure shows */}
      <Button
        size="medium"
        variant="outline"
        icon="caution"
        onClick={() => {
          forgetOwn();
          setConn(legacyConnection);
          navigate(NEW_CONNECTION_PATH, { state: { runTest: true } satisfies ConnectFormState });
        }}
      >
        {BAD_LABEL}
      </Button>
      <Button size="medium" variant="text" icon="edit" onClick={() => navigate(NEW_CONNECTION_PATH)}>
        Enter My Own Details
      </Button>
    </PrototypeHelper>
  );
}
