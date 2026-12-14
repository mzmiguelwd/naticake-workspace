import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';

import { FORM_CONTROL_CLASS } from './FormField';

type FormSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  /** Extra classes for the wrapper (width, flex). */
  wrapperClassName?: string;
};

/**
 * The select of every form: a native select (keyboard, mobile pickers and screen readers for
 * free) drawn like the other fields, with the same chevron as `FilterSelect`, so it looks the
 * same on every browser.
 */
export function FormSelect({
  className = '',
  wrapperClassName = '',
  children,
  ...props
}: Readonly<FormSelectProps>) {
  return (
    <div className={`relative ${wrapperClassName}`.trim()}>
      <select
        {...props}
        className={`${FORM_CONTROL_CLASS} cursor-pointer appearance-none pr-10 ${className}`.trim()}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant/70"
        aria-hidden="true"
      />
    </div>
  );
}
