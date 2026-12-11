import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { getLandingRoute, useAuthStore } from '../auth/auth.store';
import { ERROR_PAGE_MESSAGES } from './error.constants';

interface StatusPageProps {
  icon: LucideIcon;
  tone: 'primary' | 'error';
  code: string;
  title: string;
  description: string;
  /** Full screen outside the app shell; shorter inside it. */
  fullScreen?: boolean;
}

/** An HTTP-style error page with a button back to the user's home screen. */
export function StatusPage({
  icon: Icon,
  tone,
  code,
  title,
  description,
  fullScreen = false,
}: Readonly<StatusPageProps>) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  return (
    <main
      className={`flex flex-col items-center justify-center bg-surface px-4 text-center ${
        fullScreen ? 'min-h-screen' : 'min-h-[70vh]'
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

      <h1 className="mb-2 text-4xl font-bold tracking-tight text-on-surface">{code}</h1>
      <h2 className="mb-2 text-lg font-semibold text-on-surface">{title}</h2>
      <p className="mx-auto mb-8 max-w-xs text-sm text-on-surface-variant">{description}</p>

      <Button
        icon={ArrowLeft}
        onClick={() => void navigate(user ? getLandingRoute(user) : '/', { replace: true })}
        className="h-12 px-6"
      >
        {ERROR_PAGE_MESSAGES.goHome}
      </Button>
    </main>
  );
}
