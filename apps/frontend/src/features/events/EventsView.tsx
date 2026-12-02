import { useMemo, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { toApiError } from '../../hooks/useRequest';
import { can, useAuthStore } from '../auth/auth.store';
import { EventCard } from './components/EventCard';
import { EventFiltersBar, type StatusFilter } from './components/EventFiltersBar';
import { EventFormDialog } from './components/EventFormDialog';
import { useEvents } from './events.hooks';
import type { CreateEventInput, EventItem } from './events.types';
import { formatMonthLabel, getMonthKey } from './events.utils';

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
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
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
    setActionError(null);
    setBusyId(event.id);
    try {
      await toggleStatus(event);
    } catch (err) {
      setActionError(toApiError(err, 'No se pudo actualizar el estado del evento.').message);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!eventToDelete) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteEvent(eventToDelete.id);
      setEventToDelete(null);
    } catch (err) {
      setDeleteError(toApiError(err, 'No se pudo eliminar el evento.').message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearSearchFilters = () => {
    setSearchQuery('');
    setSelectedMonth('');
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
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

      {loading && <LoadingState rows={4} />}

      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          title="Aún no hay eventos registrados"
          description="Crea tu primer evento o feria para empezar a asociar pedidos."
        />
      )}

      {!loading && !error && events.length > 0 && (
        <>
          {actionError && (
            <div className="mb-4">
              <InlineAlert message={actionError} />
            </div>
          )}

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
            <EmptyState
              title={
                hasActiveSearchFilters
                  ? 'No se encontraron eventos con los filtros aplicados.'
                  : EMPTY_FILTER_MESSAGES[statusFilter]
              }
              action={
                hasActiveSearchFilters && (
                  <Button size="sm" variant="secondary" onClick={handleClearSearchFilters}>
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
                  onDelete={(item) => {
                    setDeleteError(null);
                    setEventToDelete(item);
                  }}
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
        <ConfirmDialog
          title="Eliminar evento"
          description={
            <>
              ¿Seguro que deseas eliminar{' '}
              <strong className="font-bold text-on-surface">{eventToDelete.name}</strong>? Esta
              acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          variant="danger"
          isConfirming={isDeleting}
          error={deleteError}
          onConfirm={() => void handleConfirmDelete()}
          onClose={() => {
            if (!isDeleting) {
              setEventToDelete(null);
              setDeleteError(null);
            }
          }}
        />
      )}
    </div>
  );
}
