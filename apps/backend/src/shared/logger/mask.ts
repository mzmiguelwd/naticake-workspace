// Logs are diagnostic records, never a copy of request bodies or credentials.
const PHONE_KEY = /phone$|^(waid|wa_id|msisdn|recipient)$/i;
const SENSITIVE_KEY =
  /^(password|passwordHash|token|refreshToken|accessToken|authorization|cookie|setCookie|secret|jwtSecret|apiKey|databaseUrl|directUrl|connectionString|body)$/i;
// In free text, require an explicit international '+' or the project's E.164
// country prefix (57). Bare arbitrary digits may be technical identifiers.
// Hyphen boundaries prevent matching a numeric suffix inside a UUID.
const PHONE_TEXT = /(?<![\w+-])(?:\+\d(?:[ ()-]?\d){9,14}|57(?:[ ()-]?\d){10})(?![\w-])/g;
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
  if (SENSITIVE_KEY.test(normalizedKey)) return '[REDACTED]';
  if (PHONE_KEY.test(normalizedKey) && typeof value === 'number') return maskPhone(String(value));
  if (typeof value === 'string') {
    if (normalizedKey === 'requestId' && UUID.test(value)) return value;
    return PHONE_KEY.test(normalizedKey) ? maskPhone(value) : value.replace(PHONE_TEXT, maskPhone);
  }
  if (value === null || typeof value !== 'object') return value;
  // Truncate instead of returning an unsanitized subtree, including cycles.
  if (depth >= MAX_DEPTH) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.map((item) => sanitizeLogValue(item, key, depth + 1));
  return Object.fromEntries(
    Object.entries(value)
      // Dynamic phone-like keys are not a supported schema: omit the entry,
      // rather than rename it and risk collisions with legitimate properties.
      .filter(([k]) => !PHONE_PROPERTY.test(k) && k.replace(PHONE_TEXT, '') === k)
      .map(([k, v]) => [k, sanitizeLogValue(v, k, depth + 1)]),
  );
}
