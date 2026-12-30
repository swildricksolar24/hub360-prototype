import { useEffect, useMemo, useRef, useState } from 'react';
import { AppModal } from '../../../../components/AppModal';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Message } from '../../../../../components/Message/Message';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { PasswordField } from '../../../auth/PasswordField';
import { useFillIns } from '../prototype/store';
import { AdvancedFields, SchemaPicker } from './ConnectionFields';
import {
  blankConnection,
  CheckList,
  connectionErrors,
  dbTypes,
  failingSamples,
  NO_SCHEMA,
  pickedSchemas,
  portForType,
  reportingWarehouse,
  sampleConnection,
  schemasFound,
  testFailure,
  useConnectionTest,
  type Connection,
  type ConnectionField,
  type DbType,
} from './connectionTest';
import { newSourceId, sameDetails, type DataSource } from './sources';
import styles from './DataSources.module.css';

const typeOptions = dbTypes.map(t => ({ value: t.value, label: t.available ? t.name : `${t.name} (coming soon)`, disabled: !t.available }));

/** A new connection starts on PostgreSQL and its port, as Figma's dialog does (47:3263), with TLS required */
const newConnection: Connection = { ...blankConnection, type: 'postgres', port: '5432' };

export type AddConnectionModalProps = {
  /** The connection to edit or test again; null adds a new one */
  editing: DataSource | null;
  /** Runs the test as soon as the dialog opens (the page's Test again / Test connection) */
  autoTest?: boolean;
  onClose: () => void;
  /** The connection passed its test (`tested`) or was saved without one (`draft`); the page closes the dialog */
  onSaved: (source: DataSource, how: 'tested' | 'draft') => void;
  /** The connection being edited failed a test as it was saved; the dialog stays open on the error */
  onFailed: (source: DataSource) => void;
};

/**
 * Add database connection (Figma "Volt redesign · Data Sources" 47:3263, with its states "1 · Save and test: testing"
 * and "3 · Save and test: failed"), on the app's standard dialog. Simpler than Figma's form: it asks for the six
 * details only the user knows, keeps Port and TLS mode under Advanced, and asks for the schemas afterwards.
 *
 * Test connection is off until every required field is filled in. It runs the connection test (the same one as 02), and the checks take the form's place. A failure
 * returns to the form with an error message and the field at fault marked. A pass goes on to the schemas it found;
 * Save connection then hands the connection back as Healthy. Test again on a connection that has its schemas only
 * tests it. When a saved connection fails with the details it was saved with, the page hears of it (`onFailed`), so
 * the list doesn't go on calling it Healthy. Save as draft needs only a name.
 */
