import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../../../components/Button/Button';
import { Icon } from '../../../../../components/Icon/Icon';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { Progress } from '../../../../../components/Progress/Progress';
import { setHelperFlag } from '../../../../shell/helperFlags';
import { HelperToggle } from '../../../../shell/PrototypeHelper';
import { NEW_CONNECTION_HINT, NEW_CONNECTION_PATH, newQueryFlow, newQueryStepAt, type GuideStepId } from '../flow';
import { CONNECTION_FAILS, PAGE_LOADING, useDoneSteps } from '../prototype/run';
import { useRegisteredFillIns, useResetPrototype } from '../prototype/store';
import { showToast } from '../prototype/toast';
import styles from './QueryGuide.module.css';

/*
 * The Query Builder guide (a prototype tool, not in Figma): a floating card that walks the New Query run, modelled on
 * HouseCue's "Prototype shortcuts" card. Drag it by its header; × closes it to a small tab on the left edge that brings
 * it back. Where it sits and whether it's open are remembered for the session. hub360's Helper (life preserver) keeps
 * the same fill-ins and switches, so either one works.
 */

type Pos = { x: number; y: number };
const OPEN_KEY = 'qb-guide-open';
const POS_KEY = 'qb-guide-pos';

/** The Helper switches each step offers (helperFlags.ts; the Helper panel shows the same ones) */
export const STEP_SWITCHES: Partial<Record<GuideStepId, { flag: string; label: string }[]>> = {
  connect: [{ flag: CONNECTION_FAILS, label: 'Connection fails' }],
  table: [{ flag: PAGE_LOADING, label: 'Page loading' }],
  query: [{ flag: PAGE_LOADING, label: 'Results loading' }],
  report: [{ flag: PAGE_LOADING, label: 'Page loading' }],
  record: [{ flag: PAGE_LOADING, label: 'Page loading' }],
};

/** The switches for a page: its step's, except Connection fails, which only the new-connection form uses */
export function switchesAt(pathname: string) {
  const step = newQueryStepAt(pathname);
  if (!step || (step.id === 'connect' && pathname !== NEW_CONNECTION_PATH)) return [];
  return STEP_SWITCHES[step.id] ?? [];
}

