import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'warning';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  durationMs?: number;
  action?: ToastAction;
}

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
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

function normalizeOptions(options?: number | ToastOptions): ToastOptions {
  if (typeof options === 'number') return { durationMs: options };
  return options ?? {};
}

let nextToastId = 0;

function createToastId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  nextToastId += 1;
  return `toast-${Date.now()}-${nextToastId}`;
}

function show(message: string, variant: ToastVariant, options?: number | ToastOptions): string {
  const id = createToastId();
  const { action, durationMs } = normalizeOptions(options);
  const timeout = durationMs ?? DEFAULT_DURATION_MS;

  useStore.setState((state) => ({
    toasts: [...state.toasts, { id, message, variant, action }],
  }));

  const timer = setTimeout(() => dismiss(id), timeout);
  timers.set(id, timer);

  return id;
}

export const toast = {
  success: (message: string, options?: number | ToastOptions) => show(message, 'success', options),
  error: (message: string, options?: number | ToastOptions) => show(message, 'error', options),
  warning: (message: string, options?: number | ToastOptions) => show(message, 'warning', options),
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
