import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Checkbox } from '../Checkbox/Checkbox';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import styles from './ModelCard.module.css';

export type ModelCardField = {
  name: string;
  /** Column type shown on the right (int, text, date…). */
  type: string;
  selected: boolean;
  /** Join key: tinted row with a link icon. */
  isKey?: boolean;
};

export type ModelCardProps = {
  /** The model's table name (Figma: order_list, site_master). */
  name: string;
  fields: ModelCardField[];
  onToggleField?: (name: string) => void;
  /** Shows a remove button in the header. */
  onRemove?: () => void;
  /** Pointer down on the header: start moving the card. */
  onDragStart?: (e: ReactPointerEvent<HTMLDivElement>) => void;
  /** While the card is being moved (lifts it). */
  dragging?: boolean;
  style?: CSSProperties;
  className?: string;
};

/**
 * Figma DB "Model card" on the query canvas (15:1603): a header with the table name and selected/total count, then one
 * Volt Checkbox row per field. Volt has no equivalent, so it is built from Checkbox, Icon and IconButton on Volt tokens.
 * Each row carries `data-field`, so a page can measure where a join line should meet it.
 */
export function ModelCard({ name, fields, onToggleField, onRemove, onDragStart, dragging, style, className }: ModelCardProps) {
  const selected = fields.filter(f => f.selected).length;
  return (
    <div
      role="group"
      aria-label={`Model ${name}`}
      className={[styles.card, className].filter(Boolean).join(' ')}
      data-dragging={dragging || undefined}
      style={style}
    >
      <div className={styles.header} onPointerDown={onDragStart} data-draggable={onDragStart ? true : undefined}>
        <Icon name="table" size={20} color="currentColor" />
        <span className={`text-small-bold ${styles.name}`}>{name}</span>
        <span className={`text-tiny-semi-bold ${styles.count}`}>
          {selected}/{fields.length}
        </span>
        {onRemove && (
          <IconButton
            size="small"
            icon="close-small"
            label={`Remove ${name} from the query`}
            className={styles.remove}
            onPointerDown={e => e.stopPropagation()}
            onClick={onRemove}
          />
        )}
      </div>
      <ul className={styles.fields}>
        {fields.map(f => (
          <li key={f.name} data-field={f.name} className={styles.row} data-key={f.isKey || undefined}>
            <Checkbox size="small" label={f.name} checked={f.selected} onChange={() => onToggleField?.(f.name)} className={styles.check} />
            {f.isKey && <Icon name="link-add" size={16} color="currentColor" label="Join key" className={styles.keyIcon} />}
            <span className={`text-tiny-regular ${styles.type}`}>{f.type}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
