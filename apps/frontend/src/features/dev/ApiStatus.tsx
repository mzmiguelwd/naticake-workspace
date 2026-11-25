import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';

const API_URL = import.meta.env.VITE_API_URL as string;

const STATE_STYLES: Record<State['kind'], { card: string; indicator: string }> = {
  ok: { card: 'border-green-500 text-green-700', indicator: 'bg-green-500' },
  error: { card: 'border-error text-error', indicator: 'bg-error' },
  loading: { card: 'border-amber-500 text-amber-600', indicator: 'bg-amber-500' },
};

type State =
  | { kind: 'loading' }
  | { kind: 'ok'; ms: number; data: unknown }
  | { kind: 'error'; message: string };

function getErrorMessage(error: unknown, timedOut: boolean): string {
  if (timedOut) return 'El backend tardó demasiado en responder';
  if (error instanceof Error) return error.message;
  return 'Error desconocido';
}

// Componente de diagnóstico: verifica la conexión con el backend (GET /health).
export function ApiStatus() {
  const [state, setState] = useState<State>(
    API_URL ? { kind: 'loading' } : { kind: 'error', message: 'Falta VITE_API_URL en el build' },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!API_URL) return;

    const controller = new AbortController();
    let cancelled = false;
    let timedOut = false;

    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60_000);

    const start = performance.now();

    fetch(`${API_URL}/health`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`El backend respondió ${res.status}`);
        return res.json() as Promise<unknown>;
      })
      .then((data) => {
        if (cancelled) return;
        setState({ kind: 'ok', ms: Math.round(performance.now() - start), data });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setState({ kind: 'error', message: getErrorMessage(e, timedOut) });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  const retry = () => {
    setState({ kind: 'loading' });
    setAttempt((n) => n + 1);
  };

  // Clases dinámicas de Tailwind según el estado
  const { card: colorClass, indicator: bgIndicator } = STATE_STYLES[state.kind];

  return (
    <div className={`border-2 ${colorClass} rounded-2xl p-4 max-w-105 bg-surface shadow-sm`}>
      <div className="flex items-center gap-2.5">
        <span
          className={`w-3 h-3 rounded-full ${bgIndicator} ${state.kind === 'loading' ? 'animate-pulse' : ''}`}
        />
        <strong className="font-semibold text-on-surface text-sm">
          {state.kind === 'loading' && 'Conectando con el backend…'}
          {state.kind === 'ok' && `Conectado (${state.ms} ms)`}
          {state.kind === 'error' && 'Sin conexión'}
        </strong>
      </div>

      <p className="font-label-sm text-[11px] text-on-surface-variant mt-2 mb-3">
        API: {API_URL || 'no definida'}
      </p>

      {state.kind === 'ok' && (
        <pre className="text-xs overflow-auto bg-surface-variant/20 p-3 rounded-xl text-on-surface mb-3 border border-surface-variant/30">
          {JSON.stringify(state.data, null, 2)}
        </pre>
      )}

      {state.kind === 'error' && (
        <p className="text-sm font-medium mt-2 mb-3 text-error/80">{state.message}</p>
      )}

      <Button size="sm" variant="secondary" onClick={retry}>
        Reintentar
      </Button>
    </div>
  );
}
