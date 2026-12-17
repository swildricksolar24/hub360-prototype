/*
 * Sample data for screen 05 (Build the query): the data sources and models listed in the "Data models" panel,
 * with invented rows (seeded, so every load is the same). The rows shown in the Figma results table are included
 * verbatim (orders 2240, 2241, 2244).
 */

export type FieldType = 'int' | 'text' | 'date';
export type ModelField = { name: string; type: FieldType; system?: boolean };
export type Row = Record<string, string | number | null>;
export type DataModel = { key: string; label: string; fields: ModelField[]; rows: Row[] };
export type DataSource = { key: string; label: string; models: { key: string; label: string }[] };
/** A key two models can be joined on */
export type Relationship = { from: { model: string; field: string }; to: { model: string; field: string } };

/* ---------- deterministic random ---------- */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(360);
const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];

const cities = ['Phoenix', 'Chandler', 'Mesa', 'Tempe', 'Scottsdale', 'Gilbert', 'Glendale', 'Peoria', 'Surprise', 'Goodyear'];
const reps = ['Nilay HR', 'Nyati Umtree', 'Priya Raman', 'Marco Delgado', 'Tessa Lund', 'Owen Pike'];
const firstNames = ['Uriah', 'Jon', 'Alisha', 'Marisol', 'Kenji', 'Dana', 'Lucas', 'Priya', 'Hector', 'Ivy', 'Rafael', 'Noor', 'Caleb', 'Elena', 'Grant', 'Mei', 'Tobias', 'Sienna', 'Omar', 'Lena'];
const lastNames = ['Keller', 'Martins', 'Jimeey', 'Vega', 'Watanabe', 'Whitfield', 'Brennan', 'Okafor', 'Salas', 'Reyes', 'Lindqvist', 'Haddad', 'Moreno', 'Fischer', 'Novak', 'Castillo', 'Byrne', 'Quinn'];
const streets = ['E Shields Ave', 'W Camelback Rd', 'N Scottsdale Rd', 'S Mill Ave', 'E Baseline Rd', 'W Glendale Ave', 'N Central Ave', 'E Guadalupe Rd', 'W Ray Rd', 'E Indian School Rd'];
const companies = ['Desert Sun Homes', 'Valley Self Storage', 'Ortega Dental Group', 'Mesa Ridge HOA', 'Saguaro Foods', 'Copper State Logistics', 'Sonoran Clinics', 'Red Rock Apartments', 'Canyon Charter School', 'Cactus Auto Body'];
const trades = ['Electrical', 'Roofing', 'Racking', 'Inspection', 'Trenching', 'Battery install'];

/* ---------- site_master ---------- */
const SITE_FIRST = 4300;
const SITE_COUNT = 400;
const siteRows: Row[] = Array.from({ length: SITE_COUNT }, (_, i) => {
  const id = SITE_FIRST + i;
  const residential = rand() < 0.75;
  return {
    id,
    site_company_name: residential ? `${pick(firstNames)} ${pick(lastNames)} residence` : pick(companies),
    address: `${100 + Math.floor(rand() * 9800)} ${pick(streets)}`,
    city: pick(cities),
    state: 'AZ',
  };
});
const siteOverrides: Record<number, Partial<Row>> = { 4330: { city: 'Phoenix' }, 4342: { city: 'Chandler' }, 4344: { city: 'Mesa' } };
for (const [id, o] of Object.entries(siteOverrides)) Object.assign(siteRows[Number(id) - SITE_FIRST], o);

/* ---------- order_list ---------- */
const ORDER_FIRST = 801;
const ORDER_LAST = 2245; // 1,445 orders
const statuses: [string, number][] = [
  ['APPROVED', 0.6],
  ['PENDING_REVIEW', 0.25],
  ['CANCELED', 0.08],
  ['REJECTED', 0.05],
  ['DRAFT', 0.02],
];
function pickStatus() {
  let r = rand();
  for (const [s, p] of statuses) {
    if ((r -= p) < 0) return s;
  }
  return 'APPROVED';
}
const DAY = 86_400_000;
const newest = Date.UTC(2026, 11, 16, 17, 0);
function iso(ms: number) {
  return new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
}
const orderRows: Row[] = [];
for (let id = ORDER_FIRST; id <= ORDER_LAST; id++) {
  const age = (ORDER_LAST - id) * 0.25 * DAY + rand() * 0.2 * DAY;
  // ~3% of orders point at a site that isn't in site_master, so Inner and Left joins differ
  const siteId = rand() < 0.03 ? SITE_FIRST + SITE_COUNT + Math.floor(rand() * 20) : SITE_FIRST + Math.floor(rand() * SITE_COUNT);
  orderRows.push({
    id,
    proposal_id: 13600 + id - ORDER_FIRST + Math.floor(rand() * 4),
    site_id: siteId,
    salescustomer_id: `SC-${String(10000 + Math.floor(rand() * 89999))}`,
    account_rep: pick(reps),
    account_name: `${pick(firstNames)} ${pick(lastNames)}`,
    doc_status: pickStatus(),
    created_date: iso(newest - age),
  });
}
const orderOverrides: Record<number, Partial<Row>> = {
  2240: { proposal_id: 15039, site_id: 4330, account_rep: 'Nilay HR', account_name: 'Uriah Keller', doc_status: 'APPROVED', created_date: '2026-12-17 09:40' },
  2241: { proposal_id: 15041, site_id: 4342, account_rep: 'Nyati Umtree', account_name: 'Jon Martins', doc_status: 'APPROVED', created_date: '2026-12-17 09:12' },
  2242: { doc_status: 'CANCELED', created_date: '2026-12-17 08:58' },
  2243: { doc_status: 'CANCELED', created_date: '2026-12-17 08:57' },
  2244: { proposal_id: 15051, site_id: 4344, account_rep: 'Nyati Umtree', account_name: 'Alisha Jimeey', doc_status: 'PENDING_REVIEW', created_date: '2026-12-17 08:55' },
  2245: { doc_status: 'CANCELED', created_date: '2026-12-17 08:50' },
};
for (const [id, o] of Object.entries(orderOverrides)) Object.assign(orderRows[Number(id) - ORDER_FIRST], o);

