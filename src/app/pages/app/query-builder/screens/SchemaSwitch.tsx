import { ButtonGroup, ButtonGroupItem } from '../../../../../components/ButtonGroup/ButtonGroup';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { tablesIn, type SchemaName } from '../data/sourceTables';

/** The most schemas that fit side by side (Figma 03 draws three); a connection with more gets a dropdown */
const MAX_BUTTONS = 3;

/** Which schema's tables are listed, on 03 and in 04's Change table dialog: each one with its table count */
export function SchemaSwitch({
  schemas,
  value,
  onChange,
  narrow = false,
}: {
  schemas: SchemaName[];
  value: SchemaName;
  onChange: (schema: SchemaName) => void;
  /** No room for three side by side: a dropdown for two or more */
  narrow?: boolean;
}) {
  if (schemas.length > (narrow ? 1 : MAX_BUTTONS)) {
    return (
      <Dropdown
        variant="button"
        size="medium"
        aria-label="Schema"
        options={schemas.map(s => ({ value: s, label: `${s} (${tablesIn(s).length})` }))}
        value={value}
        renderValue={() => `Schema: ${value} (${tablesIn(value).length})`}
        onChange={s => onChange(s as SchemaName)}
      />
    );
  }
  return (
    <ButtonGroup size="medium" aria-label="Schema">
      {schemas.map(s => (
        <ButtonGroupItem key={s} aria-pressed={s === value} onClick={() => onChange(s)}>
          {s}&nbsp;&nbsp;{tablesIn(s).length}
        </ButtonGroupItem>
      ))}
    </ButtonGroup>
  );
}
