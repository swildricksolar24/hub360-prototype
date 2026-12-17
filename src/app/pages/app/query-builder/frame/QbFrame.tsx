import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Breadcrumb } from '../../../../../components/Breadcrumb/Breadcrumb';
import { Status } from '../../../../../components/Status/Status';
import styles from './QbFrame.module.css';

export type QbFrameProps = {
  /**
   * The screen's menu item in the Figma DB sidebar. Kept for reference only: inside hub360 the shell's Tier 1 / Tier 2
   * menus show where you are (navigation.ts: the Query Builder section and its pages).
   */
  active?: string;
  /** Breadcrumb labels, Figma text (e.g. Data & Analytics / Query Builder / Orders Report). The last is the page. */
  breadcrumb: string[];
  /** Where each crumb goes; leave a crumb's entry out to show it as plain text. */
  crumbPaths?: (string | undefined)[];
  /** Drawn over the page: the 06 publish panel and the 08 order drawer (SidePanel). */
  overlay?: ReactNode;
  children: ReactNode;
};

/**
 * Below this width the screens use their compact layout (the Figma DB design is web only). hub360's app is desktop only
 * and shows NarrowScreenModal under 1024px, so this mostly matters for the publish panel and the order drawer.
 */
export const PHONE_QUERY = '(max-width: 899px)';

const HOME_LABEL = 'Solarsoft workspace';

/**
 * A Query Builder screen inside hub360's AppShell: the Figma DB TopBar's breadcrumb and environment bar, then the page,
 * edge to edge in the shell's content area. hub360's shell supplies the tab bar, header, Tier 1 / Tier 2 menus, footer
 * and the Helper panel (QueryBuilderLayout puts the flow's steps and fill-ins there).
 */
export function QbFrame({ breadcrumb, crumbPaths = [], overlay, children }: QbFrameProps) {
  const navigate = useNavigate();
  // Like hub360's pages, the browser title names the page: its last breadcrumb (e.g. "HUB360 · Orders Report")
  const pageName = breadcrumb[breadcrumb.length - 1];
  useEffect(() => {
    document.title = `HUB360 · ${pageName}`;
  }, [pageName]);
  return (
    <div className={styles.frame}>
      {/* Breadcrumb's home icon is a plain link; open it in the app (no reload) like the other crumbs */}
      <div
        className={styles.crumbs}
        onClickCapture={e => {
          const home = (e.target as Element).closest('a');
          if (home?.getAttribute('aria-label') === HOME_LABEL) {
            e.preventDefault();
            navigate('/app');
          }
        }}
      >
        <Breadcrumb
          className={styles.breadcrumb}
          homeHref={import.meta.env.BASE_URL + 'app'}
          homeLabel={HOME_LABEL}
          items={breadcrumb.map((label, i) => {
            const to = i < breadcrumb.length - 1 ? crumbPaths[i] : undefined;
            return {
              label,
              href: to ? import.meta.env.BASE_URL + to.replace(/^\//, '') : undefined,
              onClick: to
                ? e => {
                    e.preventDefault();
                    navigate(to);
                  }
                : undefined,
            };
          })}
        />
        <Status active className={styles.env}>
          Production
        </Status>
      </div>
      <div className={styles.page}>{children}</div>
      {overlay}
    </div>
  );
}
