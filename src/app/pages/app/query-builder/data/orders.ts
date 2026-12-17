/**
 * Sample orders for screens 07 (Live Orders table) and 08 (Order detail drawer).
 * The eight rows of Figma 19:1838 are copied verbatim; the rest are invented with a seeded generator, so the
 * data is the same on every load. Totals match the Figma KPIs: 1,445 orders, 812 approved, 498 pending review,
 * 135 rejected / canceled, 37 of the pending ones waiting more than 7 days. Every order is inside "Last 90 days".
 */
import type { BadgeColor } from '../../../../../components/Badge/Badge';

/** A status's colour family; screens draw it with Volt colours (`badgeColor`). */
export type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'teal';

/**
 * A tone as a Volt Badge (Pill) colour. Volt's Badge has no gray or teal: the neutral states (Canceled, Not started)
 * use its Black pill and teal uses Blue.
 */
export const badgeColor: Record<BadgeTone, BadgeColor> = {
  green: 'green',
  amber: 'amber',
  red: 'red',
  blue: 'blue',
  gray: 'black',
  teal: 'blue',
};

export type OrderStatus = 'Pending review' | 'Approved' | 'Rejected' | 'Canceled';
export type DocStatus = 'Approved' | 'In review' | 'Not started' | 'Rejected';
export type OrderType = 'Residential' | 'Commercial';

export type TimelineTone = 'teal' | 'green' | 'amber' | 'red' | 'gray';
export type OrderEvent = { title: string; meta: string; tone: TimelineTone };
export type OrderActivity = { who: string; what: string; when: string };

export type Order = {
  id: string;
  customer: string;
  city: string;
  type: OrderType;
  status: OrderStatus;
  docStatus: DocStatus;
  /** ISO date (yyyy-mm-dd) */
  created: string;
  systemKw: number;
  /** Pending orders only: days waiting for review */
  daysInReview?: number;
  street: string;
  zip: string;
  phone: string;
  rep: string;
  roof: string;
  panels: string;
  inverter: string;
  contractValue: number;
  financing: string;
  proposalId: string;
  siteId: string;
  utility: string;
  timeline: OrderEvent[];
  activity: OrderActivity[];
};

/** "Today" for the prototype: the newest order's day, so filters and ages are stable */
export const ORDERS_TODAY = '2026-12-02';

export const statusTone: Record<OrderStatus, BadgeTone> = {
  'Pending review': 'amber',
  Approved: 'green',
  Rejected: 'red',
  Canceled: 'gray',
};

export const docStatusTone: Record<DocStatus, BadgeTone> = {
  Approved: 'green',
  'In review': 'blue',
  'Not started': 'gray',
  Rejected: 'red',
};

// ---------- formatting ----------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

