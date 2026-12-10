import { describe, expect, it } from 'vitest';

import { ORDER_FORM_MESSAGES } from '../order-form/order-form.constants';
import { sectionWithFirstError, toFieldErrorMap } from '../order-form/order-form.sections';
import {
  hasPhoneValue,
  type OrderFormErrors,
  validateDeliveryFields,
  validatePhone,
} from '../order-form/order-form.validation';

const V = ORDER_FORM_MESSAGES.validation;

describe('validatePhone', () => {
  it('treats an empty input or a bare "+57" as no phone', () => {
    expect(hasPhoneValue('+57')).toBe(false);
    expect(validatePhone('+57', false)).toBeNull();
    expect(validatePhone('', true)).toBe(V.phoneRequired);
  });

  it('needs 10 local digits for Colombian numbers', () => {
    expect(validatePhone('+57 300 123 4567', true)).toBeNull();
    expect(validatePhone('+57 300 123', true)).toBe(V.colombianPhone);
  });

  it('accepts international numbers of 8 to 15 digits', () => {
    expect(validatePhone('+1 305 555 0100', false)).toBeNull();
    expect(validatePhone('+1 305', false)).toBe(V.internationalPhone(8, 15));
  });
});

describe('validateDeliveryFields', () => {
  it('checks nothing for pickup', () => {
    const errors: OrderFormErrors = {};
    validateDeliveryFields(
      { deliveryMethod: 'PICKUP', deliveryAddress: '', deliveryFee: '' },
      errors,
    );
    expect(errors).toEqual({});
  });

  it('asks for the fee when it is empty', () => {
    const errors: OrderFormErrors = {};
    validateDeliveryFields(
      { deliveryMethod: 'DELIVERY', deliveryAddress: 'Calle 5 # 38-25', deliveryFee: ' ' },
      errors,
    );
    expect(errors.deliveryFee).toBe(V.feeRequired);
  });

  it('accepts a free delivery but not a negative fee', () => {
    const ok: OrderFormErrors = {};
    validateDeliveryFields(
      { deliveryMethod: 'DELIVERY', deliveryAddress: 'Calle 5 # 38-25', deliveryFee: '0' },
      ok,
    );
    expect(ok).toEqual({});

    const bad: OrderFormErrors = {};
    validateDeliveryFields(
      { deliveryMethod: 'DELIVERY', deliveryAddress: 'Calle 5 # 38-25', deliveryFee: '-1' },
      bad,
    );
    expect(bad.deliveryFee).toBe(V.invalidFee);
  });
});

describe('sectionWithFirstError', () => {
  it('opens the first section, in screen order, that has a problem', () => {
    expect(sectionWithFirstError({ scheduledFor: 'x', customerPhone: 'y' })).toBe('customer');
    expect(sectionWithFirstError({ combos: 'x' })).toBe('discount');
    expect(sectionWithFirstError({ eventId: 'x' })).toBe('event');
    expect(sectionWithFirstError({})).toBeNull();
  });
});

describe('toFieldErrorMap', () => {
  it('keys API field errors by field', () => {
    expect(toFieldErrorMap([{ field: 'deliveryFee', message: 'Tarifa inválida.' }])).toEqual({
      deliveryFee: 'Tarifa inválida.',
    });
  });
});
