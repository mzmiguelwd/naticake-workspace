import {
  type BusinessSchedule,
  type DaySchedule,
  getLocalParts,
  isOpenAt,
  minuteToTime,
  upcomingDays,
} from '../../shared/time/business-calendar.js';
import type { ProductDto } from '../catalog/index.js';
import type { ComboDto } from '../combos/index.js';
import { STOREFRONT_DAYS } from './storefront.constants.js';
import type {
  StorefrontCategory,
  StorefrontDay,
  StorefrontHours,
  StorefrontView,
} from './storefront.types.js';

export interface StorefrontDependencies {
  /** Active products, ordered by category and name. */
  getMenu(): Promise<ProductDto[]>;
  getActiveCombos(): Promise<ComboDto[]>;
  getSchedule(): Promise<BusinessSchedule>;
  /** The fortune cookie's notes, written by the Admin in Settings. */
  getFortuneNotes(): Promise<string[]>;
  now?: () => Date;
}

function toDay(day: DaySchedule): StorefrontDay {
  return {
    date: day.date,
    weekday: day.weekday,
    isOpen: day.isOpen,
    opensAt: day.opensAtMinute === null ? null : minuteToTime(day.opensAtMinute),
    closesAt: day.closesAtMinute === null ? null : minuteToTime(day.closesAtMinute),
    note: day.note,
  };
}

/** Groups the menu by category, keeping the catalog order. */
export function groupByCategory(products: ProductDto[]): StorefrontCategory[] {
  const categories = new Map<number, StorefrontCategory>();

  for (const product of products) {
    let category = categories.get(product.categoryId);
    if (!category) {
      category = { id: product.categoryId, name: product.category.name, products: [] };
      categories.set(product.categoryId, category);
    }
    category.products.push({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      imageUrl: product.imageUrl,
      availableOnWhatsApp: product.availableOnWhatsApp,
    });
  }

  return [...categories.values()];
}

/** Opening hours for the page: open now, today, the week ahead and the next opening. */
export function describeHours(schedule: BusinessSchedule, now: Date): StorefrontHours {
  const local = getLocalParts(now);
  const days = upcomingDays(local.date, STOREFRONT_DAYS, schedule);
  const week = days.map(toDay);
  const isOpenNow = isOpenAt(now, schedule);

  // Later today if it has not opened yet, otherwise the first open day after today.
  const next = isOpenNow
    ? undefined
    : days.find(
        (day, index) =>
          day.isOpen &&
          day.opensAtMinute !== null &&
          (index > 0 || local.minuteOfDay < day.opensAtMinute),
      );

  return {
    isOpenNow,
    today: week[0] as StorefrontDay,
    week,
    nextOpening:
      next && next.opensAtMinute !== null
        ? { date: next.date, opensAt: minuteToTime(next.opensAtMinute) }
        : null,
  };
}

export function createStorefrontService(deps: StorefrontDependencies) {
  const now = deps.now ?? (() => new Date());

  return {
    /** Everything the public page shows, in one answer. */
    async getView(): Promise<StorefrontView> {
      const [products, combos, schedule, fortuneNotes] = await Promise.all([
        deps.getMenu(),
        deps.getActiveCombos(),
        deps.getSchedule(),
        deps.getFortuneNotes(),
      ]);

      return {
        categories: groupByCategory(products),
        combos: combos.map(({ id, name, description, discountAmount }) => ({
          id,
          name,
          description,
          discountAmount,
        })),
        hours: describeHours(schedule, now()),
        fortuneNotes,
      };
    },
  };
}

export type StorefrontService = ReturnType<typeof createStorefrontService>;
