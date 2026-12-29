import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { QbFrame } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import { useChooseSource, useOwnConnection, useRun } from '../prototype/run';
import { connectionDetail, existingConnections } from '../data/connections';
import {
  blankConnection as blank,
  CheckList,
  connectionErrors,
  dbTypes,
  encryptionOptions,
  sampleConnection as sample,
  schemaChoices as schemas,
  useConnectionTest,
  type Connection,
  type DbType,
  type TestStatus,
} from '../data-sources/connectionTest';
import { useFillIns, useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { Badge, type BadgeColor } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { CardLarge } from '../../../../../components/Cards/Cards';
import { Checkbox } from '../../../../../components/Checkbox/Checkbox';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Icon } from '../../../../../components/Icon/Icon';
import { Message } from '../../../../../components/Message/Message';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { RadioButton } from '../../../../../components/RadioButton/RadioButton';
import { Tag } from '../../../../../components/Tag/Tag';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import styles from './02-connect-a-database.module.css';

/*
 * Figma DB 11:1285. The connection's fields, sample values and the simulated test are shared with the Data Sources
 * page's Add database connection dialog (data-sources/connectionTest.tsx).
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
  const choose = useChooseSource();
  const own = useOwnConnection();
  const [conn, setConn] = useFlowState<Connection>('02.connection', blank);
  const { test, start, stop: stopTest, reset: resetTest, later } = useConnectionTest();
  const [showErrors, setShowErrors] = useState(false);
  const [draftError, setDraftError] = useState(false);

  const update = (patch: Partial<Connection>) => {
    setConn(c => ({ ...c, ...patch }));
    if (patch.name) setDraftError(false);
    if (test.status !== 'idle') resetTest();
  };

  const errors = connectionErrors(conn);
  const err = (key: keyof typeof errors) => (showErrors ? errors[key] : undefined);
  const valid = Object.values(errors).every(e => !e);

  const testAndSave = () => {
    if (test.status === 'running') return;
    if (!valid) {
      setShowErrors(true);
      showToast('Fill in the highlighted fields to test the connection', { type: 'caution' });
      return;
    }
    const snapshot = conn;
    start(snapshot, result => {
      if (result.status === 'failed') {
        showToast('Connection test failed', { type: 'error', body: 'Check the details and try again.' });
      } else {
        showToast(`Connected to ${snapshot.name.trim()}`, { body: 'Pick a table to model next.' });
        choose(null);
        later(() => navigate(to('03')), 1200);
      }
    });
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
    setShowErrors(false);
    setDraftError(false);
    showToast('New connection discarded', { type: 'info' });
    // New Query: back to the choice of a new or an existing database
    if (fresh) navigate(to('00'));
  };

  /** "Already connected": the walkthrough opens Solartopps (Test)'s page; New Query reads from the one picked */
  const openConnected = (c: (typeof existingConnections)[number]) => {
    if (fresh && c.sample) {
      stopTest();
      choose(c.id);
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
      {
        label: 'Sample connection with a wrong password',
        apply: () => {
          resetTest();
          setConn({ ...sample, password: 'oops' });
          setDraftError(false);
        },
      },
    ],
    [setConn, resetTest],
  );
  useFillIns('02', fillIns);

  const running = test.status === 'running';
  const portPlaceholder = dbTypes.find(t => t.value === conn.type)?.port ?? 'Port';
  const pickType = (value: string) => update({ type: value as DbType });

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
              <Button variant="brand" size="medium" onClick={testAndSave} disabled={running}>
                {running ? 'Testing…' : 'Test & save'}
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
                    className={styles.tile}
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
                      error={!!err('type')}
                      onChange={() => pickType(t.value)}
                    />
                  </div>
                ))}
              </div>
              {err('type') && <p className={`text-small-regular ${styles.error}`}>{err('type')}</p>}
            </CardLarge>

            <CardLarge title={<Step n={2}>Connection</Step>}>
              <div className={styles.row3}>
                <TextInput
                  id="s02-name"
                  label="Name"
                  placeholder="e.g. Sales database"
                  value={conn.name}
                  onChange={e => update({ name: e.target.value })}
                  error={draftError ? 'Give the connection a name to save a draft' : err('name')}
                />
                <TextInput
                  label="Host"
                  placeholder="Hostname or IP address"
                  value={conn.host}
                  onChange={e => update({ host: e.target.value })}
                  error={err('host')}
                  autoComplete="off"
                  spellCheck={false}
                />
                <TextInput
                  label="Port"
                  placeholder={portPlaceholder}
                  inputMode="numeric"
                  value={conn.port}
                  onChange={e => update({ port: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                  error={err('port')}
                />
              </div>
              <div className={styles.row2}>
                <TextInput
                  label="Database"
                  placeholder="Database name"
                  value={conn.database}
                  onChange={e => update({ database: e.target.value })}
                  error={err('database')}
                  spellCheck={false}
                />
                <Dropdown
                  label="Encryption"
                  placeholder="Choose encryption…"
                  options={encryptionOptions}
                  value={conn.encryption || null}
                  onChange={v => update({ encryption: v as string })}
                  error={err('encryption')}
                />
              </div>
            </CardLarge>

            <CardLarge title={<Step n={3}>Credentials</Step>}>
              <p className={`text-medium-regular ${styles.weak}`}>
                Stored encrypted and write-only. Nobody can read them back, including admins.
              </p>
              <div className={styles.row2}>
                <TextInput
                  label="Username"
                  placeholder="Read-only user"
                  value={conn.username}
                  onChange={e => update({ username: e.target.value })}
                  error={err('username')}
                  autoComplete="off"
                  spellCheck={false}
                />
                <TextInput
                  label="Password"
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

            <CardLarge title={<Step n={4}>Which schemas can Hub 360 see?</Step>}>
              <p className={`text-medium-regular ${styles.weak}`}>Only the schemas you pick are visible. You can change this later.</p>
              <div className={styles.schemas} role="group" aria-label="Schemas">
                {schemas.map(s => {
                  const checked = conn.schemas.includes(s.name);
                  return (
                    <div key={s.name} className={styles.tile} data-checked={checked || undefined}>
                      <Checkbox
                        size="small"
                        checked={checked}
                        error={!!err('schemas')}
                        onChange={e =>
                          update({
                            schemas: e.target.checked
                              ? schemas.map(x => x.name).filter(n => n === s.name || conn.schemas.includes(n))
                              : conn.schemas.filter(n => n !== s.name),
                          })
                        }
                        label={
                          <span className={styles.schemaLabel}>
                            <span className={`text-medium-semi-bold ${styles.strong}`}>{s.name}</span>
                            <span className="text-small-regular">{s.tables} tables</span>
                          </span>
                        }
                      />
                    </div>
                  );
                })}
              </div>
              {err('schemas') && <p className={`text-small-regular ${styles.error}`}>{err('schemas')}</p>}
            </CardLarge>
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
                {test.checks.write.state === 'warning' && (
                  <Message
                    type="caution"
                    title="Reports will be read-only. Ask the database owner for write access if people need to edit Solarsoft data from Hub 360."
                  />
                )}
                {test.status === 'idle' && <p className={`text-small-regular ${styles.weak}`}>Runs when you choose Test &amp; save.</p>}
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
