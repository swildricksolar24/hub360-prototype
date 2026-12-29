import { useEffect, useMemo, useState } from 'react';
import { AppModal } from '../../../../components/AppModal';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Message } from '../../../../../components/Message/Message';
import { NumericInput } from '../../../../../components/NumericInput/NumericInput';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { PasswordField } from '../../../auth/PasswordField';
import { useFillIns } from '../prototype/store';
import {
  blankConnection,
  checkLabels,
  CheckList,
  connectionErrors,
  dbTypes,
  encryptionOptions,
  failedCheck,
  reportingSchema,
  reportingWarehouse,
  sampleConnection,
  schemaChoices,
  useConnectionTest,
  type Connection,
  type ConnectionField,
  type DbType,
} from './connectionTest';
import { newSourceId, type DataSource } from './sources';
import styles from './DataSources.module.css';

const typeOptions = dbTypes.map(t => ({ value: t.value, label: t.available ? t.name : `${t.name} (coming soon)`, disabled: !t.available }));
const schemaOptions = [reportingSchema, ...schemaChoices].map(s => ({ value: s.name, label: `${s.name} · ${s.tables} tables` }));

/** A new connection starts as Figma's dialog does (47:3263): PostgreSQL on port 5432, Dev encrypted */
const newConnection: Connection = { ...blankConnection, type: 'postgres', port: '5432', encryption: 'dev' };

/** What a failed check says on its field (Figma "3 · Save and test: failed": the Password field in its error state) */
const fieldFor = { host: 'host', signin: 'password' } as const;
const fieldError = (key: 'host' | 'signin', detail?: string) => (key === 'signin' ? 'The password was rejected' : (detail ?? 'Can’t reach host'));

export type AddConnectionModalProps = {
  /** The connection to edit or test again; null adds a new one */
  editing: DataSource | null;
  /** Runs the test as soon as the dialog opens (the page's Test again / Test connection) */
  autoTest?: boolean;
  onClose: () => void;
  /** The connection passed its test (`tested`) or was saved without one (`draft`); the page closes the dialog */
  onSaved: (source: DataSource, how: 'tested' | 'draft') => void;
};

/**
 * Add database connection (Figma "Volt redesign · Data Sources" 47:3263, with its states "1 · Save and test: testing"
 * and "3 · Save and test: failed"), on the app's standard dialog. Save and test runs the connection test (the same
 * one as 02): while it runs the form gives way to the checks; a pass hands the connection back as Healthy, a failure
 * returns to the form with an error message and the field at fault marked. Save as draft needs only a name.
 */
export function AddConnectionModal({ editing, autoTest = false, onClose, onSaved }: AddConnectionModalProps) {
  const [conn, setConn] = useState<Connection>(() => (editing ? { ...editing } : newConnection));
  const { test, start, reset, later } = useConnectionTest();
  const [showErrors, setShowErrors] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const running = test.status === 'running';
  const failed = test.status === 'failed' ? failedCheck(test) : undefined;

  const errors = connectionErrors(conn);
  const valid = Object.values(errors).every(e => !e);
  const err = (key: ConnectionField): string | undefined => {
    if (failed && failed in fieldFor && fieldFor[failed as keyof typeof fieldFor] === key) {
      return fieldError(failed as 'host' | 'signin', test.checks[failed].detail);
    }
    return showErrors ? errors[key] : undefined;
  };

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
  });

  const saveAndTest = () => {
    if (running) return;
    if (!valid) {
      setShowErrors(true);
      return;
    }
    start(conn, result => {
      // A moment on the finished checks, then the dialog closes (Figma "2 · Save and test: passed")
      if (result.status === 'passed') later(() => onSaved(asSource('healthy'), 'tested'), 600);
    });
  };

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
    if (autoTest) saveAndTest();
    // Only when the dialog opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fillIns = useMemo(
    () => [
      {
        label: 'Sample connection (Reporting warehouse)',
        apply: () => {
          reset();
          setConn(reportingWarehouse);
          setShowErrors(false);
          setDraftError(false);
        },
      },
      {
        label: 'Sample connection (Solarsoft dev)',
        apply: () => {
          reset();
          setConn(sampleConnection);
          setShowErrors(false);
          setDraftError(false);
        },
      },
      {
        label: 'Sample connection with a wrong password',
        apply: () => {
          reset();
          setConn({ ...reportingWarehouse, password: 'oops' });
          setShowErrors(false);
          setDraftError(false);
        },
      },
    ],
    [reset],
  );
  useFillIns('ds-dialog', fillIns);

  const portPlaceholder = dbTypes.find(t => t.value === conn.type)?.port ?? 'Port';

  return (
    <AppModal
      open
      onClose={onClose}
      title={editing ? 'Edit database connection' : 'Add database connection'}
      description={running ? 'Testing the connection. This takes a few seconds.' : 'Credentials are write-only and encrypted before they are stored.'}
      scrollable
      startAction={running ? undefined : { label: 'Save as draft', onClick: saveDraft }}
      primaryAction={{ label: running ? 'Testing…' : 'Save and test', onClick: saveAndTest, disabled: running }}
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
          {failed && (
            <Message
              type="error"
              title="Connection test failed"
              body={`${checkLabels[failed]}: ${failed === 'signin' ? 'the password was rejected' : (test.checks[failed].detail ?? '').toLowerCase()}. Check the details and try again.`}
            />
          )}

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
                onChange={v => update({ type: v as DbType, port: conn.port || (dbTypes.find(t => t.value === v)?.port ?? '') })}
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
              <NumericInput
                label="Port *"
                placeholder={portPlaceholder}
                min={1}
                max={65535}
                value={conn.port ? Number(conn.port) : null}
                onValueChange={v => update({ port: v === null ? '' : String(v) })}
                decrementLabel="Port down"
                incrementLabel="Port up"
                error={err('port')}
              />
              <TextInput
                label="Database name *"
                placeholder="e.g. analytics"
                value={conn.database}
                onChange={e => update({ database: e.target.value })}
                error={err('database')}
                spellCheck={false}
              />
              <Dropdown
                label="TLS mode *"
                placeholder="Choose encryption…"
                options={encryptionOptions}
                value={conn.encryption || null}
                onChange={v => update({ encryption: v as string })}
                error={err('encryption')}
              />
            </div>
          </div>

          <div className={styles.group}>
            <h3 className={`text-medium-bold ${styles.groupTitle}`}>Sign-in and access</h3>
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
              <Dropdown
                label="Allowed schemas *"
                placeholder="Choose schemas…"
                multiple
                options={schemaOptions}
                value={conn.schemas}
                onChange={v => update({ schemas: v as string[] })}
                renderValue={conn.schemas.length ? picked => picked.map(o => o.value).join(', ') : undefined}
                error={err('schemas')}
              />
            </div>
          </div>

          {!failed && (
            <Message
              type="info"
              title="Save and test checks the connection"
              body="It confirms Hub 360 can connect and read the schemas. Saving as a draft does not turn the source on."
            />
          )}
        </div>
      )}
    </AppModal>
  );
}
