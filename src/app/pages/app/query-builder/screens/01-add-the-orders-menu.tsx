import { useMemo, useState } from 'react';
import { QbFrame } from '../frame/QbFrame';
import { Page, PageHeader } from '../frame/Page';
import { reportPathFor, useMarkDone, useRun } from '../prototype/run';
import { useFillIns, useFlowState } from '../prototype/store';
import { showToast } from '../prototype/toast';
import { Button } from '../../../../../components/Button/Button';
import { CardLarge } from '../../../../../components/Cards/Cards';
import { Checkbox } from '../../../../../components/Checkbox/Checkbox';
import { Dropdown } from '../../../../../components/Dropdown/Dropdown';
import { Icon } from '../../../../../components/Icon/Icon';
import { IconButton } from '../../../../../components/IconButton/IconButton';
import { TreeList, type TreeNode } from '../../../../../components/ListBox/TreeList';
import { MenuTreeRow } from '../../../../../components/MenuTreeRow/MenuTreeRow';
import { Modal } from '../../../../../components/Modal/Modal';
import { SearchInput } from '../../../../../components/SearchBar/SearchBar';
import { Tag } from '../../../../../components/Tag/Tag';
import { TextInput } from '../../../../../components/TextInput/TextInput';
import { Toggle } from '../../../../../components/Toggle/Toggle';
import styles from './01-add-the-orders-menu.module.css';

/* ---------- Data ---------- */

type IconKey = 'cube' | 'grid' | 'file' | 'database' | 'user' | 'star' | 'settings' | 'lines' | 'help' | 'shield';

/** Volt Icon for each of the Figma menu icons, and its accessible name in the picker. */
const icons: Record<IconKey, { name: string; label: string }> = {
  cube: { name: 'orders', label: 'Box' },
  grid: { name: 'dashboard', label: 'Grid' },
  file: { name: 'document', label: 'Document' },
  database: { name: 'data', label: 'Database' },
  user: { name: 'account', label: 'Person' },
  star: { name: 'star', label: 'Star' },
  settings: { name: 'settings', label: 'Settings' },
  lines: { name: 'filter', label: 'Lines' },
  help: { name: 'question-mark-help', label: 'Help' },
  shield: { name: 'shield', label: 'Shield' },
};

/** The seven choices in the editor's Icon row (Figma 11:1120). */
const pickerIcons: IconKey[] = ['cube', 'grid', 'file', 'database', 'user', 'star', 'settings'];

type MenuItem = {
  id: string;
  label: string;
  /** Page or report the item opens ('' = not linked yet) */
  opens: string;
  icon: IconKey;
  parent: string | null;
  visible: boolean;
  isNew?: boolean;
  /** Empty = everyone */
  roles: string[];
  module: string;
  locked: boolean;
};

const base = { roles: [] as string[], module: 'all', locked: false, visible: true, parent: null };

/** Figma "App menu" (11:897). Help & Support holds two collapsed items: the Figma counts 9 items, 7 visible. */
const initialMenu: MenuItem[] = [
  { ...base, id: 'dashboard', label: 'Dashboard', opens: '/dashboard', icon: 'grid' },
  { ...base, id: 'query-builder', label: 'Query Builder', opens: '/query-builder', icon: 'lines' },
  { ...base, id: 'data-sources', label: 'Data Sources', opens: '/query-builder/sources', icon: 'database', parent: 'query-builder' },
  { ...base, id: 'reports', label: 'Reports', opens: '/query-builder/reports', icon: 'file', parent: 'query-builder' },
  { ...base, id: 'orders', label: '', opens: '', icon: 'cube', isNew: true },
  { ...base, id: 'help', label: 'Help & Support', opens: '/help', icon: 'help', visible: false },
  { ...base, id: 'help-guides', label: 'Guides', opens: '/help/guides', icon: 'file', parent: 'help' },
  { ...base, id: 'help-contact', label: 'Contact support', opens: '/help/contact', icon: 'user', parent: 'help' },
  { ...base, id: 'security', label: 'Security', opens: '/security', icon: 'shield', visible: false },
];

