import { isCredentialKey } from '../sensitive-keys.js';

// Logs are diagnostic records, never a copy of request bodies or credentials.
const PHONE_KEY = /phone$|^(waid|msisdn|recipient)$/i;
// In free text, require an explicit international '+', the project's E.164 country
// prefix (57) or a Colombian mobile number (10 digits starting with 3, optionally
// grouped as 300 123 4567). Order matters: more specific prefixes run first.
const PHONE_TEXT_PATTERNS = [
  /(?<![\w+-])\+\d(?:[ ()-]?\d){9,14}(?![\w-])/g,
  /(?<![\w+-])57(?:[ ()-]?\d){10}(?![\w-])/g,
  /(?<![\w+-])3\d{2}[ -]?\d{3}[ -]?\d{4}(?![\w-])/g,
] as const;
function maskPhonesInText(value: string): string {
  return PHONE_TEXT_PATTERNS.reduce((text, pattern) => text.replace(pattern, maskPhone), value);
}
const PHONE_PROPERTY = /^(?:\+?\d[ ()-]*){10,15}$/;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_DEPTH = 16;

/** Keep only the last four digits of a phone number. */
export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  return '*'.repeat(Math.max(digits.length - 4, 4)) + digits.slice(-4);
}

/**
 * Sanitize serialized diagnostic records. Messages must be static templates:
 * arbitrary secrets in prose cannot be identified reliably. Pass context as
 * named fields; never log whole bodies, credentials or connection strings.
 */
export function sanitizeLogValue(value: unknown, key = '', depth = 0): unknown {
  const normalizedKey = key.replace(/[-_]/g, '');
  if (isCredentialKey(key)) return '[REDACTED]';
  if (PHONE_KEY.test(normalizedKey) && typeof value === 'number') return maskPhone(String(value));
  if (typeof value === 'string') {
    if (normalizedKey === 'requestId' && UUID.test(value)) return value;
    return PHONE_KEY.test(normalizedKey) ? maskPhone(value) : maskPhonesInText(value);
  }
  if (value === null || typeof value !== 'object') return value;
  // Truncate instead of returning an unsanitized subtree, including cycles.
  if (depth >= MAX_DEPTH) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.map((item) => sanitizeLogValue(item, key, depth + 1));
  return Object.fromEntries(
    Object.entries(value)
      // Dynamic phone-like keys are not a supported schema: omit the entry,
      // rather than rename it and risk collisions with legitimate properties.
      .filter(([k]) => !PHONE_PROPERTY.test(k) && maskPhonesInText(k) === k)
      .map(([k, v]) => [k, sanitizeLogValue(v, k, depth + 1)]),
  );
}
