import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { UI_MESSAGES } from './ui.messages';

const VARIANT_CLASSES = {
  primary: 'bg-primary-container text-on-primary-container shadow-sm hover:brightness-95',
  secondary:
    'border border-surface-variant/40 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
  soft: 'border border-primary/20 bg-primary/10 text-primary hover:bg-primary/20',
  danger: 'bg-error text-on-error shadow-sm hover:opacity-90',
  dangerGhost: 'border border-transparent text-error hover:border-error/20 hover:bg-error/10',
} as const;

const SIZE_CLASSES = {
  sm: 'rounded-lg px-3 py-1.5 text-xs gap-1.5',
  md: 'rounded-xl px-4 py-2.5 text-sm gap-2',
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANT_CLASSES;
  size?: keyof typeof SIZE_CLASSES;
  icon?: LucideIcon;
  isLoading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  isLoading = false,
  loadingText = UI_MESSAGES.processing,
  disabled,
  onClick,
  type = 'button',
  className = '',
  children,
  ...props
}: Readonly<ButtonProps>) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      onClick={(event) => {
        if (isLoading) return;
        onClick?.(event);
      }}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-bold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      {isLoading ? (
        <Loader2 className={`${iconSize} animate-spin`} aria-hidden="true" />
      ) : (
        Icon && <Icon className={iconSize} aria-hidden="true" />
      )}
      {isLoading ? loadingText : children}
    </button>
  );
}
