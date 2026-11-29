interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const BUTTON_CLASS =
  'rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface transition-all hover:bg-surface-container-low active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100';

export function Pagination({ page, totalPages, onChange }: Readonly<PaginationProps>) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 pt-3">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={BUTTON_CLASS}
      >
        Anterior
      </button>
      <span className="text-xs font-medium tabular-nums text-on-surface-variant">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={BUTTON_CLASS}
      >
        Siguiente
      </button>
    </div>
  );
}
