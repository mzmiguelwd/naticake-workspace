interface ErrorStateProps {
  message: string;
  requestId?: string;
  onRetry: () => void;
}

export function ErrorState({
  message,
  requestId,
  onRetry,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 px-6 py-10 text-center"
    >
      <h2 className="text-lg font-semibold text-on-surface">
        No pudimos cargar la información
      </h2>

      <p className="max-w-md text-sm text-on-surface-variant">
        {message}
      </p>

      {requestId && (
        <p className="text-xs text-on-surface-variant">
          Código de referencia: {requestId}
        </p>
      )}

      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-primary px-4 py-2 text-white"
      >
        Reintentar
      </button>
    </section>
  );
}
