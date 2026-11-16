import { isCredentialKey, isPersonalDataKey } from '../sensitive-keys.js';

/** Public details must be deliberately selected; JSON compatibility is not a privacy guarantee. */
export type PublicErrorDetails =
  null | boolean | number | string | PublicErrorDetails[] | { [key: string]: PublicErrorDetails };

const MAX_DEPTH = 16;
const REDACTED_VALUE = '[REDACTED]';

type Entry = readonly [key: string, value: PublicErrorDetails];

function isSensitiveKey(key: string): boolean {
  return isCredentialKey(key) || isPersonalDataKey(key);
}

/** Only arrays and plain objects are accepted: class instances, Maps, Dates, etc. are not. */
function isPlainContainer(value: object): boolean {
  if (Array.isArray(value)) return true;

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

/** Returns the safe entries of a container, or `undefined` if any of them cannot be published. */
function snapshotEntries(
  container: object,
  ancestors: Set<object>,
  depth: number,
): Entry[] | undefined {
  const entries: Entry[] = [];

  for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(container))) {
    if (!descriptor.enumerable) continue;
    // Accessors could run arbitrary code or return different values on each read.
    if (!('value' in descriptor)) return undefined;

    const value = isSensitiveKey(key)
      ? REDACTED_VALUE
      : snapshot(descriptor.value, ancestors, depth + 1);

    if (value === undefined) return undefined;

    entries.push([key, value]);
  }

  return entries;
}

function snapshot(
  value: unknown,
  ancestors: Set<object>,
  depth: number,
): PublicErrorDetails | undefined {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'object') return undefined;
  if (depth > MAX_DEPTH || ancestors.has(value) || !isPlainContainer(value)) return undefined;

  ancestors.add(value);

  try {
    const entries = snapshotEntries(value, ancestors, depth);

    if (!entries) return undefined;
    if (Array.isArray(value)) return entries.map(([, item]) => item);

    // defineProperty (not assignment) so a key such as "__proto__" stays a plain data property.
    const result: Record<string, PublicErrorDetails> = {};
    for (const [key, item] of entries) {
      Object.defineProperty(result, key, { value: item, enumerable: true });
    }

    return result;
  } finally {
    ancestors.delete(value);
  }
}

/**
 * Copies `value` as plain JSON data that is safe to send to the client.
 * Returns `undefined` when ANY part of it is not publishable (a Date, a Decimal, a Map,
 * a BigInt, a cycle, an accessor or excessive depth). Credential and personal-data keys
 * are redacted.
 */
export function toPublicDetails(value: unknown): PublicErrorDetails | undefined {
  return snapshot(value, new Set<object>(), 0);
}
