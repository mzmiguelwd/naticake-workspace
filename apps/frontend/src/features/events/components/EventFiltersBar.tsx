import { CalendarDays } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import { EVENT_STATUS_FILTERS, EVENTS_MESSAGES, type EventStatusFilter } from '../events.constants';

const M = EVENTS_MESSAGES.filters;

interface EventFiltersBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedMonth: string;
  onMonthChange: (value: string) => void;
  monthOptions: { value: string; label: string }[];
  statusFilter: EventStatusFilter;
  onStatusChange: (value: EventStatusFilter) => void;
}

/** Search, month and status filters above the event list. */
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
          placeholder={M.searchPlaceholder}
          ariaLabel={M.searchLabel}
        />

        <FilterSelect
          icon={CalendarDays}
          value={selectedMonth}
          onChange={onMonthChange}
          options={monthOptions}
          placeholder={M.allMonths}
          ariaLabel={M.monthLabel}
          className="sm:w-56"
        />
      </div>

      <FilterPills
        value={statusFilter}
        onChange={onStatusChange}
        options={EVENT_STATUS_FILTERS}
        ariaLabel={M.statusLabel}
      />
    </div>
  );
}
