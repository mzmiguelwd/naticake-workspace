import { prisma } from '../../shared/db/prisma.js';
import type { CreateEventInput, EventStatusInput, UpdateEventInput } from './events.schemas.js';

export interface ListEventsFilter {
  status?: EventStatusInput;
}

export const eventsRepository = {
  findMany(filter: ListEventsFilter) {
    return prisma.event.findMany({
      where: filter.status ? { status: filter.status } : undefined,
      orderBy: [{ status: 'asc' }, { startsAt: 'desc' }],
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });
  },

  findById(id: string) {
    return prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });
  },

  create(data: CreateEventInput) {
    return prisma.event.create({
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
  },

  update(id: string, data: UpdateEventInput) {
    return prisma.event.update({
      where: { id },
      data,
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });
  },

  updateStatus(id: string, status: EventStatusInput) {
    return prisma.event.update({
      where: { id },
      data: { status },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });
  },
};

export type EventsRepository = typeof eventsRepository;
