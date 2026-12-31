import { useMemo } from 'react';
import { NEW_QUERY_PATH, REPORTS_PATH } from '../flow';
import { NEW_QUERY_STORAGE, patchSavedFlow, useFlowState, useSavedFlow, useStore, WALKTHROUGH_STORAGE } from './store';

/*
 * The published reports, listed in Query Builder › Reports. The ones published from the Query Builder pages are kept in
 * the walkthrough's data; New Query has one report, kept in its own (06.published), which is listed here too.
 */
export type SavedReport = {
  /** From the name, so publishing under the same name again updates the report */
  id: string;
  name: string;
  /** The query it was published from */
  query: string;
  audience: 'admins' | 'people' | 'roles';
  roles: string[];
  people: string[];
  /** When it was published (ISO) */
  at: string;
};
/** `path` opens it; `fromNewQuery`: New Query's report, kept in that run's data */
export type ListedReport = SavedReport & { path: string; fromNewQuery?: boolean };

const REPORTS_KEY = 'reports.list';
const NONE: SavedReport[] = [];

export const reportSlug = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'report';

export const reportPath = (id: string) => `${REPORTS_PATH}/${id}`;

/** Who can see a report, by name; empty when it was published to people or roles without picking any */
export function audienceNames(report: Pick<SavedReport, 'audience' | 'roles' | 'people'>) {
  if (report.audience === 'admins') return ['Admins'];
  return report.audience === 'roles' ? report.roles : report.people;
}

/** The reports published from the Query Builder pages: adding and deleting one. For screens in the walkthrough's run. */
export function useReports() {
  const [reports, setReports] = useFlowState<SavedReport[]>(REPORTS_KEY, NONE);
  const add = (report: SavedReport) => setReports(list => [report, ...list.filter(r => r.id !== report.id)]);
  const { patch } = useStore();
  const remove = (id: string) => {
    setReports(list => list.filter(r => r.id !== id));
    // The last one published (06) is also what 01's menu items can open
    patch('06.published', p => (p && reportSlug((p as { name: string }).name) === id ? null : p));
  };
  return { reports, add, remove };
}

/** New Query without its report: nothing published, and the guide's steps from publishing on (not the menu item) open again */
const REPORT_STEPS = ['publish', 'report', 'record'];
const withoutReport = (values: Record<string, unknown>) => ({
  ...values,
  '06.published': null,
  'run.done': Array.isArray(values['run.done']) ? values['run.done'].filter(id => !REPORT_STEPS.includes(id)) : [],
});

/** Deletes New Query's report from the Reports page, which sits in the other run */
export const deleteNewQueryReport = () => patchSavedFlow(NEW_QUERY_STORAGE, withoutReport);

/** Deletes New Query's report from its own page */
export function useDeleteOwnReport() {
  const { values, set } = useStore();
  return () => {
    const next = withoutReport(values);
    set('06.published', next['06.published']);
    set('run.done', next['run.done']);
  };
}

/** Everything Reports lists, newest first */
export function useListedReports(): ListedReport[] {
  const { reports } = useReports();
  const fromNewQuery = useSavedFlow(NEW_QUERY_STORAGE, values => {
    const query = values['06.query'] as { title?: string } | null | undefined;
    return values['06.published'] && query ? JSON.stringify({ ...values['06.published'], id: 'new-query', query: query.title }) : '';
  });
  return useMemo(() => {
    const own = reports.map(r => ({ ...r, path: reportPath(r.id) }));
    if (!fromNewQuery) return own;
    const other: ListedReport = { ...(JSON.parse(fromNewQuery) as SavedReport), path: `${NEW_QUERY_PATH}/report`, fromNewQuery: true };
    return [...own, other].sort((a, b) => b.at.localeCompare(a.at));
  }, [reports, fromNewQuery]);
}

/** For the app shell, outside the run's data: the names of the reports by id, so their tabs go by name */
export function useReportNames(): Record<string, string> {
  const json = useSavedFlow(WALKTHROUGH_STORAGE, values => JSON.stringify(((values[REPORTS_KEY] as SavedReport[]) ?? NONE).map(r => [r.id, r.name])));
  return useMemo(() => Object.fromEntries(JSON.parse(json) as [string, string][]), [json]);
}
