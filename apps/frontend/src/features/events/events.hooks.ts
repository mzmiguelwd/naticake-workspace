import { useCallback, useEffect, useState } from 'react';

import { ApiError } from '../../lib/http';
import { eventsApi } from './events.api';
import type { CreateEventInput, EventItem, EventStatus, UpdateEventInput } from './events.types';
import { toast } from '../../lib/toast.store';

function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return fallback;
}

export function useEvents(onlyActive = false) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchEvents() {
      try {
        const data = await eventsApi.list(onlyActive ? { onlyActive: true } : undefined);
        if (!cancelled) {
          setEvents(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(toErrorMessage(err, 'No se pudieron cargar los eventos.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchEvents();

    return () => {
      cancelled = true;
    };
  }, [onlyActive]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.list(onlyActive ? { onlyActive: true } : undefined);
      setEvents(data);
    } catch (err) {
      setError(toErrorMessage(err, 'No se pudieron cargar los eventos.'));
    } finally {
      setLoading(false);
    }
  }, [onlyActive]);

  const createEvent = async (input: CreateEventInput) => {
    const created = await eventsApi.create(input);
    setEvents((current) => [created, ...current]);
    toast.success('Evento creado correctamente.');
    return created;
  };

  const updateEvent = async (id: string, input: UpdateEventInput) => {
    const updated = await eventsApi.update(id, input);
    setEvents((current) => current.map((item) => (item.id === id ? updated : item)));
    toast.success('Evento actualizado correctamente.');
    return updated;
  };

  const toggleStatus = async (event: EventItem) => {
    const nextStatus: EventStatus = event.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
    const updated = await eventsApi.updateStatus(event.id, nextStatus);
    setEvents((current) => current.map((item) => (item.id === event.id ? updated : item)));
    toast.success(
      nextStatus === 'CLOSED' ? 'Evento cerrado correctamente.' : 'Evento reabierto correctamente.',
    );
    return updated;
  };

  const deleteEvent = async (id: string) => {
    await eventsApi.remove(id);
    setEvents((current) => current.filter((item) => item.id !== id));
    toast.success('Evento eliminado correctamente.');
  };

  return {
    events,
    loading,
    error,
    reload,
    createEvent,
    updateEvent,
    toggleStatus,
    deleteEvent,
  };
}
