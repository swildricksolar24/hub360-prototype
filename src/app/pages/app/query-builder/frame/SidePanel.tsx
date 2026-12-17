import { useEffect, useRef, type ReactNode } from 'react';
import { Overlay } from '../../../../../components/Overlay/Overlay';
import styles from './SidePanel.module.css';

export type SidePanelProps = {
  /** Accessible name of the panel (e.g. "Publish report", "Order 2241"). */
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

/**
 * The 560px right-hand panel of Figma 06 (Panel · Publish report, 16:1995) and 08 (Order drawer, 19:2410), over the
 * page behind Volt's Overlay scrim. Escape or a click on the scrim closes it. Full width on a phone.
 */
export function SidePanel({ label, onClose, children, className }: SidePanelProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <Overlay className={styles.scrim} onClick={onClose} />
      <aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className={[styles.panel, className].filter(Boolean).join(' ')}>
        {children}
      </aside>
    </>
  );
}
