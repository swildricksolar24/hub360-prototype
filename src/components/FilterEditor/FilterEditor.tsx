import { useState } from 'react';
import { Button } from '../Button/Button';
import { Dropdown } from '../Dropdown/Dropdown';
import { TextInput } from '../TextInput/TextInput';
import styles from './FilterEditor.module.css';

export type FilterDraft = { field: string; op: string; value: string };

export type FilterEditorProps = {
  /** Fields that can be filtered: value = field ref, label = shown name, type = int | text | date. */
  fields: { value: string; label: string; type: string }[];
  /** Conditions for a field type. */
  opsFor: (type: string) => string[];
  /** Known values for a field (offered as a Dropdown), or null for free text. */
  valuesFor?: (field: string) => string[] | null;
  /** The filter being edited; leave out to add a new one. */
  initial?: FilterDraft;
  onApply: (draft: FilterDraft) => void;
  onCancel: () => void;
  className?: string;
};

const noValue = (op: string) => op === 'is empty' || op === 'is not empty';

/**
 * The inline filter form in Query settings, opened from "+ Add filter" or a filter (Figma DB 15:1825 shows the filter;
 * the form is the prototype's). Field, Condition and Value are Volt Dropdowns (Value is a TextInput for free text),
 * then Cancel and Add / Update buttons.
 */
export function FilterEditor({ fields, opsFor, valuesFor, initial, onApply, onCancel, className }: FilterEditorProps) {
  const [draft, setDraft] = useState<FilterDraft>(initial ?? { field: '', op: '', value: '' });
  const field = fields.find(f => f.value === draft.field);
  const ops = field ? opsFor(field.type) : [];
  const values = draft.field && valuesFor ? valuesFor(draft.field) : null;
  const complete = Boolean(draft.field && draft.op && (noValue(draft.op) || draft.value.trim()));

  return (
    <form
      className={[styles.editor, className].filter(Boolean).join(' ')}
      aria-label={initial ? 'Edit filter' : 'Add filter'}
      onSubmit={e => {
        e.preventDefault();
        if (complete) onApply(draft);
      }}
    >
      <Dropdown
        size="small"
        label="Field"
        placeholder="Field"
        value={draft.field || null}
        options={fields.map(f => ({ value: f.value, label: f.label }))}
        onChange={v => {
          const next = fields.find(f => f.value === v);
          const nextOps = next ? opsFor(next.type) : [];
          setDraft({ field: v as string, op: nextOps.includes(draft.op) ? draft.op : (nextOps[0] ?? ''), value: '' });
        }}
      />
      <Dropdown
        size="small"
        label="Condition"
        placeholder="Condition"
        disabled={!field}
        value={draft.op || null}
        options={ops.map(o => ({ value: o, label: o }))}
        onChange={v => setDraft({ ...draft, op: v as string })}
      />
      {!noValue(draft.op) &&
        (values ? (
          <Dropdown
            size="small"
            label="Value"
            placeholder="Value"
            disabled={!field}
            value={draft.value || null}
            options={values.map(v => ({ value: v, label: v }))}
            onChange={v => setDraft({ ...draft, value: v as string })}
          />
        ) : (
          <TextInput
            label="Value"
            placeholder="Value"
            disabled={!field}
            value={draft.value}
            inputMode={field?.type === 'int' ? 'numeric' : undefined}
            onChange={e => setDraft({ ...draft, value: e.target.value })}
          />
        ))}
      <div className={styles.actions}>
        <Button size="medium" variant="text" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="medium" variant="brand" type="submit" disabled={!complete}>
          {initial ? 'Update' : 'Add'}
        </Button>
      </div>
    </form>
  );
}
