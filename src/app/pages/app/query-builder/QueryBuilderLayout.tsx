import { Suspense } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/Button/Button';
import { PrototypeHelper } from '../../../shell/PrototypeHelper';
import { flow } from './flow';
import { PrototypeProvider, useRegisteredFillIns, useResetPrototype } from './prototype/store';
import { ToastHost, showToast } from './prototype/toast';

/**
 * Layout route for the Query Builder screens (Figma DB 11:768) inside hub360's AppShell: the flow's shared prototype data
 * (kept in sessionStorage), its toasts, and its Helper panel group. One layout for all eight screens, so the data and a
 * toast survive moving between them.
 */
export function QueryBuilderLayout() {
  return (
    <PrototypeProvider>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
      <FlowHelper />
      <ToastHost />
    </PrototypeProvider>
  );
}

/** Which flow step a path shows (08 is any order record). */
function stepAt(pathname: string) {
  return flow.find(s => s.path === pathname || (s.code === '08' && /^\/app\/query-builder\/orders\/.+/.test(pathname)));
}

/**
 * The Query Builder's prototype tools in hub360's Helper panel (life preserver icon in the tab bar): previous / next
 * screen, a jump to any of the eight flow screens, the sample fill-ins the current screen offers (forms start blank) and
 * a reset of the flow's data.
 */
function FlowHelper() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const fillIns = useRegisteredFillIns();
  const reset = useResetPrototype();
  const current = stepAt(pathname);
  const index = current ? flow.indexOf(current) : -1;

  return (
    <>
      <PrototypeHelper title="Query Builder flow">
        {flow.map(s => (
          <Button
            key={s.code}
            size="medium"
            variant={s === current ? 'brand' : 'text'}
            aria-current={s === current ? 'page' : undefined}
            onClick={() => navigate(s.path)}
          >
            {`${s.code} · ${s.title}`}
          </Button>
        ))}
        <Button size="medium" variant="outline" icon="arrow-left" disabled={index <= 0} onClick={() => navigate(flow[index - 1].path)}>
          Previous Screen
        </Button>
        <Button
          size="medium"
          variant="outline"
          icon="arrow-right"
          iconPosition="right"
          disabled={index < 0 || index >= flow.length - 1}
          onClick={() => navigate(flow[index + 1].path)}
        >
          Next Screen
        </Button>
      </PrototypeHelper>
      {fillIns.length > 0 && (
        <PrototypeHelper title="Fill in">
          {fillIns.map(f => (
            <Button key={f.label} size="medium" variant="outline" icon="edit" onClick={f.apply}>
              {f.label}
            </Button>
          ))}
        </PrototypeHelper>
      )}
      <PrototypeHelper>
        <Button
          size="medium"
          variant="outline"
          icon="reset"
          onClick={() => {
            reset();
            showToast('Prototype data reset');
            navigate(flow[0].path);
          }}
        >
          Reset Query Builder Data
        </Button>
      </PrototypeHelper>
    </>
  );
}
