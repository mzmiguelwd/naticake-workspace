import { Eye, EyeOff } from 'lucide-react';
import { type InputHTMLAttributes, type ReactNode, type Ref, useState } from 'react';

import { UI_MESSAGES } from './ui.messages';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  inputRef?: Ref<HTMLInputElement>;
  /** Icon drawn inside the field, on the left (the input needs its own left padding). */
  leading?: ReactNode;
}

/** Password field with a button to show or hide what was typed. */
export function PasswordInput({
  inputRef,
  leading,
  className = '',
  disabled,
  ...props
}: Readonly<PasswordInputProps>) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      {leading}
      <input
        ref={inputRef}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        className={`${className} pr-12`}
        {...props}
      />
      <button
        type="button"
        disabled={disabled}
        aria-pressed={visible}
        aria-label={visible ? UI_MESSAGES.hidePassword : UI_MESSAGES.showPassword}
        onClick={() => setVisible((current) => !current)}
        className="absolute right-1 flex h-10 w-10 items-center justify-center rounded-lg text-outline transition-all hover:text-on-surface active:scale-95 disabled:opacity-50"
      >
        {visible ? (
          <EyeOff className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Eye className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
