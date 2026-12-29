/**
 * The side menus' collapse / expand buttons, one per menu. Each menu's choice is kept in localStorage
 * (`hub360.sideMenus.tier1` / `.tier2`) so it survives a reload. Without a choice a menu follows `auto`.
 */
import { useState } from 'react';

type Choice = 'collapsed' | 'expanded' | null;
const key = (menu: 'tier1' | 'tier2') => `hub360.sideMenus.${menu}`;

function read(menu: 'tier1' | 'tier2'): Choice {
  try {
    const v = localStorage.getItem(key(menu));
    return v === 'collapsed' || v === 'expanded' ? v : null;
  } catch {
    return null;
  }
}

function save(menu: 'tier1' | 'tier2', choice: Choice) {
  try {
    if (choice) localStorage.setItem(key(menu), choice);
    else localStorage.removeItem(key(menu));
  } catch {
    // Storage can be off (private window); the choice just won't survive a reload
  }
}

/** `auto`: whether the menu is collapsed until its button is used (Tier 2 in a narrow window). */
export function useSideMenu(menu: 'tier1' | 'tier2', auto = false) {
  const [choice, setChoice] = useState(() => read(menu));
  const collapsed = choice ? choice === 'collapsed' : auto;
  const toggle = () => {
    // Back to what the menu does by itself: nothing to save, so it follows the window's width again
    const next: Choice = !collapsed === auto ? null : collapsed ? 'expanded' : 'collapsed';
    setChoice(next);
    save(menu, next);
  };
  return { collapsed, toggle };
}
