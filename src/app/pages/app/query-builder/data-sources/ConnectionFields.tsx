import { useId, useState } from 'react';
import { Button } from '../../../../../components/Button/Button';
import { Checkbox } from '../../../../../components/Checkbox/Checkbox';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { NumericInput } from '../../../../../components/NumericInput/NumericInput';
import { dbTypes, encryptionOptions, encryptionSummary, type Connection, type SchemaChoice } from './connectionTest';
import styles from './ConnectionFields.module.css';

/*
 * The parts Connect a database (02) and the Add database connection dialog share beyond the test itself: the fields
 * most people never change (port and TLS mode), and the choice of schemas once the test has found them.
 */

/**
 * Port and TLS mode, filled in already and closed. The line beside the button says what's set, so nobody has to open
 * it to check. It opens by itself when one of the two needs fixing, or when `reveal` says they're worth a look (the
 * host didn't answer, which a wrong port also causes).
 */
export function AdvancedFields({
  conn,
  onChange,
  errors,
  reveal = false,
}: {
  conn: Connection;
  onChange: (patch: Partial<Connection>) => void;
  errors: { port?: string; encryption?: string };
  reveal?: boolean;
}) {
  const [opened, setOpened] = useState(false);
  const id = useId();
  const forced = reveal || !!errors.port || !!errors.encryption;
  const open = opened || forced;

  return (
    <div className={styles.advanced}>
      <div className={styles.advancedHeader}>
        <Button
          size="medium"
          variant="outline"
          icon={open ? 'chevron-up' : 'chevron-down'}
          iconPosition="right"
          aria-expanded={open}
          aria-controls={id}
          disabled={forced}
          onClick={() => setOpened(!open)}
        >
          Advanced
        </Button>
        {!open && (
          <span className={`text-small-regular ${styles.weak}`}>
            {conn.port ? `Port ${conn.port}` : 'Standard port'}, {encryptionSummary(conn.encryption)}
          </span>
        )}
      </div>
      <div id={id} className={styles.advancedFields} hidden={!open}>
        <NumericInput
          label="Port"
          placeholder={dbTypes.find(t => t.value === conn.type)?.port ?? 'Port'}
          min={1}
          max={65535}
          value={conn.port ? Number(conn.port) : null}
          onValueChange={v => onChange({ port: v === null ? '' : String(v) })}
          decrementLabel="Port down"
          incrementLabel="Port up"
          error={errors.port}
        />
        <Dropdown
          label="TLS mode"
          placeholder="Choose encryption…"
          options={encryptionOptions}
          value={conn.encryption || null}
          onChange={v => onChange({ encryption: v as string })}
          error={errors.encryption}
        />
      </div>
    </div>
  );
}

/** The schemas the test found, as checkbox tiles (Figma 02's schema tiles) */
export function SchemaPicker({
  found,
  picked,
  onChange,
  error,
}: {
  found: SchemaChoice[];
  picked: string[];
  onChange: (schemas: string[]) => void;
  error?: string;
}) {
  return (
    <>
      <div className={styles.schemas} role="group" aria-label="Schemas">
        {found.map(s => {
          const checked = picked.includes(s.name);
          return (
            <div key={s.name} className={styles.tile} data-checked={checked || undefined}>
              <Checkbox
                size="small"
                checked={checked}
                error={!!error}
                // Kept in the database's order, whichever is ticked first
                onChange={e =>
                  onChange(found.map(x => x.name).filter(n => (n === s.name ? e.target.checked : picked.includes(n))))
                }
                label={
                  <span className={styles.schemaLabel}>
                    <span className={`text-medium-semi-bold ${styles.strong}`}>{s.name}</span>
                    <span className="text-small-regular">{s.tables} tables</span>
                  </span>
                }
              />
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className={`text-small-regular ${styles.error}`}>
          {error}
        </p>
      )}
    </>
  );
}