/* ---------- vendor_list ---------- */
const vendorRows: Row[] = Array.from({ length: 60 }, (_, i) => ({
  id: 700 + i,
  vendor_name: `${pick(lastNames)} ${pick(['Electric', 'Solar Services', 'Roofing Co', 'Field Crew', 'Installers'])}`,
  trade: pick(trades),
  site_id: SITE_FIRST + Math.floor(rand() * SITE_COUNT),
  city: pick(cities),
}));

/* ---------- models ---------- */
export const models: Record<string, DataModel> = {
  order_list: {
    key: 'order_list',
    label: 'Order list',
    fields: [
      { name: 'id', type: 'int' },
      { name: 'proposal_id', type: 'int' },
      { name: 'site_id', type: 'int' },
      { name: 'salescustomer_id', type: 'text' },
      { name: 'account_rep', type: 'text' },
      { name: 'account_name', type: 'text' },
      { name: 'doc_status', type: 'text' },
      // Not a selectable column in the Figma model card, but the default sort uses it
      { name: 'created_date', type: 'date', system: true },
    ],
    rows: orderRows,
  },
  site_master: {
    key: 'site_master',
    label: 'Site master',
    fields: [
      { name: 'id', type: 'int' },
      { name: 'site_company_name', type: 'text' },
      { name: 'address', type: 'text' },
      { name: 'city', type: 'text' },
      { name: 'state', type: 'text' },
    ],
    rows: siteRows,
  },
  vendor_list: {
    key: 'vendor_list',
    label: 'Vendor list',
    fields: [
      { name: 'id', type: 'int' },
      { name: 'vendor_name', type: 'text' },
      { name: 'trade', type: 'text' },
      { name: 'site_id', type: 'int' },
      { name: 'city', type: 'text' },
    ],
    rows: vendorRows,
  },
};

export const relationships: Relationship[] = [
  { from: { model: 'order_list', field: 'site_id' }, to: { model: 'site_master', field: 'id' } },
  { from: { model: 'vendor_list', field: 'site_id' }, to: { model: 'site_master', field: 'id' } },
  { from: { model: 'vendor_list', field: 'site_id' }, to: { model: 'order_list', field: 'site_id' } },
];

/** The Data models panel. Only "Solartopps (Test)" has sample rows; the other sources list their models. */
export const sources: DataSource[] = [
  {
    key: 'solartopps-test',
    label: 'Solartopps (Test)',
    models: [
      { key: 'order_list', label: 'Order list' },
      { key: 'site_master', label: 'Site master' },
      { key: 'vendor_list', label: 'Vendor list' },
    ],
  },
  { key: 'solartopps-db', label: 'SolarTopps DB', models: [{ key: 'st_customer_list', label: 'Customer list' }] },
  {
    key: 'hrms-test-db',
    label: 'HRMS Test DB',
    models: ['Employee list', 'Department list', 'Payroll runs', 'Time off', 'Positions', 'Locations', 'Managers'].map((label) => ({
      key: `hrms_${label.toLowerCase().replace(/ /g, '_')}`,
      label,
    })),
  },
  {
    key: 'solarsoft-db',
    label: 'Solarsoft DB',
    models: [
      'Accounts', 'Account contacts', 'Addendum reasons', 'API audit log', 'Charger locations', 'Commission plans', 'Crews',
      'Design revisions', 'Equipment catalog', 'Financing partners', 'Inspections', 'Install schedule', 'Interconnection',
      'Invoices', 'Leads', 'Monitoring alerts', 'Panels', 'Permits', 'Price books', 'Proposals', 'Purchase orders',
      'Referrals', 'Service tickets', 'Utility rates', 'Warehouses',
    ].map((label) => ({ key: `ss_${label.toLowerCase().replace(/ /g, '_')}`, label })),
  },
];

export function hasSampleData(modelKey: string) {
  return modelKey in models;
}

/** Distinct values of a text field (for the filter value picker), when there are few */
export function distinctValues(modelKey: string, field: string, max = 30): string[] | null {
  const m = models[modelKey];
  if (!m) return null;
  const set = new Set<string>();
  for (const r of m.rows) {
    const v = r[field];
    if (v === null || v === undefined) continue;
    set.add(String(v));
    if (set.size > max) return null;
  }
  return [...set].sort();
}
