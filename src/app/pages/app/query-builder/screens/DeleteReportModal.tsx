import { AppModal } from '../../../../components/AppModal';
import { audienceNames, type SavedReport } from '../prototype/reports';
import { showToast } from '../prototype/toast';
import styles from './ReportsPage.module.css';

export type DeleteReportModalProps = {
  /** The report to delete; null keeps the dialog closed */
  report: Pick<SavedReport, 'name' | 'query' | 'audience' | 'roles' | 'people'> | null;
  onClose: () => void;
  onDelete: () => void;
};

/** "Sales, Finance and 3 others" */
function people(names: string[]) {
  const shown = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}` : shown[0];
}

/** Asks before a published report is deleted (not in Figma): from its ••• menu in Reports, or its own page. */
export function DeleteReportModal({ report, onClose, onDelete }: DeleteReportModalProps) {
  const names = report ? audienceNames(report) : [];
  return (
    <AppModal
      open={!!report}
      onClose={onClose}
      title={`Delete ${report?.name ?? 'this report'}?`}
      description={names.length ? `${people(names)} won’t be able to open it anymore.` : 'It’s taken off Reports.'}
      primaryAction={{
        label: 'Delete report',
        danger: true,
        onClick: () => {
          if (!report) return;
          onDelete();
          showToast(`${report.name} was deleted`, { type: 'info' });
          onClose();
        },
      }}
    >
      <p className={`text-medium-regular ${styles.weak}`}>
        {`Only the report is deleted. The ${report?.query} query stays, so you can publish it again.`}
      </p>
    </AppModal>
  );
}