/** 12/02/26 */
export function formatShortDate(iso: string) {
  const { y, m, d } = parts(iso);
  return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}/${String(y).slice(2)}`;
}

/** Dec 2, 2026 */
export function formatLongDate(iso: string) {
  const { y, m, d } = parts(iso);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** Dec 2 */
function formatDay(iso: string) {
  const { m, d } = parts(iso);
  return `${MONTHS[m - 1]} ${d}`;
}

export function formatMoney(n: number) {
  return `$${n.toLocaleString('en-US')}`;
}

export function formatKw(n: number) {
  return n.toFixed(1);
}

/** Days between an ISO date and ORDERS_TODAY */
export function ageInDays(iso: string) {
  return Math.round((Date.parse(ORDERS_TODAY) - Date.parse(iso)) / 86_400_000);
}

function addDays(iso: string, days: number) {
  const t = new Date(Date.parse(iso) + days * 86_400_000);
  return t.toISOString().slice(0, 10);
}

// ---------- seeded random ----------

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

const rand = mulberry32(2241);
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ---------- vocabularies (invented) ----------

const CITIES: { city: string; zip: string; area: string; utility: string }[] = [
  { city: 'Fresno', zip: '93704', area: '559', utility: 'PG&E' },
  { city: 'Clovis', zip: '93611', area: '559', utility: 'PG&E' },
  { city: 'Bakersfield', zip: '93309', area: '661', utility: 'PG&E' },
  { city: 'Visalia', zip: '93277', area: '559', utility: 'SCE' },
  { city: 'Tulare', zip: '93274', area: '559', utility: 'SCE' },
  { city: 'Madera', zip: '93637', area: '559', utility: 'PG&E' },
  { city: 'Hanford', zip: '93230', area: '559', utility: 'PG&E' },
  { city: 'Merced', zip: '95340', area: '209', utility: 'PG&E' },
  { city: 'Porterville', zip: '93257', area: '559', utility: 'SCE' },
  { city: 'Selma', zip: '93662', area: '559', utility: 'PG&E' },
  { city: 'Reedley', zip: '93654', area: '559', utility: 'PG&E' },
  { city: 'Delano', zip: '93215', area: '661', utility: 'PG&E' },
  { city: 'Lemoore', zip: '93245', area: '559', utility: 'PG&E' },
  { city: 'Sanger', zip: '93657', area: '559', utility: 'PG&E' },
];

const FIRST = ['Ana', 'Ben', 'Carmen', 'Darius', 'Elena', 'Felix', 'Gloria', 'Hector', 'Iris', 'Jamal', 'Keiko', 'Luis', 'Maya', 'Nolan', 'Olivia', 'Pablo', 'Quinn', 'Rosa', 'Samir', 'Tessa', 'Umar', 'Vivian', 'Wes', 'Ximena', 'Yusuf', 'Zoe', 'Aaron', 'Bianca', 'Caleb', 'Dalia', 'Ethan', 'Farah', 'Gabe', 'Hana', 'Isaac', 'Jade', 'Kofi', 'Leah', 'Mateo', 'Nina'];
const LAST = ['Alvarez', 'Bishop', 'Castillo', 'Dhillon', 'Ellison', 'Flores', 'Gill', 'Harper', 'Ibarra', 'Jensen', 'Kaur', 'Lindqvist', 'Moreno', 'Nakamura', 'Okafor', 'Patel', 'Quintero', 'Reyes', 'Sandhu', 'Thompson', 'Underwood', 'Vasquez', 'Whitaker', 'Xiong', 'Yang', 'Zamora', 'Avila', 'Brooks', 'Chavez', 'Delgado', 'Espinoza', 'Fong', 'Guerrero', 'Hughes', 'Ishikawa', 'Juarez', 'Khan', 'Lopez', 'Mendoza', 'Nguyen'];
const BUSINESS_A = ['Valley', 'Sierra', 'Kings River', 'Golden State', 'Central', 'Sunrise', 'Orchard', 'Riverbend', 'Foothill', 'Harvest', 'Blue Oak', 'Westside', 'Pioneer', 'Cedar'];
const BUSINESS_B = ['Self Storage', 'Dental Group', 'Packing Co.', 'Auto Body', 'Family Farms', 'Veterinary Clinic', 'Cold Storage', 'Church', 'Car Wash', 'Winery', 'Logistics', 'Feed & Supply', 'Medical Plaza', 'Fitness'];
const STREETS = ['E Shields Ave', 'N Blackstone Ave', 'W Herndon Ave', 'S Mooney Blvd', 'Ming Ave', 'N Cedar Ave', 'W Caldwell Ave', 'E Olive Ave', 'N Willow Ave', 'Rosedale Hwy', 'W Bullard Ave', 'E Kings Canyon Rd', 'N Fowler Ave', 'S Demaree St'];
const ROOFS = ['comp shingle', 'concrete tile', 'clay tile', 'standing seam metal', 'flat TPO'];
const FACING = ['south', 'south-west', 'west', 'east', 'south-east'];
const REPS = ['Neal Uppal', 'Tara Okafor', 'Diego Salas', 'Amrit Sandhu', 'Hannah Lee', 'Marco Ruiz'];
const REVIEWERS = ['Ram Krishna', 'Lena Ortiz', 'Sam Whitlock'];
const FINANCING = ['Loan · 20 yr', 'Loan · 25 yr', 'Cash', 'Lease · 20 yr', 'PPA · 25 yr'];
const TIMES = ['8:05 AM', '9:14 AM', '10:32 AM', '11:02 AM', '1:47 PM', '2:40 PM', '3:26 PM', '4:18 PM', '5:09 PM'];
const SOURCES = ['by Sales portal', 'by Sales portal', 'by Field app', 'by Partner API'];
const CANCEL_REASONS = ['customer request', 'financing declined', 'duplicate order', 'site not viable'];
const REJECT_REASONS = ['roof needs replacement', 'shading too high', 'missing utility bill', 'HOA not approved'];

// ---------- details shared by Figma rows and generated rows ----------

type Base = Pick<Order, 'id' | 'customer' | 'city' | 'type' | 'status' | 'docStatus' | 'created' | 'systemKw'> & {
  daysInReview?: number;
};

function phoneFor(area: string) {
  return `(${area}) 555‑${String(between(100, 9899)).padStart(4, '0')}`;
}

function buildTimeline(o: Base, reviewer: string): OrderEvent[] {
  const day = (offset: number) => formatDay(addDays(o.created, offset));
  const events: OrderEvent[] = [{ title: 'Submitted', meta: `${day(0)} · ${pick(TIMES)} · ${pick(SOURCES)}`, tone: 'teal' }];
  const age = ageInDays(o.created);
  const step = (max: number) => Math.min(max, Math.max(0, age));
  if (o.docStatus === 'Approved') {
    events.push({ title: 'Document approved', meta: `${day(step(1))} · ${pick(TIMES)} · ${reviewer}`, tone: 'green' });
  } else if (o.docStatus === 'In review') {
    events.push({ title: 'Documents in review', meta: `${day(step(1))} · ${pick(TIMES)} · ${reviewer}`, tone: 'amber' });
  } else if (o.docStatus === 'Rejected') {
    events.push({ title: 'Document rejected', meta: `${day(step(1))} · ${pick(TIMES)} · ${reviewer}`, tone: 'red' });
  }
  if (o.status === 'Approved' || o.status === 'Canceled') {
    if (o.docStatus === 'Approved') events.push({ title: 'Engineering approved', meta: `${day(step(3))} · ${pick(TIMES)} · Engineering`, tone: 'green' });
  }
  if (o.status === 'Approved') events.push({ title: 'Order approved', meta: `${day(step(4))} · ${pick(TIMES)} · Operations`, tone: 'green' });
  if (o.status === 'Canceled') events.push({ title: 'Canceled', meta: `${day(step(7))} · ${pick(TIMES)} · ${pick(CANCEL_REASONS)}`, tone: 'red' });
  if (o.status === 'Rejected') events.push({ title: 'Rejected', meta: `${day(step(3))} · ${pick(TIMES)} · ${pick(REJECT_REASONS)}`, tone: 'red' });
  if (o.status === 'Pending review') {
    events.push({
      title: 'Waiting for review',
      meta: `${o.daysInReview ?? 0} day${o.daysInReview === 1 ? '' : 's'} in queue · Operations`,
      tone: 'gray',
    });
  }
  return events;
}

function buildActivity(o: Base, rep: string, timeline: OrderEvent[], count: number): OrderActivity[] {
  const extra: Omit<OrderActivity, 'when'>[] = [
    { who: rep, what: 'Uploaded the signed contract' },
    { who: rep, what: 'Added the latest utility bill' },
    { who: 'Solarsoft', what: 'Synced the order from Solarsoft' },
    { who: rep, what: 'Called the customer to confirm the install window' },
    { who: 'Design team', what: 'Updated the panel layout' },
    { who: 'Solarsoft', what: 'Recalculated the contract value' },
    { who: rep, what: 'Emailed the proposal to the customer' },
    { who: 'Operations', what: 'Requested a site photo of the main panel' },
    { who: 'Customer', what: 'Signed the proposal' },
    { who: 'Design team', what: 'Ran the shade report' },
    { who: 'Solarsoft', what: 'Created the site record' },
    { who: rep, what: 'Left a note for Operations' },
  ];
  const fromTimeline = timeline
    .filter((e) => e.tone !== 'gray')
    .map((e) => {
      const [when, , by] = e.meta.split(' · ');
      return { who: by?.replace(/^by /, '') ?? 'Hub 360', what: e.title, when };
    });
  const list = [...fromTimeline];
  let i = 0;
  while (list.length < count) {
    const e = extra[(i + Number(o.id)) % extra.length];
    list.push({ ...e, when: formatDay(addDays(o.created, Math.min(i % 5, Math.max(0, ageInDays(o.created))))) });
    i++;
  }
  return list.slice(0, count);
}

function complete(o: Base, overrides: Partial<Order> = {}, activityCount?: number): Order {
  const place = CITIES.find((c) => c.city === o.city) ?? CITIES[0];
  const panelCount = Math.round((o.systemKw * 1000) / 400);
  const rep = overrides.rep ?? pick(REPS);
  const reviewer = pick(REVIEWERS);
  const timeline = overrides.timeline ?? buildTimeline(o, reviewer);
  const order: Order = {
    ...o,
    street: `${between(100, 9899)} ${pick(STREETS)}`,
    zip: place.zip,
    phone: phoneFor(place.area),
    rep,
    roof: `${o.type === 'Commercial' ? pick(['flat TPO', 'standing seam metal', 'ground mount']) : pick(ROOFS)} · ${pick(FACING)}`,
    panels: `${panelCount} × 400 W`,
    inverter: o.type === 'Commercial' ? pick(['String inverters', 'Central inverter']) : pick(['Microinverters', 'Microinverters', 'String inverter']),
    contractValue: Math.round(o.systemKw * (o.type === 'Commercial' ? 2300 : 2900)),
    financing: o.type === 'Commercial' ? pick(['Cash', 'Loan · 10 yr', 'PPA · 25 yr']) : pick(FINANCING),
    proposalId: String(15000 + (Number(o.id) % 1000) * 7),
    siteId: String(4000 + (Number(o.id) % 900)),
    utility: place.utility,
    timeline,
    activity: [],
    ...overrides,
  };
  order.activity = overrides.activity ?? buildActivity(o, order.rep, order.timeline, activityCount ?? between(4, 14));
  return order;
}

// ---------- the eight Figma rows (19:1902 … 19:2063) ----------

const figmaRows: Base[] = [
  { id: '2241', customer: 'Marisol Vega', city: 'Fresno', type: 'Residential', status: 'Canceled', docStatus: 'Approved', created: '2026-12-02', systemKw: 8.4 },
  { id: '2240', customer: 'Kenji Watanabe', city: 'Bakersfield', type: 'Residential', status: 'Pending review', docStatus: 'In review', created: '2026-12-02', systemKw: 6.1, daysInReview: 0 },
  { id: '2238', customer: 'Bright Acres Farm', city: 'Visalia', type: 'Commercial', status: 'Approved', docStatus: 'Approved', created: '2026-12-01', systemKw: 42.0 },
  { id: '2236', customer: 'Dana Whitfield', city: 'Clovis', type: 'Residential', status: 'Pending review', docStatus: 'Not started', created: '2026-11-30', systemKw: 7.2, daysInReview: 2 },
  { id: '2233', customer: 'Ortega Dental Group', city: 'Fresno', type: 'Commercial', status: 'Approved', docStatus: 'Approved', created: '2026-11-29', systemKw: 18.5 },
  { id: '2231', customer: 'Priya Raman', city: 'Madera', type: 'Residential', status: 'Rejected', docStatus: 'Approved', created: '2026-11-28', systemKw: 5.8 },
  { id: '2229', customer: 'Lucas Brennan', city: 'Hanford', type: 'Residential', status: 'Pending review', docStatus: 'In review', created: '2026-11-27', systemKw: 9.9, daysInReview: 5 },
  { id: '2227', customer: 'Valley Self Storage', city: 'Tulare', type: 'Commercial', status: 'Approved', docStatus: 'Approved', created: '2026-11-26', systemKw: 36.3 },
];

/** Order 2241 as drawn in the drawer (Figma 19:2410) */
const order2241Overrides: Partial<Order> = {
  street: '1482 E Shields Ave',
  zip: '93704',
  phone: '(559) 555‑0142',
  rep: 'Neal Uppal',
  roof: 'comp shingle · south',
  panels: '21 × 400 W',
  inverter: 'Microinverters',
  contractValue: 24360,
  financing: 'Loan · 20 yr',
  timeline: [
    { title: 'Submitted', meta: 'Dec 2 · 9:14 AM · by Sales portal', tone: 'teal' },
    { title: 'Document approved', meta: 'Dec 3 · 2:40 PM · Ram Krishna', tone: 'green' },
    { title: 'Engineering approved', meta: 'Dec 5 · 11:02 AM · Engineering', tone: 'green' },
    { title: 'Canceled', meta: 'Dec 9 · 4:18 PM · customer request', tone: 'red' },
  ],
};

// ---------- generated rows ----------

const TOTAL = 1445;
const TARGET = { Approved: 812, 'Pending review': 498, Rejected: 82, Canceled: 53 } as const;
const PENDING_OVER_7_DAYS = 37;

function generate(): Order[] {
  const orders: Order[] = figmaRows.map((r) => complete(r, r.id === '2241' ? order2241Overrides : {}, r.id === '2241' ? 12 : undefined));

  // Status pool for the remaining rows, with the exact totals
  const remaining: Record<OrderStatus, number> = { ...TARGET };
  for (const r of figmaRows) remaining[r.status]--;
  const pool = shuffle(
    (Object.keys(remaining) as OrderStatus[]).flatMap((s) => Array.from({ length: remaining[s] }, () => s)),
  );

  // Dates: from Nov 26 backwards, 14–22 orders a day; ids step down by 1, sometimes 2
  let id = 2226;
  let date = '2026-11-26';
  let leftToday = between(10, 14); // Nov 26 already has one Figma row
  const pendingRecent = figmaRows.filter((r) => r.status === 'Pending review').length;
  let pendingOld = 0;
  let pendingSeen = pendingRecent;
  const pendingTotal = TARGET['Pending review'];

  for (const status of pool) {
    if (leftToday === 0) {
      date = addDays(date, -1);
      leftToday = between(14, 22);
    }
    leftToday--;
    const type: OrderType = rand() < 0.22 ? 'Commercial' : 'Residential';
    const place = pick(CITIES);
    const customer = type === 'Commercial' ? `${pick(BUSINESS_A)} ${pick(BUSINESS_B)}` : `${pick(FIRST)} ${pick(LAST)}`;
    const systemKw = type === 'Commercial' ? between(150, 800) / 10 : between(38, 142) / 10;

    let docStatus: DocStatus;
    if (status === 'Approved') docStatus = 'Approved';
    else if (status === 'Pending review') docStatus = pick(['In review', 'In review', 'Not started', 'Approved'] as const);
    else if (status === 'Rejected') docStatus = pick(['Approved', 'Rejected', 'Rejected'] as const);
    else docStatus = pick(['Approved', 'Not started', 'In review'] as const);

    let daysInReview: number | undefined;
    if (status === 'Pending review') {
      // Exactly PENDING_OVER_7_DAYS of the pending orders have waited more than 7 days
      pendingSeen++;
      const needOld = PENDING_OVER_7_DAYS - pendingOld;
      const left = pendingTotal - pendingSeen + 1;
      const age = ageInDays(date);
      const makeOld = needOld > 0 && age >= 8 && (needOld >= left || rand() < needOld / left);
      if (makeOld) pendingOld++;
      daysInReview = makeOld ? Math.min(age, between(8, 21)) : Math.min(age, between(0, 7));
    }

    orders.push(
      complete({ id: String(id), customer, city: place.city, type, status, docStatus, created: date, systemKw, daysInReview }),
    );
    id -= rand() < 0.25 ? 2 : 1;
  }
  return orders;
}

/** All 1,445 orders, newest first */
export const orders: Order[] = generate();

if (import.meta.env?.DEV && orders.length !== TOTAL) {
  console.warn(`orders.ts: expected ${TOTAL} orders, got ${orders.length}`);
}

export function getOrder(id: string | undefined) {
  return id ? orders.find((o) => o.id === id) : undefined;
}
