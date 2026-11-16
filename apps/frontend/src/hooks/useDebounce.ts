import { useEffect, useState } from 'react';

/**
 * Custom hook to debounce a value by a specified delay in milliseconds.
 * Ensures state updates or API queries only fire after the user has stopped typing.
 *
 * @param value The value to debounce.
 * @param delayMs Milliseconds to delay before updating the debounced value (defaults to 300ms).
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
