import { useEffect } from 'react';
import { useMediaQuery } from '../shell/useMediaQuery';
import { AppModal } from './AppModal';
import styles from './NarrowScreenModal.module.css';

/** The width at which the prototype (desktop only) opens the narrow-screen modal. */
const NARROW_SCREEN = '(max-width: 1023px)';

/**
 * A blocking AppModal on every screen (sign-in included) while the window is narrower than 1024px, asking for a wider
 * window. It has no close button, and Escape and the scrim do nothing; it goes away once the window is 1024px or wider.
 */
export function NarrowScreenModal() {
  const narrow = useMediaQuery(NARROW_SCREEN);

  // Chrome closes a modal <dialog> on a repeated Escape even when its cancel event is prevented, so stop the key itself
  useEffect(() => {
    if (!narrow) return;
    const block = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.preventDefault();
    };
    window.addEventListener('keydown', block, true);
    return () => window.removeEventListener('keydown', block, true);
  }, [narrow]);

  return (
    <AppModal
      open={narrow}
      className={styles.panel}
      // Scales with the window: its full width, less the dialog's 24px margin on each side
      width="100%"
      title="Make your window wider"
      description="This site is best viewed in a browser window at least 1024px wide."
    />
  );
}
