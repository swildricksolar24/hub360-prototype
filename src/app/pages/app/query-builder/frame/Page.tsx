import type { ReactNode } from 'react';
import styles from './Page.module.css';

/** A screen's content area: Figma DB pages use 24/32px padding and 20px between blocks. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={[styles.page, className].filter(Boolean).join(' ')}>{children}</div>;
}

export type PageHeaderProps = {
  /** Figma page title (24px bold in the DB frames; Volt Heading 3 Bold). */
  title: ReactNode;
  /** Shown after the title: a Volt Tag, Status or Badge (Figma "Unsaved", "Healthy", "Draft", "Live"…). */
  status?: ReactNode;
  /** The line under the title (Volt Medium Regular, Gray Text/Weak). */
  subtitle?: ReactNode;
  /** Buttons on the right. */
  actions?: ReactNode;
  className?: string;
};

/** The title row every Figma DB screen starts with: title, status, subtitle and actions. */
export function PageHeader({ title, status, subtitle, actions, className }: PageHeaderProps) {
  return (
    <header className={[styles.header, className].filter(Boolean).join(' ')}>
      <div className={styles.heading}>
        <div className={styles.titleRow}>
          <h1 className={`text-heading-3-bold ${styles.title}`}>{title}</h1>
          {status}
        </div>
        {subtitle && <p className={`text-medium-regular ${styles.subtitle}`}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
