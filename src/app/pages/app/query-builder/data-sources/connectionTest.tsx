import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge, type BadgeColor } from '../../../../../components/Badge/Badge';
import { Icon } from '../../../../../components/Icon/Icon';
import { Progress } from '../../../../../components/Progress/Progress';
import { useHelperFlag } from '../../../../shell/helperFlags';
import { CONNECTION_FAILS } from '../prototype/run';
import styles from './ConnectionTest.module.css';

/*
 * A database connection's details and the simulated connection test, shared by Connect a database (02, Figma DB
 * 11:1191) and the Data Sources page's Add database connection dialog (Figma "Volt redesign · Data Sources", 38:3456).
 */

/* ---------- The connection ---------- */

export type DbType = 'postgres' | 'mysql';

export const dbTypes: { value: string; name: string; available: boolean; port?: string }[] = [
  { value: 'postgres', name: 'PostgreSQL', available: true, port: '5432' },
  { value: 'mysql', name: 'MySQL', available: true, port: '3306' },
  { value: 'mariadb', name: 'MariaDB', available: false },
  { value: 'oracle', name: 'Oracle', available: false },
  { value: 'sqlserver', name: 'SQL Server', available: false },
];

/**
 * The port after the database type changes: the new type's standard one, unless the user typed their own (a port that
 * isn't the old type's standard one)
 */
export const portForType = (type: DbType, c: Pick<Connection, 'type' | 'port'>) => {
  const standard = (t: DbType | null) => dbTypes.find(d => d.value === t)?.port ?? '';
  return !c.port || c.port === standard(c.type) ? standard(type) : c.port;
};

export const engineName = (type: DbType | null) => (type === 'mysql' ? 'MySQL' : 'PostgreSQL');

export const encryptionOptions = [
  { value: 'tls-required', label: 'TLS · required' },
  { value: 'tls-preferred', label: 'TLS · preferred' },
  { value: 'none', label: 'None (not recommended)' },
  // Figma's Data Sources dialog (47:3263) starts on this one; the forms start on TLS required
  { value: 'dev', label: 'Dev encrypted' },
];

export const encryptionLabel = (value: string) => encryptionOptions.find(o => o.value === value)?.label ?? '—';

/** The setting in a few words, for the closed Advanced section ("Port 5432, TLS required") */
export const encryptionSummary = (value: string) =>
  ({ 'tls-required': 'TLS required', 'tls-preferred': 'TLS preferred', none: 'no encryption', dev: 'dev encrypted' })[value] ?? 'encryption not set';

export type SchemaChoice = { name: string; tables: number };

/** The schemas the sample database offers, with their table counts (Figma 02's schema tiles) */
export const schemaChoices = [
  { name: 'orders_mgmt', tables: 25 },
  { name: 'sales_mgmt', tables: 18 },
  { name: 'user_mgmt', tables: 9 },
  { name: 'proposals', tables: 22 },
  { name: 'inventory', tables: 31 },
  { name: 'reports', tables: 14 },
];

/** The Data Sources frames' sample schema (Figma "Volt redesign · Data Sources": reporting, 12 tables) */
export const reportingSchema = { name: 'reporting', tables: 12 };

/** What the test finds in a database: the sample schemas, plus `reporting` in the frames' analytics database */
export const schemasFound = (c: Pick<Connection, 'database'>): SchemaChoice[] =>
  c.database.trim() === reportingWarehouse.database ? [reportingSchema, ...schemaChoices] : schemaChoices;

/** The schemas already picked that the database really has (the details may have changed since they were picked) */
export const pickedSchemas = (c: Connection) => c.schemas.filter(name => schemasFound(c).some(s => s.name === name));

export const tablesIn = (schema: string) => [reportingSchema, ...schemaChoices].find(s => s.name === schema)?.tables ?? 0;

export type Connection = {
  type: DbType | null;
  name: string;
  host: string;
  port: string;
  database: string;
  encryption: string;
  username: string;
  password: string;
  schemas: string[];
};

