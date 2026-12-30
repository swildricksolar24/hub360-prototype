import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../../../components/Badge/Badge';
import { Button } from '../../../../../components/Button/Button';
import { CardLarge } from '../../../../../components/Cards/Cards';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { Tabs } from '../../../../../components/Tabs/Tabs';
import { TextArea } from '../../../../../components/TextArea/TextArea';
import { StatusTimeline } from '../../../../../components/StatusTimeline/StatusTimeline';
import { badgeColor, docStatusTone, formatKw, formatLongDate, formatMoney, getOrder, type Order } from '../data/orders';
import { useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { PHONE_QUERY } from '../frame/QbFrame';
import { SidePanel } from '../frame/SidePanel';
import { useMediaQuery } from '../../../../shell/useMediaQuery';
import { LiveOrdersScreen, StatusBadge, useOrdersReport, useOrdersView } from './07-live-orders-table';
import styles from './08-order-detail-drawer.module.css';

type DrawerTab = 'overview' | 'proposal' | 'site' | 'activity';

/* ---------- pieces ---------- */

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className={styles.facts}>
      {items.map(([label, value]) => (
        <div key={label} className={styles.fact}>
          <dt className="text-small-regular">{label}</dt>
          <dd className="text-medium-semi-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Lines({ lines, caption }: { lines: string[]; caption?: string }) {
  return (
    <div className={styles.lines}>
      <p className="text-medium-regular">
        {lines.map((l, i) => (
          <span key={i}>
            {i > 0 && <br />}
            {l}
          </span>
        ))}
      </p>
      {caption && <p className={`text-small-regular ${styles.caption}`}>{caption}</p>}
    </div>
  );
}

/** Figma "Status timeline" (19:2441): the order's events, top to bottom. */
function OrderTimeline({ order }: { order: Order }) {
  return <StatusTimeline label={`Status timeline of order ${order.id}`} events={order.timeline} />;
}

/* ---------- tabs ---------- */

function Overview({ order }: { order: Order }) {
  return (
    <>
      <CardLarge title="Status timeline" headingLevel={3}>
        <OrderTimeline order={order} />
      </CardLarge>
      <CardLarge title="Key facts" headingLevel={3}>
        <Facts
          items={[
            ['Order type', order.type],
            ['System size', `${formatKw(order.systemKw)} kW DC`],
            ['Panels', order.panels],
            ['Inverter', order.inverter],
            ['Contract value', formatMoney(order.contractValue)],
            ['Financing', order.financing],
          ]}
        />
      </CardLarge>
      <div className={styles.pair}>
        <CardLarge title="Site" headingLevel={3}>
          <Lines lines={[order.street, `${order.city}, CA ${order.zip}`]} caption={`Roof: ${order.roof}`} />
        </CardLarge>
        <CardLarge title="Account" headingLevel={3}>
          <Lines lines={[order.customer, order.phone]} caption={`Rep: ${order.rep}`} />
        </CardLarge>
      </div>
    </>
  );
}

function Proposal({ order }: { order: Order }) {
  const production = Math.round(order.systemKw * 1520);
  const perWatt = order.contractValue / (order.systemKw * 1000);
  return (
    <>
      <CardLarge title="Proposal" headingLevel={3}>
        <Facts
          items={[
            ['Proposal #', order.proposalId],
            ['System size', `${formatKw(order.systemKw)} kW DC`],
            ['Panels', order.panels],
            ['Inverter', order.inverter],
            ['Est. production', `${production.toLocaleString('en-US')} kWh / yr`],
            ['Price per watt', `$${perWatt.toFixed(2)}`],
          ]}
        />
      </CardLarge>
      <CardLarge title="Pricing" headingLevel={3}>
        <Facts
          items={[
            ['Contract value', formatMoney(order.contractValue)],
            ['Financing', order.financing],
            ['Federal tax credit (30%)', formatMoney(Math.round(order.contractValue * 0.3))],
            ['Net cost', formatMoney(Math.round(order.contractValue * 0.7))],
          ]}
        />
      </CardLarge>
    </>
  );
}

function Site({ order }: { order: Order }) {
  return (
    <>
      <CardLarge title="Site" headingLevel={3}>
        <Lines lines={[order.street, `${order.city}, CA ${order.zip}`]} />
        <Facts
          items={[
            ['Site ID', order.siteId],
            ['Utility', order.utility],
            ['Roof', order.roof],
            ['Permit office', `City of ${order.city}`],
          ]}
        />
      </CardLarge>
      <CardLarge title="Contact on site" headingLevel={3}>
        <Lines lines={[order.customer, order.phone]} caption={`Rep: ${order.rep}`} />
      </CardLarge>
    </>
  );
}

function Activity({ order }: { order: Order }) {
  return (
    <CardLarge title={`Activity · ${order.activity.length}`} headingLevel={3}>
      <ul className={styles.activity}>
        {order.activity.map((a, i) => (
          <li key={i}>
            <span className="text-medium-semi-bold">{a.what}</span>
            <span className={`text-small-regular ${styles.caption}`}>{`${a.when} · ${a.who}`}</span>
          </li>
        ))}
      </ul>
    </CardLarge>
  );
}

/* ---------- the drawer ---------- */

function OrderDrawer({ order, onClose, onPrev, onNext }: { order: Order; onClose: () => void; onPrev?: () => void; onNext?: () => void }) {
  // Phone view: small buttons keep Order notes, Close and Open in Solarsoft on one line
  const footerSize = useMediaQuery(PHONE_QUERY) ? 'small' : 'medium';
  const [tab, setTab] = useState<DrawerTab>('overview');
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useFlowState<Record<string, string>>('08.notes', {});
  const bodyRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);

  // A new order starts at the top of the body
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [order.id]);

  useEffect(() => {
    if (notesOpen) notesRef.current?.querySelector('textarea')?.focus();
  }, [notesOpen]);

  return (
    <div className={styles.drawer}>
      <header className={styles.header}>
        <div className={styles.toolbar}>
          <p className={`text-small-regular ${styles.crumb}`}>{`Orders  /  ${order.id}`}</p>
          <IconButton size="small" icon="arrow-up" label="Previous order" disabled={!onPrev} onClick={onPrev} />
          <IconButton size="small" icon="arrow-down" label="Next order" disabled={!onNext} onClick={onNext} />
          <IconButton size="small" icon="close" label="Close" onClick={onClose} />
        </div>
        <div className={styles.titleRow}>
          <h2 className={`text-heading-3-bold ${styles.title}`}>{`Order ${order.id}`}</h2>
          <StatusBadge status={order.status} />
          <Badge shape="pill" color={badgeColor[docStatusTone[order.docStatus]]}>
            {`Doc ${order.docStatus.toLowerCase()}`}
          </Badge>
        </div>
        <p className={`text-medium-regular ${styles.subtitle}`}>
          {`${order.customer} · ${order.type} · ${formatKw(order.systemKw)} kW · created ${formatLongDate(order.created)}`}
        </p>
        <Tabs
          aria-label={`Order ${order.id} sections`}
          className={styles.tabs}
          value={tab}
          onChange={t => setTab(t as DrawerTab)}
          items={[
            { id: 'overview', label: 'Overview' },
            { id: 'proposal', label: 'Proposal' },
            { id: 'site', label: 'Site' },
            {
              id: 'activity',
              label: (
                <span className={styles.tabLabel}>
                  Activity<span className={styles.tabCount}>{order.activity.length}</span>
                </span>
              ),
            },
          ]}
        />
      </header>

      <div className={styles.body} ref={bodyRef}>
        {notesOpen && (
          <div ref={notesRef}>
            <CardLarge title="Order notes" headingLevel={3}>
              <TextArea
                label="Note for your team"
                placeholder="Add a note for your team…"
                value={notes[order.id] ?? ''}
                onChange={e => setNotes(all => ({ ...all, [order.id]: e.target.value }))}
                rows={3}
              />
              <p className={`text-small-regular ${styles.caption}`}>Notes are saved as you type and stay with this order.</p>
            </CardLarge>
          </div>
        )}
        {tab === 'overview' && <Overview order={order} />}
        {tab === 'proposal' && <Proposal order={order} />}
        {tab === 'site' && <Site order={order} />}
        {tab === 'activity' && <Activity order={order} />}
      </div>

      <footer className={styles.footer}>
        <Button variant="text" size={footerSize} aria-expanded={notesOpen} onClick={() => setNotesOpen(o => !o)}>
          Order notes
        </Button>
        <span className={styles.spacer} />
        <Button variant="outline" size={footerSize} onClick={onClose}>
          Close
        </Button>
        <Button
          variant="brand"
          size={footerSize}
          onClick={() => showToast(`Order ${order.id} would open in Solarsoft`, { type: 'info', body: 'Solarsoft isn’t part of this prototype.' })}
        >
          Open in Solarsoft ↗
        </Button>
      </footer>
    </div>
  );
}

/** 08 · Order detail drawer (Figma 19:2146; drawer 19:2410): 07 with the order's drawer over it. */
export default function OrderDetailDrawer() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { view, list, update } = useOrdersView();
  const { base } = useOrdersReport();
  const order = getOrder(orderId);
  // Stable across ↑ / ↓ (navigate changes with the URL), so SidePanel doesn't move focus back to the panel
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const close = useCallback(() => navigateRef.current(base), [base]);
  if (!order) return <Navigate to={base} replace />;

  // ↑ / ↓ step through 07's filtered, sorted list, and its page follows so the row stays in view
  const index = list.findIndex(o => o.id === order.id);
  const go = (i: number) => {
    const next = list[i];
    if (!next) return;
    update({ page: Math.floor(i / view.pageSize) + 1 });
    navigate(`${base}/${next.id}`, { replace: true });
  };

  return (
    <LiveOrdersScreen
      overlay={
        <SidePanel label={`Order ${order.id}`} onClose={close}>
          <OrderDrawer
            order={order}
            onClose={close}
            onPrev={index > 0 ? () => go(index - 1) : undefined}
            onNext={index !== -1 && index < list.length - 1 ? () => go(index + 1) : undefined}
          />
        </SidePanel>
      }
    />
  );
}
