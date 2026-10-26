interface ConflictStateProps {
  onRefresh: () => void;
  onRetry: () => void;
}

export function ConflictState({
  onRefresh,
  onRetry,
}: ConflictStateProps) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950"
    >
      <div>
        <h2 className="font-semibold">
          Este registro cambió mientras lo editabas
        </h2>

        <p className="mt-1 text-sm">
          Actualiza la información antes de continuar para evitar sobrescribir
          los cambios de otra persona.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-md bg-amber-200 px-4 py-2 text-sm font-medium hover:bg-amber-300"
        >
          Actualizar registro
        </button>

        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-amber-400 px-4 py-2 text-sm font-medium hover:bg-amber-100"
        >
          Intentar de nuevo
        </button>
      </div>
    </section>
  );
}
