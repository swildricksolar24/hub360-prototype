import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * Prototype state shared across screens, kept in sessionStorage so a reload keeps what the user did.
 * Each screen owns its own keys (prefix them with the screen code, e.g. "02.connection").
 */
type Store = {
  values: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
  reset: () => void;
  fillIns: FillIn[];
  setFillIns: (owner: string, items: FillIn[] | null) => void;
};

export type FillIn = { label: string; apply: () => void };

const STORAGE_KEY = 'qb-prototype';
const Ctx = createContext<Store | null>(null);

function load(): Record<string, unknown> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<Record<string, unknown>>(load);
  const [fillInsByOwner, setFillInsByOwner] = useState<Record<string, FillIn[]>>({});

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(values));
  }, [values]);

  const set = useCallback((key: string, value: unknown) => setValues((v) => ({ ...v, [key]: value })), []);
  const reset = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setValues({});
  }, []);
  const setFillIns = useCallback((owner: string, items: FillIn[] | null) => {
    setFillInsByOwner((all) => {
      const next = { ...all };
      if (items) next[owner] = items;
      else delete next[owner];
      return next;
    });
  }, []);

  const store = useMemo<Store>(
    () => ({ values, set, reset, fillIns: Object.values(fillInsByOwner).flat(), setFillIns }),
    [values, set, reset, fillInsByOwner, setFillIns],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('PrototypeProvider missing');
  return s;
}

/**
 * Like useState, but shared by every screen and kept for the session. `initial` is used until the key is set.
 * Values must be JSON-serialisable.
 */
export function useFlowState<T>(key: string, initial: T | (() => T)) {
  const { values, set } = useStore();
  const initialRef = useRef<T | undefined>(undefined);
  if (!(key in values) && initialRef.current === undefined) {
    initialRef.current = typeof initial === 'function' ? (initial as () => T)() : initial;
  }
  const value = (key in values ? values[key] : initialRef.current) as T;
  const valueRef = useRef(value);
  valueRef.current = value;
  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(valueRef.current) : next;
      valueRef.current = resolved;
      set(key, resolved);
    },
    [key, set],
  );
  return [value, setValue] as const;
}

/** Clears every useFlowState value (PrototypeBar → Reset prototype). */
export function useResetPrototype() {
  return useStore().reset;
}

/**
 * Register the sample fill-ins this screen offers in the PrototypeBar helper menu (forms start blank; a
 * fill-in fills them). Pass a stable array (useMemo) — it is re-registered when it changes.
 */
export function useFillIns(owner: string, items: FillIn[]) {
  const { setFillIns } = useStore();
  useEffect(() => {
    setFillIns(owner, items);
    return () => setFillIns(owner, null);
  }, [owner, items, setFillIns]);
}

export function useRegisteredFillIns() {
  return useStore().fillIns;
}
