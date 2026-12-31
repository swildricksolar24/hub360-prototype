/** The eight frames of "Hub 360 · Query Builder flow — v2 redesign" (Figma 11:768), in order. */
export type FlowStep = { code: string; title: string; path: string; node: string };

export const flow: FlowStep[] = [
  { code: '01', title: 'Add the Orders menu', path: '/app/query-builder/navigation', node: '11:769' },
  { code: '02', title: 'Connect a database', path: '/app/query-builder/data-sources/new', node: '11:1191' },
  { code: '03', title: 'Pick a table to model', path: '/app/query-builder/data-models/tables', node: '12:1043' },
  { code: '04', title: 'Set data rules & validate', path: '/app/query-builder/data-models/order-list', node: '12:1539' },
  { code: '05', title: 'Build the query', path: '/app/query-builder/query', node: '15:1361' },
  { code: '06', title: 'Publish the report', path: '/app/query-builder/query/publish', node: '16:1518' },
  { code: '07', title: 'Live Orders table', path: '/app/query-builder/orders', node: '19:1681' },
  { code: '08', title: 'Order detail drawer', path: '/app/query-builder/orders/2241', node: '19:2146' },
];

/** Query Builder › Data Sources (Figma "Volt redesign · Data Sources", 38:3456): the walkthrough's list of connections, not one of the eight frames */
export const DATA_SOURCES_PATH = '/app/query-builder/data-sources';

/** Query Builder › Data Models: every schema of the connected databases, and the models made from them (not one of the frames) */
export const DATA_MODELS_PATH = '/app/query-builder/data-models';

/** Query Builder › Reports: the published reports; each one opens at /reports/<id>, and its orders at /reports/<id>/<order> */
export const REPORTS_PATH = '/app/query-builder/reports';

export function flowPath(code: string) {
  return flow.find((s) => s.code === code)!.path;
}

/* ---------- New Query: the same screens from scratch, in build order ---------- */

export const NEW_QUERY_PATH = '/app/query-builder/new';

export type GuideStepId = 'connect' | 'table' | 'model' | 'query' | 'publish' | 'menu' | 'report' | 'record';

/** One step of the New Query run: the screen (`code`) it shows, its route and the guide's one line on what to do. */
export type GuideStep = { id: GuideStepId; code: string; title: string; path: string; hint: string };

/**
 * Step 1's second page: the Connect a database form (02), opened from "Choose a database" (00) for a new database.
 * The guide shows step 1 there too, with this hint.
 */
export const NEW_CONNECTION_PATH = `${NEW_QUERY_PATH}/connect`;
export const NEW_CONNECTION_HINT = 'Pick PostgreSQL, fill in the connection and credentials, then choose Test connection. Tick the schemas it finds and save.';

/**
 * The New Query run (Tier 2 "New Query"): Figma's eight screens in the order you'd build a report from nothing. It
 * opens on "Choose a database" (00, not in Figma): connect a new database (02) or use one already connected. The menu
 * item (Figma 01) comes after publishing, because from scratch there is no report for it to open until then.
 */
export const newQueryFlow: GuideStep[] = [
  {
    id: 'connect',
    code: '00',
    title: 'Choose a database',
    path: `${NEW_QUERY_PATH}/start`,
    hint: 'Connect a new database, or use one Hub 360 is already connected to.',
  },
  {
    id: 'table',
    code: '03',
    title: 'Pick a table',
    path: `${NEW_QUERY_PATH}/table`,
    hint: 'Find order_list in orders_mgmt and choose Create model.',
  },
  {
    id: 'model',
    code: '04',
    title: 'Set data rules',
    path: `${NEW_QUERY_PATH}/model`,
    hint: 'Say what one row represents, keep a unique record key, then choose Publish model.',
  },
  {
    id: 'query',
    code: '05',
    title: 'Build the query',
    path: `${NEW_QUERY_PATH}/query`,
    hint: 'Add your Order list model to the canvas, tick the fields you want, run a preview, then choose Save report.',
  },
  {
    id: 'publish',
    code: '06',
    title: 'Publish the report',
    path: `${NEW_QUERY_PATH}/publish`,
    hint: 'Name the report, choose who can see it, then choose Publish report.',
  },
  {
    id: 'menu',
    code: '01',
    title: 'Add it to the menu',
    path: `${NEW_QUERY_PATH}/menu`,
    hint: 'Choose + New item, give it a label, set Opens to your report, then choose Save item.',
  },
  {
    id: 'report',
    code: '07',
    title: 'Open the live report',
    path: `${NEW_QUERY_PATH}/report`,
    hint: 'Your report, live, under the name and columns you chose. Search it, sort a column or page through it.',
  },
  {
    id: 'record',
    code: '08',
    title: 'Open a record',
    path: `${NEW_QUERY_PATH}/report/1`,
    hint: 'Choose View on any row to open it in the detail view.',
  },
];

/** Tab and breadcrumb names for /app/query-builder/new/<id> */
export const newQueryLabels: Record<string, string> = {
  ...Object.fromEntries(newQueryFlow.filter((s) => s.id !== 'record').map((s) => [s.path.split('/')[4], s.title])),
  connect: 'Connect a database',
};

/** Which New Query step a path shows (a record is any /new/report/<row>; the new-connection form is step 1). */
export function newQueryStepAt(pathname: string) {
  if (/^\/app\/query-builder\/new\/report\/.+/.test(pathname)) return newQueryFlow.find((s) => s.id === 'record');
  if (pathname === NEW_CONNECTION_PATH) return newQueryFlow[0];
  return newQueryFlow.find((s) => s.path === pathname);
}
