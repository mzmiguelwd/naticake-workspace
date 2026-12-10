import { useCallback, useEffect, useState } from 'react';

import { ApiError } from '../../lib/http';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { eventsApi } from './events.api';
import { EVENTS_MESSAGES } from './events.constants';
import type { CreateEventInput, EventItem, EventStatus, UpdateEventInput } from './events.types';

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
          setError(toErrorMessage(err, EVENTS_MESSAGES.loadFailed));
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
      setError(toErrorMessage(err, EVENTS_MESSAGES.loadFailed));
    } finally {
      setLoading(false);
    }
  }, [onlyActive]);

  const createEvent = async (input: CreateEventInput) => {
    const created = await eventsApi.create(input);
    setEvents((current) => [created, ...current]);
    toast.success(EVENTS_MESSAGES.toasts.created);
    return created;
  };

  const updateEvent = async (id: string, input: UpdateEventInput) => {
    const updated = await eventsApi.update(id, input);
    setEvents((current) => current.map((item) => (item.id === id ? updated : item)));
    toast.success(EVENTS_MESSAGES.toasts.updated);
    return updated;
  };

  const toggleStatus = async (event: EventItem) => {
    const nextStatus: EventStatus = event.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
    const updated = await eventsApi.updateStatus(event.id, nextStatus);
    setEvents((current) => current.map((item) => (item.id === event.id ? updated : item)));
    toast.success(
      nextStatus === 'CLOSED' ? EVENTS_MESSAGES.toasts.closed : EVENTS_MESSAGES.toasts.reopened,
    );
    return updated;
  };

  const deleteEvent = async (id: string) => {
    await eventsApi.remove(id);
    setEvents((current) => current.filter((item) => item.id !== id));
    toast.success(EVENTS_MESSAGES.toasts.deleted);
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

/** One event with its totals; reload after an order of the event changes. */
export function useEventDetail(id: string) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!id) return;
    try {
      const detail = await eventsApi.getDetail(id);
      setEvent(detail);
      setError(null);
    } catch (err) {
      setError(toApiError(err, EVENTS_MESSAGES.detail.loadFailed).message);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    if (!id) return undefined;
    eventsApi
      .getDetail(id)
      .then((detail) => {
        if (!active) return;
        setEvent(detail);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) setError(toApiError(err, EVENTS_MESSAGES.detail.loadFailed).message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return { event, isLoading, error, reload };
}
