import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { QbFrame } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import { useOwnConnection, useRun } from '../prototype/run';
import { connectionDetail, existingConnections } from '../data/connections';
import { AdvancedFields, SchemaPicker } from '../data-sources/ConnectionFields';
import type { ConnectFormState } from '../data-sources/DatabaseShortcuts';
import {
  blankConnection as blank,
  CheckList,
  connectionErrors,
  dbTypes,
  failingSamples,
  NO_SCHEMA,
  pickedSchemas,
  portForType,
  sampleConnection as sample,
  schemasFound,
  testFailure,
  useConnectionTest,
  type Connection,
  type DbType,
  type TestStatus,
} from '../data-sources/connectionTest';
import { useConnectDatabase } from '../data-sources/sources';
import { useFillIns, useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { Badge, type BadgeColor } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { CardLarge } from '../../../../../components/Cards/Cards';
import { Icon } from '../../../../../components/Icon/Icon';
import { Message } from '../../../../../components/Message/Message';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { RadioButton } from '../../../../../components/RadioButton/RadioButton';
import { Tag } from '../../../../../components/Tag/Tag';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import fieldStyles from '../data-sources/ConnectionFields.module.css';
import styles from './02-connect-a-database.module.css';

/*
 * Figma DB 11:1285. The connection's fields, sample values and the simulated test are shared with the Data Sources
 * page's Add database connection dialog (data-sources/connectionTest.tsx, ConnectionFields.tsx). As there, Port and TLS
 * mode sit under Advanced, and the schemas (Figma's section 4) can be picked once the test has found them.
 */

/** The test's status: a Volt Badge (pill) once it has run, an outline Tag before. */
const statusBadge: Record<Exclude<TestStatus, 'idle'>, { color: BadgeColor; label: string }> = {
  running: { color: 'blue', label: 'Testing…' },
  passed: { color: 'green', label: 'Passed' },
  failed: { color: 'red', label: 'Failed' },
};

/* ---------- Screen ---------- */

export default function ConnectADatabaseScreen() {
  const navigate = useNavigate();
  const { fresh, to } = useRun();
  const connect = useConnectDatabase();
  const own = useOwnConnection();
  const [conn, setConn] = useFlowState<Connection>('02.connection', blank);
  const { test, start, stop: stopTest, reset: resetTest } = useConnectionTest();
  const [draftError, setDraftError] = useState(false);
  const [schemaError, setSchemaError] = useState(false);
  const schemasRef = useRef<HTMLDivElement>(null);
  const passed = test.status === 'passed';

  const update = (patch: Partial<Connection>) => {
    setConn(c => ({ ...c, ...patch }));
    if (patch.name) setDraftError(false);
    if (test.status !== 'idle') resetTest();
  };

  const errors = connectionErrors(conn);
  const failure = testFailure(test);
  const err = (key: keyof typeof errors) => (failure?.field === key ? failure.fieldError : undefined);
  const valid = Object.values(errors).every(e => !e);

  const runTest = () => {
    if (test.status === 'running' || !valid) return;
    const snapshot = conn;
    start(snapshot, result => {
      if (result.status === 'failed') {
        showToast('Connection test failed', { type: 'error', body: testFailure(result)?.message });
      } else {
        showToast(`Connected to ${snapshot.name.trim()}`, { body: 'Choose which schemas Hub 360 can use.' });
        setConn(c => ({ ...c, schemas: pickedSchemas(c) }));
        setSchemaError(false);
      }
    });
  };

  // The Helper's Legacy ERP shortcut: test the connection it filled in. The state is then cleared, so a reload doesn't.
  const { pathname, state } = useLocation();
  const requested = !!(state as ConnectFormState)?.runTest;
  useEffect(() => {
    if (!requested) return;
    navigate(pathname, { replace: true, state: null });
    runTest();
    // Only when asked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requested]);

  // The schemas have just been found: bring them into view, ready to pick
  useEffect(() => {
    if (!passed) return;
    const card = schemasRef.current;
    const scroller = card?.closest('main');
    if (!card || !scroller) return;
    card.focus({ preventScroll: true });
    // The content area only: scrollIntoView can also scroll the shell around it
    const below = card.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (below > 0) scroller.scrollBy({ top: below, behavior });
  }, [passed]);

  const save = () => {
    if (!conn.schemas.length) {
      setSchemaError(true);
      showToast('Pick at least one schema to save the connection', { type: 'caution' });
      return;
    }
    connect(conn);
    showToast(`Saved ${conn.name.trim()}`, { body: 'Pick a table to model next.' });
    navigate(to('03'));
  };

  const saveDraft = () => {
    if (!conn.name.trim()) {
      setDraftError(true);
      document.getElementById('s02-name')?.focus();
      showToast('Give the connection a name to save a draft', { type: 'caution' });
      return;
    }
    showToast(`Saved “${conn.name.trim()}” as a draft`);
  };

  const cancel = () => {
    // New Query, with this connection already saved: leave it as it is and go back
    if (fresh && own) {
      stopTest();
      navigate(to('00'));
      return;
    }
    resetTest();
    setConn(blank);
    setDraftError(false);
    showToast('New connection discarded', { type: 'info' });
    // New Query: back to the choice of a new or an existing database
    if (fresh) navigate(to('00'));
  };

  /** "Already connected": the walkthrough opens Solartopps (Test)'s page; New Query reads from the one picked */
  const openConnected = (c: (typeof existingConnections)[number]) => {
    if (fresh && c.sample) {
      stopTest();
      connect(c.id);
      showToast(`Using ${c.name}`, { body: 'Pick a table to model next.' });
      navigate(to('03'));
    } else if (!fresh && c.path) navigate(c.path);
    else showToast(`${c.name} isn’t part of this prototype`, { type: 'info' });
  };

  const fillIns = useMemo(
    () => [
      {
        label: 'Sample connection (Solarsoft dev)',
        apply: () => {
          resetTest();
          setConn(sample);
          setDraftError(false);
        },
      },
      ...failingSamples(sample).map(s => ({
        label: s.label,
        apply: () => {
          resetTest();
          setConn(s.conn);
          setDraftError(false);
        },
      })),
    ],
    [setConn, resetTest],
  );
  useFillIns('02', fillIns);

  const running = test.status === 'running';
  const pickType = (value: string) => update({ type: value as DbType, port: portForType(value as DbType, conn) });

  return (
    <QbFrame active="data-sources" breadcrumb={['Data & Analytics', 'Data Sources', 'New connection']}>
      <Page>
        <Pipeline step={1} />

        <PageHeader
          title="Connect a database"
          subtitle="Hub 360 reads live from your database. Nothing is copied into Hub 360."
          actions={
            <>
              <Button variant="outline" size="medium" onClick={cancel} disabled={running}>
                Cancel
              </Button>
              <Button variant="text" size="medium" onClick={saveDraft} disabled={running}>
                Save as draft
              </Button>
              <Button variant="brand" size="medium" onClick={passed ? save : runTest} disabled={running || !valid}>
                {running ? 'Testing…' : passed ? 'Save connection' : 'Test connection'}
              </Button>
            </>
          }
        />

        <div className={styles.body}>
          {/* ---------- Form (11:1346): four numbered sections ---------- */}
          <div className={styles.form}>
            <CardLarge title={<Step n={1}>Database type</Step>}>
              <div className={styles.types} role="radiogroup" aria-label="Database type">
                {dbTypes.map(t => (
                  <div
                    key={t.value}
                    className={`${fieldStyles.tile} ${styles.typeTile}`}
                    data-disabled={!t.available || undefined}
                    data-checked={conn.type === t.value || undefined}
                    onClick={() => t.available && pickType(t.value)}
                  >
                    <Icon name="data" size={20} color="currentColor" className={styles.tileIcon} />
                    <RadioButton
                      name="s02-type"
                      value={t.value}
                      label={t.name}
                      description={t.available ? 'Available' : 'Coming soon'}
                      checked={conn.type === t.value}
                      disabled={!t.available}
                      onChange={() => pickType(t.value)}
                    />
                  </div>
                ))}
              </div>
            </CardLarge>

            <CardLarge title={<Step n={2}>Connection</Step>}>
              <div className={styles.row3}>
                <TextInput
                  id="s02-name"
                  label="Name *"
                  placeholder="e.g. Sales database"
                  value={conn.name}
                  onChange={e => update({ name: e.target.value })}
                  error={draftError ? 'Give the connection a name to save a draft' : err('name')}
                />
                <TextInput
                  label="Host *"
                  placeholder="Hostname or IP address"
                  value={conn.host}
                  onChange={e => update({ host: e.target.value })}
                  error={err('host')}
                  autoComplete="off"
                  spellCheck={false}
                />
                <TextInput
                  label="Database *"
                  placeholder="Database name"
                  value={conn.database}
                  onChange={e => update({ database: e.target.value })}
                  error={err('database')}
                  spellCheck={false}
                />
              </div>
              <AdvancedFields
                conn={conn}
                onChange={update}
                // Always shown: they start filled in, and a problem in a closed section would leave Test connection off for no visible reason
                errors={{ port: err('port') ?? errors.port, encryption: err('encryption') ?? errors.encryption }}
                reveal={failure?.field === 'host'}
              />
            </CardLarge>

            <CardLarge title={<Step n={3}>Credentials</Step>}>
              <p className={`text-medium-regular ${styles.weak}`}>
                Stored encrypted and write-only. Nobody can read them back, including admins.
              </p>
              <div className={styles.row2}>
                <TextInput
                  label="Username *"
                  placeholder="Read-only user"
                  value={conn.username}
                  onChange={e => update({ username: e.target.value })}
                  error={err('username')}
                  autoComplete="off"
                  spellCheck={false}
                />
                <TextInput
                  label="Password *"
                  type="password"
                  placeholder="Password"
                  value={conn.password}
                  onChange={e => update({ password: e.target.value })}
                  error={err('password')}
                  autoComplete="new-password"
                  rightIcons={['lock']}
                />
              </div>
            </CardLarge>

            <div ref={schemasRef} tabIndex={-1} className={styles.schemaCard}>
              <CardLarge title={<Step n={4}>Which schemas can Hub 360 use?</Step>}>
                {passed ? (
                  <>
                    <p className={`text-medium-regular ${styles.weak}`}>
                      We found {schemasFound(conn).length}. Hub 360 only reads the ones you pick. You can change this later.
                    </p>
                    <SchemaPicker
                      found={schemasFound(conn)}
                      picked={conn.schemas}
                      onChange={schemas => {
                        // Not `update`: picking schemas doesn't undo the test
                        setConn(c => ({ ...c, schemas }));
                        setSchemaError(false);
                      }}
                      error={schemaError ? NO_SCHEMA : undefined}
                    />
                    {/* The header's Save connection again: it has scrolled away by the time the schemas are ticked */}
                    <div className={styles.saveRow}>
                      <Button variant="brand" size="medium" onClick={save}>
                        Save connection
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className={`text-medium-regular ${styles.weak}`}>
                    Test the connection first. The schemas it finds are listed here for you to pick from.
                  </p>
                )}
              </CardLarge>
            </div>
          </div>

          {/* ---------- Aside (11:1501) ---------- */}
          <div className={styles.aside}>
            <CardLarge
              title={
                <span className={styles.cardTitle}>
                  Connection test
                  {test.status === 'idle' ? (
                    <Tag variant="outline" size="small">
                      Not run
                    </Tag>
                  ) : (
                    <Badge shape="pill" color={statusBadge[test.status].color}>
                      {statusBadge[test.status].label}
                    </Badge>
                  )}
                </span>
              }
            >
              <CheckList test={test}>
                {failure && <Message type="error" title={failure.message} />}
                {test.checks.write.state === 'warning' && (
                  <Message
                    type="caution"
                    title="Reports will be read-only. Ask the database owner for write access if people need to edit Solarsoft data from Hub 360."
                  />
                )}
                {test.status === 'idle' && <p className={`text-small-regular ${styles.weak}`}>{valid ? 'Runs when you choose Test connection.' : 'Pick a database type and fill in the required fields (*) to test the connection.'}</p>}
              </CheckList>
            </CardLarge>

            <CardLarge title="Already connected">
              {/* New Query: choosing one here uses it instead of the new connection */}
              {fresh && <p className={`text-small-regular ${styles.weak}`}>Choose one to use it instead.</p>}
              <ul className={styles.sources}>
                {existingConnections.map(c => (
                  <li key={c.id}>
                    <button type="button" className={styles.source} onClick={() => openConnected(c)}>
                      <Icon name="data" size={20} />
                      <TwoLineCell className={styles.sourceText} title={c.name} description={connectionDetail(c)} />
                      <Badge shape="pill" color="green">
                        Healthy
                      </Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </CardLarge>
          </div>
        </div>
      </Page>
    </QbFrame>
  );
}

/** A numbered section title (Figma 11:1347), passed to CardLarge's title. */
function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <span className={styles.step}>
      <span className={`text-small-bold ${styles.stepN}`} aria-hidden>
        {n}
      </span>
      {children}
    </span>
  );
}
