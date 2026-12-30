import { useMemo } from 'react';
import { NEW_QUERY_PATH, REPORTS_PATH } from '../flow';
import { NEW_QUERY_STORAGE, useFlowState, useSavedFlow, WALKTHROUGH_STORAGE } from './store';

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
export type ListedReport = SavedReport & { path: string };

const REPORTS_KEY = 'reports.list';
const NONE: SavedReport[] = [];

export const reportSlug = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'report';

export const reportPath = (id: string) => `${REPORTS_PATH}/${id}`;

/** The reports published from the Query Builder pages, and adding one. For screens in the walkthrough's run. */
export function useReports() {
  const [reports, setReports] = useFlowState<SavedReport[]>(REPORTS_KEY, NONE);
  const add = (report: SavedReport) => setReports(list => [report, ...list.filter(r => r.id !== report.id)]);
  return { reports, add };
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
    const other: ListedReport = { ...(JSON.parse(fromNewQuery) as SavedReport), path: `${NEW_QUERY_PATH}/report` };
    return [...own, other].sort((a, b) => b.at.localeCompare(a.at));
  }, [reports, fromNewQuery]);
}

/** For the app shell, outside the run's data: the names of the reports by id, so their tabs go by name */
export function useReportNames(): Record<string, string> {
  const json = useSavedFlow(WALKTHROUGH_STORAGE, values => JSON.stringify(((values[REPORTS_KEY] as SavedReport[]) ?? NONE).map(r => [r.id, r.name])));
  return useMemo(() => Object.fromEntries(JSON.parse(json) as [string, string][]), [json]);
}
