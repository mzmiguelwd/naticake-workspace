import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/context/index.js', () => ({
  getDataScope: vi.fn(),
}));

import { getDataScope } from '../../../shared/context/index.js';
import type { ImageLifecycle } from '../../catalog/index.js';
import type { EventsRepository } from '../events.repository.js';
import { createEventsService } from '../events.service.js';

/** No upload in these tests: URLs pass through and nothing is stored. */
const images: ImageLifecycle = {
  store: (image) =>
    Promise.resolve({ url: image?.type === 'url' ? image.url : null, isNew: false }),
  remove: () => Promise.resolve(),
  discard: () => Promise.resolve(),
};
const EVENT_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const sampleEvent = {
  id: EVENT_ID,
  name: 'Feria Dulce',
  location: 'Centro Comercial Jardín Plaza',
  notes: null,
  imageUrl: null,
  startsAt: new Date('2030-05-01T10:00:00.000Z'),
  endsAt: new Date('2030-05-03T20:00:00.000Z'),
  status: 'ACTIVE' as const,
  createdAt: new Date('2030-04-01T00:00:00.000Z'),
  updatedAt: new Date('2030-04-01T00:00:00.000Z'),
  _count: { orders: 0 },
  totalSales: 0,
  totalPaid: 0,
  pendingBalance: 0,
};

function createRepository(): EventsRepository {
  return {
    findMany: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDataScope).mockReturnValue({ isTest: false });
});

describe('events service', () => {
  describe('list', () => {
    it('passes the active data scope and requested status', async () => {
      const repository = createRepository();
      vi.mocked(getDataScope).mockReturnValue({ isTest: true });
      vi.mocked(repository.findMany).mockResolvedValue([sampleEvent]);

      const service = createEventsService(repository, images);
      await expect(service.list({ status: 'CLOSED' })).resolves.toEqual([sampleEvent]);

      expect(repository.findMany).toHaveBeenCalledWith({ status: 'CLOSED' }, { isTest: true });
    });

    it('forces ACTIVE status when onlyActive is true', async () => {
      const repository = createRepository();
      vi.mocked(repository.findMany).mockResolvedValue([sampleEvent]);

      const service = createEventsService(repository, images);
      await service.list({ status: 'CLOSED', onlyActive: true });

      expect(repository.findMany).toHaveBeenCalledWith({ status: 'ACTIVE' }, { isTest: false });
    });
  });

  describe('getById', () => {
    it('returns the event when found', async () => {
      const repository = createRepository();
      vi.mocked(repository.findById).mockResolvedValue(sampleEvent);

      const service = createEventsService(repository, images);
      await expect(service.getById(EVENT_ID)).resolves.toEqual(sampleEvent);
      expect(repository.findById).toHaveBeenCalledWith(EVENT_ID, { isTest: false });
    });

    it('throws 404 EVENT_NOT_FOUND when missing', async () => {
      const repository = createRepository();
      vi.mocked(repository.findById).mockResolvedValue(null);

      const service = createEventsService(repository, images);
      await expect(service.getById(EVENT_ID)).rejects.toMatchObject({
        status: 404,
        code: 'EVENT_NOT_FOUND',
      });
    });
  });

  describe('create', () => {
    it('delegates creation with the active data scope', async () => {
      const repository = createRepository();
      vi.mocked(repository.create).mockResolvedValue(sampleEvent);

      const input = {
        name: sampleEvent.name,
        location: sampleEvent.location,
        notes: null,
        image: null,
        startsAt: sampleEvent.startsAt,
        endsAt: sampleEvent.endsAt,
        status: 'ACTIVE' as const,
      };

      const service = createEventsService(repository, images);
      await expect(service.create(input)).resolves.toEqual(sampleEvent);
      expect(repository.create).toHaveBeenCalledWith(
        {
          name: input.name,
          location: input.location,
          notes: input.notes,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          status: input.status,
          imageUrl: null,
        },
        { isTest: false },
      );
    });
  });

  describe('update', () => {
    it('updates the event when the resulting date range is valid', async () => {
      const repository = createRepository();
      const updated = { ...sampleEvent, name: 'Feria Actualizada' };
      vi.mocked(repository.findById).mockResolvedValue(sampleEvent);
      vi.mocked(repository.update).mockResolvedValue(updated);

      const service = createEventsService(repository, images);
      await expect(service.update(EVENT_ID, { name: 'Feria Actualizada' })).resolves.toEqual(
        updated,
      );
      expect(repository.update).toHaveBeenCalledWith(
        EVENT_ID,
        { name: 'Feria Actualizada' },
        { isTest: false },
      );
    });

    it('throws 422 EVENT_INVALID_DATE_RANGE when partial update leaves endsAt <= startsAt', async () => {
      const repository = createRepository();
      vi.mocked(repository.findById).mockResolvedValue(sampleEvent);

      const service = createEventsService(repository, images);
      await expect(
        service.update(EVENT_ID, { endsAt: new Date('2030-05-01T10:00:00.000Z') }),
      ).rejects.toMatchObject({
        status: 422,
        code: 'EVENT_INVALID_DATE_RANGE',
      });
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('throws 404 EVENT_NOT_FOUND when the event does not exist', async () => {
      const repository = createRepository();
      vi.mocked(repository.findById).mockResolvedValue(null);

      const service = createEventsService(repository, images);
      await expect(service.update(EVENT_ID, { name: 'Nuevo' })).rejects.toMatchObject({
        status: 404,
        code: 'EVENT_NOT_FOUND',
      });
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('updates the status and returns the enriched event', async () => {
      const repository = createRepository();
      const closed = { ...sampleEvent, status: 'CLOSED' as const };
      vi.mocked(repository.updateStatus).mockResolvedValue(closed);

      const service = createEventsService(repository, images);
      await expect(service.updateStatus(EVENT_ID, 'CLOSED')).resolves.toEqual(closed);
      expect(repository.updateStatus).toHaveBeenCalledWith(EVENT_ID, 'CLOSED', { isTest: false });
    });

    it('throws 404 EVENT_NOT_FOUND when the repository returns null', async () => {
      const repository = createRepository();
      vi.mocked(repository.updateStatus).mockResolvedValue(null);

      const service = createEventsService(repository, images);
      await expect(service.updateStatus(EVENT_ID, 'CLOSED')).rejects.toMatchObject({
        status: 404,
        code: 'EVENT_NOT_FOUND',
      });
    });
  });

  describe('remove', () => {
    it('resolves when the event is deleted', async () => {
      const repository = createRepository();
      vi.mocked(repository.remove).mockResolvedValue({ status: 'deleted', imageUrl: null });

      const service = createEventsService(repository, images);
      await expect(service.remove(EVENT_ID)).resolves.toBeUndefined();
    });

    it('throws 404 EVENT_NOT_FOUND when the event does not exist', async () => {
      const repository = createRepository();
      vi.mocked(repository.remove).mockResolvedValue({ status: 'not_found' });

      const service = createEventsService(repository, images);
      await expect(service.remove(EVENT_ID)).rejects.toMatchObject({
        status: 404,
        code: 'EVENT_NOT_FOUND',
      });
    });

    it('throws 409 EVENT_HAS_ORDERS when the event has associated orders', async () => {
      const repository = createRepository();
      vi.mocked(repository.remove).mockResolvedValue({ status: 'has_orders' });

      const service = createEventsService(repository, images);
      await expect(service.remove(EVENT_ID)).rejects.toMatchObject({
        status: 409,
        code: 'EVENT_HAS_ORDERS',
      });
    });
  });
});
