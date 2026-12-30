import { useCallback, useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDataSources } from '../data-sources/sources';
import { DATA_SOURCES_PATH, flowPath } from '../flow';
import { useFlowState } from '../prototype/store';
import { NotYet } from './NotYet';
import { Page, PageHeader } from './Page';
import { QbFrame } from './QbFrame';

/*
 * Data Models (04) and Query Builder (05, 06) need a connected database: until Data Sources has one that passed its
 * test, opening them shows "Connect a database first" instead of Figma's sample data. Until then their side menu items
 * are disabled too (useNoDatabaseYet), so this shows for a link, the header search or a tab that's already open, and for a
 * database that has stopped connecting (that leaves the menu on).
 *
 * The Helper's numbered screens (01–08) are Figma's frames, so they open with their sample data all the same. That
 * holds while moving through the flow, and ends when a page is opened from the side menu.
 */

/** Whether Figma's sample screens are being shown without a database */
const SAMPLES_KEY = 'run.sampleScreens';

/** Shows the walkthrough's sample screens without a database (the Helper's 01–08, Previous and Next) */
export function useShowSampleScreens() {
  const [, setSamples] = useFlowState(SAMPLES_KEY, false);
  return useCallback(() => setSamples(true), [setSamples]);
}

type MenuState = { newTab?: boolean; fromMenu?: boolean; replaceTab?: boolean } | null;

/** /data-models → the Order list model, remembering that the side menu opened it (replaceTab: no stray tab if it's already open) */
export function DataModelsIndex() {
  const state = useLocation().state as MenuState;
  return <Navigate to="order-list" replace state={{ fromMenu: !!state?.newTab, replaceTab: true } satisfies MenuState} />;
}

/** Layout route around the walkthrough's 04–06 */
export function NeedsDatabase() {
  const navigate = useNavigate();
  const { pathname, key, state } = useLocation();
  const { sources } = useDataSources();
  const [samples, setSamples] = useFlowState(SAMPLES_KEY, false);

  const menu = state as MenuState;
  const fromMenu = !!(menu?.newTab || menu?.fromMenu);
  useEffect(() => {
    if (fromMenu) setSamples(false);
  }, [fromMenu, key, setSamples]);

  if (samples || sources.some(s => s.status === 'healthy')) return <Outlet />;

  // Its last test failed, so it's no draft: something that worked needs fixing
  const broken = sources.some(s => s.status === 'failed');
  const page = pathname === flowPath('04') ? 'Data Models' : 'Query Builder';
  return (
    <QbFrame breadcrumb={['Data & Analytics', page]}>
      <Page>
        <PageHeader title={page} />
        <NotYet title={broken ? 'Your database can’t connect' : 'Connect a database first'} action="Go to Data Sources" onAction={() => navigate(DATA_SOURCES_PATH)}>
          {broken
            ? 'Hub 360 couldn’t reach it on its last test. Fix the connection in Data Sources, then come back here.'
            : sources.length
            ? 'Your saved connection is still a draft. Test it in Data Sources to turn it on, then come back here.'
            : page === 'Data Models'
              ? 'Models are built from your database’s tables. Add a database in Data Sources, then come back here.'
              : 'Queries read from your database. Add a database in Data Sources, then come back here.'}
        </NotYet>
      </Page>
    </QbFrame>
  );
}
