import { Icon } from '../Icon/Icon';
import styles from './Pipeline.module.css';

/** The five steps of Figma DB v2/Pipeline (10:1430), verbatim. */
export const pipelineSteps = ['Connect source', 'Model data', 'Build query', 'Publish report', 'Live in app'] as const;

export type PipelineStep = 1 | 2 | 3 | 4 | 5;

export type PipelineProps = {
  /** Figma `Step`: the current step, 1–5. Earlier steps show as done, later ones as to do. */
  step: PipelineStep;
  /** Called with a done step's number when it is clicked. Without it no step is clickable. */
  onStep?: (step: PipelineStep) => void;
  /** Accessible name of the list. */
  'aria-label'?: string;
  className?: string;
};

/**
 * Figma DB "v2/Pipeline" (10:1430): the Query Builder's five-step progress bar. Volt has no stepper, so this is built
 * in Volt's style: a Surfaces/Base bar with a Gray Stroke/Weaker border, Brand Teal for done and current steps.
 */
export function Pipeline({ step, onStep, 'aria-label': ariaLabel = 'Query Builder progress', className }: PipelineProps) {
  return (
    <ol aria-label={ariaLabel} className={[styles.pipeline, className].filter(Boolean).join(' ')}>
      {pipelineSteps.map((label, i) => {
        const n = (i + 1) as PipelineStep;
        const state = n < step ? 'done' : n === step ? 'current' : 'todo';
        const content = (
          <>
            <span className={styles.marker} aria-hidden>
              {state === 'done' ? <Icon name="check" size={16} color="currentColor" /> : n}
            </span>
            <span className={styles.label}>{label}</span>
          </>
        );
        return (
          <li key={label} className={styles.item} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            {i > 0 && <span className={styles.line} aria-hidden />}
            {onStep && state === 'done' ? (
              <button type="button" className={styles.step} onClick={() => onStep(n)}>
                {content}
              </button>
            ) : (
              <span className={styles.step}>{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
