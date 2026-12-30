import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppModal } from '../../../../components/AppModal';
import { Chip } from '../../../../../components/Chip/Chip';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { Message } from '../../../../../components/Message/Message';
import { RadioButton } from '../../../../../components/RadioButton/RadioButton';
import { SideMenuButton } from '../../../../../components/SideMenuButton/SideMenuButton';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { Toggle } from '../../../../../components/Toggle/Toggle';
import { blankQuery, figmaQuery, type Query } from '../query/engine';
import { useMarkDone, useRun, useSource } from '../prototype/run';
import { useFillIns, useFlowState } from '../prototype/store';
import { NEW_TAB_STATE } from '../../../../shell/navigation';
import { reportPath, reportSlug, useReports } from '../prototype/reports';
import { showToast } from '../prototype/toast';
import { BuildTheQueryScreen } from './05-build-the-query';
import styles from './06-publish-the-report.module.css';

type Audience = 'admins' | 'people' | 'roles';

export type PublishReportForm = {
  name: string;
  /** 2 · Row action: each row gets a View button */
  rowAction: boolean;
  detailView: string;
  matchOn: string;
  /** 3 · Who can see it */
  audience: Audience;
  roles: string[];
  people: string[];
};

/** Figma 16:1995 for everything but the name: forms start blank, and the name comes from a fill-in. */
const DEFAULTS: PublishReportForm = {
  name: '',
  rowAction: true,
  detailView: 'Order Details',
  matchOn: 'id',
  audience: 'roles',
  roles: ['Operations', 'Sales managers'],
  people: [],
};

const ROLE_OPTIONS = ['Operations', 'Sales managers', 'Finance', 'Engineering', 'Installers', 'Customer support'];
const PEOPLE_OPTIONS = ['Robby Uppal', 'Neal Uppal', 'Ram Krishna', 'Tara Okafor', 'Diego Salas', 'Hannah Lee'];
const DETAIL_VIEWS = ['Order Details', 'Order Summary', 'Install Checklist'];
const MATCH_FIELDS = ['id', 'proposal_id', 'site_id', 'salescustomer_id'];

const AUDIENCES: { id: Audience; label: string }[] = [
  { id: 'admins', label: 'Only admins' },
  { id: 'people', label: 'Specific people' },
  { id: 'roles', label: 'Roles' },
];

/** One group of choices: its title, an optional line under it, and a control (its on / off Toggle) on the right. */
function Section({ id, title, description, control, children }: { id: string; title: string; description?: string; control?: ReactNode; children?: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionText}>
          <h3 id={id} className={`text-medium-bold ${styles.sectionTitle}`}>
            {title}
          </h3>
          {description && <p className={`text-small-regular ${styles.muted}`}>{description}</p>}
        </div>
        {control}
      </div>
      {children}
    </section>
  );
}

/** Chips for the chosen values, each with ✕, then "+ Add …": a Volt Dropdown of the ones not chosen yet. */
function ChipPicker({ values, options, add, noun, onChange }: { values: string[]; options: string[]; add: string; noun: string; onChange: (v: string[]) => void }) {
  const left = options.filter(o => !values.includes(o));
  return (
    <div className={styles.chips}>
      {values.map(v => (
        <Chip key={v} size="medium" icon="close-small" iconPosition="right" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter(x => x !== v))}>
          {v}
        </Chip>
      ))}
      {values.length === 0 && <span className={`text-small-regular ${styles.muted}`}>{`No ${noun} yet.`}</span>}
      {left.length > 0 && (
        <Dropdown
          variant="button"
          size="small"
          icon="plus"
          menuPlacement="above" // the picker is the last thing in the dialog
          aria-label={add}
          options={left.map(o => ({ value: o, label: o }))}
          value={null}
          renderValue={() => add}
          onChange={v => onChange([...values, v as string])}
        />
      )}
    </div>
  );
}

