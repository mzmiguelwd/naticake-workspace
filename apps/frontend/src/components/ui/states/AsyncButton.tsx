import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface AsyncButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  isLoading: boolean;
  loadingText?: string;
  children: ReactNode;
}

export function AsyncButton({
  isLoading,
  loadingText = 'Procesando…',
  children,
  disabled,
  onClick,
  ...props
}: Readonly<AsyncButtonProps>) {
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      onClick={(event) => {
        // A fast double click can arrive before the parent re-renders with isLoading.
        if (isLoading) return;
        onClick?.(event);
      }}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60 ${props.className ?? ''}`}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}

      {isLoading ? loadingText : children}
    </button>
  );
}
