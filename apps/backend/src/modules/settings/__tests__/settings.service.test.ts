import { describe, expect, it, vi } from 'vitest';

import type {
  HoursExceptionRule,
  WeeklyHoursRule,
} from '../../../shared/time/business-calendar.js';
import type { ImageLifecycle } from '../../catalog/index.js';
import type { SettingsRepository } from '../settings.repository.js';
import { createSettingsService } from '../settings.service.js';

// Monday 2026-12-07 10:00 in Bogota.
const NOW = new Date('2026-12-07T15:00:00.000Z');

const weekly = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  isOpen: weekday !== 0,
  opensAtMinute: 540,
  closesAtMinute: 1080,
}));

function buildRepository(overrides: Partial<SettingsRepository> = {}): SettingsRepository {
  return {
    getSettings: vi.fn(async () => ({
      botEnabled: true,
      paymentWindowMinutes: 60,
      deliveryPolicyText: 'El domicilio lo pagas al recibir.',
      transferInstructions: null,
      fortuneNotes: ['Se vale pedir dos.'],
      heroTitle: 'Caigamos en la tentación',
      heroTagline: 'Galletas artesanales en Cali.',
      heroMainImageUrl: '/uploads/storefront/old-main.jpg',
      heroLeftImageUrl: null,
      heroRightImageUrl: null,
      storePlace: 'Centro Comercial Jardín Plaza',
      storePlaceDetail: null,
      storeCity: 'Cali, Valle del Cauca',
      instagramHandle: 'naticake___',
      tiktokHandle: 'naticake___',
      updatedAt: NOW,
    })),
    updateSettings: vi.fn(),
    getWeeklyHours: vi.fn(async () => weekly),
    replaceWeeklyHours: vi.fn(async (days: WeeklyHoursRule[]) => days),
    getExceptions: vi.fn(async () => [
      {
        date: '2026-12-09',
        isOpen: false,
        opensAtMinute: null,
        closesAtMinute: null,
        note: 'Cerrado',
      },
    ]),
    upsertException: vi.fn(async (rule: HoursExceptionRule) => rule),
    deleteException: vi.fn(async () => true),
    ...overrides,
  } as SettingsRepository;
}

const createService = (repository: SettingsRepository) =>
  createSettingsService(repository, { now: () => NOW });

const UPLOAD = { type: 'upload', mimeType: 'image/jpeg', data: Buffer.from('jpg') } as const;

function buildImages(): ImageLifecycle {
  return {
    store: vi.fn(async (image) =>
      image === null
        ? { url: null, isNew: false }
        : image.type === 'url'
          ? { url: image.url, isNew: false }
          : { url: '/uploads/storefront/new.jpg', isNew: true },
    ),
    remove: vi.fn(async () => undefined),
    discard: vi.fn(async () => undefined),
  };
}

