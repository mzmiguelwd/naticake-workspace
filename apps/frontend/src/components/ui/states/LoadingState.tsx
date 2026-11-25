interface LoadingStateProps {
  rows?: number;
}

export function LoadingState({ rows = 5 }: Readonly<LoadingStateProps>) {
  return (
    <output aria-label="Cargando contenido" className="block w-full space-y-3 animate-pulse">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-14 w-full rounded-2xl border border-surface-variant/20 bg-surface-variant/25"
        />
      ))}
      <span className="sr-only">Cargando…</span>
    </output>
  );
}