/** An empty form. Encryption starts on the safest setting; the port follows the database type (`portForType`). */
export const blankConnection: Connection = {
  type: null,
  name: '',
  host: '',
  port: '',
  database: '',
  encryption: 'tls-required',
  username: '',
  password: '',
  schemas: [],
};

/** Figma sample values. The password is a made-up prototype value (12 characters, like the 12 dots in the design). */
export const sampleConnection: Connection = {
  type: 'postgres',
  name: 'Solarsoft (dev)',
  host: '10.0.0.12',
  port: '5432',
  database: 'solarsoft_dev',
  encryption: 'tls-required',
  username: 'reporting_user',
  password: 'proto-dev-01',
  schemas: ['orders_mgmt', 'sales_mgmt', 'user_mgmt'],
};

/** The Data Sources frames' sample connection (Figma 52:2772 and 52:2916). The password is a made-up prototype value, 10 characters like the design's 10 dots. */
export const reportingWarehouse: Connection = {
  type: 'postgres',
  name: 'Reporting warehouse',
  host: 'db.example.com',
  port: '5432',
  database: 'analytics',
  encryption: 'dev',
  username: 'report_reader',
  password: 'proto-rw-1',
  schemas: ['reporting'],
};

/**
 * A bad connection, for the Helper: its server can't do TLS, which the connection asks for. It fails every test until
 * TLS mode is changed to preferred or none. The password is a made-up prototype value.
 */
export const legacyConnection: Connection = {
  type: 'mysql',
  name: 'Legacy ERP',
  host: 'legacy-db.example.com',
  port: '3306',
  database: 'erp',
  encryption: 'tls-required',
  username: 'erp_reader',
  password: 'proto-erp-01',
  schemas: ['orders_mgmt', 'inventory'],
};

/** Databases the simulated servers don't have (the "wrong database name" sample) */
const missingDatabases = [reportingWarehouse, sampleConnection].map(c => `${c.database}_old`);

/** The Helper's fill-ins that fail their test, one per reason (an unreachable host is its Connection fails switch) */
export const failingSamples = (base: Connection): { label: string; conn: Connection }[] => [
  { label: 'Sample connection with a wrong password', conn: { ...base, password: 'oops' } },
  { label: 'Sample connection with a wrong database name', conn: { ...base, database: `${base.database}_old` } },
  { label: 'Sample connection to a server without TLS', conn: legacyConnection },
];

/** What's missing before a connection can be tested, by field. Schemas aren't: they're picked once the test has found them. */
export function connectionErrors(c: Connection) {
  return {
    type: !c.type ? 'Pick a database type' : undefined,
    name: !c.name.trim() ? 'Give the connection a name' : undefined,
    host: !c.host.trim() ? 'Enter the host' : undefined,
    // With no database type yet, that's what's missing: picking one fills in the port
    port: c.type && !/^\d{2,5}$/.test(c.port.trim()) ? 'Enter a port number' : undefined,
    database: !c.database.trim() ? 'Enter the database name' : undefined,
    encryption: !c.encryption ? 'Choose an encryption setting' : undefined,
    username: !c.username.trim() ? 'Enter a username' : undefined,
    password: !c.password ? 'Enter the password' : undefined,
  };
}
export type ConnectionField = keyof ReturnType<typeof connectionErrors>;

export const NO_SCHEMA = 'Pick at least one schema';

/* ---------- The test ---------- */

export type CheckKey = 'host' | 'signin' | 'schemas' | 'write';
export type CheckState = 'pending' | 'running' | 'passed' | 'warning' | 'failed';
/** Why a check failed: a sentence saying what to do, and the field at fault with its own short message */
export type Failure = { message: string; field: ConnectionField; fieldError: string };
export type CheckResult = { state: CheckState; detail?: string; failure?: Failure };
export type TestStatus = 'idle' | 'running' | 'passed' | 'failed';
export type TestState = { status: TestStatus; checks: Record<CheckKey, CheckResult> };

