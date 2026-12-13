import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../lib/api-error';
import { DEV_MESSAGES } from '../dev.constants';
import { TestPhonesApiError } from '../test-phones.api';
import { testPhonesErrorMessage } from '../useTestPhones';

describe('testPhonesErrorMessage', () => {
  it('joins the API message with each field message', () => {
    const error = new TestPhonesApiError(
      new ApiError('Datos inválidos', 422, 'VALIDATION_ERROR', [
        { field: 'phone', message: 'Teléfono inválido' },
      ]),
    );
    expect(testPhonesErrorMessage(error)).toBe('Datos inválidos. Teléfono inválido');
  });

  it('explains a missing permission in Spanish', () => {
    const error = new TestPhonesApiError(new ApiError('Forbidden', 403));
    expect(testPhonesErrorMessage(error)).toBe(DEV_MESSAGES.forbidden);
  });

  it('falls back to a connection message for anything else', () => {
    expect(testPhonesErrorMessage(new TypeError('Failed to fetch'))).toBe(
      DEV_MESSAGES.connectionFailed,
    );
  });
});
