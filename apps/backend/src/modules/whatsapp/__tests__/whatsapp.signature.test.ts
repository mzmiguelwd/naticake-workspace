import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { isValidMetaSignature } from '../whatsapp.signature.js';

const SECRET = 'app-secret';
const body = Buffer.from('{"object":"whatsapp_business_account"}');
const sign = (raw: Buffer, secret = SECRET) =>
  `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;

describe('isValidMetaSignature', () => {
  it('accepts the HMAC-SHA256 of the raw body', () => {
    expect(isValidMetaSignature(body, sign(body), SECRET)).toBe(true);
  });

  it('rejects a signature made with another secret', () => {
    expect(isValidMetaSignature(body, sign(body, 'other'), SECRET)).toBe(false);
  });

  it('rejects a body modified after signing', () => {
    expect(isValidMetaSignature(Buffer.from('{"object":"x"}'), sign(body), SECRET)).toBe(false);
  });

  it('rejects missing, unprefixed and truncated headers without throwing', () => {
    expect(isValidMetaSignature(body, undefined, SECRET)).toBe(false);
    expect(isValidMetaSignature(body, sign(body).replace('sha256=', ''), SECRET)).toBe(false);
    expect(isValidMetaSignature(body, 'sha256=abcd', SECRET)).toBe(false);
  });
});
