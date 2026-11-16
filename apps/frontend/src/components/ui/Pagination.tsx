interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const BUTTON_CLASS =
  'px-4 py-2 rounded-xl text-sm font-semibold bg-surface-container-lowest border border-surface-variant/30 disabled:opacity-40';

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
      <span className="text-xs font-medium text-on-surface-variant">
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
