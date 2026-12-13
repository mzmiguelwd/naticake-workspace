import type { MenuProduct } from '../../../catalog/catalog.types';
import type {
  DeliveryMethod,
  InitialOrderStatus,
  OrderDiscountEntry,
  PaymentEntry,
} from '../../../orders/orders.types';
import type { ScheduleMode } from '../../../orders/order-form/OrderScheduleFields';

/** A product in the counter cart. */
export type CartLine = {
  product: MenuProduct;
  quantity: number;
};

/** What the checkout needs of each cart line. */
export type CheckoutItem = {
  productId: string;
  name: string;
  quantity: number;
  prepTimeMinutes: number;
};

export interface SelectedCombo {
  comboId: string;
  name: string;
  unitDiscount: number;
  quantity: number;
}

/** Everything the cashier fills in the checkout. */
export interface CheckoutValues {
  customerPhone: string;
  customerName: string;
  eventId: string;
  selectedCombos: SelectedCombo[];
  discounts: OrderDiscountEntry[];
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  deliveryNotes: string;
  deliveryFee: string;
  scheduleMode: ScheduleMode;
  scheduledFor: string;
  initialStatus: InitialOrderStatus;
  payments: PaymentEntry[];
  isUnpaid: boolean;
}

export interface CheckoutTotals {
  combosDiscount: number;
  manualDiscount: number;
  /** Combos plus manual discounts, never above the subtotal. */
  totalDiscount: number;
  deliveryFee: number;
  total: number;
}
