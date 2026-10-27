// Single source of truth for the object keys that must never be logged or sent to a client.
// Keys are compared ignoring "-" and "_" and case, so `refresh_token_hash` and `refreshTokenHash`
// are the same key.

const CREDENTIAL_KEY =
  /^(password|passwordHash|token|refreshToken|accessToken|authToken|tokenHash|refreshTokenHash|authorization|cookie|setCookie|secret|clientSecret|jwtSecret|privateKey|apiKey|databaseUrl|directUrl|connectionString|body)$/i;

// Personal data. Logs mask phones partially (see mask.ts), so these are NOT part of
// CREDENTIAL_KEY. In public error details they are redacted entirely.
const PERSONAL_DATA_KEY = /(phone|email)$/i;

function normalize(key: string): string {
  return key.replace(/[-_]/g, '');
}

/** Credentials and secrets: redacted everywhere (logs and public error details). */
export function isCredentialKey(key: string): boolean {
  return CREDENTIAL_KEY.test(normalize(key));
}

/** Personal data that must not reach the client inside `AppError.details`. */
export function isPersonalDataKey(key: string): boolean {
  return PERSONAL_DATA_KEY.test(normalize(key));
}
