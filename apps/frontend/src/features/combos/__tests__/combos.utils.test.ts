import { describe, expect, it } from 'vitest';

import { COMBOS_MESSAGES } from '../combos.constants';
import type { ComboItem } from '../combos.types';
import { buildComboPayload, filterCombos, validateCombo } from '../combos.utils';

const combo = (id: string, name: string, isActive = true, description: string | null = null) =>
  ({ id, name, isActive, description, discountAmount: 1000 }) as ComboItem;

const COMBOS = [
  combo('a', 'Galleta + granizado', true, 'Cualquier sabor'),
  combo('b', 'Docena', false),
];

describe('filterCombos', () => {
  it('filters by status and text over name and description', () => {
    expect(filterCombos(COMBOS, 'ALL', '').map((c) => c.id)).toEqual(['a', 'b']);
    expect(filterCombos(COMBOS, 'INACTIVE', '').map((c) => c.id)).toEqual(['b']);
    expect(filterCombos(COMBOS, 'ALL', ' SABOR ').map((c) => c.id)).toEqual(['a']);
  });
});

describe('combo form', () => {
  const values = { name: 'Docena', description: '  ', discountAmount: '2000', isActive: true };

  it('checks the name and the discount', () => {
    expect(validateCombo(values)).toBeNull();
    expect(validateCombo({ ...values, name: ' D ' })).toBe(COMBOS_MESSAGES.form.nameMin);
    expect(validateCombo({ ...values, discountAmount: '0' })).toBe(
      COMBOS_MESSAGES.form.discountRequired,
    );
  });

  it('builds the payload with a blank description as null', () => {
    expect(buildComboPayload(values)).toEqual({
      name: 'Docena',
      description: null,
      discountAmount: 2000,
      isActive: true,
    });
  });
});
