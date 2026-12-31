import { useCallback, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDataSources } from '../data-sources/sources';
import { DataModelsHome } from '../screens/DataModelsFrame';
import { DATA_MODELS_PATH, DATA_SOURCES_PATH } from '../flow';
import { useFlowState } from '../prototype/store';
import { NotYet } from './NotYet';
import { Page, PageHeader } from './Page';
import { QbFrame } from './QbFrame';

/*
 * Data Models (its first page and 04) and Query Builder (05, 06) need a connected database: until Data Sources has one that passed its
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

/** Layout route around Data Models and the walkthrough's 04–06 */
export function NeedsDatabase() {
  const navigate = useNavigate();
  const { pathname, key, state } = useLocation();
  const { sources } = useDataSources();
  const [samples, setSamples] = useFlowState(SAMPLES_KEY, false);

  const fromMenu = !!(state as { newTab?: boolean } | null)?.newTab;
  useEffect(() => {
    if (fromMenu) setSamples(false);
  }, [fromMenu, key, setSamples]);

  if (samples || sources.some(s => s.status === 'healthy')) return <Outlet />;

  // Its last test failed, so it's no draft: something that worked needs fixing
  const broken = sources.some(s => s.status === 'failed');
  const page = pathname.startsWith(DATA_MODELS_PATH) ? 'Data Models' : 'Query Builder';
  const card = (
    <NotYet title={broken ? 'Your database can’t connect' : 'Connect a database first'} action="Go to Data Sources" onAction={() => navigate(DATA_SOURCES_PATH)}>
      {broken
        ? 'Hub 360 couldn’t reach it on its last test. Fix the connection in Data Sources, then come back here.'
        : sources.length
        ? 'Your saved connection is still a draft. Test it in Data Sources to turn it on, then come back here.'
        : page === 'Data Models'
          ? 'Models are built from your database’s tables. Add a database in Data Sources, then come back here.'
          : 'Queries read from your database. Add a database in Data Sources, then come back here.'}
    </NotYet>
  );
  if (page === 'Data Models') return <DataModelsHome>{card}</DataModelsHome>;
  return (
    <QbFrame breadcrumb={['Data & Analytics', page]}>
      <Page>
        <PageHeader title={page} />
        {card}
      </Page>
    </QbFrame>
  );
}
