/** The eight frames of "Hub 360 · Query Builder flow — v2 redesign" (Figma 11:768), in order. */
export type FlowStep = { code: string; title: string; path: string; node: string };

export const flow: FlowStep[] = [
  { code: '01', title: 'Add the Orders menu', path: '/app/query-builder/navigation', node: '11:769' },
  { code: '02', title: 'Connect a database', path: '/app/query-builder/data-sources/new', node: '11:1191' },
  { code: '03', title: 'Pick a table to model', path: '/app/query-builder/data-sources/solartopps', node: '12:1043' },
  { code: '04', title: 'Set data rules & validate', path: '/app/query-builder/data-models/order-list', node: '12:1539' },
  { code: '05', title: 'Build the query', path: '/app/query-builder/query', node: '15:1361' },
  { code: '06', title: 'Publish the report', path: '/app/query-builder/query/publish', node: '16:1518' },
  { code: '07', title: 'Live Orders table', path: '/app/query-builder/orders', node: '19:1681' },
  { code: '08', title: 'Order detail drawer', path: '/app/query-builder/orders/2241', node: '19:2146' },
];

export function flowPath(code: string) {
  return flow.find((s) => s.code === code)!.path;
}
