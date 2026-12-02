import {
  ChefHat,
  CreditCard,
  Pencil,
  Power,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { roleLabel } from '../users.constants';
import type { User } from '../users.types';

interface UserCardProps {
  user: User;
  canManage: boolean;
  onEdit: () => void;
  onToggleStatus: () => void;
}

const ROLE_ICONS: Record<string, LucideIcon> = {
  Admin: ShieldCheck,
  Kitchen: ChefHat,
  Cashier: CreditCard,
};

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  );
}

export function UserCard({ user, canManage, onEdit, onToggleStatus }: Readonly<UserCardProps>) {
  const RoleIcon = ROLE_ICONS[user.role.name] ?? UserRound;
  const inactiveClass = user.isActive ? '' : 'opacity-70 grayscale-[0.2]';

  return (
    <article className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
      <div className={`flex items-start gap-4 transition-opacity duration-200 ${inactiveClass}`}>
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-primary/10 text-sm font-bold text-primary"
        >
          {getInitials(user.name)}
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-base font-bold text-on-surface">{user.name}</p>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                user.isActive
                  ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
                  : 'border border-error/20 bg-error/10 text-error'
              }`}
            >
              {user.isActive ? 'Activo' : 'Inactivo'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm font-medium text-on-surface-variant">
            @{user.username}
          </p>
          {user.email && (
            <p className="mt-0.5 truncate text-xs text-on-surface-variant/80">{user.email}</p>
          )}

          <div className="mt-2 flex items-center gap-1.5 text-on-surface-variant">
            <RoleIcon className="h-4 w-4 shrink-0 text-primary/70" aria-hidden="true" />
            <span className="text-xs font-semibold">{roleLabel(user.role.name)}</span>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="mt-4 flex justify-end gap-2 border-t border-surface-variant/20 pt-3">
          <Button size="sm" variant="secondary" icon={Pencil} onClick={onEdit}>
            Editar
          </Button>
          <Button
            size="sm"
            variant={user.isActive ? 'dangerGhost' : 'soft'}
            icon={Power}
            onClick={onToggleStatus}
          >
            {user.isActive ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
      )}
    </article>
  );
}
