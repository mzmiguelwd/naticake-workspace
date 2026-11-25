import { prisma } from '../../shared/db/prisma.js';
import type { CreateEventInput, EventStatusInput, UpdateEventInput } from './events.schemas.js';

export interface ListEventsFilter {
  status?: EventStatusInput;
}

export interface EventFinancialSummary {
  totalSales: number;
  totalPaid: number;
  pendingBalance: number;
}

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

async function getFinancialSummaries(eventIds: string[]) {
  const summaries = new Map<string, EventFinancialSummary>();
  if (eventIds.length === 0) return summaries;

  const orders = await prisma.order.findMany({
    where: {
      eventId: { in: eventIds },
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
): Promise<(T & EventFinancialSummary)[]> {
  const summaries = await getFinancialSummaries(events.map((event) => event.id));
  return events.map((event) => ({
    ...event,
    ...(summaries.get(event.id) ?? ZERO_SUMMARY),
  }));
}

export const eventsRepository = {
  async findMany(filter: ListEventsFilter) {
    const events = await prisma.event.findMany({
      where: filter.status ? { status: filter.status } : undefined,
      orderBy: [{ status: 'asc' }, { startsAt: 'desc' }],
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return attachFinancials(events);
  },

  async findById(id: string) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!event) return null;
    const [enriched] = await attachFinancials([event]);
    return enriched;
  },

  async create(data: CreateEventInput) {
    const event = await prisma.event.create({
      data: {
        name: data.name,
        location: data.location,
        notes: data.notes,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        status: data.status,
      },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return { ...event, ...ZERO_SUMMARY };
  },

  async update(id: string, data: UpdateEventInput) {
    const event = await prisma.event.update({
      where: { id },
      data,
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    const [enriched] = await attachFinancials([event]);
    return enriched;
  },

  async updateStatus(id: string, status: EventStatusInput) {
    const event = await prisma.event.update({
      where: { id },
      data: { status },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    const [enriched] = await attachFinancials([event]);
    return enriched;
  },

  remove(id: string) {
    return prisma.event.delete({
      where: { id },
    });
  },
};

export type EventsRepository = typeof eventsRepository;
