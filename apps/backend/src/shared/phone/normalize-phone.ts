const PHONE_FORMAT = /^\+?\d+(?: +\d+)*$/;
const E164_WITHOUT_PLUS = /^[1-9]\d{7,14}$/;

/**
 * Normalizes an international phone number to E.164 without "+" (8 to 15 digits).
 * Returns null when the input is not valid. Never infers a country or strips other characters.
 */
export function normalizePhone(input: string): string | null {
  const value = input.trim();
  const phone = value.replaceAll(' ', '').replace(/^\+/, '');

  if (!PHONE_FORMAT.test(value) || !E164_WITHOUT_PLUS.test(phone)) return null;

  return phone;
}
