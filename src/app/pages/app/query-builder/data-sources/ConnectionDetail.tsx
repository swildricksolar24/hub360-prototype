import { useState } from 'react';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn } from '../../../../../components/DataTable/DataTable';
import type { DataSort } from '../../../../../components/DataHeader/DataHeader';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { Message } from '../../../../../components/Message/Message';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { RowMenu } from '../../inventory/record/RowMenu';
import { encryptionLabel, engineName, tablesIn } from './connectionTest';
import type { DataSource } from './sources';
import styles from './DataSources.module.css';

// Figma: three equal columns, each with sort icons
const columns: DataColumn[] = [
  { key: 'schema', label: 'Allowed schema', width: 'fill' },
  { key: 'tables', label: 'Tables', width: 'fill' },
  { key: 'access', label: 'Access', width: 'fill' },
];

/**
 * The selected connection on the Data Sources page (Figma local component "Connection Detail", 51:3211): its name,
 * status and engine / host line with its actions, its facts, the allowed schemas and, once it's healthy, the next
 * step. A draft adds a "Not tested yet" notice and swaps the actions for Edit and Test connection.
 */
/** The schemas as table rows, in the order picked or sorted by name or table count (Access is the same for every row) */
function sortSchemas(schemas: string[], sort: DataSort | undefined) {
  const rows = schemas.map(id => ({ id }));
  if (!sort || sort.key === 'access') return rows;
  const by = sort.key === 'tables' ? (a: { id: string }, b: { id: string }) => tablesIn(a.id) - tablesIn(b.id) : (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  rows.sort(by);
  return sort.direction === 'descending' ? rows.reverse() : rows;
}

export function ConnectionDetail({
  source,
  onEdit,
  onTest,
  onRemove,
  onModel,
}: {
  source: DataSource;
  onEdit: () => void;
  onTest: () => void;
  onRemove: () => void;
  onModel: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sort, setSort] = useState<DataSort>();
  const healthy = source.status === 'healthy';
  const where = [source.type ? engineName(source.type) : null, source.host ? source.host + (source.port ? `:${source.port}` : '') : null];

  return (
    <div className={styles.detail}>
      <div className={styles.detailHeader}>
        <div className={styles.detailTitle}>
          <div className={styles.nameRow}>
            <h2 className={`text-heading-4-bold ${styles.strongText}`}>{source.name}</h2>
            <Badge shape="pill" color={healthy ? 'green' : 'black'}>
              {healthy ? 'Healthy' : 'Draft'}
            </Badge>
          </div>
          <p className={`text-small-regular ${styles.weak}`}>
            {[...where, healthy ? `Last tested ${source.lastTested ?? 'just now'}` : 'Saved as a draft, not tested'].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className={styles.detailActions}>
          {healthy ? (
            <>
              <Button size="medium" variant="outline" onClick={onTest}>
                Test again
              </Button>
              <Button size="medium" variant="outline" onClick={onEdit}>
                Edit
              </Button>
              <div className={styles.menuAnchor}>
                <IconButton size="medium" icon="more" label={`More actions for ${source.name}`} onClick={() => setMenuOpen(o => !o)} aria-expanded={menuOpen} />
                {menuOpen && (
                  <RowMenu label={source.name} items={[{ label: 'Remove connection', onSelect: onRemove }]} onClose={() => setMenuOpen(false)} />
                )}
              </div>
            </>
          ) : (
            <>
              <Button size="medium" variant="outline" onClick={onEdit}>
                Edit
              </Button>
              <Button size="medium" variant="brand" onClick={onTest}>
                Test connection
              </Button>
            </>
          )}
        </div>
      </div>

      {!healthy && (
        <Message type="caution" title="Not tested yet" body="This connection is saved but not active. Test it to turn it on for reporting." />
      )}

      <dl className={styles.facts}>
        {[
          ['Database', source.database || '—'],
          ['TLS mode', encryptionLabel(source.encryption)],
          ['Username', source.username || '—'],
          ['Password', source.password ? 'Stored encrypted' : '—'],
        ].map(([label, value]) => (
          <div key={label} className={styles.fact}>
            <dt className={`text-small-regular ${styles.weak}`}>{label}</dt>
            <dd className={`text-medium-semi-bold ${styles.strongText}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <DataTable
        aria-label={`Allowed schemas in ${source.name}`}
        columns={columns}
        rows={sortSchemas(source.schemas, sort)}
        sort={sort}
        onSortChange={key =>
          setSort(sort?.key === key && sort.direction === 'ascending' ? { key, direction: 'descending' } : { key, direction: 'ascending' })
        }
        rowLabel={r => r.id}
        empty={<p className={`text-medium-regular ${styles.weak}`}>No schemas picked yet.</p>}
        cells={r => ({
          schema: <TwoLineCell title={r.id} description="Read-only" />,
          tables: healthy ? `${tablesIn(r.id)} tables` : 'Not read yet',
          access: healthy ? 'Readable' : 'Not tested',
        })}
      />

      {healthy && (
        <div className={styles.nextStep}>
          <div className={styles.nextText}>
            <p className={`text-medium-bold ${styles.strongText}`}>Next: build a data model</p>
            <p className={`text-small-regular ${styles.weak}`}>Choose tables from this connection to use them in Query Builder.</p>
          </div>
          <Button size="medium" variant="brand" onClick={onModel}>
            Go to Data Models
          </Button>
        </div>
      )}
    </div>
  );
}