export const checkLabels: Record<CheckKey, string> = {
  host: 'Host reachable',
  signin: 'Signed in',
  schemas: 'Schemas readable',
  write: 'Write access',
};
export const checkOrder: CheckKey[] = ['host', 'signin', 'schemas', 'write'];

export const idleTest: TestState = {
  status: 'idle',
  checks: { host: { state: 'pending' }, signin: { state: 'pending' }, schemas: { state: 'pending' }, write: { state: 'pending' } },
};

const failed = (detail: string, failure: Failure): CheckResult => ({ state: 'failed', detail, failure });

/** What the simulated server answers for each check. `unreachable` is the Helper's "Connection fails" switch. */
export function runCheck(key: CheckKey, c: Connection, unreachable: boolean): CheckResult {
  switch (key) {
    case 'host':
      if (unreachable) {
        return failed('Timed out after 30 s', {
          message: 'The host didn’t answer within 30 seconds. Check the host and port.',
          field: 'host',
          fieldError: 'This host didn’t answer',
        });
      }
      return /^[A-Za-z0-9.-]+$/.test(c.host.trim())
        ? { state: 'passed', detail: '42 ms' }
        : failed('Can’t reach host', {
            message: 'We couldn’t reach the host. Check the host and port.',
            field: 'host',
            fieldError: 'Can’t reach this host',
          });
    case 'signin':
      // A server without TLS turns an encrypted connection away before it looks at the password
      if (c.host.trim().toLowerCase() === legacyConnection.host && !['tls-preferred', 'none'].includes(c.encryption)) {
        return failed('No TLS on this server', {
          message: 'This server doesn’t support TLS. Change the TLS mode under Advanced, or ask the database owner to turn TLS on.',
          field: 'encryption',
          fieldError: 'This server doesn’t support TLS',
        });
      }
      return c.password.length >= 8
        ? { state: 'passed', detail: c.username.trim() }
        : failed('Wrong username or password', {
            message: 'The database didn’t accept the sign-in. Check the username and password.',
            field: 'password',
            fieldError: 'The password was rejected',
          });
    case 'schemas':
      if (missingDatabases.includes(c.database.trim())) {
        return failed('Database not found', {
          message: `There’s no database named “${c.database.trim()}” on this server. Check the database name.`,
          field: 'database',
          fieldError: 'No database with this name',
        });
      }
      return { state: 'passed', detail: `${schemasFound(c).length} found` };
    case 'write':
      return { state: 'warning', detail: 'Not granted · read only' };
  }
}

/** Why the test failed, if it did */
export const testFailure = (t: TestState) =>
  t.status === 'failed' ? checkOrder.map(k => t.checks[k].failure).find(f => f !== undefined) : undefined;

/** Checks finished so far (for the progress bar) */
export const doneChecks = (t: TestState) => checkOrder.filter(k => !['pending', 'running'].includes(t.checks[k].state)).length;

const STEP_MS = 650;

/**
 * Runs the simulated connection test, one check every 650 ms, stopping at the first failure. `start` calls `onEnd`
 * with the result; `later` schedules a step that a new test, `stop` or unmounting cancels (e.g. a move to the next page).
 */
export function useConnectionTest() {
  const unreachable = useHelperFlag(CONNECTION_FAILS);
  const [test, setTest] = useState<TestState>(idleTest);
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => {
    timers.current.forEach(t => window.clearTimeout(t));
    timers.current = [];
  }, []);
  useEffect(() => stop, [stop]);

  const reset = useCallback(() => {
    stop();
    setTest(idleTest);
  }, [stop]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const start = useCallback(
    (conn: Connection, onEnd: (result: TestState) => void) => {
      stop();
      const checks = { ...idleTest.checks };
      setTest({ status: 'running', checks: { ...checks, host: { state: 'running' } } });
      let failed = false;
      checkOrder.forEach((key, i) => {
        later(() => {
          if (failed) return;
          const result = runCheck(key, conn, unreachable);
          checks[key] = result;
          failed = result.state === 'failed';
          const next = checkOrder[i + 1];
          if (failed || !next) {
            const end: TestState = { status: failed ? 'failed' : 'passed', checks: { ...checks } };
            setTest(end);
            onEnd(end);
          } else {
            setTest({ status: 'running', checks: { ...checks, [next]: { state: 'running' } } });
          }
        }, STEP_MS * (i + 1));
      });
    },
    [stop, later, unreachable],
  );

  return { test, start, stop, reset, later };
}

