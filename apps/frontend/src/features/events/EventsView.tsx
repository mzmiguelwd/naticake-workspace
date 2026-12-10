import { useMemo, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { can, useAuthStore } from '../auth/auth.store';
import { DeleteEventDialog } from './components/DeleteEventDialog';
import { EventCard } from './components/EventCard';
import { EventFiltersBar } from './components/EventFiltersBar';
import { EventFormDialog } from './components/EventFormDialog';
import {
  EVENT_STATUS_FILTERS,
  EVENTS_MESSAGES,
  EVENTS_PERMISSION_MANAGE,
  type EventStatusFilter,
} from './events.constants';
import { useEvents } from './events.hooks';
import type { CreateEventInput, EventItem } from './events.types';
import { buildMonthOptions, filterEvents } from './events.utils';

const M = EVENTS_MESSAGES;

/** Events and fairs: filters, cards, and create, edit, close or delete for managers. */
export function EventsView() {
  const auth = useAuthStore();
  const canManage = can(auth, EVENTS_PERMISSION_MANAGE);

  const { events, loading, error, reload, createEvent, updateEvent, toggleStatus, deleteEvent } =
    useEvents();
  const [statusFilter, setStatusFilter] = useState<EventStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [dialogEvent, setDialogEvent] = useState<EventItem | null | undefined>(undefined);
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const monthOptions = useMemo(() => buildMonthOptions(events), [events]);

  const hasSearchFilter = searchQuery.trim().length > 0 || selectedMonth !== '';
  const hasActiveFilters = hasSearchFilter || statusFilter !== 'ALL';

  const filteredEvents = useMemo(
    () => filterEvents(events, { status: statusFilter, month: selectedMonth, query: searchQuery }),
    [events, statusFilter, selectedMonth, searchQuery],
  );

  const handleSave = async (payload: CreateEventInput) => {
    if (dialogEvent) {
      await updateEvent(dialogEvent.id, payload);
    } else {
      await createEvent(payload);
    }
  };

  const handleToggle = async (event: EventItem) => {
    setBusyId(event.id);
    try {
      await toggleStatus(event);
    } catch (err) {
      toast.error(toApiError(err, M.toggleFailed).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedMonth('');
    setStatusFilter('ALL');
  };

  const countLabel = M.count(
    hasActiveFilters ? filteredEvents.length : events.length,
    hasActiveFilters,
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title={M.title}
        description={M.description}
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialogEvent(null)} className="w-full sm:w-auto">
              {M.create}
            </Button>
          )
        }
      />

      {loading && <ListSkeleton variant="card" rows={3} label={M.loading} />}

      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          title={M.emptyTitle}
          description={canManage ? M.emptyManage : M.emptyView}
          action={
            canManage && (
              <Button size="sm" icon={Plus} onClick={() => setDialogEvent(null)}>
                {M.create}
              </Button>
            )
          }
        />
      )}

      {!loading && !error && events.length > 0 && (
        <>
          <EventFiltersBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            monthOptions={monthOptions}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
          />

          <p className="mb-3 text-xs font-semibold tabular-nums text-on-surface-variant">
            {countLabel}
          </p>

          {filteredEvents.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={
                hasSearchFilter
                  ? M.noMatchesTitle
                  : (EVENT_STATUS_FILTERS.find((item) => item.value === statusFilter)?.empty ?? '')
              }
              description={hasActiveFilters ? M.noMatchesDescription : undefined}
              action={
                hasActiveFilters && (
                  <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                    {M.clearFilters}
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  canManage={canManage}
                  isBusy={busyId === event.id}
                  onEdit={setDialogEvent}
                  onToggleStatus={(item) => void handleToggle(item)}
                  onDelete={setEventToDelete}
                />
              ))}
            </div>
          )}
        </>
      )}

      {dialogEvent !== undefined && (
        <EventFormDialog
          event={dialogEvent}
          onSave={handleSave}
          onClose={() => setDialogEvent(undefined)}
        />
      )}

      {eventToDelete && (
        <DeleteEventDialog
          event={eventToDelete}
          onDelete={deleteEvent}
          onCloseEvent={async (target) => {
            await toggleStatus(target);
          }}
          onClose={() => setEventToDelete(null)}
        />
      )}
    </div>
  );
}
