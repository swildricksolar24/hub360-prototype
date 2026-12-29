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

export const engineName = (type: DbType | null) => (type === 'mysql' ? 'MySQL' : 'PostgreSQL');

export const encryptionOptions = [
  { value: 'tls-required', label: 'TLS · required' },
  { value: 'tls-preferred', label: 'TLS · preferred' },
  { value: 'none', label: 'None (not recommended)' },
  // The Data Sources dialog's default (Figma 47:3263)
  { value: 'dev', label: 'Dev encrypted' },
];

export const encryptionLabel = (value: string) => encryptionOptions.find(o => o.value === value)?.label ?? '—';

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

export const blankConnection: Connection = {
  type: null,
  name: '',
  host: '',
  port: '',
  database: '',
  encryption: '',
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

/** What's missing before a connection can be tested, by field */
export function connectionErrors(c: Connection) {
  return {
    type: !c.type ? 'Pick a database type' : undefined,
    name: !c.name.trim() ? 'Give the connection a name' : undefined,
    host: !c.host.trim() ? 'Enter the host' : undefined,
    port: !/^\d{2,5}$/.test(c.port.trim()) ? 'Enter a port number' : undefined,
    database: !c.database.trim() ? 'Enter the database name' : undefined,
    encryption: !c.encryption ? 'Choose an encryption setting' : undefined,
    username: !c.username.trim() ? 'Enter a username' : undefined,
    password: !c.password ? 'Enter the password' : undefined,
    schemas: c.schemas.length === 0 ? 'Pick at least one schema' : undefined,
  };
}
export type ConnectionField = keyof ReturnType<typeof connectionErrors>;

/* ---------- The test ---------- */

export type CheckKey = 'host' | 'signin' | 'schemas' | 'write';
export type CheckState = 'pending' | 'running' | 'passed' | 'warning' | 'failed';
export type CheckResult = { state: CheckState; detail?: string };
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

/** What the simulated server answers for each check. `unreachable` is the Helper's "Connection fails" switch. */
function runCheck(key: CheckKey, c: Connection, unreachable: boolean): CheckResult {
  switch (key) {
    case 'host':
      if (unreachable) return { state: 'failed', detail: 'Timed out after 30 s' };
      return /^[A-Za-z0-9.-]+$/.test(c.host.trim())
        ? { state: 'passed', detail: '42 ms' }
        : { state: 'failed', detail: 'Can’t reach host' };
    case 'signin':
      return c.password.length >= 8
        ? { state: 'passed', detail: c.username.trim() }
        : { state: 'failed', detail: 'Wrong username or password' };
    case 'schemas':
      return { state: 'passed', detail: `${c.schemas.length} of ${c.schemas.length}` };
    case 'write':
      return { state: 'warning', detail: 'Not granted · read only' };
  }
}

/** The first check that failed, if any */
export const failedCheck = (t: TestState) => checkOrder.find(k => t.checks[k].state === 'failed');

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
  const schemas = c.schemas.join(', ');
  if (state === 'running') return { host: `Calling ${where}`, signin: `Signing in as ${c.username.trim()}`, schemas: `Reading ${schemas}`, write: 'Checking permissions' }[key];
  if (state === 'passed') return { host: `${where} answered`, signin: `Signed in as ${c.username.trim()}`, schemas: `Read ${schemas}`, write: detail }[key];
  return undefined;
}

/**
 * The four checks, with a progress bar while the test runs. `tiles` is the dialog's look (Figma "Test Check": each
 * check on its own Overlay tile, a 24px icon on a gray square, the detail under its name and a result pill; `conn`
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
                {state === 'pending' && tiles ? (
                  <span className={styles.srOnly}>{checkIcon[state].label}</span>
                ) : (
                  <Icon name={checkIcon[state].name} size={20} color="currentColor" label={checkIcon[state].label} />
                )}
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