/* ---------- The checks list ---------- */

/** Volt Icon and accessible name for each check state */
const checkIcon: Record<CheckState, { name: string; label: string }> = {
  pending: { name: 'none', label: 'Not run' },
  running: { name: 'progress-activity', label: 'Checking' },
  passed: { name: 'success', label: 'Passed' },
  warning: { name: 'caution', label: 'Warning' },
  failed: { name: 'error', label: 'Failed' },
};

/** The result pill on a tile (Figma "Test Check": Passed green, Checking blue, Not run black, Failed red) */
const checkPill: Record<CheckState, { color: BadgeColor; label: string }> = {
  pending: { color: 'black', label: 'Not run' },
  running: { color: 'blue', label: 'Checking' },
  passed: { color: 'green', label: 'Passed' },
  warning: { color: 'amber', label: 'Read only' },
  failed: { color: 'red', label: 'Failed' },
};

/** A tile's line under the check's name, as in the Figma testing frame (52:2633): what was checked, for this connection */
function tileDetail(key: CheckKey, { state, detail }: CheckResult, c: Connection | undefined) {
  if (!c || state === 'failed' || state === 'warning') return detail;
  const where = `${c.host.trim()}:${c.port.trim()}`;
  if (state === 'running') return { host: `Calling ${where}`, signin: `Signing in as ${c.username.trim()}`, schemas: 'Looking for schemas', write: 'Checking permissions' }[key];
  if (state === 'passed') return { host: `${where} answered`, signin: `Signed in as ${c.username.trim()}`, schemas: `Found ${schemasFound(c).length} schemas`, write: detail }[key];
  return undefined;
}

/**
 * The four checks, with a progress bar while the test runs. `tiles` is the dialog's look (Figma "Test Check": each
 * check on its own Overlay tile, its icon without Figma's gray square, the detail under its name and a result pill; `conn`
 * words the details as Figma does); without it, 02's compact list (the detail at the end of the row).
 */
export function CheckList({
  test,
  tiles = false,
  conn,
  children,
}: {
  test: TestState;
  tiles?: boolean;
  conn?: Connection;
  children?: ReactNode;
}) {
  return (
    <div aria-live="polite" className={styles.checks}>
      {test.status === 'running' && <Progress value={doneChecks(test)} max={checkOrder.length} label="Connection test progress" width="100%" />}
      <ul className={styles.checkList} data-tiles={tiles || undefined}>
        {checkOrder.map(key => {
          const { state } = test.checks[key];
          const detail = tiles ? tileDetail(key, test.checks[key], conn) : test.checks[key].detail;
          return (
            <li key={key} className={styles.check} data-state={state}>
              <span className={styles.checkIcon}>
                <Icon name={checkIcon[state].name} size={20} color="currentColor" label={checkIcon[state].label} />
              </span>
              {tiles ? (
                <>
                  <span className={styles.checkText}>
                    <span className={`text-medium-semi-bold ${styles.strong}`}>{checkLabels[key]}</span>
                    {detail && <span className={`text-small-regular ${styles.checkDetail}`}>{detail}</span>}
                  </span>
                  <Badge shape="pill" color={checkPill[state].color}>
                    {checkPill[state].label}
                  </Badge>
                </>
              ) : (
                <>
                  <span className={`text-medium-regular ${styles.strong} ${styles.checkLabel}`}>{checkLabels[key]}</span>
                  {detail && <span className={`text-small-regular ${styles.checkDetail}`}>{detail}</span>}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {children}
    </div>
  );
}
