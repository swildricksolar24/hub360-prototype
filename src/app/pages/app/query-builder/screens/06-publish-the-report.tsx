import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../../components/Button/Button';
import { ButtonGroup, ButtonGroupItem } from '../../../../../components/ButtonGroup/ButtonGroup';
import { Chip } from '../../../../../components/Chip/Chip';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Hyperlink } from '../../../../../components/Hyperlink/Hyperlink';
import { Icon } from '../../../../../components/Icon/Icon';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { Message } from '../../../../../components/Message/Message';
import { SideMenuButton } from '../../../../../components/SideMenuButton/SideMenuButton';
import { Tag } from '../../../../../components/Tag/Tag';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { Toggle } from '../../../../../components/Toggle/Toggle';
import { blankQuery, figmaQuery, type Query } from '../query/engine';
import { useMarkDone, useRun, useSource } from '../prototype/run';
import { useFillIns, useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { PHONE_QUERY } from '../frame/QbFrame';
import { SidePanel } from '../frame/SidePanel';
import { useMediaQuery } from '../../../../shell/useMediaQuery';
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
  /** 4 · Where it appears: pinned to the menu */
  pinToMenu: boolean;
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
  pinToMenu: true,
};

const ROLE_OPTIONS = ['Operations', 'Sales managers', 'Finance', 'Engineering', 'Installers', 'Customer support'];
const PEOPLE_OPTIONS = ['Robby Uppal', 'Neal Uppal', 'Ram Krishna', 'Tara Okafor', 'Diego Salas', 'Hannah Lee'];
const DETAIL_VIEWS = ['Order Details', 'Order Summary', 'Install Checklist'];
const MATCH_FIELDS = ['id', 'proposal_id', 'site_id', 'salescustomer_id'];

const AUDIENCES: { id: Audience; label: string; icon: string }[] = [
  { id: 'admins', label: 'Only admins', icon: 'lock' },
  { id: 'people', label: 'Specific people', icon: 'visibility' },
  { id: 'roles', label: 'Roles', icon: 'users' },
];

