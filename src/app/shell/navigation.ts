/**
 * The app's sections. Adding a section here adds it to the Tier 1 rail, routing and tabs; give it `pages`
 * to get a Tier 2 menu. A section's screens are routed at /app/<section>/<page>.
 * Labels and icons follow the Figma "Shell" frames (Dicn7aHuXXE7dmCg57RwwB, page "Shell").
 */
import { findItem } from '../pages/app/inventory/items/itemStore';
import { findOrder } from '../pages/app/inventory/orders/orderStore';
import { findWarehouse } from '../pages/app/inventory/warehouseStore';
import { newQueryLabels } from '../pages/app/query-builder/flow';

export type NavPage = {
  id: string;
  label: string;
  icon: string;
  /** Name of a record opened under this page (/app/<section>/<page>/<id>), shown on its tab. */
  recordLabel?: (id: string) => string | undefined;
  /**
   * Leaves the page out of Tier 2 (and the header search). Its route still works, so its records open from links
   * inside the app and keep their tab names.
   */
  hidden?: boolean;
};
export type NavSection = { id: string; label: string; icon: string; pages?: NavPage[] };

// The build starts with Dashboard and Inventory. Figma's other sections (Tasks, Schedule, Sites, Accounts,
// Projects, Service, Sales, Reports, Users, Settings) come back here as they are built.
export const SECTIONS: NavSection[] = [
  // The home icon: Dashboard is where the app opens (the tab bar's Home button goes here too)
  { id: 'dashboard', label: 'Dashboard', icon: 'home' },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: 'warehouse',
    // In the order of the Figma file "Inventory Management" (7FlRxkXbbjUhWJ3t1MMrVr). The Dashboard (819:7974) is
    // first, so it's where the Tier 1 Inventory button lands. The Shell's other Tier 2 pages come back here as they
    // are built: HubSight (visibility), Counts (sales), Purchasing (recent-sales), Receiving (receiving),
    // Shipping (service), Suppliers (suppliers), Reports (reports), Users (users), Settings (settings).
    pages: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'warehouses', label: 'Warehouses', icon: 'warehouse', recordLabel: code => findWarehouse(code)?.name },
      { id: 'items', label: 'Items', icon: 'tasks', recordLabel: id => findItem(id)?.name },
      // Hidden from Tier 2 for now; order records still open from links inside the app
      { id: 'orders', label: 'Orders', icon: 'orders', recordLabel: id => findOrder(id)?.number, hidden: true },
    ],
  },
  // The Query Builder flow (Figma "DB" mGnZs7jlgChj7VYOQs93Ph, section 11:768; pages/app/query-builder/), kept in its
  // own section: New Query first, then the flow's steps in Figma order, all under /app/query-builder/. The DB sidebar's
  // groups (Workspace › Orders, Build › Navigation, Data & Analytics › Data Sources / Data Models / Query Builder) stay
  // in the screens' breadcrumbs. Its other items (Dashboard, Views, Forms, Reports) aren't built.
  {
    id: 'query-builder',
    label: 'Query Builder',
    icon: 'data',
    pages: [
      // New Query: the flow from an empty workspace, in build order, with the floating Query Builder guide. First, so
      // the Tier 1 button lands here. Its steps open at /app/query-builder/new/<step> (flow.ts newQueryFlow).
      { id: 'new', label: 'New Query', icon: 'plus', recordLabel: id => newQueryLabels[id] },
      // The Figma walkthrough, with its sample data:
      // 01: add the Orders menu item the flow publishes into
      { id: 'navigation', label: 'Navigation', icon: 'menu' },
      // 02–03
      {
        id: 'data-sources',
        label: 'Data Sources',
        icon: 'folder',
        recordLabel: id => ({ new: 'New connection', solartopps: 'Solartopps (Test)' })[id],
      },
      // 04
      { id: 'data-models', label: 'Data Models', icon: 'table', recordLabel: id => (id === 'order-list' ? 'Order list' : undefined) },
      // 05–06
      { id: 'query', label: 'Query Builder', icon: 'filter', recordLabel: id => (id === 'publish' ? 'Publish' : undefined) },
      // 07–08: the published Orders report and its order drawer (not Inventory › Orders)
      { id: 'orders', label: 'Orders', icon: 'orders', recordLabel: id => `Order ${id}` },
    ],
  },
];

export const DEFAULT_SECTION = 'dashboard';

/**
 * Navigate options that open the page in a new app tab: Tier 1, Tier 2 and the header (Help, Account Settings,
 * search) pass it. Any other navigation (a record opened from a list, a link inside a page, a breadcrumb, Back)
 * stays in the current tab. See AppShell's tabs effect.
 */
export const NEW_TAB_STATE = { state: { newTab: true } };

export function findSection(id: string | undefined) {
  return SECTIONS.find(s => s.id === id);
}

/** Path for a section, defaulting to its first Tier 2 page. */
export function sectionPath(section: NavSection, pageId?: string) {
  const page = pageId ?? section.pages?.[0]?.id;
  return page ? `/app/${section.id}/${page}` : `/app/${section.id}`;
}

/** Title shown for a location: "Section" or "Section · Page". */
export function locationLabel(sectionId: string, pageId?: string) {
  const section = findSection(sectionId);
  if (!section) return 'Not found';
  const page = section.pages?.find(p => p.id === pageId);
  return page ? `${section.label} · ${page.label}` : section.label;
}

export const APP_VERSION = '0.246';

/**
 * Footer links open PDFs in a new tab (Figma note on the Shell page). The files are sample documents in
 * public/legal/; BASE_URL keeps the links working when the app is served from a sub-path (GitHub Pages).
 */
const legal = (file: string) => `${import.meta.env.BASE_URL}legal/${file}`;
export const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: legal('privacy-policy.pdf'), newWindow: true },
  { label: 'Terms of Service', href: legal('terms-of-service.pdf'), newWindow: true },
  { label: 'Cookie Policy', href: legal('cookie-policy.pdf'), newWindow: true },
  { label: 'Accessibility Statement', href: legal('accessibility-statement.pdf'), newWindow: true },
];