function read<T>(key: string, fallback: T): T {
  try {
    const v = sessionStorage.getItem(key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, v: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

/** Keep the card fully on screen */
function clamp(p: Pos, el: HTMLElement | null): Pos {
  const w = el?.offsetWidth ?? 240;
  const h = el?.offsetHeight ?? 400;
  return {
    x: Math.min(Math.max(8, p.x), Math.max(8, window.innerWidth - w - 8)),
    y: Math.min(Math.max(8, p.y), Math.max(8, window.innerHeight - h - 8)),
  };
}

export function QueryGuide() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const done = useDoneSteps();
  const fillIns = useRegisteredFillIns();
  const reset = useResetPrototype();
  const [open, setOpenState] = useState<boolean>(() => read(OPEN_KEY, true));
  const [pos, setPos] = useState<Pos | null>(() => read<Pos | null>(POS_KEY, null));
  const panel = useRef<HTMLElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  const current = newQueryStepAt(pathname);
  const index = current ? newQueryFlow.indexOf(current) : -1;
  const onConnectForm = pathname === NEW_CONNECTION_PATH;
  // Back from the new-connection form is step 1's first page, Choose a database
  const prev = onConnectForm ? newQueryFlow[0] : index > 0 ? newQueryFlow[index - 1] : undefined;
  const next = index >= 0 ? newQueryFlow[index + 1] : undefined;
  const currentDone = !!current && done.includes(current.id);
  const doneCount = newQueryFlow.filter(s => done.includes(s.id)).length;
  const switches = switchesAt(pathname);

  const setOpen = (value: boolean) => {
    setOpenState(value);
    write(OPEN_KEY, value);
  };

  // A spot saved in a wider window may be off screen here: pull it back in when the card shows
  useLayoutEffect(() => {
    if (open) setPos(p => (p ? clamp(p, panel.current) : p));
  }, [open]);

  // Stay on screen when the window shrinks
  useEffect(() => {
    const onResize = () => setPos(p => (p ? clamp(p, panel.current) : p));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return; // the × isn't a drag handle
    const r = panel.current?.getBoundingClientRect();
    if (!r) return;
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    setPos(clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }, panel.current));
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setPos(p => {
      write(POS_KEY, p);
      return p;
    });
  };

  const startOver = () => {
    reset();
    setHelperFlag(CONNECTION_FAILS, false);
    setHelperFlag(PAGE_LOADING, false);
    showToast('New query cleared', { type: 'info', body: 'Start again from Choose a database.' });
    navigate(newQueryFlow[0].path);
  };

  if (!open) {
    return createPortal(
      <button
        type="button"
        className={styles.tab}
        onClick={() => setOpen(true)}
        aria-label="Show the Query Builder guide"
        title="Query Builder guide"
      >
        <Icon name="tasks" size={20} />
      </button>,
      document.body,
    );
  }

  return createPortal(
    <aside
      ref={panel}
      className={styles.guide}
      data-placed={pos ? true : undefined}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
      aria-label="Query Builder guide (prototype only)"
    >
      <div
        className={styles.head}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title="Drag to move"
      >
        <Icon name="drag-indicator" size={20} color="currentColor" className={styles.grip} />
        <h2 className={`text-small-bold ${styles.title}`}>Query Builder guide</h2>
        <IconButton size="small" icon="close" label="Close the guide" onClick={() => setOpen(false)} />
      </div>
      <p className={`text-tiny-regular ${styles.note}`}>Not part of the design.</p>

      <div className={styles.body}>
        {/* The step you're on and what to do there */}
        <section className={styles.current} aria-live="polite">
          {current ? (
            <>
              <p className={`text-small-semi-bold ${styles.kicker}`}>
                {`Step ${index + 1} of ${newQueryFlow.length} · ${current.title}`}
                {currentDone && <Icon name="success" size={20} color="currentColor" className={styles.doneIcon} label="Done" />}
              </p>
              <p className={`text-small-regular ${styles.hint}`}>{onConnectForm ? NEW_CONNECTION_HINT : current.hint}</p>
            </>
          ) : (
            <p className={`text-small-regular ${styles.hint}`}>Pick a step below to carry on.</p>
          )}
          <div className={styles.nav}>
            <Button size="small" variant="outline" icon="arrow-left" disabled={!prev} onClick={() => prev && navigate(prev.path)}>
              Back
            </Button>
            {next ? (
              // Highlighted once this step is done; skipping ahead is allowed
              <Button
                size="small"
                variant={currentDone ? 'brand' : 'outline'}
                icon="arrow-right"
                iconPosition="right"
                onClick={() => navigate(next.path)}
              >
                Next step
              </Button>
            ) : (
              currentDone && <span className={`text-small-semi-bold ${styles.finished}`}>All done</span>
            )}
          </div>
        </section>

        {/* The eight steps: ticked as each is done, click one to go there */}
        <section className={styles.section} aria-labelledby="qb-guide-steps">
          <div className={styles.sectionHead}>
            <h3 id="qb-guide-steps" className={`text-tiny-semi-bold ${styles.sectionTitle}`}>
              Steps
            </h3>
            <span className={`text-tiny-regular ${styles.count}`}>{`${doneCount} of ${newQueryFlow.length} done`}</span>
          </div>
          <Progress value={doneCount} max={newQueryFlow.length} label="New query progress" width="100%" />
          <ol className={styles.steps}>
            {newQueryFlow.map((s, i) => {
              const isDone = done.includes(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    className={styles.step}
                    aria-current={s === current ? 'step' : undefined}
                    data-done={isDone || undefined}
                    onClick={() => navigate(s.path)}
                  >
                    <span className={`text-tiny-semi-bold ${styles.marker}`} aria-hidden={!isDone}>
                      {isDone ? <Icon name="check" size={20} color="currentColor" label="Done:" /> : i + 1}
                    </span>
                    <span className="text-small-regular">{s.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {fillIns.length > 0 && (
          <section className={`${styles.section} ${styles.fill}`} aria-labelledby="qb-guide-fill">
            <h3 id="qb-guide-fill" className={`text-tiny-semi-bold ${styles.sectionTitle}`}>
              Fill in this page
            </h3>
            {fillIns.map(f => (
              <Button key={f.label} size="small" variant="outline" icon="edit" block onClick={f.apply}>
                {f.label}
              </Button>
            ))}
          </section>
        )}

        {switches.length > 0 && (
          <section className={styles.section} aria-labelledby="qb-guide-switches">
            <h3 id="qb-guide-switches" className={`text-tiny-semi-bold ${styles.sectionTitle}`}>
              Try a state
            </h3>
            {switches.map(s => (
              <HelperToggle key={s.flag} flag={s.flag} label={s.label} />
            ))}
          </section>
        )}
      </div>

      <div className={styles.foot}>
        <Button size="small" variant="text" icon="reset" onClick={startOver}>
          Start over
        </Button>
      </div>
    </aside>,
    document.body,
  );
}
