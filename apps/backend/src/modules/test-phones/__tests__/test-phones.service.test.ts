import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestPhonesService } from '../test-phones.service.js';
import type { TestPhonesRepository } from '../test-phones.types.js';

const item = { phone: '12345678', label: null, createdAt: new Date() };
const repository: TestPhonesRepository = {
  list: vi.fn(),
  create: vi.fn(),
  updateLabel: vi.fn(),
  remove: vi.fn(),
};

const service = createTestPhonesService(repository);
beforeEach(() => vi.resetAllMocks());

describe('test phones business rules', () => {
  it('registers a test phone successfully', async () => {
    vi.mocked(repository.create).mockResolvedValue({ status: 'created', testPhone: item });
    expect(await service.create(item.phone, null)).toEqual(item);
    expect(repository.create).toHaveBeenCalledWith(item.phone, null);
  });

  it('blocks real identities without writing', async () => {
    vi.mocked(repository.create).mockResolvedValue({ status: 'real_customer' });
    await expect(service.create(item.phone, null)).rejects.toMatchObject({
      status: 409,
      code: 'PHONE_IN_USE_BY_REAL_CUSTOMER',
    });
  });

  it('blocks already registered identities', async () => {
    vi.mocked(repository.create).mockResolvedValue({ status: 'already_registered' });
    await expect(service.create(item.phone, null)).rejects.toMatchObject({
      status: 409,
      code: 'TEST_PHONE_ALREADY_EXISTS',
    });
  });

  it('fails closed if repository create operation fails', async () => {
    vi.mocked(repository.create).mockRejectedValue(new Error('unavailable'));
    await expect(service.create(item.phone, null)).rejects.toThrow('unavailable');
  });

  it('lists and updates labels using only their repository operations', async () => {
    vi.mocked(repository.list).mockResolvedValue([item]);
    vi.mocked(repository.updateLabel).mockResolvedValue(item);
    expect(await service.list()).toEqual([item]);
    expect(await service.updateLabel(item.phone, null)).toEqual(item);
  });

  it('reports missing updates and removals', async () => {
    vi.mocked(repository.updateLabel).mockResolvedValue(null);
    vi.mocked(repository.remove).mockResolvedValue(false);
    await expect(service.updateLabel(item.phone, 'Test')).rejects.toMatchObject({ status: 404 });
    await expect(service.remove(item.phone)).rejects.toMatchObject({ status: 404 });
  });

  it('retires only the registry entry', async () => {
    vi.mocked(repository.remove).mockResolvedValue(true);
    await expect(service.remove(item.phone)).resolves.toBeUndefined();
    expect(repository.remove).toHaveBeenCalledExactlyOnceWith(item.phone);
    expect(repository.updateLabel).not.toHaveBeenCalled();
  });
});
