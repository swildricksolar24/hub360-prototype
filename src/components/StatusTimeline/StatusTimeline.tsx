import type { ReactNode } from 'react';
import styles from './StatusTimeline.module.css';

export type StatusTimelineTone = 'teal' | 'green' | 'amber' | 'red' | 'gray';

export type StatusTimelineEvent = {
  /** Figma: the event, e.g. "Document approved". A red event's title is red too ("Canceled"). */
  title: ReactNode;
  /** Figma: the "when · who" line, e.g. "Dec 3 · 2:40 PM · Ram Krishna". */
  meta?: ReactNode;
  /** Dot colour: teal (submitted), green (approved), amber (waiting), red (canceled / rejected), gray (not yet). */
  tone?: StatusTimelineTone;
};

export type StatusTimelineProps = {
  /** Events, oldest first. */
  events: StatusTimelineEvent[];
  /** Accessible name of the list. */
  label?: string;
  className?: string;
};

/**
 * Figma DB "Status timeline" (19:2441) in the 08 order drawer: a vertical list of events, each a coloured dot on a gray
 * rail with a bold title over its "when · who" line. Volt's Timeline runs left to right only, so this vertical one is
 * built in Volt's style (semantic fill tokens for the dots, Small Bold / Tiny Regular text).
 */
export function StatusTimeline({ events, label = 'Status timeline', className }: StatusTimelineProps) {
  return (
    <ol aria-label={label} className={[styles.timeline, className].filter(Boolean).join(' ')}>
      {events.map((e, i) => (
        <li key={i} className={styles.event} data-tone={e.tone ?? 'teal'}>
          <span className={styles.rail} aria-hidden>
            <span className={styles.dot} />
            {i < events.length - 1 && <span className={styles.line} />}
          </span>
          <span className={styles.text}>
            <span className={`text-small-bold ${styles.title}`}>{e.title}</span>
            {e.meta && <span className={`text-tiny-regular ${styles.meta}`}>{e.meta}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
