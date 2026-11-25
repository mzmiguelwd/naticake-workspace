import { describe, expect, it } from 'vitest';

import { isCredentialKey, isPersonalDataKey } from '../sensitive-keys.js';

describe('isCredentialKey', () => {
  it.each([
    'password',
    'API_KEY',
    'access_token',
    'set-cookie',
    'refresh_token_hash',
    'refreshTokenHash',
    'tokenHash',
    'clientSecret',
    'private_key',
    'authToken',
    'connectionString',
  ])('flags %s', (key) => {
    expect(isCredentialKey(key)).toBe(true);
  });

  it.each(['field', 'message', 'productId', 'phone', 'email', 'orderNumber'])(
    'does not flag %s',
    (key) => {
      expect(isCredentialKey(key)).toBe(false);
    },
  );
});

describe('isPersonalDataKey', () => {
  it.each(['phone', 'customerPhone', 'wa_phone', 'email', 'contactEmail'])('flags %s', (key) => {
    expect(isPersonalDataKey(key)).toBe(true);
  });

  it.each(['password', 'field', 'telephoneNumber'])('does not flag %s', (key) => {
    expect(isPersonalDataKey(key)).toBe(false);
  });
});
