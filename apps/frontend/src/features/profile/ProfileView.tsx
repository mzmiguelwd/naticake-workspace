import { BriefcaseBusiness, CalendarDays, Clock3 } from 'lucide-react';

import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { useCan } from '../auth/auth.store';
import { NotificationsCard } from '../notifications/NotificationsCard';
import { TRANSFER_VERIFY_PERMISSION } from '../transfer-payments/transfer-payments.constants';
import { useProfile } from './profile.hooks';
import { BOGOTA_TIME_ZONE } from '../../utils/date';
import { getInitials } from '../../utils/text';
import { roleLabel } from '../users/users.constants';
import { PROFILE_MESSAGES, SYSTEM_ROLE_LABELS } from './profile.constants';

const M = PROFILE_MESSAGES;

const dateTimeFormat = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: BOGOTA_TIME_ZONE,
});

function formatDate(date: string | null): string {
  if (!date) return M.never;
  return dateTimeFormat.format(new Date(date));
}

/** The signed-in user's account: identity, status, role and activity. */
export function ProfileView() {
  const { profile, isLoading, error, retry } = useProfile();
  // Today the only notification is a transfer proof to verify.
  const canVerifyTransfers = useCan(TRANSFER_VERIFY_PERMISSION);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader title={M.title} description={M.description} />

      {isLoading && <ListSkeleton variant="section" rows={1} label={M.loading} />}

      {!isLoading && (error || !profile) && (
        <ErrorState message={error ?? M.loadFailed} onRetry={retry} />
      )}

      {!isLoading && !error && profile && (
        <div className="space-y-4">
          {/* Primary account card */}
          <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-xl font-bold text-primary">
                {getInitials(profile.name)}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold tracking-tight text-on-surface">
                  {profile.name}
                </h2>
                <p className="mt-0.5 truncate text-sm font-medium text-on-surface-variant">
                  @{profile.username}
                </p>
                {profile.email && (
                  <p className="mt-0.5 truncate text-xs text-on-surface-variant/80">
                    {profile.email}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-surface-variant/20 pt-4">
              <div>
                <p className="text-sm font-semibold text-on-surface">{M.accountStatus}</p>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                  profile.isActive
                    ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
                    : 'border border-error/20 bg-error/10 text-error'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    profile.isActive ? 'bg-tertiary' : 'bg-error'
                  }`}
                />
                {profile.isActive ? M.active : M.inactive}
              </span>
            </div>
          </section>

          {/* Work information */}
          <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-on-surface">{M.work}</h2>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-on-surface-variant">{M.role}</p>
                <p className="mt-1 text-sm font-bold text-on-surface">
                  {roleLabel(profile.role.name)}
                </p>
              </div>

              <span className="shrink-0 rounded-full border border-surface-variant/40 bg-surface-variant/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                {profile.role.systemRole ? SYSTEM_ROLE_LABELS[profile.role.systemRole] : M.staff}
              </span>
            </div>
          </section>

          {/* Account activity */}
          <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-on-surface">{M.activity}</h2>
            </div>

            <dl className="flex flex-col">
              <div className="flex items-start gap-3 pb-3">
                <CalendarDays
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary/70"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-on-surface-variant">{M.lastLogin}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-on-surface">
                    {formatDate(profile.lastLoginAt)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-surface-variant/20 pt-3">
                <CalendarDays
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary/70"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-on-surface-variant">{M.createdAt}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-on-surface">
                    {formatDate(profile.createdAt)}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {canVerifyTransfers && <NotificationsCard />}
        </div>
      )}
    </div>
  );
}
