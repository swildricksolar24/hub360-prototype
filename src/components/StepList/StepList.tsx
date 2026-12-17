import { Icon } from '../Icon/Icon';
import styles from './StepList.module.css';

export type StepState = 'done' | 'current' | 'todo';
export type StepListItem = {
  /** Figma step title, e.g. "Data rules". */
  title: string;
  /** The line under the title, e.g. "Grain, key, isolation". */
  subtitle?: string;
  state: StepState;
};

export type StepListProps = {
  steps: StepListItem[];
  /** Called with a step's 0-based index when it is clicked. Without it the steps are plain text. */
  onSelect?: (index: number) => void;
  /** Accessible name of the list. Default "Steps". */
  'aria-label'?: string;
  className?: string;
};

const SR_STATE: Record<StepState, string> = { done: 'done', current: 'current step', todo: 'not started' };

/**
 * Figma DB 04 "Set data rules & validate" step list (12:1697): the data-model wizard's steps, top to bottom. Volt's
 * Timeline is horizontal and label-only and JumpLinks is a one-line row, so this is built in Volt's style, like the
 * Pipeline: done steps show a Brand Teal tick, the current step a teal-ringed number on Brand Teal Fill/Weaker, later
 * steps a gray number. On a phone it becomes one scrolling row with the subtitles hidden.
 */
export function StepList({ steps, onSelect, 'aria-label': ariaLabel = 'Steps', className }: StepListProps) {
  return (
    <nav aria-label={ariaLabel} className={[styles.stepList, className].filter(Boolean).join(' ')}>
      <ol className={styles.items}>
        {steps.map((s, i) => {
          const content = (
            <>
              <span className={styles.marker} aria-hidden>
                {s.state === 'done' ? <Icon name="check" size={16} color="currentColor" /> : i + 1}
              </span>
              <span className={styles.text}>
                <span className={styles.title}>
                  {s.title}
                  <span className={styles.srOnly}> ({SR_STATE[s.state]})</span>
                </span>
                {s.subtitle && <span className={styles.subtitle}>{s.subtitle}</span>}
              </span>
            </>
          );
          return (
            <li key={s.title} className={styles.item} data-state={s.state} aria-current={s.state === 'current' ? 'step' : undefined}>
              {onSelect ? (
                <button type="button" className={styles.step} onClick={() => onSelect(i)}>
                  {content}
                </button>
              ) : (
                <span className={styles.step}>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
