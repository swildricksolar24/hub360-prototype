import { useSyncExternalStore, type ReactNode } from 'react';
import { Toast } from '../../../../../components/Toast/Toast';
import type { MessageType } from '../../../../../components/Message/Message';

/*
 * Page notices for actions the prototype only acknowledges, shown with Volt's Toast (top centre, leaves after 5s).
 * One at a time: a new notice replaces the one showing.
 */
type Notice = { id: number; title: ReactNode; body?: ReactNode; type: MessageType };

let current: Notice | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

/** Shows a toast. `type` defaults to success, as Volt's Toast does. */
export function showToast(title: ReactNode, options: { body?: ReactNode; type?: MessageType } = {}) {
  current = { id: nextId++, title, body: options.body, type: options.type ?? 'success' };
  emit();
}

function useNotice() {
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

/** Renders the current toast. Mount once, in App. */
export function ToastHost() {
  const notice = useNotice();
  if (!notice) return null;
  const close = () => {
    if (current?.id === notice.id) {
      current = null;
      emit();
    }
  };
  return <Toast key={notice.id} type={notice.type} title={notice.title} body={notice.body} onClose={close} />;
}
