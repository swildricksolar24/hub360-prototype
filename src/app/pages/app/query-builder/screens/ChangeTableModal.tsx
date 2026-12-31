/*
 * Change table: 04's Source step opens a connected database's tables over the page, instead of leaving for 03 (not in
 * Figma). Only order_list has a working model in the prototype, so the other tables are listed but can't be picked.
 */
import { useState } from 'react';
import { AppModal } from '../../../../components/AppModal';
import { Badge } from '../../../../../components/Badge/Badge';
import { RadioButton } from '../../../../../components/RadioButton/RadioButton';
import { SearchInput } from '../../../../../components/SearchBar/SearchBar';
import { MODEL_TABLE, schemasSeen, tablesIn, tableStatus, type SchemaName } from '../data/sourceTables';
import { SchemaSwitch } from './SchemaSwitch';
import styles from './ChangeTableModal.module.css';

export function ChangeTableModal({
  open,
  onClose,
  connection,
  schemas,
}: {
  open: boolean;
  onClose: () => void;
  /** The connection's name */
  connection: string;
  /** The schemas it lets Hub 360 see (null = all) */
  schemas: string[] | null;
}) {
  return (
    <AppModal
      open={open}
      onClose={onClose}
      title="Change table"
      description={`Pick the table in ${connection} this model reads from.`}
      primaryAction={{ label: 'Use this table', onClick: onClose }}
    >
      <TablePicker schemas={schemasSeen(schemas)} />
    </AppModal>
  );
}

function TablePicker({ schemas }: { schemas: SchemaName[] }) {
  // Opens on the schema with the current table
  const [schema, setSchema] = useState<SchemaName>(schemas.find(s => tablesIn(s).some(t => t.name === MODEL_TABLE)) ?? schemas[0]);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = tablesIn(schema).filter(t => !q || t.name.includes(q) || t.description.toLowerCase().includes(q));

  return (
    <div className={styles.picker}>
      <div className={styles.toolbar}>
        <SchemaSwitch schemas={schemas} value={schema} onChange={setSchema} />
        <SearchInput
          className={styles.search}
          aria-label="Search tables"
          placeholder="Search tables"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      <p className={`text-small-regular ${styles.weak}`}>
        This prototype only has a working model for {MODEL_TABLE}, so the other tables can’t be picked yet.
      </p>
      {/* Focusable, so the keyboard can scroll past the tables that can't be picked */}
      <div className={styles.list} role="radiogroup" aria-label={`Tables in ${schema}`} tabIndex={0}>
        {shown.map(t => (
          <div key={t.name} className={styles.row}>
            <RadioButton
              className={styles.radio}
              name="s04-table"
              checked={t.name === MODEL_TABLE}
              disabled={t.name !== MODEL_TABLE}
              readOnly
              label={<span className="text-medium-semi-bold">{t.name}</span>}
              description={t.description}
            />
            <span className={`text-small-regular ${styles.weak} ${styles.fields}`}>{t.columns.length} fields</span>
            <span className={styles.status}>
              <Badge shape="pill" color={tableStatus[t.status].color}>
                {tableStatus[t.status].label}
              </Badge>
            </span>
          </div>
        ))}
        {shown.length === 0 && (
          <p className={`text-medium-regular ${styles.weak} ${styles.empty}`}>
            No tables in {schema} match “{query.trim()}”.
          </p>
        )}
      </div>
    </div>
  );
}