/** A numbered section heading (Figma: number tile, title, optional line, control on the right). */
function Section({ n, title, description, control, children }: { n: number; title: string; description?: string; control?: ReactNode; children?: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={`publish-step-${n}`}>
      <div className={styles.sectionHead}>
        <span className={`text-small-bold ${styles.step}`} aria-hidden>
          {n}
        </span>
        <div className={styles.sectionText}>
          <h3 id={`publish-step-${n}`} className={`text-large-bold ${styles.sectionTitle}`}>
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

/** 06 · Publish the report (Figma 16:1518): 05 under the scrim with the Publish report panel (16:1995). */
export default function PublishTheReport() {
  const navigate = useNavigate();
  const { fresh, to } = useRun();
  const markDone = useMarkDone();
  const source = useSource();
  // The query under the panel (05's, so the same initial as 05 in each run)
  const [query] = useFlowState<Query>('05.query', fresh ? blankQuery : figmaQuery);
  // New Query adds the menu item on its own step (Add it to the menu), so the pin starts off there
  const [form, setForm] = useFlowState<PublishReportForm>('06.form', fresh ? { ...DEFAULTS, pinToMenu: false } : DEFAULTS);
  const [, setPublishedQuery] = useFlowState<Query | null>('06.query', null);
  const nothingToPublish = query.models.length === 0 || query.fields.length === 0;
  const sampleName = fresh ? (query.title === blankQuery().title ? 'Open orders' : query.title) : 'Orders Report';
  const [, setPublished] = useFlowState<(PublishReportForm & { at: string }) | null>('06.published', null);
  const [nameError, setNameError] = useState<string>();
  const phone = useMediaQuery(PHONE_QUERY);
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
  const detailViews = DETAIL_VIEWS.includes(form.detailView) ? DETAIL_VIEWS : [...DETAIL_VIEWS, form.detailView];
  const cancel = useCallback(() => navigate(to('05')), [navigate, to]);
  const publish = () => {
    if (!form.name.trim()) {
      setNameError('Name the report before you publish it.');
      document.getElementById('publish-report-name')?.focus();
      return;
    }
    if (nothingToPublish) return;
    setPublished({ ...form, name: form.name.trim(), at: new Date().toISOString() });
    setPublishedQuery({ ...query, saved: true });
    markDone('publish');
    showToast(`${form.name.trim()} published`, {
      body: fresh
        ? 'It’s live. Next, add it to the app menu.'
        : form.pinToMenu
          ? 'It’s live and pinned to the menu as Orders.'
          : 'It’s live. Pin it to the menu any time.',
    });
    navigate(fresh ? to('01') : to('07'));
  };

  return (
    <BuildTheQueryScreen
      overlay={
        <SidePanel label="Publish report" onClose={cancel}>
          <form
            className={styles.panel}
            noValidate
            onSubmit={e => {
              e.preventDefault();
              publish();
            }}
          >
            <header className={styles.header}>
              <div className={styles.heading}>
                <h2 className={`text-heading-4-bold ${styles.title}`}>Publish report</h2>
                <p className={`text-medium-regular ${styles.muted}`}>Choose what people can do with it, who sees it, and where it lives.</p>
              </div>
              <IconButton size="small" icon="close" label="Close" onClick={cancel} />
            </header>

            <div className={styles.body}>
              {nothingToPublish && (
                <Message
                  type="caution"
                  title="Nothing to publish yet"
                  body="Add a model to the query and tick at least one field, then choose Save report."
                />
              )}
              <Section n={1} title="Name">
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
              </Section>

              <Section
                n={2}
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
                    <Hyperlink
                      size="small"
                      href="#"
                      onClick={e => {
                        e.preventDefault();
                        change({ detailView: `${reportName} Details` });
                        showToast(`${reportName} Details created`, { body: 'A default detail view with every field of this report.' });
                      }}
                    >
                      No view yet? Generate a default one from this report
                    </Hyperlink>
                  </>
                )}
              </Section>

              <Section n={3} title="Who can see it">
                <ButtonGroup size="medium" orientation={phone ? 'vertical' : 'horizontal'} aria-label="Who can see it" className={styles.audience}>
                  {AUDIENCES.map(a => (
                    <ButtonGroupItem key={a.id} aria-pressed={form.audience === a.id} onClick={() => change({ audience: a.id })}>
                      <span className={styles.audienceLabel}>
                        <Icon name={a.icon} size={20} color="currentColor" />
                        {a.label}
                      </span>
                    </ButtonGroupItem>
                  ))}
                </ButtonGroup>
                {form.audience === 'roles' && (
                  <ChipPicker values={form.roles} options={ROLE_OPTIONS} add="Add role" noun="roles" onChange={roles => change({ roles })} />
                )}
                {form.audience === 'people' && (
                  <ChipPicker values={form.people} options={PEOPLE_OPTIONS} add="Add person" noun="people" onChange={people => change({ people })} />
                )}
                {form.audience === 'admins' && <Message type="info" title="Only workspace admins can open this report." />}
              </Section>

              <Section
                n={4}
                title="Where it appears"
                description="Pin it to the menu so people open it in one click."
                control={<Toggle aria-label="Pin to the menu" checked={form.pinToMenu} onChange={e => change({ pinToMenu: e.target.checked })} />}
              >
                {form.pinToMenu && (
                  <div className={styles.preview}>
                    <div className={styles.previewItem} aria-hidden>
                      <SideMenuButton tier={2} icon="orders" label={fresh ? reportName : 'Orders'} selected tabIndex={-1} />
                    </div>
                    <span className={`text-small-regular ${styles.muted}`}>{`Opens ${reportName}`}</span>
                    <Tag size="small" className={styles.previewTag}>
                      Menu preview
                    </Tag>
                  </div>
                )}
              </Section>
            </div>

            <footer className={styles.footer}>
              <p className={`text-small-regular ${styles.muted} ${styles.footnote}`}>
                Live data · updates with {fresh ? source.name : 'Solarsoft'}
              </p>
              <Button variant="outline" size="medium" onClick={cancel}>
                Cancel
              </Button>
              <Button variant="brand" size="medium" type="submit" disabled={nothingToPublish}>
                Publish report
              </Button>
            </footer>
          </form>
        </SidePanel>
      }
    />
  );
}
