import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import { LOGIN_MESSAGES as M } from './auth.constants';
import { STOREFRONT_ROUTE } from '../storefront/storefront.constants';
import { LoginForm } from './components/LoginForm';

const CURRENT_YEAR = new Date().getFullYear();

/** Sign-in page: the brand wordmark and the login form, with plenty of air. */
export function LoginView() {
  return (
    <main className="relative z-10 flex w-full flex-1 flex-col items-center justify-center p-4">
      {/* Way back to the public menu, also from the installed app (no browser back button). */}
      <Link
        to={STOREFRONT_ROUTE}
        className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {M.storefront}
      </Link>
      <div className="mx-auto flex w-full max-w-sm flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h1 className="mb-10 text-center font-treat text-[3.25rem] font-bold leading-none text-primary-container [text-shadow:2px_2px_0_var(--color-cream)]">
          {M.brand}
        </h1>

        <div className="w-full rounded-[2rem] border border-surface-container-high bg-surface-container-lowest px-6 py-8 shadow-[0_12px_32px_-20px_rgba(74,29,26,0.35)]">
          <LoginForm />
        </div>

        <footer className="mt-10 text-center">
          <p className="text-xs font-medium text-outline">{M.footer(CURRENT_YEAR)}</p>
        </footer>
      </div>
    </main>
  );
}
