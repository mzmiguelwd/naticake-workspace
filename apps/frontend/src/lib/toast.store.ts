import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: ToastItem[];
}

const DEFAULT_DURATION_MS = 3_000;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

const useStore = create<ToastState>(() => ({ toasts: [] }));

function dismiss(id: string): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  useStore.setState((state) => ({
    toasts: state.toasts.filter((item) => item.id !== id),
  }));
}

function show(message: string, variant: ToastVariant, durationMs = DEFAULT_DURATION_MS): string {
  const id = crypto.randomUUID();

  useStore.setState((state) => ({
    toasts: [...state.toasts, { id, message, variant }],
  }));

  const timer = setTimeout(() => dismiss(id), durationMs);
  timers.set(id, timer);

  return id;
}

export const toast = {
  success: (message: string, durationMs?: number) => show(message, 'success', durationMs),
  error: (message: string, durationMs?: number) => show(message, 'error', durationMs),
  warning: (message: string, durationMs?: number) => show(message, 'warning', durationMs),
  dismiss,
  clearAll: () => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    useStore.setState({ toasts: [] });
  },
};

export function useToasts(): ToastItem[] {
  return useStore((state) => state.toasts);
}
