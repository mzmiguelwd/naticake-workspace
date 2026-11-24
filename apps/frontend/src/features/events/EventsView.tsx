import { useMemo, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';

import { can, useAuthStore } from '../auth/auth.store';
import { DeleteEventDialog } from './components/DeleteEventDialog';
import { EventCard } from './components/EventCard';
import { EventFiltersBar, type StatusFilter } from './components/EventFiltersBar';
import { EventFormDialog } from './components/EventFormDialog';
import { formatMonthLabel, getMonthKey } from './events.formatters';
import { useEvents } from './events.hooks';
import type { CreateEventInput, EventItem } from './events.types';

const EMPTY_FILTER_MESSAGES: Record<StatusFilter, string> = {
  ACTIVE: 'No hay eventos activos en este momento.',
  CLOSED: 'No hay eventos cerrados.',
  ALL: 'No hay eventos registrados.',
};

export function EventsView() {
  const auth = useAuthStore();
  const canManage = can(auth, 'events:manage');

  const { events, loading, error, reload, createEvent, updateEvent, toggleStatus, deleteEvent } =
    useEvents();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE');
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
  const hasActiveSearchFilters = normalizedQuery.length > 0 || selectedMonth !== '';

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
    } finally {
      setBusyId(null);
    }
  };

  const handleClearSearchFilters = () => {
    setSearchQuery('');
    setSelectedMonth('');
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">Eventos y Ferias</h1>
          <p className="mt-0.5 text-sm text-on-surface-variant">
            Administra eventos activos para asociarlos a las ventas en caja.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setDialogEvent(null)}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-95 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo evento
          </button>
        )}
      </div>

      {loading && (
        <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
          Cargando eventos…
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-lg border border-error/30 px-3 py-1 font-semibold hover:bg-error/10"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-10 text-center">
          <CalendarDays
            className="mx-auto mb-3 h-8 w-8 text-on-surface-variant/50"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-on-surface">Aún no hay eventos registrados</p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Crea tu primer evento o punto temporal para empezar a asociar pedidos.
          </p>
        </div>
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

          {filteredEvents.length === 0 ? (
            <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
              <p>
                {hasActiveSearchFilters
                  ? 'No se encontraron eventos con los filtros aplicados.'
                  : EMPTY_FILTER_MESSAGES[statusFilter]}
              </p>
              {hasActiveSearchFilters && (
                <button
                  type="button"
                  onClick={handleClearSearchFilters}
                  className="mt-3 rounded-xl border border-surface-variant/40 px-3.5 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-variant/20"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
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
          onConfirm={deleteEvent}
          onClose={() => setEventToDelete(null)}
        />
      )}
    </div>
  );
}
