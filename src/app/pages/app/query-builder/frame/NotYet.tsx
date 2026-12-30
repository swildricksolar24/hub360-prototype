import { Button } from '../../../../../components/Button/Button';
import { CardLarge } from '../../../../../components/Cards/Cards';
import styles from './NotYet.module.css';

export type NotYetProps = {
  /** What's missing, e.g. "No database connected yet" */
  title: string;
  /** Why the page is empty and what to do first */
  children: string;
  /** The step that fixes it, e.g. "Connect a database" */
  action: string;
  onAction: () => void;
};

/**
 * The empty state for a screen reached before the step it builds on (New Query's guide lets you skip ahead; Data
 * Models and Query Builder need a database, NeedsDatabase.tsx): a Volt CardLarge saying what's missing, with a button to the step that makes it.
 */
export function NotYet({ title, children, action, onAction }: NotYetProps) {
  return (
    <CardLarge title={title} className={styles.card}>
      <p className={`text-medium-regular ${styles.text}`}>{children}</p>
      <div>
        <Button size="medium" variant="brand" icon="arrow-left" onClick={onAction}>
          {action}
        </Button>
      </div>
    </CardLarge>
  );
}
