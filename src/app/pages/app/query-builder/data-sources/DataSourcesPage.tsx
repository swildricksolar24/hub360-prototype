import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppModal } from '../../../../components/AppModal';
import { RecordPage } from '../../../../components/RecordPage';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { Chip } from '../../../../../components/Chip/Chip';
import { Icon } from '../../../../../components/Icon/Icon';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { SearchInput } from '../../../../../components/SearchBar/SearchBar';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { flowPath } from '../flow';
import { useFillIns, type FillIn } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { AddConnectionModal } from './AddConnectionModal';
import { ConnectionDetail } from './ConnectionDetail';
import type { DataSourcesState } from './DatabaseShortcuts';
import { connectedSources, sourceLine, statusBadge, useDataSources, useSetModelingSource, type DataSource } from './sources';
import styles from './DataSources.module.css';

const NO_FILL_INS: FillIn[] = [];

type Dialog = { editing: DataSource | null; autoTest: boolean };

/**
 * Query Builder › Data Sources (Figma "Volt redesign · Data Sources", 38:3456): the databases Hub 360 reads from.
 * Laid out as Figma's frames: a 1220px column centered in the content area, holding the Tier 3 header (breadcrumb,
 * title, Platform Workspace, whether PostgreSQL and MySQL reporting is on; no back button or actions) and, filling
 * the rest of the height, the connections on the left and the selected one's details on the right. With none, the page asks for a first
 * connection (Figma "Data Sources · No connections", 41:3001; the Helper's "No connections" switch shows it).
 * "+" opens Add database connection; a connection that passes its test is Healthy, one saved as a draft isn't active
 * until it does, and one that fails when tested again says Can't connect. Go to Data Models opens Pick a table (03) for the selected connection.
 */