describe('settings service', () => {
  it('builds the configuration with HH:mm times and the resolved upcoming days', async () => {
    const repository = buildRepository();
    const config = await createService(repository).getBusinessConfig();

    expect(repository.getExceptions).toHaveBeenCalledWith('2026-12-07');
    expect(config.weeklyHours[1]).toEqual({
      weekday: 1,
      isOpen: true,
      opensAt: '09:00',
      closesAt: '18:00',
    });
    expect(config.upcoming).toHaveLength(14);
    expect(config.upcoming[0]).toMatchObject({
      date: '2026-12-07',
      isOpen: true,
      opensAt: '09:00',
    });
    expect(config.upcoming[2]).toMatchObject({
      date: '2026-12-09',
      isOpen: false,
      source: 'exception',
    });
  });

  it('loads the bot schedule for the next 31 days', async () => {
    const repository = buildRepository();
    await createService(repository).getSchedule();

    expect(repository.getExceptions).toHaveBeenCalledWith('2026-12-07', '2027-01-07');
  });

  it('converts weekly hours to minutes sorted by weekday', async () => {
    const repository = buildRepository();
    const days = [6, 5, 4, 3, 2, 1, 0].map((weekday) => ({
      weekday,
      isOpen: true,
      opensAt: '08:30',
      closesAt: '20:00',
    }));

    const saved = await createService(repository).updateWeeklyHours({ days });

    const stored = vi.mocked(repository.replaceWeeklyHours).mock.calls[0]?.[0];
    expect(stored?.map((rule) => rule.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(stored?.[0]).toEqual({
      weekday: 0,
      isOpen: true,
      opensAtMinute: 510,
      closesAtMinute: 1200,
    });
    expect(saved[0]?.opensAt).toBe('08:30');
  });

  it('stores a closed exception without times and trims the note', async () => {
    const repository = buildRepository();
    const saved = await createService(repository).upsertException('2026-12-24', {
      isOpen: false,
      opensAt: '09:00',
      closesAt: '18:00',
      note: '  Nochebuena ',
    });

    expect(repository.upsertException).toHaveBeenCalledWith({
      date: '2026-12-24',
      isOpen: false,
      opensAtMinute: null,
      closesAtMinute: null,
      note: 'Nochebuena',
    });
    expect(saved.opensAt).toBeNull();
  });

  it('allows an exception for today', async () => {
    const repository = buildRepository();
    await expect(
      createService(repository).upsertException('2026-12-07', { isOpen: false }),
    ).resolves.toBeDefined();
  });

  it('rejects exceptions in the past', async () => {
    await expect(
      createService(buildRepository()).upsertException('2026-12-06', { isOpen: false }),
    ).rejects.toMatchObject({ code: 'HOURS_EXCEPTION_IN_PAST' });
  });

  it('rejects exceptions more than a year ahead', async () => {
    await expect(
      createService(buildRepository()).upsertException('2028-01-01', { isOpen: false }),
    ).rejects.toMatchObject({ code: 'HOURS_EXCEPTION_TOO_FAR' });
  });

  it('throws not found when deleting a missing exception', async () => {
    const repository = buildRepository({ deleteException: vi.fn(async () => false) });

    await expect(createService(repository).removeException('2026-12-20')).rejects.toMatchObject({
      code: 'HOURS_EXCEPTION_NOT_FOUND',
    });
  });

  it('saves texts without touching the photos when none were sent', async () => {
    const repository = buildRepository();
    const images = buildImages();

    await createSettingsService(repository, { images }).updateSettings(
      { heroTitle: 'Nuevo título' },
      'user-1',
    );

    expect(repository.updateSettings).toHaveBeenCalledWith({ heroTitle: 'Nuevo título' }, 'user-1');
    expect(images.store).not.toHaveBeenCalled();
  });

  it('stores a new hero photo, saves its URL and removes the photo it replaced', async () => {
    const repository = buildRepository();
    const images = buildImages();

    await createSettingsService(repository, { images }).updateSettings(
      { heroMainImage: UPLOAD, heroLeftImage: null },
      'user-1',
    );

    expect(repository.updateSettings).toHaveBeenCalledWith(
      { heroMainImageUrl: '/uploads/storefront/new.jpg', heroLeftImageUrl: null },
      'user-1',
    );
    expect(images.remove).toHaveBeenCalledWith('/uploads/storefront/old-main.jpg');
    expect(images.remove).toHaveBeenCalledTimes(1);
  });

  it('discards the new photo when saving the settings fails', async () => {
    const repository = buildRepository({
      updateSettings: vi.fn(async () => {
        throw new Error('database down');
      }),
    });
    const images = buildImages();

    await expect(
      createSettingsService(repository, { images }).updateSettings(
        { heroRightImage: UPLOAD },
        'user-1',
      ),
    ).rejects.toThrow('database down');

    expect(images.discard).toHaveBeenCalledWith({
      url: '/uploads/storefront/new.jpg',
      isNew: true,
    });
    expect(images.remove).not.toHaveBeenCalled();
  });
});
