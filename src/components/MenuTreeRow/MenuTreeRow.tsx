import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { ContextMenu, type ContextMenuItem } from '../ContextMenu/ContextMenu';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Tag } from '../Tag/Tag';
import styles from './MenuTreeRow.module.css';

export type MenuTreeRowAction = { label: string; onSelect: () => void; disabled?: boolean };

export type MenuTreeRowProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> & {
  /** The item's label (Figma Medium Semi-Bold). */
  label: ReactNode;
  /** The path or note under the label ("/dashboard", "Not linked yet · pick a report later"). */
  sub?: ReactNode;
  /** Volt Icon name shown in the icon tile. */
  icon: string;
  /** 0 = top level, 1 = a child item (indented). */
  depth?: 0 | 1;
  /** The item open in the editor: Brand Teal Fill/Weaker with a Brand Teal stroke. */
  selected?: boolean;
  /** Hidden from users (the item or its parent): the text and icons fade to Gray Text/Weak. */
  muted?: boolean;
  /** Tag before the ••• button: "New" (Tag Base) or "Hidden" (Tag Outline). */
  badge?: { label: string; variant: 'base' | 'outline' };
  /** Locked items show a lock instead of the drag handle. */
  locked?: boolean;
  /** A dragged row is over this one: shows the drop line above it. */
  dropTarget?: boolean;
  /** Called when the row (its icon, label or path) is clicked. */
  onSelect?: () => void;
  /** The ••• menu's commands (a Volt ContextMenu). */
  actions?: MenuTreeRowAction[];
};

/**
 * One row of the Navigation screen's "App menu" tree (Figma DB Item / Dashboard 11:920, child 11:965, selected 11:1008,
 * hidden 11:1031). Volt has no draggable tree row with commands, so it is built in Volt's style from Volt parts: the
 * drag handle Icon, a Gray Fill/Weaker icon tile, a Tag for New / Hidden, and an IconButton opening a ContextMenu.
 * Pass the native drag props (`draggable`, `onDragStart`, `onDragOver`, `onDrop`…) to make it reorderable.
 */
export function MenuTreeRow({
  label,
  sub,
  icon,
  depth = 0,
  selected = false,
  muted = false,
  badge,
  locked = false,
  dropTarget = false,
  onSelect,
  actions,
  className,
  ...rest
}: MenuTreeRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);

  // Close the ••• menu on a click outside it
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    buttonRef.current?.querySelector('button')?.focus();
  };

  const items: ContextMenuItem[] = (actions ?? []).map(a => ({
    label: a.label,
    disabled: a.disabled,
    onSelect: () => {
      setMenuOpen(false);
      a.onSelect();
    },
  }));

  return (
    <div
      className={[styles.row, className].filter(Boolean).join(' ')}
      data-depth={depth || undefined}
      data-selected={selected || undefined}
      data-muted={muted || undefined}
      data-drop={dropTarget || undefined}
      {...rest}
    >
      <span className={styles.handle} title={locked ? 'Locked' : 'Drag to reorder'} aria-hidden>
        <Icon name={locked ? 'lock' : 'drag-indicator'} size={20} color="currentColor" />
      </span>
      <button type="button" className={styles.main} onClick={onSelect} aria-current={selected ? 'true' : undefined}>
        <span className={styles.tile}>
          <Icon name={icon} size={20} color="currentColor" />
        </span>
        <span className={styles.text}>
          <span className={`text-medium-semi-bold ${styles.label}`}>{label}</span>
          {sub && <span className={`text-small-regular ${styles.sub}`}>{sub}</span>}
        </span>
      </button>
      {badge && (
        <Tag variant={badge.variant} size="small" className={styles.badge}>
          {badge.label}
        </Tag>
      )}
      {items.length > 0 && (
        <div className={styles.more} ref={moreRef}>
          <div ref={buttonRef}>
            <IconButton
              size="small"
              icon="more"
              label={`More actions for ${typeof label === 'string' ? label : 'this item'}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(o => !o)}
            />
          </div>
          {menuOpen && (
            <div className={styles.popup}>
              <ContextMenu aria-label="Menu item actions" autoFocus items={items} onClose={closeMenu} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
