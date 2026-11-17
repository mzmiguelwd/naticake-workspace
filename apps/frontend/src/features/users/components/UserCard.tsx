import { ChefHat, CreditCard, Pencil, Power, ShieldCheck, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { roleLabel } from '../users.constants';
import type { User } from '../users.types';

interface UserCardProps {
  user: User;
  canManage: boolean;
  onEdit: () => void;
  onToggleStatus: () => void;
  children?: ReactNode;
}

const ROLE_ICONS: Record<string, LucideIcon> = {
  Admin: ShieldCheck,
  Kitchen: ChefHat,
  Cashier: CreditCard,
};

export function UserCard({
  user,
  canManage,
  onEdit,
  onToggleStatus,
  children,
}: Readonly<UserCardProps>) {
  const RoleIcon = ROLE_ICONS[user.role.name] ?? UserRound;

  const opacityClass = user.isActive ? 'opacity-100' : 'opacity-70 grayscale-[0.2]';

  return (
    <div
      className={`bg-surface-container-lowest rounded-2xl p-4 border border-surface-variant/25 shadow-sm transition-opacity duration-200 ${opacityClass}`}
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border border-primary/10">
          <UserRound className="w-5 h-5 text-primary" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-base font-bold text-on-surface truncate">{user.name}</p>
            <span
              className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                user.isActive ? 'bg-tertiary/15 text-tertiary' : 'bg-error/15 text-error'
              }`}
            >
              {user.isActive ? 'Activo' : 'Inactivo'}
            </span>
          </div>
          <p className="text-sm text-on-surface-variant truncate mt-0.5">{user.email}</p>

          <div className="flex items-center gap-1.5 mt-2 text-on-surface-variant">
            <RoleIcon className="w-4 h-4 text-primary/70" />
            <span className="text-xs font-semibold">{roleLabel(user.role.name)}</span>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-surface-variant/20">
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-on-surface hover:bg-surface-variant/10 active:scale-95 transition-all"
          >
            <Pencil className="w-4 h-4 text-on-surface-variant" />
            Editar
          </button>
          <button
            type="button"
            onClick={onToggleStatus}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold active:scale-95 transition-all ${
              user.isActive ? 'text-error hover:bg-error/10' : 'text-tertiary hover:bg-tertiary/10'
            }`}
          >
            <Power className="w-4 h-4" />
            {user.isActive ? 'Desactivar' : 'Activar'}
          </button>
        </div>
      )}

      {children}
    </div>
  );
}
