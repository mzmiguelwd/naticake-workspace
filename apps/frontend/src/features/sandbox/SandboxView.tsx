import { FlaskConical, ShieldCheck } from 'lucide-react';

export function SandboxView() {
  return (
    <div className="flex min-h-full w-full items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-surface-variant/30 bg-surface-container-low p-6 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <FlaskConical className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-on-surface">Sandbox de desarrollo</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Este entorno básico está reservado para pruebas técnicas y herramientas internas.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-tertiary/10 px-3 py-2 text-sm font-medium text-tertiary">
          <ShieldCheck className="h-5 w-5" />
          Acceso exclusivo para Dev
        </div>
      </section>
    </div>
  );
}
