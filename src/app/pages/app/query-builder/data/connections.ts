/*
 * The databases Hub 360 is already connected to (Figma 02's "Already connected" card, 11:1285). The walkthrough lists
 * them on 02; New Query offers them on its first screen, "Choose a database", as the alternative to connecting a new
 * one.
 */

export type ExistingConnection = {
  id: string;
  name: string;
  engine: 'PostgreSQL' | 'MySQL';
  /** The schemas Hub 360 can see, out of 03's orders_mgmt / sales_mgmt / user_mgmt */
  schemas: string[];
  /** Walkthrough only: the page 02 opens for it (only Solartopps (Test) has one) */
  path?: string;
  /** Whether the prototype has sample tables for it (orders_mgmt.order_list). New Query can't use one without. */
  sample: boolean;
};

export const existingConnections: ExistingConnection[] = [
  {
    id: 'solartopps-test',
    name: 'Solartopps (Test)',
    engine: 'PostgreSQL',
    schemas: ['orders_mgmt', 'sales_mgmt', 'user_mgmt'],
    path: '/app/query-builder/data-sources/solartopps',
    sample: true,
  },
  { id: 'solartopps-db', name: 'SolarTopps DB', engine: 'PostgreSQL', schemas: ['orders_mgmt', 'sales_mgmt'], sample: true },
  { id: 'hrms-test', name: 'HRMS Test DB', engine: 'MySQL', schemas: ['user_mgmt'], sample: false },
];

/** "PostgreSQL · 3 schemas" */
export const connectionDetail = (c: Pick<ExistingConnection, 'engine' | 'schemas'>) =>
  `${c.engine} · ${c.schemas.length} ${c.schemas.length === 1 ? 'schema' : 'schemas'}`;
