import { CalendarDays } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';

export type StatusFilter = 'ALL' | 'ACTIVE' | 'CLOSED';

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'CLOSED', label: 'Cerrados' },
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
        <SearchInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Buscar por nombre, ubicación o notas…"
          ariaLabel="Buscar eventos"
        />

        <FilterSelect
          icon={CalendarDays}
          value={selectedMonth}
          onChange={onMonthChange}
          options={monthOptions}
          placeholder="Todos los meses"
          ariaLabel="Filtrar por mes y año"
          className="sm:w-56"
        />
      </div>

      <FilterPills
        value={statusFilter}
        onChange={onStatusChange}
        options={FILTER_OPTIONS}
        ariaLabel="Filtrar eventos por estado"
      />
    </div>
  );
}