export function AddConnectionModal({ editing, autoTest = false, onClose, onSaved, onFailed }: AddConnectionModalProps) {
  const [conn, setConn] = useState<Connection>(() => (editing ? { ...editing } : newConnection));
  const { test, start, reset, later } = useConnectionTest();
  const [showErrors, setShowErrors] = useState(false);
  const [draftError, setDraftError] = useState(false);
  /** The second step: the test passed, now pick the schemas */
  const [picking, setPicking] = useState(false);
  const [schemaError, setSchemaError] = useState(false);
  const pickingTitle = useRef<HTMLHeadingElement>(null);
  // The finished checks stay up for a moment before the next step
  const running = test.status === 'running' || (test.status === 'passed' && !picking);
  const failure = testFailure(test);

  const errors = connectionErrors(conn);
  const valid = Object.values(errors).every(e => !e);
  const err = (key: ConnectionField) => (failure?.field === key ? failure.fieldError : showErrors ? errors[key] : undefined);
  /** The saved connection, if the form still has its details */
  const unchanged = editing && sameDetails(conn, editing) ? editing : null;

  const update = (patch: Partial<Connection>) => {
    setConn(c => ({ ...c, ...patch }));
    if (patch.name) setDraftError(false);
    if (test.status !== 'idle') reset();
  };

  const asSource = (status: DataSource['status']): DataSource => ({
    ...conn,
    name: conn.name.trim(),
    id: editing?.id ?? newSourceId(conn.name),
    status,
    lastTested: status === 'healthy' ? 'just now' : undefined,
    failure: status === 'healthy' ? undefined : (failure?.message ?? unchanged?.failure),
  });

  /** `only`: the page's Test again, which has nothing to ask when the connection has its schemas */
  const runTest = (only = false) => {
    if (running) return;
    if (!valid) {
      setShowErrors(true);
      return;
    }
    start(conn, result => {
      if (result.status !== 'passed') {
        // A draft stays a draft; anything else was active and no longer connects
        if (unchanged) onFailed({ ...unchanged, status: unchanged.status === 'draft' ? 'draft' : 'failed', failure: testFailure(result)?.message });
        return;
      }
      const schemas = pickedSchemas(conn);
      later(() => {
        if (only && schemas.length) {
          onSaved({ ...asSource('healthy'), schemas }, 'tested');
          return;
        }
        setConn(c => ({ ...c, schemas }));
        setSchemaError(false);
        setPicking(true);
      }, 600);
    });
  };

  const save = () => {
    if (!conn.schemas.length) setSchemaError(true);
    else onSaved(asSource('healthy'), 'tested');
  };

  const back = () => {
    setPicking(false);
    reset();
  };

  // The step replaces what had the focus, so it moves to the new heading
  useEffect(() => {
    if (picking) pickingTitle.current?.focus();
  }, [picking]);

  const saveDraft = () => {
    if (!conn.name.trim()) {
      setDraftError(true);
      document.getElementById('ds-name')?.focus();
      return;
    }
    onSaved(asSource('draft'), 'draft');
  };

  // Test again / Test connection: start straight away (a draft missing details shows what's missing instead)
  useEffect(() => {
    if (autoTest) runTest(true);
    // Only when the dialog opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fillIns = useMemo(() => {
    const fill = (label: string, sample: Connection) => ({
      label,
      apply: () => {
        reset();
        setPicking(false);
        setConn(sample);
        setShowErrors(false);
        setDraftError(false);
      },
    });
    return [
      fill('Sample connection (Reporting warehouse)', reportingWarehouse),
      fill('Sample connection (Solarsoft dev)', sampleConnection),
      ...failingSamples(reportingWarehouse).map(s => fill(s.label, s.conn)),
    ];
  }, [reset]);
  useFillIns('ds-dialog', fillIns);

  const title = editing ? 'Edit database connection' : 'Add database connection';

  if (picking) {
    const found = schemasFound(conn);
    return (
      <AppModal
        open
        onClose={onClose}
        title={title}
        description={`Connected to ${conn.name.trim()}. One last step.`}
        scrollable
        startAction={{ label: 'Back', onClick: back }}
        primaryAction={{ label: 'Save connection', onClick: save }}
      >
        <div className={styles.dialogBody}>
          <div className={styles.group}>
            <div className={styles.stepIntro}>
              <h3 ref={pickingTitle} tabIndex={-1} className={`text-medium-bold ${styles.groupTitle}`}>
                Which schemas can Hub 360 use?
              </h3>
              <p className={`text-medium-regular ${styles.weak}`}>
                We found {found.length}. Hub 360 only reads the ones you pick. You can change this later.
              </p>
            </div>
            <SchemaPicker
              found={found}
              picked={conn.schemas}
              onChange={schemas => {
                setConn(c => ({ ...c, schemas }));
                setSchemaError(false);
              }}
              error={schemaError ? NO_SCHEMA : undefined}
            />
          </div>
        </div>
      </AppModal>
    );
  }

  return (
    <AppModal
      open
      onClose={onClose}
      title={title}
      description={running ? 'Testing the connection. This takes a few seconds.' : 'Credentials are write-only and encrypted before they are stored.'}
      scrollable
      startAction={running ? undefined : { label: 'Save as draft', onClick: saveDraft }}
      primaryAction={{ label: running ? 'Testing…' : 'Test connection', onClick: () => runTest(), disabled: running || !valid }}
    >
      {running ? (
        <div className={styles.dialogBody}>
          <p className={`text-medium-regular ${styles.weak}`}>
            Checking {conn.name.trim()} at {conn.host.trim()}:{conn.port.trim()}
          </p>
          <CheckList test={test} tiles conn={conn} />
        </div>
      ) : (
        <div className={styles.dialogBody}>
          {failure && <Message type="error" title="Connection test failed" body={failure.message} />}

          <div className={styles.group}>
            <h3 className={`text-medium-bold ${styles.groupTitle}`}>Connection</h3>
            <div className={styles.fields}>
              <TextInput
                id="ds-name"
                label="Connection name *"
                placeholder="e.g. Reporting warehouse"
                value={conn.name}
                onChange={e => update({ name: e.target.value })}
                error={draftError ? 'Give the connection a name to save a draft' : err('name')}
              />
              <Dropdown
                label="Database type *"
                placeholder="Choose a database…"
                options={typeOptions}
                value={conn.type}
                onChange={v => update({ type: v as DbType, port: portForType(v as DbType, conn) })}
                error={err('type')}
              />
              <TextInput
                label="Host *"
                placeholder="db.example.com"
                value={conn.host}
                onChange={e => update({ host: e.target.value })}
                error={err('host')}
                autoComplete="off"
                spellCheck={false}
              />
              <TextInput
                label="Database name *"
                placeholder="e.g. analytics"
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
          </div>

          <div className={styles.group}>
            <h3 className={`text-medium-bold ${styles.groupTitle}`}>Sign-in</h3>
            <div className={styles.fields}>
              <TextInput
                label="Username *"
                placeholder="e.g. report_reader"
                value={conn.username}
                onChange={e => update({ username: e.target.value })}
                error={err('username')}
                autoComplete="off"
                spellCheck={false}
              />
              <PasswordField
                label="Password *"
                placeholder="Password"
                value={conn.password}
                onChange={e => update({ password: e.target.value })}
                error={err('password')}
                autoComplete="new-password"
              />
            </div>
          </div>
        </div>
      )}
    </AppModal>
  );
}
