import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { RecordPage, type RecordPageProps } from '../../../../components/RecordPage';
import { Breadcrumb } from '../../../../../components/Breadcrumb/Breadcrumb';
import { Button } from '../../../../../components/Button/Button';
import { Chip } from '../../../../../components/Chip/Chip';
import { NavTier3Icon, NavTier3Labels } from '../../../../../components/NavTier3/NavTier3';
import styles from './DataModelsPage.module.css';

export type DataModelsFrameProps = Pick<RecordPageProps, 'title' | 'icon' | 'tag' | 'labels' | 'actions'> & {
  /** After Home: the last item is this page. */
  breadcrumb: NonNullable<RecordPageProps['breadcrumb']>;
  /** A button at the right of the header, before the page's own buttons, that leads back to the list this page came from, e.g. "Back to data models". */
  back?: { label: string; onClick: () => void };
  children: ReactNode;
};

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * The step pages under Data Models (03 and 04): a compact header card, then the page's cards. It holds what the Tier 3
 * header does (RecordPage, on the first page) in under half the height, so the step itself starts higher up.
 */
export function DataModelsFrame({ title, icon, breadcrumb, tag, labels, actions, back, children }: DataModelsFrameProps) {
  const navigate = useNavigate();
  const pageName = breadcrumb.at(-1)?.label ?? title;
  useEffect(() => {
    document.title = `HUB360 · ${pageName}`;
  }, [pageName]);

  // As RecordPage: plain clicks stay in the app, so open tabs survive; Ctrl / Cmd / Shift clicks open the real link
  function go(e: MouseEvent, to: string) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  }

  return (
    <div className={styles.cards}>
      <header
        className={styles.header}
        onClickCapture={e => {
          // Breadcrumb's home link has no onClick prop, so it is caught here
          if ((e.target as Element).closest('a')?.getAttribute('href') === `${BASE}/app`) go(e, '/app');
        }}
      >
        <div className={styles.identity}>
          <NavTier3Icon icon={icon} size="small" iconSize={28} />
          <div className={styles.heading}>
            <Breadcrumb
              homeHref={`${BASE}/app`}
              items={breadcrumb.map(({ label, to }) => (to ? { label, href: `${BASE}${to}`, onClick: e => go(e, to) } : { label }))}
            />
            <div className={styles.titleRow}>
              <h1 className={`text-heading-3-bold ${styles.strong}`}>{title}</h1>
              {tag}
            </div>
            {labels && labels.length > 0 && <NavTier3Labels items={labels} />}
          </div>
        </div>
        {(back || actions) && (
          <div className={styles.actions}>
            {back && (
              <Button size="medium" variant="outline" icon="arrow-left" onClick={back.onClick}>
                {back.label}
              </Button>
            )}
            {actions}
          </div>
        )}
      </header>
      {children}
    </div>
  );
}

/**
 * The first page's header: the Tier 3 one, set up as Data Sources' (the page before it in the menu). Also around
 * "Connect a database first" (NeedsDatabase.tsx), where there's nothing to count yet.
 */
export function DataModelsHome({ labels, children }: Pick<DataModelsFrameProps, 'labels' | 'children'>) {
  return (
    <div className={styles.frame}>
      <RecordPage
        title="Data Models"
        icon="table"
        iconSize={45} // as Data Sources'
        roomyHeader
        breadcrumb={[{ label: 'Query Builder' }, { label: 'Data Models' }]}
        tag={
          <Chip size="small" tabIndex={-1}>
            Platform Workspace
          </Chip>
        }
        labels={labels}
        actions={null}
        hideBack
        hideSubMenu
        sections={[{ id: 'page', label: 'Data Models', content: <div className={styles.cards}>{children}</div> }]}
      />
    </div>
  );
}
