/*
 * 04 · Set data rules & validate (Figma 12:1539). The data-model wizard for order_list: the steps on top (Volt
 * Timeline; Figma has a vertical list on the left), then the step's panel
 * (Data rules is the step Figma designs) · Model summary and Validation.
 */
import { useId, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { Checkbox } from '../../../../../components/Checkbox/Checkbox';
import { DataTable, type DataColumn } from '../../../../../components/DataTable/DataTable';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Icon } from '../../../../../components/Icon/Icon';
import { Message } from '../../../../../components/Message/Message';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { RadioButton } from '../../../../../components/RadioButton/RadioButton';
import { Status } from '../../../../../components/Status/Status';
import { Tag } from '../../../../../components/Tag/Tag';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { Timeline } from '../../../../../components/Timeline/Timeline';
import { findTable, modelSchema } from '../data/sourceTables';
import { DATA_MODELS_PATH } from '../flow';
import { MODEL_SOURCE_KEY, type ModelSource, useDoneSteps, useMarkDone, useRun, useSource } from '../prototype/run';
import { NotYet } from '../frame/NotYet';
import { useFillIns, useFlowState, type FillIn } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { ChangeTableModal } from './ChangeTableModal';
import { DataModelsFrame } from './DataModelsFrame';
import styles from './04-set-data-rules.module.css';

const table = findTable('order_list')!;
const allColumns = table.columns.map(c => c.name);
const columnOptions = allColumns.map(c => ({ value: c, label: c }));
const ROWS = table.rows.toLocaleString('en-US');

/** Columns whose values are unique in the sample data */
const UNIQUE_COLUMNS = ['id', 'ref_number'];
const CONTEXT_COLUMNS = ['account_rep', 'region', 'sales_office', 'site_id'];
const DATA_RULES = 2;
const CHECK_DELAY = 700;

type Isolation = 'tenant' | 'context';
type Access = 'workspace' | 'admins';
type Rules = { grain: string; recordKey: string; isolation: Isolation; contextColumn: string; kept: string[] };
type Check = { label: string; pass: boolean; hint?: string };

/* Sample rows: the three Figma rows, verbatim. The widths fit PENDING_REVIEW on one line in the step's panel. */
const sampleColumns: DataColumn[] = [
  { key: 'id', label: 'id', width: 56, sortable: false },
  { key: 'proposal_id', label: 'proposal_id', width: 104, sortable: false },
  { key: 'account_name', label: 'account_name', width: 124, sortable: false },
  { key: 'doc_status', label: 'doc_status', width: 'fill', minWidth: 140, sortable: false },
];
const sampleRows = [
  { id: '2240', proposal_id: '15039', account_name: 'Uriah Keller', doc_status: 'APPROVED' },
  { id: '2241', proposal_id: '15041', account_name: 'Jon Martins', doc_status: 'APPROVED' },
  { id: '2244', proposal_id: '15051', account_name: 'Alisha Jimeey', doc_status: 'PENDING_REVIEW' },
];

function validate(r: Rules): Check[] {
  const keyKept = r.kept.includes(r.recordKey);
  return [
    {
      label: `${r.kept.length} fields mapped`,
      pass: r.kept.length > 0 && keyKept,
      hint: r.kept.length === 0 ? 'Keep at least one field.' : `Keep the record key field (${r.recordKey}).`,
    },
    { label: 'Labels and keys unique', pass: !!r.grain.trim(), hint: 'Say what one row represents.' },
    {
      label: 'Record key is unique',
      pass: UNIQUE_COLUMNS.includes(r.recordKey),
      hint: `${r.recordKey} repeats across rows. Use id or ref_number.`,
    },
    r.isolation === 'tenant'
      ? { label: 'Tenant rule applied', pass: true }
      : { label: 'Context rule applied', pass: !!r.contextColumn, hint: 'Choose the column to filter rows by.' },
  ];
}

const issueCount = (checks: Check[]) => checks.filter(c => !c.pass).length;
const issuesLabel = (n: number) => `${n} ${n === 1 ? 'issue' : 'issues'}`;

