import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../../components/Button/Button';
import { DataTable, type DataColumn, type DataSort } from '../../../../../components/DataTable/DataTable';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { Status } from '../../../../../components/Status/Status';
import { TwoLineCell } from '../../../../../components/TwoLineCell/TwoLineCell';
import { engineName, tablesIn } from '../data-sources/connectionTest';
import { connectedSources, useDataSources, useOpenTables, type DataSource } from '../data-sources/sources';
import { modelSchema } from '../data/sourceTables';
import { flowPath } from '../flow';
import { MODEL_SOURCE_KEY, type ModelSource } from '../prototype/run';
import { useFlowState } from '../prototype/store';
import { DataModelsHome } from './DataModelsFrame';
import styles from './DataModelsPage.module.css';

type SchemaRow = { id: string; schema: string; tables: number; source: DataSource };

const COLUMNS: DataColumn[] = [
  { key: 'schema', label: 'Schema', width: 'fill', minWidth: 140 },
  { key: 'database', label: 'Database', width: 'fill', minWidth: 160 },
  { key: 'tables', label: 'Tables', width: 130, minWidth: 100 },
  { key: 'view', label: 'View', labelHidden: true, sortable: false, width: 170, align: 'end', flush: true },
];

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** By database, in Data Sources' order, until a column is sorted */
function sortRows(rows: SchemaRow[], sort: DataSort | undefined) {
  if (!sort) return rows;
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (sort.key === 'tables') return sign * (a.tables - b.tables);
    return sign * (sort.key === 'database' ? a.source.name.localeCompare(b.source.name) : a.schema.localeCompare(b.schema));
  });
}

/**
 * Query Builder › Data Models, its first page (not in Figma, which opens on one model): every schema Hub 360 can read, in
 * all the connected databases. One opens its tables (03), where a model starts. A model already started is listed on top.
 */
export default function DataModelsPage() {
  const navigate = useNavigate();
  const openTables = useOpenTables();
  const { sources } = useDataSources();
  const [model] = useFlowState<ModelSource | null>(MODEL_SOURCE_KEY, null);
  const [published] = useFlowState<boolean>('04.published', false);
  const [sort, setSort] = useState<DataSort>();

  const healthy = sources.filter(s => s.status === 'healthy');
  // With none, this only shows among the Helper's sample screens, which read Figma's database
  const databases = healthy.length ? healthy : connectedSources().slice(0, 1);
  const failed = sources.filter(s => s.status === 'failed').map(s => s.name);
  const rows = databases.flatMap(source =>
    source.schemas.map((schema): SchemaRow => ({ id: `${source.id}/${schema}`, schema, tables: tablesIn(schema), source })),
  );

  return (
    <DataModelsHome
      labels={[
        { label: 'Databases', value: String(databases.length) },
        { label: 'Schemas', value: String(rows.length) },
        { label: 'Tables', value: String(rows.reduce((n, r) => n + r.tables, 0)) },
        { label: 'Models', value: model ? (published ? '1 published' : '1 draft') : 'None yet' },
      ]}
    >
        {model && (
          <section className={`${styles.card} ${styles.model}`} aria-labelledby="data-models-order-list">
            <div className={styles.modelText}>
              <div className={styles.modelName}>
                <h2 id="data-models-order-list" className={`text-large-bold ${styles.strong}`}>
                  Order list
                </h2>
                <Status active={published}>{published ? 'Published' : 'Draft'}</Status>
              </div>
              <p className={`text-small-regular ${styles.weak}`}>{`Your model · ${model.name} · ${modelSchema(model.schemas)}.order_list`}</p>
            </div>
            <Button size="medium" variant="outline" onClick={() => navigate(flowPath('04'))}>
              Open model
            </Button>
          </section>
        )}

        <section className={styles.card} aria-labelledby="data-models-schemas">
          <div className={styles.cardHead}>
            <h2 id="data-models-schemas" className={`text-large-bold ${styles.strong}`}>
              Schemas ({rows.length})
            </h2>
            <p className={`text-small-regular ${styles.weak}`}>Open one to pick a table to model.</p>
          </div>
          <DataTable<SchemaRow>
            aria-label="Schemas in your connected databases"
            columns={COLUMNS}
            rows={sortRows(rows, sort)}
            rowLabel={r => `${r.schema} in ${r.source.name}`}
            sort={sort}
            onSortChange={key =>
              setSort(s => ({ key, direction: s?.key === key && s.direction === 'ascending' ? 'descending' : 'ascending' }))
            }
            rowProps={r => ({
              className: styles.row,
              onClick: e => {
                if (!(e.target as Element).closest('button')) openTables(r.source, r.schema);
              },
            })}
            empty="No schemas picked yet. Edit the connection in Data Sources to choose some."
            cells={r => ({
              schema: (
                // The click bubbles to the row's own handler
                <Hyperlink size="small" href="#" onClick={e => e.preventDefault()}>
                  {r.schema}
                </Hyperlink>
              ),
              database: <TwoLineCell title={r.source.name} description={engineName(r.source.type)} />,
              tables: count(r.tables, 'table'),
              view: (
                <Button size="medium" variant="outline" aria-label={`View schema ${r.schema} in ${r.source.name}`} onClick={() => openTables(r.source, r.schema)}>
                  View schema
                </Button>
              ),
            })}
          />
        </section>

        {healthy.length > 0 && failed.length > 0 && (
          <p className={`text-small-regular ${styles.note}`}>
            {`${failed.join(', ')} can’t connect right now, so ${failed.length === 1 ? 'its' : 'their'} schemas aren’t listed. Fix it in Data Sources.`}
          </p>
        )}
    </DataModelsHome>
  );
}
