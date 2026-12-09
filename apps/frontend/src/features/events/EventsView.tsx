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
import { EventFiltersBar, type StatusFilter } from './components/EventFiltersBar';
import { EventFormDialog } from './components/EventFormDialog';
import { useEvents } from './events.hooks';
import type { CreateEventInput, EventItem } from './events.types';
import { formatMonthLabel, getMonthKey } from './events.utils';

const EMPTY_FILTER_MESSAGES: Record<StatusFilter, string> = {
  ALL: 'No hay eventos registrados.',
  ACTIVE: 'No hay eventos activos en este momento.',
  CLOSED: 'No hay eventos cerrados.',
};

export function EventsView() {
  const auth = useAuthStore();
  const canManage = can(auth, 'events:manage');

  const { events, loading, error, reload, createEvent, updateEvent, toggleStatus, deleteEvent } =
    useEvents();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [dialogEvent, setDialogEvent] = useState<EventItem | null | undefined>(undefined);
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const monthOptions = useMemo(() => {
    const keys = new Set(events.map((item) => getMonthKey(item.startsAt)));
    return [...keys]
      .sort((a, b) => b.localeCompare(a))
      .map((key) => ({ value: key, label: formatMonthLabel(key) }));
  }, [events]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasSearchFilter = normalizedQuery.length > 0 || selectedMonth !== '';
  const hasActiveFilters = hasSearchFilter || statusFilter !== 'ALL';

  const filteredEvents = useMemo(() => {
    return events.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (selectedMonth && getMonthKey(item.startsAt) !== selectedMonth) return false;

      if (normalizedQuery) {
        const haystack = [item.name, item.location ?? '', item.notes ?? ''].join(' ').toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [events, statusFilter, selectedMonth, normalizedQuery]);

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
      toast.error(toApiError(err, 'No se pudo actualizar el estado del evento.').message);
    } finally {
      setBusyId(null);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedMonth('');
    setStatusFilter('ALL');
  };

  let countLabel = `${events.length} evento${events.length === 1 ? '' : 's'}`;
  if (hasActiveFilters) {
    countLabel = `${filteredEvents.length} resultado${filteredEvents.length === 1 ? '' : 's'}`;
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title="Eventos y ferias"
        description="Administra eventos y ferias para asociarlos a las ventas en caja."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialogEvent(null)} className="w-full sm:w-auto">
              Nuevo evento
            </Button>
          )
        }
      />

      {loading && <ListSkeleton variant="card" rows={3} label="Cargando eventos" />}

      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          title="Aún no hay eventos registrados"
          description={
            canManage
              ? 'Crea tu primer evento o feria para empezar a asociar pedidos.'
              : 'Aún no hay eventos disponibles.'
          }
          action={
            canManage && (
              <Button size="sm" icon={Plus} onClick={() => setDialogEvent(null)}>
                Nuevo evento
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
                  ? 'No se encontraron eventos con los filtros aplicados.'
                  : EMPTY_FILTER_MESSAGES[statusFilter]
              }
              description={
                hasActiveFilters ? 'Prueba ajustando la búsqueda, el mes o el estado.' : undefined
              }
              action={
                hasActiveFilters && (
                  <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                    Limpiar filtros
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
