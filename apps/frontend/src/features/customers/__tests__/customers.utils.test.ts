import { describe, expect, it } from 'vitest';

import { CUSTOMERS_MESSAGES, EDIT_CUSTOMER_MESSAGES } from '../customers.constants';
import {
  buildCustomerUpdate,
  customerOrderFilterQuery,
  formatDate,
  formatPhone,
  parseCustomerPhone,
  validateCustomerPhone,
} from '../customers.utils';

const V = EDIT_CUSTOMER_MESSAGES.validation;

describe('formatters', () => {
  it('adds the plus sign once and falls back for missing dates', () => {
    expect(formatPhone('573001234567')).toBe('+573001234567');
    expect(formatPhone('+573001234567')).toBe('+573001234567');
    expect(formatDate(null)).toBe(CUSTOMERS_MESSAGES.noDate);
    expect(formatDate('not a date')).toBe(CUSTOMERS_MESSAGES.noDate);
  });
});

describe('customerOrderFilterQuery', () => {
  it('maps each history filter to status and payment filters', () => {
    expect(customerOrderFilterQuery('ALL')).toEqual({
      status: undefined,
      paymentStatus: undefined,
    });
    expect(customerOrderFilterQuery('TO_COLLECT').paymentStatus).toEqual([
      'UNPAID',
      'PARTIALLY_PAID',
    ]);
    expect(customerOrderFilterQuery('CANCELLED').status).toEqual(['CANCELLED']);
  });
});

describe('parseCustomerPhone', () => {
  it('recognizes Colombian and US numbers, and keeps anything else whole', () => {
    expect(parseCustomerPhone('573001234567')).toEqual({
      dialCode: '57',
      localNumber: '3001234567',
    });
    expect(parseCustomerPhone('+1 305 555 0100')).toEqual({
      dialCode: '1',
      localNumber: '3055550100',
    });
    expect(parseCustomerPhone('34612345678')).toEqual({ dialCode: '', localNumber: '34612345678' });
  });
});

describe('validateCustomerPhone', () => {
  it('requires a number, 10 digits in Colombia and 7 to 15 in total', () => {
    expect(validateCustomerPhone('57', '')).toBe(V.phoneRequired);
    expect(validateCustomerPhone('57', '300123')).toBe(V.colombianPhone);
    expect(validateCustomerPhone('57', '3001234567')).toBeUndefined();
    expect(validateCustomerPhone('34', '1234')).toBe(V.internationalPhone(7, 15));
    expect(validateCustomerPhone('34', '612345678')).toBeUndefined();
  });
});

describe('buildCustomerUpdate', () => {
  const base = {
    currentName: 'Ana',
    currentPhone: '573001234567',
    name: 'Ana',
    dialCode: '57',
    localNumber: '3001234567',
    reason: '',
  };

  it('returns null when nothing changed', () => {
    expect(buildCustomerUpdate({ ...base, name: '  Ana  ', reason: 'x' })).toBeNull();
  });

  it('sends only the changed fields, a blank name as null and the reason when given', () => {
    expect(buildCustomerUpdate({ ...base, name: '  ' })).toEqual({ name: null });
    expect(
      buildCustomerUpdate({ ...base, localNumber: '3009999999', reason: ' Corrección ' }),
    ).toEqual({ phone: '573009999999', reason: 'Corrección' });
  });
});
