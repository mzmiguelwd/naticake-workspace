import type { DataScope } from '../../shared/context/index.js';
import { prisma } from '../../shared/db/prisma.js';
import { isForeignKeyViolation, isRecordNotFound } from '../../shared/db/prisma-errors.js';
import type { CreateEventInput, EventStatusInput, UpdateEventInput } from './events.schemas.js';

export interface ListEventsFilter {
  status?: EventStatusInput;
}

export interface EventFinancialSummary {
  totalSales: number;
  totalPaid: number;
  pendingBalance: number;
}

export type EventDeleteResult =
  | { status: 'deleted'; imageUrl: string | null }
  | { status: 'not_found' }
  | { status: 'has_orders' };

export type CreateEventPersistenceInput = Omit<CreateEventInput, 'image'> & {
  imageUrl: string | null;
};

export type UpdateEventPersistenceInput = Omit<UpdateEventInput, 'image'> & {
  imageUrl?: string | null;
};

const ZERO_SUMMARY: EventFinancialSummary = {
  totalSales: 0,
  totalPaid: 0,
  pendingBalance: 0,
};

function toCents(value: unknown): number {
  return Math.round(Number(value) * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

const ordersCountInclude = (scope: DataScope) => ({
  _count: {
    select: {
      orders: { where: { isTest: scope.isTest } },
    },
  },
});

async function getFinancialSummaries(eventIds: string[], scope: DataScope) {
  const summaries = new Map<string, EventFinancialSummary>();
  if (eventIds.length === 0) return summaries;

  const orders = await prisma.order.findMany({
    where: {
      eventId: { in: eventIds },
      isTest: scope.isTest,
      status: { not: 'CANCELLED' },
    },
    select: {
      eventId: true,
      total: true,
      payments: {
        where: { status: 'CONFIRMED' },
        select: { amount: true },
      },
    },
  });

  const totalsCents = new Map<string, { sales: number; paid: number }>();

  for (const order of orders) {
    if (!order.eventId) continue;

    const current = totalsCents.get(order.eventId) ?? { sales: 0, paid: 0 };
    current.sales += toCents(order.total);
    for (const payment of order.payments) {
      current.paid += toCents(payment.amount);
    }
    totalsCents.set(order.eventId, current);
  }

  for (const [eventId, { sales, paid }] of totalsCents) {
    summaries.set(eventId, {
      totalSales: fromCents(sales),
      totalPaid: fromCents(paid),
      pendingBalance: fromCents(Math.max(0, sales - paid)),
    });
  }

  return summaries;
}

async function attachFinancials<T extends { id: string }>(
  events: T[],
  scope: DataScope,
): Promise<(T & EventFinancialSummary)[]> {
  const summaries = await getFinancialSummaries(
    events.map((event) => event.id),
    scope,
  );
  return events.map((event) => ({
    ...event,
    ...(summaries.get(event.id) ?? ZERO_SUMMARY),
  }));
}

export const eventsRepository = {
  async findMany(filter: ListEventsFilter, scope: DataScope) {
    const events = await prisma.event.findMany({
      where: filter.status ? { status: filter.status } : undefined,
      orderBy: [{ status: 'asc' }, { startsAt: 'desc' }],
      include: ordersCountInclude(scope),
    });

    return attachFinancials(events, scope);
  },

  async findById(id: string, scope: DataScope) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: ordersCountInclude(scope),
    });

    if (!event) return null;
    const [enriched] = await attachFinancials([event], scope);
    return enriched;
  },

  async create(data: CreateEventPersistenceInput, scope: DataScope) {
    const event = await prisma.event.create({
      data: {
        name: data.name,
        location: data.location,
        notes: data.notes,
        imageUrl: data.imageUrl,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        status: data.status,
      },
      include: ordersCountInclude(scope),
    });

    return { ...event, ...ZERO_SUMMARY };
  },

  async update(id: string, data: UpdateEventPersistenceInput, scope: DataScope) {
    try {
      const event = await prisma.event.update({
        where: { id },
        data,
        include: ordersCountInclude(scope),
      });

      const [enriched] = await attachFinancials([event], scope);
      return enriched;
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  },

  async updateStatus(id: string, status: EventStatusInput, scope: DataScope) {
    try {
      const event = await prisma.event.update({
        where: { id },
        data: { status },
        include: ordersCountInclude(scope),
      });

      const [enriched] = await attachFinancials([event], scope);
      return enriched;
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  },

  /** Checks all orders (real or test) before deleting; the foreign key covers races. */
  async remove(id: string): Promise<EventDeleteResult> {
    if ((await prisma.order.count({ where: { eventId: id } })) > 0) {
      return { status: 'has_orders' };
    }

    try {
      const deleted = await prisma.event.delete({
        where: { id },
        select: { imageUrl: true },
      });
      return { status: 'deleted', imageUrl: deleted.imageUrl };
    } catch (error) {
      if (isForeignKeyViolation(error)) return { status: 'has_orders' };
      if (isRecordNotFound(error)) return { status: 'not_found' };
      throw error;
    }
  },
};

export type EventsRepository = typeof eventsRepository;
