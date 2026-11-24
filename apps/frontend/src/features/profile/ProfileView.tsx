import { BriefcaseBusiness, CalendarDays, Clock3 } from 'lucide-react';

import { useProfile } from './profile.hooks';

export function ProfileView() {
  const { profile, loading, error } = useProfile();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <p className="text-sm font-medium text-on-surface-variant">Cargando perfil…</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <div
          role="alert"
          className="max-w-md rounded-xl border border-error/40 bg-error/5 p-4 text-center"
        >
          <p className="text-sm font-medium text-error">
            {error ?? 'No fue posible cargar tu perfil.'}
          </p>
        </div>
      </div>
    );
  }

  const formatDate = (date: string | null) => {
    if (!date) return 'Nunca';

    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(date));
  };

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="flex min-h-full w-full flex-col gap-6 bg-surface px-4 py-6">
      <header>
        <h1 className="text-2xl font-bold text-on-surface">Mi perfil</h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Información de tu cuenta en Naticake.
        </p>
      </header>

      <section className="rounded-2xl border border-outline/20 bg-surface-container-low p-5">
        <div className="flex items-center gap-4">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-surface bg-primary text-xl font-bold text-on-primary shadow-sm">
            {initials}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold tracking-tight text-on-surface">
              {profile.name}
            </h2>
            <p className="mt-1 truncate text-sm text-on-surface-variant">{profile.email}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-outline/20 pt-4">
          <div>
            <p className="text-sm font-medium text-on-surface">Estado de la cuenta</p>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {profile.isActive ? 'Tu cuenta está habilitada' : 'Tu cuenta está deshabilitada'}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              profile.isActive
                ? 'bg-tertiary-container text-on-tertiary-container'
                : 'bg-error/10 text-error'
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${profile.isActive ? 'bg-tertiary' : 'bg-error'}`}
            />
            {profile.isActive ? 'Activa' : 'Inactiva'}
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-outline/20 bg-surface-container-low p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
            <BriefcaseBusiness className="size-4" aria-hidden="true" />
          </div>

          <h2 className="text-base font-semibold text-on-surface">Información laboral</h2>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Cargo</p>
            <p className="mt-1 text-sm font-semibold text-on-surface">{profile.role.name}</p>
          </div>

          <span className="rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-container">
            {profile.role.systemRole ?? 'Personal'}
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-outline/20 bg-surface-container-low p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
            <Clock3 className="size-4" aria-hidden="true" />
          </div>

          <h2 className="text-base font-semibold text-on-surface">Actividad de la cuenta</h2>
        </div>

        <dl className="flex flex-col">
          <div className="flex items-start gap-3 py-3 first:pt-0">
            <CalendarDays
              className="mt-0.5 size-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />

            <div className="min-w-0">
              <dt className="text-xs font-medium text-on-surface-variant">
                Último inicio de sesión
              </dt>
              <dd className="mt-1 text-sm font-medium text-on-surface">
                {formatDate(profile.lastLoginAt)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-outline/20 py-3 pb-0">
            <CalendarDays
              className="mt-0.5 size-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />

            <div className="min-w-0">
              <dt className="text-xs font-medium text-on-surface-variant">Fecha de creación</dt>
              <dd className="mt-1 text-sm font-medium text-on-surface">
                {formatDate(profile.createdAt)}
              </dd>
            </div>
          </div>
        </dl>
      </section>
    </div>
  );
}
