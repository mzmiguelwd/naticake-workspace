import { CalendarDays, ChevronDown, Search, X } from 'lucide-react';

export type StatusFilter = 'ACTIVE' | 'CLOSED' | 'ALL';

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'CLOSED', label: 'Cerrados' },
  { value: 'ALL', label: 'Todos' },
];

interface EventFiltersBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedMonth: string;
  onMonthChange: (value: string) => void;
  monthOptions: { value: string; label: string }[];
  statusFilter: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
}

export function EventFiltersBar({
  searchQuery,
  onSearchChange,
  selectedMonth,
  onMonthChange,
  monthOptions,
  statusFilter,
  onStatusChange,
}: Readonly<EventFiltersBarProps>) {
  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Buscador */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nombre, ubicación o notas…"
            aria-label="Buscar eventos"
            className="w-full rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-10 pr-9 text-sm text-on-surface shadow-sm transition-all placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Selector de mes */}
        <div className="relative sm:w-56">
          <CalendarDays
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
            aria-hidden="true"
          />
          <select
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            aria-label="Filtrar por mes y año"
            className="w-full cursor-pointer appearance-none rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-9 pr-10 text-sm text-on-surface shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">Todos los meses</option>
            {monthOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5" role="tablist" aria-label="Filtrar eventos">
        {FILTER_OPTIONS.map((option) => {
          const isSelected = statusFilter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onStatusChange(option.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                isSelected
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'border border-surface-variant/30 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-variant/20'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
