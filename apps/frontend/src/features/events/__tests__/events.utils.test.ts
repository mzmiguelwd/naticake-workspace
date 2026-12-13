import { describe, expect, it } from 'vitest';

import { DEFAULT_EVENT_DURATION_MS, EVENTS_MESSAGES } from '../events.constants';
import type { EventItem } from '../events.types';
import {
  buildEventPayload,
  buildMonthOptions,
  defaultEventRange,
  endAfterStart,
  filterEvents,
  formatMonthLabel,
  imageFileError,
  validateEventFields,
} from '../events.utils';

const V = EVENTS_MESSAGES.form.validation;

const event = (overrides: Partial<EventItem>) =>
  ({
    id: 'e',
    name: 'Feria',
    location: null,
    notes: null,
    status: 'ACTIVE',
    startsAt: '2026-12-05T15:00:00.000Z',
    ...overrides,
  }) as EventItem;

const EVENTS = [
  event({ id: 'a', name: 'Feria Jardín Plaza', location: 'Stand 14' }),
  event({ id: 'b', name: 'Mercado navideño', status: 'CLOSED', notes: 'Llevar carpa' }),
  event({ id: 'c', name: 'Bazar', startsAt: '2026-11-20T15:00:00.000Z' }),
];

describe('filterEvents', () => {
  it('filters by status, month and text over name, location and notes', () => {
    const ids = (filters: Parameters<typeof filterEvents>[1]) =>
      filterEvents(EVENTS, filters).map((item) => item.id);

    expect(ids({ status: 'ALL', month: '', query: '' })).toEqual(['a', 'b', 'c']);
    expect(ids({ status: 'CLOSED', month: '', query: '' })).toEqual(['b']);
    expect(ids({ status: 'ALL', month: '2026-11', query: '' })).toEqual(['c']);
    expect(ids({ status: 'ALL', month: '', query: '  STAND ' })).toEqual(['a']);
    expect(ids({ status: 'ALL', month: '', query: 'carpa' })).toEqual(['b']);
  });
});

describe('buildMonthOptions', () => {
  it('lists each month once, newest first, capitalized', () => {
    expect(buildMonthOptions(EVENTS).map((item) => item.value)).toEqual(['2026-12', '2026-11']);
    expect(formatMonthLabel('2026-12')).toMatch(/^Diciembre/);
  });
});

describe('event dates', () => {
  it('starts a new event at the current hour for the default duration', () => {
    const { startsAt, endsAt } = defaultEventRange(new Date(2026, 11, 10, 9, 41));
    expect(startsAt).toBe('2026-12-10T09:00');
    expect(new Date(endsAt).getTime() - new Date(startsAt).getTime()).toBe(
      DEFAULT_EVENT_DURATION_MS,
    );
  });

  it('pushes the end out only when the new start passes it', () => {
    expect(endAfterStart('2026-12-10T09:00', '2026-12-10T18:00')).toBe('2026-12-10T18:00');
    expect(endAfterStart('2026-12-10T20:00', '2026-12-10T18:00')).toBe('2026-12-11T04:00');
    expect(endAfterStart('', '2026-12-10T18:00')).toBe('2026-12-10T18:00');
  });
});

describe('validateEventFields', () => {
  const values = {
    name: 'Feria',
    location: 'Stand 14',
    notes: '',
    startsAt: '2026-12-10T09:00',
    endsAt: '2026-12-10T18:00',
    status: 'ACTIVE' as const,
  };

  it('checks name, location and the date order', () => {
    expect(validateEventFields(values)).toBeNull();
    expect(validateEventFields({ ...values, name: ' F ' })).toBe(V.nameMin);
    expect(validateEventFields({ ...values, location: '' })).toBe(V.locationMin);
    expect(validateEventFields({ ...values, endsAt: values.startsAt })).toBe(V.endBeforeStart);
  });

  it('sends the image only when it changed', () => {
    expect(buildEventPayload(values, undefined)).not.toHaveProperty('image');
    expect(buildEventPayload(values, null)).toMatchObject({ image: null, notes: null });
  });
});

describe('imageFileError', () => {
  it('accepts JPG, PNG and WebP up to 2 MB', () => {
    const M = EVENTS_MESSAGES.form.image;
    expect(imageFileError({ type: 'image/png', size: 1000 })).toBeNull();
    expect(imageFileError({ type: 'image/gif', size: 1000 })).toBe(M.invalidType);
    expect(imageFileError({ type: 'image/jpeg', size: 3 * 1024 * 1024 })).toBe(M.tooLarge);
  });
});