const pageOptions = [
  { value: '/dashboard', label: 'Dashboard · /dashboard' },
  { value: '/query-builder', label: 'Query Builder · /query-builder' },
  { value: '/query-builder/sources', label: 'Data Sources · /query-builder/sources' },
  { value: '/query-builder/reports', label: 'Reports · /query-builder/reports' },
  { value: '/help', label: 'Help & Support · /help' },
  { value: '/security', label: 'Security · /security' },
  { value: '/reports/orders', label: 'Orders report', disabled: true, hint: 'Publish it first' },
];

const moduleOptions = [
  { value: 'all', label: 'All modules' },
  { value: 'sales', label: 'Sales' },
  { value: 'operations', label: 'Operations' },
  { value: 'finance', label: 'Finance' },
  { value: 'hr', label: 'HR' },
];

const roleOptions = ['Admin', 'Sales', 'Operations', 'Finance'];

const NOT_LINKED = 'Not linked yet · pick a report later';
const LABEL_ID = 's01-label';
const END = '__end';

/* ---------- Tree helpers ---------- */

const hasChildren = (items: MenuItem[], id: string) => items.some(i => i.parent === id);

function moveAmongSiblings(items: MenuItem[], id: string, dir: -1 | 1) {
  const item = items.find(i => i.id === id);
  if (!item) return items;
  const siblings = items.filter(i => i.parent === item.parent);
  const other = siblings[siblings.indexOf(item) + dir];
  if (!other) return items;
  const next = [...items];
  next[items.indexOf(item)] = other;
  next[items.indexOf(other)] = item;
  return next;
}

/** Drop `dragId` just above `targetId` (null = end of the menu). The menu is one level deep. */
function dropBefore(items: MenuItem[], dragId: string, targetId: string | null) {
  const drag = items.find(i => i.id === dragId);
  if (!drag || dragId === targetId) return items;
  let parent: string | null = null;
  let beforeId = targetId;
  if (targetId) {
    const target = items.find(i => i.id === targetId)!;
    if (target.parent === dragId) return items;
    parent = target.parent;
    if (parent && hasChildren(items, dragId)) {
      // An item with children stays at the top level: drop it above the target's parent.
      beforeId = parent;
      parent = null;
    }
  }
  const rest = items.filter(i => i.id !== dragId);
  const index = beforeId ? rest.findIndex(i => i.id === beforeId) : rest.length;
  rest.splice(index, 0, { ...drag, parent });
  return rest;
}

/* ---------- Screen ---------- */