/** 06 · Publish the report (Figma 16:1518): 05 with the Publish report form over it, in the app's standard modal (Figma draws a side panel, 16:1995). */
export default function PublishTheReport() {
  const navigate = useNavigate();
  const { fresh, to } = useRun();
  const markDone = useMarkDone();
  const source = useSource();
  // The query under the dialog (05's, so the same initial as 05 in each run)
  const [query] = useFlowState<Query>('05.query', fresh ? blankQuery : figmaQuery);
  const [form, setForm] = useFlowState<PublishReportForm>('06.form', DEFAULTS);
  const { add: addReport } = useReports();
  const [, setPublishedQuery] = useFlowState<Query | null>('06.query', null);
  const nothingToPublish = query.models.length === 0 || query.fields.length === 0;
  const sampleName = fresh ? (query.title === blankQuery().title ? 'Open orders' : query.title) : 'Orders Report';
  const [, setPublished] = useFlowState<(PublishReportForm & { at: string }) | null>('06.published', null);
  const [nameError, setNameError] = useState<string>();
  const change = (patch: Partial<PublishReportForm>) => setForm(f => ({ ...f, ...patch }));

  useFillIns(
    '06',
    useMemo(
      () => [
        {
          label: fresh ? `Report name (${sampleName})` : 'Report name (Figma sample)',
          apply: () => {
            setNameError(undefined);
            setForm(f => ({ ...f, name: sampleName }));
          },
        },
      ],
      [setForm, fresh, sampleName],
    ),
  );

  const reportName = form.name.trim() || (fresh ? 'New report' : 'Orders Report');
  /* A default view made from this report: the dialog says so where its link was (a toast would sit behind the dialog) */
  const generated = !DETAIL_VIEWS.includes(form.detailView);
  const detailViews = generated ? [...DETAIL_VIEWS, form.detailView] : DETAIL_VIEWS;
  const cancel = useCallback(() => navigate(to('05')), [navigate, to]);
  const publish = () => {
    if (!form.name.trim()) {
      setNameError('Name the report before you publish it.');
      document.getElementById('publish-report-name')?.focus();
      return;
    }
    if (nothingToPublish) return;
    const name = form.name.trim();
    const at = new Date().toISOString();
    setPublished({ ...form, name, at });
    setPublishedQuery({ ...query, saved: true });
    markDone('publish');
    showToast(`${form.name.trim()} published`, {
      body: fresh
        ? 'It’s live in Reports. Next, add it to the app menu.'
        : 'It’s live in Reports.',
    });
    if (fresh) {
      navigate(to('01'));
      return;
    }
    // Listed in Reports, and opened there in its own app tab; the tab it was published from goes back to the query
    const id = reportSlug(name);
    addReport({ id, name, at, query: query.title, audience: form.audience, roles: form.roles, people: form.people });
    navigate(reportPath(id), { replace: true, state: { ...NEW_TAB_STATE.state, returnTab: to('05') } });
  };

  return (
    <BuildTheQueryScreen
      overlay={
        <AppModal
          open
          onClose={cancel}
          title="Publish report"
          description="Choose what people can do with it, who sees it, and where it lives."
          footerNote={`Live data · updates with ${fresh ? source.name : 'Solarsoft'}`}
          primaryAction={{ label: 'Publish report', onClick: publish, disabled: nothingToPublish }}
        >
          {/* Enter in the name field publishes */}
          <form
            className={styles.form}
            noValidate
            onSubmit={e => {
              e.preventDefault();
              publish();
            }}
          >
            {nothingToPublish && (
              <Message
                type="caution"
                title="Nothing to publish yet"
                body="Add a model to the query and tick at least one field, then choose Save report."
              />
            )}
            <div className={styles.columns}>
              <div className={styles.column}>
                <TextInput
                  id="publish-report-name"
                  label="Report name"
                  placeholder="Name this report"
                  value={form.name}
                  error={nameError}
                  onChange={e => {
                    setNameError(undefined);
                    change({ name: e.target.value });
                  }}
                />

                <Section id="publish-audience" title="Who can see it">
                  <div role="radiogroup" aria-labelledby="publish-audience" className={styles.audience}>
                    {AUDIENCES.map(a => (
                      <RadioButton key={a.id} name="publish-audience" label={a.label} checked={form.audience === a.id} onChange={() => change({ audience: a.id })} />
                    ))}
                  </div>
                  {form.audience === 'roles' && (
                    <ChipPicker values={form.roles} options={ROLE_OPTIONS} add="Add role" noun="roles" onChange={roles => change({ roles })} />
                  )}
                  {form.audience === 'people' && (
                    <ChipPicker values={form.people} options={PEOPLE_OPTIONS} add="Add person" noun="people" onChange={people => change({ people })} />
                  )}
                  {form.audience === 'admins' && <Message type="info" title="Only workspace admins can open this report." />}
                </Section>
              </div>

              <div className={styles.column}>
                <Section
                  id="publish-row-action"
                  title="Row action"
                  description="Each row gets a View button that opens the order’s detail view."
                  control={<Toggle aria-label="Row action" checked={form.rowAction} onChange={e => change({ rowAction: e.target.checked })} />}
                >
                  {form.rowAction && (
                    <>
                      <div className={styles.pair}>
                        <Dropdown
                          label="Detail view"
                          options={detailViews.map(v => ({ value: v, label: v }))}
                          value={form.detailView}
                          onChange={v => change({ detailView: v as string })}
                        />
                        <Dropdown
                          label="Match rows on"
                          options={MATCH_FIELDS.map(v => ({ value: v, label: v }))}
                          value={form.matchOn}
                          onChange={v => change({ matchOn: v as string })}
                        />
                      </div>
                      <div role="status" className={styles.generate}>
                        {generated ? (
                          <span className="text-small-regular">{form.detailView} created, with every field of this report.</span>
                        ) : (
                          <Hyperlink
                            size="small"
                            href="#"
                            onClick={e => {
                              e.preventDefault();
                              change({ detailView: `${reportName} Details` });
                            }}
                          >
                            No view yet? Generate a default one
                          </Hyperlink>
                        )}
                      </div>
                    </>
                  )}
                </Section>

                <Section id="publish-menu" title="Where it appears" description="Everyone who can see it finds it in Reports, in the side menu.">
                  <div className={styles.preview}>
                    <div className={styles.previewItem} aria-hidden>
                      <SideMenuButton tier={2} icon="reports" label="Reports" selected tabIndex={-1} />
                    </div>
                    <div className={styles.previewText}>
                      <span className="text-small-semi-bold">Listed as</span>
                      <span className={`text-small-regular ${styles.muted}`}>{reportName}</span>
                    </div>
                  </div>
                </Section>
              </div>
            </div>
          </form>
        </AppModal>
      }
    />
  );
}
