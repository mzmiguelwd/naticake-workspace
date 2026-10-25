// Masks phone numbers so they are never logged in full (requirement RNF-G5).
// Known limits: only strings are masked (not numbers), Error instances are returned
// untouched (so err.message can still contain a phone), and formatted numbers in free
// text ("300 123 4567") or runs of 16+ digits are not detected.

const PHONE_KEY = /phone$|^(waid|wa_id|msisdn|recipient)$/i;
const LONG_DIGIT_RUN = /(?<!\d)\d{10,15}(?!\d)/g;
const MAX_DEPTH = 8;

/** "573001234567" -> "********4567" */
export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 0) return '****';
  return '*'.repeat(Math.max(digits.length - 4, 0)) + digits.slice(-4);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Walks a value about to be logged and masks:
 *  - any string under a phone-like key (phone, customerPhone, wa_id...)
 *  - any run of 10 to 15 digits inside a string
 */
export function sanitizeLogValue(value: unknown, key = '', depth = 0): unknown {
  if (typeof value === 'string') {
    return PHONE_KEY.test(key) ? maskPhone(value) : value.replace(LONG_DIGIT_RUN, maskPhone);
  }
  if (depth >= MAX_DEPTH) return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeLogValue(item, key, depth + 1));
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, sanitizeLogValue(v, k, depth + 1)]),
    );
  }
  return value;
}
