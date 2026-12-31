import { useState } from 'react';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn } from '../../../../../components/DataTable/DataTable';
import type { DataSort } from '../../../../../components/DataHeader/DataHeader';
import { Message } from '../../../../../components/Message/Message';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { encryptionLabel, engineName, tablesIn } from './connectionTest';
import { statusBadge, type DataSource } from './sources';
import styles from './DataSources.module.css';

// Figma: three equal columns, each with sort icons
const columns: DataColumn[] = [
  { key: 'schema', label: 'Allowed schema', width: 'fill' },
  { key: 'tables', label: 'Tables', width: 'fill' },
  { key: 'access', label: 'Access', width: 'fill' },
];
/** Not in Figma: opens a schema's tables in Data Models. Only once the connection is healthy, since nothing can be read before. */
const viewColumn: DataColumn = { key: 'view', label: 'View', labelHidden: true, sortable: false, width: 170, align: 'end', flush: true };

/**
 * The selected connection on the Data Sources page (Figma local component "Connection Detail", 51:3211): its name,
 * status and engine / host line with its actions, its facts, the allowed schemas and, once it's healthy, the next
 * step. A draft ends with a "Not tested yet" notice and swaps Test again and Edit for Edit and Test connection. One that no longer
 * connects says why and makes Edit the main action (not in Figma).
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
  onViewSchema,
}: {
  source: DataSource;
  onEdit: () => void;
  onTest: () => void;
  onRemove: () => void;
  onModel: () => void;
  onViewSchema: (schema: string) => void;
}) {
  const [sort, setSort] = useState<DataSort>();
  const healthy = source.status === 'healthy';
  const draft = source.status === 'draft';
  const lastTest = healthy
    ? `Last tested ${source.lastTested ?? 'just now'}`
    : draft
      ? `Saved as a draft, ${source.failure ? 'last test failed' : 'not tested'}`
      : 'Last test failed';
  const where = [source.type ? engineName(source.type) : null, source.host ? source.host + (source.port ? `:${source.port}` : '') : null];

  return (
    <div className={styles.detail}>
      <div className={styles.detailHeader}>
        <div className={styles.detailTitle}>
          <div className={styles.nameRow}>
            <h2 className={`text-heading-4-bold ${styles.strongText}`}>{source.name}</h2>
            <Badge shape="pill" color={statusBadge[source.status].color}>
              {statusBadge[source.status].label}
            </Badge>
          </div>
          <p className={`text-small-regular ${styles.weak}`}>
            {[...where, lastTest].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className={styles.detailActions}>
          {!draft ? (
            <>
              <Button size="medium" variant="outline" onClick={onTest}>
                Test again
              </Button>
              <Button size="medium" variant={healthy ? 'outline' : 'brand'} onClick={onEdit}>
                Edit
              </Button>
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
          {/* Figma: a ••• menu whose only action is Remove connection, and none on a draft. It asks first, then takes it off the list. */}
          <Button size="medium" variant="red-outline" onClick={onRemove}>
            {draft ? 'Delete draft' : 'Disconnect'}
          </Button>
        </div>
      </div>

      {!healthy && source.failure && (
        <Message
          type="error"
          title={draft ? 'Last test failed' : 'Hub 360 can’t connect to this database'}
          body={`${source.failure} ${draft ? 'The connection isn’t active until it passes.' : 'Reports built on it won’t update until it’s fixed.'}`}
        />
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
        columns={healthy ? [...columns, viewColumn] : columns}
        rows={sortSchemas(source.schemas, sort)}
        sort={sort}
        onSortChange={key =>
          setSort(sort?.key === key && sort.direction === 'ascending' ? { key, direction: 'descending' } : { key, direction: 'ascending' })
        }
        rowLabel={r => r.id}
        empty={<p className={`text-medium-regular ${styles.weak}`}>{!draft ? 'No schemas picked yet.' : 'You pick the schemas once this connection passes its test.'}</p>}
        cells={r => ({
          schema: <TwoLineCell title={r.id} description="Read-only" />,
          tables: !draft ? `${tablesIn(r.id)} tables` : 'Not read yet',
          access: healthy ? 'Readable' : draft ? 'Not tested' : 'Can’t read',
          view: (
            <Button size="medium" variant="outline" aria-label={`View schema ${r.id} in Data Models`} onClick={() => onViewSchema(r.id)}>
              View schema
            </Button>
          ),
        })}
      />

      {/* Last, where a healthy connection has its next step (Figma puts it under the name). A failed test stays up there. */}
      {!healthy && !source.failure && (
        <Message type="caution" title="Not tested yet" body="This connection is saved but not active. Test it to turn it on for reporting." />
      )}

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
