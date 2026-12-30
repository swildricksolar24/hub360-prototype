import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QbFrame } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import { connectionDetail, existingConnections } from '../data/connections';
import { useDoneSteps, useExistingChoice, useOwnConnection, useRun } from '../prototype/run';
import { blankConnection, type Connection } from '../data-sources/connectionTest';
import { useConnectDatabase } from '../data-sources/sources';
import { useFillIns, useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { CardLarge } from '../../../../../components/Cards/Cards';
import { Pipeline } from '../../../../../components/Pipeline/Pipeline';
import { RadioButton } from '../../../../../components/RadioButton/RadioButton';
import styles from './00-choose-a-database.module.css';

/** The user's own connection (from 02) in the existing list */
const OWN = 'own';

/**
 * 00 · Choose a database (New Query only; not a Figma frame). The first screen of a new query: connect a new database
 * (on to 02's form) or use one Hub 360 is already connected to (on to 03, Pick a table). Built from Figma 02's parts:
 * its Pipeline, page header and "Already connected" list.
 */
export default function ChooseADatabaseScreen() {
  const navigate = useNavigate();
  const { to } = useRun();
  const connect = useConnectDatabase();
  const done = useDoneSteps().includes('connect');
  const existingId = useExistingChoice();
  const own = useOwnConnection();
  const [ownDetails] = useFlowState<Connection>('02.connection', blankConnection);

  // The database in use, once step 1 is done
  const current = done ? (existingId ?? (own ? OWN : null)) : null;
  const [pick, setPick] = useState<string | null>(current);

  const options = [
    ...(own ? [{ id: OWN, name: own.name, detail: `${own.detail} · added in this query`, available: true }] : []),
    ...existingConnections.map(c => ({
      id: c.id,
      name: c.name,
      detail: c.sample ? connectionDetail(c) : `${connectionDetail(c)} · no sample tables in this prototype`,
      available: c.sample,
    })),
  ];
  const picked = options.find(o => o.id === pick);

  const useExisting = () => {
    if (!picked) return;
    connect(picked.id === OWN ? ownDetails : picked.id);
    showToast(`Using ${picked.name}`, { body: 'Pick a table to model next.' });
    navigate(to('03'));
  };

  const fillIns = useMemo(() => [{ label: 'Use Solartopps (Test)', apply: () => setPick('solartopps-test') }], []);
  useFillIns('00', fillIns);

  return (
    <QbFrame active="data-sources" breadcrumb={['Data & Analytics', 'Data Sources', 'Choose a database']}>
      <Page>
        <Pipeline step={1} />

        <PageHeader title="Start a new query" subtitle="First, choose the database your report will read from." />

        <div className={styles.choices}>
          <CardLarge title="Connect a new database" className={styles.choice}>
            <div className={styles.content}>
              <p className={`text-medium-regular ${styles.text}`}>
                Add a PostgreSQL or MySQL database. Hub 360 reads it live. Nothing is copied into Hub 360.
              </p>
              <p className={`text-small-regular ${styles.text}`}>
                You’ll need its host and database name, and a username and password that can read it.
              </p>
            </div>
            <div className={styles.action}>
              <Button variant="brand" size="medium" icon="plus" onClick={() => navigate(to('02'))}>
                Connect a new database
              </Button>
            </div>
          </CardLarge>

          <CardLarge title="Use an existing database" className={styles.choice}>
            <div className={styles.content}>
              <p className={`text-medium-regular ${styles.text}`}>Pick a database Hub 360 is already connected to.</p>
              <div className={styles.options} role="radiogroup" aria-label="Existing databases">
                {options.map(o => (
                  <div
                    key={o.id}
                    className={styles.option}
                    data-checked={pick === o.id || undefined}
                    data-disabled={!o.available || undefined}
                  >
                    <RadioButton
                      name="s00-existing"
                      value={o.id}
                      label={o.name}
                      description={o.detail}
                      checked={pick === o.id}
                      disabled={!o.available}
                      onChange={() => setPick(o.id)}
                      className={styles.radio}
                    />
                    {o.available && (
                      <Badge shape="pill" color="green">
                        {current === o.id ? 'In use' : 'Healthy'}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.action}>
              <Button variant="brand" size="medium" icon="arrow-right" iconPosition="right" disabled={!picked} onClick={useExisting}>
                Use this database
              </Button>
            </div>
          </CardLarge>
        </div>
      </Page>
    </QbFrame>
  );
}
