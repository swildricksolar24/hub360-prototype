import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

/**
 * Prototype state shared across screens, kept in sessionStorage so a reload keeps what the user did.
 * Each screen owns its own keys (prefix them with the screen code, e.g. "02.connection").
 */
type Store = {
  values: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
  /** Sets a key from its current stored value (for updates made from several screens, e.g. the run's ticked steps). */
  patch: (key: string, update: (current: unknown) => unknown) => void;
  reset: () => void;
  /** Goes up by one on every reset; QueryBuilderLayout keys the screens on it so their local state starts over too. */
  generation: number;
  fillIns: FillIn[];
  setFillIns: (owner: string, items: FillIn[] | null) => void;
};

export type FillIn = { label: string; apply: () => void };

/** The Figma walkthrough's data; the New Query run keeps its own, so the two never mix. */
export const WALKTHROUGH_STORAGE = 'qb-prototype';
export const NEW_QUERY_STORAGE = 'qb-new-query';
const Ctx = createContext<Store | null>(null);
/** Sent on window whenever a run's data is saved */
const SAVED_EVENT = 'qb-prototype-saved';

function load(storageKey: string): Record<string, unknown> {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
  } catch {
    return {};
  }
}

export function PrototypeProvider({ storageKey = WALKTHROUGH_STORAGE, children }: { storageKey?: string; children: ReactNode }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => load(storageKey));
  const [generation, setGeneration] = useState(0);
  const [fillInsByOwner, setFillInsByOwner] = useState<Record<string, FillIn[]>>({});

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(values));
    window.dispatchEvent(new Event(SAVED_EVENT));
  }, [storageKey, values]);

  const set = useCallback((key: string, value: unknown) => setValues((v) => ({ ...v, [key]: value })), []);
  const patch = useCallback(
    (key: string, update: (current: unknown) => unknown) =>
      setValues((v) => {
        const next = update(v[key]);
        return next === v[key] ? v : { ...v, [key]: next };
      }),
    [],
  );
  const reset = useCallback(() => {
    sessionStorage.removeItem(storageKey);
    setValues({});
    setGeneration((g) => g + 1);
  }, [storageKey]);
  const setFillIns = useCallback((owner: string, items: FillIn[] | null) => {
    setFillInsByOwner((all) => {
      const next = { ...all };
      if (items) next[owner] = items;
      else delete next[owner];
      return next;
    });
  }, []);

  const store = useMemo<Store>(
    () => ({ values, set, patch, reset, generation, fillIns: Object.values(fillInsByOwner).flat(), setFillIns }),
    [values, set, patch, reset, generation, fillInsByOwner, setFillIns],
  );
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('PrototypeProvider missing');
  return s;
}

/**
 * Like useState, but shared by every screen and kept for the session. `initial` is used until the key is set.
 * Values must be JSON-serialisable.
 */
export function useFlowState<T>(key: string, initial: T | (() => T)) {
  const { values, set, generation } = useStore();
  const initialRef = useRef<T | undefined>(undefined);
  // A reset drops every value: take `initial` afresh
  const generationRef = useRef(generation);
  if (generationRef.current !== generation) {
    generationRef.current = generation;
    initialRef.current = undefined;
  }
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

const onSaved = (listener: () => void) => {
  window.addEventListener(SAVED_EVENT, listener);
  return () => window.removeEventListener(SAVED_EVENT, listener);
};

/**
 * Something worked out from a run's saved data, for the app shell, which sits outside PrototypeProvider. `read` returns
 * a plain value (a boolean, a string), so the shell only renders again when it changes.
 */
export function useSavedFlow<T extends string | number | boolean>(storageKey: string, read: (values: Record<string, unknown>) => T) {
  return useSyncExternalStore(onSaved, () => read(load(storageKey)));
}

/**
 * Changes a value of the run that isn't on screen (New Query adding to the walkthrough's Data Sources). Not for the run
 * that is: its PrototypeProvider holds the values and would save over this.
 */
export function patchSavedFlow(storageKey: string, update: (values: Record<string, unknown>) => Record<string, unknown>) {
  sessionStorage.setItem(storageKey, JSON.stringify(update(load(storageKey))));
  window.dispatchEvent(new Event(SAVED_EVENT));
}

/** Clears every useFlowState value of this run (Helper → Reset, the guide's Start over). */
export function useResetPrototype() {
  return useStore().reset;
}

/**
 * Register the sample fill-ins this screen offers in the Helper and the New Query guide (forms start blank; a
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
