import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { PaymentEntry } from '../../../orders/orders.types';

interface BulkEntryState {
  selectedEventId: string;
  quantities: Record<string, number>;
  comboQuantities: Record<string, number>;
  discount: string;
  discountReason: string;
  notes: string;
  payments: PaymentEntry[];
  setSelectedEventId: (eventId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  setComboQuantity: (comboId: string, quantity: number) => void;
  setDiscount: (discount: string) => void;
  setDiscountReason: (reason: string) => void;
  setNotes: (notes: string) => void;
  setPayments: (payments: PaymentEntry[]) => void;
  resetDraft: () => void;
}

const EMPTY_DRAFT = {
  quantities: {} as Record<string, number>,
  comboQuantities: {} as Record<string, number>,
  discount: '',
  discountReason: '',
  notes: '',
  payments: [] as PaymentEntry[],
};

export const useBulkEntryStore = create<BulkEntryState>()(
  persist(
    (set) => ({
      selectedEventId: '',
      ...EMPTY_DRAFT,

      setSelectedEventId: (selectedEventId) => set({ selectedEventId }),

      setQuantity: (productId, nextQuantity) =>
        set((state) => {
          if (nextQuantity <= 0) {
            const next = { ...state.quantities };
            delete next[productId];
            return { quantities: next };
          }
          return { quantities: { ...state.quantities, [productId]: nextQuantity } };
        }),

      setComboQuantity: (comboId, nextQuantity) =>
        set((state) => {
          if (nextQuantity <= 0) {
            const next = { ...state.comboQuantities };
            delete next[comboId];
            return { comboQuantities: next };
          }
          return { comboQuantities: { ...state.comboQuantities, [comboId]: nextQuantity } };
        }),

      setDiscount: (discount) => set({ discount }),
      setDiscountReason: (discountReason) => set({ discountReason }),
      setNotes: (notes) => set({ notes }),
      setPayments: (payments) => set({ payments }),

      // Keeps selectedEventId so the cashier does not have to re-select the active event.
      resetDraft: () => set(EMPTY_DRAFT),
    }),
    {
      name: 'naticake:pos-bulk-entry-draft',
    },
  ),
);
