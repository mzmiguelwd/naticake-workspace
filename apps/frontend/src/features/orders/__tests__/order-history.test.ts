import { describe, expect, it } from 'vitest';

import {
  historyFilterQuery,
  ORDER_HISTORY_MESSAGES,
} from '../components/order-history/order-history.constants';
import { CUSTOMER_ORDER_FILTERS } from '../../customers/customers.constants';
import { EVENT_ORDER_FILTERS } from '../../events/events.constants';

describe('historyFilterQuery', () => {
  it('maps each history filter to status and payment filters', () => {
    expect(historyFilterQuery(CUSTOMER_ORDER_FILTERS, 'ALL')).toEqual({
      status: undefined,
      paymentStatus: undefined,
    });
    expect(historyFilterQuery(EVENT_ORDER_FILTERS, 'TO_COLLECT').paymentStatus).toEqual([
      'UNPAID',
      'PARTIALLY_PAID',
    ]);
    expect(historyFilterQuery(CUSTOMER_ORDER_FILTERS, 'CANCELLED').status).toEqual(['CANCELLED']);
  });

  it('gives every filter an empty message', () => {
    for (const filter of [...CUSTOMER_ORDER_FILTERS, ...EVENT_ORDER_FILTERS]) {
      expect(filter.empty.length).toBeGreaterThan(0);
    }
  });

  it('counts orders or results', () => {
    expect(ORDER_HISTORY_MESSAGES.count(1, false)).toBe('1 pedido');
    expect(ORDER_HISTORY_MESSAGES.count(2, true)).toBe('2 resultados');
  });
});
