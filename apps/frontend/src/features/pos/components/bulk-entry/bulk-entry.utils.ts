import type { FilterSelectOption } from '../../../../components/ui/FilterSelect';
import type { MenuProduct } from '../../../catalog/catalog.types';
import type { ComboItem } from '../../../combos/combos.types';
import type { EventItem } from '../../../events/events.types';
import type {
  CreateOrderInput,
  OrderDiscountEntry,
  PaymentEntry,
} from '../../../orders/orders.types';
import { DISCOUNT_REASON_MAX_LENGTH } from '../../../orders/order-form/order-form.constants';
import { BULK_ENTRY_MESSAGES } from './bulk-entry.constants';

const V = BULK_ENTRY_MESSAGES.validation;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Same window as the API (order-creation.service.ts). */
export const MAX_BACKDATE_DAYS = 365;

const round2 = (value: number) => Math.round(value * 100) / 100;

export function buildEventOptions(events: EventItem[]): FilterSelectOption[] {
  return events.map((item) => ({
    value: item.id,
    label: item.location ? `${item.name} · ${item.location}` : item.name,
  }));
}

/** A past sale needs a real date, not in the future and at most a year old. */
export function validatePastRecordedAt(recordedAt: string, nowMs = Date.now()): string | null {
  const time = new Date(recordedAt).getTime();
  if (!Number.isFinite(time)) return V.invalidDate;
  if (time > nowMs + 2 * MINUTE_MS) return V.futureDate;
  if (time < nowMs - MAX_BACKDATE_DAYS * DAY_MS) return V.tooOld(MAX_BACKDATE_DAYS);
  return null;
}

export interface BulkSelection {
  items: { product: MenuProduct; quantity: number }[];
  combos: { combo: ComboItem; quantity: number }[];
}

export function selectBulkItems(
  products: MenuProduct[],
  quantities: Record<string, number>,
  combos: ComboItem[],
  comboQuantities: Record<string, number>,
): BulkSelection {
  return {
    items: products
      .filter((product) => (quantities[product.id] ?? 0) > 0)
      .map((product) => ({ product, quantity: quantities[product.id] })),
    combos: combos
      .filter((combo) => (comboQuantities[combo.id] ?? 0) > 0)
      .map((combo) => ({ combo, quantity: comboQuantities[combo.id] })),
  };
}

export interface BulkTotals {
  units: number;
  subtotal: number;
  combosDiscount: number;
  /** What manual discounts may still take: the subtotal after combos. */
  remainingSubtotal: number;
  discount: number;
  total: number;
  /** Combos and manual reasons, as the API stores them (max 200 characters). */
  discountReason: string;
}

export function computeBulkTotals(
  selection: BulkSelection,
  discounts: OrderDiscountEntry[],
): BulkTotals {
  const units = selection.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = selection.items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const combosDiscount = selection.combos.reduce(
    (sum, { combo, quantity }) => sum + combo.discountAmount * quantity,
    0,
  );
  const discount = round2(combosDiscount + discounts.reduce((sum, item) => sum + item.amount, 0));
  const discountReason = [
    selection.combos.map(({ combo, quantity }) => `${quantity}× ${combo.name}`).join(', '),
    discounts.map((item) => item.reason).join(' · '),
  ]
    .filter(Boolean)
    .join(' · ')
    .slice(0, DISCOUNT_REASON_MAX_LENGTH);

  return {
    units,
    subtotal,
    combosDiscount,
    remainingSubtotal: Math.max(0, subtotal - combosDiscount),
    discount,
    total: Math.max(0, round2(subtotal - discount)),
    discountReason,
  };
}

export function validateBulkSubmission(params: {
  itemCount: number;
  safeDiscount: number;
  subtotal: number;
  discountReason: string;
  total: number;
  totalPaid: number;
}): string | null {
  if (params.itemCount === 0) return V.noItems;
  if (params.safeDiscount > params.subtotal) return V.discountAboveSubtotal;
  if (params.safeDiscount > 0 && !params.discountReason.trim()) return V.discountReason;
  if (params.total <= 0) return V.totalNotPositive;
  if (Math.round(params.totalPaid * 100) !== Math.round(params.total * 100)) {
    return V.paymentsMismatch;
  }
  return null;
}

/** Payments to send: none when unpaid, the whole total unspecified when no split was given. */
export function bulkPayments(payments: PaymentEntry[], total: number, isUnpaid: boolean) {
  if (isUnpaid) return [];
  return payments.length > 0
    ? payments.map(({ method, amount }) => ({ method, amount }))
    : [{ method: 'UNSPECIFIED' as const, amount: total }];
}

/** A bulk record is a delivered pickup sale, at the shift's time or at a past date. */
export function buildBulkOrderInput(params: {
  selection: BulkSelection;
  eventId: string;
  notes: string;
  discounts: OrderDiscountEntry[];
  recordedAt: string;
  payments: { method: PaymentEntry['method']; amount: number }[];
  now?: Date;
}): CreateOrderInput {
  const { selection, recordedAt } = params;
  const when = recordedAt
    ? new Date(recordedAt).toISOString()
    : (params.now ?? new Date()).toISOString();

  return {
    items: selection.items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
    ...(selection.combos.length > 0
      ? {
          combos: selection.combos.map(({ combo, quantity }) => ({ comboId: combo.id, quantity })),
        }
      : {}),
    eventId: params.eventId || undefined,
    deliveryMethod: 'PICKUP',
    deliveryNotes: params.notes.trim() || undefined,
    ...(params.discounts.length > 0 ? { discounts: params.discounts } : {}),
    scheduledFor: when,
    ...(recordedAt ? { recordedAt: when } : {}),
    initialStatus: 'DELIVERED',
    isBulkEntry: true,
    ...(params.payments.length > 0 ? { initialPayments: params.payments } : {}),
  };
}
