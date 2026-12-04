import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { OrderDiscountEntry, PaymentEntry } from '../../../orders/orders.types';

interface BulkEntryState {
  selectedEventId: string;
  recordedAt: string;
  quantities: Record<string, number>;
  comboQuantities: Record<string, number>;
  discounts: OrderDiscountEntry[];
  notes: string;
  payments: PaymentEntry[];
  setSelectedEventId: (eventId: string) => void;
  setRecordedAt: (recordedAt: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  setComboQuantity: (comboId: string, quantity: number) => void;
  setDiscounts: (discounts: OrderDiscountEntry[]) => void;
  setNotes: (notes: string) => void;
  setPayments: (payments: PaymentEntry[]) => void;
  resetDraft: () => void;
}

const EMPTY_DRAFT = {
  recordedAt: '',
  quantities: {} as Record<string, number>,
  comboQuantities: {} as Record<string, number>,
  discounts: [] as OrderDiscountEntry[],
  notes: '',
  payments: [] as PaymentEntry[],
};

export const useBulkEntryStore = create<BulkEntryState>()(
  persist(
    (set) => ({
      selectedEventId: '',
      ...EMPTY_DRAFT,

      setSelectedEventId: (selectedEventId) => set({ selectedEventId }),
      setRecordedAt: (recordedAt) => set({ recordedAt }),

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

      setDiscounts: (discounts) => set({ discounts }),
      setNotes: (notes) => set({ notes }),
      setPayments: (payments) => set({ payments }),

      // Keeps selectedEventId so the cashier does not have to re-select the active event.
      resetDraft: () => set(EMPTY_DRAFT),
    }),
    {
      name: 'naticake:pos-bulk-entry-draft',
      version: 2,
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<BulkEntryState>;
        return {
          selectedEventId: state.selectedEventId ?? '',
          ...EMPTY_DRAFT,
          recordedAt: state.recordedAt ?? '',
          quantities: state.quantities ?? {},
          comboQuantities: state.comboQuantities ?? {},
          discounts: Array.isArray(state.discounts) ? state.discounts : [],
          notes: state.notes ?? '',
          payments: Array.isArray(state.payments) ? state.payments : [],
        };
      },
    },
  ),
);
