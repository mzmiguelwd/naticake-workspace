// src/components/ApiStatus.tsx
import { useCallback, useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL as string;

type State =
  | { kind: 'loading' }
  | { kind: 'ok'; ms: number; data: unknown }
  | { kind: 'error'; message: string };

export function ApiStatus() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const check = useCallback(async () => {
    setState({ kind: 'loading' });
    const controller = new AbortController();
    // Render free "duerme" el servicio: la primera petición puede tardar ~50s
    const timeout = setTimeout(() => controller.abort(), 60_000);
    const start = performance.now();

    try {
      if (!API_URL) throw new Error('Falta VITE_API_URL en el build');
      const res = await fetch(`${API_URL}/health`, { signal: controller.signal });
      if (!res.ok) throw new Error(`El backend respondió ${res.status}`);
      const data = await res.json();
      setState({ kind: 'ok', ms: Math.round(performance.now() - start), data });
    } catch (e) {
      setState({
        kind: 'error',
        message: e instanceof Error ? e.message : 'Error desconocido',
      });
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const color = state.kind === 'ok' ? '#16a34a' : state.kind === 'error' ? '#dc2626' : '#d97706';

  return (
    <div style={{ border: `2px solid ${color}`, borderRadius: 12, padding: 16, maxWidth: 420 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
        <strong>
          {state.kind === 'loading' && 'Conectando con el backend…'}
          {state.kind === 'ok' && `Conectado (${state.ms} ms)`}
          {state.kind === 'error' && 'Sin conexión'}
        </strong>
      </div>

      <p style={{ fontSize: 12, opacity: 0.7, margin: '8px 0' }}>API: {API_URL || 'no definida'}</p>

      {state.kind === 'ok' && (
        <pre style={{ fontSize: 12, overflow: 'auto' }}>{JSON.stringify(state.data, null, 2)}</pre>
      )}
      {state.kind === 'error' && <p style={{ color }}>{state.message}</p>}

      <button onClick={check}>Reintentar</button>
    </div>
  );
}
