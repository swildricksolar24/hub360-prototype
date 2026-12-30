import { Fragment, Suspense, useLayoutEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/Button/Button';
import { HelperToggle, PrototypeHelper } from '../../../shell/PrototypeHelper';
import { NEW_TAB_STATE } from '../../../shell/navigation';
import { DataSourceShortcuts, NewQueryDatabaseShortcuts } from './data-sources/DatabaseShortcuts';
import { DATA_SOURCES_PATH, flow, NEW_QUERY_PATH, newQueryFlow, newQueryStepAt } from './flow';
import { useShowSampleScreens } from './frame/NeedsDatabase';
import { QueryGuide, switchesAt } from './guide/QueryGuide';
import { CONNECTION_FAILS, PAGE_LOADING, RunProvider, useDoneSteps, type RunKind } from './prototype/run';
import {
  NEW_QUERY_STORAGE,
  PrototypeProvider,
  useRegisteredFillIns,
  useResetPrototype,
  useStore,
  WALKTHROUGH_STORAGE,
} from './prototype/store';
import { ToastHost, showToast } from './prototype/toast';
import { setHelperFlag } from '../../../shell/helperFlags';

/**
 * Layout route for the Query Builder screens (Figma DB 11:768) inside hub360's AppShell: the run's shared prototype
 * data (kept in sessionStorage), its toasts, and its Helper panel group. Two runs use it, each with its own data:
 * - `walkthrough`: the Tier 2 pages Navigation … Orders, Figma's eight frames with their sample data;
 * - `new-query`: Tier 2 "New Query", the same screens from an empty workspace in build order, with the floating
 *   Query Builder guide.
 * App.tsx keys each one by its run, so moving between them swaps the data rather than carrying it over.
 */
export function QueryBuilderLayout({ run = 'walkthrough' }: { run?: RunKind }) {
  return (
    <RunProvider run={run}>
      <PrototypeProvider storageKey={run === 'new-query' ? NEW_QUERY_STORAGE : WALKTHROUGH_STORAGE}>
        <Screens />
        {run === 'new-query' ? <NewQueryHelper /> : <FlowHelper />}
        {run === 'new-query' && <QueryGuide />}
        <ToastHost />
      </PrototypeProvider>
    </RunProvider>
  );
}

/**
 * The page a path shows, for scrolling: 06 is 05 with its panel open and 08 is 07 with a record open, so moving between
 * them keeps the page where it was.
 */
const pageOf = (pathname: string) => pathname.replace(/\/(reports\/[^/]+|orders|report)\/[^/]+$/, '/$1').replace(/\/(query\/)?publish$/, '/query');

/**
 * The current screen, started over (its local state too) whenever the run's data is reset. A new screen opens at the
 * top: the shell's <main> keeps its scroll across pages, so a step opened from low on the last one would land mid-page.
 */
function Screens() {
  const { generation } = useStore();
  const page = pageOf(useLocation().pathname);
  useLayoutEffect(() => {
    document.getElementById('main')?.scrollTo({ top: 0 });
  }, [page]);
  return (
    <Suspense fallback={null}>
      <Fragment key={generation}>
        <Outlet />
      </Fragment>
    </Suspense>
  );
}

/**
 * /app/query-builder/new (Tier 2 "New Query"): carries on at the first step not done yet, from step 1 in a new run.
 * Past publishing it lands on the live report (the last step, a record, is opened from there).
 */
export function NewQueryStart() {
  const done = useDoneSteps();
  const report = newQueryFlow.find(s => s.id === 'report')!;
  const next = newQueryFlow.find(s => !done.includes(s.id));
  return <Navigate to={!next || next.id === 'record' ? report.path : next.path} replace />;
}

/** Which flow step a path shows (08 is any order record; a report opened from Reports is 07 too). */
function stepAt(pathname: string) {
  const report = pathname.match(/^\/app\/query-builder\/reports\/[^/]+(\/.+)?$/);
  if (report) return flow.find(s => s.code === (report[1] ? '08' : '07'));
  return flow.find(s => s.path === pathname || (s.code === '08' && /^\/app\/query-builder\/orders\/.+/.test(pathname)));
}

/** The Helper switches a walkthrough screen offers, by Figma screen code (the same ones the guide offers in New Query) */
const WALKTHROUGH_SWITCHES: Record<string, { flag: string; label: string }[]> = {
  '02': [{ flag: CONNECTION_FAILS, label: 'Connection fails' }],
  '03': [{ flag: PAGE_LOADING, label: 'Page loading' }],
  '05': [{ flag: PAGE_LOADING, label: 'Results loading' }],
  '07': [{ flag: PAGE_LOADING, label: 'Page loading' }],
};

/** The Data Sources page's switch: a test that fails (Add database connection). The page starts empty, as Figma does. */
const DATA_SOURCES_SWITCHES = [{ flag: CONNECTION_FAILS, label: 'Connection fails' }];

/**
 * The walkthrough's prototype tools in hub360's Helper panel (life preserver icon in the tab bar): shortcuts that add a
 * sample database, previous / next screen, a jump to any of the eight flow screens, the sample fill-ins the current screen offers (forms start blank),
 * the screen's switches and a reset of the flow's data.
 */
function FlowHelper() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const fillIns = useRegisteredFillIns();
  const reset = useResetPrototype();
  const showSamples = useShowSampleScreens();
  // Figma's frames, sample data and all, whether or not a database is connected
  const openScreen = (path: string) => {
    showSamples();
    navigate(path);
  };
  const current = stepAt(pathname);
  const index = current ? flow.indexOf(current) : -1;
  const onDataSources = pathname === DATA_SOURCES_PATH;
  const switches = onDataSources ? DATA_SOURCES_SWITCHES : current ? (WALKTHROUGH_SWITCHES[current.code] ?? []) : [];

  return (
    <>
      <DataSourceShortcuts />
      <PrototypeHelper title="Query Builder flow">
        {/* New Query also opens from here, in its own tab, as its Tier 2 page does */}
        <Button size="medium" variant="outline" icon="plus" onClick={() => navigate(NEW_QUERY_PATH, NEW_TAB_STATE)}>
          New Query
        </Button>
        {/* The Data Sources page (Figma "Volt redesign · Data Sources"), ahead of the eight Figma frames */}
        <Button
          size="medium"
          variant={onDataSources ? 'brand' : 'text'}
          aria-current={onDataSources ? 'page' : undefined}
          onClick={() => navigate(DATA_SOURCES_PATH)}
        >
          Data Sources
        </Button>
        {flow.map(s => (
          <Button
            key={s.code}
            size="medium"
            variant={s === current ? 'brand' : 'text'}
            aria-current={s === current ? 'page' : undefined}
            onClick={() => openScreen(s.path)}
          >
            {`${s.code} · ${s.title}`}
          </Button>
        ))}
        <Button size="medium" variant="outline" icon="arrow-left" disabled={index <= 0} onClick={() => openScreen(flow[index - 1].path)}>
          Previous Screen
        </Button>
        <Button
          size="medium"
          variant="outline"
          icon="arrow-right"
          iconPosition="right"
          disabled={index < 0 || index >= flow.length - 1}
          onClick={() => openScreen(flow[index + 1].path)}
        >
          Next Screen
        </Button>
      </PrototypeHelper>
      <FillInsAndSwitches fillIns={fillIns} switches={switches} />
      <PrototypeHelper>
        <Button
          size="medium"
          variant="outline"
          icon="reset"
          onClick={() => {
            reset();
            showToast('Prototype data reset');
            navigate(DATA_SOURCES_PATH);
          }}
        >
          Reset Query Builder Data
        </Button>
      </PrototypeHelper>
    </>
  );
}

