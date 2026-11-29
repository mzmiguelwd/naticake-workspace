import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (aria: {
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  }) => ReactNode;
}

/** Label + control + hint + field error, with the ARIA wiring between them. */
export function FormField({ id, label, error, hint, children }: Readonly<FormFieldProps>) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-on-surface mb-1.5">
        {label}
      </label>
      {children({
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {hint && (
        <p id={hintId} className="text-xs text-on-surface-variant mt-1">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-error font-medium mt-1">
          {error}
        </p>
      )}
    </div>
  );
}

export const FORM_CONTROL_CLASS =
  'w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3.5 py-2.5 text-base text-on-surface transition-all placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm';
