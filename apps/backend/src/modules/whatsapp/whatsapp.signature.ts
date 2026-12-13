import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNATURE_PREFIX = 'sha256=';

/**
 * Verifies Meta's `X-Hub-Signature-256` header: HMAC-SHA256 of the raw request body with the
 * app secret, compared in constant time (RF-HT14-2). The body must be the exact bytes received.
 */
export function isValidMetaSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  appSecret: string,
): boolean {
  if (!signatureHeader?.startsWith(SIGNATURE_PREFIX)) return false;

  const received = Buffer.from(signatureHeader.slice(SIGNATURE_PREFIX.length), 'hex');
  const expected = createHmac('sha256', appSecret).update(rawBody).digest();

  // timingSafeEqual throws on length mismatch, which would leak nothing but must not crash.
  return received.length === expected.length && timingSafeEqual(received, expected);
}
