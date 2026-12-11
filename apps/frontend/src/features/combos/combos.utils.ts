import { COMBO_LIMITS, COMBOS_MESSAGES, type ComboStatusFilter } from './combos.constants';
import type { ComboItem } from './combos.types';

/** Combos matching the status and a search over name and description. */
export function filterCombos(combos: ComboItem[], status: ComboStatusFilter, query: string) {
  const text = query.trim().toLowerCase();
  return combos.filter((combo) => {
    if (status === 'ACTIVE' && !combo.isActive) return false;
    if (status === 'INACTIVE' && combo.isActive) return false;
    if (!text) return true;
    return [combo.name, combo.description ?? ''].join(' ').toLowerCase().includes(text);
  });
}

export interface ComboFormValues {
  name: string;
  description: string;
  discountAmount: string;
  isActive: boolean;
}

/** The first problem with the form, or null. */
export function validateCombo(values: ComboFormValues): string | null {
  if (values.name.trim().length < COMBO_LIMITS.nameMin) return COMBOS_MESSAGES.form.nameMin;
  const discount = Number(values.discountAmount);
  if (!Number.isFinite(discount) || discount <= 0) return COMBOS_MESSAGES.form.discountRequired;
  return null;
}

export function buildComboPayload(values: ComboFormValues) {
  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    discountAmount: Number(values.discountAmount),
    isActive: values.isActive,
  };
}
