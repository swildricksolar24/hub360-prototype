import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/Button/Button';
import { IconButton } from '../../components/IconButton/IconButton';
import { NavTabSmall } from '../../components/NavTabBar/NavTabBar';
import { Toggle } from '../../components/Toggle/Toggle';
import { resetHelperFlags, setHelperFlag, useAnyHelperFlag, useHelperFlag } from './helperFlags';
import styles from './AppShell.module.css';

/*
 * Helper (a prototype tool, not in Figma): controls a page offers for trying states the sample data doesn't show on its own
 * (an empty list, an offline printer, a failed print job…), mostly <HelperToggle> switches bound to helperFlags.ts.
 * A page renders <PrototypeHelper> with its controls; they appear in the shell's
 * panel, opened from the life preserver icon in the tab bar, beside All tabs. The icon is always there; on a page without a
 * helper the panel says so.
 *
 * A dialog (AppModal) is modal, so everything outside it, this panel included, can't be used while it's open. The panel
 * and a copy of its icon move into the dialog instead (HelperInDialog) and go back when it closes.
 */

type HelperSlot = {
  target: HTMLElement | null;
  register: () => () => void;
  /** An open dialog for the panel to sit in; returns how to leave it */
  enterDialog: (dialog: HTMLElement) => () => void;
};
const HelperContext = createContext<HelperSlot | null>(null);

/**
 * Page side: puts this page's prototype controls into the shell's Helper panel. Several can be on screen at once (a
 * record page and its open tab); each `title` starts its own group, in the order they mount.
 */
export function PrototypeHelper({
  title,
  firstInDialog,
  children,
}: {
  title?: string;
  /** Moves the group to the top of the panel while a dialog is open (e.g. what fills in the dialog's form) */
  firstInDialog?: boolean;
  children: ReactNode;
}) {
  const slot = useContext(HelperContext);
  const register = slot?.register;
  useEffect(() => register?.(), [register]);
  if (!slot?.target) return null;
  return createPortal(
    <div className={styles.helperGroup} role="group" aria-label={title} data-first-in-dialog={firstInDialog || undefined}>
      {title && <h3 className={`text-tiny-regular ${styles.helperGroupTitle}`}>{title}</h3>}
      {children}
    </div>,
    slot.target,
  );
}

/** One Helper switch (Volt Toggle) bound to a named flag (helperFlags.ts). */
export function HelperToggle({ flag, label }: { flag: string; label: string }) {
  const on = useHelperFlag(flag);
  return <Toggle label={label} checked={on} onChange={e => setHelperFlag(flag, e.target.checked)} />;
}

/** Dialog side (AppModal renders it): brings the Helper into the <dialog> it's in for as long as that's open. */
export function HelperInDialog() {
  const enterDialog = useContext(HelperContext)?.enterDialog;
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current?.closest('dialog');
    return dialog ? enterDialog?.(dialog) : undefined;
  }, [enterDialog]);
  return <span ref={ref} hidden />;
}

/** Shell side: the panel's state, the provider for the pages, and whether the current page has a helper. */
export function usePrototypeHelper() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const register = useCallback(() => {
    setCount(c => c + 1);
    return () => setCount(c => c - 1);
  }, []);
  // The open dialogs, the top one last
  const [dialogs, setDialogs] = useState<HTMLElement[]>([]);
  const enterDialog = useCallback((dialog: HTMLElement) => {
    setDialogs(list => [...list, dialog]);
    return () => setDialogs(list => list.filter(d => d !== dialog));
  }, []);
  const slot = useMemo(() => ({ target, register, enterDialog }), [target, register, enterDialog]);
  const available = count > 0;
  return { available, open, setOpen, slot, setTarget, dialog: dialogs.at(-1) ?? null };
}

export function PrototypeHelperProvider({ slot, children }: { slot: HelperSlot; children: ReactNode }) {
  return <HelperContext.Provider value={slot}>{children}</HelperContext.Provider>;
}

/**
 * The panel: under the tab bar at the top right, below the helper icon. Always rendered (so pages can fill it), hidden
 * until opened. Closes on its × button, Escape or a press outside it (the icon toggles it). With a dialog open it's drawn
 * in the dialog, with its icon over the tab bar's.
 */
export function PrototypeHelperPanel({
  open,
  available,
  dialog,
  onClose,
  onToggle,
  setTarget,
}: {
  open: boolean;
  /** Whether the current page offers a helper; if not, the panel says so. */
  available: boolean;
  /** The open dialog to sit in, if any */
  dialog: HTMLElement | null;
  onClose: () => void;
  onToggle: () => void;
  setTarget: (el: HTMLDivElement | null) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const anyOn = useAnyHelperFlag();

  // Where the tab bar's icon is, so the dialog's copy sits right over it
  const [iconAt, setIconAt] = useState<{ top: number; right: number } | null>(null);
  useLayoutEffect(() => {
    const icon = dialog && document.querySelector('[data-prototype-helper-toggle]:not([data-in-dialog])');
    if (!icon) return setIconAt(null);
    const r = icon.getBoundingClientRect();
    setIconAt({ top: r.top, right: window.innerWidth - r.right });
  }, [dialog]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !t.closest('[data-prototype-helper-toggle]')) onClose();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // in a dialog, Escape closes the Helper first, not the dialog
      onClose();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const panel = (
    <section
      ref={ref}
      id="prototype-helper"
      className={styles.helper}
      data-in-dialog={dialog ? true : undefined}
      aria-labelledby="prototype-helper-title"
      hidden={!open}
    >
      <div className={styles.helperHead}>
        <h2 id="prototype-helper-title" className="text-small-bold">
          Helper
        </h2>
        <IconButton size="medium" icon="close" label="Close Helper" onClick={onClose} />
      </div>
      <p className={`text-small-regular ${styles.helperNote}`}>Not part of the design.</p>
      {!available && <p className={`text-small-regular ${styles.helperEmpty}`}>No Settings Here</p>}
      <div ref={setTarget} className={styles.helperBody} hidden={!available} />
      {/* Any switch left on (here or on another page) can be cleared from any page */}
      {anyOn && (
        <div className={styles.helperFoot}>
          <Button size="medium" variant="outline" onClick={resetHelperFlags}>
            Turn All Off
          </Button>
        </div>
      )}
    </section>
  );
  if (!dialog) return panel;
  return createPortal(
    <>
      {available && iconAt && (
        <div className={styles.helperDialogIcon} style={iconAt}>
          <NavTabSmall
            icon="life-preserver"
            label="Helper"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="prototype-helper"
            data-prototype-helper-toggle=""
            data-in-dialog=""
            onClick={onToggle}
          />
        </div>
      )}
      {panel}
    </>,
    dialog,
  );
}