export default function DataSourcesPage() {
  const navigate = useNavigate();
  const { sources, selectedId, select, save, saveAll, remove } = useDataSources();
  const setModeling = useSetModelingSource();
  const [filter, setFilter] = useState('');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [removing, setRemoving] = useState<DataSource | null>(null);

  const shown = sources;
  const query = filter.trim().toLowerCase();
  const listed = query ? shown.filter(s => `${s.name} ${s.host} ${s.database}`.toLowerCase().includes(query)) : shown;
  const selected = shown.find(s => s.id === selectedId) ?? shown[0] ?? null;

  // The Helper: the databases Hub 360 is already connected to (Solartopps (Test) leads into the walkthrough's 03–08)
  const fillIns = useMemo(
    () => [{ label: 'Add the connected databases (Solartopps, HRMS)', apply: () => saveAll(connectedSources()) }],
    [saveAll],
  );
  useFillIns('ds-page', dialog ? NO_FILL_INS : fillIns); // the dialog has its own

  const add = () => setDialog({ editing: null, autoTest: false });

  // The Helper's "Add a database" shortcuts (DatabaseShortcuts.tsx) reach the page through the router's state: open the
  // form, or close it and clear the filter so the new connection shows. It's then cleared, so a reload doesn't do it again.
  const { pathname, state } = useLocation();
  const request = (state as DataSourcesState)?.addDatabase;
  useEffect(() => {
    if (!request) return;
    setDialog(request === 'form' ? { editing: null, autoTest: false } : null);
    setFilter('');
    navigate(pathname, { replace: true, state: null });
  }, [request, pathname, navigate]);

  const saved = (source: DataSource, how: 'tested' | 'draft') => {
    setDialog(null);
    save(source);
    setFilter('');
    if (how === 'tested') showToast(`Connected to ${source.name}`, { body: 'Pick a table to model next.' });
    else showToast(`Saved “${source.name}” as a draft`, { body: 'It isn’t active until it passes a test.' });
  };

  const model = (source: DataSource) => {
    // Figma's walkthrough source keeps its sample data; any other connection becomes the one Pick a table reads
    setModeling(source.id === 'solartopps-test' ? null : source);
    navigate(flowPath('03'));
  };

  return (
    <div className={styles.frame}>
      <RecordPage
        title="Data Sources"
        icon="data"
        iconSize={45} // Figma draws 65; this icon is a solid square, so it looks too heavy at that size
        roomyHeader
        breadcrumb={[{ label: 'Query Builder' }]}
        tag={
          <Chip size="small" tabIndex={-1}>
            Platform Workspace
          </Chip>
        }
        labels={[
          // As in every Figma frame, whatever is connected
          { label: 'PostgreSQL', value: 'Reporting enabled' },
          { label: 'MySQL', value: 'Reporting enabled' },
        ]}
        actions={null}
        hideBack
        hideSubMenu
        sections={[
          {
            id: 'connections',
            label: 'Connections',
            content: (
              <div className={styles.panels}>
                <section className={styles.listCard} aria-labelledby="ds-list-title">
                  <div className={styles.listHeader}>
                    <h2 id="ds-list-title" className={`text-large-bold ${styles.strongText}`}>
                      Database connections ({shown.length})
                    </h2>
                    <div className={styles.listActions}>
                      <IconButton size="medium" icon="in-process" label="Refresh connections" onClick={() => showToast('Connections refreshed', { type: 'info' })} />
                      {/* Not in Figma (its frames add only the first connection): without it a second can't be added */}
                      <IconButton size="medium" icon="plus" label="Add a database connection" onClick={add} />
                    </div>
                  </div>
                  <SearchInput placeholder="Filter connections" aria-label="Filter connections" value={filter} onChange={e => setFilter(e.target.value)} />
                  {listed.length > 0 ? (
                    <ul className={styles.list}>
                      {listed.map(s => (
                        <li key={s.id}>
                          <button
                            type="button"
                            className={styles.row}
                            aria-pressed={s.id === selected?.id}
                            onClick={() => select(s.id)}
                          >
                            <Icon name="data" size={24} color="currentColor" className={styles.rowIcon} />
                            <TwoLineCell className={styles.rowText} title={s.name} description={sourceLine(s)} />
                            <Badge shape="pill" color={statusBadge[s.status].color}>
                              {statusBadge[s.status].label}
                            </Badge>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`text-medium-regular ${styles.listEmpty}`}>
                      {shown.length ? `No connections match “${filter.trim()}”` : 'No connections yet'}
                    </p>
                  )}
                </section>

                <section className={styles.mainCard} aria-label="Connection details">
                  {selected ? (
                    <ConnectionDetail
                      key={selected.id}
                      source={selected}
                      onEdit={() => setDialog({ editing: selected, autoTest: false })}
                      onTest={() => setDialog({ editing: selected, autoTest: true })}
                      onRemove={() => setRemoving(selected)}
                      onModel={() => model(selected)}
                    />
                  ) : (
                    // Figma local component "Empty State" (40:2286)
                    <div className={styles.empty}>
                      <span className={styles.emptyIcon}>
                        <Icon name="data" size={40} color="currentColor" />
                      </span>
                      <h2 className={`text-heading-4-bold ${styles.strongText}`}>Connect your first data source</h2>
                      <p className={`text-medium-regular ${styles.weak}`}>Add a database connection to start exploring your data.</p>
                      <Button size="medium" variant="brand" icon="plus" onClick={add}>
                        Add a database connection
                      </Button>
                    </div>
                  )}
                </section>
              </div>
            ),
          },
        ]}
      />

      {dialog && (
        <AddConnectionModal
          key={dialog.editing?.id ?? 'new'}
          editing={dialog.editing}
          autoTest={dialog.autoTest}
          onClose={() => setDialog(null)}
          onSaved={saved}
          onFailed={save}
        />
      )}

      <AppModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`${removing?.status === 'draft' ? 'Delete' : 'Disconnect'} ${removing?.name ?? 'this database'}?`}
        description={removing?.status === 'draft' ? 'This draft was never turned on, so nothing uses it.' : 'Reports and models built on it stop updating.'}
        primaryAction={{
          label: removing?.status === 'draft' ? 'Delete draft' : 'Disconnect',
          danger: true,
          onClick: () => {
            if (!removing) return;
            remove(removing.id);
            showToast(`${removing.status === 'draft' ? 'Deleted' : 'Disconnected'} ${removing.name}`, { type: 'info' });
            setRemoving(null);
          },
        }}
      >
        <p className={`text-medium-regular ${styles.weak}`}>
          {removing?.status === 'draft'
            ? 'The details you’ve filled in are deleted too.'
            : 'It leaves this list, and Hub 360 forgets its sign-in details. You can connect it again later.'}
        </p>
      </AppModal>
    </div>
  );
}
