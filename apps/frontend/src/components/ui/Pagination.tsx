import { ChevronLeft, ChevronRight } from 'lucide-react';
import { UI_MESSAGES } from './ui.messages';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  scrollToTop?: boolean;
}

type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

const NAV_BUTTON_CLASS =
  'inline-flex items-center gap-1 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2 text-sm font-semibold text-on-surface transition-all hover:bg-surface-container-low active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100';

const PAGE_BUTTON_BASE =
  'inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-sm font-semibold tabular-nums transition-all active:scale-95';

function getVisiblePages(page: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];

  let windowStart = Math.max(2, page - 1);
  let windowEnd = Math.min(totalPages - 1, page + 1);

  if (page <= 3) {
    windowStart = 2;
    windowEnd = 4;
  } else if (page >= totalPages - 2) {
    windowStart = totalPages - 3;
    windowEnd = totalPages - 1;
  }

  if (windowStart > 2) tokens.push('ellipsis-start');

  for (let current = windowStart; current <= windowEnd; current += 1) {
    tokens.push(current);
  }

  if (windowEnd < totalPages - 1) tokens.push('ellipsis-end');

  tokens.push(totalPages);
  return tokens;
}

export function Pagination({
  page,
  totalPages,
  onChange,
  scrollToTop = true,
}: Readonly<PaginationProps>) {
  if (totalPages <= 1) return null;

  const visiblePages = getVisiblePages(page, totalPages);

  const handlePageChange = (nextPage: number) => {
    if (nextPage === page || nextPage < 1 || nextPage > totalPages) return;
    onChange(nextPage);
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav
      aria-label={UI_MESSAGES.pagination.label}
      className="flex items-center justify-between gap-2 pt-3"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => handlePageChange(page - 1)}
        aria-label={UI_MESSAGES.pagination.previous}
        className={NAV_BUTTON_CLASS}
      >
        <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden xs:inline sm:inline">Anterior</span>
      </button>

      {/* Phones: pick the page from a list */}
      <div className="flex items-center sm:hidden">
        <select
          aria-label={UI_MESSAGES.pagination.goTo}
          value={page}
          onChange={(event) => handlePageChange(Number(event.target.value))}
          className="rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3 py-2 text-base font-semibold tabular-nums text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <option key={pageNumber} value={pageNumber}>
              {UI_MESSAGES.pagination.pageOf(pageNumber, totalPages)}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop: page numbers with ellipses */}
      <div className="hidden items-center gap-1 sm:flex">
        {visiblePages.map((token) => {
          if (typeof token !== 'number') {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="inline-flex h-9 w-7 items-center justify-center text-sm font-semibold text-on-surface-variant"
              >
                …
              </span>
            );
          }

          const isCurrent = token === page;
          const buttonStyle = isCurrent
            ? 'bg-primary text-on-primary shadow-sm'
            : 'border border-surface-variant/30 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low';

          return (
            <button
              key={token}
              type="button"
              aria-label={UI_MESSAGES.pagination.page(token)}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => handlePageChange(token)}
              className={`${PAGE_BUTTON_BASE} ${buttonStyle}`}
            >
              {token}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => handlePageChange(page + 1)}
        aria-label={UI_MESSAGES.pagination.next}
        className={NAV_BUTTON_CLASS}
      >
        <span className="hidden xs:inline sm:inline">Siguiente</span>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    </nav>
  );
}
