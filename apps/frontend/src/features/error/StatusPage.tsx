import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { getLandingRoute } from '../../routes/navigation';
import { useAuthStore } from '../auth/auth.store';
import { ERROR_PAGE_MESSAGES } from './error.constants';

interface StatusPageAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

interface StatusPageProps {
  icon: LucideIcon;
  tone: 'primary' | 'error';
  /** Big HTTP-style code; left out when the problem has none (an unexpected error). */
  code?: string;
  title: string;
  description: string;
  /** Full screen outside the app shell; inside it, it fills the space left by the bars. */
  fullScreen?: boolean;
  /** Replaces the default button back to the user's home screen. */
  action?: StatusPageAction;
}

/** An error page with one button: back to the user's home screen unless another action is given. */
export function StatusPage({
  icon: Icon,
  tone,
  code,
  title,
  description,
  fullScreen = false,
  action,
}: Readonly<StatusPageProps>) {
  const navigate = useNavigate();
  const auth = useAuthStore();

  return (
    <main
      className={`flex flex-col items-center justify-center bg-surface px-4 text-center ${
        fullScreen ? 'min-h-dvh' : 'flex-1 py-10'
      }`}
    >
      <div
        className={`relative mb-6 flex h-24 w-24 items-center justify-center rounded-full ${
          tone === 'primary' ? 'bg-primary/10' : 'bg-error/10'
        }`}
      >
        <Icon
          className={`h-10 w-10 ${tone === 'primary' ? 'text-primary' : 'text-error'}`}
          aria-hidden="true"
        />
      </div>

      {code && <p className="mb-2 text-4xl font-bold tracking-tight text-on-surface">{code}</p>}
      <h1 className="mb-2 text-lg font-semibold text-on-surface">{title}</h1>
      <p className="mx-auto mb-8 max-w-xs text-sm text-on-surface-variant">{description}</p>

      {action ? (
        <Button icon={action.icon} onClick={action.onClick} className="h-12 px-6">
          {action.label}
        </Button>
      ) : (
        <Button
          icon={ArrowLeft}
          onClick={() => void navigate(auth.user ? getLandingRoute(auth) : '/', { replace: true })}
          className="h-12 px-6"
        >
          {ERROR_PAGE_MESSAGES.goHome}
        </Button>
      )}
    </main>
  );
}