export default function AddTheOrdersMenuScreen() {
  const { fresh } = useRun();
  const markDone = useMarkDone();
  const [published] = useFlowState<{ name: string } | null>('06.published', null);
  const reportPath = published ? reportPathFor(published.name) : null;
  // A new workspace has no Orders item yet: the user adds one for the report they published
  const [menu, setMenu] = useFlowState<MenuItem[]>('01.menu', fresh ? initialMenu.filter(i => i.id !== 'orders') : initialMenu);
  const [selectedId, setSelectedId] = useFlowState<string>('01.selected', fresh ? '' : 'orders');
  const [draft, setDraft] = useFlowState<MenuItem | null>('01.draft', () => (fresh ? null : initialMenu.find(i => i.id === 'orders')!));
  const [collapsed, setCollapsed] = useState<string[]>(['help']);
  const [query, setQuery] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [labelError, setLabelError] = useState(false);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const focusLabel = () => document.getElementById(LABEL_ID)?.focus();

  const saved = menu.find(i => i.id === selectedId) ?? null;
  const editing = draft && draft.id === selectedId ? draft : saved;
  const dirty = !!saved && !!editing && JSON.stringify(saved) !== JSON.stringify(editing);

  const select = (id: string) => {
    const item = menu.find(i => i.id === id);
    if (!item) return;
    if (dirty && id !== selectedId) showToast('Unsaved changes discarded', { type: 'info' });
    setSelectedId(id);
    setDraft({ ...item });
    setLabelError(false);
    setRolesOpen(false);
  };

  const update = (patch: Partial<MenuItem>) => {
    if (!editing) return;
    setDraft({ ...editing, ...patch });
    if (patch.label) setLabelError(false);
  };

  const addItem = (focus = true) => {
    const item: MenuItem = { ...base, id: `item-${Date.now()}`, label: '', opens: '', icon: 'cube', isNew: true };
    setMenu(m => [...m, item]);
    setSelectedId(item.id);
    setDraft(item);
    setLabelError(false);
    setQuery('');
    if (focus) window.setTimeout(focusLabel, 0);
    return item;
  };

  const saveItem = () => {
    if (!editing) return;
    const label = editing.label.trim();
    if (!label) {
      setLabelError(true);
      focusLabel();
      return;
    }
    const next = { ...editing, label };
    setMenu(m => m.map(i => (i.id === next.id ? next : i)));
    setDraft(next);
    setRolesOpen(false);
    if (fresh && reportPath && next.opens === reportPath) {
      markDone('menu');
      showToast(`“${label}” saved to the app menu`, { body: `It opens ${published!.name}. Next, open the live report.` });
    } else {
      showToast(`“${label}” saved to the app menu`);
    }
  };

  const cancel = () => {
    if (!saved) return;
    setDraft({ ...saved });
    setLabelError(false);
    setRolesOpen(false);
    showToast(dirty ? 'Changes discarded' : 'Nothing to discard', { type: 'info' });
  };

  const setVisible = (id: string, visible: boolean) => {
    setMenu(m => m.map(i => (i.id === id ? { ...i, visible } : i)));
    if (draft?.id === id) setDraft({ ...draft, visible });
  };

  const remove = (id: string) => {
    const item = menu.find(i => i.id === id);
    const next = menu.filter(i => i.id !== id && i.parent !== id);
    setMenu(next);
    showToast(`Removed “${item?.label || 'New item'}”`, { type: 'info' });
    if (id === selectedId || saved?.parent === id) {
      const first = next[0];
      setSelectedId(first?.id ?? '');
      setDraft(first ? { ...first } : null);
    }
  };

  const move = (id: string, dir: -1 | 1) => setMenu(m => moveAmongSiblings(m, id, dir));

  const fillIns = useMemo(() => {
    // New Query: the item for the report the user published (none until there is one)
    if (fresh) {
      if (!published || !reportPath) return [];
      return [
        {
          label: `Menu item for ${published.name}`,
          apply: () => {
            const target = menu.find(i => i.isNew && !i.label) ?? addItem(false);
            setSelectedId(target.id);
            setDraft({
              ...target,
              label: published.name,
              parent: null,
              opens: reportPath,
              icon: 'cube',
              visible: true,
              roles: [],
              module: 'all',
            });
            setLabelError(false);
          },
        },
      ];
    }
    return [
      {
        label: 'Orders menu item (Figma sample)',
        apply: () => {
          const target = menu.find(i => i.id === 'orders') ?? menu.find(i => i.isNew) ?? addItem(false);
          setSelectedId(target.id);
          setDraft({ ...target, label: 'Orders', parent: null, opens: '', icon: 'cube', visible: true, roles: [], module: 'all' });
          setLabelError(false);
        },
      },
    ];
  }, [menu, fresh, published, reportPath]);
  useFillIns('01', fillIns);

  // Opens: in New Query the report the user published takes the place of Figma's "Orders report"
  const opensOptions = fresh
    ? [
        ...pageOptions.filter(o => o.value !== '/reports/orders'),
        published && reportPath
          ? { value: reportPath, label: `${published.name} · ${reportPath}` }
          : { value: '/reports/new', label: 'Your report', disabled: true, hint: 'Publish it first' },
      ]
    : pageOptions;

  // Rows to render: the saved menu, with the selected item showing its unsaved edits live.
  const live = menu.map(i => (editing && i.id === editing.id ? editing : i));
  const q = query.trim().toLowerCase();
  const matches = (i: MenuItem) => !q || i.label.toLowerCase().includes(q) || i.opens.toLowerCase().includes(q);
  const rows: { item: MenuItem; depth: 0 | 1 }[] = [];
  for (const top of live.filter(i => !i.parent)) {
    const kids = live.filter(i => i.parent === top.id);
    const kidMatches = kids.filter(k => matches(k) || (q && matches(top)));
    if (q && !matches(top) && kidMatches.length === 0) continue;
    rows.push({ item: top, depth: 0 });
    if (q || !collapsed.includes(top.id)) kidMatches.forEach(k => rows.push({ item: k, depth: 1 }));
  }
  const anyCollapsed = collapsed.some(id => hasChildren(menu, id));
  const visibleCount = menu.filter(i => i.visible).length;

  const parentOf = (i: MenuItem) => menu.find(p => p.id === i.parent);
  const editingHasChildren = !!editing && hasChildren(menu, editing.id);
  const parentOptions = [
    { value: '', label: 'None (top level)' },
    ...menu
      .filter(i => !i.parent && i.id !== editing?.id)
      .map(i => ({
        value: i.id,
        label: i.label || 'New item',
        disabled: editingHasChildren,
        hint: editingHasChildren ? 'Items with children stay at the top level' : undefined,
      })),
  ];

  const endDrag = () => {
    setDragId(null);
    setOverId(null);
  };

  return (
    <QbFrame active="navigation" breadcrumb={['Build', 'Navigation']}>
      <Page>
        <PageHeader
          title="Navigation"
          subtitle="Shape the app menu people see. Drag to reorder, click an item to edit it."
          actions={
            <>
              <Button variant="outline" size="medium" onClick={() => setPreviewOpen(true)}>
                Preview as user
              </Button>
              <Button variant="brand" size="medium" onClick={() => addItem()}>
                + New item
              </Button>
            </>
          }
        />

        <div className={styles.body}>
          {/* ---------- App menu (11:897) ---------- */}
          <CardLarge title="App menu">
            <div className={styles.menuMeta}>
              <p className={`text-medium-regular ${styles.weak}`}>
                {menu.length} items · {visibleCount} visible to users
              </p>
              <Button
                variant="text"
                size="small"
                onClick={() => setCollapsed(anyCollapsed ? [] : menu.filter(i => hasChildren(menu, i.id)).map(i => i.id))}
              >
                {anyCollapsed ? 'Expand all' : 'Collapse all'}
              </Button>
            </div>
            <SearchInput
              placeholder="Search menu items"
              aria-label="Search menu items"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <ul className={styles.tree} aria-label="App menu items">
              {rows.map(({ item, depth }) => {
                const parent = parentOf(item);
                const siblings = menu.filter(i => i.parent === item.parent);
                const index = siblings.findIndex(s => s.id === item.id);
                return (
                  <li key={item.id}>
                    <MenuTreeRow
                      label={item.label || 'New item'}
                      sub={item.opens || NOT_LINKED}
                      icon={icons[item.icon].name}
                      depth={depth}
                      selected={item.id === selectedId}
                      muted={!item.visible || (parent ? !parent.visible : false)}
                      badge={
                        item.isNew
                          ? { label: 'New', variant: 'base' }
                          : !item.visible
                            ? { label: 'Hidden', variant: 'outline' }
                            : undefined
                      }
                      locked={item.locked}
                      dropTarget={!!dragId && overId === item.id && dragId !== item.id}
                      onSelect={() => select(item.id)}
                      draggable={!item.locked && !q}
                      onDragStart={e => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', item.id);
                        setDragId(item.id);
                      }}
                      onDragOver={e => {
                        if (!dragId) return;
                        e.preventDefault();
                        setOverId(item.id);
                      }}
                      onDrop={e => {
                        e.preventDefault();
                        if (dragId) setMenu(m => dropBefore(m, dragId, item.id));
                        endDrag();
                      }}
                      onDragEnd={endDrag}
                      actions={[
                        { label: 'Edit', onSelect: () => select(item.id) },
                        { label: 'Move up', onSelect: () => move(item.id, -1), disabled: item.locked || index <= 0 },
                        { label: 'Move down', onSelect: () => move(item.id, 1), disabled: item.locked || index === siblings.length - 1 },
                        { label: item.visible ? 'Hide from menu' : 'Show in menu', onSelect: () => setVisible(item.id, !item.visible) },
                        { label: 'Remove', onSelect: () => remove(item.id), disabled: item.locked },
                      ]}
                    />
                  </li>
                );
              })}
              {rows.length === 0 && <li className={`text-medium-regular ${styles.empty}`}>No menu items match “{query}”.</li>}
            </ul>
            <div
              className={styles.addZone}
              data-drop={(!!dragId && overId === END) || undefined}
              onDragOver={e => {
                if (!dragId) return;
                e.preventDefault();
                setOverId(END);
              }}
              onDrop={e => {
                e.preventDefault();
                if (dragId) setMenu(m => dropBefore(m, dragId, null));
                endDrag();
              }}
            >
              <Button variant="text" size="small" onClick={() => addItem()}>
                + Add item here
              </Button>
            </div>
          </CardLarge>

          {/* ---------- Item editor (11:1076) ---------- */}
          {!editing ? (
            <CardLarge title="No item selected">
              <p className={`text-medium-regular ${styles.weak}`}>
                {fresh ? 'Choose + New item to add one for your report.' : 'Pick a menu item to edit it.'}
              </p>
            </CardLarge>
          ) : (
            <CardLarge
              title={
                <span className={styles.editorTitle}>
                  <span className={styles.editorTile}>
                    <Icon name={icons[editing.icon].name} size={24} color="currentColor" />
                  </span>
                  <span className={styles.editorName}>{editing.label || 'New item'}</span>
                </span>
              }
            >
              <div className={styles.editorMeta}>
                <p className={`text-medium-regular ${styles.weak}`}>
                  {parentOf(editing) ? `Inside ${parentOf(editing)!.label}` : 'Top-level item'} ·{' '}
                  {editing.isNew ? 'added just now' : editing.opens || 'not linked yet'}
                </p>
                <Toggle label="Visible" position="right" checked={editing.visible} onChange={e => update({ visible: e.target.checked })} />
              </div>

              <h3 className={`text-large-bold ${styles.section}`}>Basics</h3>
              <div className={styles.pair}>
                <TextInput
                  id={LABEL_ID}
                  label="Label"
                  placeholder="What people see in the menu"
                  value={editing.label}
                  onChange={e => update({ label: e.target.value })}
                  onKeyDown={e => e.key === 'Enter' && saveItem()}
                  error={labelError ? 'Give the item a label' : undefined}
                />
                <Dropdown
                  label="Parent"
                  options={parentOptions}
                  value={editing.parent ?? ''}
                  onChange={v => update({ parent: (v as string) || null })}
                />
              </div>
              <div className={styles.field}>
                <Dropdown
                  label="Opens"
                  placeholder="Choose a page or report…"
                  options={opensOptions}
                  value={editing.opens || null}
                  onChange={v => update({ opens: v as string })}
                />
                <p className={`text-small-regular ${styles.weak}`}>
                  {fresh
                    ? published
                      ? `Pick ${published.name} so the item opens your report.`
                      : 'Publish your report first, then pick it here.'
                    : 'Leave empty for now. When you publish the Orders report, you can pin it here in one click.'}
                </p>
              </div>
              <div className={styles.field}>
                <span className={`text-medium-regular ${styles.fieldLabel}`} id="s01-icon-label">
                  Icon
                </span>
                <div className={styles.icons} role="group" aria-labelledby="s01-icon-label">
                  {pickerIcons.map(key => (
                    <IconButton
                      key={key}
                      size="small"
                      icon={icons[key].name}
                      label={icons[key].label}
                      title={icons[key].label}
                      selected={editing.icon === key}
                      onClick={() => update({ icon: key })}
                    />
                  ))}
                </div>
              </div>

              <hr className={styles.divider} />
              <h3 className={`text-large-bold ${styles.section}`}>Who sees it</h3>
              <div className={styles.field}>
                <span className={`text-medium-regular ${styles.fieldLabel}`}>Roles</span>
                <div className={styles.roles}>
                  {(editing.roles.length === 0 ? ['Everyone'] : editing.roles).map(r => (
                    <Tag key={r} size="small">
                      {r}
                    </Tag>
                  ))}
                  <Button variant="text" size="small" onClick={() => setRolesOpen(o => !o)} aria-expanded={rolesOpen}>
                    {rolesOpen ? 'Done' : '+ Limit to roles'}
                  </Button>
                </div>
                {rolesOpen && (
                  <div className={styles.roleList} role="group" aria-label="Roles that see this item">
                    {roleOptions.map(r => (
                      <Checkbox
                        key={r}
                        size="small"
                        label={r}
                        checked={editing.roles.includes(r)}
                        onChange={e =>
                          update({
                            roles: e.target.checked
                              ? roleOptions.filter(o => o === r || editing.roles.includes(o))
                              : editing.roles.filter(o => o !== r),
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
              <Dropdown label="Module" options={moduleOptions} value={editing.module} onChange={v => update({ module: v as string })} />

              <div className={styles.footer}>
                <div className={styles.lock}>
                  <Icon name="lock" size={20} />
                  <Toggle
                    label="Lock item to prevent accidental moves"
                    position="right"
                    checked={editing.locked}
                    onChange={e => update({ locked: e.target.checked })}
                  />
                </div>
                <div className={styles.footerActions}>
                  <Button variant="outline" size="medium" onClick={cancel}>
                    Cancel
                  </Button>
                  <Button variant="brand" size="medium" onClick={saveItem}>
                    Save item
                  </Button>
                </div>
              </div>
            </CardLarge>
          )}
        </div>
      </Page>
      <MenuPreview open={previewOpen} items={menu} onClose={() => setPreviewOpen(false)} />
    </QbFrame>
  );
}

/* ---------- Preview as user (Volt Modal + TreeList) ---------- */

function MenuPreview({ open, items, onClose }: { open: boolean; items: MenuItem[]; onClose: () => void }) {
  const [role, setRole] = useState('everyone');
  const [current, setCurrent] = useState<string | null>(null);

  const sees = (i: MenuItem) => i.visible && !!i.label && (i.roles.length === 0 || (role !== 'everyone' && i.roles.includes(role)));
  const nodes: TreeNode[] = items
    .filter(i => !i.parent && sees(i))
    .map(top => {
      const children = items.filter(k => k.parent === top.id && sees(k)).map(k => ({ id: k.id, label: k.label }));
      return { id: top.id, label: top.label, children: children.length ? children : undefined };
    });

  return (
    <Modal
      open={open}
      onClose={onClose}
      variant="sectioned"
      width={480}
      title="Preview as user"
      description="Shows saved items only. Unsaved edits aren’t included."
      actions={
        <Button variant="brand" size="medium" onClick={onClose}>
          Done
        </Button>
      }
    >
      <Dropdown
        label="Signed in as"
        options={[{ value: 'everyone', label: 'Any user' }, ...roleOptions.map(r => ({ value: r, label: r }))]}
        value={role}
        onChange={v => setRole(v as string)}
      />
      {nodes.length === 0 ? (
        <p className={`text-medium-regular ${styles.weak}`}>This user sees no menu items.</p>
      ) : (
        <TreeList
          key={role}
          aria-label="Menu preview"
          nodes={nodes}
          selectable="all"
          defaultExpanded={nodes.map(n => n.id)}
          value={current}
          onChange={id => setCurrent(id)}
        />
      )}
    </Modal>
  );
}