export default function SetDataRules() {
  const navigate = useNavigate();
  const { fresh, to } = useRun();
  const markDone = useMarkDone();
  const current = useSource();
  const [model, setModel] = useFlowState<ModelSource | null>(MODEL_SOURCE_KEY, null);
  // The database it was made from, not the last one opened on 03
  const source = !fresh && model ? model : current;
  /** Lists it on Data Models, also when it was opened without Create model (the Helper's 04) */
  const keep = () => {
    if (!fresh && !model) setModel({ name: source.name, engine: source.engine, schemas: source.schemas });
  };
  const done = useDoneSteps();
  const tablePicked = !fresh || done.includes('table');
  const [step, setStep] = useFlowState<number>('04.step', DATA_RULES);
  const [grain, setGrain] = useFlowState<string>('04.grain', '');
  const [recordKey, setRecordKey] = useFlowState<string>('04.recordKey', 'id');
  const [isolation, setIsolation] = useFlowState<Isolation>('04.isolation', 'tenant');
  const [contextColumn, setContextColumn] = useFlowState<string>('04.contextColumn', '');
  const [kept, setKept] = useFlowState<string[]>('04.kept', allColumns);
  const [access, setAccess] = useFlowState<Access>('04.access', 'workspace');
  const [published, setPublished] = useFlowState<boolean>('04.published', false);

  const rules: Rules = { grain, recordKey, isolation, contextColumn, kept };
  const signature = JSON.stringify(rules);

  /* Validation: the shown results follow the form after a short "checking" delay; Re-run repeats it */
  const [results, setResults] = useState(() => validate(rules));
  const [checking, setChecking] = useState(false);
  const [runs, setRuns] = useState(0);
  const [changingTable, setChangingTable] = useState(false);
  const latest = useRef(rules);
  latest.current = rules;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setChecking(true);
    const t = window.setTimeout(() => {
      setResults(validate(latest.current));
      setChecking(false);
    }, CHECK_DELAY);
    return () => window.clearTimeout(t);
  }, [signature, runs]);

  /* Any change to the rules after publishing makes the model a draft again */
  const edit =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      if (published) setPublished(false);
    };

  const fillIns = useMemo<FillIn[]>(
    () => [
      {
        label: '04 · Data rules: An order · key id · Tenant isolation',
        apply: () => {
          setStep(DATA_RULES);
          setGrain('An order');
          setRecordKey('id');
          setIsolation('tenant');
          setContextColumn('');
          setKept(allColumns);
          setPublished(false);
        },
      },
    ],
    [setStep, setGrain, setRecordKey, setIsolation, setContextColumn, setKept, setPublished],
  );
  useFillIns('04', fillIns);

  const publish = () => {
    const n = issueCount(validate(rules));
    if (n > 0) {
      setRuns(r => r + 1);
      showToast(`Fix ${issuesLabel(n)} before publishing`, { type: 'caution', body: 'See Validation on the right.' });
      return;
    }
    setPublished(true);
    keep();
    markDone('model');
    showToast('Order list published', { body: 'It’s ready to use in Query Builder.' });
  };

  const steps = ['Source', 'Fields', 'Data rules', 'Access', 'Review', 'Publish'];
  const last = steps.length - 1;

  /* Back and Continue sit at the bottom of the panel: the step they open shows from its top, with the steps in view */
  const stepsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const goToStep = (i: number) => {
    moved.current = true;
    setStep(i);
  };
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    stepsRef.current?.scrollIntoView({ block: 'nearest' });
    panelRef.current?.focus({ preventScroll: true });
  }, [step]);

  const shownIssues = issueCount(results);
  const summary: [string, string][] = [
    ['Source', source.name],
    ['Table', `${modelSchema(source.schemas)}.${table.name}`],
    ['Fields', String(kept.length)],
    ['Record key', recordKey],
    ['Isolation', isolation === 'tenant' ? 'Tenant' : 'Context column'],
    ['Version', published ? 'v1' : 'v1 (new)'],
  ];

  return (
    <DataModelsFrame
      // New Query has no Data Models page: its list is the database's tables
      back={
        fresh
          ? // With no table picked, the card below already has a button there
            tablePicked
            ? { label: 'Back to tables', onClick: () => navigate(to('03')) }
            : undefined
          : { label: 'Back to data models', onClick: () => navigate(DATA_MODELS_PATH) }
      }
      title={tablePicked ? 'Order list' : 'New data model'}
      icon="table"
      breadcrumb={[
        { label: 'Query Builder' },
        { label: 'Data Models', to: fresh ? undefined : DATA_MODELS_PATH },
        { label: tablePicked ? 'Order list' : 'New data model' },
      ]}
      tag={tablePicked && <Status active={published}>{published ? 'Published' : 'Draft'}</Status>}
      labels={
        tablePicked
          ? [
              { label: 'Database', value: source.name },
              { label: 'Table', value: `${modelSchema(source.schemas)}.${table.name}` },
            ]
          : undefined
      }
      actions={
        tablePicked && (
          <>
            <Button
              size="medium"
              variant="outline"
              onClick={() => {
                keep();
                showToast(published ? 'Saved' : 'Draft saved', {
                  body: published ? 'The published version is unchanged.' : undefined,
                });
              }}
            >
              Save draft
            </Button>
            <Button size="medium" variant="brand" onClick={publish} disabled={published}>
              {published ? 'Published' : 'Publish model'}
            </Button>
          </>
        )
      }
    >
      <Pipeline step={2} onStep={n => n === 1 && navigate(to('00'))} />

      {!tablePicked ? (
        <NotYet title="No table picked yet" action="Pick a table" onAction={() => navigate(to('03'))}>
          Pick the table to model first: choose Create model on order_list. Its fields, key and rules are set here.
        </NotYet>
      ) : (
        <>
          <div ref={stepsRef} className={`${styles.card} ${styles.steps}`}>
            {/* Once published, the last step is done too */}
            <Timeline label="Model steps" steps={steps} current={published && step === last ? steps.length : step} onStep={setStep} />
          </div>

          <ChangeTableModal
            open={changingTable}
            onClose={() => setChangingTable(false)}
            connection={source.name}
            schemas={source.schemas}
          />

          <div className={styles.main}>
            <section ref={panelRef} tabIndex={-1} className={`${styles.card} ${styles.panel}`} aria-label={steps[step]}>
              {step === 0 && <SourceStep connection={`${source.name} · ${source.engine}`} schema={modelSchema(source.schemas)} onChange={() => setChangingTable(true)} />}
              {step === 1 && <FieldsStep kept={kept} onChange={edit(setKept)} recordKey={recordKey} />}
              {step === DATA_RULES && (
                <>
                  <StepHead title="Data rules" text="Tell Hub 360 what one row means and who is allowed to see which rows." />
                  <div className={styles.fields}>
                    <div className={styles.field}>
                      <TextInput
                        label="One row represents"
                        placeholder="e.g. An order"
                        aria-describedby="s04-grain-hint"
                        value={grain}
                        onChange={e => edit(setGrain)(e.target.value)}
                      />
                      <p id="s04-grain-hint" className={`text-small-regular ${styles.hint}`}>
                        Used in labels like “1,445 orders”.
                      </p>
                    </div>
                    <div className={styles.field}>
                      <Dropdown
                        label="Record key"
                        options={columnOptions}
                        value={recordKey}
                        onChange={v => edit(setRecordKey)(v as string)}
                      />
                      <p className={`text-small-regular ${styles.hint}`}>Opens the matching detail view from any row.</p>
                    </div>
                  </div>

                  <hr className={styles.divider} />

                  <div className={styles.subhead}>
                    <h3 className="text-large-bold">Row-level access</h3>
                    <p className={`text-small-regular ${styles.weak}`}>
                      Hub 360 is multi-tenant. Choose how rows are separated between workspaces.
                    </p>
                  </div>
                  <div className={styles.options} role="radiogroup" aria-label="Row-level access">
                    <OptionCard
                      name="s04-isolation"
                      checked={isolation === 'tenant'}
                      onSelect={() => edit(setIsolation)('tenant')}
                      tag="Recommended"
                      label="Tenant isolation"
                      description="Each workspace only sees its own rows. Best for most reports."
                    />
                    <OptionCard
                      name="s04-isolation"
                      checked={isolation === 'context'}
                      onSelect={() => edit(setIsolation)('context')}
                      label="Context column rules"
                      description="Filter rows by a column, like region or sales rep, at query time."
                    />
                  </div>
                  {isolation === 'context' && (
                    <div className={styles.contextField}>
                      <Dropdown
                        label="Filter rows by"
                        placeholder="Choose a column"
                        options={CONTEXT_COLUMNS.map(c => ({ value: c, label: c }))}
                        value={contextColumn || null}
                        onChange={v => edit(setContextColumn)(v as string)}
                      />
                    </div>
                  )}
                  <SampleRows />
                </>
              )}
              {step === 3 && <AccessStep access={access} onChange={setAccess} />}
              {step === 4 && (
                <ReviewStep
                  lines={[
                    ['One row represents', grain.trim() || '—'],
                    ['Record key', recordKey],
                    [
                      'Row-level access',
                      isolation === 'tenant' ? 'Tenant isolation' : `Context column${contextColumn ? `: ${contextColumn}` : ''}`,
                    ],
                    ['Who can query it', access === 'workspace' ? 'Everyone in the workspace' : 'Admins only'],
                  ]}
                />
              )}
              {step === 5 && <PublishStep published={published} onPublish={publish} />}

              <div className={styles.footer}>
                {/* None on the first step: Change table is there for picking another table */}
                {step > 0 && (
                  <Button size="medium" variant="outline" icon="arrow-left" onClick={() => goToStep(step - 1)}>
                    Back
                  </Button>
                )}
                <span className={`text-small-regular ${styles.weak} ${styles.stepCount}`}>
                  Step {step + 1} of {steps.length}
                </span>
                <Button
                  size="medium"
                  variant="brand"
                  icon="arrow-right"
                  iconPosition="right"
                  onClick={() => (step < last ? goToStep(step + 1) : navigate(to('05')))}
                >
                  {step < last ? 'Continue' : 'Go to Query Builder'}
                </Button>
              </div>
            </section>

            <div className={styles.aside}>
              <section className={styles.card} aria-labelledby="s04-summary">
                <h2 id="s04-summary" className={`text-large-bold ${styles.cardTitle}`}>
                  Model summary
                </h2>
                <SummaryList lines={summary} />
              </section>

              <section className={styles.card} aria-labelledby="s04-validation">
                <div className={styles.cardHead}>
                  <h2 id="s04-validation" className={`text-large-bold ${styles.cardTitle}`}>
                    Validation
                  </h2>
                  {checking ? (
                    <Badge shape="pill" color="blue">
                      Checking…
                    </Badge>
                  ) : shownIssues === 0 ? (
                    <Badge shape="pill" color="green">
                      All clear
                    </Badge>
                  ) : (
                    <Badge shape="pill" color="amber">
                      {issuesLabel(shownIssues)}
                    </Badge>
                  )}
                </div>
                <ul className={styles.checks} aria-live="polite" aria-busy={checking || undefined}>
                  {results.map(c => (
                    <li key={c.label} className={styles.check}>
                      {checking ? (
                        <Icon name="progress-activity" size={20} className={styles.spin} label="Checking" />
                      ) : c.pass ? (
                        <Icon name="check" size={20} color="var(--color-semantic-text-success)" label="Passed" />
                      ) : (
                        <Icon name="error" size={20} color="var(--color-semantic-text-error)" label="Failed" />
                      )}
                      <span className={styles.checkText}>
                        <span className={`text-medium-regular ${styles.strong}`}>{c.label}</span>
                        {!checking && !c.pass && c.hint && <span className={`text-small-regular ${styles.weak}`}>{c.hint}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                {!checking && shownIssues > 0 && (
                  <Message
                    type="caution"
                    title={`Fix ${issuesLabel(shownIssues)} to publish`}
                    body="Publishing is blocked until every check passes."
                  />
                )}
                <div>
                  <Button size="small" variant="text" icon="reset" onClick={() => setRuns(r => r + 1)} disabled={checking}>
                    Re-run validation
                  </Button>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </DataModelsFrame>
  );
}

/* ---------- Pieces ---------- */

function StepHead({ title, text }: { title: string; text: string }) {
  return (
    <div className={styles.stepHead}>
      <h2 className={`text-heading-4-bold ${styles.strong}`}>{title}</h2>
      <p className={`text-medium-regular ${styles.weak}`}>{text}</p>
    </div>
  );
}

function SummaryList({ lines, wide }: { lines: [string, string][]; wide?: boolean }) {
  return (
    <dl className={[styles.summary, wide && styles.summaryWide].filter(Boolean).join(' ')}>
      {lines.map(([k, v]) => (
        <div key={k} className={styles.summaryRow}>
          <dt className={`text-small-regular ${styles.weak}`}>{k}</dt>
          <dd className={`text-small-semi-bold ${styles.strong}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A choice card (Figma "Row-level access" options 12:1761 / 12:1769): a Volt RadioButton with an optional Tag */
function OptionCard({
  name,
  checked,
  onSelect,
  tag,
  label,
  description,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  tag?: ReactNode;
  label: string;
  description: string;
}) {
  const id = useId();
  return (
    <div className={styles.option} data-checked={checked || undefined} onClick={onSelect}>
      <div className={styles.optionBody}>
        <RadioButton
          name={name}
          checked={checked}
          onChange={onSelect}
          label={<span className="text-medium-bold">{label}</span>}
          aria-describedby={tag ? `${id}-tag ${id}-text` : `${id}-text`}
        />
        <p id={`${id}-text`} className={`text-tiny-regular ${styles.optionText}`}>
          {description}
        </p>
        {tag && (
          <Tag id={`${id}-tag`} className={styles.optionTag} size="small" selected={checked}>
            {tag}
          </Tag>
        )}
      </div>
    </div>
  );
}

function SampleRows() {
  return (
    <section className={styles.sample} aria-labelledby="s04-sample">
      <div className={styles.sampleHead}>
        <h3 id="s04-sample" className={`text-medium-bold ${styles.strong}`}>
          Sample rows
        </h3>
        <span className={`text-small-regular ${styles.weak}`}>first 3 of {ROWS} · as the model will see them</span>
      </div>
      <DataTable aria-label="Sample rows" columns={sampleColumns} rows={sampleRows} cells={r => r} />
    </section>
  );
}

/* ---------- Steps Figma doesn't detail (simple panels so every step has one) ---------- */

/** The table on its own card (name, what it holds, where it lives, its size), then sample rows to check it's the right one */
function SourceStep({ connection, schema, onChange }: { connection: string; schema: string; onChange: () => void }) {
  return (
    <>
      <StepHead title="Source" text="The table this model reads from." />
      <section className={styles.source} aria-labelledby="s04-source">
        <div className={styles.sourceHead}>
          <div className={styles.sourceName}>
            <h3 id="s04-source" className={`text-large-bold ${styles.strong} ${styles.sourceTitle}`}>
              <Icon name="table" size={20} color="var(--color-brand-teal-text-strong)" />
              {table.name}
            </h3>
            <p className={`text-small-regular ${styles.weak}`}>{table.summary}</p>
          </div>
          <Button size="medium" variant="outline" onClick={onChange}>
            Change table
          </Button>
        </div>
        <dl className={styles.sourceFacts}>
          {[
            ['Connection', connection],
            ['Schema', schema],
            ['Rows', ROWS],
            ['Fields', String(allColumns.length)],
          ].map(([label, value]) => (
            <div key={label} className={styles.sourceFact}>
              <dt className={`text-small-regular ${styles.weak}`}>{label}</dt>
              <dd className={`text-medium-semi-bold ${styles.strong}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <SampleRows />
    </>
  );
}

function FieldsStep({ kept, onChange, recordKey }: { kept: string[]; onChange: (v: string[]) => void; recordKey: string }) {
  return (
    <>
      <StepHead title="Fields" text="Choose the columns the model exposes. Unticked columns stay in the database but can’t be queried." />
      <div className={styles.fieldTools}>
        <span className={`text-medium-semi-bold ${styles.strong}`}>
          {kept.length} of {allColumns.length} kept
        </span>
        <Button size="small" variant="text" onClick={() => onChange(allColumns)} disabled={kept.length === allColumns.length}>
          Keep all
        </Button>
      </div>
      <div className={styles.fieldGrid}>
        {table.columns.map(c => (
          <Checkbox
            key={c.name}
            size="small"
            label={c.name === recordKey ? `${c.name} (record key)` : c.name}
            checked={kept.includes(c.name)}
            onChange={e =>
              onChange(e.target.checked ? allColumns.filter(n => n === c.name || kept.includes(n)) : kept.filter(n => n !== c.name))
            }
          />
        ))}
      </div>
    </>
  );
}

function AccessStep({ access, onChange }: { access: Access; onChange: (a: Access) => void }) {
  return (
    <>
      <StepHead title="Access" text="Choose who can build queries on this model." />
      <div className={styles.options} role="radiogroup" aria-label="Who can query it">
        <OptionCard
          name="s04-access"
          checked={access === 'workspace'}
          onSelect={() => onChange('workspace')}
          tag="Recommended"
          label="Everyone in the workspace"
          description="Anyone with Query Builder access can use it. Row-level access still applies."
        />
        <OptionCard
          name="s04-access"
          checked={access === 'admins'}
          onSelect={() => onChange('admins')}
          label="Admins only"
          description="Only workspace admins see this model in Query Builder."
        />
      </div>
    </>
  );
}

function ReviewStep({ lines }: { lines: [string, string][] }) {
  return (
    <>
      <StepHead title="Review" text="Check the rules, the summary and the validation results before publishing." />
      <SummaryList wide lines={lines} />
      <SampleRows />
    </>
  );
}

function PublishStep({ published, onPublish }: { published: boolean; onPublish: () => void }) {
  return (
    <>
      <StepHead
        title="Publish"
        text={
          published
            ? 'Order list is published. It shows up as a model in Query Builder.'
            : 'Publishing makes Order list available as a model in Query Builder. You can keep editing it as a new draft later.'
        }
      />
      <div>
        <Button size="medium" variant="brand" onClick={onPublish} disabled={published}>
          {published ? 'Published' : 'Publish model'}
        </Button>
      </div>
    </>
  );
}