/**
 * New Query in hub360's Helper panel: shortcuts that pick a sample database, then the same steps, fill-ins and switches as the floating guide, for when the guide
 * is closed, and Start over.
 */
function NewQueryHelper() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const fillIns = useRegisteredFillIns();
  const reset = useResetPrototype();
  const done = useDoneSteps();
  const current = newQueryStepAt(pathname);
  const switches = switchesAt(pathname);

  return (
    <>
      <NewQueryDatabaseShortcuts />
      <PrototypeHelper title="New query steps">
        {newQueryFlow.map((s, i) => (
          <Button
            key={s.id}
            size="medium"
            variant={s === current ? 'brand' : 'text'}
            icon={done.includes(s.id) ? 'check' : undefined}
            aria-current={s === current ? 'page' : undefined}
            onClick={() => navigate(s.path)}
          >
            {`${i + 1} · ${s.title}`}
          </Button>
        ))}
      </PrototypeHelper>
      <FillInsAndSwitches fillIns={fillIns} switches={switches} />
      <PrototypeHelper>
        <Button
          size="medium"
          variant="outline"
          icon="reset"
          onClick={() => {
            reset();
            setHelperFlag(CONNECTION_FAILS, false);
            setHelperFlag(PAGE_LOADING, false);
            showToast('New query cleared', { type: 'info', body: 'Start again from Choose a database.' });
            navigate(newQueryFlow[0].path);
          }}
        >
          Start Over
        </Button>
      </PrototypeHelper>
    </>
  );
}

function FillInsAndSwitches({
  fillIns,
  switches,
}: {
  fillIns: ReturnType<typeof useRegisteredFillIns>;
  switches: { flag: string; label: string }[];
}) {
  return (
    <>
      {fillIns.length > 0 && (
        <PrototypeHelper title="Fill in" firstInDialog>
          {fillIns.map(f => (
            <Button key={f.label} size="medium" variant="outline" icon="edit" onClick={f.apply}>
              {f.label}
            </Button>
          ))}
        </PrototypeHelper>
      )}
      {switches.length > 0 && (
        <PrototypeHelper title="States">
          {switches.map(s => (
            <HelperToggle key={s.flag} flag={s.flag} label={s.label} />
          ))}
        </PrototypeHelper>
      )}
    </>
  );
}
