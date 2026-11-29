import { LifeBuoy } from 'lucide-react';

import { LoginForm } from './components/LoginForm';

const CURRENT_YEAR = new Date().getFullYear();

export function LoginView() {
  return (
    <main className="relative z-10 flex w-full flex-1 flex-col items-center justify-center p-4">
      <div className="mx-auto flex w-full max-w-sm flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header and brand title */}
        <div className="mb-7 flex w-full flex-col items-center text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1 text-on-surface-variant shadow-sm">
            <span className="h-2 w-2 rounded-full bg-tertiary animate-pulse" aria-hidden="true" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Uso interno</span>
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-primary">Naticake</h1>
          <p className="mt-1.5 text-sm font-medium text-on-surface-variant">
            Sistema de gestión y POS
          </p>
        </div>

        {/* Form card */}
        <div className="flex w-full flex-col rounded-3xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-sm">
          <LoginForm />

          <div className="my-6 h-px w-full bg-surface-container-high" />

          <p className="flex items-center justify-center gap-2 text-center text-xs font-medium text-on-surface-variant">
            <LifeBuoy className="h-4 w-4 shrink-0 text-outline" aria-hidden="true" />
            <span>
              ¿Problemas para acceder? <br />
              Contacta a un administrador.
            </span>
          </p>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center">
          <p className="text-xs font-medium text-outline">Naticake Pastelería · {CURRENT_YEAR}</p>
        </footer>
      </div>
    </main>
  );
}
