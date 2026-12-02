interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  scrollToTop?: boolean;
}

const BUTTON_CLASS =
  'rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface transition-all hover:bg-surface-container-low active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100';

export function Pagination({
  page,
  totalPages,
  onChange,
  scrollToTop = true,
}: Readonly<PaginationProps>) {
  if (totalPages <= 1) return null;

  const handlePageChange = (nextPage: number) => {
    onChange(nextPage);
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-3 pt-3">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => handlePageChange(page - 1)}
        className={BUTTON_CLASS}
      >
        Anterior
      </button>
      <span className="text-xs font-medium tabular-nums text-on-surface-variant" aria-live="polite">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => handlePageChange(page + 1)}
        className={BUTTON_CLASS}
      >
        Siguiente
      </button>
    </nav>
  );
}
