interface LoadingStateProps {
  rows?: number;
}

export function LoadingState({ rows = 5 }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-label="Cargando contenido"
      className="w-full space-y-3 animate-pulse"
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-12 w-full rounded-lg bg-surface-variant/40"
        />
      ))}
      <span className="sr-only">Cargando…</span>
    </div>
  );
}
